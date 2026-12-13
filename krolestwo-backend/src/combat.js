'use strict';
// Walka po stronie serwera (Etap E): serwer jest źródłem prawdy o potworach z mapy świata i o nagrodach.
//
// Gra jest akcją w czasie rzeczywistym liczoną w przeglądarce (ruch, pociski, AI), więc serwer nie symuluje
// każdej klatki. Zamiast tego:
//   - zna wszystkie punkty odradzania potworów (worlddata.json, generowane z klienta przez scripts/extract-worlddata.js)
//     i sam liczy ich HP/nagrody (te same wzory co klient),
//   - przyjmuje od klienta zgłoszenia obrażeń (mdmg) i zabójstwa (mkill), ale zalicza je tylko wtedy, gdy
//     potwór istnieje na mapie gracza, gracz jest w jego pobliżu (pozycja znana z WebSocketu), potwór nie czeka
//     na odrodzenie, a obrażenia mieszczą się w limicie wynikającym ze statystyk postaci znanych serwerowi
//     (pojedyncze trafienie + wiaderko "obrażeń na sekundę"),
//   - zabójstwo zalicza dopiero, gdy zweryfikowane obrażenia zbiły HP potwora do zera,
//   - EXP, złoto i licznik zabójstw przyznaje SAM serwer (kredyty), a saveGuard przy zapisie postaci
//     akceptuje przyrost tych wartości tylko do wysokości przyznanych kredytów.
// Moduł nie dotyka bazy ani sieci: wywołujący (realtime.js) dostarcza dane gracza i rozsyła wyniki.

const crypto = require('crypto');
const W = require('./worlddata.json');
const G = require('./gamedata');

const P = {
  RANGE_SLACK: 14,        // pole od punktu odradzania, w którym gracz może bić potwora (promień + pościg + zasięg pocisku)
  MAX_MULT: 4.5,          // największy mnożnik pojedynczego trafienia umiejętności (Deszcz Meteorów)
  HIT_FACTOR: 1.25 * 1.75 * 1.55 * 1.8, // rozrzut obrażeń, krytyk, premia z buffa ataku, Znak Śmierci
  BUCKET_CAP: 60,         // zapas obrażeń (w jednostkach "ataku postaci")
  BUCKET_RATE: 12,        // tyle "ataków postaci" na sekundę odnawia się w wiaderku
  KILL_TOLERANCE: 0.3,    // zabójstwo zgłoszone przez klienta uznajemy, gdy zostało <= 30% HP (DoT, odbicia, egzekucja)
  ASSIST_MIN: 0.10,       // udział w obrażeniach uprawniający do nagrody za pomoc
  ASSIST_SHARE: 0.6,      // ułamek nagrody dla pomagających
  MAX_INSTANCES: 4000,
  MAX_EARNED: 5000,
};

// Balans trudności — lustro stałej BAL i funkcji balHpMul / expGapMul z public/index.html (zmieniaj w obu miejscach).
const BAL = { hpBase: 3.6, hpSlope: 0.015, expMul: 1.3 };
const balHpMul = (lv) => Math.min(Math.max(1.6, BAL.hpBase - BAL.hpSlope * lv), 1.5 + 0.2 * lv);
// EXP zależny od różnicy poziomów postaci i potwora
const expGapMul = (heroLvl, monLvl) => { const d = monLvl - heroLvl; return d >= 0 ? Math.min(1.5, 1 + 0.05 * d) : Math.max(0.1, 1 + 0.12 * d); };

// Ten sam skrót co hash2() w kliencie (deterministyczny los poziomu potwora).
function hash2(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s || 0) + 1, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Statystyki potwora z danego punktu odradzania (kopia spawnMonsterRuntime z klienta).
const specCache = new Map();
function spawnSpec(mapId, spawnId) {
  const key = mapId + '|' + spawnId;
  if (specCache.has(key)) return specCache.get(key);
  const map = W.maps[mapId];
  const sd = map && map.spawns.find((s) => s.id === spawnId);
  let spec = null;
  if (sd) {
    const tpl = W.monsters[sd.tpl];
    const boss = !!tpl.boss, elite = !!tpl.elite;
    const mid = (map.levelRange[0] + map.levelRange[1]) / 2, hv = hash2(sd.x, sd.y, 5);
    let lv = tpl.lvl;
    if (!boss && tpl.lvl < mid - 1) lv = Math.round(mid - 1 + hv * 2);
    const k = lv === tpl.lvl ? 1 : 1 + (lv - tpl.lvl) * 0.1;
    spec = {
      id: sd.id, tpl: sd.tpl, map: mapId, x: sd.x, y: sd.y, radius: sd.radius || 3, lvl: lv, boss, elite, nightOnly: !!tpl.nightOnly,
      hp: Math.round(tpl.hp * k * balHpMul(lv)),
      exp: Math.round(tpl.exp * k * BAL.expMul),
      gold: lv === tpl.lvl ? tpl.gold : Math.round(tpl.gold * k),
      respawnMs: boss ? 10 * 60000 : (elite ? 4 * 60000 : 40000),
    };
  }
  specCache.set(key, spec);
  return spec;
}

const instances = new Map();   // "realm|spawnId" -> { hp, max, deadAt, by: Map(charId -> obrażenia) }
const buckets = new Map();     // charId -> { tok, at }
const earned = new Map();      // charId -> { xp, gold, kills: {kod: n} } — kredyty przyznane przez serwer od startu procesu
const BOOT = crypto.randomBytes(6).toString('hex'); // identyfikator "epoki" kredytów (reset po restarcie serwera)

function capMap(m, max) { while (m.size > max) m.delete(m.keys().next().value); }

function getInstance(realmId, spec, now) {
  const key = realmId + '|' + spec.id;
  let inst = instances.get(key);
  if (inst && inst.deadAt && now - inst.deadAt >= spec.respawnMs - 3000) inst = null; // odrodzony
  if (!inst) { inst = { hp: spec.hp, max: spec.hp, deadAt: 0, by: new Map() }; instances.set(key, inst); capMap(instances, P.MAX_INSTANCES); }
  return inst;
}

// Wspólna część zgłoszenia: gracz musi mieć mapę, pozycję i potwór musi istnieć na tej mapie w zasięgu.
function locate(c, id, now) {
  if (typeof id !== 'string' || id.length > 40) return { why: 'id' };
  const spec = spawnSpec(c.map, id);
  if (!spec) return { why: 'nieznany potwór na mapie' };
  if (Math.hypot(c.x - spec.x, c.y - spec.y) > spec.radius + P.RANGE_SLACK) return { why: 'zbyt daleko od potwora' };
  const inst = getInstance(c.realm.id, spec, now);
  // trafienia w potwora, który właśnie zginął (pociski w locie, obszar, kilka trafień naraz) są normalne — nie raportujemy ich
  if (inst.deadAt) return { why: now - inst.deadAt < 4000 ? null : 'potwór czeka na odrodzenie', spec, inst };
  return { spec, inst };
}

function maxHit(atk) { return Math.max(8, atk) * P.MAX_MULT * P.HIT_FACTOR; }

function takeBucket(c, d, now) {
  const atk = Math.max(8, Number(c.atk) || 8);
  let b = buckets.get(c.charId);
  if (!b) { b = { tok: atk * P.BUCKET_CAP, at: now }; buckets.set(c.charId, b); capMap(buckets, 5000); }
  b.tok = Math.min(atk * P.BUCKET_CAP, b.tok + ((now - b.at) / 1000) * atk * P.BUCKET_RATE);
  b.at = now;
  const use = Math.min(d, b.tok);
  b.tok -= use;
  return use;
}

// Zgłoszenie obrażeń. Zwraca { ok, applied, hp, max, killed?, rewards?, why? }.
function hit(c, id, d, now = Date.now()) {
  const loc = locate(c, id, now);
  if (!loc.inst || loc.inst.deadAt) return { ok: false, why: loc.why };
  const { spec, inst } = loc;
  let dmg = Math.floor(Number(d));
  if (!Number.isFinite(dmg) || dmg <= 0) return { ok: false, why: 'nieprawidłowe obrażenia' };
  let why = null;
  const cap = maxHit(c.atk);
  if (dmg > cap) { dmg = Math.floor(cap); why = 'pojedyncze trafienie ponad limit'; }
  const used = Math.floor(takeBucket(c, dmg, now));
  if (used < dmg) { dmg = used; why = why || 'zbyt duże tempo obrażeń'; }
  if (dmg <= 0) return { ok: false, why: why || 'limit obrażeń' };
  dmg = Math.min(dmg, inst.hp);
  inst.hp -= dmg;
  inst.by.set(c.charId, (inst.by.get(c.charId) || 0) + dmg);
  const out = { ok: true, applied: dmg, hp: inst.hp, max: inst.max, why };
  if (inst.hp <= 0) Object.assign(out, finish(c, spec, inst, now));
  return out;
}

// Klient twierdzi, że potwór zginął (np. od podpalenia). Uznajemy to tylko, gdy serwer widział większość obrażeń.
function claimKill(c, id, now = Date.now()) {
  const loc = locate(c, id, now);
  if (!loc.inst) return { ok: false, why: loc.why };
  const { spec, inst } = loc;
  if (inst.deadAt) return { ok: true, already: true };
  if (!inst.by.has(c.charId)) return { ok: false, why: 'zabójstwo bez zweryfikowanych obrażeń' };
  if (inst.hp > inst.max * P.KILL_TOLERANCE) return { ok: false, why: 'zabójstwo przy zbyt dużym pozostałym HP' };
  inst.hp = 0;
  return { ok: true, ...finish(c, spec, inst, now) };
}

function finish(killer, spec, inst, now) {
  inst.deadAt = now;
  const parts = [{ charId: killer.charId, share: 1 }];
  for (const [charId, dmg] of inst.by) {
    if (charId !== killer.charId && dmg >= inst.max * P.ASSIST_MIN) parts.push({ charId, share: P.ASSIST_SHARE });
  }
  inst.by = new Map();
  return { killed: true, tpl: spec.tpl, lvl: spec.lvl, boss: spec.boss, elite: spec.elite, rewards: parts.map((p) => ({ ...p, exp: spec.exp, gold: spec.gold })) };
}

// Przyznaje kredyt (EXP/złoto/zabójstwo) postaci. rules = mnożniki świata (tak samo jak w kliencie: round(kwota * mnożnik)).
function entry(charId) {
  let e = earned.get(charId);
  if (!e) { e = { xp: 0, gold: 0, spent: 0, kills: {}, items: {} }; earned.set(charId, e); capMap(earned, P.MAX_EARNED); }
  return e;
}
// items: identyfikatory przedmiotów przyznanych przez serwer (drop, zakup, wieża) — jedyna droga, by pojawiły się w zapisie.
function credit(charId, tpl, exp, gold, rules, items) {
  const e = entry(charId);
  const xp = Math.round(exp * ((rules && rules.xp) || 1)), gd = Math.round(gold * ((rules && rules.gold) || 1));
  e.xp += xp; e.gold += gd;
  if (tpl) e.kills[tpl] = (e.kills[tpl] || 0) + 1; // tpl = null: nagroda bez zabójstwa (np. instancja)
  for (const id of items || []) if (G.ITEMS[id]) e.items[id] = (e.items[id] || 0) + 1;
  return { xp, gold: gd };
}
const creditItems = (charId, ids) => { const e = entry(charId); for (const id of ids) if (G.ITEMS[id]) e.items[id] = (e.items[id] || 0) + 1; };
const creditGold = (charId, gold) => { entry(charId).gold += Math.max(0, Math.floor(gold)); };   // np. sprzedaż przedmiotu (bez mnożników świata)
const spend = (charId, gold) => { entry(charId).spent += Math.max(0, Math.floor(gold)); };        // zakup: obniża dopuszczalne złoto w zapisie

// Drop z potwora ze świata (jak randomDrop w kliencie): szansa 100% boss / 75% elita / 35%, razy mnożnik dropu świata;
// mikstury wypadają rzadziej (40%), torby nie wypadają.
function rollDrop(isBoss, isElite, dropMul, cls, lvl) {
  const chance = Math.min(1, (isBoss ? 1 : (isElite ? 0.75 : 0.35)) * (Number(dropMul) || 1));
  if (Math.random() > chance) return null;
  const L = Number(lvl) || 1, mine = (id) => !G.ITEMS[id].cls || !cls || G.ITEMS[id].cls === cls;
  // legendarne: tylko od 40 poziomu z bossa (35%) lub elity (5%)
  if (L >= 40 && (isBoss || isElite) && Math.random() < (isBoss ? 0.35 : 0.05)) {
    const leg = Object.keys(G.ITEMS).filter((id) => G.ITEMS[id].rarity === 'legendary' && mine(id));
    if (leg.length) return leg[Math.floor(Math.random() * leg.length)];
  }
  const TIER_REQ = { common: 1, rare: 5, epic: 10 };
  const pool = Object.keys(G.ITEMS).filter((id) => { const it = G.ITEMS[id];
    if (it.bag || it.rarity === 'legendary' || (it.rarity === 'potion' && Math.random() >= 0.4) || !mine(id)) return false;
    if (it.slot === 'consumable') return true;
    const r = it.lvl || TIER_REQ[it.rarity] || 1; return r <= L + 3 && r >= L - 18; });
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}

// Kredyty do saveGuard: ep identyfikuje proces serwera, kopia chroni przed modyfikacją.
function earnedFor(charId) {
  const e = earned.get(charId) || { xp: 0, gold: 0, spent: 0, kills: {}, items: {} };
  return { ep: BOOT, xp: e.xp, gold: e.gold, spent: e.spent, kills: { ...e.kills }, items: { ...e.items } };
}

// Po wyjściu postaci z gry sprzątamy wiaderko obrażeń (kredyty zostają do końca procesu).
const forget = (charId) => buckets.delete(charId);

module.exports = { expGapMul, hit, claimKill, credit, creditItems, creditGold, spend, rollDrop, earnedFor, forget, spawnSpec, maxHit, P, BOOT };

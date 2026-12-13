'use strict';
// Sklep i inwentarz po stronie serwera (Etap G): zakup, sprzedaż i wyrzucenie przedmiotu.
// Przedmioty i złoto wchodzą do zapisu postaci tylko z kredytów serwera (combat.js + saveGuard):
//   - zakup:      serwer sprawdza, czy NPC sprzedaje przedmiot i czy gracza stać, po czym zapisuje wydatek i przyznaje przedmiot,
//   - sprzedaż:   serwer zabiera przedmiot z ostatniego zapisu postaci (wskazanego torbą i miejscem), sam liczy cenę i przyznaje złoto,
//   - wyrzucenie: serwer zabiera przedmiot z zapisu i przyznaje go z powrotem jako "do podniesienia" (przedmiot leży na ziemi).
// Klient przed sprzedażą/wyrzuceniem zapisuje grę, żeby indeksy torby i miejsca zgadzały się z zapisem na serwerze.

const express = require('express');
const W = require('./worlddata.json');
const G = require('./gamedata');
const { HttpError, CODE_TO_CLS } = require('./common');
const combat = require('./combat');

const sellPrice = (it) => Math.max(1, Math.round((Number(it.price) || 10) * 0.45 * (1 + 0.3 * ((it.affixes || []).length) + 0.25 * (Number(it.up) || 0))));

// Ekwipunek klasowy: do każdego klasowego przedmiotu sklepu dochodzą jego odpowiedniki (ten sam slot i rzadkość) dla pozostałych klas,
// tak samo jak w kliencie (shopIds w index.html). Kupić można tylko przedmiot swojej klasy lub wspólny.
const GEAR_SLOTS = ['weapon', 'chest', 'head', 'boots'];
const tierOf = (it) => it.t || ({ common: 1, rare: 2, epic: 3, legendary: 7 })[it.rarity] || 1;
function shopOf(npcId) {
  const out = new Set();
  for (const m of Object.values(W.maps)) if (m.shops[npcId]) m.shops[npcId].forEach((id) => out.add(id));
  for (const id of [...out]) {
    const it = G.ITEMS[id];
    if (it && it.cls && GEAR_SLOTS.includes(it.slot)) {
      for (const [oid, o] of Object.entries(G.ITEMS)) if (o.cls && o.slot === it.slot && tierOf(o) === tierOf(it)) out.add(oid);
    }
  }
  return out;
}
const usable = (item, cls) => { const c = G.ITEMS[item] && G.ITEMS[item].cls; return !c || c === cls; };
const levelOk = (item, lvl) => { const r = G.ITEMS[item] && G.ITEMS[item].lvl; return !r || lvl >= r; };

// Złoto, którym gracz dysponuje według serwera: ostatni zapis + kredyty niezaksięgowane − wydatki niezaksięgowane.
function knownGold(saveData, rowGold, charId) {
  const e = combat.earnedFor(charId);
  const sg = saveData && saveData._sg && typeof saveData._sg === 'object' ? saveData._sg : {};
  const acc = sg.ep === e.ep && sg.acc && typeof sg.acc === 'object' ? sg.acc : {};
  const base = Number(saveData && saveData.hero && saveData.hero.gold);
  const gold = Number.isFinite(base) ? base : Number(rowGold) || 0;
  return gold + Math.max(0, e.gold - (Number(acc.gold) || 0)) - Math.max(0, e.spent - (Number(acc.spent) || 0));
}

function createShopRouter({ pool, auth, wrap, limit, getDbPrice }) {
  const r = express.Router();
  r.use(auth);
  r.use(limit(120, 60_000, (req) => 'shop:' + req.user.id));

  const charId = (req) => {
    const id = Number(req.body && req.body.charId);
    if (!Number.isSafeInteger(id) || id <= 0) throw new HttpError(400, 'Nieprawidłowa postać.');
    return id;
  };
  const SELECT = `SELECT ch.id, ch.gold, ch.level, ch.save_data, (SELECT cl.code FROM classes cl WHERE cl.id = ch.class_id) AS cls_code FROM characters ch
                   WHERE ch.id = $1 AND ch.account_id = $2 AND ch.deleted_at IS NULL`;

  r.post('/buy', wrap(async (req, res) => {
    const id = charId(req);
    const npc = String(req.body.npc || ''), item = String(req.body.item || '');
    if (!shopOf(npc).has(item) || !G.ITEMS[item]) throw new HttpError(400, 'Ten sprzedawca nie oferuje takiego przedmiotu.');
    const { rows } = await pool.query(SELECT, [id, req.user.id]);
    if (!rows[0]) throw new HttpError(404, 'Nie znaleziono postaci.');
    if (!usable(item, CODE_TO_CLS[rows[0].cls_code])) throw new HttpError(400, 'Ten przedmiot jest dla innej klasy.');
    if (!levelOk(item, Number(rows[0].level) || 1)) throw new HttpError(400, 'Za niski poziom na ten przedmiot.');
    const db = Number(await getDbPrice(item)) || 0;
    const price = db > 0 ? db : G.ITEMS[item].price;
    // od tego miejsca synchronicznie: dwa równoległe zakupy nie wydadzą tych samych pieniędzy
    if (knownGold(rows[0].save_data, rows[0].gold, id) < price) throw new HttpError(400, 'Za mało złota.');
    combat.spend(id, price);
    if (!G.ITEMS[item].bag) combat.creditItems(id, [item]);   // torba to pojemnik, nie przedmiot w inwentarzu
    res.json({ ok: true, price });
  }));

  // Zabiera przedmiot z zapisu postaci (torba + miejsce) i zwraca go; wołający decyduje, co dalej (sprzedaż / ziemia).
  async function takeItem(req, mode) {
    const id = charId(req);
    const bag = Number(req.body.bag), slot = Number(req.body.slot);
    if (!Number.isInteger(bag) || !Number.isInteger(slot) || bag < 0 || slot < 0 || bag > 20 || slot > 50) throw new HttpError(400, 'Nieprawidłowe miejsce przedmiotu.');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(SELECT + ' FOR UPDATE OF ch', [id, req.user.id]);
      const row = rows[0];
      if (!row) throw new HttpError(404, 'Nie znaleziono postaci.');
      const data = row.save_data;
      const slotArr = data && data.hero && Array.isArray(data.hero.bags) && data.hero.bags[bag] && data.hero.bags[bag].items;
      const it = Array.isArray(slotArr) ? slotArr[slot] : null;
      if (!it || typeof it !== 'object' || !G.ITEMS[it.id] || G.ITEMS[it.id].bag) {
        throw new HttpError(409, 'Nie znaleziono przedmiotu w zapisie — poczekaj na zapis gry i spróbuj ponownie.');
      }
      slotArr[slot] = null;
      await client.query('UPDATE characters SET save_data = $2::jsonb WHERE id = $1', [id, JSON.stringify(data)]);
      await client.query('COMMIT');
      return { id, it };
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      throw e;
    } finally { client.release(); }
  }

  r.post('/sell', wrap(async (req, res) => {
    const { id, it } = await takeItem(req, 'sell');
    const price = sellPrice(it);
    combat.creditGold(id, price);
    res.json({ ok: true, price });
  }));

  r.post('/drop', wrap(async (req, res) => {
    const { id, it } = await takeItem(req, 'drop');
    combat.creditItems(id, [it.id]);   // można go podnieść z ziemi (grant za wyjęty z zapisu egzemplarz)
    res.json({ ok: true });
  }));

  return r;
}

module.exports = { createShopRouter, sellPrice };

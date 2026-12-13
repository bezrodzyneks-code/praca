'use strict';
// Instancja „Wieża Prób” po stronie serwera (Etap F).
// Przebieg (3 potwory + boss, tury: atak / umiejętność / mikstura / ucieczka) liczy serwer na statystykach postaci
// zapisanych w bazie. Klient tylko wysyła akcję i wyświetla wynik, więc nie może sam przyznać sobie EXP, złota ani dropu.
// Nagrody trafiają do kredytów (combat.credit), które saveGuard honoruje przy zapisie postaci.
// Przebieg jest zapisywany w istniejących tabelach: instance_runs, combats, combat_turns, character_instance_clears.
// Stan trwającej instancji trzyma pamięć procesu (po restarcie serwera takie przejścia są oznaczane jako porzucone).

const express = require('express');
const W = require('./worlddata.json');
const G = require('./gamedata');
const { HttpError, CODE_TO_CLS } = require('./common');
const combat = require('./combat');

// Lustro stałych z klienta (DIFF, CLASS_BASE.skill*): klient wyświetla tylko to, co odeśle serwer.
const DIFF = [
  { name: 'Normalny', mult: 1, rewardMult: 1 },
  { name: 'Trudny', mult: 1.6, rewardMult: 1.8 },
  { name: 'Piekielny', mult: 2.4, rewardMult: 3 },
];
const SKILL = {
  Wojownik: { name: 'Cios Tarczy', cost: 5, mult: 1.6 },
  Mag: { name: 'Kula Ognia', cost: 12, mult: 2.4 },
  'Łotr': { name: 'Skrytobójstwo', cost: 8, mult: 2.0 },
};
const TOWER_CODE = 'tower';
const IDLE_MS = 30 * 60_000;     // nieaktywna instancja wygasa po 30 min
const MIN_TURN_MS = 250;         // klient animuje każdą turę dłużej (~0,6 s)
const DROP_CHANCE = 0.3;

const runs = new Map();          // charId -> stan trwającej instancji
const rndInt = (n) => Math.floor(Math.random() * n);

const monsterList = () => Object.entries(W.monsters).map(([code, m]) => ({ code, ...m }));

// Losowanie przeciwników jak w kliencie (startInstance): 3 potwory z puli +-4 poziomy, boss = ostatni z puli.
function buildEnemies(heroLvl, diff) {
  const all = monsterList().filter((m) => !m.boss);
  const near = all.filter((m) => Math.abs(m.lvl - heroLvl) <= 4);
  const pool = near.length ? near : all;
  const scale = (b) => ({ code: b.code, name: b.name, hp: Math.round(b.hp * diff.mult), atk: Math.round(b.atk * diff.mult),
    exp: Math.round(b.exp * diff.mult), gold: Math.round(b.gold * diff.mult) });
  const mobs = [0, 1, 2].map(() => scale(pool[rndInt(pool.length)]));
  const bb = pool[pool.length - 1];
  const boss = { code: bb.code, name: 'Władca Cieni (' + diff.name + ')', boss: true,
    hp: Math.round(bb.hp * diff.mult * 2.1), atk: Math.round(bb.atk * diff.mult * 1.4),
    exp: Math.round(bb.exp * diff.mult * 3 * diff.rewardMult), gold: Math.round(bb.gold * diff.mult * 3 * diff.rewardMult) };
  return [...mobs, boss].map((e) => ({ ...e, curHp: e.hp }));
}

// Mikstury z ostatniego zapisu (torby + stary ekwipunek): id -> liczba. Tyle można zużyć w całej instancji.
function potionBudget(save) {
  const out = {};
  const add = (it) => { if (it && typeof it === 'object' && G.ITEMS[it.id] && G.ITEMS[it.id].heal) out[it.id] = (out[it.id] || 0) + 1; };
  const h = save && save.hero;
  if (h && Array.isArray(h.bags)) for (const b of h.bags) if (b && Array.isArray(b.items)) b.items.forEach(add);
  if (h && Array.isArray(h.inventory)) h.inventory.forEach(add);
  return out;
}

function rollDrop() {
  if (Math.random() >= DROP_CHANCE) return null;
  const pool = Object.keys(G.ITEMS).filter((id) => !G.ITEMS[id].bag && (G.ITEMS[id].rarity !== 'potion' || Math.random() < 0.4));
  return pool.length ? pool[rndInt(pool.length)] : null;
}

const view = (run) => {
  const e = run.enemies[run.stage];
  return {
    diff: run.diffIdx, stage: run.stage, total: run.enemies.length,
    enemy: { name: e.name, hp: e.hp, curHp: e.curHp, boss: !!e.boss },
    hero: { hp: run.hero.hp, mp: run.hero.mp }, potions: { ...run.potions },
    skill: SKILL[run.hero.cls],
  };
};

// Jedna tura: akcja gracza, potem (jeśli wróg żyje) kontratak. Zwraca opis zdarzeń dla klienta.
// Czysta funkcja stanu (bez bazy) — używana też w testach.
function step(run, action, potionId) {
  const h = run.hero, e = run.enemies[run.stage];
  const ev = { action, turn: ++run.turn, log: [], killed: false, finished: null, reward: null, drop: null };
  const rec = { turn: ev.turn, player: null, monster: null };
  const cls = h.cls;

  if (action === 'flee') {
    ev.finished = 'abandoned'; rec.player = { action: 'flee', damage: 0, healing: 0 };
    run.lastRec = rec; return ev;
  }
  if (action === 'potion') {
    const it = G.ITEMS[potionId];
    if (!it || !it.heal || !(run.potions[potionId] > 0)) throw new HttpError(400, 'Brak takiej mikstury.');
    run.potions[potionId]--;
    const heal = Math.min(it.heal, h.maxHp - h.hp); h.hp += heal;
    ev.potion = potionId; ev.heal = it.heal; rec.player = { action: 'potion', damage: 0, healing: heal };
  } else if (action === 'atk' || action === 'skill') {
    let dmg;
    if (action === 'skill') {
      const sk = SKILL[cls];
      if (h.mp < sk.cost) throw new HttpError(400, 'Za mało many.');
      h.mp -= sk.cost; dmg = Math.round(h.atk * sk.mult);
    } else dmg = h.atk + rndInt(4);
    dmg = Math.max(1, dmg);
    e.curHp = Math.max(0, e.curHp - dmg);
    ev.dmg = dmg; rec.player = { action: action === 'skill' ? 'skill' : 'attack', damage: dmg, healing: 0 };
  } else throw new HttpError(400, 'Nieznana akcja.');

  if (e.curHp <= 0) {
    ev.killed = true; run.killed++;
    ev.reward = { exp: e.exp, gold: e.gold, boss: !!e.boss, name: e.name };
    ev.drop = rollDrop();
    rec.monster = null;
    run.stage++;
    ev.finished = run.stage >= run.enemies.length ? 'completed' : null;
    run.lastRec = rec;
    return ev;
  }
  // kontratak (tak jak w kliencie: atak - połowa obrony + 0..2)
  const back = Math.max(1, e.atk - Math.floor(h.def * 0.5) + rndInt(3));
  h.hp = Math.max(0, h.hp - back);
  ev.back = back; rec.monster = { action: 'attack', damage: back };
  if (h.hp <= 0) ev.finished = 'failed';
  run.lastRec = rec;
  return ev;
}

function createTowerRouter({ pool, auth, wrap, limit, getRules }) {
  const r = express.Router();
  let towerId = null;
  const monsterIds = new Map();

  // Wiersz instancji w bazie (idempotentnie); bez niego przebieg działa, tylko nie jest zapisywany w tabelach historii.
  async function ensureTower() {
    try {
      await pool.query(
        `INSERT INTO instances (code, name, description, required_level, boss_id, map_code)
         SELECT $1, 'Wieża Prób', 'Instancja z wieży na rynku miasta.', 1, m.id, 'town'
           FROM monsters m WHERE m.code IN ('shadowlord','darklord') ORDER BY m.id LIMIT 1
         ON CONFLICT (code) DO NOTHING`, [TOWER_CODE]);
      const x = await pool.query('SELECT id FROM instances WHERE code = $1', [TOWER_CODE]);
      towerId = x.rows[0] ? x.rows[0].id : null;
      const m = await pool.query('SELECT id, code FROM monsters');
      for (const row of m.rows) monsterIds.set(row.code, row.id);
      // po restarcie serwera nie ma stanu trwających przejść
      await pool.query(`UPDATE instance_runs SET status = 'abandoned', finished_at = now() WHERE status = 'in_progress'`);
      await pool.query(`UPDATE combats SET status = 'fled', ended_at = now() WHERE status = 'active'`);
    } catch (e) { console.error('[wieża] baza historii niedostępna:', e.message); }
  }
  ensureTower();

  const safe = (p) => p.catch((e) => console.error('[wieża] zapis historii:', e.message));

  async function openCombat(run) {
    const e = run.enemies[run.stage], mid = monsterIds.get(e.code);
    run.combatId = null; run.turns = [];
    if (!mid) return;
    try {
      const x = await pool.query(
        `INSERT INTO combats (character_id, monster_id, instance_run_id, difficulty_id, monster_max_hp, monster_hp, monster_atk, monster_def, player_hp_start)
         VALUES ($1,$2,$3,$4,$5,$5,$6,0,$7) RETURNING id`,
        [run.charId, mid, run.runId, run.diffIdx + 1, e.hp, e.atk, run.hero.hp]);
      run.combatId = x.rows[0].id;
    } catch (err) { console.error('[wieża] combat:', err.message); }
  }
  async function closeCombat(run, status, enemy) {
    if (!run.combatId) return;
    const e = enemy || run.enemies[Math.min(run.stage, run.enemies.length - 1)];
    const id = run.combatId; run.combatId = null;
    const t = run.turns; run.turns = [];
    await safe((async () => {
      for (const x of t) {
        for (const actor of ['player', 'monster']) {
          const a = x[actor]; if (!a) continue;
          await pool.query(
            `INSERT INTO combat_turns (combat_id, turn_no, actor, action, damage, healing, player_hp_after, monster_hp_after)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING`,
            [id, x.turn, actor, a.action, a.damage || 0, a.healing || 0, x.hpAfter, x.mHpAfter]);
        }
      }
      await pool.query(
        `UPDATE combats SET status=$2, ended_at=now(), turns=$3, monster_hp=$4, player_hp_end=$5, exp_gained=$6, gold_gained=$7 WHERE id=$1`,
        [id, status, t.length, Math.max(0, e.curHp), run.hero.hp, status === 'won' ? e.exp : 0, status === 'won' ? e.gold : 0]);
    })());
  }
  async function finishRun(run, status) {
    runs.delete(run.charId);
    await closeCombat(run, status === 'completed' ? 'won' : (status === 'failed' ? 'lost' : 'fled'));
    if (!run.runId) return;
    await safe(pool.query(
      `UPDATE instance_runs SET status=$2, finished_at=now(), current_wave=$3, monsters_killed=$4, exp_gained=$5, gold_gained=$6 WHERE id=$1`,
      [run.runId, status, Math.min(run.stage + 1, run.enemies.length), run.killed, run.expGot, run.goldGot]));
    if (status === 'completed' && towerId) {
      await safe(pool.query(
        `INSERT INTO character_instance_clears (character_id, instance_id, difficulty_id, clears, best_time_sec)
         VALUES ($1,$2,$3,1,$4)
         ON CONFLICT (character_id, instance_id, difficulty_id) DO UPDATE SET clears = character_instance_clears.clears + 1,
           best_time_sec = LEAST(COALESCE(character_instance_clears.best_time_sec, EXCLUDED.best_time_sec), EXCLUDED.best_time_sec), last_clear_at = now()`,
        [run.charId, towerId, run.diffIdx + 1, Math.max(1, Math.round((Date.now() - run.startedAt) / 1000))]));
    }
  }

  setInterval(() => {
    const now = Date.now();
    for (const run of [...runs.values()]) if (now - run.lastAct > IDLE_MS && !run.busy) finishRun(run, 'abandoned').catch(() => {});
  }, 5 * 60_000).unref();

  const mine = async (req) => {
    const charId = Number(req.params.charId ?? req.body?.charId);
    if (!Number.isSafeInteger(charId) || charId <= 0) throw new HttpError(400, 'Nieprawidłowa postać.');
    return charId;
  };

  r.use(auth);
  r.use(limit(120, 60_000, (req) => 'tower:' + req.user.id));

  r.post('/start', wrap(async (req, res) => {
    const charId = await mine(req);
    const diffIdx = Number(req.body && req.body.diff);
    if (!Number.isInteger(diffIdx) || diffIdx < 0 || diffIdx >= DIFF.length) throw new HttpError(400, 'Nieprawidłowy poziom trudności.');
    const { rows } = await pool.query(
      `SELECT ch.id, ch.realm_id, ch.level, ch.hp, ch.mp, ch.max_hp, ch.max_mp, ch.atk, ch.def, ch.save_data, cl.code AS cls
         FROM characters ch JOIN classes cl ON cl.id = ch.class_id
        WHERE ch.id = $1 AND ch.account_id = $2 AND ch.deleted_at IS NULL`, [charId, req.user.id]);
    const c = rows[0];
    if (!c) throw new HttpError(404, 'Nie znaleziono postaci.');
    if (runs.has(charId)) await finishRun(runs.get(charId), 'abandoned');
    const diff = DIFF[diffIdx], cls = CODE_TO_CLS[c.cls];
    const run = {
      charId, accountId: req.user.id, realmId: c.realm_id, diffIdx, cls, stage: 0, turn: 0, killed: 0, expGot: 0, goldGot: 0,
      hero: { cls, lvl: c.level, hp: Math.max(1, c.hp), mp: c.mp, maxHp: c.max_hp, maxMp: c.max_mp, atk: c.atk, def: c.def },
      enemies: buildEnemies(c.level, diff), potions: potionBudget(c.save_data), startedAt: Date.now(), lastAct: Date.now(), busy: false,
    };
    if (towerId) {
      try {
        await pool.query(`UPDATE instance_runs SET status='abandoned', finished_at=now() WHERE character_id=$1 AND status='in_progress'`, [charId]);
        const x = await pool.query('INSERT INTO instance_runs (character_id, instance_id, difficulty_id) VALUES ($1,$2,$3) RETURNING id', [charId, towerId, diffIdx + 1]);
        run.runId = x.rows[0].id;
      } catch (e) { console.error('[wieża] start:', e.message); }
    }
    runs.set(charId, run);
    await openCombat(run);
    res.json({ ...view(run), skill: SKILL[cls], diffName: diff.name });
  }));

  r.post('/:charId/act', wrap(async (req, res) => {
    const charId = await mine(req);
    const run = runs.get(charId);
    if (!run || run.accountId !== req.user.id) throw new HttpError(404, 'Brak trwającej instancji.');
    if (run.busy || Date.now() - run.lastAct < MIN_TURN_MS) throw new HttpError(429, 'Zbyt szybko.');
    run.busy = true;
    try {
      const action = String(req.body && req.body.action || '');
      const potion = typeof (req.body && req.body.potion) === 'string' ? req.body.potion : null;
      const e0 = run.enemies[run.stage];
      const ev = step(run, action, potion);
      run.lastAct = Date.now();
      if (run.lastRec) { run.lastRec.hpAfter = run.hero.hp; run.lastRec.mHpAfter = Math.max(0, e0.curHp); run.turns.push(run.lastRec); }
      let reward = null;
      if (ev.killed) {
        const rules = await getRules(run.realmId);
        const got = combat.credit(charId, null, ev.reward.exp, ev.reward.gold, rules, ev.drop ? [ev.drop] : []);
        run.expGot += got.xp; run.goldGot += got.gold;
        reward = { exp: ev.reward.exp, gold: ev.reward.gold, name: ev.reward.name };
        await closeCombat(run, 'won', e0);
      }
      if (ev.finished) await finishRun(run, ev.finished);
      else if (ev.killed) await openCombat(run);
      const e = run.enemies[Math.min(run.stage, run.enemies.length - 1)];
      res.json({
        ok: true, dmg: ev.dmg || 0, back: ev.back || 0, heal: ev.heal || 0, potion: ev.potion || null, reward, drop: ev.drop,
        finished: ev.finished, stage: run.stage, total: run.enemies.length,
        enemy: { name: e.name, hp: e.hp, curHp: e.curHp, boss: !!e.boss }, hero: { hp: run.hero.hp, mp: run.hero.mp },
        potions: { ...run.potions },
      });
    } finally { run.busy = false; }
  }));

  r.post('/:charId/abandon', wrap(async (req, res) => {
    const charId = await mine(req);
    const run = runs.get(charId);
    if (run && run.accountId === req.user.id) await finishRun(run, 'abandoned');
    res.json({ ok: true });
  }));

  return r;
}

module.exports = { createTowerRouter, step, buildEnemies, potionBudget, DIFF, SKILL };

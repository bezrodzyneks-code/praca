'use strict';
// Wyciąga z public/index.html dane potrzebne serwerowi do weryfikacji walki: definicje potworów (MONSTER_DEFS),
// zakresy poziomów map i punkty odradzania potworów (monsterSpawns). Wynik: src/worlddata.json.
// Uruchom po każdej zmianie potworów lub map w kliencie:  npm run extract-world
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');

const start = html.indexOf('const MONSTER_DEFS = {');
if (start < 0) throw new Error('Nie znaleziono MONSTER_DEFS');
const open = html.indexOf('{', start);
let depth = 0, end = -1;
for (let i = open; i < html.length; i++) {
  if (html[i] === '{') depth++;
  else if (html[i] === '}' && --depth === 0) { end = i; break; }
}
const monsters = new Function('return (' + html.slice(open, end + 1) + ')')();

// QUESTS: nagrody (w tym przedmioty) — serwer wylicza z nich przedmioty uprawnione po ukończeniu questa.
const qs = html.indexOf('const QUESTS={');
if (qs < 0) throw new Error('Nie znaleziono QUESTS');
const qo = html.indexOf('{', qs);
let qd = 0, qe = -1;
for (let i = qo; i < html.length; i++) { if (html[i] === '{') qd++; else if (html[i] === '}' && --qd === 0) { qe = i; break; } }
const questsRaw = new Function('return (' + html.slice(qo, qe + 1) + ')')();
const quests = {};
for (const [id, q] of Object.entries(questsRaw)) quests[id] = { reward: { gold: q.reward.gold || 0, exp: q.reward.exp || 0, item: q.reward.item || null } };

const maps = {};
const headers = [];
const re = /id:'(\w+)',\s*name:'[^']*',\s*levelRange:\[(\d+),\s*(\d+)\]/g;
let m;
while ((m = re.exec(html))) {
  const ms = html.indexOf('monsterSpawns:[', m.index);
  const next = html.indexOf("id:'", m.index + 10);
  if (ms < 0) continue;
  const close = html.indexOf(']', ms);
  const spawns = [];
  const sre = /\{\s*id:'([\w-]+)',\s*tpl:'(\w+)',\s*x:(-?\d+),\s*y:(-?\d+)(?:,\s*radius:(\d+))?/g;
  const body = html.slice(ms, close);
  let s;
  while ((s = sre.exec(body))) spawns.push({ id: s[1], tpl: s[2], x: +s[3], y: +s[4], radius: s[5] ? +s[5] : 3 });
  const chests = [], shops = {};
  headers.push({ id: m[1], from: m.index });
  maps[m[1]] = { levelRange: [+m[2], +m[3]], spawns, chests, shops };
}
// skrzynie i sklepy NPC: szukamy w obrębie fragmentu pliku należącego do danej mapy
headers.forEach((h, i) => {
  const seg = html.slice(h.from, i + 1 < headers.length ? headers[i + 1].from : html.length);
  const cre = /\{\s*id:'([\w-]+)',\s*x:(\d+),\s*y:(\d+),\s*loot:\[([^\]]*)\]([^}]*)\}/g;
  let c;
  while ((c = cre.exec(seg))) {
    const loot = [...c[4].matchAll(/'(\w+)'/g)].map((x) => x[1]);
    const qm = /quest:'(\w+)'/.exec(c[5]);
    maps[h.id].chests.push({ id: c[1], x: +c[2], y: +c[3], loot, epic: /epic:true/.test(c[5]), quest: qm ? qm[1] : null });
  }
  const nre = /\{\s*id:'(\w+)',\s*name:'[^']*',[^{}]*?shop:\[([^\]]*)\]/g;
  let n;
  while ((n = nre.exec(seg))) maps[h.id].shops[n[1]] = [...n[2].matchAll(/'(\w+)'/g)].map((x) => x[1]);
});

const total = Object.values(maps).reduce((a, x) => a + x.spawns.length, 0);
const expected = (html.match(/\btpl:'\w+'/g) || []).length;
for (const mp of Object.values(maps)) for (const sp of mp.spawns) if (!monsters[sp.tpl]) throw new Error('Nieznany szablon ' + sp.tpl);
console.log(`Potwory: ${Object.keys(monsters).length}, mapy: ${Object.keys(maps).length}, punkty odradzania: ${total} (wystąpień tpl w pliku: ${expected})`);
const nChests = Object.values(maps).reduce((a, x) => a + x.chests.length, 0), nShops = Object.values(maps).reduce((a, x) => a + Object.keys(x.shops).length, 0);
console.log(`Skrzynie: ${nChests} (w pliku: ${(html.match(/loot:\[/g) || []).length}), sklepy NPC: ${nShops}, questy: ${Object.keys(quests).length}`);
fs.writeFileSync(path.join(__dirname, '..', 'src', 'worlddata.json'), JSON.stringify({ monsters, maps, quests }, null, 1));

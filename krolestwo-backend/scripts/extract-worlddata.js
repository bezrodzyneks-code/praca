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

const maps = {};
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
  maps[m[1]] = { levelRange: [+m[2], +m[3]], spawns };
}

const total = Object.values(maps).reduce((a, x) => a + x.spawns.length, 0);
const expected = (html.match(/\btpl:'\w+'/g) || []).length;
for (const mp of Object.values(maps)) for (const sp of mp.spawns) if (!monsters[sp.tpl]) throw new Error('Nieznany szablon ' + sp.tpl);
console.log(`Potwory: ${Object.keys(monsters).length}, mapy: ${Object.keys(maps).length}, punkty odradzania: ${total} (wystąpień tpl w pliku: ${expected})`);
fs.writeFileSync(path.join(__dirname, '..', 'src', 'worlddata.json'), JSON.stringify({ monsters, maps }, null, 1));

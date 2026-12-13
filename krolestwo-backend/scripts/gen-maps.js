'use strict';
// Generator nowych lokacji (miasta + mapy z potworami). Wstawia gotowy, jawny kod do public/index.html
// między znacznikami  /* BEGIN GEN ... */ ... /* END GEN ... */  oraz tworzy db/06_world.sql.
// Dlaczego generator, a nie kod w przeglądarce: scripts/extract-worlddata.js czyta mapy, potwory i questy z index.html
// jako zwykły tekst, więc muszą tam być zapisane literalnie.
//
// Użycie:  node scripts/gen-maps.js   (potem:  npm run extract-world)
// Zmiana układu/potworów: edytuj tabele poniżej i uruchom ponownie — wygenerowane bloki są nadpisywane.
const fs = require('fs');
const path = require('path');

const CLIENT = require('./lib/client');
const SQL = path.join(__dirname, '..', 'db', '06_world.sql');

// ---------------------------------------------------------------- narzędzia
function rngS(seed) {
  let h = 2166136261;
  for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const q = (s) => "'" + String(s).replace(/'/g, '') + "'";   // literał tekstowy (bez apostrofów — parser world.json ich nie obsługuje)

// ---------------------------------------------------------------- potwory (wzory zgodne z krzywą gry)
function stats(lvl, role) {
  let hp = 14 + 0.12 * lvl * lvl + 2.2 * lvl, atk = 1 + 0.85 * lvl, exp = 8 + 0.07 * lvl * lvl + 1.6 * lvl;
  let gold = exp * 0.45;
  if (role === 'elite') { hp *= 3.4; atk *= 1.3; exp *= 4; gold *= 4.5; }
  if (role === 'boss') { hp *= 8; atk *= 1.6; exp *= 9; gold *= 12; }
  return { hp: Math.round(hp), atk: Math.round(atk), exp: Math.round(exp), gold: Math.round(gold) };
}
const MONSTERS = [];   // { code, name, kind, lvl, role }
function mon(code, name, kind, lvl, role) { MONSTERS.push({ code, name, kind, lvl, role: role || 'normal', ...stats(lvl, role) }); return code; }

// ---------------------------------------------------------------- rozmiary istniejących map i ich portale (do omijania kolizji)
const SIZES = {
  town: [30, 22], cemetery: [28, 20], forest: [32, 24], swamp: [26, 20], ruins: [30, 22], mountains: [30, 22], cave: [22, 16],
  demonlands: [28, 20], fortress: [26, 22], farm: [32, 22], crypt: [24, 18], grove: [28, 22], mine: [30, 20], witchhut: [16, 12],
  shadowrealm: [28, 22], dunes: [30, 22], icecitadel: [26, 22], forge: [28, 20],
};
const LEVEL_NAMES = { farm: 'Opuszczone Pola', dunes: 'Wydmy Skorpionów', grove: 'Przeklęty Gaj', icecitadel: 'Lodowa Cytadela', forge: 'Wulkaniczne Kuźnie' };

// ---------------------------------------------------------------- definicje lokacji
// side: N/S/W/E. Dla map z potworami: reg = zwykłe potwory, elite, boss.
const ITEMS_T1 = ['sword1', 'armor1', 'helm1', 'boots1'], ITEMS_T2 = ['sword2', 'armor2', 'helm2', 'boots2', 'ring1', 'amulet1'], ITEMS_T3 = ['cloak1', 'blade1', 'ring2'];
const tierItems = (lvl) => (lvl < 12 ? ITEMS_T1 : lvl < 30 ? ITEMS_T2 : ITEMS_T3);

const CITY_SHOP_LOW = ['sword1', 'sword2', 'armor1', 'armor2', 'helm1', 'helm2', 'boots1', 'boots2'];
const CITY_SHOP_HIGH = ['sword2', 'armor2', 'helm2', 'boots2', 'blade1', 'cloak1'];
// Ekwipunek wysokich poziomów (Etap O): komplet Wojownika danego tieru; klient i serwer dokładają odpowiedniki dla Maga i Łotra.
const CITY_TIERS = { harbor: [], oasis: [4], stonewatch: [4, 5], frostkeep: [5, 6], emberhold: [6] };
const tierGear = (ts) => ts.flatMap((t) => ['weapon', 'chest', 'head', 'boots'].map((s) => 'w' + t + '_' + s));
const tierJewel = (ts) => ts.flatMap((t) => ['ring', 'amulet', 'cloak'].map((s) => 'j' + t + '_' + s));

const MAPS = [
  // --- wschód, niski poziom
  { id: 'meadow', name: 'Łąki Świtu', range: [2, 5], size: [30, 22], base: 'grass', alt: 'grass2', path: 'path', ambient: 'farm', arch: 'open', pond: ['water', 1], deco: [['bush', 12], ['tree', 8]],
    reg: [mon('boar', 'Dzik Łąkowy', 'wolf', 3), mon('wildhare', 'Wściekły Zając', 'rat', 2), mon('roadbandit', 'Rabuś Drogowy', 'goblin', 4)], pos: [112, 88] },
  { id: 'harbor', name: 'Port Mgieł', city: true, range: [6, 10], base: 'grass', alt: 'sand', path: 'path', ambient: 'town', water: true, shop: 'low', pos: [112, 74], tier: 8,
    quest: ['coast', 0], theme: 'portowe' },
  { id: 'coast', name: 'Wybrzeże Rozbitków', range: [9, 13], size: [32, 22], base: 'sand', alt: 'dirt', path: 'path', ambient: 'farm', arch: 'river', river: 'water', deco: [['rock', 10], ['rubble', 8], ['deadtree', 5]],
    reg: [mon('crab', 'Krab Przybrzeżny', 'spider', 10), mon('pirate', 'Pirat Maruder', 'goblin', 11)], elite: mon('cannoneer', 'Kanonier Piratów', 'orc', 12, 'elite'), pos: [112, 60] },
  { id: 'shipwreck', name: 'Wrak Galeonu', range: [14, 18], size: [28, 20], base: 'floor', alt: 'mud', path: 'stone', ambient: 'swamp', darkness: 0.3, arch: 'ruin', deco: [['rubble', 10], ['column', 0]],
    reg: [mon('drowned', 'Utopiec', 'skeleton', 15), mon('crewghost', 'Widmo Załogi', 'ghost', 16)], elite: mon('firstmate', 'Oficer Zjawa', 'skeleton', 17, 'elite'), boss: mon('ghostcaptain', 'Kapitan Zjawa', 'skeleton', 18, 'boss'), pos: [112, 46] },
  { id: 'shoals', name: 'Mielizny Syren', range: [19, 23], size: [32, 22], base: 'sand', alt: 'water', path: 'path', ambient: 'swamp', arch: 'open', pond: ['water', 3], deco: [['rock', 8], ['rubble', 6]],
    reg: [mon('siren', 'Syrena Zguby', 'druid', 20), mon('reefcrab', 'Rafowy Krab', 'spider', 21)], elite: mon('seaserpent', 'Morski Wąż', 'dragon', 22, 'elite'), pos: [138, 60] },
  { id: 'canyon', name: 'Kanion Zachodu', range: [23, 27], size: [34, 22], base: 'dirt', alt: 'sand', path: 'path', ambient: 'farm', arch: 'river', river: 'deepwater', deco: [['rock', 22], ['rubble', 6]],
    reg: [mon('raider', 'Najeźdźca Kanionu', 'goblin', 24), mon('canyonspider', 'Pająk Kanionu', 'spider', 25), mon('canyonbeast', 'Kanionowy Bies', 'wolf', 26)], elite: mon('rockworm', 'Skalny Czerw', 'spider', 27, 'elite'), pos: [138, 74] },
  { id: 'sunken', name: 'Zatopiona Świątynia', range: [24, 28], size: [28, 20], base: 'stone', alt: 'mud', path: 'stone', ambient: 'crypt', darkness: 0.4, arch: 'ruin', deco: [['rubble', 8]],
    reg: [mon('drownedpriest', 'Utopiony Kapłan', 'druid', 25), mon('seaorc', 'Morski Ork', 'orc', 26), mon('coralghost', 'Koralowe Widmo', 'ghost', 27)], elite: mon('deepguard', 'Strażnik Głębin', 'orc', 27, 'elite'), boss: mon('kraken', 'Kraken', 'dragon', 28, 'boss'), pos: [138, 46] },
  // --- zachód
  { id: 'oasis', name: 'Oaza Karawan', city: true, range: [18, 22], base: 'sand', alt: 'dirt', path: 'path', ambient: 'town', water: true, shop: 'low', pos: [12, 60], tier: 20, quest: ['moors', 0], theme: 'pustynne' },
  { id: 'moors', name: 'Wrzosowiska', range: [12, 16], size: [32, 22], base: 'grass2', alt: 'mud', path: 'dirt', ambient: 'cemetery', arch: 'open', pond: ['water', 2], deco: [['deadtree', 8], ['rock', 8], ['bush', 10]],
    reg: [mon('heathwolf', 'Wilk Wrzosowisk', 'wolf', 13), mon('hag', 'Wrzosowa Jędza', 'druid', 14), mon('bogwisp', 'Błędny Ognik', 'ghost', 15)], elite: mon('moorbeast', 'Bestia Wrzosowisk', 'orc', 15, 'elite'), pos: [12, 46] },
  { id: 'barrow', name: 'Kurhany Zapomnianych', range: [17, 21], size: [28, 22], base: 'gravepath', alt: 'dirt', path: 'stone', ambient: 'crypt', darkness: 0.35, arch: 'ruin', deco: [['sarcophagus', 6], ['rubble', 8]],
    reg: [mon('barrowwight', 'Upiór Kurhanu', 'skeleton', 18), mon('gravethief', 'Rabuś Grobów', 'goblin', 19)], elite: mon('barrowknight', 'Rycerz Kurhanu', 'skeleton', 20, 'elite'), boss: mon('barrowking', 'Król Kurhanu', 'skeleton', 21, 'boss'), pos: [12, 32] },
  { id: 'stonewatch', name: 'Strażnica Kamienna', city: true, range: [24, 28], base: 'stone', alt: 'grass', path: 'path', ambient: 'town', shop: 'high', pos: [12, 18], tier: 26, quest: ['highlands', 0], theme: 'górskie' },
  { id: 'highlands', name: 'Wyżyny Wichrów', range: [24, 28], size: [32, 22], base: 'stone', alt: 'snow', path: 'dirt', ambient: 'mountains', arch: 'open', pond: ['water', 1], deco: [['rock', 26], ['deadtree', 4]],
    reg: [mon('windwolf', 'Wilk Wichru', 'wolf', 24), mon('harpy', 'Harpia Wichrów', 'ghost', 25), mon('hilltroll', 'Górski Troll', 'orc', 26)], elite: mon('stonegiant', 'Kamienny Olbrzym', 'orc', 27, 'elite'), boss: mon('stormroc', 'Gromowy Rok', 'dragon', 28, 'boss'), pos: [12, 5] },
  // --- północ (lód)
  { id: 'tundra', name: 'Tundra Wilczych Cieni', range: [33, 37], size: [32, 22], base: 'snow', alt: 'stone', path: 'path', ambient: 'mountains', arch: 'open', pond: ['water', 2], deco: [['rock', 14], ['deadtree', 8]],
    reg: [mon('snowwolf', 'Wilk Śnieżny', 'wolf', 33), mon('frostspirit', 'Mroźny Duch', 'ghost', 34), mon('iceorc', 'Lodowy Ork', 'orc', 35)], elite: mon('mammoth', 'Mamut Tundry', 'orc', 36, 'elite'), pos: [34, 32] },
  { id: 'frostkeep', name: 'Warownia Lodu', city: true, range: [33, 37], base: 'snow', alt: 'stone', path: 'stone', ambient: 'town', shop: 'high', pos: [34, 18], tier: 35, quest: ['glacier', 0], theme: 'mroźne' },
  { id: 'glacier', name: 'Lodowiec Wieczny', range: [38, 42], size: [30, 22], base: 'snow', alt: 'stone', path: 'stone', ambient: 'icecitadel', darkness: 0.15, arch: 'ruin', deco: [['crystal', 8], ['rock', 8]],
    reg: [mon('iceelem', 'Lodowy Żywiołak', 'ghost', 39), mon('iceguard', 'Lodowy Strażnik', 'skeleton', 40)], elite: mon('frostdrake', 'Młody Smok Lodu', 'dragon', 41, 'elite'), boss: mon('glacierlord', 'Pan Lodowca', 'dragon', 42, 'boss'), pos: [34, 5] },
  // --- wschód (ogień)
  { id: 'obsidian', name: 'Obsydianowa Pustynia', range: [38, 42], size: [32, 22], base: 'ash', alt: 'sand', path: 'stone', ambient: 'forge', arch: 'river', river: 'lava', deco: [['rock', 18], ['crystal', 4]],
    reg: [mon('obsscorp', 'Obsydianowy Skorpion', 'spider', 39), mon('glassimp', 'Szklany Diabeł', 'demon', 40)], elite: mon('obsgolem', 'Obsydianowy Golem', 'orc', 41, 'elite'), pos: [112, 32] },
  { id: 'emberhold', name: 'Ostoja Żaru', city: true, range: [43, 47], base: 'ash', alt: 'stone', path: 'stone', ambient: 'town', shop: 'high', pos: [88, 18], tier: 45, quest: ['ashfields', 0], theme: 'ogniste' },
  { id: 'ashfields', name: 'Popielne Pola', range: [43, 47], size: [32, 22], base: 'ash', alt: 'dirt', path: 'stone', ambient: 'demonlands', arch: 'river', river: 'lava', deco: [['rock', 16], ['deadtree', 6]],
    reg: [mon('ashrev', 'Popielny Upiór', 'ghost', 44), mon('hellhound', 'Piekielny Ogar', 'wolf', 45), mon('emberdemon', 'Demon Żaru', 'demon', 46)], elite: mon('ashgolem', 'Popielny Golem', 'orc', 46, 'elite'), boss: mon('ashprince', 'Książę Popiołów', 'demon', 47, 'boss'), pos: [88, 5] },
  { id: 'spire', name: 'Iglica Burz', range: [44, 48], size: [28, 22], base: 'stone', alt: 'snow', path: 'stone', ambient: 'fortress', darkness: 0.2, arch: 'ruin', deco: [['crystal', 10], ['column', 0]],
    reg: [mon('stormspirit', 'Burzowy Duch', 'ghost', 45), mon('skyknight', 'Rycerz Burz', 'skeleton', 46), mon('thunderimp', 'Piorunowy Demon', 'demon', 46)], elite: mon('thunderdrake', 'Gromowy Smok', 'dragon', 47, 'elite'), pos: [112, 18] },
  { id: 'wasteland', name: 'Pustkowia Zapomnienia', range: [48, 50], size: [30, 22], base: 'ash', alt: 'floor', path: 'floor', ambient: 'shadowrealm', darkness: 0.3, arch: 'ruin', deco: [['crystal', 8], ['rubble', 8]],
    reg: [mon('voidstalker', 'Łowca Pustki', 'demon', 48), mon('voidhound', 'Ogar Pustki', 'wolf', 49), mon('wastewraith', 'Widmo Pustkowi', 'ghost', 49)], elite: mon('voidgolem', 'Golem Pustki', 'orc', 50, 'elite'), boss: mon('wastetitan', 'Tytan Pustkowi', 'orc', 50, 'boss'), pos: [112, 5] },
];

// połączenia: [mapa A, strona A, mapa B, strona B]
const LINKS = [
  ['farm', 'E', 'meadow', 'W'], ['meadow', 'N', 'harbor', 'S'], ['harbor', 'N', 'coast', 'S'], ['coast', 'N', 'shipwreck', 'S'], ['coast', 'E', 'shoals', 'W'],
  ['harbor', 'E', 'canyon', 'W'], ['shoals', 'N', 'sunken', 'S'],
  ['dunes', 'W', 'oasis', 'E'], ['grove', 'W', 'moors', 'E'], ['moors', 'N', 'barrow', 'S'], ['barrow', 'N', 'stonewatch', 'S'], ['stonewatch', 'N', 'highlands', 'S'],
  ['icecitadel', 'N', 'tundra', 'S'], ['tundra', 'N', 'frostkeep', 'S'], ['frostkeep', 'N', 'glacier', 'S'],
  ['forge', 'N', 'emberhold', 'S'], ['emberhold', 'N', 'ashfields', 'S'], ['forge', 'E', 'obsidian', 'W'], ['obsidian', 'N', 'spire', 'S'], ['spire', 'N', 'wasteland', 'S'],
];

// ---------------------------------------------------------------- geometria portali
const byId = Object.fromEntries(MAPS.map((m) => [m.id, m]));
for (const m of MAPS) if (m.city) m.size = [30, 22];
const sizeOf = (id) => (byId[id] ? byId[id].size : SIZES[id]);
function rectFor(id, side) {
  const [w, h] = sizeOf(id);
  if (side === 'N') return { x: Math.floor(w / 2) - 2, y: 0, w: 4, h: 1 };
  if (side === 'S') return { x: Math.floor(w / 2) - 2, y: h - 1, w: 4, h: 1 };
  if (side === 'W') return { x: 0, y: Math.floor(h / 2) - 2, w: 1, h: 4 };
  return { x: w - 1, y: Math.floor(h / 2) - 2, w: 1, h: 4 };
}
function insideOf(id, side) {   // pole tuż za portalem po stronie mapy id (tam wchodzi gracz)
  const r = rectFor(id, side), [w, h] = sizeOf(id);
  if (side === 'N') return { x: r.x + 1, y: 1 };
  if (side === 'S') return { x: r.x + 1, y: h - 2 };
  if (side === 'W') return { x: 1, y: r.y + 1 };
  return { x: w - 2, y: r.y + 1 };
}
const linksOf = {};   // id -> [{side, to, toSide}]
for (const [a, sa, b, sb] of LINKS) {
  (linksOf[a] = linksOf[a] || []).push({ side: sa, to: b, toSide: sb });
  (linksOf[b] = linksOf[b] || []).push({ side: sb, to: a, toSide: sa });
}
const nameOf = (id) => (byId[id] ? byId[id].name : (LEVEL_NAMES[id] || id));
function portalLiteral(id, l) {
  const r = rectFor(id, l.side), s = insideOf(l.to, l.toSide);
  return `{x:${r.x},y:${r.y},w:${r.w},h:${r.h},targetMap:${q(l.to)},spawnX:${s.x},spawnY:${s.y},label:${q(nameOf(l.to))}}`;
}

// ---------------------------------------------------------------- generowanie map
const NAMES_M = ['Aldric', 'Borin', 'Cedrik', 'Dariusz', 'Edmund', 'Fergus', 'Gavin', 'Harald', 'Ivar', 'Joren', 'Kasper', 'Leif', 'Marek', 'Nils', 'Osric', 'Piotr', 'Rolf', 'Stefan', 'Tomas', 'Ulrik'];
const NAMES_F = ['Agna', 'Brisa', 'Cyla', 'Dana', 'Elsa', 'Freya', 'Greta', 'Hilda', 'Ilsa', 'Jorna', 'Kira', 'Lena', 'Mira', 'Nora', 'Olga', 'Runa', 'Sigrid', 'Tessa', 'Una', 'Vera'];
const pick = (arr, r) => arr[Math.floor(r() * arr.length)];

function reward(lvl, mult) { return { gold: Math.round((0.52 * lvl * lvl + 30) * mult), exp: Math.round((0.78 * lvl * lvl + 30) * mult) }; }

const OUT = { monsters: [], quests: [], maps: [], links: [], nodes: {}, order: [] };

function emitMonsters() {
  for (const m of MONSTERS) {
    const extra = m.role === 'elite' ? ', elite:true' : m.role === 'boss' ? ', boss:true' : '';
    OUT.monsters.push(`  ${m.code}: {name:${q(m.name)}, kind:${q(m.kind)}, lvl:${m.lvl}, hp:${m.hp}, atk:${m.atk}, exp:${m.exp}, gold:${m.gold}${extra}},`);
  }
}

function addQuest(id, giver, name, desc, type, extra, lvl, mult, item) {
  const r = reward(lvl, mult);
  OUT.quests.push(`  ${id}:{id:${q(id)}, giver:${q(giver)}, name:${q(name)}, desc:${q(desc)},\n    type:${q(type)}, ${extra}, reward:{gold:${r.gold},exp:${r.exp},item:${q(item)}}},`);
}

function genCity(m) {
  const [w, h] = m.size, id = m.id, r = rngS(id);
  const links = linksOf[id] || [];
  const nm = () => pick(NAMES_M, r), nf = () => pick(NAMES_F, r);
  const lvl = m.tier;
  const items = tierItems(lvl);
  const shopSmith = (m.shop === 'low' ? CITY_SHOP_LOW : CITY_SHOP_HIGH).concat(tierGear(CITY_TIERS[id] || []));
  const gaps = [];
  for (const l of links) {
    const rc = rectFor(id, l.side);
    if (l.side === 'N' || l.side === 'S') gaps.push(`{side:${q(l.side.toLowerCase())},from:${rc.x - 1},to:${rc.x + rc.w}}`);
    else gaps.push(`{side:${q(l.side.toLowerCase())},from:${rc.y - 1},to:${rc.y + rc.h}}`);
  }
  const L = [];
  L.push(`(function(){`);
  L.push(`  const w=${w},h=${h};`);
  L.push(`  const ground=makeGround(w,h,${q(m.base)});`);
  L.push(`  scatterTiles(ground,rngFor(${q(id + '-g')}),${q(m.alt)},6,3,3);`);
  L.push(`  fillRect(ground,10,7,10,8,${q(m.path)});`);
  for (const l of links) {
    const rc = rectFor(id, l.side), cx = rc.x + (rc.w > 1 ? 2 : 0), cy = rc.y + (rc.h > 1 ? 2 : 0);
    L.push(`  pathLine(ground,${cx},${cy},15,11,${q(m.path)},3);`);
  }
  L.push(`  fillCircle(ground,15,11,2,'stone');`);
  if (m.water) L.push(`  fillRect(ground,2,18,5,3,'water'); fillRect(ground,24,2,4,3,'water');`);
  L.push(`  const objects=[];`);
  L.push(`  lineBorder(objects,w,h,'fence',[${gaps.join(',')}]);`);
  L.push(`  [[6,6],[20,6],[6,14],[20,14]].forEach(([bx,by])=>{ for(let yy=by;yy<by+3;yy++) for(let xx=bx;xx<bx+4;xx++) objects.push({x:xx,y:yy,type:'woodwall'}); });`);
  L.push(`  objects.push({x:15,y:11,type:'well'}); objects.push({x:9,y:10,type:'torch'}); objects.push({x:9,y:12,type:'torch'}); objects.push({x:15,y:7,type:'crystal'});`);
  L.push(`  const pz=[${links.map((l) => { const rc = rectFor(id, l.side); return `[${rc.x - 3},${rc.y - 3},${rc.x + rc.w + 2},${rc.y + rc.h + 2}]`; }).join(',')}];`);
  L.push(`  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='stone'||(x>=10&&x<=19&&y>=7&&y<=14)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||[[8,9],[22,9],[8,17],[22,17],[15,5],[12,12],[15,11]].some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||objects.some(o=>o.x===x&&o.y===y);`);
  L.push(`  scatterObjects(objects,rngFor(${q(id + '-b')}),1,1,w-2,h-2,'bush',10,avoid);`);
  L.push(`  scatterObjects(objects,rngFor(${q(id + '-t')}),1,1,w-2,h-2,'tree',${m.base === 'snow' || m.base === 'ash' || m.base === 'stone' ? 3 : 7},avoid);`);
  const qn = (m.quest ? m.quest[0] : null);
  const targetReg = qn ? byId[qn].reg[m.quest[1]] : null;
  const qdef = targetReg ? MONSTERS.find((x) => x.code === targetReg) : null;
  const npcs = [];
  npcs.push(`{id:${q(id + '_smith')}, name:${q('Kowal ' + nm())}, x:8,y:9, role:'blacksmith', color:'#8a5a2c', lines:[${q('Stal z ' + m.theme + 'ych stron. Zajrzyj do kuźni.')}], shop:[${shopSmith.map(q).join(',')}]}`);
  npcs.push(`{id:${q(id + '_alch')}, name:${q('Alchemiczka ' + nf())}, x:22,y:9, role:'alchemist', color:'#5a2c8a', lines:['Mikstury na każdą okazję.'], shop:['potion1','potion2']}`);
  npcs.push(`{id:${q(id + '_inn')}, name:${q('Karczmarz ' + nm())}, x:8,y:17, role:'innkeeper', color:'#8a2c2c', lines:['Odpocznij, podróżniku. Uzdrowię cię za drobną opłatą.'], heal:true}`);
  npcs.push(`{id:${q(id + '_merch')}, name:${q('Kupiec ' + nm())}, x:22,y:17, role:'merchant', color:'#2c6a8a', lines:['Kupię i sprzedam wszystko, co się przyda.'], shop:[${['amulet1','ring1','ring2','cloak1','bag1'].concat(tierJewel(CITY_TIERS[id] || [])).map(q).join(',')}]}`);
  if (qdef) {
    npcs.push(`{id:${q(id + '_quest')}, name:${q('Zleceniodawca ' + nm())}, x:15,y:5, role:'quest', color:'#4a4a52', lines:[${q('W okolicy robi się niebezpiecznie: ' + qdef.name + '. Pomożesz?')}], quest:${q('q_' + id)}}`);
    addQuest('q_' + id, id + '_quest', 'Zlecenie z ' + m.name, `Pokonaj 6 potworów: ${qdef.name} w lokacji ${byId[qn].name}.`, 'kill', `targetKinds:[${q(qdef.code)}], count:6`, qdef.lvl, 1, pick(items, r));
  }
  L.push(`  WORLD_MAPS.${id}={`);
  L.push(`    id:${q(id)}, name:${q(m.name)}, levelRange:[${m.range[0]},${m.range[1]}], width:w, height:h, ground, objects,`);
  L.push(`    ambient:${q(m.ambient)}, city:true,`);
  L.push(`    npcs:[`);
  npcs.forEach((n) => L.push(`      ${n},`));
  L.push(`    ],`);
  L.push(`    monsterSpawns:[],`);
  L.push(`    chests:[{id:${q(id + '_c1')},x:15,y:9,loot:['potion1','potion2']}],`);
  L.push(`    portals:[${links.map((l) => portalLiteral(id, l)).join(',\n      ')}],`);
  const first = links[0], sp = insideOf(id, first.side);
  L.push(`    spawn:{x:${sp.x},y:${sp.y}},`);
  L.push(`  };`);
  L.push(`})();`);
  return L.join('\n');
}

function genWild(m) {
  const [w, h] = m.size, id = m.id, r = rngS(id);
  const links = linksOf[id] || [];
  const blocked = [];                // prostokąty niedostępne dla potworów [x0,y0,x1,y1]
  const fixedObjs = [];              // [x,y,type]
  const L = [];
  L.push(`(function(){`);
  L.push(`  const w=${w},h=${h};`);
  L.push(`  const ground=makeGround(w,h,${q(m.base)});`);
  L.push(`  scatterTiles(ground,rngFor(${q(id + '-g')}),${q(m.alt === 'water' ? 'sand' : m.alt)},8,3,4);`);
  const entries = links.map((l) => { const rc = rectFor(id, l.side); return { l, rc, cx: rc.x + (rc.w > 1 ? 2 : 0), cy: rc.y + (rc.h > 1 ? 2 : 0) }; });
  const pzs = entries.map((e) => [e.rc.x - 3, e.rc.y - 3, e.rc.x + e.rc.w + 2, e.rc.y + e.rc.h + 2]);
  const mx = Math.floor(w / 2), my = Math.floor(h / 2);
  // ścieżki od portali do środka
  for (const e of entries) L.push(`  pathLine(ground,${e.cx},${e.cy},${mx},${my},${q(m.path)},3);`);
  if (m.arch === 'ruin') {
    const cw = Math.min(14, w - 10), ch = Math.min(9, h - 8), x0 = mx - Math.floor(cw / 2), y0 = my - Math.floor(ch / 2);
    L.push(`  fillRect(ground,${x0},${y0},${cw},${ch},${q(m.path)});`);
    for (const [dx, dy] of [[1, 1], [cw - 2, 1], [1, ch - 2], [cw - 2, ch - 2], [Math.floor(cw / 2), 1], [Math.floor(cw / 2), ch - 2]]) fixedObjs.push([x0 + dx, y0 + dy, m.deco.some((d) => d[0] === 'crystal') ? 'crystal' : 'column']);
    fixedObjs.push([mx, my, 'statue']);
    L.push(`  // dziedziniec ${cw}x${ch}`);
  } else if (m.arch === 'river') {
    const horiz = r() < 0.5, band = 3;
    if (horiz) { const y0 = Math.floor(h / 4) + Math.floor(r() * 2); L.push(`  pathLine(ground,${mx},2,${mx},${h - 3},${q(m.path)},3);`); L.push(`  riverFill(ground,0,${y0},w,${band},${q(m.river)});`); blocked.push([0, y0, w - 1, y0 + band - 1]); }
    else { const x0 = Math.floor(w / 3) + Math.floor(r() * 3); L.push(`  pathLine(ground,2,${my},${w - 3},${my},${q(m.path)},3);`); L.push(`  riverFill(ground,${x0},0,${band},h,${q(m.river)});`); blocked.push([x0, 0, x0 + band - 1, h - 1]); }
    L.push(`  // rzeka/lawa przecięta mostami tam, gdzie biegną ścieżki`);
  } else if (m.pond) {
    const [tile, n] = m.pond;
    for (let i = 0; i < n; i++) {
      for (let t = 0; t < 40; t++) {
        const pw = 4 + Math.floor(r() * 3), ph = 3 + Math.floor(r() * 2), px = 3 + Math.floor(r() * (w - pw - 6)), py = 3 + Math.floor(r() * (h - ph - 6));
        const hitsPath = entries.some((e) => distSeg(px + pw / 2, py + ph / 2, e.cx, e.cy, mx, my) < 4 + Math.max(pw, ph) / 2);
        const hitsOther = blocked.some((b) => px < b[2] + 2 && px + pw > b[0] - 2 && py < b[3] + 2 && py + ph > b[1] - 2);
        if (hitsPath || hitsOther) continue;
        L.push(`  fillRect(ground,${px - 1},${py - 1},${pw + 2},${ph + 2},${q(m.alt === 'water' ? 'sand' : m.base)}); fillRect(ground,${px},${py},${pw},${ph},${q(tile)});`);
        blocked.push([px - 1, py - 1, px + pw, py + ph]);
        break;
      }
    }
  }
  const pzCheck = (x, y) => pzs.some((z) => x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]);
  // kandydaci na spawny
  const cands = [];
  for (let x = 3; x <= w - 4; x += 3) for (let y = 3; y <= h - 4; y += 3) {
    if (blocked.some((b) => x >= b[0] - 1 && x <= b[2] + 1 && y >= b[1] - 1 && y <= b[3] + 1)) continue;
    if (fixedObjs.some((o) => Math.abs(o[0] - x) <= 1 && Math.abs(o[1] - y) <= 1)) continue;
    if (pzCheck(x, y)) continue;
    cands.push([x, y]);
  }
  const entry = insideOf(id, links[0].side);
  const far = cands.filter((c) => Math.hypot(c[0] - entry.x, c[1] - entry.y) > 7);
  // tasowanie
  for (let i = far.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [far[i], far[j]] = [far[j], far[i]]; }
  const spawns = [], used = [];
  const take = (pred) => { const i = far.findIndex((c) => pred(c) && used.every((u) => Math.hypot(u[0] - c[0], u[1] - c[1]) >= 4)); if (i < 0) return null; const c = far.splice(i, 1)[0]; used.push(c); return c; };
  const farthest = (arr) => arr.slice().sort((a, b) => Math.hypot(b[0] - entry.x, b[1] - entry.y) - Math.hypot(a[0] - entry.x, a[1] - entry.y))[0];
  let boss = null;
  if (m.boss) { const c = farthest(far); if (c) { far.splice(far.indexOf(c), 1); used.push(c); boss = c; spawns.push(`{id:${q(id + '_boss')},tpl:${q(m.boss)},x:${c[0]},y:${c[1]},radius:0, boss:true}`); } }
  if (m.elite) { const c = take(() => true); if (c) spawns.push(`{id:${q(id + '_elite')},tpl:${q(m.elite)},x:${c[0]},y:${c[1]},radius:2}`); }
  const total = Math.min(9, 6 + Math.floor((w * h) / 200));
  let k = 0;
  while (spawns.length < total) { const c = take(() => true); if (!c) break; spawns.push(`{id:${q(id + '_m' + (k + 1))},tpl:${q(m.reg[k % m.reg.length])},x:${c[0]},y:${c[1]},radius:3}`); k++; }
  const keepPts = used.slice();
  // NPC zlecający (blisko wejścia), skrzynie (daleko)
  const npcPos = [entry.x + (links[0].side === 'W' ? 3 : links[0].side === 'E' ? -3 : 2), entry.y + (links[0].side === 'N' ? 3 : links[0].side === 'S' ? -3 : 2)];
  keepPts.push(npcPos);
  const chestPts = [];
  for (let i = 0; i < 2; i++) { const c = take(() => true) || [4 + i * 5, 4]; chestPts.push(c); keepPts.push(c); }
  L.push(`  const objects=[];`);
  for (const o of fixedObjs) L.push(`  objects.push({x:${o[0]},y:${o[1]},type:${q(o[2])}});`);
  L.push(`  const keep=${JSON.stringify(keepPts.concat([[entry.x, entry.y]]))};`);
  L.push(`  const pz=${JSON.stringify(pzs)};`);
  L.push(`  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);`);
  for (const [type, n] of m.deco) if (n > 0) L.push(`  scatterObjects(objects,rngFor(${q(id + '-' + type)}),1,1,w-2,h-2,${q(type)},${n},avoid);`);
  // ścieżki zostawiamy czyste, kamienne/ścieżkowe podłoże dziedzińca też (avoid sprawdza tylko 'path'/'bridge')
  const regs = m.reg.map((c) => MONSTERS.find((x) => x.code === c));
  const midLvl = Math.round((m.range[0] + m.range[1]) / 2);
  const items = tierItems(midLvl);
  const npcs = [];
  const qlist = regs.slice(0, 2);
  npcs.push(`{id:${q(id + '_q')}, name:${q((r() < 0.5 ? 'Łowca ' : 'Wędrowiec ') + pick(NAMES_M, r))}, x:${npcPos[0]},y:${npcPos[1]}, role:'quest', color:${q(pick(['#6a4a8a', '#4a6a8a', '#8a6a4a', '#4a8a6a'], r))}, lines:[${q('Okolica jest niebezpieczna: ' + qlist.map((x) => x.name).join(', ') + '. Pomóż mi.')}], quest:${q('q_' + id)}}`);
  addQuest('q_' + id, id + '_q', 'Łowy: ' + m.name, `Pokonaj 5 potworów: ${qlist.map((x) => x.name).join(' lub ')} w lokacji ${m.name}.`, 'kill', `targetKinds:[${qlist.map((x) => q(x.code)).join(',')}], count:5`, midLvl, 1, pick(items, r));
  if (m.boss) {
    const bq = MONSTERS.find((x) => x.code === m.boss);
    addQuest('q_' + id + '_boss', id + '_q', 'Koniec tyrana: ' + bq.name, `Pokonaj bossa ${bq.name} w lokacji ${m.name}.`, 'boss', `monsterId:${q(id + '_boss')}, count:1`, bq.lvl, 2.2, pick(tierItems(bq.lvl + 12), r));
  }
  L.push(`  WORLD_MAPS.${id}={`);
  L.push(`    id:${q(id)}, name:${q(m.name)}, levelRange:[${m.range[0]},${m.range[1]}], width:w, height:h, ground, objects,`);
  L.push(`    ambient:${q(m.ambient)},${m.darkness ? ' darkness:' + m.darkness + ',' : ''}`);
  L.push(`    npcs:[${npcs.join(',\n      ')}],`);
  L.push(`    monsterSpawns:[`);
  for (let i = 0; i < spawns.length; i += 3) L.push(`      ${spawns.slice(i, i + 3).join(',')},`);
  L.push(`    ],`);
  const t1 = pick(items, r), t2 = pick(tierItems(midLvl + 8), r);
  L.push(`    chests:[{id:${q(id + '_c1')},x:${chestPts[0][0]},y:${chestPts[0][1]},loot:[${q(t1)},'potion1']},{id:${q(id + '_c2')},x:${chestPts[1][0]},y:${chestPts[1][1]},loot:[${q(t2)},'potion2']${m.boss ? ', epic:true' : ''}}],`);
  L.push(`    portals:[${links.map((l) => portalLiteral(id, l)).join(',\n      ')}],`);
  L.push(`    spawn:{x:${entry.x},y:${entry.y}},`);
  L.push(`  };`);
  L.push(`})();`);
  return L.join('\n');
}
function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / l2; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

// ---------------------------------------------------------------- składanie
emitMonsters();
const mapCode = [];
for (const m of MAPS) mapCode.push(`/* ---------------- ${m.name.toUpperCase()} (${m.city ? 'miasto' : 'lvl ' + m.range[0] + '-' + m.range[1]}) ---------------- */\n` + (m.city ? genCity(m) : genWild(m)));
for (const m of MAPS) { OUT.order.push(m.id); OUT.nodes[m.id] = { x: m.pos[0], y: m.pos[1] }; }

// portale w istniejących mapach
const existingLinks = [];
for (const [a, sa, b, sb] of LINKS) {
  if (SIZES[a]) existingLinks.push(`addGenPortal(${q(a)},${portalLiteral(a, { side: sa, to: b, toSide: sb })});`);
  if (SIZES[b]) existingLinks.push(`addGenPortal(${q(b)},${portalLiteral(b, { side: sb, to: a, toSide: sa })});`);
}
const cities = ['town'].concat(MAPS.filter((m) => m.city).map((m) => m.id));

const header = `/* Ten blok generuje scripts/gen-maps.js — nie edytuj ręcznie (zmiany nadpisze generator). */
function scatterTiles(grid,rng,tile,n,rmin,rmax){ for(let i=0;i<n;i++){ const cx=Math.floor(rng()*grid[0].length), cy=Math.floor(rng()*grid.length), r=rmin+Math.floor(rng()*(rmax-rmin+1)); for(let y=cy-r;y<=cy+r;y++) for(let x=cx-r;x<=cx+r;x++){ if(grid[y]&&grid[y][x]!==undefined&&(x-cx)**2+(y-cy)**2<=r*r) grid[y][x]=tile; } } }
function riverFill(grid,x0,y0,w,h,tile){ for(let y=y0;y<y0+h;y++) for(let x=x0;x<x0+w;x++){ if(!grid[y]||grid[y][x]===undefined) continue; const c=grid[y][x]; grid[y][x]=(c==='path'||c==='bridge'||c==='stone')?'bridge':tile; } }
function addGenPortal(mapId,p){
  const def=WORLD_MAPS[mapId]; if(!def) return;
  const W=def.width,H=def.height; let x0,y0,x1,y1;
  if(p.w===1){ x0=p.x===0?0:W-4; x1=p.x===0?3:W-1; y0=p.y-1; y1=p.y+p.h; } else { y0=p.y===0?0:H-4; y1=p.y===0?3:H-1; x0=p.x-1; x1=p.x+p.w; }
  for(let y=Math.max(0,y0);y<=Math.min(H-1,y1);y++) for(let x=Math.max(0,x0);x<=Math.min(W-1,x1);x++){
    for(let i=def.objects.length-1;i>=0;i--){ if(def.objects[i].x===x&&def.objects[i].y===y) def.objects.splice(i,1); }
    if(!TILE_TYPES[def.ground[y][x]].walkable||p.w===1&&(y>=p.y&&y<p.y+p.h)||p.h===1&&(x>=p.x&&x<p.x+p.w)) def.ground[y][x]='path';
  }
  def.portals.push(p);
}`;

const footer = `
${existingLinks.join('\n')}
const GEN_ORDER=${JSON.stringify(OUT.order)};
const GEN_NODES=${JSON.stringify(OUT.nodes)};
const CITY_IDS=${JSON.stringify(cities)};
/* Mistrz Portali w każdym mieście: teleportacja między odwiedzonymi miastami */
function freeSpotNear(def,x,y){
  for(let r=0;r<8;r++) for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++){
    const px=x+dx,py=y+dy; if(px<1||py<1||px>=def.width-1||py>=def.height-1) continue;
    if(!TILE_TYPES[def.ground[py][px]].walkable) continue;
    if(def.objects.some(o=>o.x===px&&o.y===py)||def.npcs.some(n=>n.x===px&&n.y===py)||def.chests.some(c=>c.x===px&&c.y===py)) continue;
    if(def.portals.some(p=>px>=p.x-1&&px<=p.x+p.w&&py>=p.y-1&&py<=p.y+p.h)) continue;
    return {x:px,y:py};
  }
  return {x,y};
}
CITY_IDS.forEach(cid=>{ const def=WORLD_MAPS[cid]; const s=freeSpotNear(def,11,11); def.npcs.push({id:'tp_'+cid, name:'Mistrz Portali', x:s.x,y:s.y, role:'teleporter', color:'#6a4ac8', lines:['Mogę przenieść cię do każdego miasta, które już odwiedziłeś.'], teleport:true}); });`;

const genMaps = header + '\n\n' + mapCode.join('\n\n') + '\n' + footer;

// ---------------------------------------------------------------- zapis do index.html
// Bloki GEN leżą w plikach public/js/*.js; każdy blok jest szukany i zapisywany w swoim pliku.
function replaceBlock(name, body) {
  const b = `/* BEGIN GEN ${name} */`, e = `/* END GEN ${name} */`;
  for (const file of [CLIENT.INDEX, ...CLIENT.scriptFiles()]) {
    let html = fs.readFileSync(file, 'utf8'); const crlf = html.includes('\r\n'); if (crlf) html = html.replace(/\r\n/g, '\n');
    const i = html.indexOf(b), j = html.indexOf(e);
    if (i < 0 || j < 0) continue;
    html = html.slice(0, i + b.length) + '\n' + body + '\n' + html.slice(j);
    fs.writeFileSync(file, crlf ? html.replace(/\n/g, '\r\n') : html); return;
  }
  throw new Error('Brak znaczników GEN ' + name + ' w kodzie klienta');
}
replaceBlock('MONSTERS', OUT.monsters.join('\n'));
replaceBlock('QUESTS', OUT.quests.join('\n'));
replaceBlock('MAPS', genMaps);

// ---------------------------------------------------------------- SQL: nowe potwory w tabeli monsters
const rows = MONSTERS.map((m) => {
  const g1 = Math.max(m.gold - Math.round(m.gold * 0.3), 0), g2 = m.gold + Math.round(m.gold * 0.3);
  return ` (${q(m.code)},${q(m.name)},${q(m.kind)},${m.lvl},${m.hp},${m.atk},${Math.round(m.atk * 0.45)},${m.exp},${g1},${g2},${m.role === 'elite'},${m.role === 'boss'},false)`;
});
fs.writeFileSync(SQL, `-- Etap I: potwory z nowych lokacji (generowane przez scripts/gen-maps.js). Bezpieczne do ponownego uruchomienia.
--  Uruchom po 01-05:  psql -d krolestwo -f db/06_world.sql
SET search_path = kc, public;

INSERT INTO monsters (code, name, kind, level, hp, atk, def, exp_reward, gold_min, gold_max, is_elite, is_boss, night_only) VALUES
${rows.join(',\n')}
ON CONFLICT (code) DO NOTHING;
`);
console.log(`Mapy: ${MAPS.length} (miasta: ${MAPS.filter((m) => m.city).length}), potwory: ${MONSTERS.length}, questy: ${OUT.quests.length}`);

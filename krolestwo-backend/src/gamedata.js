'use strict';
// Dane gry używane WYŁĄCZNIE do walidacji zapisu postaci (saveGuard.js).
// To lustro stałych z public/index.html (ITEM_POOL, MONSTER_DEFS, SKILL_DEFS, AFFIX_POOL, formuła EXP, QUESTS).
// Gdy zmienisz te tabele w kliencie, zaktualizuj je tutaj — inaczej serwer potraktuje nowe wpisy jako nieznane.
// Wartości z panelu admina (tabele items/monsters w bazie) mają pierwszeństwo, jeśli są WIĘKSZE (patrz saveGuard.js).

// Przedmioty, które gra potrafi wygenerować (id -> wartości bazowe). Wszystko spoza tej listy jest odrzucane.
const ITEMS = {
  sword1: { name: "Zardzewiały Miecz", rarity: "common", slot: "weapon", atk: 2, price: 18, cls: "Wojownik" },
  armor1: { name: "Skórzana Zbroja", rarity: "common", slot: "chest", def: 2, price: 16, cls: "Łotr" },
  helm1: { name: "Żelazny Hełm", rarity: "common", slot: "head", def: 2, price: 20, cls: "Wojownik" },
  boots1: { name: "Skórzane Buty", rarity: "common", slot: "boots", def: 1, price: 14, cls: "Łotr" },
  amulet1: { name: "Amulet Cienia", rarity: "rare", slot: "amulet", atk: 3, def: 1, price: 55 },
  ring1: { name: "Pierścień Mocy", rarity: "rare", slot: "ring", atk: 4, price: 60 },
  sword2: { name: "Miecz Strażnika", rarity: "rare", slot: "weapon", atk: 5, price: 70, cls: "Wojownik" },
  armor2: { name: "Zbroja Płytowa", rarity: "rare", slot: "chest", def: 5, price: 75, cls: "Wojownik" },
  helm2: { name: "Hełm Strażnika Cieni", rarity: "rare", slot: "head", def: 4, atk: 1, price: 80, cls: "Wojownik" },
  boots2: { name: "Buty Cienia", rarity: "rare", slot: "boots", def: 3, price: 65, cls: "Łotr" },
  cloak1: { name: "Płaszcz Nocy", rarity: "epic", slot: "cloak", def: 5, atk: 2, price: 140 },
  blade1: { name: "Klinga Pogromcy", rarity: "epic", slot: "weapon", atk: 6, price: 150, cls: "Wojownik" },
  ring2: { name: "Sygnet Nekromanty", rarity: "epic", slot: "ring", atk: 5, def: 2, price: 160 },
  potion1: { name: "Mikstura Zdrowia", rarity: "potion", slot: "consumable", heal: 30, price: 10 },
  potion2: { name: "Wielka Mikstura Zdrowia", rarity: "potion", slot: "consumable", heal: 70, price: 24 },
  bag1: { name: "Torba Podróżna", rarity: "rare", slot: "bag", bag: 8, price: 60 },
  plate1: { name: "Kolczuga Najemnika", rarity: "common", slot: "chest", def: 3, price: 24, cls: "Wojownik" },
  wboots1: { name: "Żelazne Trzewiki", rarity: "common", slot: "boots", def: 2, price: 20, cls: "Wojownik" },
  wboots2: { name: "Obite Stalą Buty", rarity: "rare", slot: "boots", def: 4, price: 80, cls: "Wojownik" },
  dagger1: { name: "Stalowy Sztylet", rarity: "common", slot: "weapon", atk: 2, price: 18, cls: "Łotr" },
  dagger2: { name: "Ostrze Skrytobójcy", rarity: "rare", slot: "weapon", atk: 5, price: 70, cls: "Łotr" },
  dagger3: { name: "Kły Nocy", rarity: "epic", slot: "weapon", atk: 7, price: 150, cls: "Łotr" },
  leather2: { name: "Pikowana Kurtka Zwiadowcy", rarity: "rare", slot: "chest", def: 4, price: 70, cls: "Łotr" },
  hood1: { name: "Kaptur Włóczęgi", rarity: "common", slot: "head", def: 1, price: 18, cls: "Łotr" },
  hood2: { name: "Maska Cienia", rarity: "rare", slot: "head", atk: 1, def: 3, price: 75, cls: "Łotr" },
  staff1: { name: "Sękata Laska", rarity: "common", slot: "weapon", atk: 3, price: 20, cls: "Mag" },
  staff2: { name: "Kostur Adepta", rarity: "rare", slot: "weapon", atk: 6, price: 75, cls: "Mag" },
  staff3: { name: "Berło Arcymaga", rarity: "epic", slot: "weapon", atk: 8, price: 160, cls: "Mag" },
  robe1: { name: "Szata Ucznia", rarity: "common", slot: "chest", atk: 1, def: 1, price: 22, cls: "Mag" },
  robe2: { name: "Szata Czarodzieja", rarity: "rare", slot: "chest", atk: 2, def: 3, price: 78, cls: "Mag" },
  hat1: { name: "Spiczasty Kapelusz", rarity: "common", slot: "head", atk: 1, def: 1, price: 20, cls: "Mag" },
  hat2: { name: "Diadem Wizjonera", rarity: "rare", slot: "head", atk: 2, def: 2, price: 80, cls: "Mag" },
  sandals1: { name: "Sandały Wędrowca", rarity: "common", slot: "boots", atk: 1, def: 1, price: 16, cls: "Mag" },
  sandals2: { name: "Trzewiki Astralne", rarity: "rare", slot: "boots", atk: 1, def: 2, price: 68, cls: "Mag" },
  w4_weapon: { name: "Miecz Weterana", rarity: "rare", slot: "weapon", atk: 12, price: 260, t: 4, lvl: 15, cls: "Wojownik" },
  w4_chest: { name: "Zbroja Weterana", rarity: "rare", slot: "chest", def: 12, price: 234, t: 4, lvl: 15, cls: "Wojownik" },
  w4_head: { name: "Hełm Weterana", rarity: "rare", slot: "head", def: 6, price: 156, t: 4, lvl: 15, cls: "Wojownik" },
  w4_boots: { name: "Buty Weterana", rarity: "rare", slot: "boots", def: 6, price: 130, t: 4, lvl: 15, cls: "Wojownik" },
  w5_weapon: { name: "Miecz Płomiennej Straży", rarity: "epic", slot: "weapon", atk: 24, price: 850, t: 5, lvl: 25, cls: "Wojownik", set: "w5" },
  w5_chest: { name: "Zbroja Płomiennej Straży", rarity: "epic", slot: "chest", def: 23, price: 765, t: 5, lvl: 25, cls: "Wojownik", set: "w5" },
  w5_head: { name: "Hełm Płomiennej Straży", rarity: "epic", slot: "head", def: 13, price: 510, t: 5, lvl: 25, cls: "Wojownik", set: "w5" },
  w5_boots: { name: "Buty Płomiennej Straży", rarity: "epic", slot: "boots", def: 12, price: 425, t: 5, lvl: 25, cls: "Wojownik", set: "w5" },
  w6_weapon: { name: "Miecz Mroźnej Warty", rarity: "epic", slot: "weapon", atk: 40, price: 2300, t: 6, lvl: 35, cls: "Wojownik", set: "w6" },
  w6_chest: { name: "Zbroja Mroźnej Warty", rarity: "epic", slot: "chest", def: 39, price: 2070, t: 6, lvl: 35, cls: "Wojownik", set: "w6" },
  w6_head: { name: "Hełm Mroźnej Warty", rarity: "epic", slot: "head", atk: 1, def: 21, price: 1380, t: 6, lvl: 35, cls: "Wojownik", set: "w6" },
  w6_boots: { name: "Buty Mroźnej Warty", rarity: "epic", slot: "boots", def: 21, price: 1150, t: 6, lvl: 35, cls: "Wojownik", set: "w6" },
  w7_weapon: { name: "Miecz Pradawnego Rycerza", rarity: "legendary", slot: "weapon", atk: 64, price: 6200, t: 7, lvl: 45, cls: "Wojownik", set: "w7" },
  w7_chest: { name: "Zbroja Pradawnego Rycerza", rarity: "legendary", slot: "chest", def: 63, price: 5580, t: 7, lvl: 45, cls: "Wojownik", set: "w7" },
  w7_head: { name: "Hełm Pradawnego Rycerza", rarity: "legendary", slot: "head", atk: 1, def: 34, price: 3720, t: 7, lvl: 45, cls: "Wojownik", set: "w7" },
  w7_boots: { name: "Buty Pradawnego Rycerza", rarity: "legendary", slot: "boots", def: 33, price: 3100, t: 7, lvl: 45, cls: "Wojownik", set: "w7" },
  m4_weapon: { name: "Kostur Uczonego", rarity: "rare", slot: "weapon", atk: 14, price: 273, t: 4, lvl: 15, cls: "Mag" },
  m4_chest: { name: "Szata Uczonego", rarity: "rare", slot: "chest", atk: 1, def: 6, price: 246, t: 4, lvl: 15, cls: "Mag" },
  m4_head: { name: "Kapelusz Uczonego", rarity: "rare", slot: "head", def: 4, price: 164, t: 4, lvl: 15, cls: "Mag" },
  m4_boots: { name: "Trzewiki Uczonego", rarity: "rare", slot: "boots", def: 3, price: 137, t: 4, lvl: 15, cls: "Mag" },
  m5_weapon: { name: "Kostur Płomiennego Maga", rarity: "epic", slot: "weapon", atk: 28, price: 893, t: 5, lvl: 25, cls: "Mag", set: "m5" },
  m5_chest: { name: "Szata Płomiennego Maga", rarity: "epic", slot: "chest", atk: 1, def: 12, price: 803, t: 5, lvl: 25, cls: "Mag", set: "m5" },
  m5_head: { name: "Kapelusz Płomiennego Maga", rarity: "epic", slot: "head", atk: 1, def: 7, price: 536, t: 5, lvl: 25, cls: "Mag", set: "m5" },
  m5_boots: { name: "Trzewiki Płomiennego Maga", rarity: "epic", slot: "boots", def: 5, price: 446, t: 5, lvl: 25, cls: "Mag", set: "m5" },
  m6_weapon: { name: "Kostur Zimowego Arcymaga", rarity: "epic", slot: "weapon", atk: 47, price: 2415, t: 6, lvl: 35, cls: "Mag", set: "m6" },
  m6_chest: { name: "Szata Zimowego Arcymaga", rarity: "epic", slot: "chest", atk: 2, def: 20, price: 2174, t: 6, lvl: 35, cls: "Mag", set: "m6" },
  m6_head: { name: "Kapelusz Zimowego Arcymaga", rarity: "epic", slot: "head", atk: 1, def: 12, price: 1449, t: 6, lvl: 35, cls: "Mag", set: "m6" },
  m6_boots: { name: "Trzewiki Zimowego Arcymaga", rarity: "epic", slot: "boots", atk: 1, def: 8, price: 1208, t: 6, lvl: 35, cls: "Mag", set: "m6" },
  m7_weapon: { name: "Kostur Pradawnego Maga", rarity: "legendary", slot: "weapon", atk: 76, price: 6510, t: 7, lvl: 45, cls: "Mag", set: "m7" },
  m7_chest: { name: "Szata Pradawnego Maga", rarity: "legendary", slot: "chest", atk: 4, def: 33, price: 5859, t: 7, lvl: 45, cls: "Mag", set: "m7" },
  m7_head: { name: "Kapelusz Pradawnego Maga", rarity: "legendary", slot: "head", atk: 2, def: 19, price: 3906, t: 7, lvl: 45, cls: "Mag", set: "m7" },
  m7_boots: { name: "Trzewiki Pradawnego Maga", rarity: "legendary", slot: "boots", atk: 1, def: 13, price: 3255, t: 7, lvl: 45, cls: "Mag", set: "m7" },
  r4_weapon: { name: "Sztylet Włóczęgi", rarity: "rare", slot: "weapon", atk: 12, price: 260, t: 4, lvl: 15, cls: "Łotr" },
  r4_chest: { name: "Kurta Włóczęgi", rarity: "rare", slot: "chest", def: 9, price: 234, t: 4, lvl: 15, cls: "Łotr" },
  r4_head: { name: "Kaptur Włóczęgi", rarity: "rare", slot: "head", def: 4, price: 156, t: 4, lvl: 15, cls: "Łotr" },
  r4_boots: { name: "Buty Włóczęgi", rarity: "rare", slot: "boots", def: 4, price: 130, t: 4, lvl: 15, cls: "Łotr" },
  r5_weapon: { name: "Sztylet Cienia Pustyni", rarity: "epic", slot: "weapon", atk: 24, price: 850, t: 5, lvl: 25, cls: "Łotr", set: "r5" },
  r5_chest: { name: "Kurta Cienia Pustyni", rarity: "epic", slot: "chest", def: 17, price: 765, t: 5, lvl: 25, cls: "Łotr", set: "r5" },
  r5_head: { name: "Kaptur Cienia Pustyni", rarity: "epic", slot: "head", atk: 1, def: 9, price: 510, t: 5, lvl: 25, cls: "Łotr", set: "r5" },
  r5_boots: { name: "Buty Cienia Pustyni", rarity: "epic", slot: "boots", def: 8, price: 425, t: 5, lvl: 25, cls: "Łotr", set: "r5" },
  r6_weapon: { name: "Sztylet Mroźnego Łowcy", rarity: "epic", slot: "weapon", atk: 39, price: 2300, t: 6, lvl: 35, cls: "Łotr", set: "r6" },
  r6_chest: { name: "Kurta Mroźnego Łowcy", rarity: "epic", slot: "chest", def: 29, price: 2070, t: 6, lvl: 35, cls: "Łotr", set: "r6" },
  r6_head: { name: "Kaptur Mroźnego Łowcy", rarity: "epic", slot: "head", atk: 1, def: 14, price: 1380, t: 6, lvl: 35, cls: "Łotr", set: "r6" },
  r6_boots: { name: "Buty Mroźnego Łowcy", rarity: "epic", slot: "boots", def: 14, price: 1150, t: 6, lvl: 35, cls: "Łotr", set: "r6" },
  r7_weapon: { name: "Sztylet Pradawnego Cienia", rarity: "legendary", slot: "weapon", atk: 63, price: 6200, t: 7, lvl: 45, cls: "Łotr", set: "r7" },
  r7_chest: { name: "Kurta Pradawnego Cienia", rarity: "legendary", slot: "chest", def: 46, price: 5580, t: 7, lvl: 45, cls: "Łotr", set: "r7" },
  r7_head: { name: "Kaptur Pradawnego Cienia", rarity: "legendary", slot: "head", atk: 1, def: 23, price: 3720, t: 7, lvl: 45, cls: "Łotr", set: "r7" },
  r7_boots: { name: "Buty Pradawnego Cienia", rarity: "legendary", slot: "boots", def: 22, price: 3100, t: 7, lvl: 45, cls: "Łotr", set: "r7" },
  j4_amulet: { name: "Amulet Wędrowca", rarity: "rare", slot: "amulet", atk: 6, def: 4, price: 182, t: 4, lvl: 15 },
  j5_amulet: { name: "Amulet Płomienia", rarity: "epic", slot: "amulet", atk: 12, def: 7, price: 595, t: 5, lvl: 25 },
  j6_amulet: { name: "Amulet Zimowej Gwiazdy", rarity: "epic", slot: "amulet", atk: 20, def: 12, price: 1610, t: 6, lvl: 35 },
  j7_amulet: { name: "Serce Pradawnych", rarity: "legendary", slot: "amulet", atk: 32, def: 19, price: 4340, t: 7, lvl: 45 },
  j4_ring: { name: "Sygnet Weterana", rarity: "rare", slot: "ring", atk: 7, def: 2, price: 208, t: 4, lvl: 15 },
  j5_ring: { name: "Pierścień Żaru", rarity: "epic", slot: "ring", atk: 14, def: 5, price: 680, t: 5, lvl: 25 },
  j6_ring: { name: "Pierścień Lodowej Runy", rarity: "epic", slot: "ring", atk: 24, def: 8, price: 1840, t: 6, lvl: 35 },
  j7_ring: { name: "Pierścień Pradawnych", rarity: "legendary", slot: "ring", atk: 38, def: 13, price: 4960, t: 7, lvl: 45 },
  j4_cloak: { name: "Płaszcz Zwiadowcy", rarity: "rare", slot: "cloak", atk: 4, def: 8, price: 182, t: 4, lvl: 15 },
  j5_cloak: { name: "Płaszcz Żarzącej Nocy", rarity: "epic", slot: "cloak", atk: 8, def: 17, price: 595, t: 5, lvl: 25 },
  j6_cloak: { name: "Płaszcz Zamieci", rarity: "epic", slot: "cloak", atk: 14, def: 28, price: 1610, t: 6, lvl: 35 },
  j7_cloak: { name: "Całun Pradawnych", rarity: "legendary", slot: "cloak", atk: 22, def: 45, price: 4340, t: 7, lvl: 45 },
};

// Potwory (kod -> poziom i nagrody). Służy do sprawdzania kodów w bestiariuszu i do limitów nagród.
const MONSTERS = {
  rat: { lvl: 1, exp: 12, gold: 5 },
  goblin: { lvl: 3, exp: 20, gold: 9 },
  wolf: { lvl: 4, exp: 24, gold: 11 },
  spider: { lvl: 5, exp: 26, gold: 12 },
  skeleton: { lvl: 7, exp: 34, gold: 15 },
  ghost: { lvl: 8, exp: 36, gold: 16 },
  bogspider: { lvl: 17, exp: 60, gold: 26 },
  bogwraith: { lvl: 18, exp: 62, gold: 27 },
  ancientsk: { lvl: 22, exp: 84, gold: 38 },
  orcruin: { lvl: 23, exp: 90, gold: 42 },
  frostwolf: { lvl: 27, exp: 110, gold: 52 },
  mountorc: { lvl: 28, exp: 118, gold: 56 },
  cavespider: { lvl: 32, exp: 140, gold: 66 },
  wyrmling: { lvl: 34, exp: 190, gold: 90 },
  demonlesser: { lvl: 37, exp: 170, gold: 80 },
  demongreat: { lvl: 39, exp: 220, gold: 100 },
  fortorc: { lvl: 42, exp: 250, gold: 120 },
  fortdemon: { lvl: 44, exp: 280, gold: 135 },
  cryptskel: { lvl: 10, exp: 50, gold: 22 },
  cryptghost: { lvl: 11, exp: 52, gold: 23 },
  cryptlord: { lvl: 12, exp: 260, gold: 140 },
  druid: { lvl: 14, exp: 70, gold: 30 },
  darkwolf: { lvl: 15, exp: 74, gold: 32 },
  ent: { lvl: 16, exp: 300, gold: 160 },
  minespider: { lvl: 24, exp: 96, gold: 44 },
  mineorc: { lvl: 25, exp: 104, gold: 48 },
  minefore: { lvl: 27, exp: 420, gold: 220 },
  voidghost: { lvl: 47, exp: 300, gold: 150 },
  shadowknight: { lvl: 48, exp: 340, gold: 170 },
  voidking: { lvl: 50, exp: 2500, gold: 1500 },
  shadowlord: { lvl: 50, exp: 1200, gold: 900 },
};

// Największa jednorazowa nagroda za quest (public/index.html, QUESTS): do limitu przy przejściu quest -> 'done'.
// Potwory i questy dodane w grze (public/index.html -> npm run extract-world -> worlddata.json) uzupełniają tabelę automatycznie.
const WORLD = require('./worlddata.json');
for (const [code, m] of Object.entries(WORLD.monsters)) if (!MONSTERS[code]) MONSTERS[code] = { lvl: m.lvl, exp: m.exp, gold: m.gold };
const QUEST_MAX = { gold: 900, exp: 1200 };
for (const q of Object.values(WORLD.quests)) { QUEST_MAX.gold = Math.max(QUEST_MAX.gold, q.reward.gold || 0); QUEST_MAX.exp = Math.max(QUEST_MAX.exp, q.reward.exp || 0); }

// Zakres afiksów (AFFIX_POOL): v losowane w [min, max]; afiksy "płaskie" rosną z poziomem postaci (x(1+(lvl-1)*0.07)).
const AFFIXES = {
  hp: { min: 6, max: 16, flat: true },
  mp: { min: 4, max: 10, flat: true },
  crit: { min: 2, max: 5, flat: false },
  ms: { min: 3, max: 7, flat: false },
  ls: { min: 2, max: 4, flat: false },
  atkp: { min: 1, max: 3, flat: true },
  defp: { min: 1, max: 3, flat: true },
};
// Maksymalna liczba afiksów wg rzadkości (rollAffixes): epic 2, rare 1, common 0-1, reszta 0.
const AFFIX_COUNT = { legendary: 3, epic: 2, rare: 1, common: 1 };

const EQUIP_SLOTS = ['head', 'amulet', 'cloak', 'chest', 'weapon', 'ring1', 'ring2', 'boots'];
const RARITIES = ['common', 'rare', 'epic', 'legendary', 'potion'];

// Umiejętności klas (SKILL_DEFS). Maks. ranga 7; suma rang nie może przekroczyć poziomu (skillPointsAvail).
const SKILLS = {
  Wojownik: ['bash', 'whirl', 'warcry', 'charge', 'quake', 'rampage', 'toughness', 'weaponmaster'],
  Mag: ['fireball', 'nova', 'manashield', 'chain', 'blink', 'meteor', 'arcane', 'meditation'],
  'Łotr': ['assassinate', 'daggers', 'poison', 'smoke', 'flurry', 'deathmark', 'agility', 'bloodthirst'],
};
const SKILL_MAX_RANK = 7;
// Premie z umiejętności pasywnych (applyPassives): ranga -> premie do statystyk.
const PASSIVES = {
  toughness: (r) => ({ maxHp: 8 * r, def: r }),
  weaponmaster: (r) => ({ crit: 0.02 * r, atk: Math.round(1.5 * r) }),
  arcane: (r) => ({ atk: 2 * r, maxMp: 6 * r }),
  agility: (r) => ({ crit: 0.02 * r, ms: 0.03 * r }),
  bloodthirst: (r) => ({ ls: 0.015 * r, atk: Math.round(1.5 * r) }),
};

module.exports = { ITEMS, MONSTERS, QUEST_MAX, AFFIXES, AFFIX_COUNT, EQUIP_SLOTS, RARITIES, SKILLS, SKILL_MAX_RANK, PASSIVES };

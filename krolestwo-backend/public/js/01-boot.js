'use strict';
const SAVE_KEY='kc_save_v2';
const OLD_SAVE_KEY='kc_save_v1';
const TILE=32;
const DEBUG = /[?&]debug=true/.test(location.search);
let S=null; // account save state

/* ============================================================
   CLASS / ITEM / MONSTER TEMPLATE DATA (existing systems, kept + extended)
   ============================================================ */
const CLASS_BASE={
  Wojownik:{hp:60,mp:10,atk:9,def:6,skill:'Cios Tarczy',skillCost:5,skillMult:1.6},
  Mag:{hp:38,mp:35,atk:5,def:2,skill:'Kula Ognia',skillCost:12,skillMult:2.4},
  'Łotr':{hp:46,mp:18,atk:7,def:4,skill:'Skrytobójstwo',skillCost:8,skillMult:2.0}
};

const ITEM_POOL=[
  {id:'sword1',name:'Zardzewiały Miecz',rarity:'common',slot:'weapon',atk:2,price:18,cls:'Wojownik'},
  {id:'armor1',name:'Skórzana Zbroja',rarity:'common',slot:'chest',def:2,price:16,cls:'Łotr'},
  {id:'helm1',name:'Żelazny Hełm',rarity:'common',slot:'head',def:2,price:20,cls:'Wojownik'},
  {id:'boots1',name:'Skórzane Buty',rarity:'common',slot:'boots',def:1,price:14,cls:'Łotr'},
  {id:'amulet1',name:'Amulet Cienia',rarity:'rare',slot:'amulet',atk:3,def:1,price:55},
  {id:'ring1',name:'Pierścień Mocy',rarity:'rare',slot:'ring',atk:4,price:60},
  {id:'sword2',name:'Miecz Strażnika',rarity:'rare',slot:'weapon',atk:5,price:70,cls:'Wojownik'},
  {id:'armor2',name:'Zbroja Płytowa',rarity:'rare',slot:'chest',def:5,price:75,cls:'Wojownik'},
  {id:'helm2',name:'Hełm Strażnika Cieni',rarity:'rare',slot:'head',def:4,atk:1,price:80,cls:'Wojownik'},
  {id:'boots2',name:'Buty Cienia',rarity:'rare',slot:'boots',def:3,price:65,cls:'Łotr'},
  {id:'cloak1',name:'Płaszcz Nocy',rarity:'epic',slot:'cloak',def:5,atk:2,price:140},
  {id:'blade1',name:'Klinga Pogromcy',rarity:'epic',slot:'weapon',atk:6,price:150,cls:'Wojownik'},
  {id:'ring2',name:'Sygnet Nekromanty',rarity:'epic',slot:'ring',atk:5,def:2,price:160},
  {id:'potion1',name:'Mikstura Zdrowia',rarity:'potion',slot:'consumable',heal:30,price:10},
  {id:'potion2',name:'Wielka Mikstura Zdrowia',rarity:'potion',slot:'consumable',heal:70,price:24},
  {id:'bag1',name:'Torba Podróżna',rarity:'rare',slot:'bag',bag:8,price:60},
  {id:'plate1',name:'Kolczuga Najemnika',rarity:'common',slot:'chest',def:3,price:24,cls:'Wojownik'},
  {id:'wboots1',name:'Żelazne Trzewiki',rarity:'common',slot:'boots',def:2,price:20,cls:'Wojownik'},
  {id:'wboots2',name:'Obite Stalą Buty',rarity:'rare',slot:'boots',def:4,price:80,cls:'Wojownik'},
  {id:'dagger1',name:'Stalowy Sztylet',rarity:'common',slot:'weapon',atk:2,price:18,cls:'Łotr'},
  {id:'dagger2',name:'Ostrze Skrytobójcy',rarity:'rare',slot:'weapon',atk:5,price:70,cls:'Łotr'},
  {id:'dagger3',name:'Kły Nocy',rarity:'epic',slot:'weapon',atk:7,price:150,cls:'Łotr'},
  {id:'leather2',name:'Pikowana Kurtka Zwiadowcy',rarity:'rare',slot:'chest',def:4,price:70,cls:'Łotr'},
  {id:'hood1',name:'Kaptur Włóczęgi',rarity:'common',slot:'head',def:1,price:18,cls:'Łotr'},
  {id:'hood2',name:'Maska Cienia',rarity:'rare',slot:'head',atk:1,def:3,price:75,cls:'Łotr'},
  {id:'staff1',name:'Sękata Laska',rarity:'common',slot:'weapon',atk:3,price:20,cls:'Mag'},
  {id:'staff2',name:'Kostur Adepta',rarity:'rare',slot:'weapon',atk:6,price:75,cls:'Mag'},
  {id:'staff3',name:'Berło Arcymaga',rarity:'epic',slot:'weapon',atk:8,price:160,cls:'Mag'},
  {id:'robe1',name:'Szata Ucznia',rarity:'common',slot:'chest',atk:1,def:1,price:22,cls:'Mag'},
  {id:'robe2',name:'Szata Czarodzieja',rarity:'rare',slot:'chest',atk:2,def:3,price:78,cls:'Mag'},
  {id:'hat1',name:'Spiczasty Kapelusz',rarity:'common',slot:'head',atk:1,def:1,price:20,cls:'Mag'},
  {id:'hat2',name:'Diadem Wizjonera',rarity:'rare',slot:'head',atk:2,def:2,price:80,cls:'Mag'},
  {id:'sandals1',name:'Sandały Wędrowca',rarity:'common',slot:'boots',atk:1,def:1,price:16,cls:'Mag'},
  {id:'sandals2',name:'Trzewiki Astralne',rarity:'rare',slot:'boots',atk:1,def:2,price:68,cls:'Mag'},
  {id:'w4_weapon',name:'Miecz Weterana',rarity:'rare',slot:'weapon',atk:12,price:260,t:4,lvl:15,cls:'Wojownik'},
  {id:'w4_chest',name:'Zbroja Weterana',rarity:'rare',slot:'chest',def:12,price:234,t:4,lvl:15,cls:'Wojownik'},
  {id:'w4_head',name:'Hełm Weterana',rarity:'rare',slot:'head',def:6,price:156,t:4,lvl:15,cls:'Wojownik'},
  {id:'w4_boots',name:'Buty Weterana',rarity:'rare',slot:'boots',def:6,price:130,t:4,lvl:15,cls:'Wojownik'},
  {id:'w5_weapon',name:'Miecz Płomiennej Straży',rarity:'epic',slot:'weapon',atk:24,price:850,t:5,lvl:25,cls:'Wojownik',set:'w5'},
  {id:'w5_chest',name:'Zbroja Płomiennej Straży',rarity:'epic',slot:'chest',def:23,price:765,t:5,lvl:25,cls:'Wojownik',set:'w5'},
  {id:'w5_head',name:'Hełm Płomiennej Straży',rarity:'epic',slot:'head',def:13,price:510,t:5,lvl:25,cls:'Wojownik',set:'w5'},
  {id:'w5_boots',name:'Buty Płomiennej Straży',rarity:'epic',slot:'boots',def:12,price:425,t:5,lvl:25,cls:'Wojownik',set:'w5'},
  {id:'w6_weapon',name:'Miecz Mroźnej Warty',rarity:'epic',slot:'weapon',atk:40,price:2300,t:6,lvl:35,cls:'Wojownik',set:'w6'},
  {id:'w6_chest',name:'Zbroja Mroźnej Warty',rarity:'epic',slot:'chest',def:39,price:2070,t:6,lvl:35,cls:'Wojownik',set:'w6'},
  {id:'w6_head',name:'Hełm Mroźnej Warty',rarity:'epic',slot:'head',atk:1,def:21,price:1380,t:6,lvl:35,cls:'Wojownik',set:'w6'},
  {id:'w6_boots',name:'Buty Mroźnej Warty',rarity:'epic',slot:'boots',def:21,price:1150,t:6,lvl:35,cls:'Wojownik',set:'w6'},
  {id:'w7_weapon',name:'Miecz Pradawnego Rycerza',rarity:'legendary',slot:'weapon',atk:64,price:6200,t:7,lvl:45,cls:'Wojownik',set:'w7'},
  {id:'w7_chest',name:'Zbroja Pradawnego Rycerza',rarity:'legendary',slot:'chest',def:63,price:5580,t:7,lvl:45,cls:'Wojownik',set:'w7'},
  {id:'w7_head',name:'Hełm Pradawnego Rycerza',rarity:'legendary',slot:'head',atk:1,def:34,price:3720,t:7,lvl:45,cls:'Wojownik',set:'w7'},
  {id:'w7_boots',name:'Buty Pradawnego Rycerza',rarity:'legendary',slot:'boots',def:33,price:3100,t:7,lvl:45,cls:'Wojownik',set:'w7'},
  {id:'m4_weapon',name:'Kostur Uczonego',rarity:'rare',slot:'weapon',atk:14,price:273,t:4,lvl:15,cls:'Mag'},
  {id:'m4_chest',name:'Szata Uczonego',rarity:'rare',slot:'chest',atk:1,def:6,price:246,t:4,lvl:15,cls:'Mag'},
  {id:'m4_head',name:'Kapelusz Uczonego',rarity:'rare',slot:'head',def:4,price:164,t:4,lvl:15,cls:'Mag'},
  {id:'m4_boots',name:'Trzewiki Uczonego',rarity:'rare',slot:'boots',def:3,price:137,t:4,lvl:15,cls:'Mag'},
  {id:'m5_weapon',name:'Kostur Płomiennego Maga',rarity:'epic',slot:'weapon',atk:28,price:893,t:5,lvl:25,cls:'Mag',set:'m5'},
  {id:'m5_chest',name:'Szata Płomiennego Maga',rarity:'epic',slot:'chest',atk:1,def:12,price:803,t:5,lvl:25,cls:'Mag',set:'m5'},
  {id:'m5_head',name:'Kapelusz Płomiennego Maga',rarity:'epic',slot:'head',atk:1,def:7,price:536,t:5,lvl:25,cls:'Mag',set:'m5'},
  {id:'m5_boots',name:'Trzewiki Płomiennego Maga',rarity:'epic',slot:'boots',def:5,price:446,t:5,lvl:25,cls:'Mag',set:'m5'},
  {id:'m6_weapon',name:'Kostur Zimowego Arcymaga',rarity:'epic',slot:'weapon',atk:47,price:2415,t:6,lvl:35,cls:'Mag',set:'m6'},
  {id:'m6_chest',name:'Szata Zimowego Arcymaga',rarity:'epic',slot:'chest',atk:2,def:20,price:2174,t:6,lvl:35,cls:'Mag',set:'m6'},
  {id:'m6_head',name:'Kapelusz Zimowego Arcymaga',rarity:'epic',slot:'head',atk:1,def:12,price:1449,t:6,lvl:35,cls:'Mag',set:'m6'},
  {id:'m6_boots',name:'Trzewiki Zimowego Arcymaga',rarity:'epic',slot:'boots',atk:1,def:8,price:1208,t:6,lvl:35,cls:'Mag',set:'m6'},
  {id:'m7_weapon',name:'Kostur Pradawnego Maga',rarity:'legendary',slot:'weapon',atk:76,price:6510,t:7,lvl:45,cls:'Mag',set:'m7'},
  {id:'m7_chest',name:'Szata Pradawnego Maga',rarity:'legendary',slot:'chest',atk:4,def:33,price:5859,t:7,lvl:45,cls:'Mag',set:'m7'},
  {id:'m7_head',name:'Kapelusz Pradawnego Maga',rarity:'legendary',slot:'head',atk:2,def:19,price:3906,t:7,lvl:45,cls:'Mag',set:'m7'},
  {id:'m7_boots',name:'Trzewiki Pradawnego Maga',rarity:'legendary',slot:'boots',atk:1,def:13,price:3255,t:7,lvl:45,cls:'Mag',set:'m7'},
  {id:'r4_weapon',name:'Sztylet Włóczęgi',rarity:'rare',slot:'weapon',atk:12,price:260,t:4,lvl:15,cls:'Łotr'},
  {id:'r4_chest',name:'Kurta Włóczęgi',rarity:'rare',slot:'chest',def:9,price:234,t:4,lvl:15,cls:'Łotr'},
  {id:'r4_head',name:'Kaptur Włóczęgi',rarity:'rare',slot:'head',def:4,price:156,t:4,lvl:15,cls:'Łotr'},
  {id:'r4_boots',name:'Buty Włóczęgi',rarity:'rare',slot:'boots',def:4,price:130,t:4,lvl:15,cls:'Łotr'},
  {id:'r5_weapon',name:'Sztylet Cienia Pustyni',rarity:'epic',slot:'weapon',atk:24,price:850,t:5,lvl:25,cls:'Łotr',set:'r5'},
  {id:'r5_chest',name:'Kurta Cienia Pustyni',rarity:'epic',slot:'chest',def:17,price:765,t:5,lvl:25,cls:'Łotr',set:'r5'},
  {id:'r5_head',name:'Kaptur Cienia Pustyni',rarity:'epic',slot:'head',atk:1,def:9,price:510,t:5,lvl:25,cls:'Łotr',set:'r5'},
  {id:'r5_boots',name:'Buty Cienia Pustyni',rarity:'epic',slot:'boots',def:8,price:425,t:5,lvl:25,cls:'Łotr',set:'r5'},
  {id:'r6_weapon',name:'Sztylet Mroźnego Łowcy',rarity:'epic',slot:'weapon',atk:39,price:2300,t:6,lvl:35,cls:'Łotr',set:'r6'},
  {id:'r6_chest',name:'Kurta Mroźnego Łowcy',rarity:'epic',slot:'chest',def:29,price:2070,t:6,lvl:35,cls:'Łotr',set:'r6'},
  {id:'r6_head',name:'Kaptur Mroźnego Łowcy',rarity:'epic',slot:'head',atk:1,def:14,price:1380,t:6,lvl:35,cls:'Łotr',set:'r6'},
  {id:'r6_boots',name:'Buty Mroźnego Łowcy',rarity:'epic',slot:'boots',def:14,price:1150,t:6,lvl:35,cls:'Łotr',set:'r6'},
  {id:'r7_weapon',name:'Sztylet Pradawnego Cienia',rarity:'legendary',slot:'weapon',atk:63,price:6200,t:7,lvl:45,cls:'Łotr',set:'r7'},
  {id:'r7_chest',name:'Kurta Pradawnego Cienia',rarity:'legendary',slot:'chest',def:46,price:5580,t:7,lvl:45,cls:'Łotr',set:'r7'},
  {id:'r7_head',name:'Kaptur Pradawnego Cienia',rarity:'legendary',slot:'head',atk:1,def:23,price:3720,t:7,lvl:45,cls:'Łotr',set:'r7'},
  {id:'r7_boots',name:'Buty Pradawnego Cienia',rarity:'legendary',slot:'boots',def:22,price:3100,t:7,lvl:45,cls:'Łotr',set:'r7'},
  {id:'j4_amulet',name:'Amulet Wędrowca',rarity:'rare',slot:'amulet',atk:6,def:4,price:182,t:4,lvl:15},
  {id:'j5_amulet',name:'Amulet Płomienia',rarity:'epic',slot:'amulet',atk:12,def:7,price:595,t:5,lvl:25},
  {id:'j6_amulet',name:'Amulet Zimowej Gwiazdy',rarity:'epic',slot:'amulet',atk:20,def:12,price:1610,t:6,lvl:35},
  {id:'j7_amulet',name:'Serce Pradawnych',rarity:'legendary',slot:'amulet',atk:32,def:19,price:4340,t:7,lvl:45},
  {id:'j4_ring',name:'Sygnet Weterana',rarity:'rare',slot:'ring',atk:7,def:2,price:208,t:4,lvl:15},
  {id:'j5_ring',name:'Pierścień Żaru',rarity:'epic',slot:'ring',atk:14,def:5,price:680,t:5,lvl:25},
  {id:'j6_ring',name:'Pierścień Lodowej Runy',rarity:'epic',slot:'ring',atk:24,def:8,price:1840,t:6,lvl:35},
  {id:'j7_ring',name:'Pierścień Pradawnych',rarity:'legendary',slot:'ring',atk:38,def:13,price:4960,t:7,lvl:45},
  {id:'j4_cloak',name:'Płaszcz Zwiadowcy',rarity:'rare',slot:'cloak',atk:4,def:8,price:182,t:4,lvl:15},
  {id:'j5_cloak',name:'Płaszcz Żarzącej Nocy',rarity:'epic',slot:'cloak',atk:8,def:17,price:595,t:5,lvl:25},
  {id:'j6_cloak',name:'Płaszcz Zamieci',rarity:'epic',slot:'cloak',atk:14,def:28,price:1610,t:6,lvl:35},
  {id:'j7_cloak',name:'Całun Pradawnych',rarity:'legendary',slot:'cloak',atk:22,def:45,price:4340,t:7,lvl:45},
];
function itemById(id){ return ITEM_POOL.find(i=>i.id===id); }
/* ---- ekwipunek klasowy: broń, zbroje, hełmy i buty mają wersje dla Wojownika, Maga i Łotra; biżuteria, płaszcze, mikstury i torby są wspólne ---- */
const GEAR_SLOTS=['weapon','chest','head','boots'];
function itemCls(it){ return it&&(it.cls||(itemById(it.id)||{}).cls)||null; }
const TIER_REQ={1:1,2:5,3:10,4:15,5:25,6:35,7:45};
function itemTier(it){ const b=itemById(it.id)||it; return b.t||({common:1,rare:2,epic:3,legendary:7})[b.rarity]||1; }
function reqLvl(it){ const b=itemById(it.id)||it; return b.lvl||0; }
function lvlOk(it){ return !S||!S.hero||S.hero.lvl>=reqLvl(it); }
function canUse(it,cls){ const c=itemCls(it); return !c||c===(cls||(S&&S.hero&&S.hero.cls)); }
function clsVariant(it,cls){ // odpowiednik tej samej rzadkości i slotu dla klasy bohatera (tylko offline: online serwer wydaje konkretne id)
  const c=itemCls(it); if(!c||c===cls||!GEAR_SLOTS.includes(it.slot)) return it;
  const v=ITEM_POOL.find(o=>o.slot===it.slot&&itemTier(o)===itemTier(it)&&o.cls===cls); return v?{...v}:it;
}
function myGear(it){ return (it&&S&&S.hero&&!netSrv())?clsVariant(it,S.hero.cls):it; }
function shopIds(ids){
  const out=[]; const add=id=>{ if(!out.includes(id)) out.push(id); };
  ids.forEach(id=>{ const it=itemById(id); if(!it) return; add(id);
    if(itemCls(it)&&GEAR_SLOTS.includes(it.slot)) ITEM_POOL.filter(o=>o.slot===it.slot&&itemTier(o)===itemTier(it)&&o.cls).forEach(o=>add(o.id)); });
  return out.filter(id=>canUse(itemById(id)));
}

const DIFF=[
  {name:'Normalny',mult:1,rewardMult:1},
  {name:'Trudny',mult:1.6,rewardMult:1.8},
  {name:'Piekielny',mult:2.4,rewardMult:3},
];

// Monster "kinds" -> visual archetype used by the sprite renderer.
// Each map spawns specific named monsters built from these kinds.
const MONSTER_DEFS = {
  rat:        {name:'Szczur Cienia',        kind:'rat',     lvl:1,  hp:18,  atk:3,  exp:12,  gold:5},
  goblin:     {name:'Goblin Grabieżca',     kind:'goblin',  lvl:3,  hp:30,  atk:5,  exp:20,  gold:9},
  wolf:       {name:'Wilk Cienia',          kind:'wolf',    lvl:4,  hp:34,  atk:6,  exp:24,  gold:11},
  spider:     {name:'Leśny Pająk',          kind:'spider',  lvl:5,  hp:32,  atk:7,  exp:26,  gold:12},
  skeleton:   {name:'Szkielet Wartownik',   kind:'skeleton',lvl:7,  hp:46,  atk:8,  exp:34,  gold:15},
  ghost:      {name:'Błędny Duch',          kind:'ghost',   lvl:8,  hp:40,  atk:9,  exp:36,  gold:16, nightOnly:true},
  bogspider:  {name:'Bagienny Pająk',       kind:'spider',  lvl:17, hp:80,  atk:13, exp:60,  gold:26},
  bogwraith:  {name:'Bagienne Widmo',       kind:'ghost',   lvl:18, hp:78,  atk:14, exp:62,  gold:27},
  ancientsk:  {name:'Starożytny Szkielet',  kind:'skeleton',lvl:22, hp:110, atk:17, exp:84,  gold:38},
  orcruin:    {name:'Orkowy Grabieżca Ruin',kind:'orc',     lvl:23, hp:120, atk:19, exp:90,  gold:42},
  frostwolf:  {name:'Mroźny Wilk',          kind:'wolf',    lvl:27, hp:150, atk:23, exp:110, gold:52},
  mountorc:   {name:'Górski Ork',           kind:'orc',     lvl:28, hp:160, atk:25, exp:118, gold:56},
  cavespider: {name:'Jaskiniowy Pająk',     kind:'spider',  lvl:32, hp:190, atk:29, exp:140, gold:66},
  wyrmling:   {name:'Smoczy Pomiot',        kind:'dragon',  lvl:34, hp:260, atk:34, exp:190, gold:90, elite:true},
  demonlesser:{name:'Pomniejszy Demon',     kind:'demon',   lvl:37, hp:230, atk:36, exp:170, gold:80},
  demongreat: {name:'Demon Zniszczenia',    kind:'demon',   lvl:39, hp:300, atk:42, exp:220, gold:100, elite:true},
  fortorc:    {name:'Elitarny Strażnik Twierdzy',kind:'orc',lvl:42, hp:340, atk:44, exp:250, gold:120, elite:true},
  fortdemon:  {name:'Demon Bramy',          kind:'demon',   lvl:44, hp:380, atk:48, exp:280, gold:135, elite:true},
  cryptskel:  {name:'Strażnik Krypty',     kind:'skeleton',lvl:10, hp:70,  atk:11, exp:50,  gold:22},
  cryptghost: {name:'Upiór Krypty',        kind:'ghost',   lvl:11, hp:62,  atk:12, exp:52,  gold:23},
  cryptlord:  {name:'Lord Krypty',         kind:'skeleton',lvl:12, hp:260, atk:15, exp:260, gold:140, elite:true},
  druid:      {name:'Skażony Druid',       kind:'druid',   lvl:14, hp:96,  atk:15, exp:70,  gold:30},
  darkwolf:   {name:'Wilk Przeklętego Gaju',kind:'wolf',   lvl:15, hp:104, atk:16, exp:74,  gold:32},
  ent:        {name:'Przeklęty Ent',       kind:'orc',     lvl:16, hp:380, atk:20, exp:300, gold:160, elite:true},
  minespider: {name:'Kopalniany Pająk',    kind:'spider',  lvl:24, hp:140, atk:21, exp:96,  gold:44},
  mineorc:    {name:'Ork Kopacz',          kind:'orc',     lvl:25, hp:150, atk:23, exp:104, gold:48},
  minefore:   {name:'Brygadzista Orków',   kind:'orc',     lvl:27, hp:520, atk:30, exp:420, gold:220, elite:true},
  voidghost:  {name:'Widmo Pustki',        kind:'ghost',   lvl:47, hp:420, atk:52, exp:300, gold:150},
  shadowknight:{name:'Rycerz Cienia',      kind:'demon',   lvl:48, hp:520, atk:56, exp:340, gold:170, elite:true},
  voidking:   {name:'Cień Pradawny',       kind:'dragon',  lvl:50, hp:2600,atk:80, exp:2500,gold:1500,boss:true},
  shadowlord: {name:'Władca Cieni',         kind:'dragon',  lvl:50, hp:1400,atk:70, exp:1200,gold:900, boss:true},
  // --- Wydmy Skorpionów (18-22)
  scorpion:   {name:'Pustynny Skorpion',   kind:'spider',  lvl:19, hp:84,  atk:14, exp:62,  gold:28},
  dunebandit: {name:'Bandyta z Wydm',      kind:'goblin',  lvl:20, hp:88,  atk:15, exp:66,  gold:30},
  sandwraith: {name:'Widmo Piasków',       kind:'ghost',   lvl:21, hp:80,  atk:16, exp:70,  gold:32},
  sandgolem:  {name:'Piaskowy Golem',      kind:'orc',     lvl:21, hp:330, atk:22, exp:280, gold:150, elite:true},
  pharaoh:    {name:'Faraon Piasków',      kind:'skeleton',lvl:22, hp:620, atk:27, exp:560, gold:320, boss:true},
  // --- Lodowa Cytadela (28-32)
  icewraith:  {name:'Lodowe Widmo',        kind:'ghost',   lvl:28, hp:150, atk:24, exp:114, gold:54},
  frostgoblin:{name:'Mroźny Goblin',       kind:'goblin',  lvl:29, hp:158, atk:25, exp:118, gold:56},
  yeti:       {name:'Yeti Cytadeli',       kind:'orc',     lvl:30, hp:560, atk:32, exp:450, gold:240, elite:true},
  frostqueen: {name:'Królowa Mrozu',       kind:'dragon',  lvl:32, hp:1100,atk:40, exp:900, gold:520, boss:true},
  // --- Wulkaniczne Kuźnie (38-42)
  lavaimp:    {name:'Lawowy Diablik',      kind:'demon',   lvl:38, hp:240, atk:38, exp:178, gold:84},
  forgeguard: {name:'Strażnik Kuźni',      kind:'skeleton',lvl:40, hp:290, atk:41, exp:198, gold:94},
  magmagolem: {name:'Magmowy Golem',       kind:'orc',     lvl:41, hp:720, atk:49, exp:540, gold:270, elite:true},
  forgelord:  {name:'Pan Kuźni',           kind:'demon',   lvl:42, hp:1600,atk:60, exp:1150,gold:720, boss:true},
  /* BEGIN GEN MONSTERS */
  boar: {name:'Dzik Łąkowy', kind:'wolf', lvl:3, hp:22, atk:4, exp:13, gold:6},
  wildhare: {name:'Wściekły Zając', kind:'rat', lvl:2, hp:19, atk:3, exp:11, gold:5},
  roadbandit: {name:'Rabuś Drogowy', kind:'goblin', lvl:4, hp:25, atk:4, exp:16, gold:7},
  crab: {name:'Krab Przybrzeżny', kind:'spider', lvl:10, hp:48, atk:10, exp:31, gold:14},
  pirate: {name:'Pirat Maruder', kind:'goblin', lvl:11, hp:53, atk:10, exp:34, gold:15},
  cannoneer: {name:'Kanonier Piratów', kind:'orc', lvl:12, hp:196, atk:15, exp:149, gold:75, elite:true},
  drowned: {name:'Utopiec', kind:'skeleton', lvl:15, hp:74, atk:14, exp:48, gold:21},
  crewghost: {name:'Widmo Załogi', kind:'ghost', lvl:16, hp:80, atk:15, exp:52, gold:23},
  firstmate: {name:'Oficer Zjawa', kind:'skeleton', lvl:17, hp:293, atk:20, exp:222, gold:112, elite:true},
  ghostcaptain: {name:'Kapitan Zjawa', kind:'skeleton', lvl:18, hp:740, atk:26, exp:535, gold:321, boss:true},
  siren: {name:'Syrena Zguby', kind:'druid', lvl:20, hp:106, atk:18, exp:68, gold:31},
  reefcrab: {name:'Rafowy Krab', kind:'spider', lvl:21, hp:113, atk:19, exp:72, gold:33},
  seaserpent: {name:'Morski Wąż', kind:'dragon', lvl:22, hp:410, atk:26, exp:308, gold:156, elite:true},
  raider: {name:'Najeźdźca Kanionu', kind:'goblin', lvl:24, hp:136, atk:21, exp:87, gold:39},
  canyonspider: {name:'Pająk Kanionu', kind:'spider', lvl:25, hp:144, atk:22, exp:92, gold:41},
  canyonbeast: {name:'Kanionowy Bies', kind:'wolf', lvl:26, hp:152, atk:23, exp:97, gold:44},
  rockworm: {name:'Skalny Czerw', kind:'spider', lvl:27, hp:547, atk:31, exp:409, gold:207, elite:true},
  drownedpriest: {name:'Utopiony Kapłan', kind:'druid', lvl:25, hp:144, atk:22, exp:92, gold:41},
  seaorc: {name:'Morski Ork', kind:'orc', lvl:26, hp:152, atk:23, exp:97, gold:44},
  coralghost: {name:'Koralowe Widmo', kind:'ghost', lvl:27, hp:161, atk:24, exp:102, gold:46},
  deepguard: {name:'Strażnik Głębin', kind:'orc', lvl:27, hp:547, atk:31, exp:409, gold:207, elite:true},
  kraken: {name:'Kraken', kind:'dragon', lvl:28, hp:1357, atk:40, exp:969, gold:581, boss:true},
  heathwolf: {name:'Wilk Wrzosowisk', kind:'wolf', lvl:13, hp:63, atk:12, exp:41, gold:18},
  hag: {name:'Wrzosowa Jędza', kind:'druid', lvl:14, hp:68, atk:13, exp:44, gold:20},
  bogwisp: {name:'Błędny Ognik', kind:'ghost', lvl:15, hp:74, atk:14, exp:48, gold:21},
  moorbeast: {name:'Bestia Wrzosowisk', kind:'orc', lvl:15, hp:252, atk:18, exp:191, gold:97, elite:true},
  barrowwight: {name:'Upiór Kurhanu', kind:'skeleton', lvl:18, hp:92, atk:16, exp:59, gold:27},
  gravethief: {name:'Rabuś Grobów', kind:'goblin', lvl:19, hp:99, atk:17, exp:64, gold:29},
  barrowknight: {name:'Rycerz Kurhanu', kind:'skeleton', lvl:20, hp:360, atk:23, exp:272, gold:138, elite:true},
  barrowking: {name:'Król Kurhanu', kind:'skeleton', lvl:21, hp:905, atk:30, exp:652, gold:391, boss:true},
  windwolf: {name:'Wilk Wichru', kind:'wolf', lvl:24, hp:136, atk:21, exp:87, gold:39},
  harpy: {name:'Harpia Wichrów', kind:'ghost', lvl:25, hp:144, atk:22, exp:92, gold:41},
  hilltroll: {name:'Górski Troll', kind:'orc', lvl:26, hp:152, atk:23, exp:97, gold:44},
  stonegiant: {name:'Kamienny Olbrzym', kind:'orc', lvl:27, hp:547, atk:31, exp:409, gold:207, elite:true},
  stormroc: {name:'Gromowy Rok', kind:'dragon', lvl:28, hp:1357, atk:40, exp:969, gold:581, boss:true},
  snowwolf: {name:'Wilk Śnieżny', kind:'wolf', lvl:33, hp:217, atk:29, exp:137, gold:62},
  frostspirit: {name:'Mroźny Duch', kind:'ghost', lvl:34, hp:228, atk:30, exp:143, gold:64},
  iceorc: {name:'Lodowy Ork', kind:'orc', lvl:35, hp:238, atk:31, exp:150, gold:67},
  mammoth: {name:'Mamut Tundry', kind:'orc', lvl:36, hp:846, atk:41, exp:625, gold:317, elite:true},
  iceelem: {name:'Lodowy Żywiołak', kind:'ghost', lvl:39, hp:282, atk:34, exp:177, gold:80},
  iceguard: {name:'Lodowy Strażnik', kind:'skeleton', lvl:40, hp:294, atk:35, exp:184, gold:83},
  frostdrake: {name:'Młody Smok Lodu', kind:'dragon', lvl:41, hp:1040, atk:47, exp:765, gold:387, elite:true},
  glacierlord: {name:'Pan Lodowca', kind:'dragon', lvl:42, hp:2545, atk:59, exp:1788, gold:1073, boss:true},
  obsscorp: {name:'Obsydianowy Skorpion', kind:'spider', lvl:39, hp:282, atk:34, exp:177, gold:80},
  glassimp: {name:'Szklany Diabeł', kind:'demon', lvl:40, hp:294, atk:35, exp:184, gold:83},
  obsgolem: {name:'Obsydianowy Golem', kind:'orc', lvl:41, hp:1040, atk:47, exp:765, gold:387, elite:true},
  ashrev: {name:'Popielny Upiór', kind:'ghost', lvl:44, hp:343, atk:38, exp:214, gold:96},
  hellhound: {name:'Piekielny Ogar', kind:'wolf', lvl:45, hp:356, atk:39, exp:222, gold:100},
  emberdemon: {name:'Demon Żaru', kind:'demon', lvl:46, hp:369, atk:40, exp:230, gold:103},
  ashgolem: {name:'Popielny Golem', kind:'orc', lvl:46, hp:1255, atk:52, exp:919, gold:465, elite:true},
  ashprince: {name:'Książę Popiołów', kind:'demon', lvl:47, hp:3060, atk:66, exp:2140, gold:1284, boss:true},
  stormspirit: {name:'Burzowy Duch', kind:'ghost', lvl:45, hp:356, atk:39, exp:222, gold:100},
  skyknight: {name:'Rycerz Burz', kind:'skeleton', lvl:46, hp:369, atk:40, exp:230, gold:103},
  thunderimp: {name:'Piorunowy Demon', kind:'demon', lvl:46, hp:369, atk:40, exp:230, gold:103},
  thunderdrake: {name:'Gromowy Smok', kind:'dragon', lvl:47, hp:1300, atk:53, exp:951, gold:482, elite:true},
  voidstalker: {name:'Łowca Pustki', kind:'demon', lvl:48, hp:396, atk:42, exp:246, gold:111},
  voidhound: {name:'Ogar Pustki', kind:'wolf', lvl:49, hp:410, atk:43, exp:254, gold:115},
  wastewraith: {name:'Widmo Pustkowi', kind:'ghost', lvl:49, hp:410, atk:43, exp:254, gold:115},
  voidgolem: {name:'Golem Pustki', kind:'orc', lvl:50, hp:1442, atk:57, exp:1052, gold:533, elite:true},
  wastetitan: {name:'Tytan Pustkowi', kind:'orc', lvl:50, hp:3392, atk:70, exp:2367, gold:1420, boss:true},
/* END GEN MONSTERS */
};

/* ---- balans trudności potworów (lustro: src/combat.js, stała BAL — zmieniaj w obu miejscach) ---- */
const BAL={hpBase:3.6,hpSlope:0.015,atkBase:3.2,atkSlope:0.012,expMul:1.3};
// na początku gry łagodniej (rampa: pierwsze poziomy), potem pełny mnożnik malejący z poziomem
function balHpMul(lv){ return Math.min(Math.max(1.6,BAL.hpBase-BAL.hpSlope*lv),1.5+0.2*lv); }
function balAtkMul(lv){ return Math.min(Math.max(1.4,BAL.atkBase-BAL.atkSlope*lv),1.4+0.18*lv); }
// EXP zależny od różnicy poziomów: "szare" potwory dają mało, silniejsze trochę więcej (lustro: expGapMul w src/combat.js)
function expGapMul(heroLvl,monLvl){ const d=monLvl-heroLvl; return d>=0?Math.min(1.5,1+0.05*d):Math.max(0.1,1+0.12*d); }
function xpNeeded(lvl){ return Math.floor(Math.min(40*Math.pow(1.35,lvl-1),9*Math.pow(lvl,2.1))); }

function newHero(name,cls){
  const b=CLASS_BASE[cls];
  return {name:name,cls:cls,lvl:1,exp:0,gold:20,
    hp:b.hp,maxHp:b.hp,mp:b.mp,maxMp:b.mp,atk:b.atk,def:b.def,
    inventory:[{id:'potion1',name:'Mikstura Zdrowia',rarity:'potion',heal:30}], history:[]};
}
function goldMul(){ return ((typeof NET!=='undefined'&&NET.rules&&NET.rules.gold)||1)*(typeof PARAGON!=='undefined'?1+PARAGON.val('gold'):1); }
function gainExp(amount){
  S.hero.exp+=Math.round(amount*((typeof NET!=='undefined'&&NET.rules&&NET.rules.xp)||1));
  let leveled=false; const lvl0=S.hero.lvl;
  while(S.hero.exp>=xpNeeded(S.hero.lvl)){
    S.hero.exp-=xpNeeded(S.hero.lvl);
    S.hero.lvl++;
    const b=CLASS_BASE[S.hero.cls];
    S.hero.maxHp+=Math.round(b.hp*0.18);
    S.hero.maxMp+=Math.round(b.mp*0.15);
    S.hero.atk+=Math.round(b.atk*0.22)+1;
    S.hero.def+=Math.round(b.def*0.22)+1;
    S.hero.hp=S.hero.maxHp; S.hero.mp=S.hero.maxMp;
    leveled=true;
  }
  if(leveled&&typeof PARAGON!=='undefined') PARAGON.onLevels(lvl0,S.hero.lvl);
  if(leveled){ sfx('level'); setTimeout(()=>{ try{ checkAch(); }catch(x){} },0); toast('Awans! Poziom '+S.hero.lvl+' — nowy punkt umiejętności! [K]'); if(typeof fxLevelUp==='function') fxLevelUp(S.hero.lvl); }
}
function addHistory(text){
  S.hero.history.unshift({t:Date.now(),text:text});
  S.hero.history=S.hero.history.slice(0,40);
}
function legendaryDrop(mr){
  const h=S&&S.hero; if(!h||h.lvl<40||!(mr.boss||mr.elite)) return null;
  if(Math.random()>(mr.boss?0.35:0.05)) return null;
  const pool=ITEM_POOL.filter(i=>i.rarity==='legendary'&&(!i.cls||i.cls===h.cls)); if(!pool.length) return null;
  return rollAffixes({...pool[Math.floor(Math.random()*pool.length)]},h.lvl);
}
function randomDrop(chance,pool){
  if(Math.random()>chance) return null;
  const L=(S&&S.hero)?S.hero.lvl:1;
  const p=pool||ITEM_POOL.filter(i=>!i.bag&&i.rarity!=='legendary'&&(i.rarity!=='potion'||Math.random()<0.4)&&(!i.cls||!S||!S.hero||i.cls===S.hero.cls)&&(i.slot==='consumable'||(()=>{ const r=reqLvl(i)||TIER_REQ[itemTier(i)]||1; return r<=L+3&&r>=L-18; })()));
  const it={...p[Math.floor(Math.random()*p.length)]};
  return (typeof rollAffixes==='function'&&S&&S.hero)?rollAffixes(it,S.hero.lvl):it;
}
function toast(msg){const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),1800);}

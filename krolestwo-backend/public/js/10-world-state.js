/* ============================================================
   RUNTIME WORLD STATE
   ============================================================ */
const canvas=document.getElementById('game-canvas');
const ctx=canvas.getContext('2d');
const dbgCanvas=document.getElementById('debug-overlay');
const dbgCtx=dbgCanvas.getContext('2d');
const minimapCanvas=document.getElementById('minimap');
const minimapCtx=minimapCanvas.getContext('2d');

let camera={x:0,y:0,zoom:1};
let world={ currentId:null, def:null, monsters:[], groundItems:[], fog:null };
let player=null;
let keys={};
let lastFrameTime=0;
let gameRunning=false;
let currentInteractable=null;
let touchMove={x:0,y:0,active:false};
let isMobile = ('ontouchstart' in window) || navigator.maxTouchPoints>0;

const QUESTS={
  q_rats:{id:'q_rats', giver:'karczmarz', name:'Oczyszczenie Okolic', desc:'Pokonaj 5 szkodników w okolicach miasta i lasu.',
    type:'kill', targetKinds:['rat','goblin'], count:5, reward:{gold:40,exp:30}},
  q_lostcaravan:{id:'q_lostcaravan', giver:'kupiec', name:'Zaginiony Kupiec', desc:'Znajdź zaginiony towar ukryty w Lesie Cieni.',
    type:'collect', chestId:'for_chest2', count:1, reward:{gold:60,exp:50,item:'ring1'}},
  q_farm:{id:'q_farm', giver:'rolnik', name:'Szkodniki na Polach', desc:'Pokonaj 6 wilków, szczurów lub goblinów na Opuszczonych Polach.',
    type:'kill', targetKinds:['rat','wolf','goblin'], count:6, reward:{gold:70,exp:60,item:'boots1'}},
  q_witch:{id:'q_witch', giver:'morga', name:'Duchy Bagien', desc:'Pokonaj 4 widma w Zapomnianych Bagnach.',
    type:'kill', targetKinds:['bogwraith','ghost'], count:4, reward:{gold:160,exp:220,item:'amulet1'}},
  q_mine:{id:'q_mine', giver:'gornik', name:'Orkowie w Sztolniach', desc:'Pokonaj 5 orków kopaczy w Opuszczonej Kopalni.',
    type:'kill', targetKinds:['mineorc'], count:5, reward:{gold:320,exp:480,item:'helm2'}},
  q_dunes:{id:'q_dunes', giver:'karawaniarz', name:'Żądła Pustyni', desc:'Pokonaj 5 pustynnych skorpionów na Wydmach Skorpionów.',
    type:'kill', targetKinds:['scorpion'], count:5, reward:{gold:260,exp:420,item:'helm2'}},
  q_ice:{id:'q_ice', giver:'lowca', name:'Lodowe Widma', desc:'Pokonaj 5 lodowych widm w Lodowej Cytadeli.',
    type:'kill', targetKinds:['icewraith'], count:5, reward:{gold:480,exp:820,item:'cloak1'}},
  q_forge:{id:'q_forge', giver:'kowalognia', name:'Serce Kuźni', desc:'Pokonaj Pana Kuźni w Wulkanicznych Kuźniach.',
    type:'boss', monsterId:'fg_boss', count:1, reward:{gold:1100,exp:1900,item:'blade1'}},
  /* BEGIN GEN QUESTS */
  q_meadow:{id:'q_meadow', giver:'meadow_q', name:'Łowy: Łąki Świtu', desc:'Pokonaj 5 potworów: Dzik Łąkowy lub Wściekły Zając w lokacji Łąki Świtu.',
    type:'kill', targetKinds:['boar','wildhare'], count:5, reward:{gold:38,exp:42,item:'boots1'}},
  q_harbor:{id:'q_harbor', giver:'harbor_quest', name:'Zlecenie z Port Mgieł', desc:'Pokonaj 6 potworów: Krab Przybrzeżny w lokacji Wybrzeże Rozbitków.',
    type:'kill', targetKinds:['crab'], count:6, reward:{gold:82,exp:108,item:'helm1'}},
  q_coast:{id:'q_coast', giver:'coast_q', name:'Łowy: Wybrzeże Rozbitków', desc:'Pokonaj 5 potworów: Krab Przybrzeżny lub Pirat Maruder w lokacji Wybrzeże Rozbitków.',
    type:'kill', targetKinds:['crab','pirate'], count:5, reward:{gold:93,exp:124,item:'sword1'}},
  q_shipwreck:{id:'q_shipwreck', giver:'shipwreck_q', name:'Łowy: Wrak Galeonu', desc:'Pokonaj 5 potworów: Utopiec lub Widmo Załogi w lokacji Wrak Galeonu.',
    type:'kill', targetKinds:['drowned','crewghost'], count:5, reward:{gold:163,exp:230,item:'amulet1'}},
  q_shipwreck_boss:{id:'q_shipwreck_boss', giver:'shipwreck_q', name:'Koniec tyrana: Kapitan Zjawa', desc:'Pokonaj bossa Kapitan Zjawa w lokacji Wrak Galeonu.',
    type:'boss', monsterId:'shipwreck_boss', count:1, reward:{gold:437,exp:622,item:'cloak1'}},
  q_shoals:{id:'q_shoals', giver:'shoals_q', name:'Łowy: Mielizny Syren', desc:'Pokonaj 5 potworów: Syrena Zguby lub Rafowy Krab w lokacji Mielizny Syren.',
    type:'kill', targetKinds:['siren','reefcrab'], count:5, reward:{gold:259,exp:374,item:'sword2'}},
  q_canyon:{id:'q_canyon', giver:'canyon_q', name:'Łowy: Kanion Zachodu', desc:'Pokonaj 5 potworów: Najeźdźca Kanionu lub Pająk Kanionu w lokacji Kanion Zachodu.',
    type:'kill', targetKinds:['raider','canyonspider'], count:5, reward:{gold:355,exp:518,item:'amulet1'}},
  q_sunken:{id:'q_sunken', giver:'sunken_q', name:'Łowy: Zatopiona Świątynia', desc:'Pokonaj 5 potworów: Utopiony Kapłan lub Morski Ork w lokacji Zatopiona Świątynia.',
    type:'kill', targetKinds:['drownedpriest','seaorc'], count:5, reward:{gold:382,exp:557,item:'boots2'}},
  q_sunken_boss:{id:'q_sunken_boss', giver:'sunken_q', name:'Koniec tyrana: Kraken', desc:'Pokonaj bossa Kraken w lokacji Zatopiona Świątynia.',
    type:'boss', monsterId:'sunken_boss', count:1, reward:{gold:963,exp:1411,item:'blade1'}},
  q_oasis:{id:'q_oasis', giver:'oasis_quest', name:'Zlecenie z Oaza Karawan', desc:'Pokonaj 6 potworów: Wilk Wrzosowisk w lokacji Wrzosowiska.',
    type:'kill', targetKinds:['heathwolf'], count:6, reward:{gold:118,exp:162,item:'armor2'}},
  q_moors:{id:'q_moors', giver:'moors_q', name:'Łowy: Wrzosowiska', desc:'Pokonaj 5 potworów: Wilk Wrzosowisk lub Wrzosowa Jędza w lokacji Wrzosowiska.',
    type:'kill', targetKinds:['heathwolf','hag'], count:5, reward:{gold:132,exp:183,item:'helm2'}},
  q_barrow:{id:'q_barrow', giver:'barrow_q', name:'Łowy: Kurhany Zapomnianych', desc:'Pokonaj 5 potworów: Upiór Kurhanu lub Rabuś Grobów w lokacji Kurhany Zapomnianych.',
    type:'kill', targetKinds:['barrowwight','gravethief'], count:5, reward:{gold:218,exp:312,item:'amulet1'}},
  q_barrow_boss:{id:'q_barrow_boss', giver:'barrow_q', name:'Koniec tyrana: Król Kurhanu', desc:'Pokonaj bossa Król Kurhanu w lokacji Kurhany Zapomnianych.',
    type:'boss', monsterId:'barrow_boss', count:1, reward:{gold:571,exp:823,item:'ring2'}},
  q_stonewatch:{id:'q_stonewatch', giver:'stonewatch_quest', name:'Zlecenie z Strażnica Kamienna', desc:'Pokonaj 6 potworów: Wilk Wichru w lokacji Wyżyny Wichrów.',
    type:'kill', targetKinds:['windwolf'], count:6, reward:{gold:330,exp:479,item:'boots2'}},
  q_highlands:{id:'q_highlands', giver:'highlands_q', name:'Łowy: Wyżyny Wichrów', desc:'Pokonaj 5 potworów: Wilk Wichru lub Harpia Wichrów w lokacji Wyżyny Wichrów.',
    type:'kill', targetKinds:['windwolf','harpy'], count:5, reward:{gold:382,exp:557,item:'armor2'}},
  q_highlands_boss:{id:'q_highlands_boss', giver:'highlands_q', name:'Koniec tyrana: Gromowy Rok', desc:'Pokonaj bossa Gromowy Rok w lokacji Wyżyny Wichrów.',
    type:'boss', monsterId:'highlands_boss', count:1, reward:{gold:963,exp:1411,item:'cloak1'}},
  q_tundra:{id:'q_tundra', giver:'tundra_q', name:'Łowy: Tundra Wilczych Cieni', desc:'Pokonaj 5 potworów: Wilk Śnieżny lub Mroźny Duch w lokacji Tundra Wilczych Cieni.',
    type:'kill', targetKinds:['snowwolf','frostspirit'], count:5, reward:{gold:667,exp:986,item:'ring2'}},
  q_frostkeep:{id:'q_frostkeep', giver:'frostkeep_quest', name:'Zlecenie z Warownia Lodu', desc:'Pokonaj 6 potworów: Lodowy Żywiołak w lokacji Lodowiec Wieczny.',
    type:'kill', targetKinds:['iceelem'], count:6, reward:{gold:821,exp:1216,item:'ring2'}},
  q_glacier:{id:'q_glacier', giver:'glacier_q', name:'Łowy: Lodowiec Wieczny', desc:'Pokonaj 5 potworów: Lodowy Żywiołak lub Lodowy Strażnik w lokacji Lodowiec Wieczny.',
    type:'kill', targetKinds:['iceelem','iceguard'], count:5, reward:{gold:862,exp:1278,item:'cloak1'}},
  q_glacier_boss:{id:'q_glacier_boss', giver:'glacier_q', name:'Koniec tyrana: Pan Lodowca', desc:'Pokonaj bossa Pan Lodowca w lokacji Lodowiec Wieczny.',
    type:'boss', monsterId:'glacier_boss', count:1, reward:{gold:2084,exp:3093,item:'ring2'}},
  q_obsidian:{id:'q_obsidian', giver:'obsidian_q', name:'Łowy: Obsydianowa Pustynia', desc:'Pokonaj 5 potworów: Obsydianowy Skorpion lub Szklany Diabeł w lokacji Obsydianowa Pustynia.',
    type:'kill', targetKinds:['obsscorp','glassimp'], count:5, reward:{gold:862,exp:1278,item:'ring2'}},
  q_emberhold:{id:'q_emberhold', giver:'emberhold_quest', name:'Zlecenie z Ostoja Żaru', desc:'Pokonaj 6 potworów: Popielny Upiór w lokacji Popielne Pola.',
    type:'kill', targetKinds:['ashrev'], count:6, reward:{gold:1037,exp:1540,item:'cloak1'}},
  q_ashfields:{id:'q_ashfields', giver:'ashfields_q', name:'Łowy: Popielne Pola', desc:'Pokonaj 5 potworów: Popielny Upiór lub Piekielny Ogar w lokacji Popielne Pola.',
    type:'kill', targetKinds:['ashrev','hellhound'], count:5, reward:{gold:1083,exp:1610,item:'cloak1'}},
  q_ashfields_boss:{id:'q_ashfields_boss', giver:'ashfields_q', name:'Koniec tyrana: Książę Popiołów', desc:'Pokonaj bossa Książę Popiołów w lokacji Popielne Pola.',
    type:'boss', monsterId:'ashfields_boss', count:1, reward:{gold:2593,exp:3857,item:'blade1'}},
  q_spire:{id:'q_spire', giver:'spire_q', name:'Łowy: Iglica Burz', desc:'Pokonaj 5 potworów: Burzowy Duch lub Rycerz Burz w lokacji Iglica Burz.',
    type:'kill', targetKinds:['stormspirit','skyknight'], count:5, reward:{gold:1130,exp:1680,item:'blade1'}},
  q_wasteland:{id:'q_wasteland', giver:'wasteland_q', name:'Łowy: Pustkowia Zapomnienia', desc:'Pokonaj 5 potworów: Łowca Pustki lub Ogar Pustki w lokacji Pustkowia Zapomnienia.',
    type:'kill', targetKinds:['voidstalker','voidhound'], count:5, reward:{gold:1279,exp:1903,item:'ring2'}},
  q_wasteland_boss:{id:'q_wasteland_boss', giver:'wasteland_q', name:'Koniec tyrana: Tytan Pustkowi', desc:'Pokonaj bossa Tytan Pustkowi w lokacji Pustkowia Zapomnienia.',
    type:'boss', monsterId:'wasteland_boss', count:1, reward:{gold:2926,exp:4356,item:'blade1'}},
/* END GEN QUESTS */
  q_shadowlord:{id:'q_shadowlord', giver:'straznik', name:'Władca Cieni', desc:'Wkrocz do Twierdzy Cieni i pokonaj Władcę Cieni.',
    type:'boss', monsterId:'ft_boss', count:1, reward:{gold:900,exp:1200,item:'cloak1'}},
};

function tileWalkable(mapDef,x,y){
  if(x<0||y<0||x>=mapDef.width||y>=mapDef.height) return false;
  const t=mapDef.ground[y][x];
  if(!TILE_TYPES[t] || !TILE_TYPES[t].walkable) return false;
  return true;
}
function objAt(mapDef,x,y){
  return mapDef.objects.find(o=>o.x===x && o.y===y);
}
function isBlockedByObject(mapDef,x,y){
  const o=objAt(mapDef,x,y);
  if(!o) return false;
  return objBlocks(o.type);
}
function chestAt(mapDef,x,y){ return mapDef.chests.find(c=>c.x===x&&c.y===y); }
function npcAt(mapDef,x,y){ return mapDef.npcs.find(n=>n.x===x&&n.y===y); }
function portalAt(mapDef,x,y){ return mapDef.portals.find(p=> x>=p.x && x<p.x+(p.w||1) && y>=p.y && y<p.y+(p.h||1) ); }
function monsterAt(x,y){ return world.monsters.find(m=>!m.dead && Math.round(m.x)===x && Math.round(m.y)===y); }

function tileFree(mapDef,x,y,ignoreMonster){
  if(!tileWalkable(mapDef,x,y)) return false;
  if(isBlockedByObject(mapDef,x,y)) return false;
  const chest=chestAt(mapDef,x,y); if(chest) return false;
  const m=monsterAt(x,y); if(m && m!==ignoreMonster) return false;
  return true;
}

function fogKey(mapId){ return mapId; }
function ensureFogArray(mapId){
  const def=WORLD_MAPS[mapId];
  if(!S.world.fog[mapId]) S.world.fog[mapId]=new Array(def.width*def.height).fill(0);
  else if(S.world.fog[mapId].length!==def.width*def.height){
    // safety in case of definition change
    const arr=new Array(def.width*def.height).fill(0);
    S.world.fog[mapId]=arr;
  }
  return S.world.fog[mapId];
}
function revealFog(mapId,cx,cy,radius){
  const def=WORLD_MAPS[mapId]; const fog=ensureFogArray(mapId);
  for(let y=cy-radius;y<=cy+radius;y++){
    for(let x=cx-radius;x<=cx+radius;x++){
      if(x<0||y<0||x>=def.width||y>=def.height) continue;
      if((x-cx)**2+(y-cy)**2<=radius*radius) fog[y*def.width+x]=1;
    }
  }
}

function spawnMonsterRuntime(mapId,spawnDef){
  const deathT=S.world.deadMonsters[spawnDef.id];
  const tpl=MONSTER_DEFS[spawnDef.tpl];
  const isBoss=tpl.boss;
  const respawnMs = isBoss? 10*60000 : (tpl.elite? 4*60000 : 40000);
  if(deathT){
    const elapsed=Date.now()-deathT;
    if(elapsed<respawnMs) return null; // still dead, waiting respawn
  }
  const zr=WORLD_MAPS[mapId].levelRange, mid=(zr[0]+zr[1])/2, hv=hash2(spawnDef.x,spawnDef.y,5);
  let lv=tpl.lvl; if(!isBoss&&tpl.lvl<mid-1) lv=Math.round(mid-1+hv*2);
  const k=lv===tpl.lvl?1:1+(lv-tpl.lvl)*0.1, roleAtk=isBoss?0.8:(tpl.elite?0.9:1);
  const sdef={...tpl,lvl:lv,hp:Math.round(tpl.hp*k*balHpMul(lv)),atk:Math.round(tpl.atk*k*balAtkMul(lv)*roleAtk),exp:Math.round(tpl.exp*k*BAL.expMul),gold:Math.round(tpl.gold*k)};
  const affixes=['swift','armored','vampiric','explosive','frenzied','thorny','chilling'];
  return {
    id:spawnDef.id, tpl:spawnDef.tpl, def:sdef,
    x:spawnDef.x, y:spawnDef.y, homeX:spawnDef.x, homeY:spawnDef.y,
    radius:spawnDef.radius||3, dir:'down', frame:0, animT:0,
    state:'idle', moveT:0, dead:false, curHp:sdef.hp, respawnMs,
    elite:tpl.elite, boss:tpl.boss, nightOnly:tpl.nightOnly,
    status:{stun:0,slow:0,burn:null,poison:null}, cdT:0,
    affix:(tpl.elite&&!isBoss)?affixes[Math.floor(hv*affixes.length)%affixes.length]:null,
  };
}
function loadMapMonsters(mapId){
  const def=WORLD_MAPS[mapId];
  const list=[];
  def.monsterSpawns.forEach(sd=>{
    const m=spawnMonsterRuntime(mapId,sd);
    if(m) list.push(m);
  });
  return list;
}

function enterMap(mapId,spawnX,spawnY){
  const def=WORLD_MAPS[mapId];
  world.currentId=mapId; world.def=def; bakeMap(def); if(typeof resetCombatField==='function') resetCombatField(); if(typeof netOnMapChange==='function') netOnMapChange();
  world.monsters=loadMapMonsters(mapId);
  world.groundItems=[];
  if(!S.world.visitedMaps.includes(mapId)){ S.world.visitedMaps.push(mapId); setTimeout(()=>{ try{ checkAch(); }catch(x){} },0); }
  player.x=spawnX; player.y=spawnY; player.px=spawnX; player.py=spawnY;
  ensureFogArray(mapId);
  revealFog(mapId, Math.round(spawnX), Math.round(spawnY), 6);
  document.getElementById('minimap-label').textContent=def.name+'  Lv '+def.levelRange[0]+'-'+def.levelRange[1];
  camera.x=spawnX*TILE; camera.y=spawnY*TILE;
  if(typeof showBanner==='function') showBanner(def.name,'Poziomy '+def.levelRange[0]+'–'+def.levelRange[1]);
}

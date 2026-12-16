/* ============================================================
   SEEDED RNG (deterministic map decoration)
   ============================================================ */
function mulberry32(a){
  return function(){
    a|=0; a=a+0x6D2B79F5|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}

/* ============================================================
   SAVE / LOAD  (extended: world position, current map, fog of war,
   opened chests, dead monsters + respawn timers, quests, day/night)
   ============================================================ */
function defaultWorldState(){
  const ts=(typeof WORLD_MAPS!=='undefined' && WORLD_MAPS.town) ? WORLD_MAPS.town.spawn : {x:15,y:11};
  return {
    map:'town', x:ts.x, y:ts.y,
    dir:'down',
    fog:{},            // mapId -> array of 0/1 (revealed) flattened, run-length encoded as string
    visitedMaps:['town'],
    openedChests:{},   // chestId -> true
    deadMonsters:{},   // monsterId -> deathTimestamp (for respawn)
    quests:{},         // questId -> {status:'available'|'active'|'done', progress:0}
    clock: 600,        // in-game minutes elapsed (starts 10:00), drives day/night
    flags:{}, kills:{}, tracked:null,
  };
}
function save(){
  if(typeof BACKUP!=='undefined'&&BACKUP.locked) return; // trwa import kopii — nie nadpisuj świeżo wczytanego zapisu
  try{
    if(S.world && player){ S.world.map=world.currentId; S.world.x=player.x; S.world.y=player.y; S.world.dir=player.dir; }
    if(typeof NET!=='undefined'&&NET.online){ netSaveSoon(); return; }
    localStorage.setItem(SAVE_KEY+':'+S.account, JSON.stringify(S));
  }catch(e){ console.error('save failed',e); if(!save.warned){ save.warned=true; toast('Uwaga: nie udało się zapisać gry (pamięć przeglądarki pełna lub zablokowana). Zrób kopię w Ustawieniach.'); } }
}
function loadAccount(name){
  try{
    const raw=localStorage.getItem(SAVE_KEY+':'+name);
    if(raw) return JSON.parse(raw);
    // migrate old v1 saves (no world data)
    const old=localStorage.getItem(OLD_SAVE_KEY+':'+name);
    if(old){
      const parsed=JSON.parse(old);
      parsed.world=defaultWorldState();
      toast('Zapis zmigrowany do nowej wersji świata.');
      return parsed;
    }
    return null;
  }catch(e){ return null; }
}
function ensureWorldState(){
  if(!S.world) S.world=defaultWorldState();
  if(!S.world.fog) S.world.fog={};
  if(!S.world.visitedMaps) S.world.visitedMaps=['town'];
  if(!S.world.openedChests) S.world.openedChests={};
  if(!S.world.deadMonsters) S.world.deadMonsters={};
  if(!S.world.quests) S.world.quests={};
  if(typeof S.world.clock!=='number') S.world.clock=600;
  if(!S.world.flags) S.world.flags={};
  if(!S.world.kills) S.world.kills={};
}

/* ============================================================
   GUI 2: world map screen, bestiary, settings, quick potion,
   character sheet, quest log, banners, portraits
   ============================================================ */
const MAP_NODES={
  swamp:{x:12,y:88}, forest:{x:34,y:88}, town:{x:60,y:88}, farm:{x:88,y:88},
  witchhut:{x:12,y:74}, grove:{x:34,y:74}, cemetery:{x:60,y:74}, crypt:{x:88,y:74},
  ruins:{x:60,y:60}, mine:{x:88,y:60},
  mountains:{x:60,y:46}, cave:{x:88,y:46},
  demonlands:{x:60,y:32}, fortress:{x:60,y:18}, shadowrealm:{x:60,y:5},
  dunes:{x:34,y:60}, icecitadel:{x:34,y:46}, forge:{x:88,y:32},
};
Object.assign(MAP_NODES,GEN_NODES);
let mapSel=null, questTab='active';

function ensureSettings(){
  if(!S.settings) S.settings={};
  const d={minimap:true,names:true,hints:true,touch:isMobile,combatMode:'action'};
  Object.keys(d).forEach(k=>{ if(!(k in S.settings)) S.settings[k]=d[k]; });
}
function applySettings(){
  ensureSettings();
  document.getElementById('minimap-wrap').style.display=S.settings.minimap?'block':'none';
  document.getElementById('zoom-hint').style.display=S.settings.hints?'':'none';
  document.getElementById('touch-controls').classList.toggle('show',!!S.settings.touch);
}
function showBanner(title,sub){
  const el=document.getElementById('map-banner'); if(!el) return;
  el.innerHTML='<div class="bt">'+title+'</div><div class="bs">'+sub+'</div>';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
function fmtClock(){
  const m=Math.floor(S.world.clock)%1440; const hh=Math.floor(m/60), mm=m%60;
  return (weather.rain>0.3?'☂ ':(isNight()?'☾ ':'☀ '))+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');
}
function potionCount(){ let n=0; S.hero.bags.forEach(b=>b.items.forEach(i=>{ if(i&&i.heal) n++; })); return n; }
function quickPotion(){
  if(!gameRunning||!S||!S.hero||combat||inst||anyModalOpen()||player.dead) return;
  const h=S.hero;
  if(h.hp>=h.maxHp){ toast('Masz pełne HP.'); return; }
  if(isAction()&&player.cd&&player.cd.potion>0){ toast('Mikstura jeszcze się odnawia.'); return; }
  const list=[]; h.bags.forEach(b=>b.items.forEach((it,i)=>{ if(it&&it.heal) list.push({bag:b,i:i,item:it}); }));
  if(!list.length){ toast('Brak mikstur w torbach.'); return; }
  list.sort((a,b)=>a.item.heal-b.item.heal);
  const missing=h.maxHp-h.hp;
  const pick=list.find(r=>r.item.heal>=missing)||list[list.length-1];
  h.hp=Math.min(h.maxHp,h.hp+pick.item.heal); consumePotion(pick);
  if(isAction()&&player.cd){ player.cd.potion=6; player.cdMax.potion=6; }
  addFloater(player.x,player.y-0.6,'+'+pick.item.heal,'#7fe08a',false);
  toast('Wypito: '+pick.item.name); save(); renderTopHud();
}
function exploredPct(id){
  const def=WORLD_MAPS[id]; const fog=S.world.fog[id]; if(!fog) return 0;
  let tot=0,rev=0;
  for(let y=0;y<def.height;y++) for(let x=0;x<def.width;x++){ if(TILE_TYPES[def.ground[y][x]].walkable){ tot++; if(fog[y*def.width+x]) rev++; } }
  return tot?Math.min(100,Math.round(100*rev/tot)):0;
}

/* ---- portraits ---- */
function drawHeroPortrait(cv,scale){
  const g=cv.getContext('2d'); g.clearRect(0,0,cv.width,cv.height); g.imageSmoothingEnabled=false;
  drawHumanoid(g,cv.width/2,cv.height*0.6,{...playerPalette(),dir:'down',frame:0,scale:scale||2.0});
}
function drawMonsterPortrait(cv,def,dim){
  const g=cv.getContext('2d'); g.clearRect(0,0,cv.width,cv.height); g.imageSmoothingEnabled=false;
  const art=monsterArt(tplOfDef(def),def.kind); if(!art) return;
  const sc=(art.scale||1)*(def.boss?1.25:(def.elite?1.6:1.8));
  art.draw(g,cv.width/2,cv.height*0.62,{...art,dir:'down',frame:0,scale:sc,t:0});
}
function drawNpcPortrait(cv,npc){
  const g=cv.getContext('2d'); g.clearRect(0,0,cv.width,cv.height); g.imageSmoothingEnabled=false;
  drawHumanoid(g,cv.width/2,cv.height*0.64,{bodyColor:npc.color,headColor:'#d8b08a',accent:'#221c30',...(NPC_LOOKS[npc.role]||{head:'hair',hair:'#4a3a2a'}),dir:'down',frame:0,scale:1.9});
}

/* ---- character sheet ---- */
function renderWorldChar(){
  const h=S.hero; ensureInventory();
  drawHeroPortrait(document.getElementById('char-pic'),2.8);
  document.getElementById('char-name').textContent=h.name;
  document.getElementById('char-class').textContent=h.cls+' • poziom '+h.lvl;
  const need=xpNeeded(h.lvl);
  document.getElementById('char-bars').innerHTML=
    '<div class="statbar"><div class="lbl"><span>HP</span><span>'+Math.floor(h.hp)+' / '+h.maxHp+'</span></div><div class="bar"><i style="width:'+(100*h.hp/h.maxHp)+'%"></i></div></div>'+
    '<div class="statbar"><div class="lbl"><span>MP</span><span>'+Math.floor(h.mp)+' / '+h.maxMp+'</span></div><div class="bar mp"><i style="width:'+(100*h.mp/h.maxMp)+'%"></i></div></div>'+
    '<div class="statbar"><div class="lbl"><span>Doświadczenie</span><span>'+h.exp+' / '+need+'</span></div><div class="bar xp"><i style="width:'+(100*h.exp/need)+'%"></i></div></div>';
  let eqA=0,eqD=0; EQUIP_SLOTS.forEach(sl=>{ const it=h.equip[sl.id]; if(it){ eqA+=itemAtk(it); eqD+=itemDef(it); } });
  const cb=CLASS_BASE[h.cls];
  document.getElementById('char-stats').innerHTML=
    '<div class="statline"><span>Atak</span><b>'+h.atk+(eqA?' <span class="small">(+'+eqA+' z ekw.)</span>':'')+'</b></div>'+
    '<div class="statline"><span>Obrona</span><b>'+h.def+(eqD?' <span class="small">(+'+eqD+' z ekw.)</span>':'')+'</b></div>'+
    '<div class="statline"><span>Złoto</span><b>'+h.gold+' zł</b></div>'+
    '<div class="statline"><span>Mikstury</span><b>'+potionCount()+'</b></div>'+
    '<div class="statline"><span>Pokonani wrogowie</span><b>'+Object.values(S.world.kills||{}).reduce((a,b)=>a+b,0)+'</b></div>'+
    '<div class="statline"><span>Odkryte lokacje</span><b>'+S.world.visitedMaps.length+' / '+MAP_ORDER.length+'</b></div>';
  document.getElementById('char-skill').innerHTML='<b style="color:var(--gold)">'+cb.skill+'</b> — koszt '+cb.skillCost+' MP, obrażenia ×'+cb.skillMult;
  const eq=document.getElementById('char-equip'); eq.innerHTML='';
  EQUIP_SLOTS.forEach(sl=>{
    const it=h.equip[sl.id]; const row=document.createElement('div'); row.className='itemrow';
    row.innerHTML=it?('<span class="itemname '+it.rarity+'"><img class="ico" src="'+itemIcon(it)+'"> '+it.name+'</span><span class="small">'+sl.label+'</span>'):('<span class="small">— '+sl.label+': puste</span>');
    eq.appendChild(row);
  });
  const list=document.getElementById('hist-list'); list.innerHTML='';
  document.getElementById('hist-empty').classList.toggle('hidden', h.history.length>0);
  h.history.slice(0,12).forEach(hh=>{
    const d=document.createElement('div'); d.className='statline';
    d.innerHTML='<span>'+hh.text+'</span><span class="small">'+new Date(hh.t).toLocaleDateString()+'</span>';
    list.appendChild(d);
  });
}

/* ---- quest log ---- */
function rewardText(q){
  const parts=[]; if(q.reward.gold) parts.push(q.reward.gold+' zł'); if(q.reward.exp) parts.push(q.reward.exp+' EXP');
  if(q.reward.item){ const it=itemById(q.reward.item); if(it) parts.push(it.name); }
  return parts.join(', ');
}
function renderQuestLog(){
  const tabs=document.getElementById('quest-tabs'); tabs.innerHTML='';
  [['active','Aktywne'],['done','Ukończone']].forEach(([k,l])=>{
    const b=document.createElement('button'); b.textContent=l; if(questTab===k) b.classList.add('active');
    b.onclick=()=>{ questTab=k; renderQuestLog(); }; tabs.appendChild(b);
  });
  const list=document.getElementById('quest-list'); list.innerHTML='';
  const ids=Object.keys(S.world.quests).filter(id=>(S.world.quests[id].status==='done')===(questTab==='done'));
  const empty=document.getElementById('quest-empty');
  empty.textContent=questTab==='done'?'Nie ukończyłeś jeszcze żadnego questa.':'Brak aktywnych questów. Porozmawiaj z mieszkańcami świata (Karczmarz, Kupiec, Rolnik, Górnik, Strażnik, Morga).';
  empty.classList.toggle('hidden',ids.length>0);
  ids.forEach(id=>{
    const q=QUESTS[id], st=S.world.quests[id];
    const pct=Math.min(100,Math.round(100*st.progress/q.count));
    const div=document.createElement('div'); div.className='quest-item';
    div.innerHTML='<div class="qname">'+q.name+(S.world.tracked===id?' <span class="small">• śledzony</span>':'')+'</div><div class="qdesc">'+q.desc+'</div>'+
      '<div class="bar xp" style="margin:4px 0;"><i style="width:'+pct+'%"></i></div>'+
      '<div class="qprog">'+(st.status==='done'?'Ukończono':('Postęp: '+st.progress+' / '+q.count+(st.progress>=q.count?' — wróć do zleceniodawcy':'')))+'</div>'+
      '<div class="small">Nagroda: '+rewardText(q)+'</div>';
    if(st.status==='active'){
      const b=document.createElement('button'); b.textContent=S.world.tracked===id?'Przestań śledzić':'Śledź'; b.style.cssText='padding:5px 9px;font-size:.72em;margin-top:5px;';
      b.onclick=()=>{ S.world.tracked=(S.world.tracked===id)?null:id; save(); renderTopHud(); renderQuestLog(); }; div.appendChild(b);
    }
    list.appendChild(div);
  });
}

/* ---- world map screen ---- */
function renderWorldMapList(){
  const box=document.getElementById('worldmap-list');
  const visited=new Set(S.world.visitedMaps); const edges={}; const known=new Set(visited);
  MAP_ORDER.forEach(id=>{ WORLD_MAPS[id].portals.forEach(p=>{
    const k=[id,p.targetMap].sort().join('|'); edges[k]=[id,p.targetMap];
    if(visited.has(id)) known.add(p.targetMap);
  }); });
  let svg='<svg viewBox="0 -3 152 109" class="wm-svg">';
  Object.values(edges).forEach(([a,b])=>{
    if(!(visited.has(a)||visited.has(b))) return;
    const A=MAP_NODES[a],B=MAP_NODES[b];
    svg+='<line x1="'+A.x+'" y1="'+A.y+'" x2="'+B.x+'" y2="'+B.y+'" stroke="#5a4f7a" stroke-width="0.8" stroke-dasharray="'+((visited.has(a)&&visited.has(b))?'0':'1.6 1.2')+'"/>';
  });
  MAP_ORDER.forEach(id=>{
    if(!known.has(id)) return;
    const n=MAP_NODES[id], def=WORLD_MAPS[id], vis=visited.has(id), cur=id===world.currentId;
    const pct=vis?exploredPct(id):0;
    const col=!vis?'#2a2638':(pct>=100?'#c9a227':'#4a5a3c');
    svg+='<g class="mnode" data-id="'+id+'" style="cursor:pointer">';
    if(cur) svg+='<circle cx="'+n.x+'" cy="'+n.y+'" r="6.2" fill="none" stroke="#fff" stroke-width="0.7"><animate attributeName="r" values="5.2;7;5.2" dur="1.6s" repeatCount="indefinite"/></circle>';
    svg+='<circle cx="'+n.x+'" cy="'+n.y+'" r="4.4" fill="'+col+'" stroke="'+(mapSel===id?'#fff':'#8a7220')+'" stroke-width="'+(mapSel===id?1.1:0.7)+'"/>';
    svg+='<text x="'+n.x+'" y="'+(n.y+0.9)+'" text-anchor="middle" font-size="2.6" fill="#fff" font-family="Cinzel,serif">'+(vis?(pct+'%'):'?')+'</text>';
    svg+='<text x="'+n.x+'" y="'+(n.y+8.6)+'" text-anchor="middle" font-size="2.1" fill="'+(vis?'#e9e2d6':'#6a6480')+'" font-family="Cinzel,serif">'+(vis?def.name:'???')+'</text>';
    if(vis) svg+='<text x="'+n.x+'" y="'+(n.y+11.2)+'" text-anchor="middle" font-size="1.8" fill="#a89fc0">Lv '+def.levelRange[0]+'-'+def.levelRange[1]+'</text>';
    svg+='</g>';
  });
  svg+='</svg><div id="wm-info" class="item-detail"></div>';
  box.innerHTML=svg;
  box.querySelectorAll('.mnode').forEach(g=>g.addEventListener('click',()=>{ mapSel=g.getAttribute('data-id'); renderWorldMapList(); }));
  const info=document.getElementById('wm-info');
  const id=mapSel||world.currentId; const def=WORLD_MAPS[id];
  if(!visited.has(id)){ info.innerHTML='<span class="small">Nieodkryta lokacja. Znajdź do niej drogę.</span>'; return; }
  const opened=def.chests.filter(c=>S.world.openedChests[c.id]).length;
  const mons=[...new Set(def.monsterSpawns.map(m=>MONSTER_DEFS[m.tpl].name))];
  const sealed=def.portals.filter(p=>p.requiresFlag&&!S.world.flags[p.requiresFlag]).length;
  info.innerHTML='<div class="nm" style="color:var(--gold)">'+def.name+(id===world.currentId?' <span class="small">• tu jesteś</span>':'')+'</div>'+
    '<div class="small">Poziomy '+def.levelRange[0]+'–'+def.levelRange[1]+' • eksploracja '+exploredPct(id)+'% • skrzynie '+opened+'/'+def.chests.length+(def.npcs.length?' • NPC: '+def.npcs.map(n=>n.name).join(', '):'')+'</div>'+
    '<div style="margin-top:4px;">'+(mons.length?'Przeciwnicy: '+mons.join(', '):'Strefa bezpieczna.')+'</div>'+
    (sealed?'<div class="small" style="color:var(--blood-bright)">Zapieczętowane przejście — pokonaj bossa.</div>':'');
}

/* ---- bestiary ---- */
function renderBestiary(){
  const grid=document.getElementById('bestiary-grid'); grid.innerHTML='';
  const keys=Object.keys(MONSTER_DEFS).sort((a,b)=>MONSTER_DEFS[a].lvl-MONSTER_DEFS[b].lvl);
  let known=0;
  keys.forEach(k=>{
    const d=MONSTER_DEFS[k]; const kills=(S.world.kills||{})[k]||0; if(kills) known++;
    const card=document.createElement('div'); card.className='bcard'+(kills?'':' locked')+(d.boss?' boss':(d.elite?' elite':''));
    const cv=document.createElement('canvas'); cv.width=72; cv.height=72; drawMonsterPortrait(cv,d); card.appendChild(cv);
    const where=[...new Set(MAP_ORDER.filter(id=>WORLD_MAPS[id].monsterSpawns.some(m=>m.tpl===k)).map(id=>WORLD_MAPS[id].name))];
    const info=document.createElement('div');
    info.innerHTML=kills?('<div class="nm">'+(d.boss?'★ ':(d.elite?'☆ ':''))+d.name+'</div><div class="small">Lv '+d.lvl+' • HP '+d.hp+' • Atak '+d.atk+'</div><div class="small">Pokonano: '+kills+'</div><div class="small">'+where.join(', ')+'</div>'):'<div class="nm">???</div><div class="small">Pokonaj, aby poznać.</div>';
    const ms=bestiaryMilestone(k,kills); if(kills&&ms){ const b=document.createElement('button'); b.style.cssText='padding:4px 8px;font-size:.72em;margin-top:4px;'; b.textContent='Nagroda ('+ms.n+' zab.) — '+ms.gold+' zł'; b.disabled=netSrv(); b.onclick=()=>claimBestiary(k,ms); info.appendChild(b); }
    card.appendChild(info); grid.appendChild(card);
  });
  document.getElementById('bestiary-sum').textContent='Poznane stworzenia: '+known+' / '+keys.length;
}

/* ---- settings ---- */
function renderSettings(){
  ensureSettings();
  const list=document.getElementById('settings-list'); list.innerHTML='';
  [['minimap','Minimapa'],['names','Nazwy NPC nad postaciami'],['hints','Podpowiedź sterowania'],['touch','Sterowanie dotykowe (joystick)']].forEach(([k,l])=>{
    const row=document.createElement('div'); row.className='itemrow';
    row.innerHTML='<span>'+l+'</span>';
    const b=document.createElement('button'); b.style.cssText='padding:6px 12px;font-size:.78em;'; b.textContent=S.settings[k]?'Włączone':'Wyłączone';
    b.onclick=()=>{ S.settings[k]=!S.settings[k]; applySettings(); save(); renderSettings(); };
    row.appendChild(b); list.appendChild(row);
  });
  const cr=document.createElement('div'); cr.className='itemrow'; cr.innerHTML='<span>Tryb walki</span>';
  const cb=document.createElement('button'); cb.style.cssText='padding:6px 12px;font-size:.78em;'; cb.textContent=S.settings.combatMode==='turn'?'Turowy (okno walki)':'Akcji (czas rzeczywisty)';
  cb.onclick=()=>{ S.settings.combatMode=S.settings.combatMode==='turn'?'action':'turn'; toast(S.settings.combatMode==='turn'?'Walka turowa: kontakt z potworem otwiera okno walki.':'Walka akcji: Spacja = atak, 1-3 umiejętności, Shift = unik.'); applySettings(); save(); renderSettings(); };
  cr.appendChild(cb); list.appendChild(cr);
  [['sfx','Głośność efektów',.6],['music','Głośność muzyki',.35]].forEach(([k,l,df])=>{ const r=document.createElement('div'); r.className='itemrow'; r.innerHTML='<span>'+l+'</span>'; const inp=document.createElement('input'); inp.type='range'; inp.min=0; inp.max=100; inp.value=Math.round((S.settings[k]===undefined?df:S.settings[k])*100); inp.style.width='140px';
    inp.oninput=()=>{ S.settings[k]=inp.value/100; sndInit(); sndVol(); }; inp.onchange=()=>{ save(); sfx('click'); }; r.appendChild(inp); list.appendChild(r); });
  const zr=document.createElement('div'); zr.className='itemrow'; zr.innerHTML='<span>Zoom kamery</span>';
  const zb=document.createElement('button'); zb.style.cssText='padding:6px 12px;font-size:.78em;'; zb.textContent='Resetuj zoom'; zb.onclick=()=>{ camera.zoom=1; toast('Zoom zresetowany.'); };
  zr.appendChild(zb); list.appendChild(zr);
}

/* ---- wiring ---- */
function safeOpen(id){ if(combat||inst){ toast('Nie możesz tego zrobić podczas walki.'); return; } openModal(id); }
document.getElementById('btn-quick-potion').onclick=()=>quickPotion();
document.getElementById('btn-menu-bestiary').onclick=()=>safeOpen('modal-bestiary');
document.getElementById('btn-menu-ach').onclick=()=>safeOpen('modal-ach');
document.getElementById('btn-menu-settings').onclick=()=>safeOpen('modal-settings');
document.getElementById('btn-menu-help').onclick=()=>safeOpen('modal-help');
window.addEventListener('keydown',e=>{
  if(!gameRunning||!S||!S.hero) return;
  if(e.target&&(e.target.tagName==='INPUT')) return;
  const k=e.key.toLowerCase();
  if(k==='h') quickPotion();
  if(k==='c') toggleModal('modal-char');
  if(k==='k') toggleModal('modal-skills');
  if(k==='m') toggleMount();
  if(k==='j') { if(!document.getElementById('modal-ach').classList.contains('hidden')) closeModal('modal-ach'); else safeOpen('modal-ach'); }
  if(k==='b') { if(!document.getElementById('modal-bestiary').classList.contains('hidden')) closeModal('modal-bestiary'); else safeOpen('modal-bestiary'); }
});

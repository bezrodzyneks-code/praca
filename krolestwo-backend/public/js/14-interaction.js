/* ============================================================
   INTERACTION DETECTION + PROMPT
   ============================================================ */
function detectInteractable(){
  const px=Math.round(player.x), py=Math.round(player.y);
  let found=null;
  const neigh=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
  for(const [dx,dy] of neigh){
    const x=px+dx,y=py+dy;
    const chest=chestAt(world.def,x,y);
    if(chest && !found){ found={type:'chest', obj:chest, label:'[E] Otwórz skrzynię'}; }
    const npc=npcAt(world.def,x,y);
    if(npc && !found){ found={type:'npc', obj:npc, label:'[E] Rozmawiaj z: '+npc.name}; }
    const gi=world.groundItems.find(g=>g.x===x&&g.y===y);
    if(gi && !found){ found={type:'item', obj:gi, label:'[E] Podnieś: '+gi.item.name}; }
  }
  const m=isAction()?null:world.monsters.find(m=>!m.dead && Math.hypot(m.x-player.x,m.y-player.y)<1.15 && !(m.nightOnly&&!isNight()));
  if(m && !found){ found={type:'monster', obj:m, label:'[E] Zaatakuj: '+m.def.name}; }
  (world.def.instances||[]).forEach(ins=>{
    if(!found && Math.hypot(ins.x-player.x,ins.y-player.y)<1.15){ found={type:'instance', obj:ins, label:'[E] '+ins.label}; }
  });
  currentInteractable=found;
  const prompt=document.getElementById('interact-prompt');
  if(found){ prompt.textContent=found.label; prompt.classList.add('show'); }
  else prompt.classList.remove('show');
}
function tryInteract(){
  if(anyModalOpen()) return;
  if(!currentInteractable) return;
  const it=currentInteractable;
  if(it.type==='chest') openChest(it.obj);
  else if(it.type==='npc') openNpcDialog(it.obj);
  else if(it.type==='item') pickupGroundItem(it.obj);
  else if(it.type==='monster') startWorldCombat(it.obj);
  else if(it.type==='instance') openModal('modal-instance');
}

/* ============================================================
   CHESTS
   ============================================================ */
function openChest(chest){
  const opened=!!S.world.openedChests[chest.id];
  const box=document.getElementById('chest-loot');
  if(opened){ box.innerHTML='<p class="small">Ta skrzynia jest już pusta.</p>'; openModal('modal-chest'); return; }
  S.world.openedChests[chest.id]=true; fxLoot(chest.x*TILE+16,chest.y*TILE+8,chest.epic?'epic':'rare');
  let html='<p>Otwierasz skrzynię i znajdujesz:</p>';
  (chest.loot||[]).forEach(id=>{
    const it0=itemById(id); if(!it0) return; const it=myGear(it0);
    const cp=rollAffixes({...it},S.hero.lvl); giveItem(cp);
    html+='<div class="itemrow"><span class="itemname '+it.rarity+'">'+itemName(cp)+(cp.affixes&&cp.affixes.length?'<br><span class="small">'+cp.affixes.map(affixText).join(', ')+'</span>':'')+'</span></div>';
  });
  if(chest.loot && chest.loot.length===0){
    const g=8+Math.floor(Math.random()*20); S.hero.gold+=g; html+='<div class="itemrow"><span>Złoto</span><b>+'+g+'</b></div>';
  }
  box.innerHTML=html;
  if(chest.quest) progressQuest(chest.quest,'collect_chest',chest.id);
  addHistory('Otwarto skrzynię w: '+world.def.name);
  save(); openModal('modal-chest');
}

function pickupGroundItem(gi){
  if(!tryGive({...gi.item})){ toast('Torby są pełne!'); return; }
  sfx('loot');
  toast('Podniesiono: '+gi.item.name);
  world.groundItems=world.groundItems.filter(g=>g!==gi);
  save();
}

/* ============================================================
   NPC DIALOG / SHOP / QUESTS
   ============================================================ */
let shopCtx=null;
function openNpcDialog(npc){
  document.getElementById('dlg-name').textContent=npc.name; drawNpcPortrait(document.getElementById('dlg-pic'),npc);
  document.getElementById('dlg-lines').innerHTML='<p>'+(npc.lines&&npc.lines[0]||'...')+'</p>';
  document.getElementById('dlg-shop').classList.add('hidden');
  const opts=document.getElementById('dlg-opts'); opts.innerHTML='';
  if(npc.shop){
    const b=document.createElement('button'); b.textContent='Otwórz sklep'; b.onclick=()=>openShop(npc); opts.appendChild(b);
  }
  if(npc.guild){
    const b=document.createElement('button'); b.textContent='Gildia i klan'; b.onclick=()=>openGuildDialog(npc); opts.appendChild(b);
  }
  if(npc.stable){
    const b=document.createElement('button'); b.textContent='Wierzchowce i towarzysze'; b.onclick=()=>openStableDialog(npc); opts.appendChild(b);
  }
  if(npc.teleport){
    const b=document.createElement('button'); b.textContent='Teleportacja do innego miasta'; b.onclick=()=>openTeleportList(npc); opts.appendChild(b);
  }
  if(npc.role==='blacksmith'){
    const b=document.createElement('button'); b.textContent='Ulepsz ekwipunek'; b.onclick=()=>openForge(npc); opts.appendChild(b);
    const b2=document.createElement('button'); b2.textContent='Rzemiosło: rozbijanie i wytwarzanie'; b2.onclick=()=>openCraftDialog(npc,null); opts.appendChild(b2);
  }
  if(npc.heal){
    const b=document.createElement('button'); b.textContent='Odpocznij (10 zł) — pełne HP/MP'; b.onclick=()=>{
      if(S.hero.gold>=10){ S.hero.gold-=10; S.hero.hp=S.hero.maxHp; S.hero.mp=S.hero.maxMp; toast('Odpoczęto. HP/MP odnowione.'); save(); }
      else toast('Za mało złota.');
    }; opts.appendChild(b);
  }
  if(npc.quest){
    const q=QUESTS[npc.quest]; const state=S.world.quests[q.id];
    if(!state || state.status==='available'){
      const b=document.createElement('button'); b.textContent='Quest: '+q.name; b.onclick=()=>{
        S.world.quests[q.id]={status:'active',progress:0}; toast('Nowy quest: '+q.name); save(); closeModal('modal-dialog');
      }; opts.appendChild(b);
    } else if(state.status==='active' && state.progress>=q.count){
      const b=document.createElement('button'); b.textContent='Odbierz nagrodę: '+q.name; b.onclick=()=>completeQuest(q.id); opts.appendChild(b);
    } else if(state.status==='active'){
      opts.innerHTML+='<p class="small">Quest w toku: '+state.progress+' / '+q.count+'</p>';
    } else if(state.status==='done'){
      opts.innerHTML+='<p class="small">Dziękuję jeszcze raz za pomoc.</p>';
    }
  }
  openModal('modal-dialog');
}
/* ---- teleportacja między miastami (Mistrz Portali): tylko do miast, które już odwiedzono ---- */
function tpMid(id){ const r=WORLD_MAPS[id].levelRange; return (r[0]+r[1])/2; }
function tpPrice(from,to){ return Math.max(20,Math.round(15+Math.abs(tpMid(from)-tpMid(to))*4)); }
function openTeleportList(npc){
  const opts=document.getElementById('dlg-opts'); opts.innerHTML='';
  document.getElementById('dlg-lines').innerHTML='<p>Dokąd chcesz się udać? Portal działa tylko do miast, które już odwiedziłeś.</p>';
  const visited=new Set(S.world.visitedMaps); let n=0;
  CITY_IDS.forEach(cid=>{
    if(cid===world.currentId||!visited.has(cid)) return; n++;
    const price=tpPrice(world.currentId,cid), b=document.createElement('button');
    b.textContent=WORLD_MAPS[cid].name+' — '+price+' zł'; b.disabled=S.hero.gold<price;
    b.onclick=()=>{
      if(S.hero.gold<price){ toast('Za mało złota.'); return; }
      S.hero.gold-=price; closeModal('modal-dialog'); const sp=WORLD_MAPS[cid].spawn;
      enterMap(cid,sp.x,sp.y); toast('Teleportacja: '+WORLD_MAPS[cid].name+' (−'+price+' zł)'); addHistory('Teleportacja do: '+WORLD_MAPS[cid].name); save(); renderTopHud();
    };
    opts.appendChild(b);
  });
  if(!n) opts.innerHTML='<p class="small">Nie odwiedziłeś jeszcze żadnego innego miasta. Odkryj je pieszo, a portal będzie do nich prowadził.</p>';
  const back=document.createElement('button'); back.textContent='Wróć'; back.onclick=()=>openNpcDialog(npc); opts.appendChild(back);
}
function openShop(npc){
  shopCtx={npc,mode:'buy'}; document.querySelector('#dlg-shop .shop-tabs').style.display='';
  document.getElementById('dlg-shop').classList.remove('hidden');
  renderShop();
}
document.getElementById('shop-tab-buy').onclick=()=>{ shopCtx.mode='buy'; document.getElementById('shop-tab-buy').classList.add('active'); document.getElementById('shop-tab-sell').classList.remove('active'); renderShop(); };
document.getElementById('shop-tab-sell').onclick=()=>{ shopCtx.mode='sell'; document.getElementById('shop-tab-sell').classList.add('active'); document.getElementById('shop-tab-buy').classList.remove('active'); renderShop(); };
/* zakup/sprzedaż/wyrzucenie: online (serwer rozlicza walkę) przez API serwera, offline lokalnie */
function bagsFull(){ return !S.hero.bags.some(bg=>bg.items.some(x=>!x)); }
async function buyItem(it,btn){
  if(S.hero.gold<shopPrice(it)) return;
  if(it.bag){ if(S.hero.bags.length>=MAX_BAGS){ toast('Masz już maksymalną liczbę toreb.'); return; } }
  else if(bagsFull()){ toast('Torby są pełne!'); return; }
  let price=shopPrice(it);
  if(netSrv()){
    if(btn) btn.disabled=true;
    try{ const r=await api('/api/shop/buy','POST',{charId:NET.charId,npc:shopCtx.npc.id,item:it.id}); price=r.price; }
    catch(e){ toast(e.message||'Zakup nieudany.'); renderShop(); return; }
  }
  if(it.bag) addBag('Torba Podróżna',it.bag); else tryGive({...it});
  S.hero.gold-=price; toast('Kupiono: '+it.name); save(); renderShop();
}
async function sellItem(bag,idx,it,price){
  if(netSrv()){
    try{
      await netSaveNow(); // serwer wskazuje przedmiot po miejscu w zapisie
      const r=await api('/api/shop/sell','POST',{charId:NET.charId,bag:S.hero.bags.indexOf(bag),slot:idx}); price=r.price;
    }catch(e){ toast(e.message||'Sprzedaż nieudana.'); return; }
  }
  S.hero.gold+=price; bag.items[idx]=null; toast('Sprzedano: '+it.name); save(); renderShop();
}
function renderShop(){
  const list=document.getElementById('shop-list'); list.innerHTML='';
  if(shopCtx.mode==='buy'){
    shopIds(shopCtx.npc.shop).forEach(id=>{
      const it=itemById(id); if(!it) return;
      const row=document.createElement('div'); row.className='itemrow';
      row.innerHTML='<span class="itemname '+it.rarity+'"><img class="ico" src="'+itemIcon(it)+'"> '+it.name+(itemCls(it)?' <span class="small" style="opacity:.7">['+itemCls(it)+']</span>':'')+(reqLvl(it)?' <span class="small" style="opacity:.7;color:'+(lvlOk(it)?'#9fd09a':'#e08a8a')+'">poz. '+reqLvl(it)+'</span>':'')+'</span><span class="small">'+shopPrice(it)+' zł'+(shopPrice(it)<it.price?' <s>'+it.price+'</s>':'')+'</span>';
      const b=document.createElement('button'); b.textContent='Kup'; b.style.padding='6px 10px'; b.style.fontSize='.78em';
      b.disabled=S.hero.gold<shopPrice(it)||!canUse(it)||!lvlOk(it);
      b.onclick=()=>buyItem(it,b);
      row.appendChild(b); list.appendChild(row);
    });
  } else {
    S.hero.bags.forEach(bag=>bag.items.forEach((it,idx)=>{
      if(!it) return;
      const row=document.createElement('div'); row.className='itemrow';
      const price=sellPrice(it);
      row.innerHTML='<span class="itemname '+it.rarity+'"><img class="ico" src="'+itemIcon(it)+'"> '+it.name+'</span><span class="small">'+price+' zł</span>';
      const b=document.createElement('button'); b.textContent='Sprzedaj'; b.style.padding='6px 10px'; b.style.fontSize='.78em';
      b.onclick=()=>sellItem(bag,idx,it,price);
      row.appendChild(b); list.appendChild(row);
    }));
  }
}

/* ---- Quest progress helpers ---- */
function progressQuest(questId,kind,payload){
  const state=S.world.quests[questId]; if(!state || state.status!=='active') return;
  const q=QUESTS[questId];
  if(q.type==='kill' && kind==='kill' && q.targetKinds.includes(payload)){ state.progress=Math.min(q.count,state.progress+1); toast('Quest: '+q.name+' ('+state.progress+'/'+q.count+')'); }
  if(q.type==='collect' && kind==='collect_chest' && q.chestId===payload){ state.progress=q.count; toast('Quest: znaleziono zaginiony towar!'); }
  if(q.type==='boss' && kind==='boss' && q.monsterId===payload){ state.progress=q.count; toast('Quest: pokonano bossa!'); }
  save();
}
function completeQuest(questId){
  const q=QUESTS[questId]; const state=S.world.quests[questId];
  state.status='done';
  if(q.reward.gold) S.hero.gold+=q.reward.gold;
  if(q.reward.exp) gainExp(q.reward.exp);
  if(q.reward.item){ const it=myGear(itemById(q.reward.item)); if(it) giveItem({...it}); }
  toast('Quest ukończony: '+q.name); setTimeout(()=>{ try{ checkAch(); }catch(x){} },0);
  addHistory('Ukończono quest: '+q.name);
  save(); closeModal('modal-dialog'); renderTopHud();
}
function checkAllKillQuestsOnMonsterDeath(kind){
  Object.keys(S.world.quests).forEach(id=>{ progressQuest(id,'kill',kind); });
}

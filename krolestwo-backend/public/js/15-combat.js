/* ============================================================
   COMBAT (bridges into world: monster fought is a live map entity)
   ============================================================ */
let combat=null; // {monster: runtime map monster, log}
function startWorldCombat(monsterRuntime){
  if(combat) return;
  fightLock=false;
  combat={monster:monsterRuntime, curHp:monsterRuntime.curHp};
  document.getElementById('f-name').textContent=monsterRuntime.def.name+(monsterRuntime.boss?' — BOSS':(monsterRuntime.elite?' — ELITA':''));
  document.getElementById('f-log').innerHTML='';
  drawHeroPortrait(document.getElementById('f-pic-hero'),2.0); drawMonsterPortrait(document.getElementById('f-pic-mon'),monsterRuntime.def);
  logFight('Rozpoczyna się starcie z: '+monsterRuntime.def.name+'!');
  renderFightBars(); renderFightActions();
  openModal('modal-combat');
}
function logFight(text,cls){ const el=document.getElementById('f-log'); const p=document.createElement('p'); if(cls) p.className=cls; p.textContent=text; el.appendChild(p); el.scrollTop=el.scrollHeight; }
function renderFightBars(){
  const m=combat.monster;
  document.getElementById('f-hp-txt').textContent=Math.max(0,m.curHp)+' / '+m.def.hp;
  document.getElementById('f-hp').style.width=(100*Math.max(0,m.curHp)/m.def.hp)+'%';
  renderTopHud();
}
function renderFightActions(){
  const wrap=document.getElementById('f-actions'); wrap.innerHTML='';
  const cb=CLASS_BASE[S.hero.cls];
  const acts=[
    {label:'Atak',fn:()=>fightAction('atk')},
    {label:'Umiejętność ('+cb.skill+')',fn:()=>fightAction('skill'), disabled:S.hero.mp<cb.skillCost},
    {label:'Mikstura',fn:()=>fightAction('potion'), disabled:!hasPotion()},
    {label:'Ucieczka',fn:()=>fightAction('flee')},
  ];
  acts.forEach(a=>{ const b=document.createElement('button'); b.textContent=a.label; if(a.disabled) b.disabled=true; b.onclick=a.fn; wrap.appendChild(b); });
}
let fightLock=false;
function lockFightButtons(){ document.querySelectorAll('#f-actions button').forEach(b=>b.disabled=true); }
function fightAction(action){
  if(!combat || combat.monster.curHp<=0 || fightLock) return;
  const hero=S.hero, m=combat.monster;
  if(action==='flee'){ logFight('Uciekasz z walki.'); endWorldCombat(false,true); return; }
  fightLock=true; lockFightButtons();
  player.dir=facingTo(player.x,player.y,m.x,m.y);
  const monsterTurn=()=>{
    if(!combat) { fightLock=false; return; }
    m.attackT=0.24;
    setTimeout(()=>{
      if(!combat){ fightLock=false; return; }
      const dmgIn=Math.max(1, m.def.atk-Math.floor(hero.def*0.5)+Math.floor(Math.random()*3));
      hero.hp=Math.max(0,hero.hp-dmgIn);
      player.hitFlashT=0.3; addFloater(player.x,player.y-0.6,'-'+dmgIn,'#ff5a5a',false);
      fxHit(player.x*TILE+16,player.y*TILE+10,'#ff5a5a',8,'human');
      pulseModal('modal-combat','hit-shake');
      logFight(m.def.name+' atakuje, zadaje Ci '+dmgIn+' obrażeń.','dmg');
      renderTopHud();
      if(hero.hp<=0){ fightLock=false; loseWorldCombat(); return; }
      fightLock=false; renderFightActions();
    },130);
  };
  if(action==='potion'){
    const ref=findPotion();
    if(ref){
      const it=ref.item; hero.hp=Math.min(hero.maxHp,hero.hp+it.heal); consumePotion(ref);
      addFloater(player.x,player.y-0.6,'+'+it.heal,'#7fe08a',false);
      logFight('Wypijasz '+it.name+', odzyskujesz '+it.heal+' HP.','heal'); renderTopHud();
    }
    setTimeout(monsterTurn,450);
    return;
  }
  // attack / skill: swing now, damage lands at the impact frame
  const isSkill=(action==='skill');
  let dmg=hero.atk+Math.floor(Math.random()*4);
  if(isSkill){ const cb=CLASS_BASE[hero.cls]; hero.mp-=cb.skillCost; dmg=Math.round(hero.atk*cb.skillMult); }
  player.attackT=0.24;
  setTimeout(()=>{
    if(!combat){ fightLock=false; return; }
    m.curHp=Math.max(0,m.curHp-dmg); if(typeof netMonsterDamage==='function') netMonsterDamage(m,dmg);
    m.hitFlashT=0.3;
    addFloater(m.x,m.y-0.8,'-'+dmg,isSkill?'#ffcf4a':'#ffffff',isSkill);
    fxHit(m.x*TILE+16,m.y*TILE+10,isSkill?'#ffcf4a':'#ffffff',isSkill?18:10,m.def.kind);
    pulseModal('modal-combat','strike');
    logFight(isSkill?('Używasz: '+CLASS_BASE[hero.cls].skill+' — zadajesz '+dmg+' obrażeń!'):('Atakujesz i zadajesz '+dmg+' obrażeń.'),'dmg');
    renderFightBars();
    if(m.curHp<=0){ fightLock=false; setTimeout(winWorldCombat,250); return; }
    setTimeout(monsterTurn,420);
  },120);
}
function winWorldCombat(){
  const mr=combat.monster, tpl=mr.def;
  logFight('Pokonano '+tpl.name+'!','win');
  mr.dead=true; mr.curHp=0; corpses.push({def:tpl,x:mr.x,y:mr.y,dir:mr.dir,t:0,life:.9,boss:mr.boss});
  if(typeof netMonsterKill==='function') netMonsterKill(mr);
  const r=resolveKill(mr);
  logFight('Zdobyto '+r.exp+' EXP oraz '+r.gold+' złota.','win');
  if(r.drop) logFight('Przedmiot upadł na ziemię: '+r.drop.name+'. Podejdź i naciśnij [E].','win');
  endWorldCombat(true,false);
}
function loseWorldCombat(){
  logFight('Zostajesz pokonany... cofasz się w bezpieczne miejsce.','dmg');
  S.hero.hp=Math.max(1,Math.round(S.hero.maxHp*0.3));
  addHistory('Porażka w walce z: '+combat.monster.def.name);
  endWorldCombat(false,false);
}
function endWorldCombat(won,fled){
  save(); renderTopHud();
  setTimeout(()=>{ closeModal('modal-combat'); combat=null; }, fled?250:1300);
}

/* ============================================================
   INSTANCES (existing modal system, unchanged mechanics — reachable
   from the world via the Twierdza Cieni instance shrine object)
   ============================================================ */
let inst=null;
document.getElementById('rift-btn').addEventListener('click',()=>startInstance(99));
document.querySelectorAll('.diffbtn').forEach(b=>b.addEventListener('click',()=>startInstance(parseInt(b.dataset.d))));
function scaledMonster(base,mult){ return {...base, hp:Math.round(base.hp*mult), atk:Math.round(base.atk*mult), exp:Math.round(base.exp*mult), gold:Math.round(base.gold*mult), curHp:Math.round(base.hp*mult)}; }
/* ---- Wieża Prób liczona na serwerze (tryb online): serwer losuje przeciwników, liczy tury, nagrody i drop ---- */
function srvTower(){ return !!(NET.online&&NET.token&&NET.charId&&S&&S.hero); }
async function startInstanceSrv(diffIdx){
  if(instLock) return; instLock=true;
  try{
    await netSaveNow(); // serwer liczy walkę na ostatnim zapisanym stanie postaci
    const r=await api('/api/tower/start','POST',{charId:NET.charId,diff:diffIdx});
    const d=DIFF[diffIdx];
    inst={srv:true,diff:d,stage:r.stage,mobs:[0,1,2],boss:{},current:r.enemy};
    instLock=false;
    document.getElementById('inst-idle').classList.add('hidden');
    document.getElementById('inst-active').classList.remove('hidden');
    document.getElementById('i-log').innerHTML='';
    logInst('Wchodzisz do instancji na poziomie: '+d.name+'.');
    renderInstStage();
  }catch(e){ instLock=false; toast(e.message||'Nie udało się rozpocząć instancji.'); }
}
async function instActionSrv(action){
  if(!inst||!inst.srv||instLock) return;
  const hero=S.hero;
  if(action==='flee'){ api('/api/tower/'+NET.charId+'/abandon','POST',{}).catch(()=>{}); logInst('Wycofujesz się z instancji.'); finishInstance(false); return; }
  const body={action:action};
  let pot=null;
  if(action==='potion'){ pot=findPotion(); if(!pot||!pot.item.id){ toast('Brak mikstury.'); return; } body.potion=pot.item.id; }
  instLock=true; document.querySelectorAll('#i-actions button').forEach(b=>b.disabled=true);
  let r;
  try{ r=await api('/api/tower/'+NET.charId+'/act','POST',body); }
  catch(e){
    instLock=false;
    if(e.status===429){ setTimeout(renderInstActions,400); return; }
    toast(e.message||'Błąd instancji.'); logInst('Instancja przerwana: '+(e.message||'błąd serwera')+'.','dmg'); finishInstance(false); return;
  }
  if(!inst){ instLock=false; return; }
  if(action==='potion'&&pot){ consumePotion(pot); logInst('Wypijasz '+pot.item.name+', odzyskujesz '+(r.heal||0)+' HP.','heal'); }
  else if(action==='skill') logInst('Używasz: '+CLASS_BASE[hero.cls].skill+' — '+r.dmg+' obrażeń!','dmg');
  else logInst('Atakujesz — '+r.dmg+' obrażeń.','dmg');
  if(action!=='potion') pulseModal('modal-instance','strike');
  inst.current.curHp=r.reward?0:r.enemy.curHp; hero.hp=r.hero.hp; hero.mp=r.hero.mp;
  if(r.reward){
    logInst('Pokonano: '+r.reward.name+'!','win');
    gainExp(r.reward.exp); hero.gold+=Math.round(r.reward.gold*goldMul());
    if(r.drop){ const base=myGear(ITEM_POOL.find(i=>i.id===r.drop)); if(base){ let it={...base}; if(typeof rollAffixes==='function') it=rollAffixes(it,hero.lvl); giveItem(it); logInst('Zdobyto przedmiot: '+it.name,'win'); } }
    if(r.finished==='completed'){ logInst('Instancja ukończona! Otrzymujesz nagrodę główną.','win'); addHistory('Ukończono instancję: '+inst.diff.name); instLock=false; finishInstance(true); return; }
    inst.stage=r.stage; inst.current=r.enemy;
    if(r.stage>=inst.mobs.length) logInst('Pojawia się boss: '+r.enemy.name+'!');
    instLock=false; renderInstStage(); return;
  }
  inst.current=r.enemy;
  if(r.back){ pulseModal('modal-instance','hit-shake'); logInst(r.enemy.name+' atakuje — '+r.back+' obrażeń.','dmg'); }
  renderTopHud(); renderInstStage();
  if(r.finished==='failed'){
    logInst('Zostajesz pokonany! Instancja nieudana.','dmg'); addHistory('Porażka w instancji: '+inst.diff.name);
    hero.hp=Math.max(1,Math.round(hero.maxHp*0.3)); instLock=false; finishInstance(false); return;
  }
  instLock=false; renderInstActions();
}
function startInstance(diffIdx){
  if(diffIdx===99){ RIFT.start(); return; }
  if(srvTower()){ startInstanceSrv(diffIdx); return; }
  const d=DIFF[diffIdx];
  const pool=Object.values(MONSTER_DEFS).filter(m=>!m.boss && Math.abs(m.lvl-S.hero.lvl)<=4);
  const usePool=pool.length?pool:Object.values(MONSTER_DEFS).filter(m=>!m.boss);
  const mobs=[]; for(let i=0;i<3;i++) mobs.push(scaledMonster(usePool[Math.floor(Math.random()*usePool.length)], d.mult));
  const bossBase=usePool[usePool.length-1];
  const boss={...bossBase, name:'Władca Cieni ('+d.name+')', hp:Math.round(bossBase.hp*d.mult*2.1), atk:Math.round(bossBase.atk*d.mult*1.4),
    exp:Math.round(bossBase.exp*d.mult*3*d.rewardMult), gold:Math.round(bossBase.gold*d.mult*3*d.rewardMult)};
  boss.curHp=boss.hp;
  instLock=false;
  inst={diff:d, stage:0, mobs:mobs, boss:boss, current:mobs[0]};
  document.getElementById('inst-idle').classList.add('hidden');
  document.getElementById('inst-active').classList.remove('hidden');
  document.getElementById('i-log').innerHTML='';
  logInst('Wchodzisz do instancji na poziomie: '+d.name+'.');
  renderInstStage();
}
function logInst(text,cls){ const el=document.getElementById('i-log'); const p=document.createElement('p'); if(cls) p.className=cls; p.textContent=text; el.appendChild(p); el.scrollTop=el.scrollHeight; }
function renderInstStage(){
  const c=inst.current;
  document.getElementById('i-name').textContent=c.name;
  document.getElementById('i-hp-txt').textContent=c.curHp+' / '+c.hp;
  document.getElementById('i-hp').style.width=(100*c.curHp/c.hp)+'%';
  document.getElementById('i-progress').textContent = inst.stage<inst.mobs.length ? ('Przeciwnik '+(inst.stage+1)+' z '+inst.mobs.length) : 'Walka z bossem!';
  renderInstActions(); renderTopHud();
}
function renderInstActions(){
  const wrap=document.getElementById('i-actions'); wrap.innerHTML='';
  const cb=CLASS_BASE[S.hero.cls];
  const acts=[
    {label:'Atak',fn:()=>instAction('atk')},
    {label:'Umiejętność ('+cb.skill+')',fn:()=>instAction('skill'), disabled:S.hero.mp<cb.skillCost},
    {label:'Mikstura',fn:()=>instAction('potion'), disabled:!hasPotion()},
    {label:'Wycofaj się',fn:()=>instAction('flee')},
  ];
  acts.forEach(a=>{ const b=document.createElement('button'); b.textContent=a.label; if(a.disabled) b.disabled=true; b.onclick=a.fn; wrap.appendChild(b); });
}
let instLock=false;
function instAction(action){
  if(inst&&inst.srv){ instActionSrv(action); return; }
  if(!inst || inst.current.curHp<=0 || instLock) return;
  const hero=S.hero, c=inst.current;
  if(action==='flee'){ logInst('Wycofujesz się z instancji.'); finishInstance(false); return; }
  instLock=true; document.querySelectorAll('#i-actions button').forEach(b=>b.disabled=true);
  const enemyTurn=()=>{
    if(!inst){ instLock=false; return; }
    const dmgIn=Math.max(1, c.atk-Math.floor(hero.def*0.5)+Math.floor(Math.random()*3));
    hero.hp=Math.max(0,hero.hp-dmgIn);
    pulseModal('modal-instance','hit-shake');
    logInst(c.name+' atakuje — '+dmgIn+' obrażeń.','dmg');
    renderTopHud();
    instLock=false;
    if(hero.hp<=0){ logInst('Zostajesz pokonany! Instancja nieudana.','dmg'); addHistory('Porażka w instancji: '+inst.diff.name); hero.hp=Math.max(1,Math.round(hero.maxHp*0.3)); finishInstance(false); return; }
    renderInstActions();
  };
  if(action==='potion'){
    const ref=findPotion();
    if(ref){ const it=ref.item; hero.hp=Math.min(hero.maxHp,hero.hp+it.heal); consumePotion(ref); logInst('Wypijasz '+it.name+', odzyskujesz '+it.heal+' HP.','heal'); renderTopHud(); }
    setTimeout(enemyTurn,450); return;
  }
  let dmg=hero.atk+Math.floor(Math.random()*4);
  if(action==='skill'){ const cb=CLASS_BASE[hero.cls]; hero.mp-=cb.skillCost; dmg=Math.round(hero.atk*cb.skillMult); }
  setTimeout(()=>{
    if(!inst){ instLock=false; return; }
    c.curHp=Math.max(0,c.curHp-dmg);
    pulseModal('modal-instance','strike');
    logInst(action==='skill'?('Używasz: '+CLASS_BASE[hero.cls].skill+' — '+dmg+' obrażeń!'):('Atakujesz — '+dmg+' obrażeń.'),'dmg');
    renderInstStage(); document.querySelectorAll('#i-actions button').forEach(b=>b.disabled=true);
    if(c.curHp<=0){ instLock=false; setTimeout(advanceInstance,250); return; }
    setTimeout(enemyTurn,420);
  },120);
}
function advanceInstance(){
  const c=inst.current;
  logInst('Pokonano: '+c.name+'!','win');
  gainExp(c.exp); S.hero.gold+=Math.round(c.gold*goldMul());
  const drop=randomDrop(0.3);
  if(drop){ giveItem(drop); logInst('Zdobyto przedmiot: '+drop.name,'win'); }
  inst.stage++;
  if(inst.stage<inst.mobs.length){ inst.current=inst.mobs[inst.stage]; renderInstStage(); }
  else if(inst.stage===inst.mobs.length){ inst.current=inst.boss; logInst('Pojawia się boss: '+inst.boss.name+'!'); renderInstStage(); }
  else if(inst.diff.endless){ RIFT.floorCleared(); }
  else { logInst('Instancja ukończona! Otrzymujesz nagrodę główną.','win'); addHistory('Ukończono instancję: '+inst.diff.name); finishInstance(true); }
}
function finishInstance(cleared){
  save(); renderTopHud();
  setTimeout(()=>{
    document.getElementById('inst-active').classList.add('hidden');
    document.getElementById('inst-idle').classList.remove('hidden');
    inst=null; RIFT.refreshButton(); closeModal('modal-instance');
  }, cleared?1600:900);
}

/* ============================================================
   HUD + WORLD MODALS RENDERING
   ============================================================ */
function renderTopHud(){
  if(!S||!S.hero) return;
  const h=S.hero;
  document.getElementById('hud-heroname').textContent=(S.world&&S.world.clan?'['+S.world.clan.tag+'] ':'')+h.name;
  document.getElementById('hud-lvl').textContent=h.lvl;
  document.getElementById('hud-hp').style.width=(100*h.hp/h.maxHp)+'%';
  document.getElementById('hud-mp').style.width=(100*h.mp/h.maxMp)+'%';
  document.getElementById('hud-xp').style.width=(100*h.exp/xpNeeded(h.lvl))+'%';
  document.getElementById('hud-hp-t').textContent=Math.floor(h.hp)+' / '+h.maxHp;
  document.getElementById('hud-mp-t').textContent=Math.floor(h.mp)+' / '+h.maxMp;
  document.getElementById('hud-xp-t').textContent='EXP '+h.exp+' / '+xpNeeded(h.lvl);
  document.getElementById('hud-gold').textContent='💰 '+h.gold;
  const activeQuests=Object.keys(S.world.quests).filter(id=>S.world.quests[id].status==='active');
  const qEl=document.getElementById('hud-quest');
  document.getElementById('hud-time').textContent=fmtClock()+(world.def?(' • '+world.def.name):'');
  if(h.bags) document.getElementById('qp-count').textContent=potionCount();
  const trackId=(S.world.tracked&&activeQuests.includes(S.world.tracked))?S.world.tracked:activeQuests[0];
  if(activeQuests.length){
    const q=QUESTS[trackId]; const st=S.world.quests[trackId];
    qEl.classList.remove('hidden');
    qEl.textContent='Quest: '+q.name+' ('+st.progress+'/'+q.count+')';
  } else qEl.classList.add('hidden');
}
/* ============================================================
   BOOT / LOGIN FLOW
   ============================================================ */
function showScreen(id){
  ['screen-login','screen-create','screen-realms','screen-chars'].forEach(s=>document.getElementById(s).classList.toggle('hidden', s!==id));
  document.getElementById('wrap-panels').style.display = (id==='screen-world')?'none':'block';
  document.getElementById('screen-world').classList.toggle('active', id==='screen-world');
}
function backToLogin(){
  if(typeof NET!=='undefined'&&NET.online){ netLeaveToRealms(); return; }
  gameRunning=false; S=null; showScreen('screen-login'); document.getElementById('login-name').value='';
}

document.getElementById('btn-login').onclick=()=>{
  const name=document.getElementById('login-name').value.trim();
  if(!name){ toast('Podaj nazwę konta'); return; }
  try{ localStorage.setItem(SAVE_KEY+':last', name); }catch(e){}
  const existing=loadAccount(name);
  if(existing){ S=existing; S.account=name; ensureWorldState(); enterWorld(); }
  else{ S={account:name, hero:null, world:defaultWorldState()}; showScreen('screen-create'); }
};
let chosenClass=null;
document.getElementById('classes').addEventListener('click',e=>{
  const card=e.target.closest('.classcard'); if(!card) return;
  document.querySelectorAll('.classcard').forEach(c=>c.classList.remove('sel'));
  card.classList.add('sel'); chosenClass=card.dataset.c;
});
document.getElementById('btn-create').onclick=()=>{
  const name=document.getElementById('hero-name').value.trim();
  if(!name){ toast('Nadaj imię bohaterowi'); return; }
  if(!chosenClass){ toast('Wybierz klasę postaci'); return; }
  if(NET.creating){ onlineCreate(name,chosenClass); return; }
  S.hero=newHero(name,chosenClass);
  save(); enterWorld();
};
try{
  const last=localStorage.getItem(SAVE_KEY+':last');
  if(last){ document.getElementById('login-name').value=last; }
}catch(e){}

function enterWorld(){
  ensureInventory();
  showScreen('screen-world');
  resizeCanvas();
  initPlayer();
  isMobile = isMobile || window.innerWidth<820;
  applySettings();
  enterMap(S.world.map, S.world.x, S.world.y);
  player.x=S.world.x; player.y=S.world.y;
  ensureSkills(); setupSkillbar();
  if(skillPointsAvail()>0&&sumRanks()===0) setTimeout(()=>toast('Masz punkt umiejętności! Naciśnij K i wybierz pierwszą umiejętność.'),2200);
  renderTopHud();
  if(!gameRunning){ gameRunning=true; lastFrameTime=performance.now(); requestAnimationFrame(gameLoop); }
}

/* ============================================================
   MAIN LOOP
   ============================================================ */
function gameLoop(ts){
  if(!gameRunning) return;
  const dt=Math.min(0.1,(ts-lastFrameTime)/1000); lastFrameTime=ts;
  tickFX(dt);
  tickCombatFX(dt);
  netTick(dt);
  updateWorld(dt);
  renderWorld();
  renderMinimap();
  renderTopHud();
  updateCombatHud();
  requestAnimationFrame(gameLoop);
}

/* periodic autosave */
setInterval(()=>{ if(S && S.hero && world.currentId) save(); }, 15000);
// zapis także przy zamknięciu/ukryciu karty (offline; online robi to 20-online.js)
window.addEventListener('pagehide',()=>{ if(S && S.hero && world.currentId && !(typeof NET!=='undefined'&&NET.online)) save(); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden && S && S.hero && world.currentId && !(typeof NET!=='undefined'&&NET.online)) save(); });

/* ============================================================
   INIT
   ============================================================ */
buildTileTextures();
buildObjectTextures();
resizeCanvas();

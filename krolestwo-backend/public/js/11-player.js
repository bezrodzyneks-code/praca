/* ============================================================
   PLAYER
   ============================================================ */
function initPlayer(){
  player={
    x:S.world.x, y:S.world.y, px:S.world.x, py:S.world.y,
    dir:S.world.dir||'down', moving:false, frame:0, animT:0,
    speed:3.2, // tiles per second
  };
  initCombatState();
}
function playerPalette(){ return buildPlayerLook(); }

/* ============================================================
   INPUT
   ============================================================ */
window.addEventListener('keydown',e=>{
  if(e.target&&e.target.tagName==='INPUT') return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()]=true;
  if(e.key==='e'||e.key==='E') tryInteract();
  if(e.key==='i'||e.key==='I') toggleModal('modal-inv');
  if(e.key==='q'||e.key==='Q') toggleModal('modal-quests');
  if(e.key==='m'||e.key==='M') toggleModal('modal-worldmap');
  if(e.key==='Escape') closeAllModals();
  if(e.key==='+'||e.key==='=') zoomBy(0.15);
  if(e.key==='-'||e.key==='_') zoomBy(-0.15);
});
window.addEventListener('keyup',e=>{ if(e.target&&e.target.tagName==='INPUT') return; keys[e.key.toLowerCase()]=false; });
canvas.addEventListener('wheel',e=>{ e.preventDefault(); zoomBy(e.deltaY<0?0.1:-0.1); },{passive:false});
function zoomBy(d){ camera.zoom=Math.min(2.4,Math.max(0.6,camera.zoom+d)); }

// touch pinch zoom
let pinchDist=null;
canvas.addEventListener('touchmove',e=>{
  if(e.touches.length===2){
    const dx=e.touches[0].clientX-e.touches[1].clientX, dy=e.touches[0].clientY-e.touches[1].clientY;
    const d=Math.hypot(dx,dy);
    if(pinchDist!=null) zoomBy((d-pinchDist)*0.003);
    pinchDist=d;
  }
},{passive:true});
canvas.addEventListener('touchend',e=>{ if(e.touches.length<2) pinchDist=null; },{passive:true});

// virtual joystick
(function(){
  const zone=document.getElementById('joystick-zone'), stick=document.getElementById('joystick-stick');
  let activeId=null, base={x:0,y:0};
  function start(e){
    const t=e.changedTouches?e.changedTouches[0]:e;
    activeId=e.changedTouches?t.identifier:'mouse';
    const r=zone.getBoundingClientRect(); base={x:r.left+r.width/2,y:r.top+r.height/2};
    touchMove.active=true;
    move(t);
  }
  function move(t){
    if(!touchMove.active) return;
    let dx=t.clientX-base.x, dy=t.clientY-base.y;
    const max=50; const d=Math.hypot(dx,dy);
    if(d>max){ dx=dx/d*max; dy=dy/d*max; }
    stick.style.left=(39+dx)+'px'; stick.style.top=(39+dy)+'px';
    touchMove.x=dx/max; touchMove.y=dy/max;
  }
  function end(){ touchMove.active=false; touchMove.x=0; touchMove.y=0; stick.style.left='39px'; stick.style.top='39px'; activeId=null; }
  zone.addEventListener('touchstart',e=>{ e.preventDefault(); start(e); },{passive:false});
  zone.addEventListener('touchmove',e=>{ e.preventDefault();
    const t=[...e.changedTouches].find(t=>t.identifier===activeId); if(t) move(t);
  },{passive:false});
  zone.addEventListener('touchend',e=>{ e.preventDefault(); end(); },{passive:false});
  zone.addEventListener('touchcancel',end);
})();
document.getElementById('btn-touch-interact').addEventListener('click',()=>tryInteract());
document.getElementById('btn-touch-attack').addEventListener('click',()=>{ if(currentInteractable && currentInteractable.type==='monster') tryInteract(); });

/* ============================================================
   MODALS
   ============================================================ */
function toggleModal(id){
  if((combat||inst) && id!=='modal-menu'){ toast('Nie możesz tego zrobić podczas walki.'); return; }
  const el=document.getElementById(id);
  if(el.classList.contains('hidden')) openModal(id); else closeModal(id);
}
function openModal(id){
  closeAllModals();
  document.getElementById(id).classList.remove('hidden');
  if(id==='modal-inv') renderWorldInventory();
  if(id==='modal-char') renderWorldChar();
  if(id==='modal-quests') renderQuestLog();
  if(id==='modal-worldmap') renderWorldMapList();
  if(id==='modal-bestiary') renderBestiary();
  if(id==='modal-ach') renderAch();
  if(id==='modal-skills') renderSkills();
  if(id==='modal-who'){ renderWho(); netSend({t:'who'}); }
  if(id==='modal-settings') renderSettings();
}
function closeModal(id){ document.getElementById(id).classList.add('hidden'); }
function closeAllModals(){
  ['modal-inv','modal-char','modal-quests','modal-worldmap','modal-menu','modal-dialog','modal-chest','modal-bestiary','modal-ach','modal-settings','modal-help','modal-skills','modal-who'].forEach(closeModal);
}
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal(b.dataset.close)));
document.getElementById('btn-open-inv').onclick=()=>toggleModal('modal-inv');
document.getElementById('btn-open-quests').onclick=()=>toggleModal('modal-quests');
document.getElementById('btn-open-char').onclick=()=>toggleModal('modal-char');
document.getElementById('btn-open-skills').onclick=()=>toggleModal('modal-skills');
document.getElementById('btn-sk-reset').onclick=()=>resetSkills();
document.getElementById('btn-open-worldmap').onclick=()=>toggleModal('modal-worldmap');
document.getElementById('btn-open-menu').onclick=()=>toggleModal('modal-menu');
document.getElementById('btn-menu-save').onclick=()=>{ save(); toast('Gra zapisana.'); };
document.getElementById('btn-menu-logout').onclick=()=>{ save(); backToLogin(); };

function anyModalOpen(){
  return ['modal-inv','modal-char','modal-quests','modal-worldmap','modal-menu','modal-dialog','modal-chest','modal-combat','modal-instance','modal-bestiary','modal-ach','modal-settings','modal-help','modal-skills','modal-who']
    .some(id=>!document.getElementById(id).classList.contains('hidden'));
}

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
  if(id==='modal-instance'&&typeof RIFT!=='undefined') RIFT.refreshButton();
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

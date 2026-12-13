/* ============================================================
   WEJŚCIE (klasa Input): klawiatura, mysz, dotyk (joystick, przyciski, pinch), skróty menu.
   Listenery rejestruje INPUT.install() na końcu ładowania skryptów, w tej samej kolejności co dawniej (świat, walka, skróty).
   Klawisze: WASD/strzałki ruch, E interakcja, I/Q/M/C/K/B/O okna, V wierzchowiec, H mikstura, Spacja/J atak, Shift unik, 1-6 umiejętności.
   ============================================================ */
class Input {
  zoomBy(d){ camera.zoom=Math.min(2.4,Math.max(0.6,camera.zoom+d)); }
  // ruch, interakcja, okna, zoom, dotyk (joystick, pinch)
  installWorld(){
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
  }
  // walka: umiejętności, unik, atak, mysz i przyciski dotykowe
  installCombat(){
    window.addEventListener('keydown',e=>{
      if(!gameRunning||!S||!S.hero||!isAction()||e.repeat) return;
      if(e.target&&e.target.tagName==='INPUT') return;
      const k=e.key.toLowerCase();
      if(k>='1'&&k<='6') useSkill(parseInt(k)-1);
      else if(k==='shift') playerDodge();
      else if(k===' '||k==='j') playerAttack();
    });
    canvas.addEventListener('mousedown',e=>{
      if(e.button!==0||!gameRunning||!S||!S.hero||!isAction()||!canAct()) return;
      const r=canvas.getBoundingClientRect(), cw=r.width, ch=r.height;
      const wx=camera.x+(e.clientX-r.left-cw/2)/camera.zoom, wy=camera.y+(e.clientY-r.top-ch/2)/camera.zoom;
      playerAttack(Math.atan2(wy/TILE-(player.y+.2),wx/TILE-player.x));
    });
    (function(){
      const atk=document.getElementById('btn-touch-attack');
      const on=(e)=>{ e.preventDefault(); touchAttackHeld=true; if(isAction()) playerAttack(); };
      const off=(e)=>{ e.preventDefault(); touchAttackHeld=false; };
      atk.addEventListener('touchstart',on,{passive:false}); atk.addEventListener('touchend',off,{passive:false}); atk.addEventListener('touchcancel',off,{passive:false});
      [0,1,2,3,4,5].forEach(i=>{ const b=document.getElementById('btn-touch-s'+i); b.addEventListener('touchstart',e=>{ e.preventDefault(); useSkill(i); },{passive:false}); b.addEventListener('click',()=>useSkill(i)); });
      const d=document.getElementById('btn-touch-dodge'); d.addEventListener('touchstart',e=>{ e.preventDefault(); playerDodge(); },{passive:false}); d.addEventListener('click',()=>playerDodge());
    })();
  }
  // skróty okien: mikstura, postać, umiejętności, wierzchowiec, osiągnięcia, bestiariusz
  installHotkeys(){
    window.addEventListener('keydown',e=>{
      if(!gameRunning||!S||!S.hero) return;
      if(e.target&&(e.target.tagName==='INPUT')) return;
      const k=e.key.toLowerCase();
      if(k==='h') quickPotion();
      if(k==='c') toggleModal('modal-char');
      if(k==='k') toggleModal('modal-skills');
      if(k==='v') toggleMount();
      if(k==='o') { if(!document.getElementById('modal-ach').classList.contains('hidden')) closeModal('modal-ach'); else safeOpen('modal-ach'); }
      if(k==='b') { if(!document.getElementById('modal-bestiary').classList.contains('hidden')) closeModal('modal-bestiary'); else safeOpen('modal-bestiary'); }
    });
  }
  install(){ this.installWorld(); this.installCombat(); this.installHotkeys(); }
}
const INPUT=new Input();
function zoomBy(d){ INPUT.zoomBy(d); }
INPUT.install();

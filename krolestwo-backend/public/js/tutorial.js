/* ============================================================
   SAMOUCZEK (klasa Tutorial): krótkie podpowiedzi dla nowego gracza.
   Każda pojawia się raz, gdy stan gry na to wskazuje; zapamiętana w S.hero.ext.tut (flagi 1).
   Wyłączenie: przycisk "Wyłącz podpowiedzi" w ramce (zapis tut.off).
   ============================================================ */
const TUT_HINTS=[
  {id:'start', when:()=>true, text:'Witaj w Królestwie Cieni! Ruch: WASD lub strzałki. Atak: Spacja, J lub klik. Z postaciami rozmawiasz klawiszem E. Pełna lista klawiszy: pomoc w menu.'},
  {id:'bag', when:()=>(S.hero.bags||[]).some(b=>b&&(b.items||[]).some(Boolean)), text:'Zdobyłeś przedmiot. Klawisz I otwiera ekwipunek — tam go założysz, rozbijesz na materiały albo sprzedasz u kupca.'},
  {id:'potion', when:()=>S.hero.hp<S.hero.maxHp*0.4&&typeof hasPotion==='function'&&hasPotion(), text:'Mało zdrowia! Szybka mikstura: klawisz H. Unik z nietykalnością: Shift.'},
  {id:'quest', when:()=>S.hero.lvl>=2, text:'Questy przyjmujesz u postaci z wykrzyknikiem nad głową (E). Dziennik questów: Q, mapa świata: M.'},
  {id:'daily', when:()=>S.hero.lvl>=5, text:'Poziom 5: codziennie masz nowe zadania i osiągnięcia z nagrodami — klawisz O. Bestiariusz potworów: B.'},
  {id:'spec', when:()=>S.hero.lvl>=10, text:'Poziom 10: u Mistrza klasy w mieście wybierzesz specjalizację, a u kowala rozbijesz zbędne przedmioty i wytworzysz nowe.'},
  {id:'pet', when:()=>S.hero.lvl>=15, text:'Poziom 15: Stajenny sprzedaje towarzyszy (walczą z Tobą) i wierzchowce (V — szybszy ruch).'}
];
class Tutorial {
  constructor(){ this.box=null; this.timer=0; this.hide_=0; this.running=false; }
  state(){ const e=(S.hero.ext=S.hero.ext||{}); if(!e.tut) e.tut={}; return e.tut; }
  ready(){ return typeof S!=='undefined'&&S&&S.hero&&S.world&&typeof gameRunning!=='undefined'&&gameRunning; }
  ensureBox(){
    if(this.box) return this.box;
    const b=document.createElement('div'); b.id='tut-box'; b.setAttribute('role','status');
    b.style.cssText='position:fixed;left:50%;bottom:120px;transform:translateX(-50%);max-width:min(460px,92vw);z-index:60;background:rgba(20,16,12,.94);border:1px solid #b8923a;border-radius:10px;padding:10px 14px;color:#e9e2d6;font-size:14px;line-height:1.4;box-shadow:0 4px 18px rgba(0,0,0,.6);display:none;';
    const p=document.createElement('div'); p.className='tut-text';
    const row=document.createElement('div'); row.style.cssText='margin-top:8px;display:flex;gap:8px;justify-content:flex-end;';
    const ok=document.createElement('button'); ok.textContent='Rozumiem'; ok.onclick=()=>this.hide();
    const off=document.createElement('button'); off.textContent='Wyłącz podpowiedzi'; off.onclick=()=>{ this.state().off=1; this.hide(); };
    row.appendChild(off); row.appendChild(ok); b.appendChild(p); b.appendChild(row); if(!document.getElementById('tut-css')){ const st=document.createElement('style'); st.id='tut-css'; st.textContent='@media (max-width:700px){ #tut-box{ bottom:auto !important; top:215px; left:8px !important; right:8px; transform:none !important; max-width:none !important; font-size:13px !important; } }'; document.head.appendChild(st); }
    document.body.appendChild(b); this.box=b; return b;
  }
  show(h){
    const b=this.ensureBox(); b.querySelector('.tut-text').textContent=h.text; b.style.display='block'; this.current=h.id;
    clearTimeout(this.hide_); this.hide_=setTimeout(()=>this.hide(),14000);
  }
  hide(){ if(this.box) this.box.style.display='none'; this.current=null; clearTimeout(this.hide_); }
  check(){
    if(!this.ready()) return null;
    const st=this.state(); if(st.off||this.current) return null;
    for(const h of TUT_HINTS){
      if(st[h.id]) continue;
      let ok=false; try{ ok=!!h.when(); }catch(e){ ok=false; }
      if(ok){ st[h.id]=1; this.show(h); return h.id; }
    }
    return null;
  }
  reset(){ if(this.ready()){ const st=this.state(); Object.keys(st).forEach(k=>delete st[k]); } this.hide(); }
  start(){ if(this.running) return; this.running=true; this.timer=setInterval(()=>{ try{ this.check(); }catch(e){} },1500); }
}
const TUTORIAL=new Tutorial();
TUTORIAL.start();

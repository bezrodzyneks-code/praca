/* ============================================================
   CHWAŁA (klasa Paragon): cel po 50. poziomie. Każdy poziom ponad 50 daje 1 punkt Chwały,
   który wydajesz na stałe bonusy (po maks. PAR_MAX rang w każdej kategorii).
   Dane: S.hero.ext.par = {pts, dmg, def, crit, gold}. Tylko offline (serwer ogranicza poziom do 50).
   ============================================================ */
const PAR_MAX=25;
const PAR_CATS=[
  {id:'dmg', name:'Siła', desc:'+1% obrażeń zadawanych', per:0.01},
  {id:'def', name:'Odporność', desc:'−1% obrażeń otrzymywanych', per:0.01},
  {id:'crit', name:'Precyzja', desc:'+0,5% szansy na trafienie krytyczne', per:0.005},
  {id:'gold', name:'Fortuna', desc:'+2% złota z walk', per:0.02}
];
class Paragon {
  data(){ const h=S&&S.hero; if(!h) return {pts:0,dmg:0,def:0,crit:0,gold:0}; const e=(h.ext=h.ext||{}); if(!e.par) e.par={pts:0,dmg:0,def:0,crit:0,gold:0}; return e.par; }
  peek(){ const h=S&&S.hero; return (h&&h.ext&&h.ext.par)||null; }
  val(id){ const p=this.peek(); if(!p) return 0; const c=PAR_CATS.find(x=>x.id===id); return c?Math.min(PAR_MAX,p[id]|0)*c.per:0; }
  active(){ return !!(S&&S.hero&&(S.hero.lvl>50||this.peek())); }
  onLevels(from,to){
    if(typeof netSrv==='function'&&netSrv()) return;
    const gained=Math.max(0,to-Math.max(from,50)); if(gained<=0) return;
    const d=this.data(); d.pts=Math.min(1e6,(d.pts|0)+gained);
    toast('Chwała! +'+gained+' pkt (razem '+d.pts+') — wydasz je w oknie osiągnięć [O]');
  }
  spend(id){
    if(typeof netSrv==='function'&&netSrv()) return false;
    const d=this.data(), c=PAR_CATS.find(x=>x.id===id); if(!c||(d.pts|0)<1||(d[id]|0)>=PAR_MAX) return false;
    d.pts--; d[id]=(d[id]|0)+1; return true;
  }
  render(){
    if(!this.active()) return '';
    const d=this.data();
    let h='<div class="nm" style="margin:12px 0 6px">Chwała <span class="small">(wolne punkty: '+(d.pts|0)+'; każdy poziom ponad 50 daje punkt)</span></div>';
    PAR_CATS.forEach(c=>{ const r=Math.min(PAR_MAX,d[c.id]|0); h+='<div class="itemrow"><span><b>'+c.name+'</b> <span class="small">'+c.desc+' — ranga '+r+'/'+PAR_MAX+'</span></span><button data-par="'+c.id+'"'+((d.pts|0)<1||r>=PAR_MAX?' disabled':'')+'>+1</button></div>'; });
    return h;
  }
  bind(box,rerender){ box.querySelectorAll('button[data-par]').forEach(b=>{ b.onclick=()=>{ if(this.spend(b.dataset.par)){ sfx('click'); rerender(); } }; }); }
}
const PARAGON=new Paragon();

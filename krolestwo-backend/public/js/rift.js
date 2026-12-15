/* ============================================================
   OTCHŁAŃ (klasa Rift): nieskończona instancja offline. Po pokonaniu bossa piętra wchodzisz na następne,
   silniejsze; porażka lub wycofanie kończy bieg. Rekord i liczba biegów: S.hero.ext.rift = {best, runs}.
   Nagroda za piętro: złoto, materiały rzemieślnicze i częściowe leczenie. Tylko offline.
   ============================================================ */
class Rift {
  data(){ const e=(S.hero.ext=S.hero.ext||{}); if(!e.rift) e.rift={best:0,runs:0}; return e.rift; }
  best(){ const r=S&&S.hero&&S.hero.ext&&S.hero.ext.rift; return (r&&r.best)|0; }
  mult(f){ return 1+0.3*(f-1)+0.02*(f-1)*(f-1); }
  rewardMult(f){ return 1+0.25*(f-1); }
  // przeciwnicy piętra f (tak jak w zwykłej instancji, ale ze skalą piętra)
  build(f){
    const L=S.hero.lvl, m=this.mult(f), rm=this.rewardMult(f);
    const all=Object.values(MONSTER_DEFS).filter(x=>!x.boss);
    let pool=all.filter(x=>Math.abs(x.lvl-L)<=4); if(!pool.length) pool=all;
    const mobs=[]; for(let i=0;i<3;i++){ const mm=scaledMonster(pool[Math.floor(Math.random()*pool.length)],m); mm.exp=Math.round(mm.exp*rm); mm.gold=Math.round(mm.gold*rm); mobs.push(mm); }
    const base=pool[pool.length-1];
    const boss={...base,name:'Strażnik Otchłani (piętro '+f+')',hp:Math.round(base.hp*m*2.1),atk:Math.round(base.atk*m*1.4),
      exp:Math.round(base.exp*m*3*rm),gold:Math.round(base.gold*m*3*rm)}; boss.curHp=boss.hp;
    return {mobs,boss};
  }
  label(){ const b=this.best(); return b?('Otchłań — rekord: piętro '+b):'Otchłań (nieskończona, offline)'; }
  refreshButton(){ const el=document.getElementById('rift-btn'); if(el) el.textContent=this.label(); }
  start(){
    if(typeof srvTower==='function'&&srvTower()){ toast('Otchłań działa tylko offline.'); return; }
    const d={name:'Otchłań',mult:1,rewardMult:1,endless:true}, fl=this.build(1);
    this.data().runs++;
    instLock=false; inst={diff:d,stage:0,mobs:fl.mobs,boss:fl.boss,current:fl.mobs[0],floor:1};
    document.getElementById('inst-idle').classList.add('hidden'); document.getElementById('inst-active').classList.remove('hidden');
    document.getElementById('i-log').innerHTML=''; logInst('Wchodzisz do Otchłani. Każde piętro jest trudniejsze — jak głęboko zajdziesz?'); renderInstStage();
  }
  // wywoływane po pokonaniu bossa piętra; zwraca true, gdy bieg trwa dalej
  floorCleared(){
    const f=inst.floor, d=this.data(), H=S.hero;
    if(f>d.best) { d.best=f; logInst('Nowy rekord Otchłani: piętro '+f+'!','win'); }
    const gold=Math.round(60*f*goldMul()), mats=(typeof CRAFT!=='undefined')?CRAFT.mats():null;
    H.gold+=gold; if(mats){ mats.scrap=(mats.scrap|0)+f; if(f%3===0) mats.essence=(mats.essence|0)+1; if(f%10===0) mats.crystal=(mats.crystal|0)+1; }
    const heal=Math.round(H.maxHp*0.25); H.hp=Math.min(H.maxHp,H.hp+heal);
    logInst('Piętro '+f+' ukończone: +'+gold+' złota, +'+f+' złomu'+(f%3===0?', +1 esencji':'')+(f%10===0?', +1 kryształu':'')+', leczenie '+heal+' HP.','win');
    addHistory('Otchłań: piętro '+f);
    const fl=this.build(f+1); inst.floor=f+1; inst.stage=0; inst.mobs=fl.mobs; inst.boss=fl.boss; inst.current=fl.mobs[0];
    logInst('Schodzisz na piętro '+inst.floor+'…'); save(); renderTopHud(); renderInstStage();
    return true;
  }
}
const RIFT=new Rift();

/* ============================================================
   UMIEJĘTNOŚCI (klasa Skills): definicje klasy, specjalizacje (okno), punkty, nauka i reset, użycie umiejętności, efekty.
   Tabele danych (SKILL_DEFS, SKILL_FN, SPECS) leżą w 16-action-combat.js i hero.js. Stare funkcje globalne zostają jako cienkie opakowania.
   ============================================================ */
class Skills {
  classDefs(){ return SKILL_DEFS[S.hero.cls]; }
  activeDefs(){ return this.classDefs().filter(d=>d.kind==='active'); }
  specCost(){ return S.hero.lvl*50; }
  chooseSpec(id){
    const H=S.hero; if(H.lvl<SPEC_LVL){ toast('Specjalizacja od '+SPEC_LVL+' poziomu.'); return; }
    const had=curSpec(); if(had&&had.id===id) return; const c=had?this.specCost():0;
    if(H.gold<c){ toast('Zmiana specjalizacji kosztuje '+c+' zł.'); return; }
    H.gold-=c; ext().spec=id; applyPassives(); toast('Specjalizacja: '+curSpec().name); addHistory('Specjalizacja: '+curSpec().name); save(); renderTopHud(); renderSkills();
  }
  renderSpec(){
    const box=document.getElementById('skill-spec'); if(!box) return; const H=S.hero, cur=curSpec();
    if(H.lvl<SPEC_LVL){ box.innerHTML='<div class="small">Specjalizacja odblokuje się na poziomie '+SPEC_LVL+'.</div>'; return; }
    box.innerHTML='<div class="nm">Specjalizacja'+(cur?': <span style="color:#ffcf6a">'+cur.name+'</span>':' — wybierz ścieżkę')+'</div>'; const row=document.createElement('div'); row.className='row'; row.style.cssText='gap:8px;flex-wrap:wrap;margin-top:6px;';
    (SPECS[H.cls]||[]).forEach(s=>{ const d=document.createElement('div'); d.style.cssText='flex:1 1 220px;border:1px solid '+(cur&&cur.id===s.id?'#7fe08a':'#4a3f78')+';border-radius:8px;padding:8px;background:rgba(0,0,0,.25);';
      d.innerHTML='<div class="nm">'+s.name+'</div><div class="small" style="margin:4px 0">'+s.desc+'</div>';
      const b=document.createElement('button'); b.style.cssText='padding:6px 10px;font-size:.76em;'; b.textContent=cur&&cur.id===s.id?'Wybrana':(cur?'Zmień — '+this.specCost()+' zł':'Wybierz'); b.disabled=!!(cur&&cur.id===s.id); b.onclick=()=>this.chooseSpec(s.id); d.appendChild(b); row.appendChild(d); });
    box.appendChild(row);
  }
  skillRank(id){ return (S.hero.skills&&S.hero.skills[id])||0; }
  sumRanks(){ return Object.values(S.hero.skills||{}).reduce((a,b)=>a+b,0); }
  skillPointsAvail(){ return Math.max(0,S.hero.lvl-this.sumRanks()); }
  ensureSkills(){ if(!S.hero.skills) S.hero.skills={}; applyPassives(); }
  learnSkill(id){
    const d=this.classDefs().find(x=>x.id===id); if(!d) return false; const r=this.skillRank(id);
    if(r>=7){ toast('Ta umiejętność ma już maksymalną rangę.'); return false; }
    if(this.skillPointsAvail()<1){ toast('Brak punktów umiejętności — zdobądź kolejny poziom.'); return false; }
    if(S.hero.lvl<d.req){ toast('Wymagany poziom '+d.req+'.'); return false; }
    S.hero.skills[id]=r+1; applyPassives(); save();
    if(world&&player) pEmit({type:'ring',x:player.x*TILE+16,y:player.y*TILE+18,life:.6,size:6,max:40,col:'#ffd860'});
    toast(d.name+' — ranga '+(r+1)+'/7'); renderTopHud(); return true;
  }
  resetCost(){ return Math.max(30,S.hero.lvl*40); }
  resetSkills(){
    const c=this.resetCost(); if(this.sumRanks()===0){ toast('Nie masz wydanych punktów.'); return; }
    if(S.hero.gold<c){ toast('Reset kosztuje '+c+' zł.'); return; }
    S.hero.gold-=c; S.hero.skills={}; applyPassives(); save(); toast('Punkty umiejętności zwrócone.'); renderTopHud(); renderSkills();
  }
  arcFx(a,b){ lightArcs.push({ax:a.x,ay:a.y,bx:b.x,by:b.y,t:0,life:.3,seed:Math.random()*100}); }
  healPlayer(v){ const H=S.hero, h=Math.max(1,Math.round(v)); H.hp=Math.min(H.maxHp,H.hp+h); addFloater(player.x,player.y-.5,'+'+h,'#7fe08a',false); }
  ringAt(x,y,max,col,life){ pEmit({type:'ring',x:x*TILE+16,y:y*TILE+18,life:life||.4,size:6,max:max,col:col}); }
  useSkill(i){
    if(!canAct()||!isAction()) return false;
    const d=this.activeDefs()[i]; if(!d) return false;
    const r=this.skillRank(d.id);
    if(r<1){ toast('Nie nauczono: '+d.name+'. Wydaj punkt w księdze umiejętności [K].'); return false; }
    if(player.cd['s'+i]>0) return false;
    dismount(true); sfx('skill');
    const p=d.p(r);
    const mpc=Math.max(1,Math.round(p.mp*(1-specVal('mpCost'))));
    if(S.hero.mp<mpc){ toast('Za mało many!'); return false; }
    if(SKILL_FN[d.id](p,r)===false) return false;
    player.atkSeq=((player.atkSeq||0)+1)&0xffff; S.hero.mp-=mpc; const cd=p.cd*(1-Math.min(.5,passiveSum('cdr')+specVal('cdr'))); player.cd['s'+i]=cd; player.cdMax['s'+i]=cd; player.combatT=Math.max(player.combatT,5);
    return true;
  }
  drawLightArcs(){
    const z=camera.zoom;
    lightArcs.forEach(a=>{
      const A=worldToScreen(a.ax*TILE+16,a.ay*TILE+14), B=worldToScreen(a.bx*TILE+16,a.by*TILE+14), k=a.t/a.life;
      const dx=B.x-A.x, dy=B.y-A.y, L=Math.hypot(dx,dy)||1, nx=-dy/L, ny=dx/L, seg=8, fr=Math.floor(a.t*45);
      ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.lineJoin='round';
      [['rgba(120,170,255,'+((1-k)*.5).toFixed(2)+')',6*z],['rgba(235,245,255,'+(1-k).toFixed(2)+')',2*z]].forEach(([col,w])=>{
        ctx.strokeStyle=col; ctx.lineWidth=w; ctx.beginPath(); ctx.moveTo(A.x,A.y);
        for(let i=1;i<seg;i++){ const t=i/seg, j=(hash2(i,fr,Math.floor(a.seed))-.5)*16*z; ctx.lineTo(A.x+dx*t+nx*j,A.y+dy*t+ny*j); }
        ctx.lineTo(B.x,B.y); ctx.stroke(); });
      ctx.restore();
    });
  }
}
const SKILLS=new Skills();
// opakowania używane w pozostałych plikach
function classDefs(){ return SKILLS.classDefs(); }
function activeDefs(){ return SKILLS.activeDefs(); }
function specCost(){ return SKILLS.specCost(); }
function chooseSpec(id){ return SKILLS.chooseSpec(id); }
function renderSpec(){ return SKILLS.renderSpec(); }
function skillRank(id){ return SKILLS.skillRank(id); }
function sumRanks(){ return SKILLS.sumRanks(); }
function skillPointsAvail(){ return SKILLS.skillPointsAvail(); }
function ensureSkills(){ return SKILLS.ensureSkills(); }
function learnSkill(id){ return SKILLS.learnSkill(id); }
function resetCost(){ return SKILLS.resetCost(); }
function resetSkills(){ return SKILLS.resetSkills(); }
function arcFx(a,b){ return SKILLS.arcFx(a,b); }
function healPlayer(v){ return SKILLS.healPlayer(v); }
function ringAt(x,y,max,col,life){ return SKILLS.ringAt(x,y,max,col,life); }
function useSkill(i){ return SKILLS.useSkill(i); }
function drawLightArcs(){ return SKILLS.drawLightArcs(); }

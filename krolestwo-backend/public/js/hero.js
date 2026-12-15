/* ============================================================
   STATYSTYKI BOHATERA (klasa HeroStats): atak, obrona, krytyk, mnożniki obrażeń z gildii/klanu/kompletów/specjalizacji, pasywy umiejętności.
   Dane specjalizacji klas (SPECS) i premie kompletów (SET_BONUS, w 09-world-data.js) są tabelami; tu leżą obliczenia na ich podstawie.
   Stare funkcje globalne (pAtk, gDmgMul, specVal ...) zostają jako cienkie opakowania.
   ============================================================ */
const SPECS={
  Wojownik:[
    {id:'guardian',name:'Obrońca',desc:'−18% otrzymywanych obrażeń, odbija 12% otrzymanych obrażeń atakującemu.',taken:.18,reflect:.12},
    {id:'berserker',name:'Berserker',desc:'+14% obrażeń, +6% szansy na krytyk, 5% kradzieży życia. Poniżej 40% HP: dodatkowe +16% obrażeń.',dmg:.14,crit:.06,ls:.05,rage:.16}],
  Mag:[
    {id:'pyro',name:'Piromanta',desc:'+16% obrażeń, +6% szansy na krytyk, krytyki zadają o 30% więcej.',dmg:.16,crit:.06,critDmg:.3},
    {id:'arcane',name:'Czarodziej Arkanów',desc:'−25% kosztu many, −15% czasu odnowienia umiejętności, +4% obrażeń.',mpCost:.25,cdr:.15,dmg:.04}],
  'Łotr':[
    {id:'assassin',name:'Skrytobójca',desc:'+10% szansy na krytyk, krytyki zadają o 40% więcej, pierwszy cios w nietknięty cel +40% obrażeń.',crit:.10,critDmg:.4,opener:.4},
    {id:'shadow',name:'Cień',desc:'12% szansy na unik ciosu, −8% otrzymywanych obrażeń, +10% szybkości ruchu.',dodge:.12,taken:.08,ms:.10}]
};
class HeroStats {
  setCounts(){ const c={}; Object.values((S.hero&&S.hero.equip)||{}).forEach(it=>{ const b=it&&(itemById(it.id)||it); if(b&&b.set) c[b.set]=(c[b.set]||0)+1; }); return c; }
  setBonus(){ const out={dmg:0,taken:0,crit:0}; if(!S||!S.hero) return out; const c=this.setCounts(); Object.keys(c).forEach(id=>{ const tb=SET_BONUS[+id.slice(1)]; if(!tb) return; [2,4].forEach(k=>{ if(c[id]>=k){ const b=tb[k]; out.dmg+=b.dmg||0; out.taken+=b.taken||0; out.crit+=b.crit||0; } }); }); return out; }
  gDmgMul(){ return (guildIs('warriors')?1+0.03*guildRank():1)*(1+0.01*clanLvl())*(1+this.setBonus().dmg)*(1+this.specVal('dmg'))*(1+PARAGON.val('dmg'))*((this.specVal('rage')&&S.hero.hp<S.hero.maxHp*0.4)?1+this.specVal('rage'):1); }
  gCritBonus(){ return (guildIs('mages')?0.02*guildRank():0)+this.setBonus().crit+PARAGON.val('crit'); }
  gTakenMul(){ return (guildIs('rogues')?1-0.03*guildRank():1)*(1-0.01*clanLvl())*(1-this.setBonus().taken)*(1-this.specVal('taken'))*(1-PARAGON.val('def')); }
  pAtk(){ return S.hero.atk*(player.buffs.atk>0?(player.buffs.atkMul||1.3):1)*this.gDmgMul(); }
  pDef(){ return S.hero.def*(player.buffs.def>0?(player.buffs.defMul||1.4):1); }
  pCrit(){ return this.gCritBonus()+(S.hero.crit===undefined?0.08:S.hero.crit)+(S.hero.cls==='Łotr'?0.1:0)+(player.buffs.critB>0?(player.buffs.critBV||0):0); }
  curSpec(){ if(!S||!S.hero) return null; const id=(S.hero.ext||{}).spec; return (SPECS[S.hero.cls]||[]).find(s=>s.id===id)||null; }
  specVal(k){ const s=this.curSpec(); return (s&&s[k])||0; }
  passiveSum(k){ let v=0; classDefs().forEach(d=>{ if(d.kind==='passive'){ const r=skillRank(d.id); if(r>0){ const b=d.p(r); if(b[k]) v+=b[k]; } } }); return v; }
  applyPassives(){
    const H=S.hero, sp=this.curSpec()||{}, nw={maxHp:this.passiveSum('maxHp'),maxMp:this.passiveSum('maxMp'),atk:this.passiveSum('atk'),def:this.passiveSum('def'),crit:this.passiveSum('crit')+(sp.crit||0),ms:this.passiveSum('ms')+(sp.ms||0),ls:this.passiveSum('ls')+(sp.ls||0)};
    const old=H.pb||{};
    H.maxHp+=nw.maxHp-(old.maxHp||0); H.maxMp+=nw.maxMp-(old.maxMp||0); H.atk+=nw.atk-(old.atk||0); H.def+=nw.def-(old.def||0);
    H.hp=Math.min(H.hp,H.maxHp); H.mp=Math.min(H.mp,H.maxMp);
    const dc=nw.crit-(old.crit||0), dm=nw.ms-(old.ms||0), dl=nw.ls-(old.ls||0);
    if(dc) H.crit=Math.max(0,(H.crit===undefined?0.08:H.crit)+dc); if(dm) H.ms=Math.max(0,(H.ms||0)+dm); if(dl) H.ls=Math.max(0,(H.ls||0)+dl);
    H.pb=nw;
  }
}
const HERO_STATS=new HeroStats();
// opakowania używane w pozostałych plikach
function setCounts(){ return HERO_STATS.setCounts(); }
function setBonus(){ return HERO_STATS.setBonus(); }
function gDmgMul(){ return HERO_STATS.gDmgMul(); }
function gCritBonus(){ return HERO_STATS.gCritBonus(); }
function gTakenMul(){ return HERO_STATS.gTakenMul(); }
function pAtk(){ return HERO_STATS.pAtk(); }
function pDef(){ return HERO_STATS.pDef(); }
function pCrit(){ return HERO_STATS.pCrit(); }
function curSpec(){ return HERO_STATS.curSpec(); }
function specVal(k){ return HERO_STATS.specVal(k); }
function passiveSum(k){ return HERO_STATS.passiveSum(k); }
function applyPassives(){ return HERO_STATS.applyPassives(); }

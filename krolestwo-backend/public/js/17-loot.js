/* ============================================================
   LOOT DEPTH (klasa Loot): losowe afiksy, statystyki przedmiotów, ceny, kowal (ulepszenia +1..+5).
   Stare funkcje globalne (itemAtk, applyStats, upgradeItem ...) zostają jako cienkie opakowania.
   ============================================================ */
const AFFIX_POOL=[
  {k:'hp',min:6,max:16,fmt:v=>'+'+v+' maks. HP'},
  {k:'mp',min:4,max:10,fmt:v=>'+'+v+' maks. MP'},
  {k:'crit',min:2,max:5,fmt:v=>'+'+v+'% szansy na krytyk'},
  {k:'ms',min:3,max:7,fmt:v=>'+'+v+'% szybkości ruchu'},
  {k:'ls',min:2,max:4,fmt:v=>'+'+v+'% kradzieży życia'},
  {k:'atkp',min:1,max:3,fmt:v=>'+'+v+' do ataku'},
  {k:'defp',min:1,max:3,fmt:v=>'+'+v+' do obrony'},
];
const FLAT_AFFIX=new Set(['hp','mp','atkp','defp']);
let forgeNpc=null;
class Loot {
  rollAffixes(it,lvl){
    if(!it||it.affixes||it.slot==='consumable'||it.slot==='bag') return it;
    const n=it.rarity==='legendary'?3:(it.rarity==='epic'?2:(it.rarity==='rare'?1:(Math.random()<0.25?1:0)));
    const pool=AFFIX_POOL.slice(); it.affixes=[];
    for(let i=0;i<n&&pool.length;i++){
      const a=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
      let v=a.min+Math.random()*(a.max-a.min);
      if(FLAT_AFFIX.has(a.k)) v*=1+((lvl||1)-1)*0.07;
      it.affixes.push({k:a.k,v:Math.max(1,Math.round(v))});
    }
    return it;
  }
  affixText(a){ const d=AFFIX_POOL.find(x=>x.k===a.k); return d?d.fmt(a.v):''; }
  affixLines(it){ return (it.affixes||[]).map(a=>'<div class="small" style="color:#7fc48a">'+this.affixText(a)+'</div>').join(''); }
  primaryStat(it){ return (it.atk&&(!it.def||it.slot==='weapon'||it.atk>=it.def))?'atk':'def'; }
  upStep(b){ return Math.max(1,Math.round((b||0)*0.08)); }
  itemAtk(it){ return (it.atk||0)+((it.up&&this.primaryStat(it)==='atk')?it.up*this.upStep(it.atk):0); }
  itemDef(it){ return (it.def||0)+((it.up&&it.def&&this.primaryStat(it)==='def')?it.up*this.upStep(it.def):0); }
  itemName(it){ return it.name+(it.up?' +'+it.up:''); }
  applyStats(it,sign){
    if(!it) return; const H=S.hero;
    H.atk+=this.itemAtk(it)*sign; H.def+=this.itemDef(it)*sign;
    (it.affixes||[]).forEach(a=>{ const v=a.v*sign;
      switch(a.k){
        case 'hp': H.maxHp+=v; H.hp=Math.min(H.hp,H.maxHp); break;
        case 'mp': H.maxMp+=v; H.mp=Math.min(H.mp,H.maxMp); break;
        case 'crit': H.crit=Math.max(0,(H.crit===undefined?0.08:H.crit)+v/100); break;
        case 'ms': H.ms=Math.max(0,(H.ms||0)+v/100); break;
        case 'ls': H.ls=Math.max(0,(H.ls||0)+v/100); break;
        case 'atkp': H.atk+=v; break;
        case 'defp': H.def+=v; break;
      } });
  }
  itemStatText(it){
    const parts=[];
    if(it.heal) parts.push('Leczy '+it.heal+' HP');
    const a=this.itemAtk(it), d=this.itemDef(it);
    if(a) parts.push('+'+a+' Atak'); if(d) parts.push('+'+d+' Obrona');
    return parts.join(', ');
  }
  tooltipOf(it){ return this.itemName(it)+' ['+(RARITY_PL[it.rarity]||'')+'] '+this.itemStatText(it)+((it.affixes&&it.affixes.length)?' | '+it.affixes.map(affixText).join(', '):''); }
  sellPrice(it){ return Math.max(1,Math.round((it.price||10)*0.45*(1+0.3*((it.affixes||[]).length)+0.25*(it.up||0)))); }

  /* ---- forge ---- */
  forgeCost(it){ return Math.round((25+(it.price||20)*0.6)*(1+(it.up||0))*1.3); }
  forgeChance(it){ return [1,1,1,.8,.6][it.up||0]; }
  upgradeItem(it,equipped){
    const cost=this.forgeCost(it); if(S.hero.gold<cost){ toast('Za mało złota.'); return; }
    if((it.up||0)>=5){ toast('Ten przedmiot ma już maksymalne ulepszenie.'); return; }
    S.hero.gold-=cost;
    if(Math.random()<=this.forgeChance(it)){
      if(equipped) this.applyStats(it,-1);
      it.up=(it.up||0)+1;
      if(equipped) this.applyStats(it,+1);
      toast('Ulepszono: '+this.itemName(it)+'!'); if(world&&player) fxLoot(player.x*TILE+16,player.y*TILE+8,'epic');
    } else toast('Ulepszenie nieudane — kowal zatrzymał opłatę.');
    save(); renderTopHud(); this.renderForge();
  }
  openForge(npc){
    forgeNpc=npc; shopCtx=null;
    document.getElementById('dlg-shop').classList.remove('hidden');
    document.querySelector('#dlg-shop .shop-tabs').style.display='none';
    this.renderForge();
  }
  renderForge(){
    const list=document.getElementById('shop-list'); list.innerHTML='<p class="small">Ulepszenie dodaje +1 do głównej statystyki przedmiotu (maks. +5). Od +3 możliwa jest porażka — złoto przepada, przedmiot jest bezpieczny.</p>';
    const rows=[];
    EQUIP_SLOTS.forEach(sl=>{ const it=S.hero.equip[sl.id]; if(it) rows.push({it,eq:true}); });
    S.hero.bags.forEach(b=>b.items.forEach(it=>{ if(it&&it.slot&&it.slot!=='consumable'&&it.slot!=='bag') rows.push({it,eq:false}); }));
    if(!rows.length) list.innerHTML+='<p class="small">Nie masz nic do ulepszenia.</p>';
    rows.forEach(({it,eq})=>{
      const row=document.createElement('div'); row.className='itemrow';
      row.innerHTML='<span class="itemname '+it.rarity+'"><img class="ico" src="'+itemIcon(it)+'"> '+this.itemName(it)+(eq?' <span class="small">(założony)</span>':'')+'<br><span class="small">'+this.itemStatText(it)+' • szansa '+Math.round(this.forgeChance(it)*100)+'%</span></span>';
      const b=document.createElement('button'); b.style.cssText='padding:6px 10px;font-size:.76em;'; b.textContent=(it.up||0)>=5?'MAKS.':('Ulepsz — '+this.forgeCost(it)+' zł'); b.disabled=(it.up||0)>=5||S.hero.gold<this.forgeCost(it);
      b.onclick=()=>this.upgradeItem(it,eq); row.appendChild(b); list.appendChild(row);
    });
  }
}
const LOOT=new Loot();
// opakowania używane w pozostałych plikach
function rollAffixes(it,lvl){ return LOOT.rollAffixes(it,lvl); }
function affixText(a){ return LOOT.affixText(a); }
function affixLines(it){ return LOOT.affixLines(it); }
function primaryStat(it){ return LOOT.primaryStat(it); }
function upStep(b){ return LOOT.upStep(b); }
function itemAtk(it){ return LOOT.itemAtk(it); }
function itemDef(it){ return LOOT.itemDef(it); }
function itemName(it){ return LOOT.itemName(it); }
function applyStats(it,sign){ return LOOT.applyStats(it,sign); }
function itemStatText(it){ return LOOT.itemStatText(it); }
function tooltipOf(it){ return LOOT.tooltipOf(it); }
function sellPrice(it){ return LOOT.sellPrice(it); }
function forgeCost(it){ return LOOT.forgeCost(it); }
function forgeChance(it){ return LOOT.forgeChance(it); }
function upgradeItem(it,equipped){ return LOOT.upgradeItem(it,equipped); }
function openForge(npc){ return LOOT.openForge(npc); }
function renderForge(){ return LOOT.renderForge(); }

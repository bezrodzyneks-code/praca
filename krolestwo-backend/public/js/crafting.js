/* ============================================================
   RZEMIOSŁO: rozbijanie przedmiotów na materiały, wytwarzanie ekwipunku, przekuwanie afiksów (tylko offline).
   Materiały leżą w S.hero.ext.mats (ext to wspólne, ograniczone przez saveGuard miejsce na dane rozszerzeń postaci).
   ============================================================ */
function ext(){ const h=S.hero; if(!h.ext) h.ext={}; return h.ext; }
const MAT_NAMES={scrap:'Złom',essence:'Esencja',crystal:'Kryształ'};
const CRAFT_SLOTS=['weapon','chest','head','boots','amulet','ring','cloak'];
class Crafting {
  mats(){ const e=ext(); if(!e.mats) e.mats={scrap:0,essence:0,crystal:0}; return e.mats; }
  matsText(m){ m=m||this.mats(); return 'Złom '+m.scrap+' • Esencja '+m.essence+' • Kryształy '+m.crystal; }
  salvageYield(it){ const t=itemTier(it), R=({common:0,rare:1,epic:2,legendary:4})[it.rarity]||0;
    return {scrap:Math.round(1+t*1.5)+(it.up||0)*2, essence:R+(it.affixes||[]).length, crystal:t>=5?t-4:0}; }
  craftCost(d){ const t=itemTier(d); return {scrap:t*5+(d.slot==='weapon'?5:0), essence:({common:0,rare:2,epic:5,legendary:12})[d.rarity]||0, crystal:t>=5?(t-4)*2:0, gold:Math.round((d.price||20)*0.6)}; }
  canPay(c){ const m=this.mats(); return S.hero.gold>=c.gold&&m.scrap>=c.scrap&&m.essence>=c.essence&&m.crystal>=c.crystal; }
  pay(c){ const m=this.mats(); S.hero.gold-=c.gold; m.scrap-=c.scrap; m.essence-=c.essence; m.crystal-=c.crystal; }
  costText(c){ return [c.scrap?c.scrap+' złomu':'',c.essence?c.essence+' esencji':'',c.crystal?c.crystal+' kryształów':'',c.gold+' zł'].filter(Boolean).join(', '); }
  craftableList(){ const h=S.hero; const all=ITEM_POOL.filter(i=>CRAFT_SLOTS.includes(i.slot)&&(!i.cls||i.cls===h.cls)&&reqLvl(i)<=h.lvl);
    const best=Math.max(1,...all.map(itemTier)); return all.filter(i=>itemTier(i)>=best-1).sort((a,b)=>itemTier(a)-itemTier(b)||CRAFT_SLOTS.indexOf(a.slot)-CRAFT_SLOTS.indexOf(b.slot)); }
  matDrop(mr){
    if(netSrv()) return; const m=this.mats(), lv=mr.def.lvl||1, got=[];
    if(Math.random()<0.3){ const n=1+Math.floor(Math.random()*2); m.scrap+=n; got.push('+'+n+' złomu'); }
    if(mr.boss||mr.elite||Math.random()<0.04){ const n=mr.boss?3:1; m.essence+=n; got.push('+'+n+' esencji'); }
    if(lv>=25&&(mr.boss||mr.elite)){ const n=mr.boss?2:1; m.crystal+=n; got.push('+'+n+' kryształ'); }
    if(got.length) addFloater(mr.x,mr.y-1.5,got.join(', '),'#9fd8ff',false);
  }
  openDialog(npc,mode){
    const opts=document.getElementById('dlg-opts'); opts.innerHTML=''; const h=S.hero;
    const add=(txt,fn,dis)=>{ const b=document.createElement('button'); b.textContent=txt; b.disabled=!!dis; b.onclick=fn; opts.appendChild(b); return b; };
    const again=()=>this.openDialog(npc,mode), back=()=>this.openDialog(npc,null);
    let html='<p class="small">Materiały: '+this.matsText()+'</p>';
    if(netSrv()){ document.getElementById('dlg-lines').innerHTML=html+'<p>Rzemiosło działa tylko w grze offline (online przedmioty i złoto przyznaje serwer).</p>'; add('Wróć',()=>openNpcDialog(npc)); return; }
    if(!mode){
      html+='<p>Rozbij niepotrzebny sprzęt na materiały, zrób z nich nowy albo przekuj afiksy. Materiały wypadają z potworów (elity i bossy dają Esencję i Kryształy).</p>';
      document.getElementById('dlg-lines').innerHTML=html;
      add('Rozbij przedmiot',()=>this.openDialog(npc,'salvage')); add('Wytwórz przedmiot',()=>this.openDialog(npc,'craft')); add('Przekuj afiksy',()=>this.openDialog(npc,'reroll'));
      add('Wróć',()=>openNpcDialog(npc)); return;
    }
    if(mode==='salvage'){
      html+='<p>Wybierz przedmiot z toreb (założonych nie rozbijesz).</p>'; document.getElementById('dlg-lines').innerHTML=html;
      let n=0; h.bags.forEach((bag,bi)=>bag.items.forEach((it,si)=>{ if(!it||!CRAFT_SLOTS.includes(it.slot)||n>=24) return; n++; const y=this.salvageYield(it);
        add('Rozbij: '+itemName(it)+' → '+[y.scrap?y.scrap+' złomu':'',y.essence?y.essence+' esencji':'',y.crystal?y.crystal+' kryształ.':''].filter(Boolean).join(', '),()=>{ if(it.rarity==='legendary'&&!confirm('Rozbić legendarny przedmiot '+it.name+'?')) return; bag.items[si]=null; const stt=ext().stat||(ext().stat={}); stt.salvaged=(stt.salvaged||0)+1; const m=this.mats(); m.scrap+=y.scrap; m.essence+=y.essence; m.crystal+=y.crystal; toast('Rozbito: '+it.name); save(); again(); }); }));
      if(!n) opts.insertAdjacentHTML('afterbegin','<p class="small">Nie masz nic do rozbicia.</p>');
    } else if(mode==='craft'){
      html+='<p>Wytwarzasz przedmioty swojej klasy. Wytworzony przedmiot ma losowe afiksy.</p>'; document.getElementById('dlg-lines').innerHTML=html;
      this.craftableList().forEach(d=>{ const c=this.craftCost(d); add('Wytwórz: '+d.name+' ('+RARITY_PL[d.rarity]+') — '+this.costText(c),()=>{ if(!this.canPay(c)){ toast('Brak materiałów lub złota.'); return; } const it=rollAffixes({...d},h.lvl); if(!tryGive(it)){ toast('Torby pełne.'); return; } this.pay(c); toast('Wytworzono: '+it.name); addHistory('Wytworzono: '+it.name); const st=ext().stat||(ext().stat={}); st.crafted=(st.crafted||0)+1; checkAch(); save(); renderTopHud(); again(); },!this.canPay(c)); });
    } else if(mode==='reroll'){
      html+='<p>Przekucie losuje afiksy przedmiotu od nowa (może wyjść gorzej).</p>'; document.getElementById('dlg-lines').innerHTML=html;
      const rows=[]; EQUIP_SLOTS.forEach(sl=>{ const it=h.equip[sl.id]; if(it) rows.push({it,eq:true}); }); h.bags.forEach(b=>b.items.forEach(it=>{ if(it) rows.push({it,eq:false}); }));
      rows.filter(r=>CRAFT_SLOTS.includes(r.it.slot)&&r.it.rarity!=='common').slice(0,24).forEach(({it,eq})=>{ const c={scrap:0,essence:2+itemTier(it),crystal:0,gold:Math.round((it.price||20)*0.3)};
        add('Przekuj: '+itemName(it)+(eq?' (założony)':'')+' — '+this.costText(c),()=>{ if(!this.canPay(c)){ toast('Brak materiałów lub złota.'); return; } this.pay(c); if(eq) applyStats(it,-1); delete it.affixes; rollAffixes(it,h.lvl); if(eq) applyStats(it,+1); toast('Przekuto: '+(it.affixes||[]).map(affixText).join(', ')||'bez afiksów'); save(); renderTopHud(); again(); },!this.canPay(c)); });
    }
    add('Wróć',back);
  }
}
const CRAFT=new Crafting();
// opakowania używane w pozostałych plikach
function mats(){ return CRAFT.mats(); }
function matsText(m){ return CRAFT.matsText(m); }
function matDrop(mr){ CRAFT.matDrop(mr); }
function openCraftDialog(npc,mode){ CRAFT.openDialog(npc,mode); }

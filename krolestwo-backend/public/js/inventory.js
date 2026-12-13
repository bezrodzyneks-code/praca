/* ============================================================
   EKWIPUNEK (klasa Inventory): torby, zakładanie i zdejmowanie, mikstury, sortowanie, wyrzucanie.
   Stan leży w S.hero.bags i S.hero.equip; zaznaczenie w oknie (invSel) i tabele slotów są w 18-inventory.js (część wizualna).
   Stare funkcje globalne (tryGive, equipFromBag ...) zostają jako cienkie opakowania.
   ============================================================ */
class Inventory {
  normItem(it){
    const base=itemById(it.id)||{};
    const n={...base,...it};
    if(!n.slot){ n.slot=n.heal?'consumable':(n.atk&&!n.def?'weapon':(n.def&&!n.atk?'chest':'amulet')); }
    return n;
  }
  ensureInventory(){
    const h=S&&S.hero; if(!h) return;
    if(!h.bags) h.bags=[{name:'Plecak',size:12,items:[]},{name:'Mała Torba',size:6,items:[]}];
    h.bags.forEach(b=>{ while(b.items.length<b.size) b.items.push(null); });
    if(!h.equip) h.equip={};
    EQUIP_SLOTS.forEach(sl=>{ if(!(sl.id in h.equip)) h.equip[sl.id]=null; });
    const legacy=h.inventory; delete h.inventory;
    h.bags.forEach(b=>b.items.forEach((it,i)=>{ if(it) b.items[i]=this.normItem(it); }));
    EQUIP_SLOTS.forEach(sl=>{ if(h.equip[sl.id]) h.equip[sl.id]=this.normItem(h.equip[sl.id]); });
    EQUIP_SLOTS.forEach(sl=>{ const it=h.equip[sl.id]; if(it&&!canUse(it,h.cls)&&this.tryGive(it)){ h.equip[sl.id]=null; applyStats(it,-1); } });
    if(legacy) legacy.forEach(it=>{ if(!it) return; const n=this.normItem(it); while(!this.tryGive(n)){ h.bags.push({name:'Zapasowa Torba',size:8,items:new Array(8).fill(null)}); } });
  }
  tryGive(item){
    for(const b of S.hero.bags){ for(let i=0;i<b.items.length;i++){ if(!b.items[i]){ b.items[i]=item; return true; } } }
    return false;
  }
  giveItem(item){
    if(this.tryGive(item)) return true;
    if(world&&world.def&&player){
      world.groundItems.push({x:Math.round(player.x),y:Math.round(player.y),item:item,id:'drop_'+Date.now()+'_'+Math.random()});
      toast('Torby pełne — '+item.name+' upadł na ziemię.');
    }
    return false;
  }
  addBag(name,size){
    if(S.hero.bags.length>=MAX_BAGS) return false;
    S.hero.bags.push({name:name+' '+(S.hero.bags.length+1),size:size,items:new Array(size).fill(null)});
    return true;
  }
  findPotion(){
    for(const b of S.hero.bags){ for(let i=0;i<b.items.length;i++){ const it=b.items[i]; if(it&&it.heal) return {bag:b,i:i,item:it}; } }
    return null;
  }
  hasPotion(){ return !!this.findPotion(); }
  consumePotion(ref){ ref.bag.items[ref.i]=null; }

  targetSlotFor(item,want){
    const eq=S.hero.equip;
    if(!canUse(item)||!lvlOk(item)) return null;
    if(item.slot==='ring'){
      if(want==='ring1'||want==='ring2') return want;
      return !eq.ring1?'ring1':(!eq.ring2?'ring2':'ring1');
    }
    if(want && want!==item.slot) return null;
    return EQUIP_SLOTS.some(s=>s.id===item.slot)?item.slot:null;
  }
  equipFromBag(bi,si,want){
    const bag=S.hero.bags[bi]; const item=bag&&bag.items[si]; if(!item) return;
    const slot=this.targetSlotFor(item,want);
    if(!slot){ toast(!canUse(item)?'Ten przedmiot jest dla klasy: '+itemCls(item)+'.':(!lvlOk(item)?'Wymagany poziom: '+reqLvl(item)+'.':'Tego przedmiotu nie można założyć.')); return; }
    const old=S.hero.equip[slot];
    S.hero.equip[slot]=item; bag.items[si]=old||null;
    applyStats(old,-1); applyStats(item,+1);
    invSel={type:'eq',slot:slot};
    toast('Założono: '+item.name);
    this.afterInvChange();
  }
  unequip(slot,bi,si){
    const item=S.hero.equip[slot]; if(!item) return;
    let placed=false;
    if(bi!=null && S.hero.bags[bi] && !S.hero.bags[bi].items[si]){ S.hero.bags[bi].items[si]=item; placed=true; }
    else placed=this.tryGive(item);
    if(!placed){ toast('Brak wolnego miejsca w torbach!'); return; }
    S.hero.equip[slot]=null; applyStats(item,-1);
    invSel=null; toast('Zdjęto: '+item.name);
    this.afterInvChange();
  }
  useBagItem(bi,si){
    const bag=S.hero.bags[bi]; const it=bag.items[si]; if(!it||!it.heal) return;
    S.hero.hp=Math.min(S.hero.maxHp,S.hero.hp+it.heal); bag.items[si]=null; invSel=null;
    toast('Odzyskano '+it.heal+' HP'); this.afterInvChange();
  }
  async dropBagItem(bi,si){
    const bag=S.hero.bags[bi]; const it=bag.items[si]; if(!it) return;
    if(netSrv()){
      try{ await netSaveNow(); await api('/api/shop/drop','POST',{charId:NET.charId,bag:bi,slot:si}); }
      catch(e){ toast(e.message||'Nie udało się wyrzucić przedmiotu.'); return; }
    }
    if(bag.items[si]!==it) return;
    bag.items[si]=null; invSel=null;
    world.groundItems.push({x:Math.round(player.x),y:Math.round(player.y),item:it,id:'drop_'+Date.now()+'_'+Math.random()});
    toast('Wyrzucono: '+it.name); this.afterInvChange();
  }
  sortBag(bi){
    const bag=S.hero.bags[bi]; const order={legendary:-1,epic:0,rare:1,common:2,potion:3};
    const items=bag.items.filter(Boolean).sort((a,b)=>(order[a.rarity]-order[b.rarity])||String(a.slot).localeCompare(String(b.slot))||a.name.localeCompare(b.name));
    bag.items=items.concat(new Array(bag.size-items.length).fill(null)); invSel=null; this.afterInvChange();
  }
  afterInvChange(){ save(); renderTopHud(); renderWorldInventory(); }
}
const INVENTORY=new Inventory();
// opakowania używane w pozostałych plikach
function normItem(it){ return INVENTORY.normItem(it); }
function ensureInventory(){ return INVENTORY.ensureInventory(); }
function tryGive(item){ return INVENTORY.tryGive(item); }
function giveItem(item){ return INVENTORY.giveItem(item); }
function addBag(name,size){ return INVENTORY.addBag(name,size); }
function findPotion(){ return INVENTORY.findPotion(); }
function hasPotion(){ return INVENTORY.hasPotion(); }
function consumePotion(ref){ return INVENTORY.consumePotion(ref); }
function targetSlotFor(item,want){ return INVENTORY.targetSlotFor(item,want); }
function equipFromBag(bi,si,want){ return INVENTORY.equipFromBag(bi,si,want); }
function unequip(slot,bi,si){ return INVENTORY.unequip(slot,bi,si); }
function useBagItem(bi,si){ return INVENTORY.useBagItem(bi,si); }
async function dropBagItem(bi,si){ return INVENTORY.dropBagItem(bi,si); }
function sortBag(bi){ return INVENTORY.sortBag(bi); }
function afterInvChange(){ return INVENTORY.afterInvChange(); }

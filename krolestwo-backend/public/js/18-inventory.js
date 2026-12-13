/* ============================================================
   INVENTORY: bags + equipment paper-doll
   ============================================================ */
const EQUIP_SLOTS=[
  {id:'head',label:'Hełm'},{id:'amulet',label:'Amulet'},{id:'cloak',label:'Płaszcz'},{id:'chest',label:'Zbroja'},
  {id:'weapon',label:'Broń'},{id:'ring1',label:'Pierścień'},{id:'ring2',label:'Pierścień'},{id:'boots',label:'Buty'},
];
const SLOT_LABEL={weapon:'Broń',chest:'Zbroja',head:'Hełm',boots:'Buty',cloak:'Płaszcz',amulet:'Amulet',ring:'Pierścień',consumable:'Mikstura',bag:'Torba'};
const RARITY_PL={common:'Zwykły',rare:'Rzadki',epic:'Epicki',legendary:'Legendarny',potion:'Mikstura'};
const RARITY_COL={common:'#b4b8be',rare:'#7fa8e8',epic:'#c47fe8',legendary:'#ff9a3a',potion:'#7fc48a'};
const MAX_BAGS=5;
let invSel=null, invBag=0;

function normItem(it){
  const base=itemById(it.id)||{};
  const n={...base,...it};
  if(!n.slot){ n.slot=n.heal?'consumable':(n.atk&&!n.def?'weapon':(n.def&&!n.atk?'chest':'amulet')); }
  return n;
}
function ensureInventory(){
  const h=S&&S.hero; if(!h) return;
  if(!h.bags) h.bags=[{name:'Plecak',size:12,items:[]},{name:'Mała Torba',size:6,items:[]}];
  h.bags.forEach(b=>{ while(b.items.length<b.size) b.items.push(null); });
  if(!h.equip) h.equip={};
  EQUIP_SLOTS.forEach(sl=>{ if(!(sl.id in h.equip)) h.equip[sl.id]=null; });
  const legacy=h.inventory; delete h.inventory;
  h.bags.forEach(b=>b.items.forEach((it,i)=>{ if(it) b.items[i]=normItem(it); }));
  EQUIP_SLOTS.forEach(sl=>{ if(h.equip[sl.id]) h.equip[sl.id]=normItem(h.equip[sl.id]); });
  EQUIP_SLOTS.forEach(sl=>{ const it=h.equip[sl.id]; if(it&&!canUse(it,h.cls)&&tryGive(it)){ h.equip[sl.id]=null; applyStats(it,-1); } });
  if(legacy) legacy.forEach(it=>{ if(!it) return; const n=normItem(it); while(!tryGive(n)){ h.bags.push({name:'Zapasowa Torba',size:8,items:new Array(8).fill(null)}); } });
}
function tryGive(item){
  for(const b of S.hero.bags){ for(let i=0;i<b.items.length;i++){ if(!b.items[i]){ b.items[i]=item; return true; } } }
  return false;
}
function giveItem(item){
  if(tryGive(item)) return true;
  if(world&&world.def&&player){
    world.groundItems.push({x:Math.round(player.x),y:Math.round(player.y),item:item,id:'drop_'+Date.now()+'_'+Math.random()});
    toast('Torby pełne — '+item.name+' upadł na ziemię.');
  }
  return false;
}
function addBag(name,size){
  if(S.hero.bags.length>=MAX_BAGS) return false;
  S.hero.bags.push({name:name+' '+(S.hero.bags.length+1),size:size,items:new Array(size).fill(null)});
  return true;
}
function findPotion(){
  for(const b of S.hero.bags){ for(let i=0;i<b.items.length;i++){ const it=b.items[i]; if(it&&it.heal) return {bag:b,i:i,item:it}; } }
  return null;
}
function hasPotion(){ return !!findPotion(); }
function consumePotion(ref){ ref.bag.items[ref.i]=null; }

function targetSlotFor(item,want){
  const eq=S.hero.equip;
  if(!canUse(item)||!lvlOk(item)) return null;
  if(item.slot==='ring'){
    if(want==='ring1'||want==='ring2') return want;
    return !eq.ring1?'ring1':(!eq.ring2?'ring2':'ring1');
  }
  if(want && want!==item.slot) return null;
  return EQUIP_SLOTS.some(s=>s.id===item.slot)?item.slot:null;
}
function equipFromBag(bi,si,want){
  const bag=S.hero.bags[bi]; const item=bag&&bag.items[si]; if(!item) return;
  const slot=targetSlotFor(item,want);
  if(!slot){ toast(!canUse(item)?'Ten przedmiot jest dla klasy: '+itemCls(item)+'.':(!lvlOk(item)?'Wymagany poziom: '+reqLvl(item)+'.':'Tego przedmiotu nie można założyć.')); return; }
  const old=S.hero.equip[slot];
  S.hero.equip[slot]=item; bag.items[si]=old||null;
  applyStats(old,-1); applyStats(item,+1);
  invSel={type:'eq',slot:slot};
  toast('Założono: '+item.name);
  afterInvChange();
}
function unequip(slot,bi,si){
  const item=S.hero.equip[slot]; if(!item) return;
  let placed=false;
  if(bi!=null && S.hero.bags[bi] && !S.hero.bags[bi].items[si]){ S.hero.bags[bi].items[si]=item; placed=true; }
  else placed=tryGive(item);
  if(!placed){ toast('Brak wolnego miejsca w torbach!'); return; }
  S.hero.equip[slot]=null; applyStats(item,-1);
  invSel=null; toast('Zdjęto: '+item.name);
  afterInvChange();
}
function useBagItem(bi,si){
  const bag=S.hero.bags[bi]; const it=bag.items[si]; if(!it||!it.heal) return;
  S.hero.hp=Math.min(S.hero.maxHp,S.hero.hp+it.heal); bag.items[si]=null; invSel=null;
  toast('Odzyskano '+it.heal+' HP'); afterInvChange();
}
async function dropBagItem(bi,si){
  const bag=S.hero.bags[bi]; const it=bag.items[si]; if(!it) return;
  if(netSrv()){
    try{ await netSaveNow(); await api('/api/shop/drop','POST',{charId:NET.charId,bag:bi,slot:si}); }
    catch(e){ toast(e.message||'Nie udało się wyrzucić przedmiotu.'); return; }
  }
  if(bag.items[si]!==it) return;
  bag.items[si]=null; invSel=null;
  world.groundItems.push({x:Math.round(player.x),y:Math.round(player.y),item:it,id:'drop_'+Date.now()+'_'+Math.random()});
  toast('Wyrzucono: '+it.name); afterInvChange();
}
function sortBag(bi){
  const bag=S.hero.bags[bi]; const order={legendary:-1,epic:0,rare:1,common:2,potion:3};
  const items=bag.items.filter(Boolean).sort((a,b)=>(order[a.rarity]-order[b.rarity])||String(a.slot).localeCompare(String(b.slot))||a.name.localeCompare(b.name));
  bag.items=items.concat(new Array(bag.size-items.length).fill(null)); invSel=null; afterInvChange();
}
function afterInvChange(){ save(); renderTopHud(); renderWorldInventory(); }

/* ---- procedural item icons ---- */
const ICON_CACHE={};
function shade2(c){ return typeof shade==='function'?shade(c,-.25):c; }
function itemIcon(it){
  const key=(it.id||'')+'|'+(it.slot||'x')+'|'+it.rarity+'|'+(it.heal||0)+'|'+(it.bag||0)+'|'+(itemCls(it)||'');
  if(ICON_CACHE[key]) return ICON_CACHE[key];
  const N=64, c=mkCanvas(N,N), g=c.getContext('2d');
  const ic=itemCls(it), slot=it.slot, rar=it.rarity, T=({common:1,rare:2,epic:3,legendary:3})[rar]||1;
  let hh=0; const sid=String(it.id||slot); for(let i=0;i<sid.length;i++) hh=(hh*31+sid.charCodeAt(i))|0; hh=Math.abs(hh);
  const PAL={common:{metal:'#a9afb8',hi:'#eef1f5',lo:'#5d6370',gem:['#9ad0ff','#a8e6a0','#ffd28a']},
             rare:{metal:'#6ea4f2',hi:'#d6e8ff',lo:'#27509a',gem:['#4aa8ff','#4ad6c0','#7a8cff']},
             epic:{metal:'#c27dee',hi:'#f6dcff',lo:'#5e2a8c',gem:['#ff6ad0','#ff8a5a','#b46aff']},
             legendary:{metal:'#f2a53a',hi:'#fff1c4',lo:'#8a4a08',gem:['#ffd060','#ff7a3a','#fff4c0']},
             potion:{metal:'#7fc48a',hi:'#dfffe6',lo:'#2f6a3a',gem:['#7fe89a']}}[rar]||{metal:'#bbb',hi:'#fff',lo:'#666',gem:['#fff']};
  const gemc=PAL.gem[hh%PAL.gem.length], ol='#17111f', gold='#d6a92c', goldHi='#ffe08a', goldLo='#8a6414';
  const cloth=({Mag:{common:'#6a58b0',rare:'#4a6ad0',epic:'#a05ad8'},'Łotr':{common:'#7a5a3a',rare:'#3f8a5a',epic:'#8a4aa0'}}[ic]||{})[rar]||PAL.metal;
  const lg=(x0,y0,x1,y1,st)=>{ const gr=g.createLinearGradient(x0,y0,x1,y1); st.forEach(s=>gr.addColorStop(s[0],s[1])); return gr; };
  const metalG=(x0,y0,x1,y1)=>lg(x0,y0,x1,y1,[[0,PAL.hi],[.4,PAL.metal],[1,PAL.lo]]);
  const clothG=(x0,y0,x1,y1,b)=>lg(x0,y0,x1,y1,[[0,shade(b,.35)],[.5,b],[1,shade(b,-.4)]]);
  const goldG=(x0,y0,x1,y1)=>lg(x0,y0,x1,y1,[[0,goldHi],[.5,gold],[1,goldLo]]);
  const path=(fn,fill,lw)=>{ g.beginPath(); fn(); if(fill){ g.fillStyle=fill; g.fill(); } if(lw!==0){ g.lineWidth=lw||2; g.strokeStyle=ol; g.lineJoin='round'; g.lineCap='round'; g.stroke(); } };
  const poly=(pts,fill,lw)=>path(()=>{ pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); },fill,lw);
  const circ=(x,y,r,fill,lw)=>path(()=>g.arc(x,y,r,0,7),fill,lw);
  const line=(x0,y0,x1,y1,col,w,a)=>{ g.save(); g.globalAlpha=a==null?1:a; g.strokeStyle=col; g.lineWidth=w; g.lineCap='round'; g.beginPath(); g.moveTo(x0,y0); g.lineTo(x1,y1); g.stroke(); g.restore(); };
  const rot=(cx,cy,deg,fn)=>{ g.save(); g.translate(cx,cy); g.rotate(deg*Math.PI/180); fn(); g.restore(); };
  const glow=(col,b,fn)=>{ g.save(); g.shadowColor=col; g.shadowBlur=b; fn(); g.restore(); };
  const gem=(x,y,r)=>{ glow(gemc,r*2.4,()=>poly([[x,y-r*1.1],[x+r*.9,y],[x,y+r*1.1],[x-r*.9,y]],gemc,1.6)); poly([[x,y-r*.9],[x+r*.35,y-r*.15],[x-r*.55,y-r*.1]],'rgba(255,255,255,.75)',0); };
  const star=(x,y,r,col)=>{ g.save(); g.fillStyle=col; g.beginPath(); g.moveTo(x,y-r); g.quadraticCurveTo(x,y,x+r,y); g.quadraticCurveTo(x,y,x,y+r); g.quadraticCurveTo(x,y,x-r,y); g.quadraticCurveTo(x,y,x,y-r); g.fill(); g.restore(); };
  // cień pod przedmiotem
  g.fillStyle='rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(32,58,17,3.2,0,0,7); g.fill();

  if(slot==='weapon'){
    if(ic==='Mag'){ // laska
      rot(32,34,40,()=>{
        const wood=['#7a5632','#6a4a2c','#5a3a22'][T-1];
        path(()=>g.rect(-2.4,-14,4.8,44),lg(-2.4,0,2.4,0,[[0,shade(wood,.3)],[.5,wood],[1,shade(wood,-.45)]]),2);
        for(let k=0;k<3;k++) line(-2.4,-4+k*8,2.4,-1+k*8,'rgba(0,0,0,.35)',1.3);
        path(()=>g.rect(-3.2,22,6.4,3),goldG(-3,0,3,0),1.4);
        if(T===1){ path(()=>{ g.moveTo(-2.4,-14); g.quadraticCurveTo(-9,-20,-4,-27); g.moveTo(2.4,-14); g.quadraticCurveTo(9,-20,4,-27); },null,3.4); path(()=>{ g.moveTo(-2.4,-14); g.quadraticCurveTo(-9,-20,-4,-27); g.moveTo(2.4,-14); g.quadraticCurveTo(9,-20,4,-27); },null,0); g.strokeStyle=wood; g.lineWidth=2; g.stroke();
          glow(gemc,8,()=>poly([[0,-30],[4,-22],[0,-15],[-4,-22]],gemc,1.5)); }
        else if(T===2){ poly([[-6,-12],[-3,-17],[0,-12]],metalG(-6,-17,6,-12),1.5); poly([[6,-12],[3,-17],[0,-12]],metalG(-6,-17,6,-12),1.5);
          path(()=>{ g.moveTo(-7,-14); g.quadraticCurveTo(-9,-26,-2,-30); g.moveTo(7,-14); g.quadraticCurveTo(9,-26,2,-30); },null,2.6); g.strokeStyle=PAL.metal; g.lineWidth=2.4; g.stroke();
          glow(gemc,12,()=>poly([[0,-35],[6,-25],[0,-15],[-6,-25]],gemc,1.6)); poly([[0,-33],[2,-27],[-3,-26]],'rgba(255,255,255,.6)',0); }
        else { path(()=>{ g.moveTo(-8,-12); g.quadraticCurveTo(-13,-26,-6,-33); g.moveTo(8,-12); g.quadraticCurveTo(13,-26,6,-33); },null,3); g.strokeStyle=goldG(-8,-30,8,-12); g.lineWidth=2.6; g.stroke();
          glow(gemc,18,()=>{ circ(0,-24,8.5,lg(-8,-32,8,-16,[[0,'#fff'],[.35,gemc],[1,shade(gemc,-.5)]]),1.6); });
          g.save(); g.strokeStyle=goldHi; g.lineWidth=1.4; g.beginPath(); g.ellipse(0,-24,12.5,3.8,-.5,0,7); g.stroke(); g.restore();
          circ(-3,-27,2.2,'rgba(255,255,255,.8)',0); star(11,-35,3,'#fff'); star(-12,-14,2.4,gemc); }
      });
    } else if(ic==='Łotr'){ // sztylet
      rot(32,33,42,()=>{
        const bl=['#b9bec7','#cfe0ff','#3d3550'][T-1];
        path(()=>{ g.moveTo(0,-27); g.quadraticCurveTo(8,-14,4.6,3); g.lineTo(-4.6,3); g.quadraticCurveTo(-5.5,-14,0,-27); },T===3?lg(-5,0,5,0,[[0,'#6a5a8a'],[.5,'#3d3550'],[1,'#1f1a2e']]):lg(-5,0,5,0,[[0,'#f5f8fb'],[.45,bl],[1,'#6a7080']]),2);
        line(0,-22,0,1,T===3?'rgba(255,255,255,.18)':'rgba(255,255,255,.6)',1.3);
        if(T>=2) for(let k=0;k<4;k++){ poly([[4.4,-9+k*3.4],[7.2,-7.4+k*3.4],[4.6,-6+k*3.4]],PAL.metal,0); }
        if(T===3){ glow(gemc,10,()=>{ g.strokeStyle=gemc; g.lineWidth=1.7; g.beginPath(); g.moveTo(0,-27); g.quadraticCurveTo(8,-14,4.6,3); g.stroke(); }); }
        path(()=>g.rect(-8,3,16,3.6),goldG(-8,0,8,0),1.6);
        path(()=>g.rect(-2.3,6.6,4.6,12),lg(-2.3,0,2.3,0,[[0,'#7a5232'],[1,'#2e1c10']]),1.6);
        for(let k=0;k<3;k++) line(-2.3,8+k*3.4,2.3,10+k*3.4,'rgba(0,0,0,.45)',1.2);
        if(T>=2) gem(0,24,3); else circ(0,22,3,goldG(-3,19,3,25),1.6);
      });
    } else { // miecz
      rot(32,33,45,()=>{
        const w=[3.4,4.6,5.6][T-1], top=-30, base=6;
        glow(T===3?gemc:'rgba(0,0,0,0)',T===3?10:0,()=>poly([[0,top],[w,top+7],[w,base],[-w,base],[-w,top+7]],metalG(-w,0,w,0),2));
        line(0,top+9,0,base-1,PAL.lo,1.8,.55); line(-w*.55,top+9,-w*.55,base-1,'#fff',1,.7);
        if(T===3){ for(let k=0;k<4;k++) glow(gemc,6,()=>line(-1.6,top+13+k*5,1.6,top+13+k*5,gemc,1.4)); }
        if(T===1) path(()=>g.rect(-9,base,18,4),goldG(-9,0,9,0),1.6);
        else if(T===2) poly([[-12,base+1],[-6,base-2],[6,base-2],[12,base+1],[8,base+4],[-8,base+4]],goldG(-12,0,12,0),1.6);
        else poly([[-15,base-6],[-9,base-1],[-5,base-3],[5,base-3],[9,base-1],[15,base-6],[12,base+3],[6,base+4],[-6,base+4],[-12,base+3]],goldG(-15,0,15,0),1.6);
        path(()=>g.rect(-2.6,base+4,5.2,13),lg(-2.6,0,2.6,0,[[0,'#8a5a30'],[.5,'#6a4222'],[1,'#2e1c10']]),1.6);
        for(let k=0;k<4;k++) line(-2.6,base+6+k*3.2,2.6,base+8+k*3.2,'rgba(0,0,0,.45)',1.2);
        if(T>=2) gem(0,base+4,2.8);
        circ(0,base+20,3.8,goldG(-4,base+16,4,base+24),1.6); if(T===3) circ(0,base+20,1.4,gemc,0);
      });
    }
  } else if(slot==='chest'){
    if(ic==='Mag'){ // szata
      path(()=>{ g.moveTo(24,9); g.lineTo(32,13); g.lineTo(40,9); g.lineTo(47,16); g.lineTo(42,23); g.lineTo(51,57); g.lineTo(13,57); g.lineTo(22,23); g.lineTo(17,16); g.closePath(); },clothG(14,8,50,58,cloth),2);
      path(()=>{ g.moveTo(24,9); g.lineTo(32,22); g.lineTo(40,9); g.lineTo(34,8); g.lineTo(32,12); g.lineTo(30,8); g.closePath(); },shade(cloth,-.5),1.6);
      line(32,22,32,56,'rgba(0,0,0,.28)',1.4); line(24,30,20,56,'rgba(255,255,255,.14)',1.6); line(40,30,44,56,'rgba(0,0,0,.2)',1.6);
      path(()=>g.rect(20.5,33,23,4.2),goldG(20,0,44,0),1.5); if(T>=2) gem(32,35,2.6); else circ(32,35,1.8,goldHi,0);
      path(()=>{ g.moveTo(13,57); g.lineTo(51,57); g.lineTo(50,52); g.lineTo(14,52); g.closePath(); },goldG(13,0,51,0),1.5);
      if(T>=2){ star(24,44,3,gemc); star(40,42,2.6,gemc); } if(T===3){ star(32,48,3.4,'#fff'); star(19,27,2.2,gemc); star(45,27,2.2,gemc); }
    } else if(ic==='Łotr'){ // skórznia
      path(()=>{ g.moveTo(19,11); g.lineTo(27,9); g.lineTo(32,17); g.lineTo(37,9); g.lineTo(45,11); g.lineTo(52,20); g.lineTo(46,27); g.lineTo(46,54); g.lineTo(18,54); g.lineTo(18,27); g.lineTo(12,20); g.closePath(); },clothG(12,9,52,54,cloth),2);
      path(()=>{ g.moveTo(27,9); g.lineTo(32,17); g.lineTo(37,9); g.lineTo(32,12); g.closePath(); },'#120d18',1.2);
      line(24,16,40,40,shade(cloth,-.55),2.4); line(40,16,24,40,shade(cloth,-.55),2.4); circ(32,28,2.2,gold,1.2);
      path(()=>g.rect(18,42,28,5),'#2a1a10',1.6); path(()=>g.rect(29.5,41.5,5,6),goldG(29,0,35,0),1.2);
      for(let k=0;k<5;k++){ line(20+k*6,48.5,22+k*6,51.5,'rgba(255,255,255,.22)',1); }
      path(()=>{ g.ellipse(15,19,5.5,3.6,-.6,0,7); },shade(cloth,-.25),1.6); path(()=>{ g.ellipse(49,19,5.5,3.6,.6,0,7); },shade(cloth,-.25),1.6);
      if(T>=2) gem(32,31,2.4);
    } else { // zbroja płytowa / kolczuga
      path(()=>{ g.moveTo(20,13); g.lineTo(44,13); g.lineTo(46,22); g.lineTo(45,34); g.lineTo(44,36); g.lineTo(44,53); g.lineTo(20,53); g.lineTo(20,36); g.lineTo(19,34); g.lineTo(18,22); g.closePath(); },metalG(18,12,46,54),2);
      if(T===1){ g.save(); g.clip(); g.strokeStyle='rgba(0,0,0,.32)'; g.lineWidth=1; for(let yy=16;yy<54;yy+=4){ for(let xx=(yy/4%2?20:22);xx<46;xx+=4){ g.beginPath(); g.arc(xx,yy,1.9,0,Math.PI); g.stroke(); } } g.restore(); }
      else { line(21,26,43,26,PAL.lo,1.5,.7); line(21,34,43,34,PAL.lo,1.5,.7); line(32,14,32,52,PAL.lo,1.6,.6); line(26,16,26,50,'#fff',1.2,.35); }
      path(()=>{ g.ellipse(14,19,8,6.4,-.3,0,7); },metalG(6,14,22,26),2); path(()=>{ g.ellipse(50,19,8,6.4,.3,0,7); },metalG(42,14,58,26),2);
      path(()=>{ g.moveTo(26,13); g.quadraticCurveTo(32,21,38,13); },null,0); g.strokeStyle=ol; g.lineWidth=2.4; g.stroke();
      path(()=>g.rect(20,43,24,5),'#3a2614',1.6); path(()=>g.rect(29,42.4,6,6.2),goldG(29,0,35,0),1.2);
      if(T>=2){ gem(32,30,3); line(20,13,44,13,goldHi,1.4); } if(T===3){ for(const x of[15,49]) glow(gemc,6,()=>circ(x,19,1.7,gemc,0)); }
    }
  } else if(slot==='head'){
    if(ic==='Mag'){ // kapelusz
      path(()=>{ g.moveTo(15,46); g.lineTo(26,22); g.quadraticCurveTo(30,9,43,6); g.quadraticCurveTo(38,14,40,23); g.lineTo(49,46); g.closePath(); },clothG(14,6,50,46,cloth),2);
      path(()=>{ g.ellipse(32,47,22,6,0,0,7); },clothG(10,40,54,54,shade(cloth,-.1)),2);
      path(()=>{ g.moveTo(17.5,41); g.quadraticCurveTo(32,48,46.5,41); g.lineTo(47,46); g.quadraticCurveTo(32,53,17,46); g.closePath(); },goldG(17,0,47,0),1.5);
      if(T>=2) gem(32,45,3); if(T>=2) star(30,28,3.4,gemc); if(T===3){ star(36,18,2.6,'#fff'); star(24,36,2.2,gemc); glow('#fff',6,()=>circ(43,7,2,'#fff',0)); }
    } else if(ic==='Łotr'){ // kaptur / maska
      path(()=>{ g.moveTo(10,55); g.quadraticCurveTo(7,13,32,8); g.quadraticCurveTo(57,13,54,55); g.lineTo(45,47); g.quadraticCurveTo(32,30,19,47); g.closePath(); },clothG(8,8,56,56,cloth),2);
      path(()=>{ g.ellipse(32,36,9.5,12,0,0,7); },'#0f0a16',1.6);
      line(19,47,14,54,'rgba(255,255,255,.16)',1.6);
      if(T>=2){ path(()=>{ g.moveTo(22,40); g.lineTo(42,40); g.lineTo(38,50); g.lineTo(26,50); g.closePath(); },shade(cloth,-.55),1.6);
        glow(gemc,8,()=>{ poly([[25,31],[30,33],[25,35]],gemc,0); poly([[39,31],[34,33],[39,35]],gemc,0); }); }
      else { circ(28,33,1.4,'#c8c0d8',0); circ(36,33,1.4,'#c8c0d8',0); }
      if(T===3){ poly([[32,9],[35,16],[29,16]],gemc,0); }
    } else { // hełm
      path(()=>{ g.moveTo(14,47); g.lineTo(14,29); g.quadraticCurveTo(14,10,32,10); g.quadraticCurveTo(50,10,50,29); g.lineTo(50,47); g.lineTo(42,47); g.lineTo(42,38); g.lineTo(22,38); g.lineTo(22,47); g.closePath(); },metalG(12,10,52,48),2);
      path(()=>g.rect(21,28,22,5.5),'#120d18',1.4); path(()=>g.rect(29.6,22,4.8,19),metalG(29,0,35,0),1.4);
      path(()=>g.rect(13,38.5,38,4),goldG(13,0,51,0),1.4); line(22,14,18,30,'#fff',1.6,.45);
      if(T>=2){ path(()=>{ g.moveTo(26,12); g.quadraticCurveTo(30,-2,46,3); g.quadraticCurveTo(38,5,36,12); g.closePath(); },clothG(26,0,46,12,'#b02c3c'),1.6); }
      if(T===3){ poly([[13,30],[7,20],[11,32]],goldG(7,0,13,0),1.4); poly([[51,30],[57,20],[53,32]],goldG(51,0,57,0),1.4); gem(32,15,2.6); }
      else if(T===2) gem(32,15,2.2);
    }
  } else if(slot==='boots'){
    const body=ic==='Mag'?cloth:(ic==='Łotr'?cloth:null);
    const shape=()=>{ g.moveTo(21,9); g.lineTo(40,9); g.lineTo(40,40); g.lineTo(55,46); g.lineTo(55,56); g.lineTo(17,56); g.lineTo(21,40); g.closePath(); };
    if(ic==='Mag'){
      path(()=>{ g.moveTo(22,9); g.lineTo(40,9); g.lineTo(40,38); g.quadraticCurveTo(52,40,58,36); g.quadraticCurveTo(60,44,52,52); g.lineTo(52,56); g.lineTo(18,56); g.lineTo(22,40); g.closePath(); },clothG(16,8,58,56,cloth),2);
      path(()=>g.rect(21,9,19,5),goldG(21,0,40,0),1.5); line(22,50,52,50,'rgba(0,0,0,.35)',2); star(31,28,T>=2?3.4:2.4,T>=2?gemc:goldHi); if(T>=2) circ(58,36,1.8,goldHi,1);
    } else if(ic==='Łotr'){
      path(shape,clothG(16,8,56,56,cloth),2);
      path(()=>{ g.moveTo(19,9); g.lineTo(42,9); g.lineTo(42,19); g.lineTo(19,19); g.closePath(); },shade(cloth,.3),1.6);
      line(21,28,40,28,'#2a1a10',3); path(()=>g.rect(28.5,25.5,5,5),goldG(28,0,34,0),1.2); line(21,35,40,35,'#2a1a10',3);
      path(()=>g.rect(17,53,38,3.4),'#1c1410',1.4); if(T>=2) gem(30,14,2);
    } else {
      path(shape,metalG(16,8,56,56),2);
      path(()=>g.rect(19,9,23,6),goldG(19,0,42,0),1.5);
      line(21,24,40,24,PAL.lo,1.6,.6); line(21,31,40,31,PAL.lo,1.6,.6); line(26,12,24,44,'#fff',1.4,.35);
      path(()=>{ g.moveTo(40,42); g.lineTo(54,48); g.lineTo(54,52); g.lineTo(40,48); g.closePath(); },shade(PAL.metal,-.25),1.2);
      path(()=>g.rect(17,53,38,3.4),'#1c1410',1.4); if(T>=2) gem(30,19,2.2);
    }
  } else if(slot==='cloak'){
    const col=rar==='epic'?'#7a2a9a':(rar==='rare'?'#2a4a9a':'#5a2a2a');
    path(()=>{ g.moveTo(21,9); g.lineTo(43,9); g.quadraticCurveTo(52,30,57,57); g.quadraticCurveTo(44,50,32,56); g.quadraticCurveTo(20,50,7,57); g.quadraticCurveTo(12,30,21,9); g.closePath(); },clothG(6,8,58,58,col),2);
    path(()=>{ g.moveTo(26,10); g.quadraticCurveTo(30,34,24,53); g.quadraticCurveTo(32,52,32,54); g.quadraticCurveTo(34,34,38,10); g.closePath(); },'rgba(0,0,0,.22)',0);
    line(32,14,32,52,'rgba(255,255,255,.12)',1.4); path(()=>{ g.moveTo(21,9); g.quadraticCurveTo(32,16,43,9); },null,2.4);
    circ(32,12,3.6,goldG(28,8,36,16),1.5); if(T>=2) circ(32,12,1.5,gemc,0); if(T===3){ star(18,40,2.6,gemc); star(46,36,2.2,gemc); }
  } else if(slot==='amulet'){
    g.strokeStyle=goldHi; g.lineWidth=2; g.beginPath(); g.moveTo(14,7); g.quadraticCurveTo(32,44,50,7); g.stroke(); g.strokeStyle=goldLo; g.lineWidth=.9; g.beginPath(); g.moveTo(14,7); g.quadraticCurveTo(32,44,50,7); g.stroke();
    poly([[32,32],[42,42],[32,57],[22,42]],goldG(22,32,42,57),2);
    glow(gemc,12,()=>poly([[32,36],[38.5,43],[32,53],[25.5,43]],gemc,1.4)); poly([[32,37],[35,42],[29,43]],'rgba(255,255,255,.65)',0);
    if(T===3){ star(46,38,3,gemc); star(18,46,2.4,gemc); }
  } else if(slot==='ring'){
    g.save(); g.lineWidth=7; g.strokeStyle=ol; g.beginPath(); g.ellipse(32,38,14,13,0,0,7); g.stroke(); g.lineWidth=4.2; g.strokeStyle=goldG(18,25,46,51); g.beginPath(); g.ellipse(32,38,14,13,0,0,7); g.stroke(); g.restore();
    line(22,31,28,27,'rgba(255,255,255,.6)',1.4);
    poly([[32,10],[41,18],[32,28],[23,18]],metalG(23,10,41,28),2); glow(gemc,12,()=>poly([[32,13],[38,19],[32,26],[26,19]],gemc,1.3)); poly([[32,14],[35,18],[29,19]],'rgba(255,255,255,.7)',0);
    if(T===3){ gem(18,30,2.2); gem(46,30,2.2); }
  } else if(slot==='consumable'){
    const big=(it.heal||0)>=60, liquid=big?'#e83a8a':'#e0504a', liqHi=big?'#ff8ac0':'#ff9a8a';
    glow(liquid,10,()=>circ(32,38,15,'rgba(200,225,240,.28)',0));
    path(()=>{ g.moveTo(26,12); g.lineTo(38,12); g.lineTo(38,24); g.quadraticCurveTo(50,27,49,40); g.quadraticCurveTo(48,54,32,54); g.quadraticCurveTo(16,54,15,40); g.quadraticCurveTo(14,27,26,24); g.closePath(); },'rgba(200,225,240,.22)',2);
    g.save(); g.beginPath(); g.moveTo(26,12); g.lineTo(38,12); g.lineTo(38,24); g.quadraticCurveTo(50,27,49,40); g.quadraticCurveTo(48,54,32,54); g.quadraticCurveTo(16,54,15,40); g.quadraticCurveTo(14,27,26,24); g.closePath(); g.clip();
    g.fillStyle=lg(0,30,0,56,[[0,liqHi],[.35,liquid],[1,shade(liquid,-.5)]]); g.fillRect(10,big?28:33,46,30); g.fillStyle='rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(32,big?28:33,16,2.4,0,0,7); g.fill(); g.restore();
    path(()=>g.rect(26,7,12,6),lg(26,0,38,0,[[0,'#a07a4a'],[1,'#5a3a1e']]),1.6); path(()=>g.rect(25,12,14,3),goldG(25,0,39,0),1.2);
    line(21,32,20,44,'rgba(255,255,255,.65)',2.4); circ(36,44,1.6,'rgba(255,255,255,.7)',0); circ(30,48,1.1,'rgba(255,255,255,.6)',0);
  } else if(slot==='bag'){
    path(()=>{ g.moveTo(17,22); g.quadraticCurveTo(32,10,47,22); g.lineTo(54,52); g.quadraticCurveTo(32,60,10,52); g.closePath(); },clothG(8,12,56,58,'#8a5e34'),2);
    path(()=>{ g.moveTo(17,22); g.quadraticCurveTo(32,10,47,22); g.lineTo(48,34); g.quadraticCurveTo(32,42,16,34); g.closePath(); },clothG(8,12,56,40,'#a8723e'),2);
    path(()=>{ g.moveTo(22,15); g.quadraticCurveTo(32,3,42,15); },null,0); g.strokeStyle='#3a2410'; g.lineWidth=3; g.stroke();
    path(()=>g.rect(28,34,8,8),goldG(28,0,36,0),1.5); circ(32,38,1.4,ol,0);
    for(let k=0;k<5;k++) line(14+k*3.4,48+k*.5,16+k*3.4,52,'rgba(0,0,0,.25)',1);
  } else { path(()=>g.rect(16,16,32,32),metalG(16,16,48,48),2); }

  // poświata rzadkości za przedmiotem + iskry dla epików
  g.globalCompositeOperation='destination-over';
  const gc=({common:'rgba(200,200,215,.16)',rare:'rgba(110,170,255,.40)',epic:'rgba(200,110,255,.50)',legendary:'rgba(255,170,60,.60)',potion:'rgba(120,240,150,.32)'})[rar]||'rgba(255,255,255,.15)';
  const gg=g.createRadialGradient(32,34,3,32,34,31); gg.addColorStop(0,gc); gg.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gg; g.fillRect(0,0,N,N);
  g.globalCompositeOperation='source-over';
  if(rar==='epic'||rar==='legendary'){ star(9+hh%6,12,2.6,'rgba(255,255,255,.85)'); star(53-hh%5,16,2,'rgba(255,230,255,.8)'); star(52,50-hh%6,2.2,'rgba(255,255,255,.7)'); }
  return ICON_CACHE[key]=c.toDataURL();
}

/* ---- GUI rendering ---- */
function slotHTMLClass(it){ return it?('slot r-'+(it.rarity||'common')):'slot empty'; }
function renderWorldInventory(){
  ensureInventory();
  const h=S.hero;
  if(invBag>=h.bags.length) invBag=0;
  // --- paper doll
  const doll=document.getElementById('doll'); doll.innerHTML='';
  EQUIP_SLOTS.forEach(sl=>{
    const it=h.equip[sl.id];
    const el=document.createElement('div'); el.className=slotHTMLClass(it); el.style.gridArea=sl.id;
    if(it){ el.innerHTML='<img src="'+itemIcon(it)+'">'; el.title=tooltipOf(it); } else el.textContent=sl.label;
    if(invSel&&invSel.type==='eq'&&invSel.slot===sl.id) el.classList.add('sel');
    el.onclick=()=>{ invSel=it?{type:'eq',slot:sl.id}:null; renderWorldInventory(); };
    el.ondblclick=()=>{ if(it) unequip(sl.id); };
    wireDnD(el,{type:'eq',slot:sl.id},!!it);
    doll.appendChild(el);
  });
  const pv=document.createElement('canvas'); pv.width=54; pv.height=114; doll.appendChild(pv);
  const pg=pv.getContext('2d'); pg.imageSmoothingEnabled=false; pg.clearRect(0,0,54,114);
  drawHumanoid(pg,27,74,{...playerPalette(),dir:'down',frame:0,scale:2.0});
  // --- stats
  document.getElementById('inv-stats').innerHTML=
    '<div class="statline"><span>Poziom</span><b>'+h.lvl+'</b></div>'+
    '<div class="statline"><span>Atak</span><b>'+h.atk+'</b></div>'+
    '<div class="statline"><span>Obrona</span><b>'+h.def+'</b></div>'+
    '<div class="statline"><span>HP</span><b>'+Math.floor(h.hp)+' / '+h.maxHp+'</b></div>'+
    '<div class="statline"><span>Złoto</span><b>'+h.gold+'</b></div>';
  // --- bag tabs
  const tabs=document.getElementById('bag-tabs'); tabs.innerHTML='';
  h.bags.forEach((b,bi)=>{
    const used=b.items.filter(Boolean).length;
    const btn=document.createElement('button'); btn.textContent=b.name+' ('+used+'/'+b.size+')';
    if(bi===invBag) btn.classList.add('active');
    btn.onclick=()=>{ invBag=bi; invSel=null; renderWorldInventory(); };
    wireDropTarget(btn,{type:'tab',bi:bi});
    tabs.appendChild(btn);
  });
  // --- bag grid
  const grid=document.getElementById('bag-grid'); grid.innerHTML='';
  const bag=h.bags[invBag];
  bag.items.forEach((it,si)=>{
    const el=document.createElement('div'); el.className=slotHTMLClass(it);
    if(it){ el.innerHTML='<img src="'+itemIcon(it)+'">'; el.title=tooltipOf(it); }
    if(invSel&&invSel.type==='bag'&&invSel.bi===invBag&&invSel.si===si) el.classList.add('sel');
    el.onclick=()=>{ invSel=it?{type:'bag',bi:invBag,si:si}:null; renderWorldInventory(); };
    el.ondblclick=()=>{ if(!it) return; if(it.heal) useBagItem(invBag,si); else if(it.slot&&it.slot!=='bag') equipFromBag(invBag,si); };
    wireDnD(el,{type:'bag',bi:invBag,si:si},!!it);
    grid.appendChild(el);
  });
  document.getElementById('btn-sort-bag').onclick=()=>sortBag(invBag);
  renderItemDetail();
}
function renderItemDetail(){
  const box=document.getElementById('item-detail'); box.innerHTML='';
  const h=S.hero; let it=null, ctx2=null;
  if(invSel){
    if(invSel.type==='bag'){ it=h.bags[invSel.bi]&&h.bags[invSel.bi].items[invSel.si]; ctx2='bag'; }
    else if(invSel.type==='eq'){ it=h.equip[invSel.slot]; ctx2='eq'; }
  }
  if(!it){ box.innerHTML='<span class="small">Kliknij przedmiot, aby zobaczyć szczegóły. Dwuklik zakłada/zdejmuje, a przeciągnięcie przenosi przedmiot między torbami i slotami ekwipunku.</span>'; return; }
  const col=RARITY_COL[it.rarity]||'#fff';
  let html='<div class="nm" style="color:'+col+'">'+itemName(it)+'</div><div class="small">'+(RARITY_PL[it.rarity]||'')+' • '+(SLOT_LABEL[it.slot]||'')+(itemCls(it)?' • <span style="color:'+(canUse(it)?'#7fc48a':'#e06a6a')+'">'+itemCls(it)+'</span>':'')+'</div><div style="margin:6px 0;">'+itemStatText(it)+'</div>'+affixLines(it)+(reqLvl(it)?'<div class="small" style="color:'+(lvlOk(it)?'#9fd09a':'#e08a8a')+'">Wymagany poziom: '+reqLvl(it)+'</div>':'')+setInfoHTML(it);
  if(ctx2==='bag' && it.slot && it.slot!=='consumable' && it.slot!=='bag'){
    const cmpSlot=targetSlotFor(it);
    const cur=cmpSlot?h.equip[cmpSlot]:null;
    const dA=itemAtk(it)-(cur?itemAtk(cur):0), dD=itemDef(it)-(cur?itemDef(cur):0);
    const fmt=(v,n)=>v===0?'':('<span class="'+(v>0?'up':'down')+'">'+(v>0?'+':'')+v+' '+n+'</span> ');
    if(dA||dD) html+='<div class="small">Po założeniu: '+fmt(dA,'Atak')+fmt(dD,'Obrona')+'</div>';
    else if(cur) html+='<div class="small">Bez zmiany statystyk względem założonego.</div>';
  }
  html+='<div class="row" style="margin-top:8px;">';
  box.innerHTML=html+'</div>';
  const row=box.querySelector('.row');
  const mk=(label,fn)=>{ const b=document.createElement('button'); b.textContent=label; b.onclick=fn; row.appendChild(b); };
  if(ctx2==='bag'){
    if(it.heal) mk('Użyj',()=>useBagItem(invSel.bi,invSel.si));
    else if(it.slot && it.slot!=='bag') mk('Załóż',()=>equipFromBag(invSel.bi,invSel.si));
    mk('Wyrzuć',()=>dropBagItem(invSel.bi,invSel.si));
  } else if(ctx2==='eq'){ mk('Zdejmij',()=>unequip(invSel.slot)); }
}

/* ---- drag & drop (desktop); touch uses click + buttons ---- */
function wireDnD(el,src,draggable){
  if(draggable){
    el.draggable=true;
    el.addEventListener('dragstart',e=>{ e.dataTransfer.setData('text/plain',JSON.stringify(src)); e.dataTransfer.effectAllowed='move'; });
  }
  wireDropTarget(el,src);
}
function wireDropTarget(el,dst){
  el.addEventListener('dragover',e=>{ e.preventDefault(); el.classList.add('over'); });
  el.addEventListener('dragleave',()=>el.classList.remove('over'));
  el.addEventListener('drop',e=>{
    e.preventDefault(); el.classList.remove('over');
    let src; try{ src=JSON.parse(e.dataTransfer.getData('text/plain')); }catch(err){ return; }
    handleInvDrop(src,dst);
  });
}
function handleInvDrop(src,dst){
  const h=S.hero;
  if(src.type==='bag' && dst.type==='eq'){ equipFromBag(src.bi,src.si,dst.slot); return; }
  if(src.type==='bag' && dst.type==='bag'){
    const a=h.bags[src.bi], b=h.bags[dst.bi]; if(!a||!b) return;
    const t=b.items[dst.si]; b.items[dst.si]=a.items[src.si]; a.items[src.si]=t||null; invSel=null; afterInvChange(); return;
  }
  if(src.type==='bag' && dst.type==='tab'){
    const it=h.bags[src.bi].items[src.si]; const tb=h.bags[dst.bi]; const free=tb.items.indexOf(null);
    if(free<0){ toast('Ta torba jest pełna.'); return; }
    tb.items[free]=it; h.bags[src.bi].items[src.si]=null; invSel=null; afterInvChange(); return;
  }
  if(src.type==='eq' && dst.type==='bag'){
    const slotItem=h.equip[src.slot]; const target=h.bags[dst.bi].items[dst.si];
    if(!target){ unequip(src.slot,dst.bi,dst.si); return; }
    if(targetSlotFor(target,src.slot)===src.slot){ // swap with a compatible bag item
      h.bags[dst.bi].items[dst.si]=slotItem; h.equip[src.slot]=target; applyStats(slotItem,-1); applyStats(target,+1); invSel=null; afterInvChange(); return;
    }
    unequip(src.slot); return;
  }
  if(src.type==='eq' && dst.type==='tab'){
    const fi=h.bags[dst.bi].items.indexOf(null);
    if(fi<0){ toast('Ta torba jest pełna.'); return; }
    unequip(src.slot,dst.bi,fi); return;
  }
  if(src.type==='eq' && dst.type==='eq' && src.slot!==dst.slot && src.slot.startsWith('ring') && dst.slot.startsWith('ring')){
    const t=h.equip[dst.slot]; h.equip[dst.slot]=h.equip[src.slot]; h.equip[src.slot]=t; invSel=null; afterInvChange();
  }
}

// Test regresji ekwipunku (przeglądarka). Instrukcja jak w hero-snapshot.js (wzorzec w localStorage: __SNAP_INV).
(function(){
  const H=S.hero, log=[], t0=window.toast; window.toast=(m)=>{ log.push('T:'+m); };
  const keep=JSON.stringify({bags:H.bags,equip:H.equip,cls:H.cls,lvl:H.lvl,atk:H.atk,def:H.def,hp:H.hp,maxHp:H.maxHp,inventory:H.inventory});
  const st=(tag)=>log.push(tag+' '+JSON.stringify({b:H.bags.map(b=>b.items.map(i=>i?i.id+(i.up?'+'+i.up:''):'.').join(',')),e:Object.keys(H.equip).filter(k=>H.equip[k]).map(k=>k+':'+H.equip[k].id),atk:H.atk,def:H.def,sel:invSel&&invSel.slot||null}));
  try{
    H.cls='Wojownik'; H.lvl=40; H.atk=100; H.def=50; H.hp=H.maxHp; delete H.bags; H.equip=undefined; ensureInventory(); st('init');
    ['w5_weapon','w5_chest','m5_weapon','w6_head','w7_weapon','ring1','ring2','ring1'].forEach(id=>{ const b=itemById(id); log.push('give '+id+' '+(b?tryGive({...b}):'brak')); }); st('give');
    equipFromBag(0,0); st('eq-weapon'); equipFromBag(0,1); equipFromBag(0,2); equipFromBag(0,3); equipFromBag(0,4); st('eq-more');
    equipFromBag(0,5); equipFromBag(0,6); equipFromBag(0,7); st('rings');
    unequip('weapon'); st('uneq'); sortBag(0); st('sort');
    log.push('addBag '+addBag('Test',4)+' '+addBag('Test',4)+' '+addBag('Test',4)+' '+addBag('Test',4));
    log.push('findPotion '+(findPotion()?'jest':'brak')+' has '+hasPotion());
    H.bags[1].items[0]={id:'hp_potion_test',name:'Mikstura',rarity:'potion',slot:'consumable',heal:30}; H.hp=10; log.push('findPotion2 '+(findPotion()?'jest':'brak')); useBagItem(1,0); log.push('hp '+H.hp); st('potion');
    const n=H.bags.reduce((a,b)=>a+b.items.length,0); H.bags.forEach(b=>b.items.fill({id:'x',name:'x',rarity:'common',slot:'amulet'})); log.push('pełne tryGive '+tryGive({id:'y',name:'y',slot:'amulet'})+' slots '+n);
  }catch(e){ log.push('BŁĄD '+e.message); }
  window.toast=t0; Object.assign(H,JSON.parse(keep));
  const txt=log.join('\n'), base=localStorage.getItem('__SNAP_INV');
  if(!base){ localStorage.setItem('__SNAP_INV',txt); return 'zapisano wzorzec ('+log.length+' linii)\n'+txt.slice(0,1500); }
  return {identyczne:txt===base, linii:log.length, wzorzec:base.split('\n').length, ...(txt===base?{}:{wynik:txt.slice(0,2500)})};
})()

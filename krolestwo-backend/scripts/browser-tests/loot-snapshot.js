// Test regresji przedmiotów i kowala (przeglądarka). Instrukcja jak w hero-snapshot.js (wzorzec w localStorage: __SNAP_LOOT).
// Losowość jest podmieniona na deterministyczny generator, więc wynik jest powtarzalny.
(function(){
  const H=S.hero, log=[], t0=window.toast, r0=Math.random; window.toast=(m)=>{ log.push('T:'+m); };
  let seed=12345; Math.random=()=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; };
  const keep=JSON.stringify({bags:H.bags,equip:H.equip,cls:H.cls,lvl:H.lvl,atk:H.atk,def:H.def,hp:H.hp,maxHp:H.maxHp,maxMp:H.maxMp,mp:H.mp,crit:H.crit,ms:H.ms,ls:H.ls,gold:H.gold});
  const fx0=window.fxLoot, rt0=window.renderTopHud, sv0=window.save, rf0=window.renderForge; window.fxLoot=()=>{}; window.renderTopHud=()=>{}; window.save=()=>{}; window.renderForge=()=>{};
  const stat=()=>JSON.stringify([H.atk,H.def,H.maxHp,H.maxMp,Math.round(H.crit*1000)/1000,Math.round((H.ms||0)*1000)/1000,Math.round((H.ls||0)*1000)/1000,H.gold]);
  try{
    H.atk=100; H.def=50; H.maxHp=500; H.hp=500; H.maxMp=200; H.mp=200; H.crit=0.08; H.ms=0; H.ls=0; H.gold=100000;
    ['w5_weapon','w6_chest','j6_ring','ring2','potion1','sword1','w7_head','j7_cloak'].forEach(id=>{ const b=itemById(id); if(!b){ log.push('brak '+id); return; }
      [1,20,45].forEach(lv=>{ const it=rollAffixes({...b},lv); log.push([id,lv,JSON.stringify(it.affixes),itemName(it),itemStatText(it),sellPrice(it),forgeCost(it),forgeChance(it),primaryStat(it),upStep(b.atk||b.def)].join('|'));
        log.push(tooltipOf(it)+' || '+affixLines(it).length+' '+(it.affixes||[]).map(affixText).join(',')); });
    });
    const w=rollAffixes({...itemById('w5_weapon')},30); const s0=stat(); applyStats(w,+1); const s1=stat(); applyStats(w,-1); log.push('stats '+s0+' '+s1+' '+stat());
    const it=rollAffixes({...itemById('w6_chest')},30); applyStats(it,1); for(let i=0;i<8;i++){ upgradeItem(it,true); log.push('up'+i+' '+itemName(it)+' '+stat()); }
    const it2={...itemById('sword1')}; H.gold=5; upgradeItem(it2,false); log.push('za mało: '+it2.up);
  }catch(e){ log.push('BŁĄD '+e.message); }
  Math.random=r0; window.toast=t0; window.fxLoot=fx0; window.renderTopHud=rt0; window.save=sv0; window.renderForge=rf0; Object.assign(H,JSON.parse(keep));
  const txt=log.join('\n'), base=localStorage.getItem('__SNAP_LOOT');
  if(!base){ localStorage.setItem('__SNAP_LOOT',txt); return 'zapisano wzorzec ('+log.length+' linii)\n'+log.slice(0,3).join('\n')+'\n...\n'+log.slice(-4).join('\n'); }
  return {identyczne:txt===base, linii:log.length, wzorzec:base.split('\n').length, ...(txt===base?{}:{wynik:txt.slice(0,2000)})};
})()

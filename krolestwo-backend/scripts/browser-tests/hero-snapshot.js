// Test regresji statystyk bohatera (przeglądarka). Jak użyć:
//   1) uruchom grę offline (npm start lub sam index.html) i załóż dowolnego bohatera,
//   2) wklej cały plik do konsoli: za pierwszym razem zapisze wzorzec w localStorage (__SNAP0),
//   3) po zmianach w kodzie odśwież stronę, załóż bohatera i wklej ponownie: "identyczne: true" = zachowanie bez zmian.
(function(){
  const out=[]; const H=S.hero; const save0=JSON.stringify({equip:H.equip,cls:H.cls,lvl:H.lvl,ext:H.ext,skills:H.skills,atk:H.atk,def:H.def,crit:H.crit,hp:H.hp,maxHp:H.maxHp,maxMp:H.maxMp,ms:H.ms,ls:H.ls,pb:H.pb});
  const r=(x)=>Math.round(x*10000)/10000;
  ['Wojownik','Mag','Łotr'].forEach(cls=>{
    H.cls=cls; H.lvl=40; H.atk=100; H.def=50; H.crit=0.08; H.maxHp=500; H.hp=500; H.maxMp=200; H.ms=0; H.ls=0; H.pb={}; H.skills={}; H.ext={};
    const code=cls==='Wojownik'?'w':cls==='Mag'?'m':'r';
    ['5','6','7'].forEach(t=>{
      H.equip={}; ['weapon','chest','head','boots'].forEach(sl=>{ const it=itemById(code+t+'_'+sl); if(it) H.equip[sl]={...it}; });
      [null].concat((SPECS[cls]||[]).map(s=>s.id)).forEach(spec=>{
        H.ext={}; if(spec) H.ext.spec=spec; H.hp=500; applyPassives();
        const row=[cls,t,spec||'-',r(pAtk()),r(pDef()),r(pCrit()),r(gDmgMul()),r(gTakenMul()),r(gCritBonus()),JSON.stringify(setCounts()),JSON.stringify(setBonus()),r(specVal('dmg')),r(specVal('taken')),r(specVal('crit')),r(specVal('mpCost')),r(specVal('cdr')),H.maxHp,r(H.crit),r(H.ms),r(H.ls)];
        H.hp=100; row.push(r(gDmgMul())); H.hp=500;
        out.push(row.join('|')); applyPassives();
      });
    });
    H.ext={}; H.pb={}; H.skills={}; classDefs().forEach(d=>{ if(d.kind==='passive') H.skills[d.id]=3; }); applyPassives(); out.push([cls,'passives',H.maxHp,H.maxMp,H.atk,H.def,r(H.crit),r(H.ms),r(H.ls),r(passiveSum('cdr'))].join('|'));
  });
  Object.assign(H,JSON.parse(save0));
  const txt=out.join('\n'), base=localStorage.getItem('__SNAP0');
  if(!base){ localStorage.setItem('__SNAP0',txt); return 'zapisano wzorzec ('+out.length+' wierszy)'; }
  return {identyczne:txt===base, wiersze:out.length, wzorzec:base.split('\n').length};
})()

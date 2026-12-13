// Test regresji walki (przeglądarka). Instrukcja jak w hero-snapshot.js (wzorzec w localStorage: __SNAP_COMBAT).
// Losowość podmieniona na deterministyczny generator; walka liczona stałymi krokami czasu (updateWorld).
(function(){
  const H=S.hero, log=[], r0=Math.random, t0=window.toast; window.toast=()=>{};
  const keep=JSON.stringify({hero:H,pos:[player.x,player.y,player.dir]});
  const noop=['save','renderTopHud','fxLoot','sfx']; const orig={}; noop.forEach(n=>{ orig[n]=window[n]; window[n]=()=>{}; });
  const round=(x)=>Math.round(x*100)/100;
  try{
    ['Wojownik','Mag','Łotr'].forEach(cls=>{
      let seed=777; Math.random=()=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; };
      H.cls=cls; H.lvl=20; H.atk=120; H.def=40; H.maxHp=900; H.hp=900; H.maxMp=300; H.mp=300; H.crit=0.1; H.ms=0; H.ls=0; H.pb={}; H.skills={}; H.ext={}; H.exp=0; H.gold=0;
      classDefs().forEach(d=>{ H.skills[d.id]=2; });
      S.world.deadMonsters={}; enterMap('meadow',10,10); player.x=10; player.y=10; player.dir='right'; player.dead=false; player.dash=null; player.buffs={}; player.cd={}; player.status={};
      let mons=world.monsters.filter(m=>!m.dead).slice(0,5); while(mons.length<5&&mons.length>0){ const c=Object.assign({},mons[0],{id:'clone'+mons.length}); world.monsters.push(c); mons.push(c); }
      mons.forEach((m,i)=>{ m.x=12+i*0.8; m.y=10+(i%2)*0.6; m.curHp=m.def.hp=3000; m.state='chase'; });
      const defs=activeDefs();
      for(let tick=0;tick<360;tick++){
        if(tick%12===0) playerAttack();
        if(tick%30===5){ const i=Math.floor(tick/30)%defs.length; try{ useSkill(i); }catch(e){ log.push('BŁĄD skill '+i+' '+e.message); } }
        updateWorld(1/30);
        if(tick%60===59) log.push([cls,tick,round(H.hp),round(H.mp),round(player.x),round(player.y),mons.map(m=>m.dead?'x':Math.round(m.curHp)).join(','),projectiles.length,corpses.length,H.gold,H.exp,H.lvl].join('|'));
      }
    });
  }catch(e){ log.push('BŁĄD '+e.message+' '+(e.stack||'').split('\n')[1]); }
  Math.random=r0; window.toast=t0; noop.forEach(n=>{ window[n]=orig[n]; });
  const txt=log.join('\n'), base=localStorage.getItem('__SNAP_COMBAT');
  if(!base){ localStorage.setItem('__SNAP_COMBAT',txt); return 'zapisano wzorzec ('+log.length+' linii)\n'+txt.slice(0,2200); }
  return {identyczne:txt===base, linii:log.length, wzorzec:base.split('\n').length, ...(txt===base?{}:{wynik:txt.slice(0,2500)})};
})()

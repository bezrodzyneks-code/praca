// Test regresji rysowania (przeglądarka). Wzorzec w localStorage: __SNAP_RENDER (hash obrazu płótna dla kilku scen).
// Czas (performance.now) i losowość są stałe, cząstki i unoszące się napisy wyczyszczone, więc obraz powinien być powtarzalny.
// Uruchamiaj na świeżo załadowanej stronie z bohaterem (jak combat-snapshot.js).
(function(){
  const log=[], r0=Math.random, p0=performance.now.bind(performance), noop={}; 
  ['save','renderTopHud','sfx'].forEach(n=>{ noop[n]=window[n]; window[n]=()=>{}; });
  const hash=(url)=>{ let h=7; for(let i=0;i<url.length;i+=7) h=(h*31+url.charCodeAt(i))|0; return h; };
  try{
    ['town','meadow','cemetery'].forEach(map=>[false,true].forEach(night=>{
      let seed=4242; Math.random=()=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; }; performance.now=()=>123456;
      S.world.deadMonsters={}; enterMap(map,10,10); player.x=10; player.y=10; player.dir='down'; player.moving=false; player.buffs={}; player.cd={}; player.status={}; player.attackT=0; player.hitFlashT=0; player.mounted=false;
      camera.x=10*TILE+16; camera.y=10*TILE+16; camera.zoom=1; camera.shx=0; camera.shy=0; S.world.clock=night?1300:720;
      particles.length=0; floaters.length=0; projectiles.length=0; corpses.length=0; weather.rain=0; weather.flash=0;
      renderWorld(); log.push(map+'|'+(night?'noc':'dzień')+'|'+hash(canvas.toDataURL('image/png'))+'|'+world.monsters.length);
      try{ renderMinimap(); const mm=document.getElementById('minimap'); log.push(map+'|minimapa|'+(mm?hash(mm.toDataURL('image/png')):'brak')); }catch(e){ log.push('minimapa BŁĄD '+e.message); }
    }));
  }catch(e){ log.push('BŁĄD '+e.message); }
  Math.random=r0; performance.now=p0; Object.keys(noop).forEach(n=>{ window[n]=noop[n]; });
  const txt=log.join('\n'), base=localStorage.getItem('__SNAP_RENDER');
  if(!base){ localStorage.setItem('__SNAP_RENDER',txt); return 'zapisano wzorzec\n'+txt; }
  return {identyczne:txt===base, ...(txt===base?{}:{wynik:txt, wzorzec:base})};
})()

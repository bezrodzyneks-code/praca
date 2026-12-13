/* ============================================================
   PARTICLES, WEATHER, DAY/NIGHT + LIGHTING HELPERS
   ============================================================ */
let particles=[];
function pEmit(p){ if(particles.length<340){ p.t=0; particles.push(p); } return p; }
function fxHit(wx,wy,col,n,kind){
  n=n||10;
  for(let i=0;i<n;i++){ const a=Math.random()*6.283, sp=40+Math.random()*100; pEmit({type:'spark',x:wx,y:wy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-40,g:200,life:.3+Math.random()*.3,size:1.4+Math.random()*1.8,col:col}); }
  if(kind&&kind!=='ghost'&&kind!=='skeleton'){ for(let i=0;i<Math.ceil(n/2);i++){ const a=Math.random()*6.283, sp=30+Math.random()*70; pEmit({type:'drop',x:wx,y:wy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-50,g:260,life:.5+Math.random()*.3,size:1.6+Math.random()*1.4,col:'#9a1c2c'}); } }
  pEmit({type:'ring',x:wx,y:wy,life:.28,size:3,max:18,col:col});
}
function fxLoot(wx,wy,rarity){
  const col={common:'#e8e8f0',rare:'#7fb0ff',epic:'#d28aff',legendary:'#ffb050',potion:'#8ff0a0'}[rarity]||'#fff';
  const n=rarity==='legendary'?40:(rarity==='epic'?26:(rarity==='rare'?16:9));
  for(let i=0;i<n;i++){ const a=Math.random()*6.283, sp=20+Math.random()*60; pEmit({type:'star',x:wx,y:wy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-70,g:80,life:.7+Math.random()*.6,size:2+Math.random()*2.4,col:col}); }
  pEmit({type:'ring',x:wx,y:wy,life:.45,size:4,max:rarity==='legendary'?40:(rarity==='epic'?30:20),col:col});
}
function fxLevelUp(lvl){
  if(typeof player==='undefined'||!player||!world||!world.def) return;
  const wx=player.x*TILE+16, wy=player.y*TILE+8;
  for(let k=0;k<3;k++) pEmit({type:'ring',x:wx,y:wy+10,life:.8+k*.2,size:6,max:46+k*18,col:'#ffd860'});
  for(let i=0;i<46;i++){ pEmit({type:'star',x:wx+(Math.random()-.5)*26,y:wy+Math.random()*18,vx:(Math.random()-.5)*30,vy:-50-Math.random()*90,g:-10,life:.9+Math.random()*.8,size:2+Math.random()*3,col:Math.random()<.5?'#ffd860':'#fff3b0'}); }
  if(typeof showBanner==='function') showBanner('POZIOM '+lvl,'Awans!');
}
function nightFactor(){ const m=S&&S.world?Math.floor(S.world.clock)%1440:600; if(m<240||m>=1200) return 1; if(m<360) return 1-(m-240)/120; if(m>=1080) return (m-1080)/120; return 0; }
function warmFactor(){ const m=S&&S.world?Math.floor(S.world.clock)%1440:600; if(m>=1020&&m<1200) return 1-Math.abs(m-1110)/90; if(m>=300&&m<420) return 1-Math.abs(m-360)/60; return 0; }
const AMBIENT_TINT={dunes:'rgba(230,170,60,.10)',icecitadel:'rgba(150,200,255,.11)',forge:'rgba(200,60,10,.16)',forest:'rgba(20,60,25,.13)',swamp:'rgba(40,80,30,.20)',cemetery:'rgba(40,40,80,.17)',grove:'rgba(70,20,90,.16)',mountains:'rgba(180,215,255,.09)',demonlands:'rgba(140,25,0,.18)',fortress:'rgba(50,25,70,.15)',shadowrealm:'rgba(70,0,110,.22)',crypt:'rgba(15,15,45,.12)',cave:'rgba(15,10,40,.10)',mine:'rgba(40,25,10,.10)',hut:'rgba(60,30,10,.10)',farm:'rgba(255,220,120,.05)',town:'rgba(255,230,170,.04)',ruins:'rgba(90,80,60,.07)'};
function viewRect(){
  const cw=canvas.width/devicePixelRatio, ch=canvas.height/devicePixelRatio, z=camera.zoom;
  return {x0:camera.x-cw/2/z, y0:camera.y-ch/2/z, x1:camera.x+cw/2/z, y1:camera.y+ch/2/z};
}
function emitAmbient(dt){
  if(!world||!world.def||!player) return;
  const def=world.def, a=def.ambient, v=viewRect(), night=nightFactor();
  const rx=()=>v.x0+Math.random()*(v.x1-v.x0), ry=()=>v.y0+Math.random()*(v.y1-v.y0);
  const roll=(rate)=>Math.random()<rate*dt;
  const W=def.width*TILE, H=def.height*TILE;
  const inMap=(x,y)=>x>0&&y>0&&x<W&&y<H;
  const spawn=(type,extra)=>{ const x=rx(), y=ry(); if(!inMap(x,y)) return; pEmit({type,x,y,...extra}); };
  if(a==='forest'){ if(roll(0.5+night*3)) spawn('firefly',{vx:0,vy:0,life:6+Math.random()*4,size:1.6,ph:Math.random()*6,col:'#e8ff7a'}); if(roll(1.4)) spawn('leaf',{vx:10+Math.random()*14,vy:14+Math.random()*10,life:6,size:2.6,rot:Math.random()*6,col:Math.random()<.5?'#5a8a3a':'#a8782a'}); }
  else if(a==='grove'){ if(roll(2.2)) spawn('firefly',{life:7,size:1.8,ph:Math.random()*6,col:'#c88aff'}); if(roll(.35)) spawn('mist',{vx:6,vy:0,life:12,size:50+Math.random()*30,col:'160,110,200'}); }
  else if(a==='swamp'){ if(roll(.55)) spawn('mist',{vx:5,vy:0,life:12,size:50+Math.random()*30,col:'130,170,120'}); if(roll(1.2)) spawn('bubble',{vx:0,vy:-8,life:2.4,size:2+Math.random()*2}); if(roll(1+night*2)) spawn('firefly',{life:6,size:1.5,ph:Math.random()*6,col:'#9affb0'}); }
  else if(a==='cemetery'){ if(roll(.5)) spawn('mist',{vx:4,vy:0,life:14,size:56+Math.random()*30,col:'150,160,200'}); if(roll(.5)) spawn('mote',{vx:3,vy:-4,life:6,size:1.4,col:'#b8c4ff'}); }
  else if(a==='crypt'||a==='cave'||a==='mine'||a==='ruins'||a==='dunes'){ if(roll(1.6)) spawn('mote',{vx:(Math.random()-.5)*5,vy:-3,life:6,size:1.2,col:'#d8d0c0'}); }
  else if(a==='mountains'||a==='icecitadel'){ if(roll(15)) spawn('snow',{vx:-14+Math.random()*10,vy:34+Math.random()*26,life:7,size:1.2+Math.random()*1.4}); }
  else if(a==='demonlands'||a==='forge'){ if(roll(9)) spawn('ember',{vx:(Math.random()-.5)*12,vy:-18-Math.random()*20,life:3.4,size:1.5+Math.random()*1.4,col:'#ff8a2a'}); }
  else if(a==='fortress'){ if(roll(1.4)) spawn('ember',{vx:(Math.random()-.5)*8,vy:-12,life:3.4,size:1.4,col:'#b88aff'}); if(roll(1)) spawn('mote',{vx:3,vy:-3,life:6,size:1.2,col:'#c8b8ff'}); }
  else if(a==='shadowrealm'){ if(roll(6)) spawn('ember',{vx:(Math.random()-.5)*10,vy:-16-Math.random()*14,life:4,size:1.6,col:'#b050ff'}); if(roll(.5)) spawn('mist',{vx:6,vy:0,life:12,size:60+Math.random()*30,col:'110,40,170'}); }
  else if(a==='farm'||a==='town'){ if(roll(.9)) spawn('mote',{vx:6+Math.random()*6,vy:-2,life:7,size:1.2,col:'#fff2b8'}); if(a==='farm'&&roll(.6)) spawn('leaf',{vx:12,vy:12,life:6,size:2.4,rot:Math.random()*6,col:'#b0a040'}); }
  // object emitters (only those in view)
  def.objects.forEach(o=>{
    const wx=o.x*TILE+16, wy=o.y*TILE+16;
    if(wx<v.x0-40||wx>v.x1+40||wy<v.y0-40||wy>v.y1+40) return;
    if(o.type==='torch'||o.type==='brazier'||o.type==='campfire'||o.type==='lamppost'){ if(o.type==='lamppost'){ if(roll(.8)) pEmit({type:'mote',x:wx,y:wy-22,vx:(Math.random()-.5)*6,vy:-6,life:1.4,size:1.2,col:'#ffe8a0'}); } else if(roll(12)) pEmit({type:'fire',x:wx+(Math.random()-.5)*3,y:wy-20,vx:(Math.random()-.5)*5,vy:-14-Math.random()*8,life:.32+Math.random()*.18,size:2+Math.random()*1.4}); if(o.type!=='lamppost'&&roll(2.5)) pEmit({type:'ember',x:wx,y:wy-24,vx:(Math.random()-.5)*14,vy:-24,life:1.2,size:1.2,col:'#ffb04a'}); if(o.type!=='lamppost'&&roll(1.4)) pEmit({type:'smoke',x:wx,y:wy-26,vx:3,vy:-16,life:1.6,size:3}); }
    else if(o.type==='crystal'){ if(roll(1.5)) pEmit({type:'star',x:wx+(Math.random()-.5)*14,y:wy-10-Math.random()*14,vx:0,vy:-10,g:0,life:1.1,size:1.8+Math.random()*1.4,col:'#9ff4ff'}); }
    else if(o.type==='altar'){ if(roll(2.5)) pEmit({type:'ember',x:wx+(Math.random()-.5)*14,y:wy-12,vx:(Math.random()-.5)*8,vy:-20,life:1.6,size:1.3,col:'#c070ff'}); }
    else if(o.type==='cauldron'){ if(roll(3)) pEmit({type:'bubble',x:wx+(Math.random()-.5)*10,y:wy-12,vx:0,vy:-12,life:1.2,size:1.8,col:'#9affa0'}); if(roll(1)) pEmit({type:'smoke',x:wx,y:wy-14,vx:2,vy:-14,life:1.8,size:3,col:'120,200,120'}); }
    else if(o.type==='mushroom'){ if(roll(.4)) pEmit({type:'mote',x:wx+(Math.random()-.5)*16,y:wy-8,vx:0,vy:-6,life:2,size:1.2,col:'#7ffff0'}); }
  });
  if(def._lava&&def._lava.length&&roll(6)){ const l=def._lava[Math.floor(Math.random()*def._lava.length)]; const x=l[0]*TILE+Math.random()*TILE, y=l[1]*TILE+Math.random()*TILE; if(x>v.x0&&x<v.x1&&y>v.y0&&y<v.y1) pEmit({type:'ember',x,y,vx:(Math.random()-.5)*8,vy:-22-Math.random()*14,life:1.8,size:1.6,col:'#ffa030'}); }
  // sealed/open portals + elite/boss auras + unopened chests
  def.portals.forEach(p=>{ const sealed=p.requiresFlag&&!S.world.flags[p.requiresFlag]; for(let px=p.x;px<p.x+(p.w||1);px++) for(let py=p.y;py<p.y+(p.h||1);py++){ const wx=px*TILE+16, wy=py*TILE+16; if(wx<v.x0-30||wx>v.x1+30||wy<v.y0-30||wy>v.y1+30) continue; if(roll(sealed?.3:1.6)) pEmit({type:'mote',x:wx+(Math.random()-.5)*26,y:wy+8,vx:0,vy:-14-Math.random()*10,life:1.6,size:1.5,col:sealed?'#ff5a5a':'#c88aff'}); } });
  def.chests.forEach(c=>{ if(S.world.openedChests[c.id]) return; const wx=c.x*TILE+16, wy=c.y*TILE+8; if(wx<v.x0||wx>v.x1||wy<v.y0||wy>v.y1) return; if(roll(.6)) pEmit({type:'star',x:wx+(Math.random()-.5)*18,y:wy-Math.random()*10,vx:0,vy:-8,g:0,life:.9,size:1.8,col:'#ffe08a'}); });
  world.monsters.forEach(m=>{ if(m.dead||!(m.elite||m.boss)) return; const wx=m.x*TILE+16, wy=m.y*TILE+20; if(wx<v.x0-30||wx>v.x1+30||wy<v.y0-30||wy>v.y1+30) return; if(roll(m.boss?14:5)) pEmit({type:'ember',x:wx+(Math.random()-.5)*(m.boss?40:20),y:wy,vx:(Math.random()-.5)*10,vy:-26-Math.random()*20,life:1.2,size:m.boss?2.4:1.6,col:m.boss?'#ff3a5a':'#ffcf4a'}); });
}
function updateParticles(dt){
  const t=performance.now()/1000;
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i]; p.t+=dt;
    if(p.t>=p.life){ particles.splice(i,1); continue; }
    switch(p.type){
      case 'firefly': p.x+=Math.sin(t*1.3+p.ph)*10*dt; p.y+=Math.cos(t*1.1+p.ph*1.7)*8*dt; break;
      case 'leaf': p.x+=p.vx*dt+Math.sin(t*2+p.rot)*8*dt; p.y+=p.vy*dt; p.rot+=dt*2; break;
      case 'bubble': p.x+=Math.sin(t*3+p.t*5)*4*dt; p.y+=p.vy*dt; break;
      default: p.x+=(p.vx||0)*dt; p.y+=(p.vy||0)*dt; if(p.g){ p.vy=(p.vy||0)+p.g*dt; }
    }
  }
}
function drawParticles(){
  const z=camera.zoom, v=viewRect();
  const vis=(p)=>p.x>v.x0-60&&p.x<v.x1+60&&p.y>v.y0-60&&p.y<v.y1+60;
  ctx.save();
  // normal blend pass
  particles.forEach(p=>{
    if(!vis(p)) return; const k=p.t/p.life, sp=worldToScreen(p.x,p.y);
    if(p.type==='drop'){ ctx.globalAlpha=1-k; ctx.fillStyle=p.col; ctx.beginPath(); ctx.arc(sp.x,sp.y,p.size*z,0,7); ctx.fill(); }
    else if(p.type==='dust'){ ctx.globalAlpha=(p.col?.55:.4)*(1-k); ctx.fillStyle=p.col?'rgb('+p.col+')':'#a89878'; ctx.beginPath(); ctx.arc(sp.x,sp.y,(p.size+k*5)*z,0,7); ctx.fill(); }
    else if(p.type==='smoke'){ ctx.globalAlpha=.32*(1-k); ctx.fillStyle='rgba('+(p.col||'110,110,120')+',1)'; ctx.beginPath(); ctx.arc(sp.x,sp.y,(p.size+k*7)*z,0,7); ctx.fill(); }
    else if(p.type==='leaf'){ ctx.globalAlpha=Math.min(1,(1-k)*2); ctx.fillStyle=p.col; ctx.save(); ctx.translate(sp.x,sp.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.ellipse(0,0,p.size*z,p.size*.5*z,0,0,7); ctx.fill(); ctx.restore(); }
    else if(p.type==='snow'){ ctx.globalAlpha=Math.min(1,(1-k)*2)*.85; ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(sp.x,sp.y,p.size*z,0,7); ctx.fill(); }
    else if(p.type==='mist'){ const a=Math.sin(Math.PI*k)*.16; const r=p.size*z; const gr=ctx.createRadialGradient(sp.x,sp.y,0,sp.x,sp.y,r); gr.addColorStop(0,'rgba('+p.col+','+a.toFixed(3)+')'); gr.addColorStop(1,'rgba('+p.col+',0)'); ctx.globalAlpha=1; ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(sp.x,sp.y,r,0,7); ctx.fill(); }
    else if(p.type==='bubble'){ ctx.globalAlpha=.7*(1-k); ctx.strokeStyle=p.col||'rgba(190,230,170,1)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(sp.x,sp.y,p.size*z,0,7); ctx.stroke(); }
  });
  // additive glow pass
  ctx.globalCompositeOperation='lighter';
  particles.forEach(p=>{
    if(!vis(p)) return; const k=p.t/p.life, sp=worldToScreen(p.x,p.y);
    if(p.type==='spark'){ ctx.globalAlpha=1-k; ctx.fillStyle=p.col; ctx.beginPath(); ctx.arc(sp.x,sp.y,p.size*z,0,7); ctx.fill(); ctx.globalAlpha=(1-k)*.3; ctx.beginPath(); ctx.arc(sp.x,sp.y,p.size*2.6*z,0,7); ctx.fill(); }
    else if(p.type==='ember'||p.type==='mote'){ ctx.globalAlpha=Math.sin(Math.PI*k)*(p.type==='mote'?.5:.9); ctx.fillStyle=p.col; ctx.beginPath(); ctx.arc(sp.x,sp.y,p.size*z,0,7); ctx.fill(); }
    else if(p.type==='fire'){ const r=p.size*(1-k*.7)*z; const gr=ctx.createRadialGradient(sp.x,sp.y,0,sp.x,sp.y,r*1.8); gr.addColorStop(0,'rgba(255,230,120,'+(.8*(1-k)).toFixed(2)+')'); gr.addColorStop(.5,'rgba(255,120,30,'+(.5*(1-k)).toFixed(2)+')'); gr.addColorStop(1,'rgba(255,60,0,0)'); ctx.globalAlpha=1; ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(sp.x,sp.y,r*1.8,0,7); ctx.fill(); }
    else if(p.type==='firefly'){ const b=(Math.sin(performance.now()/380+p.ph)+1)/2; ctx.globalAlpha=Math.sin(Math.PI*k)*(.3+.7*b); pRadialScreen(sp.x,sp.y,6*z,p.col,'rgba(0,0,0,0)'); ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(sp.x,sp.y,1*z,0,7); ctx.fill(); }
    else if(p.type==='star'){ ctx.globalAlpha=Math.sin(Math.PI*Math.min(1,k*1.15))*.95; ctx.fillStyle=p.col; const r=p.size*z*(1-k*.4); ctx.beginPath(); ctx.moveTo(sp.x,sp.y-r*1.8); ctx.lineTo(sp.x+r*.4,sp.y-r*.4); ctx.lineTo(sp.x+r*1.8,sp.y); ctx.lineTo(sp.x+r*.4,sp.y+r*.4); ctx.lineTo(sp.x,sp.y+r*1.8); ctx.lineTo(sp.x-r*.4,sp.y+r*.4); ctx.lineTo(sp.x-r*1.8,sp.y); ctx.lineTo(sp.x-r*.4,sp.y-r*.4); ctx.closePath(); ctx.fill(); }
    else if(p.type==='ring'){ ctx.globalAlpha=(1-k)*.9; ctx.strokeStyle=p.col; ctx.lineWidth=(2.4-k*1.6)*z; ctx.beginPath(); ctx.ellipse(sp.x,sp.y,(p.size+(p.max-p.size)*k)*z,(p.size+(p.max-p.size)*k)*z*.55,0,0,7); ctx.stroke(); }
  });
  ctx.restore();
}

const RAIN_CHANCE={town:.14,farm:.18,forest:.22,swamp:.32,grove:.2,cemetery:.2,ruins:.1};
const STORM_MAPS={shadowrealm:1,demonlands:.5};
let weather={rain:0,flash:0,nextFlash:6};
function updateWeather(dt){
  if(!world||!world.def||!S||!S.world) return;
  const a=world.def.ambient, ch=RAIN_CHANCE[a]||0; let target=0;
  if(ch>0){ const hour=Math.floor(S.world.clock/60)+(S.world.day||0)*24; let mh=0; for(const c of world.currentId) mh+=c.charCodeAt(0); if(hash2(hour,mh,11)<ch) target=0.55+hash2(hour,mh,12)*0.45; }
  weather.rain+=(target-weather.rain)*Math.min(1,dt*0.4);
  const storm=(STORM_MAPS[a]||0)||(weather.rain>0.85?0.6:0);
  if(storm>0){ weather.nextFlash-=dt; if(weather.nextFlash<=0){ weather.flash=1; weather.nextFlash=5+Math.random()*10/storm; } }
  if(weather.flash>0) weather.flash=Math.max(0,weather.flash-dt*2.2);
  if(weather.rain>0.05&&player){ const v=viewRect(); if(Math.random()<dt*22*weather.rain) pEmit({type:'ring',x:v.x0+Math.random()*(v.x1-v.x0),y:v.y0+Math.random()*(v.y1-v.y0),life:.28,size:1,max:5,col:'#bcd4ec'}); }
}
function drawWeather(cw,ch,t){
  const r=weather.rain;
  if(r>0.02){
    ctx.save(); ctx.fillStyle='rgba(18,28,48,'+(0.17*r).toFixed(3)+')'; ctx.fillRect(0,0,cw,ch);
    const n=Math.floor(170*r); ctx.strokeStyle='rgba(200,218,240,'+(0.38*r).toFixed(2)+')'; ctx.lineWidth=1; ctx.beginPath();
    for(let i=0;i<n;i++){ const sp=0.85+((i*37)%10)/25; const x=((i*97.31)+t*0.12*sp)%(cw+80)-20; const y=((i*53.17)+t*0.95*sp)%(ch+40)-20; ctx.moveTo(x,y); ctx.lineTo(x-3.5,y+13); }
    ctx.stroke(); ctx.restore();
  }
  if(weather.flash>0){ ctx.save(); ctx.fillStyle='rgba(225,235,255,'+(0.5*weather.flash*weather.flash).toFixed(3)+')'; ctx.fillRect(0,0,cw,ch); ctx.restore(); }
}
/* soft viewport vignette */
let _vig=null,_vigW=0,_vigH=0;
function getVignette(w,h){
  if(_vig&&_vigW===w&&_vigH===h) return _vig;
  _vig=mkCanvas(w,h); _vigW=w; _vigH=h; const g=_vig.getContext('2d');
  const gr=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.38,w/2,h/2,Math.hypot(w,h)*.55);
  gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,.55)');
  g.fillStyle=gr; g.fillRect(0,0,w,h); return _vig;
}
/* offscreen light layer for night / dark interiors */
let _lightC=null,_lightW=0,_lightH=0;
function getLightLayer(w,h){ if(!_lightC||_lightW!==w||_lightH!==h){ _lightC=mkCanvas(w,h); _lightW=w; _lightH=h; } return _lightC; }


/* ============================================================
   COMBAT FX: floating numbers, attack lunges, hit flashes
   (ticked every frame, even while a combat modal pauses the world)
   ============================================================ */
let floaters=[];
function addFloater(wx,wy,text,color,big){
  floaters.push({x:wx,y:wy,text:text,color:color||'#fff',t:0,life:big?1.1:0.9,big:!!big,dx:(Math.random()-0.5)*14});
}
function tickFX(dt){
  if(typeof updateWeather==='function') updateWeather(dt);
  if(typeof updateParticles==='function'){ updateParticles(dt); if(world&&world.def&&player){ emitAmbient(dt);
    if(player.moving&&!anyModalOpen()){ player._dust=(player._dust||0)-dt; if(player._dust<=0){ player._dust=0.17; const gt=world.def&&world.def.ground[Math.round(player.y)]&&world.def.ground[Math.round(player.y)][Math.round(player.x)], fc=FOOT_COL[gt]; pEmit({type:'dust',x:player.x*TILE+16+(Math.random()-.5)*6,y:player.y*TILE+30,vx:(Math.random()-.5)*(fc?18:10),vy:fc?-10:-4,life:fc?.65:.5,size:fc?2.4:2,col:fc}); if(fc&&gt==='snow'&&Math.random()<.5) pEmit({type:'dust',x:player.x*TILE+16,y:player.y*TILE+31,vx:(Math.random()-.5)*8,vy:-6,life:.8,size:1.6,col:fc}); } } } }
  floaters.forEach(f=>f.t+=dt);
  floaters=floaters.filter(f=>f.t<f.life);
  if(player){ player.attackT=Math.max(0,(player.attackT||0)-dt); player.hitFlashT=Math.max(0,(player.hitFlashT||0)-dt); }
  if(world && world.monsters) world.monsters.forEach(m=>{ m.attackT=Math.max(0,(m.attackT||0)-dt); m.hitFlashT=Math.max(0,(m.hitFlashT||0)-dt); });
}
function facingTo(ax,ay,bx,by){
  const dx=bx-ax, dy=by-ay;
  return Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
}
function dirVec(d){ return d==='left'?[-1,0]:d==='right'?[1,0]:d==='up'?[0,-1]:[0,1]; }
function pulseModal(id,cls){
  const box=document.querySelector('#'+id+' .wmodal-box'); if(!box) return;
  box.classList.remove('hit-shake','strike'); void box.offsetWidth; box.classList.add(cls);
  setTimeout(()=>box.classList.remove(cls),380);
}

/* ============================================================
   RENDERING
   ============================================================ */
function worldToScreen(wx,wy){
  const cw=canvas.width/devicePixelRatio, ch=canvas.height/devicePixelRatio, z=camera.zoom;
  return { x:Math.round(cw/2-camera.x*z+(camera.shx||0))+wx*z, y:Math.round(ch/2-camera.y*z+(camera.shy||0))+wy*z };
}
function drawSprite(img,sx,sy,scale){
  const s=(scale||1)*camera.zoom/SPR;
  ctx.drawImage(img, sx-img.width*s/2, sy-img.height*s, img.width*s, img.height*s);
}
const _imgCache={};
function iconImage(it){
  const url=itemIcon(it); let im=_imgCache[url];
  if(!im){ if(typeof Image==='undefined') return null; im=new Image(); im.src=url; _imgCache[url]=im; }
  return (im.complete&&im.naturalWidth)?im:null;
}
function glowAt(sx,sy,r,rgb,a){
  const gr=ctx.createRadialGradient(sx,sy,0,sx,sy,r); gr.addColorStop(0,'rgba('+rgb+','+a.toFixed(3)+')'); gr.addColorStop(1,'rgba('+rgb+',0)');
  ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(sx,sy,r,0,7); ctx.fill();
}
function drawFlame(sx,sy,t,seed){
  const z=camera.zoom, fl=0.85+0.15*Math.sin(t/90+seed*3)+0.08*Math.sin(t/37+seed);
  ctx.save(); ctx.globalCompositeOperation='lighter';
  glowAt(sx,sy,15*z*fl,'255,150,50',.5);
  ctx.fillStyle='#ff8a22'; ctx.beginPath(); ctx.moveTo(sx,sy-9*z*fl); ctx.quadraticCurveTo(sx-5*z,sy-2*z,sx,sy+2.5*z); ctx.quadraticCurveTo(sx+5*z,sy-2*z,sx,sy-9*z*fl); ctx.fill();
  ctx.fillStyle='#ffe28a'; ctx.beginPath(); ctx.moveTo(sx,sy-5*z*fl); ctx.quadraticCurveTo(sx-2.4*z,sy-1*z,sx,sy+1.8*z); ctx.quadraticCurveTo(sx+2.4*z,sy-1*z,sx,sy-5*z*fl); ctx.fill();
  ctx.restore();
}
function drawPortalTile(px,py,sealed,t){
  const z=camera.zoom, sp=worldToScreen(px*TILE+TILE/2,py*TILE+TILE), col=sealed?'255,70,70':'170,100,255';
  const h=48*z, w=28*z, ph=t/320+px*1.3+py*.7;
  ctx.save(); ctx.globalCompositeOperation='lighter';
  const gr=ctx.createLinearGradient(0,sp.y-h,0,sp.y); gr.addColorStop(0,'rgba('+col+',0)'); gr.addColorStop(.5,'rgba('+col+','+(.26+.1*Math.sin(ph)).toFixed(3)+')'); gr.addColorStop(1,'rgba('+col+',.5)');
  ctx.fillStyle=gr; ctx.beginPath(); ctx.ellipse(sp.x,sp.y-h/2,w/2,h/2,0,0,7); ctx.fill();
  ctx.strokeStyle='rgba('+col+',.75)'; ctx.lineWidth=1.5*z; ctx.lineCap='round';
  for(let k=0;k<3;k++){ const a=ph*(1+k*.4)+k*2.1; ctx.beginPath(); ctx.ellipse(sp.x,sp.y-h/2,w/2*(.55+.18*k),h/2*(.85-.1*k),0,a,a+1.9); ctx.stroke(); }
  glowAt(sp.x,sp.y-4*z,12*z,col,.35);
  ctx.restore();
}
function roundRect(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r); ctx.lineTo(x+w,y+h-r); ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h); ctx.lineTo(x+r,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-r); ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath(); }
function plateText(text,x,y,color,size){
  ctx.font='bold '+size+"px 'Cinzel', serif"; ctx.textAlign='center'; ctx.lineJoin='round'; ctx.lineWidth=3; ctx.strokeStyle='rgba(6,4,10,.9)'; ctx.strokeText(text,x,y); ctx.fillStyle=color; ctx.fillText(text,x,y);
}

const FLAME_OFF={torch:27,brazier:20,campfire:11,lamppost:50};
const LIGHT_BY_TYPE={torch:{r:118,rgb:'255,150,60',a:.34},brazier:{r:130,rgb:'255,140,50',a:.36},campfire:{r:125,rgb:'255,140,50',a:.36},lamppost:{r:105,rgb:'255,205,120',a:.3},crystal:{r:80,rgb:'90,230,255',a:.26},altar:{r:86,rgb:'190,100,255',a:.26},cauldron:{r:70,rgb:'110,255,120',a:.22},mushroom:{r:46,rgb:'60,255,230',a:.14},obelisk:{r:78,rgb:'190,110,255',a:.24}};
function renderWorld(){
  const cw=canvas.width/devicePixelRatio, ch=canvas.height/devicePixelRatio;
  if(cw<2||ch<2) return;
  ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
  ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='high';
  ctx.fillStyle='#08070c'; ctx.fillRect(0,0,cw,ch);
  const def=world.def, z=camera.zoom, t=performance.now();
  const bake=bakeMap(def);
  const ox=Math.round(cw/2-camera.x*z+(camera.shx||0)), oy=Math.round(ch/2-camera.y*z+(camera.shy||0));
  const sx0=Math.max(0,Math.floor(-ox/z)), sy0=Math.max(0,Math.floor(-oy/z));
  const sx1=Math.min(bake.width,Math.ceil((cw-ox)/z)), sy1=Math.min(bake.height,Math.ceil((ch-oy)/z));
  if(sx1>sx0&&sy1>sy0) ctx.drawImage(bake,sx0,sy0,sx1-sx0,sy1-sy0,ox+sx0*z,oy+sy0*z,(sx1-sx0)*z,(sy1-sy0)*z);
  const tilesX=Math.ceil(cw/(TILE*z))+2, tilesY=Math.ceil(ch/(TILE*z))+2;
  const cx0=Math.floor(camera.x/TILE-tilesX/2), cy0=Math.floor(camera.y/TILE-tilesY/2);
  drawTerrainFX(def,cx0,cy0,cx0+tilesX,cy0+tilesY,t);
  drawCorpses(); drawTelegraphs();

  const list=[];
  def.objects.forEach(o=>{
    if(o.x<cx0-2||o.x>cx0+tilesX+2||o.y<cy0-2||o.y>cy0+tilesY+3) return;
    list.push({y:o.y, draw:()=>{
      const spr=objSprite(o); if(!spr) return;
      const sp=worldToScreen(o.x*TILE+TILE/2,o.y*TILE+TILE);
      const amp=SWAY_AMP[o.type];
      if(amp) drawSpriteSway(spr,sp.x,sp.y,amp,o.x*1.7+o.y*.9,o.type==='banner'?.12:(o.type==='tallgrass'||o.type==='reed'?.35:.55)); else drawSprite(spr,sp.x,sp.y,1);
      const fo=FLAME_OFF[o.type];
      if(fo) drawFlame(sp.x,sp.y-fo*z,t,o.x*7+o.y);
      if(o.type==='crystal'){ ctx.save(); ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y-18*z,20*z,'90,230,255',.30+.14*Math.sin(t/500+o.x)); ctx.restore(); }
      else if(o.type==='altar'){ ctx.save(); ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y-22*z,17*z,'190,100,255',.32+.16*Math.sin(t/420)); ctx.restore(); }
      else if(o.type==='mushroom'){ ctx.save(); ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y-9*z,13*z,'60,255,230',.22+.08*Math.sin(t/600+o.x)); ctx.restore(); }
      else if(o.type==='cauldron'){ ctx.save(); ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y-14*z,12*z,'110,255,120',.25+.1*Math.sin(t/300)); ctx.restore(); }
    }});
  });
  def.chests.forEach(c=>{
    const opened=!!S.world.openedChests[c.id];
    list.push({y:c.y, draw:()=>{
      const spr=OBJ_TEX[opened?'chest_open':'chest_closed']; const sp=worldToScreen(c.x*TILE+TILE/2,c.y*TILE+TILE);
      drawSprite(spr,sp.x,sp.y,1);
      ctx.save(); ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y-12*z,(opened?14:18)*z,'255,215,110',(opened?.22:.16)+.06*Math.sin(t/400+c.x)); ctx.restore();
    }});
  });
  def.portals.forEach(p=>{
    const sealed=!!(p.requiresFlag&&!S.world.flags[p.requiresFlag]);
    for(let px=p.x;px<p.x+(p.w||1);px++) for(let py=p.y;py<p.y+(p.h||1);py++){
      if(px<cx0-1||px>cx0+tilesX+1||py<cy0-1||py>cy0+tilesY+1) continue;
      list.push({y:py-0.2, draw:()=>drawPortalTile(px,py,sealed,t)});
    }
  });
  def.npcs.forEach(n=>{ list.push({y:n.y, draw:()=>{ drawNpc(n); }}); });
  world.groundItems.forEach(gi=>{ list.push({y:gi.y+0.4, draw:()=>{ drawGroundItem(gi); }}); });
  world.monsters.forEach(m=>{
    if(m.dead) return;
    if(m.nightOnly && !isNight()) return;
    list.push({y:m.y, draw:()=>{ drawMonster(m); }});
  });
  if(NET.online) Object.values(NET.others).forEach(o=>{ list.push({y:o.y, draw:()=>drawOtherPlayer(o)}); });
  if(COMPANION.active) list.push({y:COMPANION.y, draw:()=>COMPANION.draw()});
  list.push({y:player.y, draw:()=>{ drawPlayer(); }});
  list.sort((a,b)=>a.y-b.y);
  list.forEach(e=>e.draw());
  drawProjectiles(); drawLightArcs();
  drawParticles();
  drawFloaters();

  // ---- ambient tint, dusk/dawn warmth, night & interior darkness with real lights ----
  const tint=AMBIENT_TINT[def.ambient];
  if(tint){ ctx.fillStyle=tint; ctx.fillRect(0,0,cw,ch); }
  drawWeather(cw,ch,t);
  const wf=warmFactor();
  if(wf>0&&!def.darkness){ ctx.fillStyle='rgba(255,130,50,'+(0.14*wf).toFixed(3)+')'; ctx.fillRect(0,0,cw,ch); }
  const dark=Math.max(nightFactor()*0.62,def.darkness||0);
  const v=viewRect();
  const lightSrc=[];
  def.objects.forEach(o=>{
    const L=LIGHT_BY_TYPE[o.type]; if(!L) return;
    const wx=o.x*TILE+16, wy=o.y*TILE+10; if(wx<v.x0-140||wx>v.x1+140||wy<v.y0-140||wy>v.y1+140) return;
    lightSrc.push({x:wx,y:wy,r:L.r,rgb:L.rgb,a:L.a});
  });
  if(def._lava){ let n=0; def._lava.forEach(l=>{ const wx=l[0]*TILE+16, wy=l[1]*TILE+16; if(n<60&&wx>v.x0-60&&wx<v.x1+60&&wy>v.y0-60&&wy<v.y1+60&&(l[0]+l[1])%2===0){ lightSrc.push({x:wx,y:wy,r:62,rgb:'255,120,40',a:.2}); n++; } }); }
  world.monsters.forEach(m=>{ if(!m.dead&&(m.elite||m.boss)) lightSrc.push({x:m.x*TILE+16,y:m.y*TILE+14,r:m.boss?110:70,rgb:m.boss?'255,60,90':'255,200,80',a:.2}); });
  if(dark>0.01){
    const lc=getLightLayer(Math.ceil(cw),Math.ceil(ch)), lg2=lc.getContext('2d');
    lg2.setTransform(1,0,0,1,0,0); lg2.globalCompositeOperation='source-over'; lg2.clearRect(0,0,lc.width,lc.height);
    lg2.fillStyle='rgba(6,8,26,'+dark.toFixed(3)+')'; lg2.fillRect(0,0,lc.width,lc.height);
    lg2.globalCompositeOperation='destination-out';
    const light=(wx,wy,r,a)=>{ const sp=worldToScreen(wx,wy); const gr=lg2.createRadialGradient(sp.x,sp.y,r*z*.08,sp.x,sp.y,r*z); gr.addColorStop(0,'rgba(0,0,0,'+a+')'); gr.addColorStop(.6,'rgba(0,0,0,'+(a*.55).toFixed(2)+')'); gr.addColorStop(1,'rgba(0,0,0,0)'); lg2.fillStyle=gr; lg2.beginPath(); lg2.arc(sp.x,sp.y,r*z,0,7); lg2.fill(); };
    light(player.x*TILE+16, player.y*TILE+8, (def.darkness?150:175)+Math.sin(t/300)*3, .96);
    lightSrc.forEach(l=>light(l.x,l.y,l.r*1.15,.95));
    ctx.drawImage(lc,0,0,cw,ch);
  }
  ctx.save(); ctx.globalCompositeOperation='lighter';
  lightSrc.forEach(l=>{ const sp=worldToScreen(l.x,l.y); glowAt(sp.x,sp.y,l.r*z,l.rgb,l.a*(0.45+Math.min(1,dark*1.6))*(0.9+0.1*Math.sin(t/110+l.x))); });
  ctx.restore();
  ctx.drawImage(getVignette(Math.ceil(cw),Math.ceil(ch)),0,0,cw,ch);

  if(DEBUG) renderDebugOverlay(cx0,cy0,tilesX,tilesY);
  else { dbgCtx.clearRect(0,0,dbgCanvas.width,dbgCanvas.height); }
}

function drawPlayer(){
  const pal=buildPlayerLook();
  let ox=0, oy=0;
  if(player.attackT>0){
    const k=Math.sin((1-player.attackT/0.24)*Math.PI);
    const v=dirVec(player.dir); ox=v[0]*k*10; oy=v[1]*k*8;
  }
  if(player.hitFlashT>0){ ox+=Math.sin(performance.now()/22)*2.5; }
  const sp=worldToScreen(player.x*TILE+TILE/2+ox, player.y*TILE+TILE+oy);
  const frame=player.moving?frameForAnim(performance.now()/1000,6):0;
  ctx.save(); if(player.buffs&&player.buffs.inv>0) ctx.globalAlpha=.5+.25*Math.sin(performance.now()/40);
  const mnt=player.mounted?curMount():null;
  if(mnt) mnt.art.draw(ctx,sp.x,sp.y,{...mnt.art,dir:player.dir,frame,scale:mnt.art.scale*camera.zoom,t:performance.now()});
  drawHumanoid(ctx, sp.x, sp.y-(mnt?11*camera.zoom:0), {...pal, dir:player.dir, frame, scale:camera.zoom*1.15});
  ctx.restore(); drawPlayerEffects(sp);
  if(player.attackT>0) drawSwingArc(sp.x, sp.y, player.dir, 1-player.attackT/0.24, pal.weapon||'#fff');
  if(player.hitFlashT>0){
    ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=Math.min(0.6,player.hitFlashT*2.4); ctx.fillStyle='#ff3040';
    ctx.beginPath(); ctx.arc(sp.x,sp.y-12*camera.zoom,15*camera.zoom,0,7); ctx.fill(); ctx.restore();
  }
}
function drawFloaters(){
  floaters.forEach(f=>{
    const p=f.t/f.life;
    const sp=worldToScreen(f.x*TILE+TILE/2+f.dx, f.y*TILE-6);
    const rise=p*34*camera.zoom;
    const pop=p<0.15?(0.6+p/0.15*0.6):1.2-Math.min(0.2,(p-0.15)*0.3);
    ctx.save();
    ctx.globalAlpha=p>0.6?Math.max(0,1-(p-0.6)/0.4):1;
    ctx.font='bold '+Math.round((f.big?20:15)*pop*camera.zoom)+"px 'Cinzel', serif";
    ctx.textAlign='center'; ctx.lineWidth=3; ctx.strokeStyle='rgba(0,0,0,.85)';
    ctx.strokeText(f.text,sp.x,sp.y-rise); ctx.fillStyle=f.color; ctx.fillText(f.text,sp.x,sp.y-rise);
    ctx.restore();
  });
}
function drawSwingArc(sx,sy,dir,p,color){
  const z=camera.zoom, v=dirVec(dir);
  const base=Math.atan2(v[1],v[0]);
  const a0=base-0.9+p*1.8, r=22*z;
  ctx.save();
  ctx.strokeStyle=color; ctx.lineWidth=3*z; ctx.globalAlpha=Math.max(0,0.9-p*0.8); ctx.lineCap='round';
  ctx.shadowColor=color; ctx.shadowBlur=8*z;
  ctx.beginPath(); ctx.arc(sx+v[0]*6*z, sy-12*z+v[1]*6*z, r, a0-0.7, a0); ctx.stroke();
  ctx.restore();
}
/* ---- warianty wizualne potworów: kolory zależne od strefy, w której występują, + drobny rozrzut barwy i rozmiaru ---- */
function hexToHsl(hex){ const n=parseInt(hex.slice(1),16), r=(n>>16&255)/255, g=(n>>8&255)/255, b=(n&255)/255, mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2; let h=0,s=0;
  if(mx!==mn){ const d=mx-mn; s=l>.5?d/(2-mx-mn):d/(mx+mn); h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4; h*=60; } return [h,s,l]; }
function hslToHex(h,s,l){ const a=s*Math.min(l,1-l), f=n=>{ const k=(n+h/30)%12; const c=l-a*Math.max(-1,Math.min(k-3,9-k,1)); return Math.round(255*c).toString(16).padStart(2,'0'); }; return '#'+f(0)+f(8)+f(4); }
function tintHex(c,dh,sm,dl){ if(typeof c!=='string'||c[0]!=='#'||c.length!==7) return c; const x=hexToHsl(c); return hslToHex(((x[0]+dh)%360+360)%360,Math.max(0,Math.min(1,x[1]*sm)),Math.max(.04,Math.min(.92,x[2]+dl))); }
const ZONE_TINT={icecitadel:[190,.75,.13],mountains:[185,.65,.1],dunes:[38,.8,.1],forge:[-16,1.15,-.04],demonlands:[-10,1.1,-.03],shadowrealm:[275,.8,-.1],fortress:[262,.7,-.07],crypt:[0,.4,-.04],cemetery:[0,.55,-.02],swamp:[62,.9,-.05],cave:[205,.45,-.05],mine:[22,.6,-.04]};
const TINT_FIELDS=['bodyColor','headColor','pants','accent','accent2','hair','hood','hat','wings','glow','cloak','shield','belt','helm'];
let TPL_AMB=null; const MON_ART_CACHE={};
function tplOfDef(def){ return Object.keys(MONSTER_DEFS).find(k=>MONSTER_DEFS[k].name===def.name)||null; }
function monsterArt(tpl,kind){
  const key=tpl+'|'+kind; if(MON_ART_CACHE[key]) return MON_ART_CACHE[key];
  const base=MONSTER_ART[kind]; if(!base||!tpl) return base;
  if(!TPL_AMB){ TPL_AMB={}; MAP_ORDER.forEach(id=>{ const d=WORLD_MAPS[id]; if(d.city) return; d.monsterSpawns.forEach(sp=>{ if(!TPL_AMB[sp.tpl]) TPL_AMB[sp.tpl]=d.ambient; }); }); }
  let hh=0; for(let i=0;i<tpl.length;i++) hh=(hh*31+tpl.charCodeAt(i))|0; hh=Math.abs(hh);
  const zt=ZONE_TINT[TPL_AMB[tpl]]||[0,1,0], own=tpl!==kind, jit=own?((hh%61)-30)*0.5:0;
  const out={...base}; TINT_FIELDS.forEach(k=>{ if(typeof out[k]==='string') out[k]=tintHex(out[k],zt[0]+jit,zt[1],zt[2]); });
  if(own) out.scale=(base.scale||1)*(0.95+((hh>>3)%11)/100);
  return MON_ART_CACHE[key]=out;
}
function drawMonster(m){
  const art=monsterArt(m.tpl,m.def.kind), z=camera.zoom, t=performance.now();
  let mox=0, moy=0;
  if(m.attackT>0){
    const k=Math.sin((1-m.attackT/0.24)*Math.PI);
    const v=dirVec(facingTo(m.x,m.y,player.x,player.y)); mox=v[0]*k*10; moy=v[1]*k*8;
  }
  if(m.hitFlashT>0){ mox+=Math.sin(t/22)*3; }
  const sp=worldToScreen(m.x*TILE+TILE/2+mox, m.y*TILE+TILE+moy);
  const frame=m.state==='chase'||m.state==='patrol'?frameForAnim(t/1000,5):(m.frame%3);
  const scale=(art.scale||1)*z*(m.boss?2.2:(m.elite?1.5:1.1));
  if(m.elite||m.boss){
    const pul=0.75+0.25*Math.sin(t/260);
    ctx.save(); ctx.globalCompositeOperation='lighter';
    ctx.translate(sp.x,sp.y); ctx.scale(1,.38); glowAt(0,0,(m.boss?46:26)*z,m.boss?'255,50,90':'255,200,70',.55*pul); ctx.restore();
  }
  const fy=sp.y-(m.boss?14*z:0)+(m.def.kind==='ghost'?Math.sin(t/400+m.x)*3*z:0);
  art.draw(ctx, sp.x, fy, {...art, dir:m.dir, frame, scale, t, aura:m.elite?'#ffcf4a':(m.boss?'#ff3060':art.aura)});
  drawMonsterStatus(m,{x:sp.x,y:fy});
  if(m.hitFlashT>0){
    ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=Math.min(0.7,m.hitFlashT*2.6); ctx.fillStyle='#fff';
    ctx.beginPath(); ctx.arc(sp.x,sp.y-12*z,(m.boss?26:15)*z,0,7); ctx.fill(); ctx.restore();
  }
  const near=Math.hypot(m.x-player.x,m.y-player.y)<6;
  const top=sp.y-(m.boss?74:(m.elite?50:38))*z;
  if(m.elite||m.boss) plateText((m.boss?'★ ':'☆ ')+m.def.name+(m.affix?' ['+AFFIX_LABEL[m.affix]+']':''),sp.x,top-8*z,m.boss?'#ff6a7a':'#ffd060',m.boss?13:11);
  else if(near) plateText('Lv '+m.def.lvl,sp.x,top-4*z,m.def.lvl>S.hero.lvl+3?'#ff7a7a':'#e8e2d6',10);
  if(m.boss||m.elite||m.curHp<m.def.hp){
    const bw=(m.boss?54:38)*z, bh=5*z, bx=sp.x-bw/2, by=top;
    roundRect(bx-1,by-1,bw+2,bh+2,2*z); ctx.fillStyle='rgba(8,6,12,.85)'; ctx.fill();
    const frac=Math.max(0,m.curHp/m.def.hp);
    const gr=ctx.createLinearGradient(0,by,0,by+bh); gr.addColorStop(0,m.boss?'#ff6a7a':'#e04a58'); gr.addColorStop(1,m.boss?'#a01830':'#8c2030');
    roundRect(bx,by,Math.max(0,bw*frac),bh,2*z); ctx.fillStyle=gr; ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.25)'; ctx.fillRect(bx+1,by+.5,Math.max(0,bw*frac-2),1*z);
  }
}
function npcQuestMark(n){
  if(!n.quest) return null; const q=QUESTS[n.quest]; if(!q) return null;
  const st=S.world.quests[q.id];
  if(!st||st.status==='available') return '!';
  if(st.status==='active'&&st.progress>=q.count) return '?';
  return null;
}
function drawNpc(n){
  const z=camera.zoom, t=performance.now();
  const sp=worldToScreen(n.x*TILE+TILE/2, n.y*TILE+TILE);
  drawHumanoid(ctx, sp.x, sp.y, {...npcLook(n), dir:'down', frame:0, scale:z*1.1});
  const mark=npcQuestMark(n);
  if(mark){ const by=sp.y-56*z+Math.sin(t/260)*2.5*z; ctx.save(); ctx.globalCompositeOperation='lighter'; glowAt(sp.x,by-2*z,12*z,mark==='!'?'255,215,80':'120,220,255',.5); ctx.restore(); plateText(mark,sp.x,by+4*z,mark==='!'?'#ffd34a':'#7fe0ff',18); }
  if(S.settings&&S.settings.names===false) return;
  plateText(n.name,sp.x,sp.y-44*z,'#efe8da',10);
}
const ITEM_ICON_COLORS={common:'#c9c9c9', rare:'#7fa8e8', epic:'#c47fe8', legendary:'#ff9a3a', potion:'#7fc48a'};
const ITEM_BEAM_RGB={common:'230,230,240', rare:'110,170,255', epic:'200,110,255', legendary:'255,160,50', potion:'120,240,150'};
function drawGroundItem(gi){
  const z=camera.zoom, t=performance.now();
  const sp=worldToScreen(gi.x*TILE+TILE/2, gi.y*TILE+TILE/2+6);
  const bob=Math.sin(t/300+gi.x*2)*2.2*z, rgb=ITEM_BEAM_RGB[gi.item.rarity]||'255,255,255';
  ctx.fillStyle='rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(sp.x,sp.y+7*z,8*z,2.6*z,0,0,7); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation='lighter';
  if(gi.item.rarity==='rare'||gi.item.rarity==='epic'||gi.item.rarity==='legendary'){ const bh=(gi.item.rarity==='legendary'?84:(gi.item.rarity==='epic'?60:44))*z, gr=ctx.createLinearGradient(0,sp.y,0,sp.y-bh); gr.addColorStop(0,'rgba('+rgb+',.45)'); gr.addColorStop(1,'rgba('+rgb+',0)'); ctx.fillStyle=gr; ctx.fillRect(sp.x-5*z,sp.y-bh,10*z,bh); }
  glowAt(sp.x,sp.y-4*z+bob,15*z,rgb,.5+.15*Math.sin(t/250)); ctx.restore();
  const im=iconImage(gi.item), sz=22*z;
  if(im){ ctx.drawImage(im,sp.x-sz/2,sp.y-sz/2-5*z+bob,sz,sz); }
  else { ctx.fillStyle=ITEM_ICON_COLORS[gi.item.rarity]||'#fff'; ctx.beginPath(); ctx.moveTo(sp.x,sp.y-12*z+bob); ctx.lineTo(sp.x+6*z,sp.y-5*z+bob); ctx.lineTo(sp.x,sp.y+2*z+bob); ctx.lineTo(sp.x-6*z,sp.y-5*z+bob); ctx.closePath(); ctx.fill(); }
}

function renderDebugOverlay(cx0,cy0,tilesX,tilesY){
  dbgCtx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
  dbgCtx.clearRect(0,0,dbgCanvas.width/devicePixelRatio,dbgCanvas.height/devicePixelRatio);
  const def=world.def, z=camera.zoom;
  for(let y=cy0;y<cy0+tilesY;y++){
    for(let x=cx0;x<cx0+tilesX;x++){
      if(x<0||x>=def.width||y<0||y>=def.height) continue;
      const sp=worldToScreen(x*TILE,y*TILE);
      const free=tileFree(def,x,y);
      dbgCtx.strokeStyle= free? 'rgba(80,255,120,.25)':'rgba(255,60,60,.55)';
      dbgCtx.strokeRect(sp.x,sp.y,TILE*z,TILE*z);
    }
  }
  def.monsterSpawns.forEach(sd=>{
    const sp=worldToScreen(sd.x*TILE+TILE/2,sd.y*TILE+TILE/2);
    dbgCtx.fillStyle='rgba(255,200,0,.7)'; dbgCtx.beginPath(); dbgCtx.arc(sp.x,sp.y,4,0,7); dbgCtx.fill();
  });
  def.portals.forEach(p=>{
    const sp=worldToScreen(p.x*TILE,p.y*TILE);
    dbgCtx.strokeStyle='#8a3fbf'; dbgCtx.lineWidth=2; dbgCtx.strokeRect(sp.x,sp.y,(p.w||1)*TILE*z,(p.h||1)*TILE*z);
  });
}

/* ---- minimap with fog of war ---- */
function renderMinimap(){
  const def=world.def; const fog=ensureFogArray(world.currentId);
  const mw=minimapCanvas.width, mh=minimapCanvas.height;
  minimapCtx.clearRect(0,0,mw,mh);
  minimapCtx.fillStyle='#0a0910'; minimapCtx.fillRect(0,0,mw,mh);
  const sx=mw/def.width, sy=mh/def.height;
  for(let y=0;y<def.height;y++){
    for(let x=0;x<def.width;x++){
      if(!fog[y*def.width+x]) continue;
      const t=def.ground[y][x];
      minimapCtx.fillStyle = TILE_TYPES[t].base;
      minimapCtx.fillRect(x*sx,y*sy,Math.ceil(sx),Math.ceil(sy));
    }
  }
  const MM_OBJ={tree:'#1d3d20',deadtree:'#2c2418',rock:'#44444e',wall:'#2c2a36',woodwall:'#6a3a2a',fence:'#4a3a28',column:'#6a6a76',gravestone:'#5a5a66'};
  def.objects.forEach(o=>{ const c=MM_OBJ[o.type]; if(!c||!fog[o.y*def.width+o.x]) return; minimapCtx.fillStyle=c; minimapCtx.fillRect(o.x*sx,o.y*sy,Math.ceil(sx),Math.ceil(sy)); });
  def.chests.forEach(c=>{ if(fog[c.y*def.width+c.x]){ minimapCtx.fillStyle='#c9a227'; minimapCtx.fillRect(c.x*sx-1,c.y*sy-1,3,3); } });
  def.npcs.forEach(n=>{ if(fog[n.y*def.width+n.x]){ minimapCtx.fillStyle='#4ac9e0'; minimapCtx.fillRect(n.x*sx-1,n.y*sy-1,3,3); } });
  world.monsters.forEach(m=>{
    if(m.dead) return;
    const mx=Math.round(m.x),my=Math.round(m.y);
    if(my<0||my>=def.height||mx<0||mx>=def.width) return;
    if(!fog[my*def.width+mx]) return;
    minimapCtx.fillStyle = m.boss?'#ff3060':(m.elite?'#ffcf4a':'#c1424f');
    minimapCtx.fillRect(mx*sx-1,my*sy-1, m.boss?4:3, m.boss?4:3);
  });
  def.portals.forEach(p=>{ if(fog[p.y*def.width+p.x]){ minimapCtx.fillStyle='#8a3fbf'; minimapCtx.fillRect(p.x*sx-1,p.y*sy-1,3,3); } });
  minimapCtx.fillStyle='#fff';
  minimapCtx.beginPath(); minimapCtx.arc(player.x*sx,player.y*sy,2.6,0,7); minimapCtx.fill();
}

/* ============================================================
   CHARACTERS & CREATURES (outlined, shaded, animated vector art)
   ============================================================ */
const OUT='rgba(12,8,18,.8)';
function limb(g,x1,y1,x2,y2,w,col){
  g.lineCap='round'; g.strokeStyle=OUT; g.lineWidth=w+1.7; g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke();
  g.strokeStyle=col; g.lineWidth=w; g.stroke();
}
function glowDot(g,x,y,r,col){ g.save(); g.shadowColor=col; g.shadowBlur=r*3; g.fillStyle=col; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); g.restore(); }
function drawWeapon(g,type,col,x,y,ang,glow){
  g.save(); g.translate(x,y); g.rotate(ang);
  if(type==='sword'){ limb(g,0,0,0,-13,2.6,col); g.fillStyle='rgba(255,255,255,.55)'; g.fillRect(-.4,-12,.8,11); limb(g,-3,-2,3,-2,2,'#c9a227'); limb(g,0,0,0,2.4,2.2,'#4a3322'); }
  else if(type==='staff'){ limb(g,0,3,0,-15,2,'#6a4a2c'); glowDot(g,0,-17,3,glow||col); g.fillStyle='rgba(255,255,255,.8)'; g.beginPath(); g.arc(-.8,-17.8,1,0,7); g.fill(); }
  else if(type==='dagger'){ limb(g,0,0,0,-8,2,col); limb(g,-2,-1,2,-1,1.6,'#6a4a2c'); }
  else if(type==='axe'){ limb(g,0,3,0,-13,2,'#6a4a2c'); g.fillStyle=col; g.beginPath(); g.moveTo(0,-13); g.quadraticCurveTo(7,-15,6,-7); g.lineTo(0,-8); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=.9; g.stroke(); }
  else if(type==='hammer'){ limb(g,0,3,0,-11,2,'#6a4a2c'); g.fillStyle=col; g.fillRect(-4.5,-15,9,6); g.strokeStyle=OUT; g.lineWidth=.9; g.strokeRect(-4.5,-15,9,6); }
  else if(type==='spear'){ limb(g,0,6,0,-17,1.8,'#6a4a2c'); g.fillStyle=col; g.beginPath(); g.moveTo(0,-23); g.lineTo(2.4,-16); g.lineTo(-2.4,-16); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=.8; g.stroke(); }
  else if(type==='club'){ limb(g,0,0,0,-12,3.4,'#6a4a2c'); g.fillStyle='#8a8a92'; [[-2,-9],[2,-7],[-1,-12]].forEach(p=>g.fillRect(p[0],p[1],1.4,1.4)); }
  g.restore();
}
function drawHead(g,o,front,back){
  const skin=o.headColor||'#d8b08a', hy=-11.5;
  const hairC=o.hair||o.accent||'#2a2018';
  // back layers of headgear
  if(o.head==='hood'){ g.fillStyle=o.hood||o.cloak||'#2a3a30'; g.beginPath(); g.arc(0,hy-.5,7.4,0,7); g.fill(); g.strokeStyle=OUT; g.lineWidth=1.1; g.stroke(); }
  if(o.ears){ g.fillStyle=skin; [-1,1].forEach(s=>{ g.beginPath(); g.moveTo(s*4.5,hy-1); g.lineTo(s*11,hy-4); g.lineTo(s*5,hy+2); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=.9; g.stroke(); }); }
  if(o.head==='horns'){ g.strokeStyle='#e0d8c0'; g.lineWidth=2.6; g.lineCap='round'; [-1,1].forEach(s=>{ g.beginPath(); g.moveTo(s*3.5,hy-4); g.quadraticCurveTo(s*9,hy-6,s*7,hy-13); g.stroke(); }); }
  // head
  const hg=g.createRadialGradient(-1.6,hy-2,1,0,hy,6.4); hg.addColorStop(0,shade(skin.startsWith('#')?skin:'#d8b08a',.22)); hg.addColorStop(1,skin);
  g.fillStyle=hg; g.beginPath(); g.arc(0,hy,5.6,0,7); g.fill(); g.strokeStyle=OUT; g.lineWidth=1.1; g.stroke();
  if(o.head==='skull'){ g.fillStyle='#2a2630'; g.beginPath(); g.ellipse(-2.3,hy-.5,1.7,2.1,0,0,7); g.ellipse(2.3,hy-.5,1.7,2.1,0,0,7); g.fill(); g.fillRect(-1,hy+1.6,2,1.2); g.fillStyle='#e8e0c8'; g.fillRect(-2.6,hy+3.6,5.2,2); g.strokeStyle='rgba(0,0,0,.5)'; g.lineWidth=.6; for(let i=-2;i<=2;i++){ g.beginPath(); g.moveTo(i,hy+3.6); g.lineTo(i,hy+5.6); g.stroke(); } }
  // hair / helm / hat (top)
  if(o.head==='hair'){ g.fillStyle=hairC; g.beginPath(); g.arc(0,hy-1.2,5.9,Math.PI*1.02,-0.02); g.fill(); if(back){ g.beginPath(); g.arc(0,hy,5.9,0,7); g.fill(); } g.strokeStyle=OUT; g.lineWidth=.9; g.stroke(); }
  if(o.head==='hood'){ g.fillStyle=o.hood||o.cloak||'#2a3a30'; g.beginPath(); g.arc(0,hy-1,6.8,Math.PI*1.04,-.04); g.lineTo(5.6,hy+2); g.quadraticCurveTo(0,hy+8,-5.6,hy+2); g.closePath(); if(back){ g.beginPath(); g.arc(0,hy,6.8,0,7); } g.fill(); g.strokeStyle=OUT; g.lineWidth=1; g.stroke(); }
  if(o.head==='helm'){ const hc=o.helm||'#9aa0aa'; g.fillStyle=lg(g,-6,0,6,0,[[0,shade(hc,-.25)],[.45,shade(hc,.25)],[1,shade(hc,-.35)]]); g.beginPath(); g.arc(0,hy-.5,6.2,Math.PI,0); g.lineTo(6,hy+3); g.lineTo(-6,hy+3); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=1; g.stroke();
    if(!back){ g.fillStyle='#14101a'; g.fillRect(-4,hy-.5,8,2.2); g.fillRect(-.6,hy-.5,1.2,5); } g.fillStyle=o.plume||'#8c2f39'; g.beginPath(); g.moveTo(-1,hy-6.4); g.quadraticCurveTo(0,hy-12,5,hy-9); g.quadraticCurveTo(2,hy-7,1,hy-6.4); g.closePath(); g.fill(); }
  if(o.head==='wizard'){ const hc=o.hat||'#3a2f70'; g.fillStyle=hc; g.beginPath(); g.ellipse(0,hy-3,9.4,2.6,0,0,7); g.fill(); g.strokeStyle=OUT; g.lineWidth=1; g.stroke();
    g.fillStyle=lg(g,-6,0,6,0,[[0,shade(hc,-.2)],[1,shade(hc,.18)]]); g.beginPath(); g.moveTo(-5.6,hy-3.5); g.quadraticCurveTo(-3,hy-12,3,hy-19); g.quadraticCurveTo(4,hy-11,5.6,hy-3.5); g.closePath(); g.fill(); g.stroke();
    g.fillStyle='#e8c24a'; g.fillRect(-5.4,hy-5.4,10.8,1.8); g.fillStyle='#ffe08a'; g.fillRect(0,hy-12,1.6,1.6); }
  if(o.head==='cap'){ g.fillStyle=o.hat||'#7a3b2a'; g.beginPath(); g.arc(0,hy-1.2,5.9,Math.PI,0); g.fill(); g.fillRect(-6,hy-2,12,1.8); g.strokeStyle=OUT; g.lineWidth=.9; g.stroke(); }
  if(o.beard&&front){ g.fillStyle=o.beard; g.beginPath(); g.moveTo(-4.5,hy+1); g.quadraticCurveTo(0,hy+9,4.5,hy+1); g.quadraticCurveTo(0,hy+3,-4.5,hy+1); g.fill(); }
}
function drawFace(g,o,dir){
  const hy=-11.5;
  const eyeC=o.eye;
  const draw=(x)=>{ if(eyeC){ glowDot(g,x,hy-.4,1.3,eyeC); } else { g.fillStyle='#fff'; g.fillRect(x-1.2,hy-1.6,2.4,2.6); g.fillStyle='#1a1420'; g.fillRect(x-.5,hy-1,1.3,1.8); } };
  if(o.head==='skull') return;
  if(dir==='down'){ draw(-2.3); draw(2.3); g.strokeStyle='rgba(60,20,20,.7)'; g.lineWidth=.8; g.beginPath(); g.moveTo(-1.4,hy+2.8); g.lineTo(1.4,hy+2.8); g.stroke();
    if(o.tusks){ g.fillStyle='#f4eede'; g.beginPath(); g.moveTo(-3,hy+2.6); g.lineTo(-2.2,hy+5.6); g.lineTo(-1.3,hy+2.6); g.fill(); g.beginPath(); g.moveTo(3,hy+2.6); g.lineTo(2.2,hy+5.6); g.lineTo(1.3,hy+2.6); g.fill(); } }
  else { draw(2.6); g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(5,hy+.4,1.4,1.4); if(o.tusks){ g.fillStyle='#f4eede'; g.beginPath(); g.moveTo(3,hy+2.6); g.lineTo(4.4,hy+5.4); g.lineTo(4.8,hy+2.4); g.fill(); } }
}
function drawHumanoid(g,cx,cy,o){
  const s=o.scale||1, dir=o.dir||'down', f=o.frame||0, back=dir==='up', side=dir==='left'||dir==='right';
  const sw=f===1?1:(f===2?-1:0), bob=f?-0.7:0;
  const skin=o.headColor||'#d8b08a', body=o.bodyColor||'#6b3a2a', pants=o.pants||shade(body.startsWith('#')?body:'#5a3a2a',-.35), boot=o.accent||'#2a2018';
  g.save(); g.translate(cx,cy); g.scale(s,s);
  g.fillStyle='rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(0,14,9.5,3.4,0,0,7); g.fill();
  if(o.aura){ g.strokeStyle=o.aura; g.lineWidth=1.4; g.globalAlpha=.75; g.beginPath(); g.ellipse(0,14,15,5.4,0,0,7); g.stroke(); g.globalAlpha=1; }
  if(dir==='left') g.scale(-1,1);
  if(o.wings&&!side){ g.fillStyle=o.wings; [-1,1].forEach(sg=>{ g.beginPath(); g.moveTo(sg*3,-6); g.quadraticCurveTo(sg*18,-20,sg*20,-3); g.lineTo(sg*14,-6); g.lineTo(sg*13,0); g.lineTo(sg*8,-3); g.lineTo(sg*5,3); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=1; g.stroke(); }); }
  // cape behind (front and side)
  if(o.cloak&&!back){ g.fillStyle=o.cloak; g.beginPath(); g.moveTo(-6.5,-5); g.lineTo(6.5,-5); g.lineTo(side?3:9,10+Math.abs(sw)); g.lineTo(side?-8:-9,10-Math.abs(sw)); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=1; g.stroke(); }
  // legs
  if(!o.robe){
    if(side){ const a=sw*2.6; limb(g,-0.5,5+bob,-0.5-a,12.6,3.8,pants); limb(g,0.5,5+bob,0.5+a,12.6,3.8,pants); g.fillStyle=boot; g.fillRect(-0.5-a-1.6,11.8,5,2.4); g.fillRect(0.5+a-1.6,11.8,5,2.4); }
    else { const l1=12.6-(sw>0?1.8:0), l2=12.6-(sw<0?1.8:0); limb(g,-2.8,5+bob,-2.8,l1,3.7,pants); limb(g,2.8,5+bob,2.8,l2,3.7,pants); g.fillStyle=boot; g.fillRect(-5,l1-.8,4.4,2.6); g.fillRect(.6,l2-.8,4.4,2.6); g.strokeStyle=OUT; g.lineWidth=.7; g.strokeRect(-5,l1-.8,4.4,2.6); g.strokeRect(.6,l2-.8,4.4,2.6); }
  }
  // torso
  const tw=side?4.6:6.8;
  g.fillStyle=lg(g,-tw,0,tw,0,[[0,shade(body.startsWith('#')?body:'#6b3a2a',.18)],[.6,body],[1,shade(body.startsWith('#')?body:'#6b3a2a',-.28)]]);
  g.beginPath(); g.moveTo(-tw,-5+bob); g.quadraticCurveTo(0,-7+bob,tw,-5+bob); g.lineTo(tw*.82,o.robe?12:6); g.lineTo(-tw*.82,o.robe?12:6); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=1.1; g.stroke();
  if(o.robe&&!side){ g.strokeStyle='rgba(0,0,0,.25)'; g.lineWidth=.8; g.beginPath(); g.moveTo(0,4); g.lineTo(0,12); g.stroke(); }
  if(o.ribs&&!back){ g.strokeStyle='rgba(30,26,36,.7)'; g.lineWidth=1; for(let i=0;i<3;i++){ g.beginPath(); g.moveTo(-tw*.7,-2+i*3); g.lineTo(tw*.7,-2+i*3); g.stroke(); } }
  if(o.apron&&!back){ g.fillStyle=o.apron; g.fillRect(-tw*.6,-1,tw*1.2,8); g.strokeStyle=OUT; g.lineWidth=.8; g.strokeRect(-tw*.6,-1,tw*1.2,8); }
  g.fillStyle=o.belt||'#3a2a18'; if(!o.robe){ g.fillRect(-tw*.84,3,tw*1.68,2.2); g.fillStyle='#d8b040'; g.fillRect(-1,3,2,2.2); }
  if(o.pads&&!side){ [-1,1].forEach(sg=>{ g.fillStyle=lg(g,sg*5,-8,sg*10,-2,[[0,shade(o.helm||'#9aa0aa',.25)],[1,shade(o.helm||'#9aa0aa',-.3)]]); g.beginPath(); g.ellipse(sg*7.4,-5,3.4,2.6,0,0,7); g.fill(); g.strokeStyle=OUT; g.lineWidth=.9; g.stroke(); }); }
  // cape in back view covers torso
  if(o.cloak&&back){ g.fillStyle=o.cloak; g.beginPath(); g.moveTo(-6.6,-5); g.lineTo(6.6,-5); g.lineTo(8.5,10+Math.abs(sw)); g.lineTo(-8.5,10-Math.abs(sw)); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=1.1; g.stroke(); g.strokeStyle='rgba(0,0,0,.25)'; g.lineWidth=.8; g.beginPath(); g.moveTo(0,-4); g.lineTo(0,10); g.stroke(); }
  // arms
  const armCol=o.sleeve||body;
  if(!side){
    const la=4+sw*2.2, ra=4-sw*2.2;
    limb(g,-tw-.8,-4+bob,-tw-1.6,la,3.2,armCol); limb(g,tw+.8,-4+bob,tw+1.6,ra,3.2,armCol);
    g.fillStyle=skin; g.beginPath(); g.arc(-tw-1.6,la+1.2,1.7,0,7); g.fill(); g.beginPath(); g.arc(tw+1.6,ra+1.2,1.7,0,7); g.fill();
    if(o.shield&&!back){ g.fillStyle=lg(g,-14,-4,-6,6,[[0,shade(o.shield,.2)],[1,shade(o.shield,-.3)]]); g.beginPath(); g.moveTo(-14,-4); g.lineTo(-6,-4); g.lineTo(-6,3); g.quadraticCurveTo(-10,8.5,-14,3); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=1; g.stroke(); g.fillStyle='#e0c060'; g.fillRect(-10.4,-2,1.6,6); }
    if(o.wtype&&o.wtype!=='none'){ if(back) drawWeapon(g,o.wtype,o.weapon||'#ccc',-tw-4,2,-.5,o.glow); else drawWeapon(g,o.wtype,o.weapon||'#ccc',tw+1.8,ra+1,0.28,o.glow); }
  } else {
    const a=sw*2.4;
    limb(g,0,-4+bob,3+a,2,3.2,armCol); g.fillStyle=skin; g.beginPath(); g.arc(3+a,3,1.7,0,7); g.fill();
    if(o.wtype&&o.wtype!=='none') drawWeapon(g,o.wtype,o.weapon||'#ccc',4+a,2,0.9,o.glow);
    if(o.shield){ g.fillStyle=shade(o.shield,-.1); g.beginPath(); g.ellipse(-1,0,3,6,0,0,7); g.fill(); g.strokeStyle=OUT; g.lineWidth=.9; g.stroke(); }
  }
  if(o.robe){ // long skirt over legs
    g.fillStyle=lg(g,-8,0,8,0,[[0,shade(body.startsWith('#')?body:'#4a3c8a',.1)],[1,shade(body.startsWith('#')?body:'#4a3c8a',-.3)]]);
    g.beginPath(); g.moveTo(-tw*.82,5); g.lineTo(tw*.82,5); g.lineTo(side?5:8.5,13.4); g.lineTo(side?-5:-8.5,13.4+Math.abs(sw)*.6); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=1.1; g.stroke(); g.fillStyle='#e8c24a'; g.fillRect(side?-5:-8.5,12,side?10:17,1.4); }
  // head
  g.save(); if(bob) g.translate(0,bob*.6);
  if(side) g.translate(0.8,0);
  drawHead(g,o,!back,back);
  if(!back) drawFace(g,o,dir);
  g.restore();
  g.restore();
}
function drawOrcish(g,cx,cy,o){ drawHumanoid(g,cx,cy,{...o,scale:(o.scale||1)*1.15}); }

function drawBeast(g,cx,cy,o){
  const s=o.scale||1, f=o.frame||0, rat=o.species==='rat';
  g.save(); g.translate(cx,cy); g.scale(s,s); if(o.dir==='left') g.scale(-1,1);
  g.fillStyle='rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(0,11,12,3.6,0,0,7); g.fill();
  const bob=f===1?-1:(f===2?1:0), leg=f===1?2:(f===2?-2:0);
  const body=o.bodyColor, dark=o.accent||'#333333';
  if(rat){ // tail
    g.strokeStyle='#caa0a0'; g.lineWidth=1.6; g.beginPath(); g.moveTo(-9,3+bob); g.quadraticCurveTo(-18,-1,-15,7); g.stroke(); }
  else { g.fillStyle=body; g.beginPath(); g.moveTo(-9,0+bob); g.quadraticCurveTo(-18,-8+bob,-16,3+bob); g.quadraticCurveTo(-12,2+bob,-9,4+bob); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=1; g.stroke(); }
  // legs
  limb(g,-6,6+bob,-6-leg,11,3,dark); limb(g,6,6+bob,6+leg,11,3,dark); limb(g,-2,6+bob,-2+leg,11.4,3,shade(dark.startsWith('#')?dark:'#333333',.2)); limb(g,3,6+bob,3-leg,11.4,3,shade(dark.startsWith('#')?dark:'#333333',.2));
  // body
  g.fillStyle=lg(g,0,-5,0,9,[[0,shade(body.startsWith('#')?body:'#666666',.22)],[1,shade(body.startsWith('#')?body:'#666666',-.25)]]);
  g.beginPath(); g.ellipse(0,2+bob,rat?9:11,rat?5:6.4,0,0,7); g.fill(); g.strokeStyle=OUT; g.lineWidth=1.1; g.stroke();
  if(!rat){ g.strokeStyle='rgba(255,255,255,.18)'; g.lineWidth=.8; for(let i=0;i<4;i++){ g.beginPath(); g.moveTo(-6+i*3,-2+bob); g.lineTo(-7+i*3,3+bob); g.stroke(); } }
  // head
  g.fillStyle=lg(g,6,-6,14,4,[[0,shade(body.startsWith('#')?body:'#666666',.15)],[1,body]]);
  g.beginPath(); g.ellipse(10,-1+bob,rat?4.4:5.6,rat?3.4:4.4,0,0,7); g.fill(); g.stroke();
  g.fillStyle=rat?'#e0a8a8':dark; g.beginPath(); g.moveTo(rat?9:10,-5+bob); g.lineTo(rat?10.5:11.5,-10+bob); g.lineTo(rat?13:14,-5+bob); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=.8; g.stroke();
  g.fillStyle=dark; g.beginPath(); g.ellipse(rat?14:15.2,1+bob,rat?1.6:2.4,rat?1.2:1.8,0,0,7); g.fill();
  glowDot(g,11.5,-2+bob,1.1,rat?'#ff6070':'#ff4a3a');
  if(!rat){ g.fillStyle='#f4eede'; g.fillRect(14,2.4+bob,1,1.8); g.fillRect(16,2.4+bob,1,1.6); }
  g.restore();
}
function drawSpider(g,cx,cy,o){
  const s=o.scale||1, f=o.frame||0; g.save(); g.translate(cx,cy); g.scale(s,s);
  g.fillStyle='rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(0,10,12,3.6,0,0,7); g.fill();
  const wob=f===1?2:(f===2?-2:0), body=o.bodyColor, leg=o.accent||'#111';
  for(let side=-1;side<=1;side+=2){ for(let i=0;i<4;i++){ const a=(i-1.5)*0.55, w=(i%2?wob:-wob);
    const kx=side*(7+i*1.6), ky=-6+i*4.2+w*.5, ex=side*(15+i*1.2), ey=-1+i*3.6-w;
    g.strokeStyle=OUT; g.lineWidth=2.8; g.lineCap='round'; g.beginPath(); g.moveTo(side*2,1); g.lineTo(kx,ky-3); g.lineTo(ex,ey+4); g.stroke();
    g.strokeStyle=leg; g.lineWidth=1.4; g.stroke(); } }
  g.fillStyle=lg(g,0,-6,0,10,[[0,shade(body.startsWith('#')?body:'#241f2b',.3)],[1,body]]); g.beginPath(); g.ellipse(0,3,7.6,7,0,0,7); g.fill(); g.strokeStyle=OUT; g.lineWidth=1.1; g.stroke();
  g.fillStyle=o.accent2||'#c33'; g.beginPath(); g.moveTo(0,-1); g.lineTo(2.4,3); g.lineTo(0,7); g.lineTo(-2.4,3); g.closePath(); g.fill();
  g.fillStyle=body; g.beginPath(); g.ellipse(0,-6,4.4,4,0,0,7); g.fill(); g.stroke();
  glowDot(g,-1.8,-7.2,.9,'#ff4040'); glowDot(g,1.8,-7.2,.9,'#ff4040'); glowDot(g,-.6,-8.2,.6,'#ff8080'); glowDot(g,.6,-8.2,.6,'#ff8080');
  g.fillStyle='#e8e0d0'; g.fillRect(-2,-3,1,2.4); g.fillRect(1,-3,1,2.4);
  g.restore();
}
function drawGhost(g,cx,cy,o){
  const s=o.scale||1, t=(o.t||0); g.save(); g.translate(cx,cy); g.scale(s,s);
  const wob=Math.sin(t/260)*2.2, sway=Math.sin(t/430)*2;
  g.fillStyle='rgba(120,160,220,.12)'; g.beginPath(); g.ellipse(0,12,9,3,0,0,7); g.fill();
  const gr=g.createLinearGradient(0,-16,0,12); gr.addColorStop(0,'rgba(215,235,255,.88)'); gr.addColorStop(.6,'rgba(150,185,235,.55)'); gr.addColorStop(1,'rgba(110,150,220,0)');
  g.fillStyle=gr; g.beginPath(); g.moveTo(-8,0+wob); g.quadraticCurveTo(-10,-16,0,-16+wob*.4); g.quadraticCurveTo(10,-16,8,0+wob);
  g.quadraticCurveTo(10+sway,6,6+sway,12); g.quadraticCurveTo(3,8,0+sway,13); g.quadraticCurveTo(-3,8,-6+sway,12); g.quadraticCurveTo(-10+sway,6,-8,0+wob); g.closePath(); g.fill();
  g.strokeStyle='rgba(220,240,255,.5)'; g.lineWidth=1; g.stroke();
  g.fillStyle='rgba(120,160,220,.35)'; g.beginPath(); g.ellipse(-9,1+wob,3,5,.4,0,7); g.ellipse(9,1+wob,3,5,-.4,0,7); g.fill();
  g.fillStyle='#0e1a30'; g.beginPath(); g.ellipse(-3,-9+wob*.4,2,2.8,0,0,7); g.ellipse(3,-9+wob*.4,2,2.8,0,0,7); g.fill(); g.beginPath(); g.ellipse(0,-3+wob*.4,1.8,2.6,0,0,7); g.fill();
  glowDot(g,-3,-9+wob*.4,1,o.accent2||'#9ff'); glowDot(g,3,-9+wob*.4,1,o.accent2||'#9ff');
  g.restore();
}
function drawDragonish(g,cx,cy,o){
  const s=o.scale||1, f=o.frame||0; g.save(); g.translate(cx,cy); g.scale(s,s);
  g.fillStyle='rgba(0,0,0,.42)'; g.beginPath(); g.ellipse(0,15,16,4.6,0,0,7); g.fill();
  const flap=f===1?-7:(f===2?6:0), body=o.bodyColor, acc=o.accent||'#3f1010';
  // wings w/ membrane + fingers
  [-1,1].forEach(sg=>{ const tipx=sg*22, tipy=-14-sg*flap*(sg>0?-1:1)*.0-flap;
    g.fillStyle=lg(g,0,-14,0,4,[[0,shade(acc.startsWith('#')?acc:'#3f1010',.15)],[1,acc]]); g.beginPath(); g.moveTo(sg*3,-3); g.lineTo(tipx,tipy); g.lineTo(sg*19,-4+flap*.3); g.lineTo(sg*14,0); g.lineTo(sg*9,3); g.closePath(); g.fill(); g.strokeStyle=OUT; g.lineWidth=1; g.stroke();
    g.strokeStyle='rgba(0,0,0,.45)'; g.lineWidth=.9; g.beginPath(); g.moveTo(sg*3,-3); g.lineTo(sg*16,-6+flap*.3); g.moveTo(sg*3,-3); g.lineTo(sg*12,-1); g.stroke(); });
  // tail with spikes
  g.strokeStyle=OUT; g.lineWidth=5.4; g.lineCap='round'; g.beginPath(); g.moveTo(-8,6); g.quadraticCurveTo(-18,10,-15,16); g.stroke(); g.strokeStyle=body; g.lineWidth=3.6; g.stroke();
  g.fillStyle='#e8c070'; [[-10,6],[-14,9],[-16,13]].forEach(p=>{ g.beginPath(); g.moveTo(p[0],p[1]-1); g.lineTo(p[0]-1,p[1]-4); g.lineTo(p[0]+1.5,p[1]-1); g.fill(); });
  // body
  g.fillStyle=lg(g,-10,-6,10,12,[[0,shade(body.startsWith('#')?body:'#7a2020',.22)],[.6,body],[1,shade(body.startsWith('#')?body:'#7a2020',-.3)]]);
  g.beginPath(); g.ellipse(0,4,11,9,0,0,7); g.fill(); g.strokeStyle=OUT; g.lineWidth=1.2; g.stroke();
  g.fillStyle='#e8c070'; g.beginPath(); g.ellipse(2,7,6,5,0,0,7); g.fill(); g.strokeStyle='rgba(120,80,20,.5)'; g.lineWidth=.8; for(let i=0;i<3;i++){ g.beginPath(); g.moveTo(-3,4+i*2.4); g.lineTo(7,4+i*2.4); g.stroke(); }
  g.strokeStyle='rgba(0,0,0,.2)'; for(let i=0;i<5;i++){ g.beginPath(); g.arc(-4+i*2.5,-1,1.6,0,Math.PI); g.stroke(); }
  limb(g,-5,10,-6,15,3.6,acc); limb(g,5,10,6,15,3.6,acc);
  // head
  g.fillStyle=lg(g,6,-10,16,2,[[0,shade(body.startsWith('#')?body:'#7a2020',.2)],[1,body]]); g.beginPath(); g.moveTo(7,-6); g.quadraticCurveTo(14,-12,19,-5); g.lineTo(21,-1); g.lineTo(13,0); g.quadraticCurveTo(7,1,7,-6); g.closePath(); g.fill(); g.stroke();
  g.fillStyle='#e8e0c8'; g.beginPath(); g.moveTo(8,-12); g.lineTo(10,-6); g.lineTo(7,-6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(12,-12); g.lineTo(13,-6); g.lineTo(10.5,-6); g.closePath(); g.fill();
  glowDot(g,13.5,-5,1.4,o.accent2||'#ffcf4a'); g.fillStyle='#f4eede'; g.fillRect(16,-1.6,1,2); g.fillRect(18,-1.6,1,1.8);
  g.fillStyle='#2a0a0a'; g.fillRect(19.2,-4,1,1);
  g.restore();
}
const MONSTER_ART={
  rat:    {draw:drawBeast,  species:'rat', bodyColor:'#6e5a4a', accent:'#3f3228', scale:0.72},
  goblin: {draw:drawHumanoid, bodyColor:'#5a7a3a', headColor:'#79b05a', pants:'#4a3a24', accent:'#2c2418', head:'cap', hat:'#6a3a28', ears:true, wtype:'dagger', weapon:'#b4b4bc', eye:'#ffe45a', scale:0.88},
  wolf:   {draw:drawBeast,  bodyColor:'#7a7e88', accent:'#3a3d46', scale:1.05},
  spider: {draw:drawSpider, bodyColor:'#2a2230', accent:'#120e16', accent2:'#c33', scale:1},
  skeleton:{draw:drawHumanoid, bodyColor:'#d8d3c4', headColor:'#eee6d2', pants:'#b8b2a0', accent:'#8a8474', head:'skull', ribs:true, wtype:'sword', weapon:'#a8aeb6', eye:'#7ff', shield:'#6a5a44', scale:0.95},
  ghost:  {draw:drawGhost,  accent2:'#aef', scale:1.1},
  orc:    {draw:drawOrcish, bodyColor:'#6a7a42', headColor:'#74884a', pants:'#4a3a28', accent:'#2b2418', head:'hair', hair:'#1c1a14', tusks:true, wtype:'axe', weapon:'#b0b4ba', pads:true, helm:'#6a6a72', belt:'#5a3a20', eye:'#ff7a3a', scale:1},
  demon:  {draw:drawHumanoid, bodyColor:'#7a2228', headColor:'#a0322e', pants:'#4a1418', accent:'#240808', head:'horns', wtype:'sword', weapon:'#ffb347', glow:'#ff7a2a', wings:'#4a1018', eye:'#ffd23a', aura:'rgba(255,80,40,.5)', scale:1.1},
  druid:  {draw:drawHumanoid, bodyColor:'#4a2c6a', headColor:'#a68ab8', pants:'#2c1a40', accent:'#1c1030', head:'hood', hood:'#2e1c46', robe:true, wtype:'staff', weapon:'#6a4a2c', glow:'#7aff9a', eye:'#7aff9a', scale:0.98},
  dragon: {draw:drawDragonish, bodyColor:'#8a2424', accent:'#3f1010', accent2:'#ffcf4a', scale:1},
};
const PLAYER_PALETTE={
  Wojownik:{bodyColor:'#7c828e', pants:'#4a3a2a', accent:'#2a2018', headColor:'#d8b08a', cloak:'#8c2f39', head:'helm', helm:'#9aa0aa', plume:'#8c2f39', wtype:'sword', weapon:'#d0d4da', shield:'#7a2a30', pads:true, belt:'#3a2a18', sleeve:'#5a5e68'},
  Mag:{bodyColor:'#4a3c8a', accent:'#1c1730', headColor:'#d8b08a', cloak:'#2a1f55', head:'wizard', hat:'#3a2f70', robe:true, wtype:'staff', weapon:'#6a4a2c', glow:'#8fd3ff', beard:'#d8d4e0'},
  'Łotr':{bodyColor:'#35503f', pants:'#2a3a30', accent:'#18120e', headColor:'#d8b08a', cloak:'#1a2e22', head:'hood', hood:'#1f3a2a', wtype:'dagger', weapon:'#cfd3d8', belt:'#2a1c10', sleeve:'#2c4636'},
};
const RARITY_METAL={common:'#9aa0aa',rare:'#78a8f0',epic:'#c985f0',legendary:'#ffb050'};
function buildPlayerLook(){
  const h=S.hero, base={...PLAYER_PALETTE[h.cls]};
  const eq=h.equip||{};
  if(eq.head){ const hm=RARITY_METAL[eq.head.rarity]||'#9aa0aa';
    if(h.cls==='Mag'){ base.hat=shade({common:'#6a58b0',rare:'#4a6ad0',epic:'#a05ad8',legendary:'#e0a030'}[eq.head.rarity]||'#3a2f70',-.2); }
    else if(h.cls==='Łotr'){ base.hood=shade({common:'#6a5238',rare:'#3f7a5a',epic:'#7a4a8a',legendary:'#c08a30'}[eq.head.rarity]||'#1f3a2a',-.2); }
    else { base.head='helm'; base.helm=hm; } }
  if(eq.weapon){ const wm={common:'#d0d4da',rare:'#9cc4ff',epic:'#e0a8ff',legendary:'#ffd070'}[eq.weapon.rarity]; if(h.cls==='Mag'){ base.glow={common:'#8fd3ff',rare:'#7fb0ff',epic:'#e08aff',legendary:'#ffb050'}[eq.weapon.rarity]; } else if(wm) base.weapon=wm; }
  if(eq.chest){ const m=RARITY_METAL[eq.chest.rarity]||'#9aa0aa'; base.bodyColor=shade(m,-.35); base.sleeve=shade(m,-.5); base.pads=true; if(!eq.head&&h.cls==='Wojownik') base.helm=m; }
  if(eq.cloak){ base.cloak=eq.cloak.rarity==='epic'?'#5a2a7a':'#2a3a6a'; }
  if(eq.boots){ base.accent=shade(RARITY_METAL[eq.boots.rarity]||'#9aa0aa',-.55); }
  if(eq.weapon){ const w=eq.weapon; base.weapon=RARITY_METAL[w.rarity]||'#d0d4da'; base.wtype=h.cls==='Mag'?'staff':(h.cls==='Łotr'?'dagger':'sword'); if(h.cls==='Mag') base.glow=RARITY_METAL[w.rarity]||'#8fd3ff'; }
  return base;
}
const NPC_LOOKS={
  blacksmith:{apron:'#5a4632', wtype:'hammer', weapon:'#9aa0aa', head:'hair', hair:'#3a2a1a', beard:'#3a2a1a', pads:false},
  alchemist:{head:'wizard', hat:'#2c6a4a', robe:true, wtype:'staff', weapon:'#6a4a2c', glow:'#7aff9a'},
  innkeeper:{apron:'#e8e0d0', head:'hair', hair:'#6a4a2a', beard:'#6a4a2a', wtype:'none'},
  merchant:{head:'cap', hat:'#2c5a7a', wtype:'none', belt:'#6a4a20'},
  guard:{head:'helm', helm:'#8a909a', plume:'#2c5a8a', wtype:'spear', weapon:'#c4c8ce', shield:'#2c4a7a', pads:true},
  quest:{head:'hood', hood:'#3a3050', wtype:'none'},
};
function npcLook(n){ return {bodyColor:n.color, headColor:'#d8b08a', accent:'#221c30', ...(NPC_LOOKS[n.role]||{head:'hair',hair:'#4a3a2a'})}; }

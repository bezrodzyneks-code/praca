/* ============================================================
   OBJECT SPRITES (authored at 2x, bottom-anchored)
   ============================================================ */
const OBJ_TEX={}, OBJ_VAR={};
function O(w,h,fn){ const c=mkCanvas(w*SPR,h*SPR); const g=c.getContext('2d'); g.scale(SPR,SPR); g.lineJoin='round'; g.lineCap='round'; fn(g,w,h); return c; }
function ol(g,a){ g.strokeStyle='rgba(12,8,18,'+(a||.7)+')'; g.lineWidth=1; g.stroke(); }
function lg(g,x0,y0,x1,y1,stops){ const gr=g.createLinearGradient(x0,y0,x1,y1); stops.forEach(s=>gr.addColorStop(s[0],s[1])); return gr; }
function blob(g,x,y,r,dark,light){
  const gr=g.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r); gr.addColorStop(0,light); gr.addColorStop(1,dark);
  g.fillStyle=gr; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); g.strokeStyle='rgba(8,24,10,.45)'; g.lineWidth=.8; g.stroke();
}
function trunk(g,cx,base,tw,th,c0,c1){
  g.fillStyle=lg(g,cx-tw,0,cx+tw,0,[[0,c0],[.5,c1],[1,c0]]);
  g.beginPath(); g.moveTo(cx-tw,base); g.quadraticCurveTo(cx-tw*.7,base-th*.5,cx-tw*.55,base-th); g.lineTo(cx+tw*.55,base-th); g.quadraticCurveTo(cx+tw*.7,base-th*.5,cx+tw*1.1,base); g.quadraticCurveTo(cx,base+2,cx-tw,base); g.closePath(); g.fill(); ol(g);
  g.strokeStyle='rgba(0,0,0,.3)'; g.lineWidth=.8; for(let i=0;i<3;i++){ g.beginPath(); g.moveTo(cx-tw*.3+i*tw*.3,base-2); g.lineTo(cx-tw*.2+i*tw*.3,base-th*.7); g.stroke(); }
}
function paintOak(g,w,h,v){
  const cx=w/2, base=h-3, R=rngFor('oak'+v);
  trunk(g,cx,base,5.5,24,'#3e2a1b','#6b4a2e');
  const sets=[
    [[-10,-30,11],[10,-31,11],[0,-27,13],[-4,-42,12],[8,-44,9],[-12,-41,8]],
    [[-9,-28,12],[9,-30,12],[0,-38,14],[-1,-27,11],[-10,-42,9],[10,-43,9]],
  ][v%2];
  const pal=[['#1d4720','#2f6c2e'],['#235328','#3b7c35'],['#2a6030','#4a8f3d']];
  sets.forEach((b,i)=>{ const p=pal[i%3]; blob(g,cx+b[0],base+b[1],b[2],p[0],p[1]); });
  g.fillStyle='rgba(190,235,120,.35)'; for(let i=0;i<14;i++){ g.fillRect(cx-16+R()*32,base-52+R()*30,1.3,1.3); }
  g.fillStyle='rgba(0,0,0,.18)'; for(let i=0;i<8;i++){ g.fillRect(cx-14+R()*28,base-38+R()*20,1.5,1.5); }
}
function paintPine(g,w,h){
  const cx=w/2, base=h-3;
  trunk(g,cx,base,3.6,10,'#3a2818','#5c4129');
  for(let i=0;i<4;i++){
    const y=base-8-i*11, half=15-i*2.8;
    g.fillStyle=lg(g,cx-half,0,cx+half,0,[[0,'#17402a'],[.55,'#2a6a3e'],[1,'#143a26']]);
    g.beginPath(); g.moveTo(cx,y-17); g.lineTo(cx+half,y); g.quadraticCurveTo(cx,y+3,cx-half,y); g.closePath(); g.fill(); ol(g,.55);
    g.fillStyle='rgba(180,230,150,.18)'; g.beginPath(); g.moveTo(cx-1,y-16); g.lineTo(cx-half*.5,y-2); g.lineTo(cx-1,y-6); g.closePath(); g.fill();
  }
}
function paintDead(g,w,h,v){
  const cx=w/2, base=h-3;
  g.strokeStyle='rgba(10,6,12,.8)'; g.lineWidth=7; g.beginPath(); g.moveTo(cx,base); g.quadraticCurveTo(cx+(v?4:-4),base-14,cx,base-30); g.stroke();
  g.strokeStyle='#4a392c'; g.lineWidth=5; g.stroke();
  g.strokeStyle='#6a5543'; g.lineWidth=1.4; g.beginPath(); g.moveTo(cx-1.5,base); g.quadraticCurveTo(cx+(v?3:-5),base-14,cx-1.5,base-28); g.stroke();
  const br=[[-1,-14,-12,-24],[1,-18,13,-30],[0,-26,-9,-40],[0,-28,8,-42],[-1,-21,-15,-22],[1,-30,2,-48]];
  br.forEach(b=>{ g.strokeStyle='rgba(10,6,12,.8)'; g.lineWidth=3.6; g.beginPath(); g.moveTo(cx+b[0],base+b[1]); g.lineTo(cx+b[2],base+b[3]); g.stroke(); g.strokeStyle='#4a392c'; g.lineWidth=2.2; g.stroke();
    g.strokeStyle='#4a392c'; g.lineWidth=1.2; g.beginPath(); g.moveTo(cx+b[2],base+b[3]); g.lineTo(cx+b[2]*1.2,base+b[3]-4); g.stroke(); });
  g.fillStyle='rgba(120,150,110,.5)'; g.beginPath(); g.ellipse(cx-9,base-24,3,5,0,0,7); g.fill();
}
function paintBush(g,w,h,v){
  const cx=w/2, base=h-3;
  blob(g,cx-7,base-8,8,'#1f4422','#356a30'); blob(g,cx+7,base-8,8,'#1f4422','#356a30'); blob(g,cx,base-12,9,'#25502a','#41803a');
  if(v){ g.fillStyle='#d94a5a'; [[-6,-12],[4,-8],[8,-14],[-1,-6]].forEach(p=>{ g.beginPath(); g.arc(cx+p[0],base+p[1],1.5,0,7); g.fill(); }); }
}
function paintRock(g,w,h,v){
  const cx=w/2, base=h-3;
  const shapes=[[[-12,0],[-14,-9],[-6,-17],[5,-19],[13,-10],[14,0]],[[-14,0],[-12,-12],[0,-20],[12,-12],[15,0]],[[-10,0],[-12,-8],[-4,-12],[4,-16],[12,-8],[11,0]]][v%3];
  g.fillStyle=lg(g,cx-14,base-20,cx+14,base,[[0,'#8a8a96'],[.5,'#5e5e6a'],[1,'#3e3e48']]);
  g.beginPath(); shapes.forEach((p,i)=>{ if(i===0) g.moveTo(cx+p[0],base+p[1]); else g.lineTo(cx+p[0],base+p[1]); }); g.closePath(); g.fill(); ol(g);
  g.fillStyle='rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(cx-8,base-10); g.lineTo(cx-3,base-17); g.lineTo(cx+3,base-15); g.lineTo(cx-4,base-9); g.closePath(); g.fill();
  g.fillStyle='rgba(80,130,70,.5)'; g.beginPath(); g.ellipse(cx+6,base-3,5,2.2,0,0,7); g.fill();
  g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=.8; g.beginPath(); g.moveTo(cx+2,base-12); g.lineTo(cx+5,base-5); g.stroke();
}
function paintStoneWall(g,w,h,v){
  g.fillStyle=lg(g,0,0,0,32,[[0,'#4a4654'],[1,'#35323f']]); g.fillRect(0,0,32,32);
  const R=rngFor('wall'+v);
  for(let r=0;r<4;r++){ const off=r%2?8:0; for(let c=-1;c<3;c++){ const x=c*16+off; g.fillStyle=shade('#4a4654',(R()-.5)*.25); g.fillRect(x+.6,r*8+.6,15,7); g.fillStyle='rgba(255,255,255,.08)'; g.fillRect(x+.6,r*8+.6,15,1); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(x+.6,r*8+6.6,15,1); } }
  g.fillStyle='rgba(70,110,60,.35)'; g.fillRect(R()*20,26,8,5); 
  if(v===0){ g.fillStyle=lg(g,0,0,0,7,[[0,'#7a7686'],[1,'#58546a']]); g.fillRect(0,0,32,7); g.fillStyle='rgba(255,255,255,.25)'; g.fillRect(0,0,32,1.2); g.fillStyle='rgba(0,0,0,.4)'; g.fillRect(0,7,32,1.2); }
  g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,29,32,3);
}
function paintBuilding(g,w,h,v){
  // sprite is 40 wide, tile occupies x 4..36, 40 tall (8px eave above tile)
  const X=4;
  if(v<4){
    const le=v&1, re=(v&2)>>1;
    const x0=X-(le?4:0), x1=X+32+(re?4:0);
    g.fillStyle=lg(g,0,2,0,38,[[0,'#9a4a34'],[.5,'#7a3626'],[1,'#5a2418']]);
    g.beginPath(); g.moveTo(x0,40); g.lineTo(x0,4); g.lineTo(x1,4); g.lineTo(x1,40); g.closePath(); g.fill();
    for(let r=0;r<5;r++){ const y=6+r*7; for(let c=-1;c<6;c++){ const sx=x0+c*8+(r%2?4:0); g.fillStyle=shade('#8a4030',((c+r)%3-1)*.08); g.beginPath(); g.moveTo(sx,y); g.lineTo(sx+8,y); g.lineTo(sx+8,y+5); g.quadraticCurveTo(sx+4,y+8,sx,y+5); g.closePath(); g.fill(); g.strokeStyle='rgba(0,0,0,.28)'; g.lineWidth=.7; g.stroke(); } }
    g.save(); g.beginPath(); g.rect(x0,0,x1-x0,40); g.clip(); g.restore();
    g.fillStyle='#d8b070'; g.fillRect(x0,2,x1-x0,2.5); g.fillStyle='rgba(255,255,255,.3)'; g.fillRect(x0,2,x1-x0,.8);
    g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(x0,37,x1-x0,3);
    return;
  }
  g.fillStyle='#cdb98f'; g.fillRect(X,8,32,32);
  g.fillStyle=lg(g,X,8,X+32,8,[[0,'rgba(255,255,255,.12)'],[1,'rgba(0,0,0,.12)']]); g.fillRect(X,8,32,32);
  g.fillStyle='#4e3626'; g.fillRect(X,8,3,32); g.fillRect(X+29,8,3,32); g.fillRect(X,8,32,3); g.fillRect(X,35,32,3);
  g.fillStyle='#6a6a74'; g.fillRect(X,36,32,4); g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=.7; for(let i=0;i<4;i++){ g.beginPath(); g.moveTo(X+i*8,36); g.lineTo(X+i*8,40); g.stroke(); }
  if(v===5){
    g.fillStyle='#2a1c12'; g.beginPath(); g.moveTo(X+9,40); g.lineTo(X+9,19); g.quadraticCurveTo(X+16,10,X+23,19); g.lineTo(X+23,40); g.closePath(); g.fill();
    g.fillStyle=lg(g,X+10,0,X+22,0,[[0,'#6a4a2c'],[1,'#4e341e']]); g.beginPath(); g.moveTo(X+10.5,40); g.lineTo(X+10.5,19.5); g.quadraticCurveTo(X+16,12,X+21.5,19.5); g.lineTo(X+21.5,40); g.closePath(); g.fill();
    g.strokeStyle='rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(X+16,14); g.lineTo(X+16,40); g.stroke(); g.fillStyle='#e0b84a'; g.beginPath(); g.arc(X+19,29,1.2,0,7); g.fill();
  } else if(v>=6){
    g.fillStyle='#4e3626'; g.fillRect(X+8,14,16,14); g.fillStyle='#ffd27a'; g.fillRect(X+9.5,15.5,6,11); g.fillRect(X+16.5,15.5,6,11);
    g.fillStyle='rgba(255,255,255,.35)'; g.fillRect(X+9.5,15.5,6,2); g.fillStyle='rgba(120,60,10,.35)'; g.fillRect(X+9.5,22,6,4.5); g.fillRect(X+16.5,22,6,4.5);
    g.fillStyle='#6a4a2c'; g.fillRect(X+6,28,20,2.4);
  } else { g.strokeStyle='rgba(78,54,38,.5)'; g.lineWidth=1; g.beginPath(); g.moveTo(X+3,24); g.lineTo(X+29,24); g.stroke(); }
}
function paintFence(g,w,h,v){
  const base=h-3;
  const post=(x)=>{ g.fillStyle=lg(g,x-2.5,0,x+2.5,0,[[0,'#4a3624'],[1,'#6e5236']]); g.fillRect(x-2.5,base-24,5,24); ol(g,.5); g.fillStyle='#7a5c3c'; g.fillRect(x-2.5,base-24,5,2); };
  if(v===0){ [8,18].forEach(y=>{ g.fillStyle=lg(g,0,base-y,0,base-y+4,[[0,'#7a5c3c'],[1,'#4a3624']]); g.fillRect(0,base-y-2,32,4); ol(g,.4); }); post(3); post(29); }
  else { post(16); [8,18].forEach(y=>{ g.fillStyle='#6e5236'; g.fillRect(10,base-y-2,12,4); }); }
}
function paintGrave(g,w,h,v){
  const cx=w/2, base=h-3; g.fillStyle=lg(g,cx-8,0,cx+8,0,[[0,'#8a8a94'],[1,'#5a5a66']]);
  g.beginPath();
  if(v===0){ g.moveTo(cx-7,base); g.lineTo(cx-7,base-15); g.arc(cx,base-15,7,Math.PI,0); g.lineTo(cx+7,base); }
  else if(v===1){ g.rect(cx-2.5,base-26,5,26); g.rect(cx-8,base-20,16,5); }
  else { g.moveTo(cx-8,base); g.lineTo(cx-7,base-18); g.lineTo(cx-1,base-22); g.lineTo(cx+3,base-14); g.lineTo(cx+8,base-16); g.lineTo(cx+7,base); }
  g.closePath(); g.fill(); ol(g);
  g.fillStyle='rgba(255,255,255,.2)'; g.fillRect(cx-6,base-14,2,10); g.fillStyle='rgba(70,110,60,.5)'; g.fillRect(cx-7,base-3,14,3);
  g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=.9; g.beginPath(); g.moveTo(cx-3,base-12); g.lineTo(cx+3,base-12); g.moveTo(cx-3,base-8); g.lineTo(cx+2,base-8); g.stroke();
}
function paintCrate(g,w,h){ const b=h-3;
  g.fillStyle=lg(g,0,b-24,0,b,[[0,'#8a6538'],[1,'#5c4022']]); g.fillRect(5,b-24,22,22); ol(g);
  g.strokeStyle='#3a2915'; g.lineWidth=2; g.strokeRect(6,b-23,20,20); g.beginPath(); g.moveTo(6,b-23); g.lineTo(26,b-3); g.moveTo(26,b-23); g.lineTo(6,b-3); g.stroke();
  g.fillStyle='rgba(255,255,255,.2)'; g.fillRect(5,b-24,22,2); g.fillStyle='#b0a060'; [[7,-22],[24,-22],[7,-5],[24,-5]].forEach(p=>g.fillRect(p[0]-.5,b+p[1],1.6,1.6)); }
function paintBarrel(g,w,h){ const b=h-3;
  g.fillStyle=lg(g,6,0,26,0,[[0,'#4a3018'],[.45,'#8a5c30'],[1,'#3e2812']]); g.beginPath(); g.moveTo(8,b); g.quadraticCurveTo(3,b-12,8,b-25); g.lineTo(24,b-25); g.quadraticCurveTo(29,b-12,24,b); g.closePath(); g.fill(); ol(g);
  g.fillStyle='#6a4a28'; g.beginPath(); g.ellipse(16,b-25,8,3,0,0,7); g.fill(); ol(g,.5);
  g.strokeStyle='#2c2c34'; g.lineWidth=2; [b-5,b-12,b-19].forEach(y=>{ g.beginPath(); g.moveTo(5,y); g.quadraticCurveTo(16,y+3,27,y); g.stroke(); }); }
function paintWell(g,w,h){ const b=h-3, cx=w/2;
  g.fillStyle=lg(g,cx-18,0,cx+18,0,[[0,'#6a6a74'],[.5,'#8a8a96'],[1,'#505058']]); g.beginPath(); g.ellipse(cx,b-8,17,9,0,0,7); g.fill(); ol(g);
  g.fillStyle='#14304a'; g.beginPath(); g.ellipse(cx,b-9,11,5.5,0,0,7); g.fill(); g.fillStyle='rgba(120,190,230,.35)'; g.beginPath(); g.ellipse(cx-2,b-10,6,2,0,0,7); g.fill();
  g.fillStyle='#4a3624'; g.fillRect(cx-17,b-34,3.4,26); g.fillRect(cx+13.6,b-34,3.4,26); g.fillStyle='#6a4a2c'; g.beginPath(); g.moveTo(cx-20,b-33); g.lineTo(cx,b-44); g.lineTo(cx+20,b-33); g.closePath(); g.fill(); ol(g);
  g.strokeStyle='#caa05a'; g.lineWidth=1.2; g.beginPath(); g.moveTo(cx,b-34); g.lineTo(cx,b-22); g.stroke(); g.fillStyle='#6a4a2c'; g.fillRect(cx-3,b-22,6,5); }
function paintTorch(g,w,h){ const b=h-3, cx=w/2;
  g.fillStyle=lg(g,cx-2,0,cx+2,0,[[0,'#3a2913'],[1,'#6a4a2a']]); g.fillRect(cx-2,b-20,4,20); ol(g,.5);
  g.fillStyle='#2c2c34'; g.beginPath(); g.moveTo(cx-5,b-24); g.lineTo(cx+5,b-24); g.lineTo(cx+3,b-18); g.lineTo(cx-3,b-18); g.closePath(); g.fill(); ol(g,.5); }
function paintStatue(g,w,h){ const b=h-3, cx=w/2;
  g.fillStyle=lg(g,cx-11,0,cx+11,0,[[0,'#6a6a76'],[1,'#44444e']]); g.fillRect(cx-11,b-9,22,9); ol(g); g.fillStyle='#5a5a66'; g.fillRect(cx-8,b-12,16,3);
  g.fillStyle=lg(g,cx-7,0,cx+7,0,[[0,'#9a9aa6'],[.5,'#b4b4c0'],[1,'#6e6e7a']]);
  g.beginPath(); g.moveTo(cx-6,b-12); g.lineTo(cx-7,b-32); g.lineTo(cx-4,b-38); g.lineTo(cx+4,b-38); g.lineTo(cx+7,b-32); g.lineTo(cx+6,b-12); g.closePath(); g.fill(); ol(g);
  g.beginPath(); g.arc(cx,b-43,5.5,0,7); g.fill(); ol(g); g.strokeStyle='rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(cx-3,b-30); g.lineTo(cx+3,b-30); g.stroke();
  g.strokeStyle='#8a8a96'; g.lineWidth=2.4; g.beginPath(); g.moveTo(cx+7,b-30); g.lineTo(cx+12,b-44); g.stroke(); g.fillStyle='rgba(70,110,60,.5)'; g.fillRect(cx-9,b-8,6,5); }
function paintAltar(g,w,h){ const b=h-3, cx=w/2;
  g.fillStyle=lg(g,0,b-18,0,b,[[0,'#3a2048'],[1,'#22122c']]); g.fillRect(cx-16,b-17,32,15); ol(g); g.fillStyle='#4a2c5a'; g.fillRect(cx-18,b-20,36,4); ol(g,.5);
  g.fillStyle='#8a3fbf'; for(let i=-1;i<=1;i++){ g.fillRect(cx+i*8-1,b-12,2,6); }
  g.strokeStyle='rgba(180,120,255,.7)'; g.lineWidth=1; g.beginPath(); g.arc(cx,b-24,5,0,7); g.stroke(); }
function paintCrystal(g,w,h){ const b=h-3, cx=w/2;
  [[0,-30,7,0],[-8,-20,5,-.2],[8,-18,5,.2]].forEach(c=>{ g.save(); g.translate(cx+c[0],b); g.rotate(c[3]);
    g.fillStyle=lg(g,-c[2],0,c[2],0,[[0,'#2a8ab0'],[.5,'#7fe8ff'],[1,'#1f6a98']]); g.beginPath(); g.moveTo(0,c[1]); g.lineTo(c[2],c[1]*.45); g.lineTo(c[2]*.8,0); g.lineTo(-c[2]*.8,0); g.lineTo(-c[2],c[1]*.45); g.closePath(); g.fill(); g.strokeStyle='rgba(220,255,255,.8)'; g.lineWidth=.8; g.stroke();
    g.fillStyle='rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(-1,c[1]+3); g.lineTo(-c[2]*.5,c[1]*.45); g.lineTo(-1,c[1]*.35); g.closePath(); g.fill(); g.restore(); }); }
function paintColumn(g,w,h,v){ const b=h-3, cx=w/2, ht=v%2?30:44;
  g.fillStyle=lg(g,cx-8,0,cx+8,0,[[0,'#6a6a76'],[.4,'#a0a0ac'],[1,'#585864']]); g.fillRect(cx-6,b-ht,12,ht-4); ol(g);
  g.strokeStyle='rgba(0,0,0,.2)'; g.lineWidth=.8; for(let i=-2;i<=2;i+=2){ g.beginPath(); g.moveTo(cx+i*1.6,b-ht+2); g.lineTo(cx+i*1.6,b-5); g.stroke(); }
  g.fillStyle='#82828e'; g.fillRect(cx-9,b-6,18,6); ol(g,.5); if(v%2===0){ g.fillRect(cx-9,b-ht-4,18,6); ol(g,.5); }
  else { g.fillStyle='#585864'; g.beginPath(); g.moveTo(cx-6,b-ht); g.lineTo(cx-2,b-ht-4); g.lineTo(cx+2,b-ht-1); g.lineTo(cx+6,b-ht-5); g.lineTo(cx+6,b-ht); g.closePath(); g.fill(); } }
function paintReed(g,w,h){ const b=h-3; [4,11,18,25].forEach((x,i)=>{ g.strokeStyle=i%2?'#4a6b3a':'#5a7e44'; g.lineWidth=1.8; g.beginPath(); g.moveTo(x,b); g.quadraticCurveTo(x+(i%2?4:-4),b-14,x+(i%2?2:-2),b-26); g.stroke(); if(i%2===0){ g.fillStyle='#6a4a2c'; g.beginPath(); g.ellipse(x-1,b-24,1.6,4,0,0,7); g.fill(); } }); }
function paintHay(g,w,h){ const b=h-3;
  g.fillStyle=lg(g,0,b-22,0,b,[[0,'#d9b64c'],[1,'#a8832c']]); g.beginPath(); g.ellipse(16,b-11,13,11,0,0,7); g.fill(); ol(g);
  g.strokeStyle='rgba(120,85,20,.5)'; g.lineWidth=1; for(let i=0;i<7;i++){ g.beginPath(); g.moveTo(6+i*3.4,b-2); g.lineTo(8+i*3,b-19); g.stroke(); }
  g.strokeStyle='#8a5a28'; g.lineWidth=1.6; g.beginPath(); g.moveTo(4,b-11); g.lineTo(28,b-11); g.stroke(); }
function paintSarco(g,w,h){ const b=h-3;
  g.fillStyle=lg(g,0,b-22,0,b,[[0,'#8a8a96'],[1,'#52525e']]); g.fillRect(4,b-20,24,16); ol(g);
  g.fillStyle='#a2a2ae'; g.fillRect(3,b-24,26,6); ol(g,.5); g.fillStyle='rgba(255,255,255,.25)'; g.fillRect(3,b-24,26,1.4);
  g.strokeStyle='rgba(0,0,0,.4)'; g.lineWidth=1; g.beginPath(); g.moveTo(16,b-17); g.lineTo(16,b-6); g.moveTo(11,b-12); g.lineTo(21,b-12); g.stroke(); }
function paintCauldron(g,w,h){ const b=h-3;
  g.fillStyle=lg(g,5,0,27,0,[[0,'#1c1c22'],[.5,'#44444e'],[1,'#1a1a20']]); g.beginPath(); g.ellipse(16,b-11,12,11,0,0,Math.PI); g.lineTo(4,b-12); g.lineTo(28,b-12); g.closePath(); g.fill(); ol(g);
  g.fillStyle='#34343c'; g.beginPath(); g.ellipse(16,b-12,12,4,0,0,7); g.fill(); ol(g,.5);
  g.fillStyle='#74ee74'; g.beginPath(); g.ellipse(16,b-12,10,2.8,0,0,7); g.fill(); g.fillStyle='#b8ffb8'; g.beginPath(); g.arc(13,b-12.5,1.2,0,7); g.arc(19,b-11.8,1,0,7); g.fill();
  g.fillStyle='#ff9a2e'; g.fillRect(7,b-1.5,18,2); g.fillStyle='#ffd878'; g.fillRect(10,b-1.5,12,1); }
function paintMushroom(g,w,h){ const b=h-3;
  [[10,-6,5],[20,-9,6.5],[15,-3,4]].forEach(m=>{ g.fillStyle='#d8d0b8'; g.fillRect(m[0]-1.2,b+m[1],2.4,6); g.fillStyle=lg(g,m[0]-m[2],0,m[0]+m[2],0,[[0,'#1fa89a'],[.5,'#5cf0dc'],[1,'#178a88']]); g.beginPath(); g.arc(m[0],b+m[1],m[2],Math.PI,0); g.closePath(); g.fill(); ol(g,.4);
    g.fillStyle='rgba(255,255,255,.75)'; g.fillRect(m[0]-2,b+m[1]-m[2]*.6,1.4,1.4); g.fillRect(m[0]+1.5,b+m[1]-m[2]*.4,1,1); }); }
function paintRubble(g,w,h){ const b=h-3;
  [[8,-5,3.4],[15,-4,4.4],[23,-6,3.2],[12,-9,2.4]].forEach(r=>{ g.fillStyle=shade('#74747e',(r[0]%3-1)*.15); g.beginPath(); g.ellipse(r[0],b+r[1],r[2],r[2]*.75,0,0,7); g.fill(); ol(g,.4); });
  g.fillStyle='#e8e2d0'; g.fillRect(18,b-10,6,1.8); g.fillRect(21,b-12,1.8,4); }
function paintChest(g,w,h,open){ const b=h-3;
  g.fillStyle=lg(g,0,b-18,0,b,[[0,'#8a5c2a'],[1,'#5a3a1a']]); g.fillRect(4,b-15,24,13); ol(g);
  g.fillStyle='#caa032'; g.fillRect(4,b-15,24,2.4); g.fillRect(4,b-6,24,2); g.fillRect(14,b-15,4,13); g.fillStyle='rgba(255,255,255,.3)'; g.fillRect(4,b-15,24,.9);
  if(!open){ g.fillStyle=lg(g,0,b-26,0,b-14,[[0,'#a06c32'],[1,'#7a4c22']]); g.beginPath(); g.moveTo(4,b-15); g.quadraticCurveTo(16,b-30,28,b-15); g.closePath(); g.fill(); ol(g); g.fillStyle='#caa032'; g.beginPath(); g.moveTo(14.5,b-21); g.lineTo(17.5,b-21); g.lineTo(18,b-14); g.lineTo(14,b-14); g.closePath(); g.fill(); g.fillStyle='#2a2a34'; g.fillRect(15.2,b-16,1.6,2.6); }
  else { g.fillStyle='#2a1c0e'; g.fillRect(5,b-17,22,3); g.fillStyle='#8a5c2a'; g.beginPath(); g.moveTo(4,b-17); g.lineTo(2,b-30); g.lineTo(28,b-32); g.lineTo(28,b-17); g.closePath(); g.fill(); ol(g); g.fillStyle='#ffe08a'; for(let i=0;i<5;i++){ g.beginPath(); g.arc(8+i*4,b-17-i%2,2,0,7); g.fill(); } } }
function paintGate(g,w,h){ const b=h-3;
  g.fillStyle=lg(g,0,0,w,0,[[0,'#4a4654'],[.5,'#6a6678'],[1,'#3c3846']]); g.fillRect(2,b-50,12,50); g.fillRect(w-14,b-50,12,50); ol(g);
  g.fillRect(0,b-56,16,8); g.fillRect(w-16,b-56,16,8); g.fillStyle='#2e2a38'; g.fillRect(14,b-52,w-28,8);
  g.fillStyle='#14121a'; g.fillRect(16,b-44,w-32,44); g.strokeStyle='#58545e'; g.lineWidth=1.6; for(let x=19;x<w-16;x+=5){ g.beginPath(); g.moveTo(x,b-44); g.lineTo(x,b); g.stroke(); }
  g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=.8; for(let y=b-48;y<b;y+=6){ g.beginPath(); g.moveTo(2,y); g.lineTo(14,y); g.stroke(); g.beginPath(); g.moveTo(w-14,y); g.lineTo(w-2,y); g.stroke(); } }
function paintBeam(g,w,h){ const b=h-3;
  [6,25].forEach(x=>{ g.fillStyle=lg(g,x-3,0,x+3,0,[[0,'#4a3624'],[.5,'#7a5a38'],[1,'#3e2c1c']]); g.fillRect(x-3,b-30,6,30); ol(g,.5); g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(x-3,b-6,6,6); });
  g.fillStyle=lg(g,0,b-34,0,b-26,[[0,'#8a6a42'],[1,'#5a4026']]); g.fillRect(2,b-34,28,7); ol(g,.6); g.fillStyle='rgba(255,255,255,.2)'; g.fillRect(2,b-34,28,1.2);
  g.strokeStyle='#5a4026'; g.lineWidth=2; g.beginPath(); g.moveTo(9,b-27); g.lineTo(14,b-20); g.moveTo(23,b-27); g.lineTo(18,b-20); g.stroke(); }
function paintStairs(g,w,h){ const b=h-3; for(let i=0;i<4;i++){ g.fillStyle=shade('#6a6a76',i*.06); g.fillRect(4,b-8-i*6,24-i*3,6); g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(4,b-3-i*6,24-i*3,1); } }
function buildObjectTextures(){
  OBJ_VAR.tree=[O(48,64,(g,w,h)=>paintOak(g,w,h,0)),O(48,64,(g,w,h)=>paintOak(g,w,h,1)),O(40,64,paintPine)];
  OBJ_VAR.deadtree=[O(44,60,(g,w,h)=>paintDead(g,w,h,0)),O(44,60,(g,w,h)=>paintDead(g,w,h,1))];
  OBJ_VAR.bush=[O(32,26,(g,w,h)=>paintBush(g,w,h,0)),O(32,26,(g,w,h)=>paintBush(g,w,h,1))];
  OBJ_VAR.rock=[0,1,2].map(v=>O(32,28,(g,w,h)=>paintRock(g,w,h,v)));
  OBJ_VAR.wall=[0,1].map(v=>O(32,32,(g,w,h)=>paintStoneWall(g,w,h,v)));
  OBJ_VAR.woodwall=[0,1,2,3,4,5,6,7].map(v=>O(40,40,(g,w,h)=>paintBuilding(g,w,h,v)));
  OBJ_VAR.fence=[0,1].map(v=>O(32,32,(g,w,h)=>paintFence(g,w,h,v)));
  OBJ_VAR.gravestone=[0,1,2].map(v=>O(32,32,(g,w,h)=>paintGrave(g,w,h,v)));
  OBJ_VAR.crate=[O(32,32,paintCrate)]; OBJ_VAR.barrel=[O(32,32,paintBarrel)];
  OBJ_VAR.well=[O(44,46,paintWell)]; OBJ_VAR.torch=[O(24,36,paintTorch)];
  OBJ_VAR.statue=[O(32,52,paintStatue)]; OBJ_VAR.altar=[O(40,38,paintAltar)]; OBJ_VAR.crystal=[O(32,40,paintCrystal)];
  OBJ_VAR.column=[0,1].map(v=>O(30,52,(g,w,h)=>paintColumn(g,w,h,v)));
  OBJ_VAR.reed=[O(32,32,paintReed)]; OBJ_VAR.haystack=[O(32,32,paintHay)]; OBJ_VAR.sarcophagus=[O(32,32,paintSarco)];
  OBJ_VAR.cauldron=[O(32,32,paintCauldron)]; OBJ_VAR.mushroom=[O(32,28,paintMushroom)]; OBJ_VAR.rubble=[O(32,28,paintRubble)];
  OBJ_VAR.chest_closed=[O(32,34,(g,w,h)=>paintChest(g,w,h,false))]; OBJ_VAR.chest_open=[O(32,36,(g,w,h)=>paintChest(g,w,h,true))];
  OBJ_VAR.beam=[O(32,40,paintBeam)]; OBJ_VAR.gate=[O(56,62,paintGate)]; OBJ_VAR.stairs=[O(32,32,paintStairs)];
  buildDecorTextures();
  Object.keys(OBJ_VAR).forEach(k=>{ OBJ_TEX[k]=OBJ_VAR[k][0]; });
}
function objSprite(o){ const arr=OBJ_VAR[o.type]; if(!arr) return null; return arr[(o.v||0)%arr.length]; }

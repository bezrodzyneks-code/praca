/* ============================================================
   DECOR SPRITES: market stalls, banners, lampposts, braziers, campfires, ...
   ============================================================ */
function paintStall(g,w,h,v){
  const b=h-3, cols=[['#b8322c','#f0e6d0'],['#2c5aa8','#f0e6d0'],['#3a8a3a','#f0e6d0']][v%3];
  g.fillStyle=lg(g,0,b-16,0,b,[[0,'#8a6538'],[1,'#5a4022']]); g.fillRect(5,b-16,w-10,14); ol(g);
  g.fillStyle='#a47a44'; g.fillRect(3,b-19,w-6,4); ol(g,.5);
  [[11,'#d9534f'],[17,'#e8b030'],[23,'#6ab04c'],[29,'#d9534f'],[35,'#e8b030']].forEach(p=>{ g.fillStyle=p[1]; g.beginPath(); g.arc(p[0],b-22,3.1,0,7); g.fill(); g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=.7; g.stroke(); });
  g.fillStyle='#4a3624'; g.fillRect(5,b-46,3,29); g.fillRect(w-8,b-46,3,29);
  const sw=(w-6)/8;
  for(let i=0;i<8;i++){ g.fillStyle=i%2?cols[1]:cols[0]; const x0=3+i*sw; g.beginPath(); g.moveTo(x0,b-48); g.lineTo(x0+sw,b-48); g.lineTo(x0+sw+.6,b-36); g.quadraticCurveTo(x0+sw/2,b-32,x0-.6,b-36); g.closePath(); g.fill(); }
  g.strokeStyle='rgba(12,8,18,.55)'; g.lineWidth=1; g.beginPath(); g.moveTo(3,b-48); g.lineTo(w-3,b-48); g.stroke();
}
function paintBanner(g,w,h,v){
  const b=h-3, cx=8, col=['#8c2f39','#2c4a8a','#5a2c8a'][v%3];
  g.fillStyle=lg(g,cx-2,0,cx+2,0,[[0,'#3a3a44'],[1,'#6a6a76']]); g.fillRect(cx-1.6,b-56,3.2,56); ol(g,.5);
  g.fillStyle='#e0b84a'; g.beginPath(); g.arc(cx,b-57,3,0,7); g.fill(); ol(g,.5);
  g.fillStyle=lg(g,cx,0,cx+16,0,[[0,shade(col,.15)],[1,shade(col,-.3)]]);
  g.beginPath(); g.moveTo(cx+1.6,b-52); g.lineTo(cx+17,b-52); g.lineTo(cx+17,b-22); g.lineTo(cx+9.3,b-29); g.lineTo(cx+1.6,b-22); g.closePath(); g.fill(); ol(g,.6);
  g.fillStyle='#e0b84a'; g.beginPath(); g.moveTo(cx+9.3,b-46); g.lineTo(cx+13,b-40); g.lineTo(cx+9.3,b-34); g.lineTo(cx+5.6,b-40); g.closePath(); g.fill();
  g.fillRect(cx+1.6,b-52,15.4,1.8);
}
function paintLamp(g,w,h){
  const b=h-3, cx=w/2;
  g.fillStyle=lg(g,cx-2,0,cx+2,0,[[0,'#2a2a32'],[1,'#52525e']]); g.fillRect(cx-1.6,b-40,3.2,40); ol(g,.5);
  g.fillStyle='#2a2a32'; g.fillRect(cx-5,b-3,10,3); g.fillRect(cx-3.4,b-8,6.8,5);
  g.fillStyle='#2a2a32'; g.beginPath(); g.moveTo(cx-5.4,b-44); g.lineTo(cx+5.4,b-44); g.lineTo(cx+3.6,b-41); g.lineTo(cx-3.6,b-41); g.closePath(); g.fill();
  g.fillStyle='rgba(255,215,130,.75)'; g.fillRect(cx-3.6,b-52,7.2,11); g.strokeStyle='#2a2a32'; g.lineWidth=1.2; g.strokeRect(cx-3.6,b-52,7.2,11);
  g.fillStyle='#2a2a32'; g.beginPath(); g.moveTo(cx-5,b-52); g.lineTo(cx,b-57); g.lineTo(cx+5,b-52); g.closePath(); g.fill();
}
function paintFlowerbed(g,w,h,v){
  const b=h-3; g.fillStyle='#5a4026'; g.fillRect(3,b-12,w-6,12); ol(g,.5); g.fillStyle='#3e2a18'; g.fillRect(5,b-10,w-10,8);
  const cols=[['#f4f1e6','#f2d24a','#e8566a'],['#b778e6','#f2d24a','#f4f1e6']][v%2];
  for(let i=0;i<9;i++){ const x=6+i*2.9, y=b-6-(i%3)*1.6; g.strokeStyle='#2f5a2a'; g.lineWidth=1; g.beginPath(); g.moveTo(x,b-3); g.lineTo(x,y+1); g.stroke(); g.fillStyle=cols[i%3]; g.beginPath(); g.arc(x,y,2,0,7); g.fill(); g.fillStyle='#f6d34a'; g.fillRect(x-.4,y-.4,.8,.8); }
}
function paintLog(g,w,h){
  const b=h-3;
  g.fillStyle=lg(g,0,b-16,0,b,[[0,'#8a6538'],[.5,'#6a4a2a'],[1,'#3e2a18']]); g.beginPath(); g.moveTo(4,b-2); g.quadraticCurveTo(2,b-8,4,b-14); g.lineTo(w-8,b-14); g.lineTo(w-8,b-2); g.closePath(); g.fill(); ol(g);
  g.fillStyle='#b88a52'; g.beginPath(); g.ellipse(w-8,b-8,3.6,6.2,0,0,7); g.fill(); ol(g,.5); g.strokeStyle='#7a5630'; g.lineWidth=.8; g.beginPath(); g.ellipse(w-8,b-8,1.8,3.4,0,0,7); g.stroke();
  g.strokeStyle='rgba(0,0,0,.3)'; for(let i=0;i<3;i++){ g.beginPath(); g.moveTo(8+i*9,b-13); g.lineTo(10+i*9,b-3); g.stroke(); }
  g.fillStyle='rgba(70,120,60,.55)'; g.fillRect(10,b-15,10,3);
}
function paintBrazier(g,w,h){
  const b=h-3, cx=w/2;
  g.strokeStyle='rgba(12,8,18,.8)'; g.lineWidth=4.4; g.lineCap='round'; [[-5,0],[5,0],[0,0]].forEach((p,i)=>{ g.beginPath(); g.moveTo(cx+(i===2?0:p[0]*.4),b-14); g.lineTo(cx+p[0],b); g.stroke(); });
  g.strokeStyle='#3a3a44'; g.lineWidth=2.6; [[-5,0],[5,0]].forEach(p=>{ g.beginPath(); g.moveTo(cx+p[0]*.4,b-14); g.lineTo(cx+p[0],b); g.stroke(); });
  g.fillStyle=lg(g,cx-9,0,cx+9,0,[[0,'#2a2a32'],[.5,'#5a5a68'],[1,'#22222a']]); g.beginPath(); g.moveTo(cx-10,b-18); g.lineTo(cx+10,b-18); g.lineTo(cx+6,b-10); g.lineTo(cx-6,b-10); g.closePath(); g.fill(); ol(g);
  g.fillStyle='#ff7a22'; g.beginPath(); g.ellipse(cx,b-18,8.6,2.4,0,0,7); g.fill(); g.fillStyle='#ffd070'; g.beginPath(); g.ellipse(cx,b-18.4,5,1.4,0,0,7); g.fill();
}
function paintCampfire(g,w,h){
  const b=h-3, cx=w/2;
  for(let i=0;i<8;i++){ const a=i/8*6.283; g.fillStyle=shade('#74747e',(i%3-1)*.15); g.beginPath(); g.ellipse(cx+Math.cos(a)*10,b-7+Math.sin(a)*4.2,3.2,2.3,0,0,7); g.fill(); ol(g,.45); }
  limb(g,cx-8,b-5,cx+6,b-10,3.4,'#6a4a2a'); limb(g,cx+8,b-5,cx-6,b-10,3.4,'#5a3e22');
  g.fillStyle='#ff7a22'; g.beginPath(); g.ellipse(cx,b-8,6,2.4,0,0,7); g.fill();
}
function paintScarecrow(g,w,h){
  const b=h-3, cx=w/2;
  limb(g,cx,b,cx,b-34,3,'#6a4a2a'); limb(g,cx-13,b-26,cx+13,b-26,2.6,'#6a4a2a');
  g.fillStyle='#8a7a4a'; g.beginPath(); g.moveTo(cx-6,b-28); g.lineTo(cx+6,b-28); g.lineTo(cx+7,b-14); g.lineTo(cx-7,b-14); g.closePath(); g.fill(); ol(g,.6);
  g.strokeStyle='#d8b84a'; g.lineWidth=1.4; [[-13,-26,-16,-22],[13,-26,16,-22],[-6,-14,-7,-9],[6,-14,7,-9]].forEach(p=>{ g.beginPath(); g.moveTo(cx+p[0],b+p[1]); g.lineTo(cx+p[2],b+p[3]); g.stroke(); });
  g.fillStyle='#d8c27a'; g.beginPath(); g.arc(cx,b-35,5,0,7); g.fill(); ol(g,.6); g.fillStyle='#1a1420'; g.fillRect(cx-2.4,b-36,1.4,1.4); g.fillRect(cx+1,b-36,1.4,1.4);
  g.fillStyle='#4a3624'; g.beginPath(); g.ellipse(cx,b-39,8,2,0,0,7); g.fill(); g.beginPath(); g.moveTo(cx-4.4,b-39); g.lineTo(cx-2,b-47); g.lineTo(cx+2,b-47); g.lineTo(cx+4.4,b-39); g.closePath(); g.fill(); ol(g,.5);
}
function paintMinecart(g,w,h){
  const b=h-3;
  g.strokeStyle='#3a3a44'; g.lineWidth=2; g.beginPath(); g.moveTo(0,b-1); g.lineTo(w,b-1); g.stroke();
  g.fillStyle=lg(g,0,b-22,0,b-4,[[0,'#7a5a3a'],[1,'#4a3622']]); g.beginPath(); g.moveTo(5,b-20); g.lineTo(w-5,b-20); g.lineTo(w-8,b-6); g.lineTo(8,b-6); g.closePath(); g.fill(); ol(g);
  g.strokeStyle='#2c2c34'; g.lineWidth=1.6; g.beginPath(); g.moveTo(7,b-14); g.lineTo(w-7,b-14); g.stroke();
  [[12,'#d8b030'],[18,'#9a9aa6'],[24,'#d8b030'],[29,'#7a7a86']].forEach(p=>{ g.fillStyle=p[1]; g.beginPath(); g.moveTo(p[0]-3,b-20); g.lineTo(p[0]-1,b-25); g.lineTo(p[0]+3,b-24); g.lineTo(p[0]+4,b-20); g.closePath(); g.fill(); ol(g,.4); });
  [11,w-11].forEach(x=>{ g.fillStyle='#2c2c34'; g.beginPath(); g.arc(x,b-4,3.4,0,7); g.fill(); g.fillStyle='#7a7a86'; g.beginPath(); g.arc(x,b-4,1.2,0,7); g.fill(); });
}
function paintSkulls(g,w,h){
  const b=h-3;
  [[10,-4,4],[17,-3,4.4],[23,-4,3.8],[14,-9,3.8],[20,-9,4]].forEach(p=>{ g.fillStyle='rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(p[0]+.6,b+p[1]+2,p[2],2,0,0,7); g.fill(); g.fillStyle='#e8e0c8'; g.beginPath(); g.arc(p[0],b+p[1],p[2],0,7); g.fill(); ol(g,.5); g.fillStyle='#2a2630'; g.fillRect(p[0]-2.2,b+p[1]-1,1.8,2); g.fillRect(p[0]+.4,b+p[1]-1,1.8,2); g.fillRect(p[0]-.5,b+p[1]+1.6,1,1.4); });
  limb(g,6,b-2,16,b-5,1.8,'#d8d0b8');
}
function paintObelisk(g,w,h){
  const b=h-3, cx=w/2;
  g.fillStyle=lg(g,cx-8,0,cx+8,0,[[0,'#2a2234'],[.5,'#4a3e5a'],[1,'#1e1828']]); g.beginPath(); g.moveTo(cx-8,b); g.lineTo(cx-6,b-52); g.lineTo(cx,b-62); g.lineTo(cx+6,b-52); g.lineTo(cx+8,b); g.closePath(); g.fill(); ol(g);
  g.fillStyle='#34293f'; g.fillRect(cx-11,b-6,22,6); ol(g,.5);
  g.strokeStyle='rgba(190,120,255,.85)'; g.lineWidth=1.3; for(let i=0;i<4;i++){ const y=b-14-i*10; g.beginPath(); g.moveTo(cx-3,y); g.lineTo(cx+3,y); g.moveTo(cx,y-3); g.lineTo(cx,y+3); g.stroke(); }
}
function paintTallGrass(g,w,h,v){
  const b=h-2, R=rngFor('tg'+v);
  for(let i=0;i<16;i++){ const x=2+R()*(w-4), hh=10+R()*13, lean=(R()-.5)*8; g.strokeStyle=['#4f8a3e','#63a04c','#3a6e30','#7db553'][i%4]; g.lineWidth=1.3+R()*.8; g.beginPath(); g.moveTo(x,b); g.quadraticCurveTo(x+lean*.4,b-hh*.6,x+lean,b-hh); g.stroke(); }
}
function paintSign(g,w,h){
  const b=h-3, cx=w/2;
  limb(g,cx,b,cx,b-26,3.2,'#5a4026'); g.fillStyle=lg(g,0,b-30,0,b-16,[[0,'#9a7444'],[1,'#6a4a2a']]); g.fillRect(cx-10,b-32,20,12); ol(g,.7);
  g.strokeStyle='rgba(30,16,6,.7)'; g.lineWidth=1.2; g.beginPath(); g.moveTo(cx-6,b-28); g.lineTo(cx+6,b-28); g.moveTo(cx-6,b-24); g.lineTo(cx+3,b-24); g.stroke();
}
function buildDecorTextures(){
  OBJ_VAR.stall=[0,1,2].map(v=>O(48,52,(g,w,h)=>paintStall(g,w,h,v)));
  OBJ_VAR.banner=[0,1,2].map(v=>O(28,62,(g,w,h)=>paintBanner(g,w,h,v)));
  OBJ_VAR.lamppost=[O(24,60,paintLamp)];
  OBJ_VAR.flowerbed=[0,1].map(v=>O(32,22,(g,w,h)=>paintFlowerbed(g,w,h,v)));
  OBJ_VAR.log=[O(44,24,paintLog)]; OBJ_VAR.brazier=[O(28,36,paintBrazier)]; OBJ_VAR.campfire=[O(32,26,paintCampfire)];
  OBJ_VAR.scarecrow=[O(36,56,paintScarecrow)]; OBJ_VAR.minecart=[O(40,32,paintMinecart)]; OBJ_VAR.skullpile=[O(32,24,paintSkulls)];
  OBJ_VAR.obelisk=[O(30,68,paintObelisk)]; OBJ_VAR.tallgrass=[0,1,2].map(v=>O(32,30,(g,w,h)=>paintTallGrass(g,w,h,v)));
  OBJ_VAR.sign=[O(28,40,paintSign)];
}
/* sway: top part of a sprite moves, base stays planted */
function drawSpriteSway(img,sx,sy,amp,ph,split){
  const s=camera.zoom/SPR, w=img.width*s, h=img.height*s, top=Math.floor(img.height*(split||.55));
  const off=Math.sin(performance.now()/650+ph)*amp*camera.zoom;
  ctx.drawImage(img,0,top,img.width,img.height-top,sx-w/2,sy-h+top*s,w,(img.height-top)*s);
  ctx.drawImage(img,0,0,img.width,top,sx-w/2+off,sy-h,w,top*s);
}
const SWAY_AMP={tree:1.4,bush:.9,reed:1.6,tallgrass:1.8,deadtree:.5,banner:2.2,mushroom:0};

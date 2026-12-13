/* ============================================================
   GRAPHICS ENGINE
   Procedural art: richly shaded tiles (4 variants each), soft terrain
   transitions baked once per map, shaded 2x sprites, animated terrain FX.
   ============================================================ */
function mkCanvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
function rngFor(seedStr){ let h=0; for(let i=0;i<seedStr.length;i++){ h=(h*31+seedStr.charCodeAt(i))|0; } return mulberry32(h); }
function hash2(x,y,s){ let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul((s||0)+1,2147483647))|0; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; }
function shade(hex,v){
  const n=parseInt(hex.slice(1),16); let r=(n>>16)&255,gg=(n>>8)&255,b=n&255; const t=v>=0?255:0, a=Math.abs(v);
  r=Math.round(r+(t-r)*a); gg=Math.round(gg+(t-gg)*a); b=Math.round(b+(t-b)*a); return '#'+((1<<24)+(r<<16)+(gg<<8)+b).toString(16).slice(1);
}
const SPR=2;

const TILE_TYPES={
  grass:    {walkable:true,  base:'#427038', pri:15},
  grass2:   {walkable:true,  base:'#335a2e', pri:14},
  snow:     {walkable:true,  base:'#e3ebf0', pri:13},
  floor:    {walkable:true,  base:'#4a3f5a', pri:11},
  ash:      {walkable:true,  base:'#3d3232', pri:10},
  cave:     {walkable:true,  base:'#3a3544', pri:9},
  stone:    {walkable:true,  base:'#585862', pri:8},
  gravepath:{walkable:true,  base:'#4f4a58', pri:7},
  path:     {walkable:true,  base:'#7d6b4d', pri:6},
  dirt:     {walkable:true,  base:'#6a5236', pri:5},
  mud:      {walkable:true,  base:'#4a3b28', pri:4},
  sand:     {walkable:true,  base:'#cdb274', pri:3},
  lava:     {walkable:false, base:'#a23512', pri:2},
  water:    {walkable:false, base:'#2f5a7c', pri:1},
  deepwater:{walkable:false, base:'#1b3550', pri:0},
  bridge:   {walkable:true,  base:'#7b5a38', pri:99},
};
const TILE_VAR={}, TILE_TEX={};

function pRadial(g,x,y,r,c0,c1){ const gr=g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,c0); gr.addColorStop(1,c1); g.fillStyle=gr; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); }
function pBlotches(g,rnd,n,rgb,amin,amax,rmin,rmax){ for(let i=0;i<n;i++){ const a=amin+rnd()*(amax-amin); pRadial(g,rnd()*TILE,rnd()*TILE,rmin+rnd()*(rmax-rmin),'rgba('+rgb+','+a.toFixed(2)+')','rgba('+rgb+',0)'); } }
function pSpecks(g,rnd,n,rgb,amin,amax,smax){ for(let i=0;i<n;i++){ g.fillStyle='rgba('+rgb+','+(amin+rnd()*(amax-amin)).toFixed(2)+')'; g.fillRect(rnd()*TILE,rnd()*TILE,1+rnd()*smax,1+rnd()*smax); } }
function pBlades(g,rnd,n,cols,len){ g.lineWidth=1; g.lineCap='round'; for(let i=0;i<n;i++){ const x=rnd()*TILE,y=rnd()*TILE; g.strokeStyle=cols[Math.floor(rnd()*cols.length)]; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(rnd()-.5)*3,y-len*(0.5+rnd()*0.7)); g.stroke(); } }
function pVGrad(g,c0,c1){ const gr=g.createLinearGradient(0,0,0,TILE); gr.addColorStop(0,c0); gr.addColorStop(1,c1); g.fillStyle=gr; g.fillRect(0,0,TILE,TILE); }
function pSlabs(g,rnd,size,base,gap,vary){
  g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(0,0,TILE,TILE);
  for(let y=0;y<TILE;y+=size) for(let x=0;x<TILE;x+=size){
    g.fillStyle=shade(base,(rnd()-.5)*vary); g.fillRect(x+gap/2,y+gap/2,size-gap,size-gap);
    g.fillStyle='rgba(255,255,255,.10)'; g.fillRect(x+gap/2,y+gap/2,size-gap,1);
    g.fillStyle='rgba(0,0,0,.20)'; g.fillRect(x+gap/2,y+size-gap/2-1,size-gap,1);
  }
}
function pCracks(g,rnd,n,rgb,a){ g.strokeStyle='rgba('+rgb+','+a+')'; g.lineWidth=0.8; for(let i=0;i<n;i++){ let x=rnd()*TILE,y=rnd()*TILE; g.beginPath(); g.moveTo(x,y); for(let k=0;k<3;k++){ x+=(rnd()-.5)*10; y+=(rnd()-.4)*8; g.lineTo(x,y); } g.stroke(); } }
function pPebbles(g,rnd,n,base){ for(let i=0;i<n;i++){ const x=rnd()*TILE,y=rnd()*TILE,r=1+rnd()*1.6; g.fillStyle='rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x+.6,y+.8,r,r*.7,0,0,7); g.fill(); g.fillStyle=shade(base,(rnd()-.4)*.5); g.beginPath(); g.ellipse(x,y,r,r*.75,0,0,7); g.fill(); g.fillStyle='rgba(255,255,255,.25)'; g.fillRect(x-r*.4,y-r*.5,r*.6,1); } }

const PAINT={
  grass:(g,r)=>{ pVGrad(g,'#477a3c','#3b6833'); pBlotches(g,r,5,'20,45,20',.18,.3,5,11); pBlotches(g,r,4,'150,200,90',.10,.2,5,10); pBlades(g,r,28,['#63a04c','#4c8340','#7db553','#2f5a2a'],4.5); pSpecks(g,r,8,'255,255,200',.05,.12,1); },
  grass2:(g,r)=>{ pVGrad(g,'#35602f','#2b5028'); pBlotches(g,r,5,'10,30,20',.2,.32,5,11); pBlotches(g,r,3,'90,150,110',.08,.14,5,9); pBlades(g,r,26,['#3f7238','#2f5c32','#4f8a4a','#1f4426'],4.5); },
  dirt:(g,r)=>{ pVGrad(g,'#6f563a','#624b31'); pBlotches(g,r,6,'40,25,12',.15,.3,5,11); pBlotches(g,r,4,'150,115,75',.08,.16,4,9); pPebbles(g,r,6,'#7a6a58'); pSpecks(g,r,18,'0,0,0',.06,.14,1.6); },
  path:(g,r)=>{ g.fillStyle='#3a3024'; g.fillRect(0,0,TILE,TILE);
    for(let gy=0;gy<4;gy++) for(let gx=0;gx<4;gx++){ const cx=gx*8+4+(r()-.5)*2+(gy%2?3:0), cy=gy*8+4+(r()-.5)*2; const w=3.3+r()*.8,h=2.8+r()*.6;
      g.fillStyle=shade('#8a7656',(r()-.5)*.35); g.beginPath(); g.ellipse(cx,cy,w,h,0,0,7); g.fill();
      g.fillStyle='rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(cx-.8,cy-1,w*.6,h*.4,0,0,7); g.fill(); } },
  stone:(g,r)=>{ g.fillStyle='#585862'; g.fillRect(0,0,TILE,TILE); pSlabs(g,r,16,'#62626d',1,.22); pCracks(g,r,2,'0,0,0',.35); pBlotches(g,r,2,'70,100,60',.12,.2,3,6); pSpecks(g,r,10,'0,0,0',.06,.12,1.2); },
  sand:(g,r)=>{ pVGrad(g,'#d3b878','#c6aa6c'); pBlotches(g,r,4,'255,235,170',.12,.2,6,12); g.strokeStyle='rgba(120,90,40,.22)'; g.lineWidth=1; for(let i=0;i<4;i++){ const y=4+i*8+r()*3; g.beginPath(); g.moveTo(0,y); g.quadraticCurveTo(10,y-3+r()*2,20,y+1); g.quadraticCurveTo(26,y+3,32,y); g.stroke(); } pSpecks(g,r,16,'120,90,40',.1,.25,1.2); },
  snow:(g,r)=>{ pVGrad(g,'#e9f0f4','#dce6ec'); pBlotches(g,r,5,'150,175,200',.1,.2,6,12); pBlotches(g,r,3,'255,255,255',.3,.5,5,9); pSpecks(g,r,10,'255,255,255',.5,.9,1.2); pSpecks(g,r,5,'120,150,190',.1,.25,1.4); },
  mud:(g,r)=>{ pVGrad(g,'#4d3e2a','#41331f'); pBlotches(g,r,6,'20,12,5',.2,.35,5,10); pBlotches(g,r,2,'110,150,170',.12,.22,4,7); pSpecks(g,r,14,'0,0,0',.1,.22,1.6); pBlotches(g,r,2,'160,130,90',.08,.15,3,6); },
  water:(g,r)=>{ pVGrad(g,'#33607f','#2a5473'); pBlotches(g,r,4,'10,30,60',.18,.3,6,11); g.strokeStyle='rgba(170,215,240,.22)'; g.lineWidth=1; for(let i=0;i<3;i++){ const y=5+i*10+r()*3,x=r()*14; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+7,y-2.5,x+15,y); g.stroke(); } },
  deepwater:(g,r)=>{ pVGrad(g,'#1d3a56','#16304a'); pBlotches(g,r,5,'0,10,30',.25,.4,6,12); g.strokeStyle='rgba(120,170,210,.14)'; g.lineWidth=1; for(let i=0;i<2;i++){ const y=8+i*12+r()*4,x=r()*14; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+7,y-2,x+15,y); g.stroke(); } },
  bridge:(g,r)=>{ g.fillStyle='#2a1e12'; g.fillRect(0,0,TILE,TILE);
    for(let y=0;y<TILE;y+=8){ g.fillStyle=shade('#85633e',(r()-.5)*.3); g.fillRect(1,y+.5,TILE-2,7); g.fillStyle='rgba(255,255,255,.12)'; g.fillRect(1,y+.5,TILE-2,1); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(1,y+6.5,TILE-2,1);
      g.strokeStyle='rgba(60,35,15,.4)'; g.beginPath(); g.moveTo(3,y+3+r()*2); g.lineTo(TILE-3,y+3+r()*2); g.stroke(); g.fillStyle='#2a1c10'; g.fillRect(3,y+3,1.4,1.4); g.fillRect(TILE-5,y+3,1.4,1.4); }
    g.fillStyle='rgba(0,0,0,.4)'; g.fillRect(0,0,2,TILE); g.fillRect(TILE-2,0,2,TILE); },
  cave:(g,r)=>{ pVGrad(g,'#3d3847','#332e3d'); pBlotches(g,r,6,'10,8,20',.2,.35,5,11); pBlotches(g,r,3,'120,110,150',.06,.12,4,8); pPebbles(g,r,5,'#4d485a'); pCracks(g,r,1,'0,0,0',.4); },
  ash:(g,r)=>{ pVGrad(g,'#413535','#362b2b'); pBlotches(g,r,6,'15,8,8',.2,.35,5,11); pCracks(g,r,2,'255,120,40',.35); pSpecks(g,r,9,'255,150,60',.3,.7,1.2); pSpecks(g,r,12,'0,0,0',.1,.2,1.6); },
  lava:(g,r)=>{ pVGrad(g,'#b23c12','#9a2e0e'); pBlotches(g,r,5,'255,160,40',.25,.45,5,10); pBlotches(g,r,4,'40,12,6',.3,.5,4,8); pCracks(g,r,3,'255,220,110',.6); },
  floor:(g,r)=>{ g.fillStyle='#4a3f5a'; g.fillRect(0,0,TILE,TILE); pSlabs(g,r,16,'#54486a',1.4,.2); pCracks(g,r,1,'0,0,0',.3);
    g.strokeStyle='rgba(180,140,255,.12)'; g.lineWidth=1; g.beginPath(); g.moveTo(8,8-3); g.lineTo(11,8); g.lineTo(8,11); g.lineTo(5,8); g.closePath(); g.stroke(); },
  gravepath:(g,r)=>{ g.fillStyle='#4f4a58'; g.fillRect(0,0,TILE,TILE); pSlabs(g,r,11,'#5a5566',1.2,.3); pBlotches(g,r,3,'60,100,60',.15,.25,3,6); pCracks(g,r,2,'0,0,0',.3); },
};
function buildTileTextures(){
  Object.keys(TILE_TYPES).forEach(key=>{
    const arr=[];
    for(let v=0;v<4;v++){ const c=mkCanvas(TILE,TILE); const g=c.getContext('2d'); PAINT[key](g,rngFor('tile-'+key+'-'+v),v); arr.push(c); }
    TILE_VAR[key]=arr; TILE_TEX[key]=arr[0];
  });
}

/* ---- soft terrain transitions ---- */
const EDGE_CACHE={};
function edgePiece(type,dir){
  const key=type+'|'+dir; if(EDGE_CACHE[key]) return EDGE_CACHE[key];
  const c=mkCanvas(TILE,TILE), g=c.getContext('2d'); g.drawImage(TILE_VAR[type][1],0,0);
  const m=mkCanvas(TILE,TILE), mg=m.getContext('2d'); const rnd=rngFor('edge'+key);
  for(let i=0;i<10;i++){
    const t=(i+rnd()*0.7)/9*TILE, r=4.5+rnd()*5; let x=0,y=0;
    if(dir==='n'){x=t;y=0;} else if(dir==='s'){x=t;y=TILE;} else if(dir==='e'){x=TILE;y=t;} else {x=0;y=t;}
    const gr=mg.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,'rgba(0,0,0,1)'); gr.addColorStop(.55,'rgba(0,0,0,.85)'); gr.addColorStop(1,'rgba(0,0,0,0)');
    mg.fillStyle=gr; mg.beginPath(); mg.arc(x,y,r,0,7); mg.fill();
  }
  g.globalCompositeOperation='destination-in'; g.drawImage(m,0,0);
  return EDGE_CACHE[key]=c;
}
function foamPiece(dir){
  const key='foam|'+dir; if(EDGE_CACHE[key]) return EDGE_CACHE[key];
  const c=mkCanvas(TILE,TILE), g=c.getContext('2d'); const rnd=rngFor(key);
  for(let i=0;i<12;i++){
    const t=(i+rnd()*.8)/11*TILE, r=1.6+rnd()*2.2; let x=0,y=0, o=5+rnd()*2;
    if(dir==='n'){x=t;y=o;} else if(dir==='s'){x=t;y=TILE-o;} else if(dir==='e'){x=TILE-o;y=t;} else {x=o;y=t;}
    pRadial(g,x,y,r+1.5,'rgba(235,248,255,.55)','rgba(235,248,255,0)');
  }
  return EDGE_CACHE[key]=c;
}

/* ---- ground detail props baked into the terrain ---- */
const FLOWER_COLS=['#f4f1e6','#f2d24a','#b778e6','#e8566a'];
function tuft(g,x,y,col){ g.strokeStyle=col; g.lineWidth=1; g.lineCap='round'; for(let k=-1;k<=1;k++){ g.beginPath(); g.moveTo(x+k*1.5,y); g.lineTo(x+k*2.6,y-4+Math.abs(k)); g.stroke(); } }
function tileDetail(g,key,x,y){
  const px=x*TILE, py=y*TILE, r=(s)=>hash2(x,y,s);
  if(key==='grass'||key==='grass2'){
    for(let i=0;i<3;i++) if(r(10+i)<0.5) tuft(g,px+4+r(20+i)*24,py+8+r(30+i)*20,key==='grass2'?'#2a5a34':'#59964a');
    if(r(40)<0.08){ const fx=px+6+r(41)*20, fy=py+8+r(42)*18, c=FLOWER_COLS[Math.floor(r(43)*4)]; g.strokeStyle='#2f5a2a'; g.beginPath(); g.moveTo(fx,fy); g.lineTo(fx,fy+3); g.stroke(); g.fillStyle=c; g.beginPath(); g.arc(fx,fy,1.7,0,7); g.fill(); g.fillStyle='#f6d34a'; g.fillRect(fx-.5,fy-.5,1,1); }
    if(r(51)<0.05){ const sx=px+6+r(52)*20, sy=py+10+r(53)*16; g.fillStyle='rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(sx+.5,sy+1,2.4,1.2,0,0,7); g.fill(); g.fillStyle='#7a7a82'; g.beginPath(); g.ellipse(sx,sy,2.2,1.5,0,0,7); g.fill(); g.fillStyle='rgba(255,255,255,.3)'; g.fillRect(sx-1,sy-1,1.6,1); }
  } else if(key==='dirt'||key==='mud'){
    if(r(60)<0.25){ g.fillStyle='rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(px+8+r(61)*16,py+8+r(62)*16,4+r(63)*3,1.6,0,0,7); g.fill(); }
  } else if(key==='snow'){
    if(r(70)<0.3){ g.fillStyle='rgba(255,255,255,.9)'; const sx=px+r(71)*30, sy=py+r(72)*30; g.fillRect(sx,sy,1.5,1.5); g.fillRect(sx-1,sy+.4,3.5,.6); }
  } else if(key==='cave'||key==='stone'||key==='gravepath'||key==='floor'){
    if(r(80)<0.12){ const sx=px+6+r(81)*20, sy=py+8+r(82)*16; g.fillStyle='rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(sx+.6,sy+1,2.4,1.2,0,0,7); g.fill(); g.fillStyle=shade('#6a6a74',(r(83)-.5)*.4); g.beginPath(); g.ellipse(sx,sy,2.2,1.5,0,0,7); g.fill(); }
    if(key==='gravepath'&&r(84)<0.08){ g.fillStyle='rgba(70,120,70,.5)'; g.beginPath(); g.ellipse(px+r(85)*28+2,py+r(86)*28+2,3,1.5,0,0,7); g.fill(); }
  } else if(key==='sand'){
    if(r(90)<0.07){ const sx=px+6+r(91)*20, sy=py+8+r(92)*16; g.fillStyle='#efe6d4'; g.beginPath(); g.ellipse(sx,sy,1.8,1.2,0,0,7); g.fill(); }
  }
}
const SHADOW_BY_TYPE={tree:[16,26,15,6,.34],deadtree:[16,27,9,4,.26],rock:[16,27,11,4.5,.3],bush:[16,27,10,4,.25],well:[16,28,15,6,.3],statue:[16,28,11,4,.3],column:[16,28,9,3.6,.3],crate:[16,28,12,4,.28],barrel:[16,28,10,4,.28],haystack:[16,28,13,5,.28],sarcophagus:[16,28,13,4.5,.3],gravestone:[16,28,9,3.6,.26],crystal:[16,28,8,3,.3],cauldron:[16,28,11,4,.3],altar:[16,28,14,4,.3],gate:[16,30,20,5,.3],tent:[16,28,12,4,.3],beam:[16,28,14,4,.3],stall:[24,28,22,5,.3],banner:[8,28,6,3,.25],lamppost:[12,28,6,3,.28],log:[22,27,18,4,.28],brazier:[14,28,9,3.4,.3],campfire:[16,26,12,4,.3],scarecrow:[18,28,8,3,.26],minecart:[20,28,16,4,.3],obelisk:[15,28,10,3.6,.32],sign:[14,28,7,3,.25]};

/* ---- bake an entire map's terrain + shadows into one offscreen canvas ---- */
function bakeMap(def){
  if(def._bake) return def._bake;
  const W=def.width*TILE, H=def.height*TILE; const c=mkCanvas(W,H), g=c.getContext('2d');
  const grid=def.ground; const water=[], lava=[];
  for(let y=0;y<def.height;y++) for(let x=0;x<def.width;x++){
    const key=grid[y][x]; g.drawImage(TILE_VAR[key][Math.floor(hash2(x,y,1)*4)],x*TILE,y*TILE);
    if(key==='water'||key==='deepwater') water.push([x,y,key==='deepwater']);
    if(key==='lava') lava.push([x,y]);
  }
  const D=[['n',0,-1],['s',0,1],['e',1,0],['w',-1,0]];
  for(let y=0;y<def.height;y++) for(let x=0;x<def.width;x++){
    const key=grid[y][x]; if(key==='bridge') continue; const pri=TILE_TYPES[key].pri;
    D.forEach(([d,dx,dy])=>{
      const nx=x+dx, ny=y+dy; if(nx<0||ny<0||nx>=def.width||ny>=def.height) return;
      const nk=grid[ny][nx]; if(nk===key||nk==='bridge') return;
      if(TILE_TYPES[nk].pri>pri){ g.drawImage(edgePiece(nk,d),x*TILE,y*TILE); if((key==='water'||key==='deepwater')&&nk!=='water'&&nk!=='deepwater'&&nk!=='lava') g.drawImage(foamPiece(d),x*TILE,y*TILE); }
    });
  }
  for(let y=0;y<def.height;y++) for(let x=0;x<def.width;x++) tileDetail(g,grid[y][x],x,y);
  // soft ground shadows under objects
  def.objects.forEach(o=>{
    const s=SHADOW_BY_TYPE[o.type]; if(!s) return;
    const sx=o.x*TILE+s[0], sy=o.y*TILE+s[1]-2;
    const gr=g.createRadialGradient(sx,sy,0,sx,sy,s[2]); gr.addColorStop(0,'rgba(0,0,0,'+s[4]+')'); gr.addColorStop(1,'rgba(0,0,0,0)');
    g.save(); g.translate(sx,sy); g.scale(1,s[3]/s[2]); g.translate(-sx,-sy); g.fillStyle=gr; g.beginPath(); g.arc(sx,sy,s[2],0,7); g.fill(); g.restore();
  });
  def._bake=c; def._water=water; def._lava=lava;
  // per-object sprite variants (neighbour aware buildings, random tree shapes ...)
  const om={}; def.objects.forEach(o=>{ om[o.x+','+o.y]=o; });
  const has=(x,y,t)=>{ const q=om[x+','+y]; return !!q&&q.type===t; };
  def.objects.forEach(o=>{
    o.v=Math.floor(hash2(o.x,o.y,7)*8);
    if(o.fv!=null){ o.v=o.fv; return; }
    if(o.type==='woodwall'){
      const n=has(o.x,o.y-1,'woodwall'), s2=has(o.x,o.y+1,'woodwall'), w=has(o.x-1,o.y,'woodwall'), e=has(o.x+1,o.y,'woodwall');
      let L=1,i=0; for(let xx=o.x-1;has(xx,o.y,'woodwall');xx--){ i++; L++; } for(let xx=o.x+1;has(xx,o.y,'woodwall');xx++) L++;
      if(!n) o.v=(w?0:1)+(e?0:2);                       // roof 0..3
      else if(!s2) o.v=4+(i===Math.floor((L-1)/2)?1:0);  // 4 plain wall, 5 door
      else o.v=6+(o.x%2);                                // 6/7 windowed wall
    } else if(o.type==='wall'){ o.v=has(o.x,o.y-1,'wall')?1:0; }
    else if(o.type==='fence'){ o.v=(has(o.x-1,o.y,'fence')||has(o.x+1,o.y,'fence'))?0:1; }
  });
  return c;
}

/* ---- animated terrain (water shimmer, lava glow) drawn every frame ---- */
function drawTerrainFX(def,x0,y0,x1,y1,t){
  const z=camera.zoom;
  if(def._water){
    ctx.save(); ctx.lineWidth=Math.max(1,z); ctx.lineCap='round';
    def._water.forEach(w=>{
      if(w[0]<x0||w[0]>x1||w[1]<y0||w[1]>y1) return;
      const sp=worldToScreen(w[0]*TILE,w[1]*TILE);
      for(let k=0;k<2;k++){
        const ph=t*0.0007+w[0]*0.9+w[1]*1.3+k*2.1;
        const ox=((Math.sin(ph)+1)/2)*14*z, oy=(8+k*14+Math.sin(ph*1.7)*2)*z;
        ctx.strokeStyle='rgba(210,240,255,'+((w[2]?0.10:0.18)*(0.5+0.5*Math.sin(ph*2))).toFixed(3)+')';
        ctx.beginPath(); ctx.moveTo(sp.x+ox+2*z,sp.y+oy); ctx.quadraticCurveTo(sp.x+ox+9*z,sp.y+oy-2*z,sp.x+ox+16*z,sp.y+oy); ctx.stroke();
      }
    });
    ctx.restore();
  }
  if(def._lava){
    ctx.save(); ctx.globalCompositeOperation='lighter';
    def._lava.forEach(l=>{
      if(l[0]<x0||l[0]>x1||l[1]<y0||l[1]>y1) return;
      const sp=worldToScreen(l[0]*TILE,l[1]*TILE);
      const a=0.10+0.10*Math.sin(t*0.002+l[0]*1.7+l[1]*2.3);
      ctx.fillStyle='rgba(255,120,30,'+a.toFixed(3)+')'; ctx.fillRect(sp.x,sp.y,TILE*z,TILE*z);
      const bx=sp.x+((Math.sin(t*0.0011+l[0]*3)+1)/2)*TILE*z, by=sp.y+((Math.cos(t*0.0009+l[1]*2)+1)/2)*TILE*z;
      pRadialScreen(bx,by,6*z,'rgba(255,200,80,.35)','rgba(255,200,80,0)');
    });
    ctx.restore();
  }
}
function pRadialScreen(x,y,r,c0,c1){ const gr=ctx.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,c0); gr.addColorStop(1,c1); ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill(); }

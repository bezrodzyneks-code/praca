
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
const _imgCache={};
function iconImage(it){
  const url=itemIcon(it); let im=_imgCache[url];
  if(!im){ if(typeof Image==='undefined') return null; im=new Image(); im.src=url; _imgCache[url]=im; }
  return (im.complete&&im.naturalWidth)?im:null;
}

const FLAME_OFF={torch:27,brazier:20,campfire:11,lamppost:50};
const LIGHT_BY_TYPE={torch:{r:118,rgb:'255,150,60',a:.34},brazier:{r:130,rgb:'255,140,50',a:.36},campfire:{r:125,rgb:'255,140,50',a:.36},lamppost:{r:105,rgb:'255,205,120',a:.3},crystal:{r:80,rgb:'90,230,255',a:.26},altar:{r:86,rgb:'190,100,255',a:.26},cauldron:{r:70,rgb:'110,255,120',a:.22},mushroom:{r:46,rgb:'60,255,230',a:.14},obelisk:{r:78,rgb:'190,110,255',a:.24}};

/* ---- warianty wizualne potworów: kolory zależne od strefy, w której występują, + drobny rozrzut barwy i rozmiaru ---- */
function hexToHsl(hex){ const n=parseInt(hex.slice(1),16), r=(n>>16&255)/255, g=(n>>8&255)/255, b=(n&255)/255, mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2; let h=0,s=0;
  if(mx!==mn){ const d=mx-mn; s=l>.5?d/(2-mx-mn):d/(mx+mn); h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4; h*=60; } return [h,s,l]; }
function hslToHex(h,s,l){ const a=s*Math.min(l,1-l), f=n=>{ const k=(n+h/30)%12; const c=l-a*Math.max(-1,Math.min(k-3,9-k,1)); return Math.round(255*c).toString(16).padStart(2,'0'); }; return '#'+f(0)+f(8)+f(4); }
function tintHex(c,dh,sm,dl){ if(typeof c!=='string'||c[0]!=='#'||c.length!==7) return c; const x=hexToHsl(c); return hslToHex(((x[0]+dh)%360+360)%360,Math.max(0,Math.min(1,x[1]*sm)),Math.max(.04,Math.min(.92,x[2]+dl))); }
const ZONE_TINT={icecitadel:[190,.75,.13],mountains:[185,.65,.1],dunes:[38,.8,.1],forge:[-16,1.15,-.04],demonlands:[-10,1.1,-.03],shadowrealm:[275,.8,-.1],fortress:[262,.7,-.07],crypt:[0,.4,-.04],cemetery:[0,.55,-.02],swamp:[62,.9,-.05],cave:[205,.45,-.05],mine:[22,.6,-.04]};
const TINT_FIELDS=['bodyColor','headColor','pants','accent','accent2','hair','hood','hat','wings','glow','cloak','shield','belt','helm'];
let TPL_AMB=null; const MON_ART_CACHE={};
function tplOfDef(def){ return Object.keys(MONSTER_DEFS).find(k=>MONSTER_DEFS[k].name===def.name)||null; }
const ITEM_ICON_COLORS={common:'#c9c9c9', rare:'#7fa8e8', epic:'#c47fe8', legendary:'#ff9a3a', potion:'#7fc48a'};
const ITEM_BEAM_RGB={common:'230,230,240', rare:'110,170,255', epic:'200,110,255', legendary:'255,160,50', potion:'120,240,150'};


/* ---- minimap with fog of war ---- */

/* ============================================================
   GAME LOOP: UPDATE
   ============================================================ */
function resizeCanvas(){
  canvas.width=canvas.clientWidth*devicePixelRatio; canvas.height=canvas.clientHeight*devicePixelRatio;
  dbgCanvas.width=canvas.width; dbgCanvas.height=canvas.height;
}
window.addEventListener('resize',resizeCanvas);

function updateWorld(dt){
  if(anyModalOpen()) return; // pause world sim while a panel is open
  if(hitstop>0){ hitstop-=dt; dt*=0.12; }
  if(player.dead){ updateDeath(dt); updateCamera(dt); return; }
  updatePlayerMovement(dt);
  updatePet(dt);
  updateCombatAction(dt);
  if(isAction()) updateMonstersAction(dt); else updateMonsters(dt);
  updateRegen(dt);
  updateCamera(dt);
  S.world.clock += dt*2; // in-game minutes
  if(S.world.clock>1440){ S.world.clock-=1440; S.world.day=(S.world.day||0)+1; }
  detectInteractable();
}
function isNight(){ const c=S.world.clock%1440; return c<300 || c>1140; } // night ~19:00-05:00

function updatePlayerMovement(dt){
  const def=world.def;
  const clampP=()=>{ player.x=Math.max(0,Math.min(def.width-1,player.x)); player.y=Math.max(0,Math.min(def.height-1,player.y)); };
  if(player.dash){
    const st=Math.min(dt,player.dash.t), nx=player.x+player.dash.vx*st, ny=player.y+player.dash.vy*st;
    if(freeNoMon(nx,player.y)) player.x=nx; if(freeNoMon(player.x,ny)) player.y=ny; clampP();
    if(player.dash.charge){ const ch=player.dash.charge; liveTargets().forEach(m=>{ if(!ch.hit.includes(m)&&Math.hypot(m.x-player.x,m.y-player.y)<1.35){ ch.hit.push(m); hitMonster(m,rollDamage(ch.mult),{stun:ch.stun,kb:.7,color:'#ffd8a0'}); } }); }
    player.moving=true; player.dash.t-=dt; if(player.dash.t<=0) player.dash=null;
    pEmit({type:'dust',x:player.x*TILE+16,y:player.y*TILE+28,vx:0,vy:0,life:.35,size:3});
    revealFog(world.currentId,Math.round(player.x),Math.round(player.y),6); checkPortalTrigger(); return;
  }
  const v=readMoveInput();
  player.moving=!!v;
  if(v){
    const dx=v[0], dy=v[1];
    if(Math.abs(dx)>Math.abs(dy)) player.dir=dx>0?'right':'left'; else if(Math.abs(dy)>0.01) player.dir=dy>0?'down':'up';
    player.aim=Math.atan2(dy,dx);
    const slow=(player.status&&player.status.slow>0)?0.55:1, msb=(1+((S.hero&&S.hero.ms)||0))*((player.buffs&&player.buffs.ms>0)?(player.buffs.msMul||1):1)*(player.mounted&&curMount()?1+curMount().ms:1);
    const step=player.speed*slow*msb*dt;
    const nx=player.x+dx*step, ny=player.y+dy*step;
    // separate-axis collision so sliding along walls feels smooth
    if(tileFree(def,Math.round(nx),Math.round(player.y))) player.x=nx;
    if(tileFree(def,Math.round(player.x),Math.round(ny))) player.y=ny;
    clampP();
    player.animT+=dt;
    if(player.animT>0.16){ player.animT=0; player.frame=(player.frame+1)%4; }
    revealFog(world.currentId,Math.round(player.x),Math.round(player.y),6);
    checkPortalTrigger();
    checkGroundItemPickupProximity();
  } else { player.frame=0; player.animT=0; }
}
function frameForAnim(t,speed){ const f=Math.floor(t*(speed||6))%4; return f===3?1:f; } // 0,1,2,1 walk cycle

function checkPortalTrigger(){
  const p=portalAt(world.def,Math.round(player.x),Math.round(player.y));
  if(!p) return;
  if(p.requiresFlag && !S.world.flags[p.requiresFlag]){
    const d=world.def;
    if(p.y<=0) player.y=p.y+1.6; else if(p.y>=d.height-1) player.y=p.y-1.6;
    if(p.x<=0) player.x=p.x+1.6; else if(p.x>=d.width-1) player.x=p.x-1.6;
    if(!player.warnT||performance.now()-player.warnT>1500){ toast('Brama jest zapieczętowana. Pokonaj strażnika tej krainy.'); player.warnT=performance.now(); }
    return;
  }
  enterMap(p.targetMap,p.spawnX,p.spawnY); save();
}
function checkGroundItemPickupProximity(){
  // items are picked up via interact prompt, not auto; see detectInteractable
}

function updateCamera(dt){
  { const cw0=canvas.width/devicePixelRatio, ch0=canvas.height/devicePixelRatio; if(cw0>2&&ch0>2){ const minZ=Math.max(cw0/(world.def.width*TILE), ch0/(world.def.height*TILE)); if(camera.zoom<minZ) camera.zoom=minZ; } }
  const targetX=player.x*TILE, targetY=player.y*TILE;
  camera.x += (targetX-camera.x)*Math.min(1,dt*8);
  camera.y += (targetY-camera.y)*Math.min(1,dt*8);
  const halfW=(canvas.width/devicePixelRatio)/2/camera.zoom, halfH=(canvas.height/devicePixelRatio)/2/camera.zoom;
  const maxX=world.def.width*TILE-halfW, maxY=world.def.height*TILE-halfH;
  camera.x=Math.max(halfW,Math.min(Math.max(halfW,maxX),camera.x));
  camera.y=Math.max(halfH,Math.min(Math.max(halfH,maxY),camera.y));
}

function updateMonsters(dt){
  world.monsters.forEach(m=>{
    if(m.dead) return;
    if(m.nightOnly && !isNight()){ return; } // dormant during day, doesn't move/attack
    m.animT+=dt; if(m.animT>0.2){ m.animT=0; m.frame=(m.frame+1)%3; }
    const distToPlayer=Math.hypot(player.x-m.x, player.y-m.y);
    const detectRange = m.boss?99: (m.elite?5.5:4);
    if(m.state==='idle' || m.state==='patrol'){
      if(distToPlayer<detectRange && !m.boss){ m.state='chase'; }
      else if(!m.boss){
        m.moveT-=dt;
        if(m.moveT<=0){
          m.moveT=1.2+Math.random()*1.8;
          if(Math.random()<0.55){
            const ang=Math.random()*Math.PI*2;
            const tx=m.homeX+Math.cos(ang)*m.radius, ty=m.homeY+Math.sin(ang)*m.radius;
            m.tx=Math.max(0,Math.min(world.def.width-1,tx)); m.ty=Math.max(0,Math.min(world.def.height-1,ty));
            m.state='patrol';
          } else m.state='idle';
        }
        if(m.state==='patrol' && m.tx!=null){
          const mdx=m.tx-m.x, mdy=m.ty-m.y, mlen=Math.hypot(mdx,mdy);
          if(mlen>0.15){
            const sp=1.0*dt;
            const nx=m.x+mdx/mlen*sp, ny=m.y+mdy/mlen*sp;
            if(tileFree(world.def,Math.round(nx),Math.round(m.y),m)) m.x=nx;
            if(tileFree(world.def,Math.round(m.x),Math.round(ny),m)) m.y=ny;
            m.dir=Math.abs(mdx)>Math.abs(mdy)?(mdx>0?'right':'left'):(mdy>0?'down':'up');
          } else m.state='idle';
        }
      }
    } else if(m.state==='chase'){
      if(distToPlayer>detectRange*1.6 && !m.boss){ m.state='idle'; m.moveT=0.4; }
      else if(distToPlayer>1.05){
        const mdx=player.x-m.x, mdy=player.y-m.y, mlen=Math.hypot(mdx,mdy);
        const sp=(m.boss?1.6:1.5)*dt;
        const nx=m.x+mdx/mlen*sp, ny=m.y+mdy/mlen*sp;
        if(tileFree(world.def,Math.round(nx),Math.round(m.y),m)) m.x=nx;
        if(tileFree(world.def,Math.round(m.x),Math.round(ny),m)) m.y=ny;
        m.dir=Math.abs(mdx)>Math.abs(mdy)?(mdx>0?'right':'left'):(mdy>0?'down':'up');
      } else {
        startWorldCombat(m);
      }
    }
  });
}

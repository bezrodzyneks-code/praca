/* ============================================================
   AI POTWORÓW w trybie akcji (klasa MonsterAI): statusy, ruch, patrol, ataki z zapowiedzią, kontakt.
   Stare funkcje globalne zostają jako cienkie opakowania (reszta kodu woła je po staremu).
   ============================================================ */
let dt_=0;
class MonsterAI {
  /* ---------------- monster AI (action mode) ---------------- */
  tickMonsterStatus(m,dt){
    const s=m.status; if(s.stun>0) s.stun-=dt; if(s.slow>0) s.slow-=dt;
    ['burn','poison'].forEach(k=>{
      const st=s[k]; if(!st) return; st.t-=dt; st.acc=(st.acc||0)+dt;
      if(st.acc>=.5){ st.acc-=.5; const d=Math.max(1,Math.round(st.dps*.5)); m.curHp-=d; if(typeof netMonsterDamage==='function') netMonsterDamage(m,d); addFloater(m.x,m.y-.6,String(d),k==='burn'?'#ff9040':'#8aff6a',false);
        pEmit({type:k==='burn'?'ember':'drop',x:m.x*TILE+16,y:m.y*TILE+8,vx:(Math.random()-.5)*20,vy:-24,g:k==='burn'?0:90,life:.6,size:1.5,col:k==='burn'?'#ff9a3a':'#7aff5a'});
        if(m.curHp<=0){ killMonster(m); return; } }
      if(st.t<=0) s[k]=null;
    });
  }
  moveToward(m,tx,ty,step){
    const dx=tx-m.x, dy=ty-m.y, l=Math.hypot(dx,dy); if(l<0.001) return;
    const nx=m.x+dx/l*step, ny=m.y+dy/l*step;
    if(tileFree(world.def,Math.round(nx),Math.round(m.y),m)) m.x=nx;
    if(tileFree(world.def,Math.round(m.x),Math.round(ny),m)) m.y=ny;
    m.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
  }
  patrolStep(m,dt){
    m.moveT-=dt;
    if(m.moveT<=0){ m.moveT=1.2+Math.random()*1.8;
      if(Math.random()<0.55){ const ang=Math.random()*Math.PI*2; m.tx=Math.max(0,Math.min(world.def.width-1,m.homeX+Math.cos(ang)*m.radius)); m.ty=Math.max(0,Math.min(world.def.height-1,m.homeY+Math.sin(ang)*m.radius)); m.state='patrol'; } else m.state='idle'; }
    if(m.state==='patrol'&&m.tx!=null){ const l=Math.hypot(m.tx-m.x,m.ty-m.y); if(l>0.15) this.moveToward(m,m.tx,m.ty,1.0*dt_); else m.state='idle'; }
  }
  atkParams(m,A,kind){
    switch(kind){
      case 'melee': return {k:'melee',range:A.k==='melee'?A.range:1.45,arc:A.arc||1.9,wind:A.k==='melee'?A.wind:.45,dmg:A.k==='melee'?A.dmg:.7,drain:A.drain,slow:A.slow};
      case 'lunge': return {k:'lunge',range:A.range,wind:A.wind,dmg:A.dmg};
      case 'slam': return {k:'slam',r:A.radius,wind:A.wind,dmg:A.dmg};
      case 'bolt': case 'spit': return {k:kind,range:A.range,wind:A.wind,dmg:A.dmg,burn:A.burn,poison:A.poison,thorn:A.thorn};
      case 'breath': return {k:'breath',range:m.boss?5.4:4.8,arc:1.2,wind:m.boss?.95:.9,dmg:A.dmg};
      case 'stomp': return {k:'slam',r:2.7,wind:.9,dmg:1.6,boss:true};
      case 'meteor': return {k:'meteor',wind:1.0,dmg:1.35};
    }
    return {k:'melee',range:1.4,arc:1.9,wind:.5,dmg:1};
  }
  pickAttack(m,A,dist){
    if(m.boss){ if(dist>7) return null; const seq=m.enraged?['meteor','breath','stomp','meteor']:['breath','stomp','meteor']; m.patI=(m.patI||0); const k=(dist<3.2&&m.patI%3!==2)?'stomp':seq[m.patI%seq.length]; m.patI++; return k; }
    if(A.k==='spit'||A.k==='bolt'){ if(dist<1.7) return 'melee'; return dist<=A.range?A.k:null; }
    return dist<=A.range?A.k:null;
  }
  startAttack(m,P){
    m.state='windup'; m.P=P; m.windT=P.wind*(m.affix==='frenzied'?0.7:1)*(m.enraged?.85:1); m.windDur=m.windT;
    m.atkAng=Math.atan2(player.y-m.y,player.x-m.x);
    m.dir=Math.abs(Math.cos(m.atkAng))>Math.abs(Math.sin(m.atkAng))?(Math.cos(m.atkAng)>0?'right':'left'):(Math.sin(m.atkAng)>0?'down':'up');
    if(P.k==='melee'||P.k==='breath') m.tele={t:'cone',x:m.x,y:m.y,ang:m.atkAng,range:P.range,arc:P.arc};
    else if(P.k==='lunge') m.tele={t:'line',x:m.x,y:m.y,ang:m.atkAng,len:P.range,w:.9};
    else if(P.k==='slam') m.tele={t:'circle',x:m.x,y:m.y,r:P.r};
    else if(P.k==='bolt'||P.k==='spit') m.tele={t:'aim',x:m.x,y:m.y,ang:m.atkAng,len:3};
    else if(P.k==='meteor'){
      m.tele=null; const n=m.enraged?5:3;
      for(let i=0;i<n;i++){ const a=Math.random()*6.283, r=i===0?0:1.2+Math.random()*2.2; globalTele.push({x:Math.max(1,Math.min(world.def.width-2,player.x+Math.cos(a)*r)),y:Math.max(1,Math.min(world.def.height-2,player.y+Math.sin(a)*r)),r:1.35,t:0,dur:1.0+i*.18,dmg:m.def.atk*P.dmg,meteor:true,src:m}); }
      addFloater(m.x,m.y-1.6,'METEORY!','#ff5a3a',true);
    }
  }
  strike(m){
    const P=m.P, A=MON_ATK[m.def.kind]||MON_ATK.goblin; const base=m.def.atk*P.dmg*(m.enraged?1.2:1);
    const px=m.x*TILE+16, py=m.y*TILE+16;
    if(P.k==='melee'){
      const dx=player.x-m.x, dy=player.y-m.y, d=Math.hypot(dx,dy);
      if(d<=P.range+0.3&&(d<0.8||angDiff(Math.atan2(dy,dx),m.atkAng)<=P.arc/2)) damagePlayer(base,m,{drain:P.drain,slow:P.slow||m.affix==='chilling'});
      for(let i=0;i<8;i++){ const a=m.atkAng+(Math.random()-.5)*P.arc, sp=60+Math.random()*60; pEmit({type:'spark',x:px,y:py,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:0,life:.2,size:1.6,col:'#ffd0c0'}); }
    } else if(P.k==='lunge'){ m.dash={vx:Math.cos(m.atkAng)*8.5,vy:Math.sin(m.atkAng)*8.5,t:.3,hit:false,base:base}; }
    else if(P.k==='slam'){
      if(Math.hypot(player.x-m.x,player.y-m.y)<=P.r) damagePlayer(base,m,{});
      pEmit({type:'ring',x:px,y:py,life:.4,size:6,max:P.r*TILE,col:'#ffb060'}); shake(P.boss?5:3,.2);
      for(let i=0;i<16;i++){ const a=Math.random()*6.283; pEmit({type:'dust',x:px+Math.cos(a)*P.r*TILE*.8,y:py+Math.sin(a)*P.r*TILE*.8,vx:Math.cos(a)*30,vy:Math.sin(a)*30,life:.5,size:3}); }
    } else if(P.k==='bolt'||P.k==='spit'){
      const a=Math.atan2(player.y-m.y,player.x-m.x);
      spawnProjectile({owner:'m',kind:P.thorn?'thorn':(P.k==='spit'?'spit':'bolt'),x:m.x,y:m.y-.2,ang:a,speed:5.8,dmgRaw:base,life:2.6,radius:.4,poison:P.poison,burn:P.burn,src:m});
    } else if(P.k==='breath'){
      const dx=player.x-m.x, dy=player.y-m.y, d=Math.hypot(dx,dy);
      if(d<=P.range+0.3&&angDiff(Math.atan2(dy,dx),m.atkAng)<=P.arc/2) damagePlayer(base,m,{burn:true});
      for(let i=0;i<40;i++){ const a=m.atkAng+(Math.random()-.5)*P.arc, sp=100+Math.random()*180; pEmit({type:'fire',x:px,y:py,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:.35+Math.random()*.3,size:4+Math.random()*3}); }
      shake(m.boss?4:2,.25);
    }
    m.tele=null; m.state='recover'; m.recT=P.k==='lunge'?.7:.4;
    m.cdT=(m.boss?(m.enraged?1.0:1.6):A.cd)*(m.affix==='frenzied'?.6:1)*(0.9+Math.random()*.3);
  }
  updateMonstersAction(dt){
    dt_=dt;
    world.monsters.forEach(m=>{
      if(m.dead) return;
      if(m.nightOnly&&!isNight()) return;
      if(!m.status) m.status={stun:0,slow:0,burn:null,poison:null};
      m.animT+=dt; if(m.animT>0.2){ m.animT=0; m.frame=(m.frame+1)%3; }
      this.tickMonsterStatus(m,dt); if(m.dead) return;
      const A=MON_ATK[m.def.kind]||MON_ATK.goblin;
      const dx=player.x-m.x, dy=player.y-m.y, dist=Math.hypot(dx,dy);
      m.cdT=Math.max(0,(m.cdT||0)-dt);
      if(m.boss&&!m.enraged&&m.curHp<m.def.hp*0.5){ m.enraged=true; addFloater(m.x,m.y-1.6,'WŚCIEKŁOŚĆ!','#ff3a5a',true); shake(6,.5); for(let k=0;k<2;k++) pEmit({type:'ring',x:m.x*TILE+16,y:m.y*TILE+16,life:.8+k*.2,size:10,max:80+k*30,col:'#ff3a5a'}); }
      if(m.dash){
        const st=Math.min(dt,m.dash.t); const nx=m.x+m.dash.vx*st, ny=m.y+m.dash.vy*st;
        if(tileFree(world.def,Math.round(nx),Math.round(m.y),m)) m.x=nx; if(tileFree(world.def,Math.round(m.x),Math.round(ny),m)) m.y=ny;
        if(!m.dash.hit&&Math.hypot(player.x-m.x,player.y-m.y)<1.0&&!player.dead){ m.dash.hit=true; damagePlayer(m.dash.base,m,{}); }
        pEmit({type:'dust',x:m.x*TILE+16,y:m.y*TILE+28,vx:0,vy:0,life:.3,size:2});
        m.dash.t-=dt; if(m.dash.t<=0) m.dash=null; return;
      }
      if(m.status.stun>0){ m.tele=null; if(m.state==='windup') m.state='chase'; if(Math.random()<dt*8) pEmit({type:'star',x:m.x*TILE+16+(Math.random()-.5)*14,y:m.y*TILE-4,vx:0,vy:-10,g:0,life:.5,size:1.8,col:'#ffe27a'}); return; }
      const detect=m.boss?99:(m.elite?6:4.2);
      const spd=A.spd*(m.affix==='swift'?1.35:1)*(m.status.slow>0?0.5:1)*(m.enraged?1.25:1);
      if(m.state==='idle'||m.state==='patrol'){
        if(!player.dead&&dist<detect&&!(m.boss&&dist>14)) aggro(m); else if(!m.boss) this.patrolStep(m,dt);
      } else if(m.state==='chase'){
        if(player.dead){ m.state='return'; return; }
        const homeD=Math.hypot(m.x-m.homeX,m.y-m.homeY);
        if(!m.boss&&(dist>detect*2.6||homeD>16)){ m.state='return'; return; }
        if(m.cdT<=0){ const kind=this.pickAttack(m,A,dist); if(kind){ this.startAttack(m,this.atkParams(m,A,kind)); return; } }
        const want=A.pref||(A.range*0.78);
        if(dist>want) this.moveToward(m,player.x,player.y,spd*dt);
        else if(A.pref&&dist<A.pref*0.55) this.moveToward(m,m.x-dx,m.y-dy,spd*dt*.6);
        else { m.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'); }
      } else if(m.state==='windup'){
        m.windT-=dt; if(m.windT<=0) this.strike(m);
      } else if(m.state==='recover'){
        m.recT-=dt; if(m.recT<=0) m.state='chase';
      } else if(m.state==='return'){
        if(!m.boss&&dist<detect*0.9&&!player.dead){ m.state='chase'; return; }
        const l=Math.hypot(m.homeX-m.x,m.homeY-m.y);
        if(l>0.3) this.moveToward(m,m.homeX,m.homeY,1.6*dt); else m.state='idle';
        m.curHp=Math.min(m.def.hp,m.curHp+m.def.hp*0.15*dt);
      }
    });
  }
  updateTelegraphs(dt){
    for(let i=globalTele.length-1;i>=0;i--){
      const g=globalTele[i]; g.t+=dt;
      if(g.t>=g.dur){
        const px=g.x*TILE+16, py=g.y*TILE+16;
        pEmit({type:'ring',x:px,y:py,life:.4,size:6,max:g.r*TILE,col:'#ff8a3a'});
        for(let k=0;k<20;k++){ const a=Math.random()*6.283, sp=40+Math.random()*120; pEmit({type:'fire',x:px,y:py,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-30,life:.4+Math.random()*.3,size:4+Math.random()*3}); }
        if(g.owner==='p'){ liveTargets().forEach(m=>{ if(Math.hypot(m.x-g.x,m.y-g.y)<=g.r) hitMonster(m,rollDamage(g.dmgMult),{burn:true,burnPow:.4,kb:.6,color:'#ffb070'}); }); }
        else if(!player.dead&&Math.hypot(player.x-g.x,player.y-g.y)<=g.r) damagePlayer(g.dmg,g.src,{burn:!!g.meteor});
        shake(3,.15); globalTele.splice(i,1);
      }
    }
  }
}
const MONSTERAI=new MonsterAI();
// opakowania używane w pozostałych plikach
function tickMonsterStatus(m,dt){ return MONSTERAI.tickMonsterStatus(m,dt); }
function moveToward(m,tx,ty,step){ return MONSTERAI.moveToward(m,tx,ty,step); }
function patrolStep(m,dt){ return MONSTERAI.patrolStep(m,dt); }
function atkParams(m,A,kind){ return MONSTERAI.atkParams(m,A,kind); }
function pickAttack(m,A,dist){ return MONSTERAI.pickAttack(m,A,dist); }
function startAttack(m,P){ return MONSTERAI.startAttack(m,P); }
function strike(m){ return MONSTERAI.strike(m); }
function updateMonstersAction(dt){ return MONSTERAI.updateMonstersAction(dt); }
function updateTelegraphs(dt){ return MONSTERAI.updateTelegraphs(dt); }

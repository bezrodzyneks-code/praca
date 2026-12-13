/* ============================================================
   WALKA (klasa Combat): obrażenia potworów, ataki gracza, pociski, obrażenia gracza, śmierć i odrodzenie.
   Stare funkcje globalne zostają jako cienkie opakowania (reszta kodu woła je po staremu).
   ============================================================ */
class Combat {
  canAct(){ return gameRunning&&player&&!player.dead&&!player.dash&&!anyModalOpen(); }
  liveTargets(){ return world.monsters.filter(m=>!m.dead&&!(m.nightOnly&&!isNight())); }
  nearestTarget(range){ let best=null,bd=range; this.liveTargets().forEach(m=>{ const d=Math.hypot(m.x-player.x,m.y-player.y); if(d<bd){ bd=d; best=m; } }); return best; }
  aimAngle(range){ const t=this.nearestTarget(range); return t?Math.atan2(t.y-player.y,t.x-player.x):player.aim; }
  faceAngle(a){ player.aim=a; player.dir=Math.abs(Math.cos(a))>Math.abs(Math.sin(a))?(Math.cos(a)>0?'right':'left'):(Math.sin(a)>0?'down':'up'); }
  rollDamage(mult,forceCrit,bonus){
    const crit=!!forceCrit||Math.random()<(pCrit()+(bonus||0)); let d=pAtk()*mult*(0.9+Math.random()*0.25); if(crit) d*=1.75*(1+specVal('critDmg'));
    return {dmg:Math.max(1,Math.round(d)),crit:crit};
  }
  readMoveInput(){
    let dx=0,dy=0;
    if(keys['w']||keys['arrowup']) dy-=1; if(keys['s']||keys['arrowdown']) dy+=1;
    if(keys['a']||keys['arrowleft']) dx-=1; if(keys['d']||keys['arrowright']) dx+=1;
    if(touchMove.active&&(Math.abs(touchMove.x)>0.15||Math.abs(touchMove.y)>0.15)){ dx=touchMove.x; dy=touchMove.y; }
    const len=Math.hypot(dx,dy); return len>0.05?[dx/len,dy/len]:null;
  }
  freeNoMon(x,y){ const d=world.def; return tileWalkable(d,Math.round(x),Math.round(y))&&!isBlockedByObject(d,Math.round(x),Math.round(y))&&!chestAt(d,Math.round(x),Math.round(y)); }

  /* ---------------- damage to monsters ---------------- */
  knock(m,dx,dy){ const nx=m.x+dx, ny=m.y+dy; if(tileFree(world.def,Math.round(nx),Math.round(m.y),m)) m.x=nx; if(tileFree(world.def,Math.round(m.x),Math.round(ny),m)) m.y=ny; }
  aggro(m){
    m.state='chase';
    world.monsters.forEach(o=>{ if(o!==m&&!o.dead&&!o.boss&&(o.state==='idle'||o.state==='patrol')&&Math.hypot(o.x-m.x,o.y-m.y)<3.5&&!(o.nightOnly&&!isNight())) o.state='chase'; });
  }
  hitMonster(m,res,o){
    o=o||{}; if(m.dead) return; sfx(res.crit?'crit':'hit');
    let dmg=res.dmg; if(specVal('opener')&&m.curHp>=m.def.hp) dmg=Math.round(dmg*(1+specVal('opener'))); const gapDn=Math.max(0,(m.def.lvl||0)-S.hero.lvl-2); if(gapDn>0){ dmg=Math.max(1,Math.round(dmg*Math.max(0.35,1-gapDn*0.05))); if(!m.gapHint){ m.gapHint=true; addFloater(m.x,m.y-1.2,'Zbyt silny przeciwnik!','#ff9a6a',false); } }
    if(m.affix==='armored') dmg=Math.max(1,Math.round(dmg*0.7)); if(m.status&&m.status.mark) dmg=Math.round(dmg*(1+m.status.mark.amp));
    if(m.affix==='thorny'&&S.hero.hp>1){ const rd=Math.max(1,Math.round(dmg*0.12)); S.hero.hp=Math.max(1,S.hero.hp-rd); addFloater(player.x,player.y-.5,'-'+rd,'#8aff6a',false); }
    m.curHp-=dmg; m.hitFlashT=.25; player.combatT=6; if(typeof netMonsterDamage==='function') netMonsterDamage(m,dmg);
    const kb=(o.kb!=null?o.kb:0.35)*(m.boss?0.15:1);
    if(kb>0){ const a=Math.atan2(m.y-player.y,m.x-player.x); this.knock(m,Math.cos(a)*kb,Math.sin(a)*kb); }
    if(m.state==='idle'||m.state==='patrol'||m.state==='return') this.aggro(m);
    const col=res.crit?'#ffb030':(o.color||'#ffffff');
    addFloater(m.x,m.y-.8,(res.crit?'KRYT! ':'')+dmg,col,res.crit);
    fxHit(m.x*TILE+16,m.y*TILE+10,col,res.crit?16:9,m.def.kind);
    if(res.crit){ hitstop=Math.max(hitstop,.07); shake(3,.15); } else hitstop=Math.max(hitstop,.03);
    if(o.stun){ m.status.stun=Math.max(m.status.stun,o.stun*(m.boss?0.3:1)); m.tele=null; m.windT=0; if(m.state==='windup') m.state='chase'; }
    if(o.slow) m.status.slow=Math.max(m.status.slow,o.slow*(m.boss?0.5:1));
    if(o.burn) m.status.burn={t:o.burnT||3.5,dps:Math.max(1,pAtk()*(o.burnPow||0.35)),acc:0};
    if(o.poison||player.buffs.poison>0) m.status.poison={t:4,dps:Math.max(1,pAtk()*(player.buffs.poison>0?(player.buffs.poisonPow||0.25):0.25)),acc:0};
    if(S.hero.ls){ const h=Math.max(1,Math.round(dmg*S.hero.ls)); S.hero.hp=Math.min(S.hero.maxHp,S.hero.hp+h); addFloater(player.x,player.y-.5,'+'+h,'#7fe08a',false); }
    if(o.heal) healPlayer(dmg*o.heal);
    if(player.buffs.berserk>0&&player.buffs.berserkLs) healPlayer(dmg*player.buffs.berserkLs);
    if(m.curHp<=0) this.killMonster(m);
  }
  killMonster(m){
    if(m.dead) return; sfx(m.boss?'boss':'kill'); m.dead=true; m.curHp=0; m.tele=null;
    if(m.status&&m.status.mark&&m.status.mark.refund){ Object.keys(player.cd).forEach(k=>{ if(k!=='potion') player.cd[k]=0; }); S.hero.mp=Math.min(S.hero.maxMp,S.hero.mp+S.hero.maxMp*.2); addFloater(player.x,player.y-1,'ODNOWIENIE!','#ff8aa0',true); }
    corpses.push({def:m.def,x:m.x,y:m.y,dir:m.dir,t:0,life:.9,boss:m.boss});
    if(typeof netMonsterKill==='function') netMonsterKill(m);
    const r=this.resolveKill(m);
    addFloater(m.x,m.y-1.3,'+'+r.exp+' EXP','#7fd0ff',false);
    for(let i=0;i<14;i++){ const a=Math.random()*6.283, sp=30+Math.random()*80; pEmit({type:'smoke',x:m.x*TILE+16,y:m.y*TILE+16,vx:Math.cos(a)*sp*.4,vy:Math.sin(a)*sp*.4-10,life:.7,size:3,col:'90,90,100'}); }
    if(m.affix==='explosive'){ globalTele.push({x:m.x,y:m.y,r:2.0,t:0,dur:.7,dmg:m.def.atk*1.3,tag:'wybuch'}); addFloater(m.x,m.y-1.6,'WYBUCH!','#ff7a3a',true); }
    if(m.boss){ shake(9,.9); hitstop=.25; for(let k=0;k<3;k++) pEmit({type:'ring',x:m.x*TILE+16,y:m.y*TILE+16,life:.9+k*.25,size:8,max:60+k*30,col:'#ffd860'}); }
  }
  netSrv(){ return typeof NET!=='undefined'&&NET.online&&NET.connected&&NET.combat==='enforce'; } // serwer sam przyznaje nagrody za walkę
  resolveKill(mr){
    const tpl=mr.def; if(!this.netSrv()){ gainExp(Math.max(1,Math.round(tpl.exp*expGapMul(S.hero.lvl,tpl.lvl)))); S.hero.gold+=Math.round(tpl.gold*goldMul()*gGoldMul()); }
    guildOnKill(mr); matDrop(mr); dailyOnKill(mr); checkAch();
    const dropChance=mr.boss?1:(mr.elite?0.75:0.35);
    const drop=this.netSrv()?null:(legendaryDrop(mr)||randomDrop(Math.min(1,dropChance*((typeof NET!=='undefined'&&NET.rules&&NET.rules.drop)||1)))); // online: drop losuje serwer (wiadomość 'reward')
    if(drop){ world.groundItems.push({x:Math.round(mr.x),y:Math.round(mr.y),item:drop,id:'drop_'+Date.now()+'_'+Math.random()}); fxLoot(mr.x*TILE+16,mr.y*TILE+16,drop.rarity); }
    addHistory('Zwycięstwo nad: '+tpl.name);
    S.world.deadMonsters[mr.id]=Date.now();
    if(!this.netSrv()) S.world.kills[mr.tpl]=(S.world.kills[mr.tpl]||0)+1;
    if(mr.boss){ S.world.flags[mr.id]=true; toast('Boss pokonany! Zapieczętowane przejścia mogą się otworzyć.'); }
    checkAllKillQuestsOnMonsterDeath(mr.tpl);
    if(mr.boss) Object.keys(QUESTS).forEach(qid=>{ if(QUESTS[qid].type==='boss') progressQuest(qid,'boss',mr.id); });
    return {exp:tpl.exp,gold:tpl.gold,drop:drop};
  }

  /* ---------------- player attacks ---------------- */
  meleeHit(ang,range,arc,mult,o){
    let n=0;
    this.liveTargets().forEach(m=>{
      const dx=m.x-player.x, dy=m.y-player.y, d=Math.hypot(dx,dy);
      if(d>range+0.35) return;
      if(d>1.0&&angDiff(Math.atan2(dy,dx),ang)>arc/2) return;
      this.hitMonster(m,this.rollDamage(mult,o&&o.crit,o&&o.critBonus),o); n++;
    });
    return n;
  }
  fxWhiff(ang){ const x=player.x*TILE+16+Math.cos(ang)*26, y=player.y*TILE+14+Math.sin(ang)*26; for(let i=0;i<4;i++) pEmit({type:'spark',x,y,vx:(Math.random()-.5)*50,vy:(Math.random()-.5)*50,g:0,life:.2,size:1.2,col:'#cfd6e8'}); }
  playerAttack(angOverride){
    if(!this.canAct()||player.cd.atk>0) return false;
    dismount(true); sfx('swing'); const B=BASIC_ATTACK[S.hero.cls]; player.atkSeq=((player.atkSeq||0)+1)&0xffff;
    const ang=(angOverride!=null)?angOverride:this.aimAngle(B.ranged?8:B.range+0.9);
    this.faceAngle(ang); const bcd=B.cd*(player.buffs.berserk>0?.55:1)*(player.buffs.aspd>0?(1-(player.buffs.aspdV||0)):1); player.cd.atk=bcd; player.cdMax.atk=bcd; player.attackT=0.24; player.combatT=Math.max(player.combatT,4);
    player.pending.push({t:0.1,fn:()=>{
      if(B.ranged) this.spawnProjectile({owner:'p',kind:'arcane',x:player.x,y:player.y-0.2,ang:ang,speed:B.speed,dmg:this.rollDamage(B.mult),life:1.0,radius:.45});
      else if(!this.meleeHit(ang,B.range+(player.buffs.berserk>0?.4:0),B.arc,B.mult,{heal:0})) this.fxWhiff(ang);
    }});
    return true;
  }
  playerDodge(){
    if(!this.canAct()||!isAction()||player.cd.dodge>0) return false;
    let v=this.readMoveInput(); if(!v){ v=[-Math.cos(player.aim),-Math.sin(player.aim)]; }
    player.dash={vx:v[0]*11,vy:v[1]*11,t:.2}; player.buffs.inv=Math.max(player.buffs.inv,.35); player.cd.dodge=1.1; player.cdMax.dodge=1.1;
    for(let i=0;i<8;i++) pEmit({type:'dust',x:player.x*TILE+16,y:player.y*TILE+28,vx:-v[0]*40+(Math.random()-.5)*30,vy:-v[1]*40+(Math.random()-.5)*30,life:.5,size:3});
    return true;
  }

  /* ---------------- projectiles ---------------- */
  spawnProjectile(p){ p.t=0; projectiles.push(p); }
  projBlocked(x,y){ const d=world.def; return x<0||y<0||x>d.width-1||y>d.height-1||isBlockedByObject(d,Math.round(x),Math.round(y)); }
  explodeProjectile(p,primary){
    const r=p.aoe||0;
    for(let i=0;i<14;i++){ const a=Math.random()*6.283, sp=40+Math.random()*100; pEmit({type:'spark',x:p.x*TILE+16,y:p.y*TILE+16,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:0,life:.4,size:2,col:PROJ_COL[p.kind]}); }
    pEmit({type:'ring',x:p.x*TILE+16,y:p.y*TILE+16,life:.35,size:4,max:r?r*TILE:18,col:PROJ_COL[p.kind]});
    if(r){ this.liveTargets().forEach(m=>{ if(m===primary) return; if(Math.hypot(m.x-p.x,m.y-p.y)<=r){ this.hitMonster(m,{dmg:Math.max(1,Math.round(p.dmg.dmg*.7)),crit:false},{burn:p.burn,burnPow:p.burnPow,burnT:p.burnT,kb:.4,color:'#ffb070'}); } }); }
    if(p.split&&!p.isSplit){ for(let k=0;k<p.split;k++){ const a=p.ang+(k-(p.split-1)/2)*0.9; this.spawnProjectile({owner:'p',kind:'fire',x:p.x,y:p.y,ang:a,speed:7,dmg:{dmg:Math.max(1,Math.round(p.dmg.dmg*.4)),crit:false},life:.5,radius:.4,aoe:.9,burn:true,burnPow:p.burnPow,burnT:p.burnT,isSplit:true}); } }
  }
  updateProjectiles(dt){
    for(let i=projectiles.length-1;i>=0;i--){
      const p=projectiles[i]; p.t+=dt;
      p.x+=Math.cos(p.ang)*p.speed*dt; p.y+=Math.sin(p.ang)*p.speed*dt;
      pEmit({type:'spark',x:p.x*TILE+16,y:p.y*TILE+16,vx:0,vy:0,g:0,life:.22,size:1.4,col:PROJ_COL[p.kind]});
      let done=false;
      if(this.projBlocked(p.x,p.y)){ done=true; this.explodeProjectile(p,null); }
      else if(p.owner==='p'){
        const hit=this.liveTargets().find(m=>Math.hypot(m.x-p.x,m.y-p.y)<p.radius+0.45&&!(p.hits&&p.hits.has(m)));
        if(hit){ this.hitMonster(hit,p.dmg,{burn:p.burn,burnPow:p.burnPow,burnT:p.burnT,poison:p.poison,kb:p.kind==='dagger'?.25:.45,color:p.kind==='fire'?'#ffb070':'#e6d8ff'}); if(p.pierce){ p.hits=p.hits||new Set(); p.hits.add(hit); } else { done=true; this.explodeProjectile(p,hit); } }
      } else if(!player.dead){
        if(Math.hypot(player.x-p.x,player.y-p.y)<p.radius+0.38){ if(player.buffs.inv<=0){ done=true; this.damagePlayer(p.dmgRaw,p.src,{poison:p.poison,burn:p.burn}); this.explodeProjectile(p,null); } }
      }
      if(!done&&p.t>=p.life){ done=true; if(p.aoe) this.explodeProjectile(p,null); }
      if(done) projectiles.splice(i,1);
    }
  }

  /* ---------------- damage to the player ---------------- */
  damagePlayer(raw,src,o){
    o=o||{}; if(player.dead) return false;
    if(player.buffs.inv>0){ addFloater(player.x,player.y-.9,'UNIK','#9fe8ff',false); return false; }
    dismount(true);
    if(specVal('dodge')&&Math.random()<specVal('dodge')){ addFloater(player.x,player.y-.9,'UNIK','#9fe8ff',false); return false; }
    const mlv=(src&&src.def&&src.def.lvl)||S.hero.lvl, pd=pDef(), mit=Math.min(0.6,pd/(pd+5*mlv+25)), gapUp=1+Math.min(1,Math.max(0,mlv-S.hero.lvl-2)*0.06);
    let dmg=Math.max(1,Math.round(raw*(0.9+Math.random()*0.25)*(1-mit)*gapUp*gTakenMul()));
    if(player.buffs.shield>0&&player.buffs.shieldAmt>0){ const ab=Math.min(player.buffs.shieldAmt,dmg); player.buffs.shieldAmt-=ab; dmg-=ab; addFloater(player.x,player.y-.9,'Tarcza -'+ab,'#8fd0ff',false); if(player.buffs.shieldAmt<=0) player.buffs.shield=0;
      if(player.buffs.reflect>0&&src&&!src.dead){ const rd=Math.round(ab*(player.buffs.reflectAmt||0)); if(rd>0){ src.curHp-=rd; if(typeof netMonsterDamage==='function') netMonsterDamage(src,rd); addFloater(src.x,src.y-.7,String(rd),'#8fd0ff',false); if(src.curHp<=0) this.killMonster(src); } } }
    if(dmg>0){ sfx('hurt'); S.hero.hp=Math.max(0,S.hero.hp-dmg); addFloater(player.x,player.y-.6,'-'+dmg,'#ff5a5a',dmg>S.hero.maxHp*.2);
      if(specVal('reflect')&&src&&src.curHp!==undefined&&!src.dead){ const rd=Math.max(1,Math.round(dmg*specVal('reflect'))); src.curHp-=rd; if(typeof netMonsterDamage==='function') netMonsterDamage(src,rd); addFloater(src.x,src.y-.7,String(rd),'#8fd0ff',false); if(src.curHp<=0) this.killMonster(src); } }
    player.hitFlashT=.3; player.combatT=6; hurtFlash=Math.min(.6,.22+dmg/S.hero.maxHp); shake(Math.min(7,2+dmg/S.hero.maxHp*14),.2);
    fxHit(player.x*TILE+16,player.y*TILE+10,'#ff5a5a',8,'human');
    if(src&&!src.dead){ if(src.affix==='vampiric'||o.drain) src.curHp=Math.min(src.def.hp,src.curHp+dmg*.5); }
    if(o.burn) player.status.burn={t:3,dps:Math.max(1,raw*.15),acc:0};
    if(o.poison) player.status.poison={t:4,dps:Math.max(1,raw*.12),acc:0};
    if(o.slow) player.status.slow=Math.max(player.status.slow,2.5);
    if(S.hero.hp<=0) this.playerDie(src);
    return true;
  }
  playerDie(src){
    if(player.dead) return; player.dead=true; player.deadT=0; player.pending=[]; projectiles=[]; globalTele=[];
    addHistory('Poległ w: '+(world.def?world.def.name:'?')+(src?' ('+src.def.name+')':''));
    const el=document.getElementById('death-overlay'); if(el) el.classList.add('show');
    for(let k=0;k<2;k++) pEmit({type:'ring',x:player.x*TILE+16,y:player.y*TILE+18,life:.8+k*.3,size:6,max:50+k*20,col:'#ff5a5a'});
  }
  respawnPlayer(){
    const lost=Math.floor(S.hero.gold*((typeof NET!=='undefined'&&NET.rules&&NET.rules.death!=null)?NET.rules.death:0.1)); S.hero.gold-=lost;
    const lostXp=Math.floor(S.hero.exp*0.25); S.hero.exp-=lostXp;
    S.hero.hp=Math.max(1,Math.round(S.hero.maxHp*.5)); S.hero.mp=S.hero.maxMp;
    player.status={burn:null,poison:null,slow:0}; player.buffs={atk:0,def:0,shield:0,shieldAmt:0,poison:0,inv:1.2}; player.dead=false; player.dash=null;
    const ts=WORLD_MAPS.town.spawn; enterMap('town',ts.x,ts.y);
    const el=document.getElementById('death-overlay'); if(el) el.classList.remove('show');
    toast('Odradzasz się w mieście. Straciłeś '+lost+' zł'+(lostXp?' i '+lostXp+' EXP':'')+'.'); save();
  }
}
const COMBAT=new Combat();
// opakowania używane w pozostałych plikach
function canAct(){ return COMBAT.canAct(); }
function liveTargets(){ return COMBAT.liveTargets(); }
function nearestTarget(range){ return COMBAT.nearestTarget(range); }
function aimAngle(range){ return COMBAT.aimAngle(range); }
function faceAngle(a){ return COMBAT.faceAngle(a); }
function rollDamage(mult,forceCrit,bonus){ return COMBAT.rollDamage(mult,forceCrit,bonus); }
function readMoveInput(){ return COMBAT.readMoveInput(); }
function freeNoMon(x,y){ return COMBAT.freeNoMon(x,y); }
function knock(m,dx,dy){ return COMBAT.knock(m,dx,dy); }
function aggro(m){ return COMBAT.aggro(m); }
function hitMonster(m,res,o){ return COMBAT.hitMonster(m,res,o); }
function killMonster(m){ return COMBAT.killMonster(m); }
function netSrv(){ return COMBAT.netSrv(); }
function resolveKill(mr){ return COMBAT.resolveKill(mr); }
function meleeHit(ang,range,arc,mult,o){ return COMBAT.meleeHit(ang,range,arc,mult,o); }
function fxWhiff(ang){ return COMBAT.fxWhiff(ang); }
function playerAttack(angOverride){ return COMBAT.playerAttack(angOverride); }
function playerDodge(){ return COMBAT.playerDodge(); }
function spawnProjectile(p){ return COMBAT.spawnProjectile(p); }
function projBlocked(x,y){ return COMBAT.projBlocked(x,y); }
function explodeProjectile(p,primary){ return COMBAT.explodeProjectile(p,primary); }
function updateProjectiles(dt){ return COMBAT.updateProjectiles(dt); }
function damagePlayer(raw,src,o){ return COMBAT.damagePlayer(raw,src,o); }
function playerDie(src){ return COMBAT.playerDie(src); }
function respawnPlayer(){ return COMBAT.respawnPlayer(); }

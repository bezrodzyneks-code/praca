/* ============================================================
   ACTION COMBAT: real-time melee/ranged, skills, dodge roll, projectiles,
   telegraphed monster attacks, elite affixes, statuses, death & respawn
   ============================================================ */
const BASIC_ATTACK={ Wojownik:{range:1.8,arc:2.0,cd:.5,mult:1.0}, Mag:{ranged:true,cd:.55,mult:1.0,speed:10}, 'Łotr':{range:1.5,arc:1.7,cd:.3,mult:.85} };
const AFFIX_LABEL={swift:'Szybki',armored:'Opancerzony',vampiric:'Wampiryczny',explosive:'Wybuchowy',frenzied:'Szalony',thorny:'Cierniowy',chilling:'Mroźny'};
const MON_ATK={
  rat:{k:'melee',range:1.3,wind:.45,cd:1.3,dmg:1,spd:1.9,arc:2.2},
  goblin:{k:'melee',range:1.35,wind:.5,cd:1.4,dmg:1,spd:1.7,arc:2.0},
  skeleton:{k:'melee',range:1.5,wind:.55,cd:1.6,dmg:1.1,spd:1.45,arc:1.8},
  wolf:{k:'lunge',range:2.8,wind:.5,cd:2.0,dmg:1.15,spd:2.2},
  spider:{k:'spit',range:5.2,wind:.6,cd:2.3,dmg:.85,spd:1.6,poison:true,pref:3.6},
  ghost:{k:'melee',range:1.5,wind:.6,cd:1.9,dmg:1,spd:1.2,arc:2.2,drain:true,slow:true},
  orc:{k:'slam',radius:1.8,range:1.8,wind:.85,cd:2.4,dmg:1.5,spd:1.4},
  demon:{k:'bolt',range:6,wind:.7,cd:2.0,dmg:1.1,spd:1.6,burn:true,pref:4},
  druid:{k:'bolt',range:6.5,wind:.75,cd:2.3,dmg:1,spd:1.35,pref:4.6,thorn:true},
  dragon:{k:'breath',range:4.8,wind:.9,cd:2.8,dmg:1.3,spd:1.7},
};
const PROJ_COL={arcane:'#b48cff',fire:'#ff8a2a',dagger:'#d8dce4',thorn:'#7aff7a',spit:'#c8ff4a',bolt:'#ff6a3a'};
let projectiles=[], corpses=[], globalTele=[];
let hitstop=0, hurtFlash=0, shakeT=0, shakeAmp=0, touchAttackHeld=false;

function dirAngle(d){ return d==='right'?0:(d==='down'?Math.PI/2:(d==='left'?Math.PI:-Math.PI/2)); }
function angDiff(a,b){ let d=a-b; while(d>Math.PI) d-=2*Math.PI; while(d<-Math.PI) d+=2*Math.PI; return Math.abs(d); }
function isAction(){ return !(S&&S.settings&&S.settings.combatMode==='turn'); }
function resetCombatField(){ projectiles=[]; corpses=[]; globalTele=[]; }
function initCombatState(){
  player.cd={atk:0,s0:0,s1:0,s2:0,s3:0,s4:0,s5:0,dodge:0,potion:0}; player.cdMax={atk:.5,s0:1,s1:1,s2:1,s3:1,s4:1,s5:1,dodge:1.1,potion:6};
  player.buffs={atk:0,def:0,shield:0,shieldAmt:0,poison:0,inv:0};
  player.status={burn:null,poison:null,slow:0};
  player.pending=[]; player.combatT=0; player.dead=false; player.deadT=0; player.dash=null; player.spinT=0;
  player.aim=dirAngle(player.dir||'down'); resetCombatField();
}
function shake(a,t){ shakeAmp=Math.max(shakeAmp,a); shakeT=Math.max(shakeT,t); }
function pAtk(){ return S.hero.atk*(player.buffs.atk>0?(player.buffs.atkMul||1.3):1)*gDmgMul(); }
function pDef(){ return S.hero.def*(player.buffs.def>0?(player.buffs.defMul||1.4):1); }
function pCrit(){ return gCritBonus()+(S.hero.crit===undefined?0.08:S.hero.crit)+(S.hero.cls==='Łotr'?0.1:0)+(player.buffs.critB>0?(player.buffs.critBV||0):0); }
function canAct(){ return gameRunning&&player&&!player.dead&&!player.dash&&!anyModalOpen(); }
function liveTargets(){ return world.monsters.filter(m=>!m.dead&&!(m.nightOnly&&!isNight())); }
function nearestTarget(range){ let best=null,bd=range; liveTargets().forEach(m=>{ const d=Math.hypot(m.x-player.x,m.y-player.y); if(d<bd){ bd=d; best=m; } }); return best; }
function aimAngle(range){ const t=nearestTarget(range); return t?Math.atan2(t.y-player.y,t.x-player.x):player.aim; }
function faceAngle(a){ player.aim=a; player.dir=Math.abs(Math.cos(a))>Math.abs(Math.sin(a))?(Math.cos(a)>0?'right':'left'):(Math.sin(a)>0?'down':'up'); }
function rollDamage(mult,forceCrit,bonus){
  const crit=!!forceCrit||Math.random()<(pCrit()+(bonus||0)); let d=pAtk()*mult*(0.9+Math.random()*0.25); if(crit) d*=1.75*(1+specVal('critDmg'));
  return {dmg:Math.max(1,Math.round(d)),crit:crit};
}
function readMoveInput(){
  let dx=0,dy=0;
  if(keys['w']||keys['arrowup']) dy-=1; if(keys['s']||keys['arrowdown']) dy+=1;
  if(keys['a']||keys['arrowleft']) dx-=1; if(keys['d']||keys['arrowright']) dx+=1;
  if(touchMove.active&&(Math.abs(touchMove.x)>0.15||Math.abs(touchMove.y)>0.15)){ dx=touchMove.x; dy=touchMove.y; }
  const len=Math.hypot(dx,dy); return len>0.05?[dx/len,dy/len]:null;
}
function freeNoMon(x,y){ const d=world.def; return tileWalkable(d,Math.round(x),Math.round(y))&&!isBlockedByObject(d,Math.round(x),Math.round(y))&&!chestAt(d,Math.round(x),Math.round(y)); }

/* ---------------- damage to monsters ---------------- */
function knock(m,dx,dy){ const nx=m.x+dx, ny=m.y+dy; if(tileFree(world.def,Math.round(nx),Math.round(m.y),m)) m.x=nx; if(tileFree(world.def,Math.round(m.x),Math.round(ny),m)) m.y=ny; }
function aggro(m){
  m.state='chase';
  world.monsters.forEach(o=>{ if(o!==m&&!o.dead&&!o.boss&&(o.state==='idle'||o.state==='patrol')&&Math.hypot(o.x-m.x,o.y-m.y)<3.5&&!(o.nightOnly&&!isNight())) o.state='chase'; });
}
function hitMonster(m,res,o){
  o=o||{}; if(m.dead) return; sfx(res.crit?'crit':'hit');
  let dmg=res.dmg; if(specVal('opener')&&m.curHp>=m.def.hp) dmg=Math.round(dmg*(1+specVal('opener'))); const gapDn=Math.max(0,(m.def.lvl||0)-S.hero.lvl-2); if(gapDn>0){ dmg=Math.max(1,Math.round(dmg*Math.max(0.35,1-gapDn*0.05))); if(!m.gapHint){ m.gapHint=true; addFloater(m.x,m.y-1.2,'Zbyt silny przeciwnik!','#ff9a6a',false); } }
  if(m.affix==='armored') dmg=Math.max(1,Math.round(dmg*0.7)); if(m.status&&m.status.mark) dmg=Math.round(dmg*(1+m.status.mark.amp));
  if(m.affix==='thorny'&&S.hero.hp>1){ const rd=Math.max(1,Math.round(dmg*0.12)); S.hero.hp=Math.max(1,S.hero.hp-rd); addFloater(player.x,player.y-.5,'-'+rd,'#8aff6a',false); }
  m.curHp-=dmg; m.hitFlashT=.25; player.combatT=6; if(typeof netMonsterDamage==='function') netMonsterDamage(m,dmg);
  const kb=(o.kb!=null?o.kb:0.35)*(m.boss?0.15:1);
  if(kb>0){ const a=Math.atan2(m.y-player.y,m.x-player.x); knock(m,Math.cos(a)*kb,Math.sin(a)*kb); }
  if(m.state==='idle'||m.state==='patrol'||m.state==='return') aggro(m);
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
  if(m.curHp<=0) killMonster(m);
}
function killMonster(m){
  if(m.dead) return; sfx(m.boss?'boss':'kill'); m.dead=true; m.curHp=0; m.tele=null;
  if(m.status&&m.status.mark&&m.status.mark.refund){ Object.keys(player.cd).forEach(k=>{ if(k!=='potion') player.cd[k]=0; }); S.hero.mp=Math.min(S.hero.maxMp,S.hero.mp+S.hero.maxMp*.2); addFloater(player.x,player.y-1,'ODNOWIENIE!','#ff8aa0',true); }
  corpses.push({def:m.def,x:m.x,y:m.y,dir:m.dir,t:0,life:.9,boss:m.boss});
  if(typeof netMonsterKill==='function') netMonsterKill(m);
  const r=resolveKill(m);
  addFloater(m.x,m.y-1.3,'+'+r.exp+' EXP','#7fd0ff',false);
  for(let i=0;i<14;i++){ const a=Math.random()*6.283, sp=30+Math.random()*80; pEmit({type:'smoke',x:m.x*TILE+16,y:m.y*TILE+16,vx:Math.cos(a)*sp*.4,vy:Math.sin(a)*sp*.4-10,life:.7,size:3,col:'90,90,100'}); }
  if(m.affix==='explosive'){ globalTele.push({x:m.x,y:m.y,r:2.0,t:0,dur:.7,dmg:m.def.atk*1.3,tag:'wybuch'}); addFloater(m.x,m.y-1.6,'WYBUCH!','#ff7a3a',true); }
  if(m.boss){ shake(9,.9); hitstop=.25; for(let k=0;k<3;k++) pEmit({type:'ring',x:m.x*TILE+16,y:m.y*TILE+16,life:.9+k*.25,size:8,max:60+k*30,col:'#ffd860'}); }
}
function netSrv(){ return typeof NET!=='undefined'&&NET.online&&NET.connected&&NET.combat==='enforce'; } // serwer sam przyznaje nagrody za walkę
function resolveKill(mr){
  const tpl=mr.def; if(!netSrv()){ gainExp(Math.max(1,Math.round(tpl.exp*expGapMul(S.hero.lvl,tpl.lvl)))); S.hero.gold+=Math.round(tpl.gold*goldMul()*gGoldMul()); }
  guildOnKill(mr); matDrop(mr); dailyOnKill(mr); checkAch();
  const dropChance=mr.boss?1:(mr.elite?0.75:0.35);
  const drop=netSrv()?null:(legendaryDrop(mr)||randomDrop(Math.min(1,dropChance*((typeof NET!=='undefined'&&NET.rules&&NET.rules.drop)||1)))); // online: drop losuje serwer (wiadomość 'reward')
  if(drop){ world.groundItems.push({x:Math.round(mr.x),y:Math.round(mr.y),item:drop,id:'drop_'+Date.now()+'_'+Math.random()}); fxLoot(mr.x*TILE+16,mr.y*TILE+16,drop.rarity); }
  addHistory('Zwycięstwo nad: '+tpl.name);
  S.world.deadMonsters[mr.id]=Date.now();
  if(!netSrv()) S.world.kills[mr.tpl]=(S.world.kills[mr.tpl]||0)+1;
  if(mr.boss){ S.world.flags[mr.id]=true; toast('Boss pokonany! Zapieczętowane przejścia mogą się otworzyć.'); }
  checkAllKillQuestsOnMonsterDeath(mr.tpl);
  if(mr.boss) Object.keys(QUESTS).forEach(qid=>{ if(QUESTS[qid].type==='boss') progressQuest(qid,'boss',mr.id); });
  return {exp:tpl.exp,gold:tpl.gold,drop:drop};
}

/* ---------------- player attacks ---------------- */
function meleeHit(ang,range,arc,mult,o){
  let n=0;
  liveTargets().forEach(m=>{
    const dx=m.x-player.x, dy=m.y-player.y, d=Math.hypot(dx,dy);
    if(d>range+0.35) return;
    if(d>1.0&&angDiff(Math.atan2(dy,dx),ang)>arc/2) return;
    hitMonster(m,rollDamage(mult,o&&o.crit,o&&o.critBonus),o); n++;
  });
  return n;
}
function fxWhiff(ang){ const x=player.x*TILE+16+Math.cos(ang)*26, y=player.y*TILE+14+Math.sin(ang)*26; for(let i=0;i<4;i++) pEmit({type:'spark',x,y,vx:(Math.random()-.5)*50,vy:(Math.random()-.5)*50,g:0,life:.2,size:1.2,col:'#cfd6e8'}); }
function playerAttack(angOverride){
  if(!canAct()||player.cd.atk>0) return false;
  dismount(true); sfx('swing'); const B=BASIC_ATTACK[S.hero.cls]; player.atkSeq=((player.atkSeq||0)+1)&0xffff;
  const ang=(angOverride!=null)?angOverride:aimAngle(B.ranged?8:B.range+0.9);
  faceAngle(ang); const bcd=B.cd*(player.buffs.berserk>0?.55:1)*(player.buffs.aspd>0?(1-(player.buffs.aspdV||0)):1); player.cd.atk=bcd; player.cdMax.atk=bcd; player.attackT=0.24; player.combatT=Math.max(player.combatT,4);
  player.pending.push({t:0.1,fn:()=>{
    if(B.ranged) spawnProjectile({owner:'p',kind:'arcane',x:player.x,y:player.y-0.2,ang:ang,speed:B.speed,dmg:rollDamage(B.mult),life:1.0,radius:.45});
    else if(!meleeHit(ang,B.range+(player.buffs.berserk>0?.4:0),B.arc,B.mult,{heal:0})) fxWhiff(ang);
  }});
  return true;
}
function playerDodge(){
  if(!canAct()||!isAction()||player.cd.dodge>0) return false;
  let v=readMoveInput(); if(!v){ v=[-Math.cos(player.aim),-Math.sin(player.aim)]; }
  player.dash={vx:v[0]*11,vy:v[1]*11,t:.2}; player.buffs.inv=Math.max(player.buffs.inv,.35); player.cd.dodge=1.1; player.cdMax.dodge=1.1;
  for(let i=0;i<8;i++) pEmit({type:'dust',x:player.x*TILE+16,y:player.y*TILE+28,vx:-v[0]*40+(Math.random()-.5)*30,vy:-v[1]*40+(Math.random()-.5)*30,life:.5,size:3});
  return true;
}

/* ---------------- projectiles ---------------- */
function spawnProjectile(p){ p.t=0; projectiles.push(p); }
function projBlocked(x,y){ const d=world.def; return x<0||y<0||x>d.width-1||y>d.height-1||isBlockedByObject(d,Math.round(x),Math.round(y)); }
function explodeProjectile(p,primary){
  const r=p.aoe||0;
  for(let i=0;i<14;i++){ const a=Math.random()*6.283, sp=40+Math.random()*100; pEmit({type:'spark',x:p.x*TILE+16,y:p.y*TILE+16,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:0,life:.4,size:2,col:PROJ_COL[p.kind]}); }
  pEmit({type:'ring',x:p.x*TILE+16,y:p.y*TILE+16,life:.35,size:4,max:r?r*TILE:18,col:PROJ_COL[p.kind]});
  if(r){ liveTargets().forEach(m=>{ if(m===primary) return; if(Math.hypot(m.x-p.x,m.y-p.y)<=r){ hitMonster(m,{dmg:Math.max(1,Math.round(p.dmg.dmg*.7)),crit:false},{burn:p.burn,burnPow:p.burnPow,burnT:p.burnT,kb:.4,color:'#ffb070'}); } }); }
  if(p.split&&!p.isSplit){ for(let k=0;k<p.split;k++){ const a=p.ang+(k-(p.split-1)/2)*0.9; spawnProjectile({owner:'p',kind:'fire',x:p.x,y:p.y,ang:a,speed:7,dmg:{dmg:Math.max(1,Math.round(p.dmg.dmg*.4)),crit:false},life:.5,radius:.4,aoe:.9,burn:true,burnPow:p.burnPow,burnT:p.burnT,isSplit:true}); } }
}
function updateProjectiles(dt){
  for(let i=projectiles.length-1;i>=0;i--){
    const p=projectiles[i]; p.t+=dt;
    p.x+=Math.cos(p.ang)*p.speed*dt; p.y+=Math.sin(p.ang)*p.speed*dt;
    pEmit({type:'spark',x:p.x*TILE+16,y:p.y*TILE+16,vx:0,vy:0,g:0,life:.22,size:1.4,col:PROJ_COL[p.kind]});
    let done=false;
    if(projBlocked(p.x,p.y)){ done=true; explodeProjectile(p,null); }
    else if(p.owner==='p'){
      const hit=liveTargets().find(m=>Math.hypot(m.x-p.x,m.y-p.y)<p.radius+0.45&&!(p.hits&&p.hits.has(m)));
      if(hit){ hitMonster(hit,p.dmg,{burn:p.burn,burnPow:p.burnPow,burnT:p.burnT,poison:p.poison,kb:p.kind==='dagger'?.25:.45,color:p.kind==='fire'?'#ffb070':'#e6d8ff'}); if(p.pierce){ p.hits=p.hits||new Set(); p.hits.add(hit); } else { done=true; explodeProjectile(p,hit); } }
    } else if(!player.dead){
      if(Math.hypot(player.x-p.x,player.y-p.y)<p.radius+0.38){ if(player.buffs.inv<=0){ done=true; damagePlayer(p.dmgRaw,p.src,{poison:p.poison,burn:p.burn}); explodeProjectile(p,null); } }
    }
    if(!done&&p.t>=p.life){ done=true; if(p.aoe) explodeProjectile(p,null); }
    if(done) projectiles.splice(i,1);
  }
}

/* ---------------- damage to the player ---------------- */
function damagePlayer(raw,src,o){
  o=o||{}; if(player.dead) return false;
  if(player.buffs.inv>0){ addFloater(player.x,player.y-.9,'UNIK','#9fe8ff',false); return false; }
  dismount(true);
  if(specVal('dodge')&&Math.random()<specVal('dodge')){ addFloater(player.x,player.y-.9,'UNIK','#9fe8ff',false); return false; }
  const mlv=(src&&src.def&&src.def.lvl)||S.hero.lvl, pd=pDef(), mit=Math.min(0.6,pd/(pd+5*mlv+25)), gapUp=1+Math.min(1,Math.max(0,mlv-S.hero.lvl-2)*0.06);
  let dmg=Math.max(1,Math.round(raw*(0.9+Math.random()*0.25)*(1-mit)*gapUp*gTakenMul()));
  if(player.buffs.shield>0&&player.buffs.shieldAmt>0){ const ab=Math.min(player.buffs.shieldAmt,dmg); player.buffs.shieldAmt-=ab; dmg-=ab; addFloater(player.x,player.y-.9,'Tarcza -'+ab,'#8fd0ff',false); if(player.buffs.shieldAmt<=0) player.buffs.shield=0;
    if(player.buffs.reflect>0&&src&&!src.dead){ const rd=Math.round(ab*(player.buffs.reflectAmt||0)); if(rd>0){ src.curHp-=rd; if(typeof netMonsterDamage==='function') netMonsterDamage(src,rd); addFloater(src.x,src.y-.7,String(rd),'#8fd0ff',false); if(src.curHp<=0) killMonster(src); } } }
  if(dmg>0){ sfx('hurt'); S.hero.hp=Math.max(0,S.hero.hp-dmg); addFloater(player.x,player.y-.6,'-'+dmg,'#ff5a5a',dmg>S.hero.maxHp*.2);
    if(specVal('reflect')&&src&&src.curHp!==undefined&&!src.dead){ const rd=Math.max(1,Math.round(dmg*specVal('reflect'))); src.curHp-=rd; if(typeof netMonsterDamage==='function') netMonsterDamage(src,rd); addFloater(src.x,src.y-.7,String(rd),'#8fd0ff',false); if(src.curHp<=0) killMonster(src); } }
  player.hitFlashT=.3; player.combatT=6; hurtFlash=Math.min(.6,.22+dmg/S.hero.maxHp); shake(Math.min(7,2+dmg/S.hero.maxHp*14),.2);
  fxHit(player.x*TILE+16,player.y*TILE+10,'#ff5a5a',8,'human');
  if(src&&!src.dead){ if(src.affix==='vampiric'||o.drain) src.curHp=Math.min(src.def.hp,src.curHp+dmg*.5); }
  if(o.burn) player.status.burn={t:3,dps:Math.max(1,raw*.15),acc:0};
  if(o.poison) player.status.poison={t:4,dps:Math.max(1,raw*.12),acc:0};
  if(o.slow) player.status.slow=Math.max(player.status.slow,2.5);
  if(S.hero.hp<=0) playerDie(src);
  return true;
}
function playerDie(src){
  if(player.dead) return; player.dead=true; player.deadT=0; player.pending=[]; projectiles=[]; globalTele=[];
  addHistory('Poległ w: '+(world.def?world.def.name:'?')+(src?' ('+src.def.name+')':''));
  const el=document.getElementById('death-overlay'); if(el) el.classList.add('show');
  for(let k=0;k<2;k++) pEmit({type:'ring',x:player.x*TILE+16,y:player.y*TILE+18,life:.8+k*.3,size:6,max:50+k*20,col:'#ff5a5a'});
}
function respawnPlayer(){
  const lost=Math.floor(S.hero.gold*((typeof NET!=='undefined'&&NET.rules&&NET.rules.death!=null)?NET.rules.death:0.1)); S.hero.gold-=lost;
  const lostXp=Math.floor(S.hero.exp*0.25); S.hero.exp-=lostXp;
  S.hero.hp=Math.max(1,Math.round(S.hero.maxHp*.5)); S.hero.mp=S.hero.maxMp;
  player.status={burn:null,poison:null,slow:0}; player.buffs={atk:0,def:0,shield:0,shieldAmt:0,poison:0,inv:1.2}; player.dead=false; player.dash=null;
  const ts=WORLD_MAPS.town.spawn; enterMap('town',ts.x,ts.y);
  const el=document.getElementById('death-overlay'); if(el) el.classList.remove('show');
  toast('Odradzasz się w mieście. Straciłeś '+lost+' zł'+(lostXp?' i '+lostXp+' EXP':'')+'.'); save();
}

/* ---------------- monster AI (action mode) ---------------- */
function tickMonsterStatus(m,dt){
  const s=m.status; if(s.stun>0) s.stun-=dt; if(s.slow>0) s.slow-=dt;
  ['burn','poison'].forEach(k=>{
    const st=s[k]; if(!st) return; st.t-=dt; st.acc=(st.acc||0)+dt;
    if(st.acc>=.5){ st.acc-=.5; const d=Math.max(1,Math.round(st.dps*.5)); m.curHp-=d; if(typeof netMonsterDamage==='function') netMonsterDamage(m,d); addFloater(m.x,m.y-.6,String(d),k==='burn'?'#ff9040':'#8aff6a',false);
      pEmit({type:k==='burn'?'ember':'drop',x:m.x*TILE+16,y:m.y*TILE+8,vx:(Math.random()-.5)*20,vy:-24,g:k==='burn'?0:90,life:.6,size:1.5,col:k==='burn'?'#ff9a3a':'#7aff5a'});
      if(m.curHp<=0){ killMonster(m); return; } }
    if(st.t<=0) s[k]=null;
  });
}
function moveToward(m,tx,ty,step){
  const dx=tx-m.x, dy=ty-m.y, l=Math.hypot(dx,dy); if(l<0.001) return;
  const nx=m.x+dx/l*step, ny=m.y+dy/l*step;
  if(tileFree(world.def,Math.round(nx),Math.round(m.y),m)) m.x=nx;
  if(tileFree(world.def,Math.round(m.x),Math.round(ny),m)) m.y=ny;
  m.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
}
function patrolStep(m,dt){
  m.moveT-=dt;
  if(m.moveT<=0){ m.moveT=1.2+Math.random()*1.8;
    if(Math.random()<0.55){ const ang=Math.random()*Math.PI*2; m.tx=Math.max(0,Math.min(world.def.width-1,m.homeX+Math.cos(ang)*m.radius)); m.ty=Math.max(0,Math.min(world.def.height-1,m.homeY+Math.sin(ang)*m.radius)); m.state='patrol'; } else m.state='idle'; }
  if(m.state==='patrol'&&m.tx!=null){ const l=Math.hypot(m.tx-m.x,m.ty-m.y); if(l>0.15) moveToward(m,m.tx,m.ty,1.0*dt_); else m.state='idle'; }
}
let dt_=0;
function atkParams(m,A,kind){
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
function pickAttack(m,A,dist){
  if(m.boss){ if(dist>7) return null; const seq=m.enraged?['meteor','breath','stomp','meteor']:['breath','stomp','meteor']; m.patI=(m.patI||0); const k=(dist<3.2&&m.patI%3!==2)?'stomp':seq[m.patI%seq.length]; m.patI++; return k; }
  if(A.k==='spit'||A.k==='bolt'){ if(dist<1.7) return 'melee'; return dist<=A.range?A.k:null; }
  return dist<=A.range?A.k:null;
}
function startAttack(m,P){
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
function strike(m){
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
function updateMonstersAction(dt){
  dt_=dt;
  world.monsters.forEach(m=>{
    if(m.dead) return;
    if(m.nightOnly&&!isNight()) return;
    if(!m.status) m.status={stun:0,slow:0,burn:null,poison:null};
    m.animT+=dt; if(m.animT>0.2){ m.animT=0; m.frame=(m.frame+1)%3; }
    tickMonsterStatus(m,dt); if(m.dead) return;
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
      if(!player.dead&&dist<detect&&!(m.boss&&dist>14)) aggro(m); else if(!m.boss) patrolStep(m,dt);
    } else if(m.state==='chase'){
      if(player.dead){ m.state='return'; return; }
      const homeD=Math.hypot(m.x-m.homeX,m.y-m.homeY);
      if(!m.boss&&(dist>detect*2.6||homeD>16)){ m.state='return'; return; }
      if(m.cdT<=0){ const kind=pickAttack(m,A,dist); if(kind){ startAttack(m,atkParams(m,A,kind)); return; } }
      const want=A.pref||(A.range*0.78);
      if(dist>want) moveToward(m,player.x,player.y,spd*dt);
      else if(A.pref&&dist<A.pref*0.55) moveToward(m,m.x-dx,m.y-dy,spd*dt*.6);
      else { m.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'); }
    } else if(m.state==='windup'){
      m.windT-=dt; if(m.windT<=0) strike(m);
    } else if(m.state==='recover'){
      m.recT-=dt; if(m.recT<=0) m.state='chase';
    } else if(m.state==='return'){
      if(!m.boss&&dist<detect*0.9&&!player.dead){ m.state='chase'; return; }
      const l=Math.hypot(m.homeX-m.x,m.homeY-m.y);
      if(l>0.3) moveToward(m,m.homeX,m.homeY,1.6*dt); else m.state='idle';
      m.curHp=Math.min(m.def.hp,m.curHp+m.def.hp*0.15*dt);
    }
  });
}
function updateTelegraphs(dt){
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

/* ---------------- per-frame player update ---------------- */
function updateCombatAction(dt){
  const cd=player.cd; Object.keys(cd).forEach(k=>{ if(cd[k]>0) cd[k]=Math.max(0,cd[k]-dt); });
  const b=player.buffs; ['atk','def','shield','poison','inv','berserk','ms','reflect','aspd','critB'].forEach(k=>{ if(b[k]>0) b[k]=Math.max(0,b[k]-dt); }); if(b.shield<=0) b.shieldAmt=0;
  if(player.status.slow>0) player.status.slow-=dt;
  if(player.combatT>0) player.combatT-=dt; if(player.spinT>0) player.spinT-=dt;
  for(let i=player.pending.length-1;i>=0;i--){ const p=player.pending[i]; p.t-=dt; if(p.t<=0){ player.pending.splice(i,1); p.fn(); } }
  if(isAction()&&(keys[' ']||keys['j']||touchAttackHeld)) playerAttack();
  ['burn','poison'].forEach(k=>{ const st=player.status[k]; if(!st) return; st.t-=dt; st.acc=(st.acc||0)+dt;
    if(st.acc>=.5){ st.acc-=.5; const d=Math.max(1,Math.round(st.dps*.5)); S.hero.hp=Math.max(0,S.hero.hp-d); addFloater(player.x,player.y-.5,String(d),k==='burn'?'#ff9040':'#8aff6a',false); if(S.hero.hp<=0){ playerDie(null); } }
    if(st.t<=0) player.status[k]=null; });
  updateProjectiles(dt); updateTelegraphs(dt);
  for(let i=lightArcs.length-1;i>=0;i--){ lightArcs[i].t+=dt; if(lightArcs[i].t>=lightArcs[i].life) lightArcs.splice(i,1); }
  for(let i=corpses.length-1;i>=0;i--){ corpses[i].t+=dt; if(corpses[i].t>=corpses[i].life) corpses.splice(i,1); }
}
function updateRegen(dt){
  if(player.dead) return; const h=S.hero;
  const inC=player.combatT>0;
  if(h.mp<h.maxMp) h.mp=Math.min(h.maxMp,h.mp+h.maxMp*(inC?0.012:0.035)*(1+passiveSum('mpRegen'))*dt);
  if(!inC&&h.hp<h.maxHp&&h.hp>0) h.hp=Math.min(h.maxHp,h.hp+h.maxHp*0.012*dt);
}
function updateDeath(dt){ player.deadT+=dt; if(player.deadT>2.6) respawnPlayer(); }
function tickCombatFX(dt){
  if(hurtFlash>0) hurtFlash=Math.max(0,hurtFlash-dt*1.4);
  if(shakeT>0){ shakeT-=dt; camera.shx=(Math.random()-.5)*2*shakeAmp; camera.shy=(Math.random()-.5)*2*shakeAmp; if(shakeT<=0){ shakeAmp=0; camera.shx=0; camera.shy=0; } }
}

/* ---------------- HUD: skill bar, boss bar, hurt vignette ---------------- */
/* ---------------- input wiring ---------------- */
window.addEventListener('keydown',e=>{
  if(!gameRunning||!S||!S.hero||!isAction()||e.repeat) return;
  if(e.target&&e.target.tagName==='INPUT') return;
  const k=e.key.toLowerCase();
  if(k>='1'&&k<='6') useSkill(parseInt(k)-1);
  else if(k==='shift') playerDodge();
  else if(k===' '||k==='j') playerAttack();
});
canvas.addEventListener('mousedown',e=>{
  if(e.button!==0||!gameRunning||!S||!S.hero||!isAction()||!canAct()) return;
  const r=canvas.getBoundingClientRect(), cw=r.width, ch=r.height;
  const wx=camera.x+(e.clientX-r.left-cw/2)/camera.zoom, wy=camera.y+(e.clientY-r.top-ch/2)/camera.zoom;
  playerAttack(Math.atan2(wy/TILE-(player.y+.2),wx/TILE-player.x));
});
(function(){
  const atk=document.getElementById('btn-touch-attack');
  const on=(e)=>{ e.preventDefault(); touchAttackHeld=true; if(isAction()) playerAttack(); };
  const off=(e)=>{ e.preventDefault(); touchAttackHeld=false; };
  atk.addEventListener('touchstart',on,{passive:false}); atk.addEventListener('touchend',off,{passive:false}); atk.addEventListener('touchcancel',off,{passive:false});
  [0,1,2,3,4,5].forEach(i=>{ const b=document.getElementById('btn-touch-s'+i); b.addEventListener('touchstart',e=>{ e.preventDefault(); useSkill(i); },{passive:false}); b.addEventListener('click',()=>useSkill(i)); });
  const d=document.getElementById('btn-touch-dodge'); d.addEventListener('touchstart',e=>{ e.preventDefault(); playerDodge(); },{passive:false}); d.addEventListener('click',()=>playerDodge());
})();

/* ---------------- rendering helpers (called from renderWorld) ---------------- */
function drawTele(t,prog){
  const z=camera.zoom, sp=worldToScreen(t.x*TILE+16,t.y*TILE+22);
  ctx.save(); const base=t.col||'255,60,50,';
  ctx.lineWidth=Math.max(1,1.6*z);
  if(t.t==='circle'){ const r=t.r*TILE*z; ctx.fillStyle='rgba('+base+(.10+.10*prog).toFixed(3)+')'; ctx.beginPath(); ctx.arc(sp.x,sp.y,r,0,7); ctx.fill(); ctx.strokeStyle='rgba('+base+'.75)'; ctx.stroke(); ctx.fillStyle='rgba('+base+'.28)'; ctx.beginPath(); ctx.arc(sp.x,sp.y,Math.max(1,r*prog),0,7); ctx.fill(); }
  else if(t.t==='cone'){ const R=t.range*TILE*z; ctx.fillStyle='rgba('+base+(.10+.10*prog).toFixed(3)+')'; ctx.beginPath(); ctx.moveTo(sp.x,sp.y); ctx.arc(sp.x,sp.y,R,t.ang-t.arc/2,t.ang+t.arc/2); ctx.closePath(); ctx.fill(); ctx.strokeStyle='rgba('+base+'.75)'; ctx.stroke(); ctx.fillStyle='rgba('+base+'.30)'; ctx.beginPath(); ctx.moveTo(sp.x,sp.y); ctx.arc(sp.x,sp.y,Math.max(1,R*prog),t.ang-t.arc/2,t.ang+t.arc/2); ctx.closePath(); ctx.fill(); }
  else if(t.t==='line'){ ctx.translate(sp.x,sp.y); ctx.rotate(t.ang); const L=t.len*TILE*z, W=t.w*TILE*z; ctx.fillStyle='rgba('+base+(.10+.10*prog).toFixed(3)+')'; ctx.fillRect(0,-W/2,L,W); ctx.strokeStyle='rgba('+base+'.75)'; ctx.strokeRect(0,-W/2,L,W); ctx.fillStyle='rgba('+base+'.30)'; ctx.fillRect(0,-W/2,Math.max(1,L*prog),W); }
  else if(t.t==='aim'){ ctx.strokeStyle='rgba('+base+(.3+.5*prog).toFixed(2)+')'; ctx.setLineDash([6*z,5*z]); ctx.beginPath(); ctx.moveTo(sp.x,sp.y); ctx.lineTo(sp.x+Math.cos(t.ang)*t.len*TILE*z,sp.y+Math.sin(t.ang)*t.len*TILE*z); ctx.stroke(); }
  ctx.restore();
}
function drawTelegraphs(){
  world.monsters.forEach(m=>{ if(m.dead||!m.tele||m.state!=='windup') return; drawTele(m.tele,1-Math.max(0,m.windT)/Math.max(.01,m.windDur)); });
  globalTele.forEach(g=>drawTele({t:'circle',x:g.x,y:g.y,r:g.r,col:g.col},g.t/g.dur));
}
function drawProjectiles(){
  const z=camera.zoom, t=performance.now();
  projectiles.forEach(p=>{
    const sp=worldToScreen(p.x*TILE+16,p.y*TILE+16), col=PROJ_COL[p.kind]||'#fff';
    ctx.save();
    if(p.kind==='dagger'){ ctx.translate(sp.x,sp.y); ctx.rotate(p.ang+t/60); ctx.strokeStyle='#e8ecf4'; ctx.lineWidth=2.2*z; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(-6*z,0); ctx.lineTo(6*z,0); ctx.stroke(); ctx.strokeStyle='#8a6a3a'; ctx.beginPath(); ctx.moveTo(-6*z,0); ctx.lineTo(-3*z,0); ctx.stroke(); }
    else { ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y,(p.kind==='fire'?16:11)*z,p.kind==='fire'?'255,140,40':(p.kind==='arcane'?'170,120,255':(p.kind==='thorn'?'110,255,110':(p.kind==='spit'?'190,255,70':'255,100,60'))),.75);
      ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(sp.x,sp.y,(p.kind==='fire'?4:3)*z,0,7); ctx.fill(); }
    ctx.restore();
  });
}
function drawCorpses(){
  corpses.forEach(c=>{
    const k=c.t/c.life, art=MONSTER_ART[c.def.kind]; if(!art) return; const z=camera.zoom;
    const sp=worldToScreen(c.x*TILE+16,c.y*TILE+32+k*6);
    ctx.save(); ctx.globalAlpha=Math.max(0,1-k*1.1); ctx.translate(sp.x,sp.y); ctx.scale(1+k*.25,1-k*.55); ctx.translate(-sp.x,-sp.y);
    art.draw(ctx,sp.x,sp.y,{...art,dir:c.dir,frame:0,scale:(art.scale||1)*z*(c.boss?2.2:(c.def.elite?1.5:1.1)),t:performance.now()});
    ctx.restore();
  });
}
function drawPlayerEffects(sp){
  const z=camera.zoom, t=performance.now();
  ctx.save();
  if(player.buffs){
    if(player.buffs.shield>0){ ctx.globalCompositeOperation='lighter'; ctx.strokeStyle='rgba(140,200,255,'+(.5+.2*Math.sin(t/180)).toFixed(2)+')'; ctx.lineWidth=2*z; ctx.fillStyle='rgba(100,160,255,.14)'; ctx.beginPath(); ctx.arc(sp.x,sp.y-12*z,20*z,0,7); ctx.fill(); ctx.stroke(); }
    if(player.buffs.atk>0){ ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y-12*z,22*z,'255,170,60',.28+.1*Math.sin(t/150)); }
    if(player.buffs.poison>0){ ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y-12*z,16*z,'120,255,90',.22); }
  }
  if(player.spinT>0){ ctx.globalCompositeOperation='lighter'; ctx.strokeStyle='rgba(255,226,170,.85)'; ctx.lineWidth=3*z; ctx.lineCap='round'; for(let k=0;k<3;k++){ const a=t/70+k*2.09; ctx.beginPath(); ctx.arc(sp.x,sp.y-10*z,24*z,a,a+1.2); ctx.stroke(); } }
  ctx.restore();
}
function drawMonsterStatus(m,sp){
  const z=camera.zoom, t=performance.now();
  if(m.state==='windup'){ const pr=1-Math.max(0,m.windT)/Math.max(.01,m.windDur); ctx.save(); ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y-12*z,(14+10*pr)*z*(m.boss?2:1),'255,60,40',.25+.4*pr); ctx.restore(); }
  if(m.status){
    if(m.status.stun>0){ ctx.save(); ctx.fillStyle='#ffe27a'; for(let k=0;k<3;k++){ const a=t/200+k*2.09; ctx.beginPath(); ctx.arc(sp.x+Math.cos(a)*10*z,sp.y-(m.boss?66:38)*z+Math.sin(a)*3*z,2.2*z,0,7); ctx.fill(); } ctx.restore(); }
    if(m.status.mark){ ctx.save(); ctx.font='bold '+Math.round(14*z)+"px 'Cinzel', serif"; ctx.textAlign='center'; ctx.fillStyle='#ff4a6a'; ctx.strokeStyle='#000'; ctx.lineWidth=3; ctx.strokeText('☠',sp.x,sp.y-(m.boss?86:56)*z+Math.sin(t/200)*2*z); ctx.fillText('☠',sp.x,sp.y-(m.boss?86:56)*z+Math.sin(t/200)*2*z); ctx.restore(); }
    if(m.status.slow>0){ ctx.save(); ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y-10*z,14*z,'130,210,255',.25); ctx.restore(); }
    if(m.status.poison){ ctx.save(); ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y-10*z,13*z,'120,255,90',.22); ctx.restore(); }
    if(m.status.burn){ ctx.save(); ctx.globalCompositeOperation='lighter'; glowAt(sp.x,sp.y-10*z,15*z,'255,130,40',.3); ctx.restore(); }
  }
}

/* ============================================================
   SKILL SYSTEM: 8 skills per class (6 active + 2 passive), ranks 1-7,
   1 skill point per character level, skill book + rank bars
   ============================================================ */
const lerp=(r,a,b)=>a+(b-a)*(r-1)/6;
const f1=v=>(Math.round(v*10)/10).toString().replace('.',',');
const pc=v=>Math.round(v*100)+'%';
const SKILL_DEFS={
  Wojownik:[
    {id:'bash',name:'Cios Tarczy',kind:'active',req:1,
      p:r=>({mult:lerp(r,1.5,2.7),stun:lerp(r,1.0,1.9),arc:r>=7?3.2:1.9,kb:lerp(r,.9,1.4),mp:Math.round(lerp(r,5,9)),cd:lerp(r,5,3.5)}),
      desc:(p,r)=>'Uderzenie tarczą: '+pc(p.mult)+' obrażeń i ogłuszenie na '+f1(p.stun)+' s.'+(r>=7?' Uderza w bardzo szerokim łuku.':'')},
    {id:'whirl',name:'Wir Ostrzy',kind:'active',req:3,
      p:r=>({ticks:r>=4?4:3,mult:lerp(r,.45,.9),radius:lerp(r,2.0,2.6),ls:r>=7?.18:0,mp:Math.round(lerp(r,10,14)),cd:lerp(r,8,5.5)}),
      desc:(p,r)=>p.ticks+' szybkie cięcia dookoła ('+pc(p.mult)+' każde, promień '+f1(p.radius)+').'+(r>=7?' Leczy za 18% zadanych obrażeń.':'')},
    {id:'warcry',name:'Okrzyk Bojowy',kind:'active',req:5,
      p:r=>({atk:lerp(r,.25,.55),def:lerp(r,.3,.65),dur:lerp(r,8,14),ms:r>=4?.15:0,heal:r>=7?.25:0,mp:Math.round(lerp(r,12,16)),cd:lerp(r,24,16)}),
      desc:(p,r)=>'+'+pc(p.atk)+' ataku i +'+pc(p.def)+' obrony przez '+f1(p.dur)+' s.'+(r>=4?' +15% szybkości ruchu.':'')+(r>=7?' Natychmiast leczy 25% HP.':'')},
    {id:'charge',name:'Szarża',kind:'active',req:8,
      p:r=>({dist:lerp(r,4,6.5),mult:lerp(r,1.8,3.0),stun:r>=3?lerp(r,.5,1.2):0,mp:Math.round(lerp(r,8,12)),cd:lerp(r,9,6)}),
      desc:(p,r)=>'Natarcie na '+f1(p.dist)+' pola: każdy wróg na drodze dostaje '+pc(p.mult)+' obrażeń'+(p.stun?' i ogłuszenie '+f1(p.stun)+' s':'')+'. Chwilowa nietykalność.'},
    {id:'quake',name:'Trzęsienie Ziemi',kind:'active',req:12,
      p:r=>({radius:lerp(r,2.6,3.5),mult:lerp(r,2.0,3.5),slow:lerp(r,2,4),stun:r>=5?1.0:0,mp:Math.round(lerp(r,14,20)),cd:lerp(r,12,8)}),
      desc:(p,r)=>'Wstrząs w promieniu '+f1(p.radius)+': '+pc(p.mult)+' obrażeń i spowolnienie '+f1(p.slow)+' s.'+(r>=5?' Dodatkowo ogłusza na 1 s.':'')},
    {id:'rampage',name:'Szał Bitewny',kind:'active',req:18,
      p:r=>({dur:lerp(r,6,10),ls:lerp(r,.08,.22),mp:Math.round(lerp(r,20,26)),cd:lerp(r,40,28)}),
      desc:(p,r)=>'Przez '+f1(p.dur)+' s atakujesz ~80% szybciej, masz większy zasięg i kradniesz '+pc(p.ls)+' obrażeń jako życie.'},
    {id:'toughness',name:'Twarda Skóra',kind:'passive',req:1,
      p:r=>({maxHp:8*r,def:r}),desc:(p,r)=>'Stałe: +'+p.maxHp+' maks. HP, +'+p.def+' obrony.'},
    {id:'weaponmaster',name:'Mistrz Broni',kind:'passive',req:2,
      p:r=>({crit:.02*r,atk:Math.round(1.5*r)}),desc:(p,r)=>'Stałe: +'+Math.round(p.crit*100)+'% szansy na krytyk, +'+p.atk+' ataku.'},
  ],
  Mag:[
    {id:'fireball',name:'Kula Ognia',kind:'active',req:1,
      p:r=>({mult:lerp(r,2.0,3.5),radius:lerp(r,1.4,2.0),burn:lerp(r,.3,.6),burnT:r>=4?5:3.5,split:r>=7?3:0,mp:Math.round(lerp(r,12,18)),cd:lerp(r,3,2)}),
      desc:(p,r)=>'Pocisk '+pc(p.mult)+' obrażeń, wybucha w promieniu '+f1(p.radius)+' i podpala na '+f1(p.burnT)+' s.'+(r>=7?' Rozpada się na 3 iskry.':'')},
    {id:'nova',name:'Lodowa Nova',kind:'active',req:3,
      p:r=>({radius:lerp(r,3,4.2),mult:lerp(r,1.2,2.2),slow:lerp(r,3,6),freeze:r>=4?lerp(r,.8,1.6):0,mp:Math.round(lerp(r,14,20)),cd:lerp(r,9,6)}),
      desc:(p,r)=>'Wybuch lodu w promieniu '+f1(p.radius)+': '+pc(p.mult)+' obrażeń, spowolnienie '+f1(p.slow)+' s'+(p.freeze?' i zamrożenie '+f1(p.freeze)+' s':'')+'.'},
    {id:'manashield',name:'Tarcza Many',kind:'active',req:5,
      p:r=>({amt:lerp(r,.45,.9),dur:lerp(r,8,14),reflect:r>=4?lerp(r,.3,.7):0,mpBack:r>=7?.3:0,mp:Math.round(lerp(r,18,22)),cd:lerp(r,20,13)}),
      desc:(p,r)=>'Pochłania obrażenia do '+pc(p.amt)+' maks. HP przez '+f1(p.dur)+' s.'+(p.reflect?' Odbija '+pc(p.reflect)+' pochłoniętych obrażeń.':'')+(r>=7?' Zwraca 30% many.':'')},
    {id:'chain',name:'Błyskawica Łańcuchowa',kind:'active',req:8,
      p:r=>({jumps:2+Math.floor(r/2),mult:lerp(r,1.7,3.0),range:lerp(r,3.5,5),stun:r>=4?.4:0,mp:Math.round(lerp(r,14,20)),cd:lerp(r,5,3)}),
      desc:(p,r)=>'Piorun uderza w cel i przeskakuje na '+p.jumps+' kolejnych wrogów ('+pc(p.mult)+' obrażeń, −15% z każdym skokiem).'+(p.stun?' Krótko ogłusza.':'')},
    {id:'blink',name:'Błysk',kind:'active',req:12,
      p:r=>({dist:lerp(r,4,7),mult:r>=3?lerp(r,1.0,2.2):0,mp:Math.round(lerp(r,10,14)),cd:lerp(r,10,5)}),
      desc:(p,r)=>'Teleportacja w kierunku ruchu o '+f1(p.dist)+' pola z chwilą nietykalności.'+(p.mult?' Wybucha w obu punktach ('+pc(p.mult)+').':'')},
    {id:'meteor',name:'Deszcz Meteorów',kind:'active',req:18,
      p:r=>({count:3+Math.floor(r/2),mult:lerp(r,2.5,4.5),radius:lerp(r,1.5,2.0),mp:Math.round(lerp(r,28,36)),cd:lerp(r,45,30)}),
      desc:(p,r)=>p.count+' meteorów spada w pobliżu celu: '+pc(p.mult)+' obrażeń każdy, promień '+f1(p.radius)+', podpalenie.'},
    {id:'arcane',name:'Moc Arkanów',kind:'passive',req:1,
      p:r=>({atk:2*r,maxMp:6*r}),desc:(p,r)=>'Stałe: +'+p.atk+' ataku, +'+p.maxMp+' maks. MP.'},
    {id:'meditation',name:'Medytacja',kind:'passive',req:2,
      p:r=>({mpRegen:.25*r,cdr:.015*r}),desc:(p,r)=>'Stałe: +'+pc(p.mpRegen)+' regeneracji many, −'+f1(p.cdr*100)+'% odnowienia umiejętności.'},
  ],
  'Łotr':[
    {id:'assassinate',name:'Skrytobójstwo',kind:'active',req:1,
      p:r=>({mult:lerp(r,2.2,4.0),execute:r>=4?.3:0,resetDodge:r>=7,mp:Math.round(lerp(r,8,12)),cd:lerp(r,6,3.5)}),
      desc:(p,r)=>'Doskok do wroga i zawsze krytyczny cios: '+pc(p.mult)+'.'+(p.execute?' Wrogów poniżej 30% HP (poza bossami) uśmierca.':'')+(r>=7?' Odnawia unik.':'')},
    {id:'daggers',name:'Rzut Sztyletów',kind:'active',req:3,
      p:r=>({count:3+Math.floor((r-1)/2),mult:lerp(r,.9,1.5),pierce:r>=4,poison:r>=7,mp:Math.round(lerp(r,10,15)),cd:lerp(r,6,3.5)}),
      desc:(p,r)=>'Wachlarz '+p.count+' sztyletów po '+pc(p.mult)+'.'+(p.pierce?' Przebijają wrogów.':'')+(p.poison?' Zatruwają.':'')},
    {id:'poison',name:'Zatrute Ostrza',kind:'active',req:5,
      p:r=>({dur:lerp(r,7,14),pow:lerp(r,.25,.6),aspd:r>=4?.15:0,crit:r>=7?.2:0,mp:Math.round(lerp(r,10,14)),cd:lerp(r,14,9)}),
      desc:(p,r)=>'Przez '+f1(p.dur)+' s ataki zatruwają ('+pc(p.pow)+' ataku/s).'+(p.aspd?' +15% szybkości ataku.':'')+(p.crit?' +20% szansy na krytyk.':'')},
    {id:'smoke',name:'Bomba Dymna',kind:'active',req:8,
      p:r=>({radius:lerp(r,2.8,4),stun:lerp(r,1.5,3),dps:r>=5?lerp(r,.4,.8):0,mp:Math.round(lerp(r,12,16)),cd:lerp(r,14,8)}),
      desc:(p,r)=>'Chmura dymu (promień '+f1(p.radius)+'): oślepia wrogów na '+f1(p.stun)+' s i zrywa pościg.'+(p.dps?' Dodatkowo truje.':'')},
    {id:'flurry',name:'Taniec Ostrzy',kind:'active',req:12,
      p:r=>({hits:5+Math.floor(r/2),mult:lerp(r,.6,1.1),radius:lerp(r,1.9,2.4),mp:Math.round(lerp(r,14,20)),cd:lerp(r,10,6)}),
      desc:(p,r)=>p.hits+' błyskawicznych cięć dookoła po '+pc(p.mult)+' (+20% szansy na krytyk).'},
    {id:'deathmark',name:'Znak Śmierci',kind:'active',req:18,
      p:r=>({amp:lerp(r,.35,.8),dur:lerp(r,8,14),refund:r>=4,mp:Math.round(lerp(r,20,26)),cd:lerp(r,30,18)}),
      desc:(p,r)=>'Oznaczony wróg przez '+f1(p.dur)+' s otrzymuje +'+pc(p.amp)+' obrażeń.'+(p.refund?' Jego śmierć odnawia umiejętności i 20% many.':'')},
    {id:'agility',name:'Zwinność',kind:'passive',req:1,
      p:r=>({crit:.02*r,ms:.03*r}),desc:(p,r)=>'Stałe: +'+Math.round(p.crit*100)+'% szansy na krytyk, +'+Math.round(p.ms*100)+'% szybkości ruchu.'},
    {id:'bloodthirst',name:'Żądza Krwi',kind:'passive',req:2,
      p:r=>({ls:.015*r,atk:Math.round(1.5*r)}),desc:(p,r)=>'Stałe: +'+f1(p.ls*100)+'% kradzieży życia, +'+p.atk+' ataku.'},
  ],
};
function classDefs(){ return SKILL_DEFS[S.hero.cls]; }
function activeDefs(){ return classDefs().filter(d=>d.kind==='active'); }
/* ============================================================
   SPECJALIZACJE KLAS: od 10 poziomu każda klasa wybiera jedną z dwóch ścieżek (zmiana za złoto).
   Stan: S.hero.ext.spec (id). Premie: obrażenia, otrzymywane obrażenia, unik, odbicie, koszt many, odnowienie, krytyk, kradzież życia, szybkość.
   ============================================================ */
const SPECS={
  Wojownik:[
    {id:'guardian',name:'Obrońca',desc:'−18% otrzymywanych obrażeń, odbija 12% otrzymanych obrażeń atakującemu.',taken:.18,reflect:.12},
    {id:'berserker',name:'Berserker',desc:'+14% obrażeń, +6% szansy na krytyk, 5% kradzieży życia. Poniżej 40% HP: dodatkowe +16% obrażeń.',dmg:.14,crit:.06,ls:.05,rage:.16}],
  Mag:[
    {id:'pyro',name:'Piromanta',desc:'+16% obrażeń, +6% szansy na krytyk, krytyki zadają o 30% więcej.',dmg:.16,crit:.06,critDmg:.3},
    {id:'arcane',name:'Czarodziej Arkanów',desc:'−25% kosztu many, −15% czasu odnowienia umiejętności, +4% obrażeń.',mpCost:.25,cdr:.15,dmg:.04}],
  'Łotr':[
    {id:'assassin',name:'Skrytobójca',desc:'+10% szansy na krytyk, krytyki zadają o 40% więcej, pierwszy cios w nietknięty cel +40% obrażeń.',crit:.10,critDmg:.4,opener:.4},
    {id:'shadow',name:'Cień',desc:'12% szansy na unik ciosu, −8% otrzymywanych obrażeń, +10% szybkości ruchu.',dodge:.12,taken:.08,ms:.10}]
};
const SPEC_LVL=10;
function curSpec(){ if(!S||!S.hero) return null; const id=(S.hero.ext||{}).spec; return (SPECS[S.hero.cls]||[]).find(s=>s.id===id)||null; }
function specVal(k){ const s=curSpec(); return (s&&s[k])||0; }
function specCost(){ return S.hero.lvl*50; }
function chooseSpec(id){
  const H=S.hero; if(H.lvl<SPEC_LVL){ toast('Specjalizacja od '+SPEC_LVL+' poziomu.'); return; }
  const had=curSpec(); if(had&&had.id===id) return; const c=had?specCost():0;
  if(H.gold<c){ toast('Zmiana specjalizacji kosztuje '+c+' zł.'); return; }
  H.gold-=c; ext().spec=id; applyPassives(); toast('Specjalizacja: '+curSpec().name); addHistory('Specjalizacja: '+curSpec().name); save(); renderTopHud(); renderSkills();
}
function renderSpec(){
  const box=document.getElementById('skill-spec'); if(!box) return; const H=S.hero, cur=curSpec();
  if(H.lvl<SPEC_LVL){ box.innerHTML='<div class="small">Specjalizacja odblokuje się na poziomie '+SPEC_LVL+'.</div>'; return; }
  box.innerHTML='<div class="nm">Specjalizacja'+(cur?': <span style="color:#ffcf6a">'+cur.name+'</span>':' — wybierz ścieżkę')+'</div>'; const row=document.createElement('div'); row.className='row'; row.style.cssText='gap:8px;flex-wrap:wrap;margin-top:6px;';
  (SPECS[H.cls]||[]).forEach(s=>{ const d=document.createElement('div'); d.style.cssText='flex:1 1 220px;border:1px solid '+(cur&&cur.id===s.id?'#7fe08a':'#4a3f78')+';border-radius:8px;padding:8px;background:rgba(0,0,0,.25);';
    d.innerHTML='<div class="nm">'+s.name+'</div><div class="small" style="margin:4px 0">'+s.desc+'</div>';
    const b=document.createElement('button'); b.style.cssText='padding:6px 10px;font-size:.76em;'; b.textContent=cur&&cur.id===s.id?'Wybrana':(cur?'Zmień — '+specCost()+' zł':'Wybierz'); b.disabled=!!(cur&&cur.id===s.id); b.onclick=()=>chooseSpec(s.id); d.appendChild(b); row.appendChild(d); });
  box.appendChild(row);
}
function skillRank(id){ return (S.hero.skills&&S.hero.skills[id])||0; }
function sumRanks(){ return Object.values(S.hero.skills||{}).reduce((a,b)=>a+b,0); }
function skillPointsAvail(){ return Math.max(0,S.hero.lvl-sumRanks()); }
function passiveSum(k){ let v=0; classDefs().forEach(d=>{ if(d.kind==='passive'){ const r=skillRank(d.id); if(r>0){ const b=d.p(r); if(b[k]) v+=b[k]; } } }); return v; }
function applyPassives(){
  const H=S.hero, sp=curSpec()||{}, nw={maxHp:passiveSum('maxHp'),maxMp:passiveSum('maxMp'),atk:passiveSum('atk'),def:passiveSum('def'),crit:passiveSum('crit')+(sp.crit||0),ms:passiveSum('ms')+(sp.ms||0),ls:passiveSum('ls')+(sp.ls||0)};
  const old=H.pb||{};
  H.maxHp+=nw.maxHp-(old.maxHp||0); H.maxMp+=nw.maxMp-(old.maxMp||0); H.atk+=nw.atk-(old.atk||0); H.def+=nw.def-(old.def||0);
  H.hp=Math.min(H.hp,H.maxHp); H.mp=Math.min(H.mp,H.maxMp);
  const dc=nw.crit-(old.crit||0), dm=nw.ms-(old.ms||0), dl=nw.ls-(old.ls||0);
  if(dc) H.crit=Math.max(0,(H.crit===undefined?0.08:H.crit)+dc); if(dm) H.ms=Math.max(0,(H.ms||0)+dm); if(dl) H.ls=Math.max(0,(H.ls||0)+dl);
  H.pb=nw;
}
function ensureSkills(){ if(!S.hero.skills) S.hero.skills={}; applyPassives(); }
function learnSkill(id){
  const d=classDefs().find(x=>x.id===id); if(!d) return false; const r=skillRank(id);
  if(r>=7){ toast('Ta umiejętność ma już maksymalną rangę.'); return false; }
  if(skillPointsAvail()<1){ toast('Brak punktów umiejętności — zdobądź kolejny poziom.'); return false; }
  if(S.hero.lvl<d.req){ toast('Wymagany poziom '+d.req+'.'); return false; }
  S.hero.skills[id]=r+1; applyPassives(); save();
  if(world&&player) pEmit({type:'ring',x:player.x*TILE+16,y:player.y*TILE+18,life:.6,size:6,max:40,col:'#ffd860'});
  toast(d.name+' — ranga '+(r+1)+'/7'); renderTopHud(); return true;
}
function resetCost(){ return Math.max(30,S.hero.lvl*40); }
function resetSkills(){
  const c=resetCost(); if(sumRanks()===0){ toast('Nie masz wydanych punktów.'); return; }
  if(S.hero.gold<c){ toast('Reset kosztuje '+c+' zł.'); return; }
  S.hero.gold-=c; S.hero.skills={}; applyPassives(); save(); toast('Punkty umiejętności zwrócone.'); renderTopHud(); renderSkills();
}

/* ---------------- skill effects ---------------- */
const lightArcs=[];
function arcFx(a,b){ lightArcs.push({ax:a.x,ay:a.y,bx:b.x,by:b.y,t:0,life:.3,seed:Math.random()*100}); }
function healPlayer(v){ const H=S.hero, h=Math.max(1,Math.round(v)); H.hp=Math.min(H.maxHp,H.hp+h); addFloater(player.x,player.y-.5,'+'+h,'#7fe08a',false); }
function ringAt(x,y,max,col,life){ pEmit({type:'ring',x:x*TILE+16,y:y*TILE+18,life:life||.4,size:6,max:max,col:col}); }
const SKILL_FN={
  bash(p){ const ang=aimAngle(2.6); faceAngle(ang); player.attackT=.24; player.pending.push({t:.1,fn:()=>{ meleeHit(ang,2.1,p.arc,p.mult,{stun:p.stun,kb:p.kb,color:'#9ad0ff'}); pEmit({type:'ring',x:player.x*TILE+16+Math.cos(ang)*30,y:player.y*TILE+16+Math.sin(ang)*30,life:.3,size:4,max:26,col:'#9ad0ff'}); shake(3,.15); }}); },
  whirl(p){ player.spinT=.6; for(let i=0;i<p.ticks;i++) player.pending.push({t:.1+i*(.38/Math.max(1,p.ticks-1)),fn:()=>{ meleeHit(0,p.radius,7,p.mult,{kb:.3,color:'#ffd9a0',heal:p.ls}); ringAt(player.x,player.y,p.radius*TILE*.9,'#ffd9a0',.3); }}); },
  warcry(p){ player.buffs.atk=p.dur; player.buffs.atkMul=1+p.atk; player.buffs.def=p.dur; player.buffs.defMul=1+p.def; if(p.ms){ player.buffs.ms=p.dur; player.buffs.msMul=1+p.ms; } if(p.heal) healPlayer(S.hero.maxHp*p.heal); addFloater(player.x,player.y-1,'OKRZYK BOJOWY!','#ffcf4a',true); for(let k=0;k<2;k++) ringAt(player.x,player.y,70+k*20,'#ffcf4a',.7+k*.2); shake(2,.2); },
  charge(p){ const ang=aimAngle(8); faceAngle(ang); const sp=14; player.dash={vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,t:p.dist/sp,charge:{mult:p.mult,stun:p.stun,hit:[]}}; player.buffs.inv=Math.max(player.buffs.inv,.3); shake(2,.2); },
  quake(p){ player.attackT=.3; player.pending.push({t:.22,fn:()=>{ meleeHit(0,p.radius,7,p.mult,{slow:p.slow,stun:p.stun,kb:.6,color:'#ffb060'}); ringAt(player.x,player.y,p.radius*TILE,'#ffb060',.5); for(let i=0;i<20;i++){ const a=Math.random()*6.283; pEmit({type:'dust',x:player.x*TILE+16+Math.cos(a)*p.radius*TILE*.7,y:player.y*TILE+20+Math.sin(a)*p.radius*TILE*.7,vx:Math.cos(a)*30,vy:Math.sin(a)*30,life:.6,size:3}); } shake(6,.3); }}); },
  rampage(p){ player.buffs.berserk=p.dur; player.buffs.berserkLs=p.ls; addFloater(player.x,player.y-1,'SZAŁ BITEWNY!','#ff5a3a',true); for(let k=0;k<2;k++) ringAt(player.x,player.y,60+k*24,'#ff5a3a',.6+k*.2); shake(3,.25); },
  fireball(p){ const ang=aimAngle(9); faceAngle(ang); player.attackT=.24; player.pending.push({t:.1,fn:()=>spawnProjectile({owner:'p',kind:'fire',x:player.x,y:player.y-.2,ang:ang,speed:9,dmg:rollDamage(p.mult),aoe:p.radius,burn:true,burnPow:p.burn,burnT:p.burnT,split:p.split,life:1.4,radius:.5})}); },
  nova(p){ player.attackT=.24; player.pending.push({t:.1,fn:()=>{ meleeHit(0,p.radius,7,p.mult,{slow:p.slow,stun:p.freeze,kb:.5,color:'#9ae0ff'}); for(let k=0;k<2;k++) ringAt(player.x,player.y,p.radius*TILE*(1+k*.08),'#9ae0ff',.5+k*.15); for(let i=0;i<28;i++){ const a=i/28*6.283; pEmit({type:'spark',x:player.x*TILE+16,y:player.y*TILE+18,vx:Math.cos(a)*150,vy:Math.sin(a)*150,g:0,life:.4,size:2,col:'#bfeaff'}); } shake(3,.15); }}); },
  manashield(p){ player.buffs.shield=p.dur; player.buffs.shieldAmt=Math.round(S.hero.maxHp*p.amt); player.buffs.reflect=p.reflect>0?p.dur:0; player.buffs.reflectAmt=p.reflect; if(p.mpBack) S.hero.mp=Math.min(S.hero.maxMp,S.hero.mp+S.hero.maxMp*p.mpBack); addFloater(player.x,player.y-1,'TARCZA MANY','#8fd0ff',true); },
  chain(p){
    const t=nearestTarget(8.5); if(!t){ toast('Brak celu w zasięgu.'); return false; }
    faceAngle(Math.atan2(t.y-player.y,t.x-player.x)); player.attackT=.24;
    const list=[t]; let cur=t;
    for(let i=0;i<p.jumps;i++){ let best=null,bd=p.range; liveTargets().forEach(m=>{ if(list.includes(m)) return; const d=Math.hypot(m.x-cur.x,m.y-cur.y); if(d<bd){ bd=d; best=m; } }); if(!best) break; list.push(best); cur=best; }
    list.forEach((m,i)=>player.pending.push({t:.08+i*.1,fn:()=>{ if(m.dead) return; const from=i===0?{x:player.x,y:player.y}:{x:list[i-1].x,y:list[i-1].y}; arcFx(from,m); hitMonster(m,rollDamage(p.mult*Math.pow(.85,i)),{stun:p.stun,kb:0,color:'#bfe0ff'}); for(let k=0;k<6;k++) pEmit({type:'spark',x:m.x*TILE+16,y:m.y*TILE+12,vx:(Math.random()-.5)*120,vy:(Math.random()-.5)*120,g:0,life:.25,size:1.6,col:'#cfeaff'}); }}));
  },
  blink(p){
    const ang=(readMoveInput()?Math.atan2(readMoveInput()[1],readMoveInput()[0]):player.aim);
    let x=player.x,y=player.y,moved=0; while(moved<p.dist){ const nx=x+Math.cos(ang)*.25, ny=y+Math.sin(ang)*.25; if(!freeNoMon(nx,ny)||liveTargets().some(m=>Math.hypot(m.x-nx,m.y-ny)<.7)) break; x=nx; y=ny; moved+=.25; }
    if(moved<1){ toast('Brak miejsca na teleportację.'); return false; }
    if(p.mult) meleeHit(0,2.0,7,p.mult*.6,{kb:.8,color:'#c8a0ff'});
    for(let i=0;i<14;i++) pEmit({type:'smoke',x:player.x*TILE+16,y:player.y*TILE+16,vx:(Math.random()-.5)*60,vy:(Math.random()-.5)*60,life:.5,size:3,col:'120,90,200'});
    ringAt(player.x,player.y,50,'#c8a0ff',.35);
    player.x=x; player.y=y; player.buffs.inv=Math.max(player.buffs.inv,.4); revealFog(world.currentId,Math.round(x),Math.round(y),6);
    if(p.mult) meleeHit(0,2.0,7,p.mult,{kb:.8,color:'#c8a0ff'});
    ringAt(x,y,50,'#c8a0ff',.4); for(let i=0;i<14;i++) pEmit({type:'spark',x:x*TILE+16,y:y*TILE+16,vx:(Math.random()-.5)*120,vy:(Math.random()-.5)*120,g:0,life:.35,size:2,col:'#e0c8ff'});
  },
  meteor(p){
    const t=nearestTarget(9); const cx=t?t.x:player.x+Math.cos(player.aim)*4, cy=t?t.y:player.y+Math.sin(player.aim)*4;
    for(let i=0;i<p.count;i++){ const a=Math.random()*6.283, rd=i===0?0:1+Math.random()*2.2; globalTele.push({x:Math.max(1,Math.min(world.def.width-2,cx+Math.cos(a)*rd)),y:Math.max(1,Math.min(world.def.height-2,cy+Math.sin(a)*rd)),r:p.radius,t:0,dur:.9+i*.16,dmgMult:p.mult,owner:'p',col:'255,190,60,'}); }
    addFloater(player.x,player.y-1,'DESZCZ METEORÓW','#ffb040',true);
  },
  assassinate(p){
    const t=nearestTarget(6.5); if(!t){ toast('Brak celu w zasięgu.'); return false; }
    const a=Math.atan2(t.y-player.y,t.x-player.x); faceAngle(a);
    const dx=t.x-Math.cos(a)*0.95, dy=t.y-Math.sin(a)*0.95;
    for(let i=0;i<8;i++) pEmit({type:'smoke',x:player.x*TILE+16,y:player.y*TILE+16,vx:(Math.random()-.5)*40,vy:(Math.random()-.5)*40,life:.5,size:3,col:'40,30,60'});
    if(freeNoMon(dx,dy)){ player.x=dx; player.y=dy; }
    player.buffs.inv=Math.max(player.buffs.inv,.3); player.attackT=.24;
    player.pending.push({t:.08,fn:()=>{ if(t.dead) return;
      if(p.execute&&!t.boss&&t.curHp<t.def.hp*p.execute){ addFloater(t.x,t.y-1.3,'EGZEKUCJA!','#ff4a6a',true); hitMonster(t,{dmg:Math.ceil(t.curHp)+1,crit:true},{kb:.2,color:'#ff4a6a'}); }
      else hitMonster(t,rollDamage(p.mult,true),{kb:.2,color:'#c8a0ff'});
      if(p.resetDodge) player.cd.dodge=0; }});
  },
  daggers(p){ const ang=aimAngle(7); faceAngle(ang); player.attackT=.24; player.pending.push({t:.1,fn:()=>{ const n=p.count, sp=0.22*Math.min(n,5); for(let i=0;i<n;i++){ const o=n===1?0:-sp+2*sp*i/(n-1); spawnProjectile({owner:'p',kind:'dagger',x:player.x,y:player.y-.2,ang:ang+o,speed:12,dmg:rollDamage(p.mult),life:.8,radius:.4,pierce:p.pierce,poison:p.poison}); } }}); },
  poison(p){ player.buffs.poison=p.dur; player.buffs.poisonPow=p.pow; if(p.aspd){ player.buffs.aspd=p.dur; player.buffs.aspdV=p.aspd; } if(p.crit){ player.buffs.critB=p.dur; player.buffs.critBV=p.crit; } addFloater(player.x,player.y-1,'ZATRUTE OSTRZA','#8aff6a',true); for(let i=0;i<10;i++) pEmit({type:'drop',x:player.x*TILE+16,y:player.y*TILE+10,vx:(Math.random()-.5)*40,vy:-30-Math.random()*30,g:120,life:.6,size:1.6,col:'#7aff5a'}); },
  smoke(p){
    for(let i=0;i<34;i++){ const a=Math.random()*6.283, rd=Math.random()*p.radius*TILE; pEmit({type:'smoke',x:player.x*TILE+16+Math.cos(a)*rd,y:player.y*TILE+18+Math.sin(a)*rd,vx:(Math.random()-.5)*20,vy:(Math.random()-.5)*20,life:1.2,size:6,col:'70,70,90'}); }
    liveTargets().forEach(m=>{ if(Math.hypot(m.x-player.x,m.y-player.y)<=p.radius){ m.status.stun=Math.max(m.status.stun,p.stun*(m.boss?.3:1)); m.tele=null; if(!m.boss){ m.state='return'; } if(p.dps) m.status.poison={t:4,dps:Math.max(1,pAtk()*p.dps),acc:0}; addFloater(m.x,m.y-1,'OŚLEPIONY','#cfd0ff',false); } });
    player.buffs.inv=Math.max(player.buffs.inv,.6);
  },
  flurry(p){ player.spinT=p.hits*.1+.1; for(let i=0;i<p.hits;i++) player.pending.push({t:.05+i*.1,fn:()=>{ meleeHit(0,p.radius,7,p.mult,{kb:.15,critBonus:.2,color:'#e8d8ff'}); pEmit({type:'ring',x:player.x*TILE+16,y:player.y*TILE+18,life:.2,size:8,max:p.radius*TILE*.9,col:'#e8d8ff'}); }}); },
  deathmark(p){ const t=nearestTarget(9); if(!t){ toast('Brak celu w zasięgu.'); return false; } t.status.mark={t:p.dur,amp:p.amp,refund:p.refund}; addFloater(t.x,t.y-1.3,'ZNAK ŚMIERCI','#ff4a6a',true); ringAt(t.x,t.y,50,'#ff4a6a',.6); },
};
function useSkill(i){
  if(!canAct()||!isAction()) return false;
  const d=activeDefs()[i]; if(!d) return false;
  const r=skillRank(d.id);
  if(r<1){ toast('Nie nauczono: '+d.name+'. Wydaj punkt w księdze umiejętności [K].'); return false; }
  if(player.cd['s'+i]>0) return false;
  dismount(true); sfx('skill');
  const p=d.p(r);
  const mpc=Math.max(1,Math.round(p.mp*(1-specVal('mpCost'))));
  if(S.hero.mp<mpc){ toast('Za mało many!'); return false; }
  if(SKILL_FN[d.id](p,r)===false) return false;
  player.atkSeq=((player.atkSeq||0)+1)&0xffff; S.hero.mp-=mpc; const cd=p.cd*(1-Math.min(.5,passiveSum('cdr')+specVal('cdr'))); player.cd['s'+i]=cd; player.cdMax['s'+i]=cd; player.combatT=Math.max(player.combatT,5);
  return true;
}
function drawLightArcs(){
  const z=camera.zoom;
  lightArcs.forEach(a=>{
    const A=worldToScreen(a.ax*TILE+16,a.ay*TILE+14), B=worldToScreen(a.bx*TILE+16,a.by*TILE+14), k=a.t/a.life;
    const dx=B.x-A.x, dy=B.y-A.y, L=Math.hypot(dx,dy)||1, nx=-dy/L, ny=dx/L, seg=8, fr=Math.floor(a.t*45);
    ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.lineJoin='round';
    [['rgba(120,170,255,'+((1-k)*.5).toFixed(2)+')',6*z],['rgba(235,245,255,'+(1-k).toFixed(2)+')',2*z]].forEach(([col,w])=>{
      ctx.strokeStyle=col; ctx.lineWidth=w; ctx.beginPath(); ctx.moveTo(A.x,A.y);
      for(let i=1;i<seg;i++){ const t=i/seg, j=(hash2(i,fr,Math.floor(a.seed))-.5)*16*z; ctx.lineTo(A.x+dx*t+nx*j,A.y+dy*t+ny*j); }
      ctx.lineTo(B.x,B.y); ctx.stroke(); });
    ctx.restore();
  });
}

/* ---------------- icons ---------------- */
function skillIconURL(id){
  if(ICON_CACHE['sk_'+id]) return ICON_CACHE['sk_'+id];
  const c=mkCanvas(40,40), g=c.getContext('2d'); g.lineJoin='round'; g.lineCap='round';
  const BG={bash:['#3a5a8a','#14243e'],whirl:['#8a5a2a','#3a2410'],warcry:['#8a2a2a','#3a1010'],charge:['#7a4a2a','#2e1a0e'],quake:['#7a5a3a','#2a1c10'],rampage:['#9a1a1a','#3a0808'],toughness:['#4a6a4a','#14241a'],weaponmaster:['#6a6a7a','#20202a'],
    fireball:['#8a3a14','#3a1408'],nova:['#2a6a8a','#0e2a3a'],manashield:['#3a3a9a','#14143e'],chain:['#3a5a9a','#10183a'],blink:['#6a3a9a','#1e1038'],meteor:['#9a4a14','#3a1a06'],arcane:['#5a3a9a','#1c1038'],meditation:['#2a6a7a','#0e2630'],
    assassinate:['#4a2a6a','#1a1030'],daggers:['#4a5a6a','#181e26'],poison:['#2a7a2a','#0e300e'],smoke:['#4a4a5a','#16161e'],flurry:['#6a5a8a','#1e1830'],deathmark:['#8a1a3a','#30081a'],agility:['#3a7a5a','#10301e'],bloodthirst:['#8a2a3a','#300c14'],dodge:['#4a4a6a','#181830']}[id]||['#444','#111'];
  const gr=g.createRadialGradient(20,16,2,20,20,24); gr.addColorStop(0,BG[0]); gr.addColorStop(1,BG[1]); g.fillStyle=gr; g.fillRect(0,0,40,40);
  g.strokeStyle='rgba(255,255,255,.9)'; g.fillStyle='#fff'; g.lineWidth=2.4;
  const line=(x1,y1,x2,y2)=>{ g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); };
  const circ=(x,y,r,fill)=>{ g.beginPath(); g.arc(x,y,r,0,7); fill?g.fill():g.stroke(); };
  if(id==='bash'){ g.beginPath(); g.moveTo(10,10); g.lineTo(30,10); g.lineTo(30,22); g.quadraticCurveTo(20,36,10,22); g.closePath(); g.fillStyle='#cfe4ff'; g.fill(); g.stroke(); g.strokeStyle='#ffd860'; line(20,12,20,28); line(14,19,26,19); }
  else if(id==='whirl'){ g.strokeStyle='#ffe0a8'; for(let k=0;k<3;k++){ g.beginPath(); g.arc(20,20,7+k*4,k*2.1,k*2.1+3.4); g.stroke(); } }
  else if(id==='warcry'){ g.fillStyle='#ffd860'; g.beginPath(); g.moveTo(8,24); g.lineTo(22,16); g.lineTo(22,32); g.closePath(); g.fill(); g.strokeStyle='#ffd860'; for(let k=0;k<3;k++){ g.beginPath(); g.arc(22,24,6+k*4,-.9,.9); g.stroke(); } }
  else if(id==='charge'){ g.strokeStyle='#ffd8a0'; line(6,14,22,14); line(4,21,24,21); line(6,28,22,28); g.fillStyle='#ffd8a0'; g.beginPath(); g.moveTo(36,21); g.lineTo(24,12); g.lineTo(24,30); g.closePath(); g.fill(); }
  else if(id==='quake'){ g.strokeStyle='#ffd8a0'; g.beginPath(); g.moveTo(6,26); g.lineTo(14,20); g.lineTo(18,28); g.lineTo(24,16); g.lineTo(28,26); g.lineTo(34,22); g.stroke(); g.strokeStyle='#caa070'; g.beginPath(); g.arc(20,30,12,3.5,6); g.stroke(); }
  else if(id==='rampage'){ g.fillStyle='#ff5a3a'; g.beginPath(); g.moveTo(20,6); g.quadraticCurveTo(32,16,26,28); g.quadraticCurveTo(20,34,14,28); g.quadraticCurveTo(8,18,20,6); g.fill(); g.fillStyle='#ffd070'; g.beginPath(); g.moveTo(20,16); g.quadraticCurveTo(26,22,22,28); g.quadraticCurveTo(18,28,16,24); g.closePath(); g.fill(); }
  else if(id==='toughness'){ g.fillStyle='#9ac89a'; g.beginPath(); g.moveTo(20,8); g.lineTo(32,13); g.lineTo(30,26); g.quadraticCurveTo(20,36,10,26); g.lineTo(8,13); g.closePath(); g.fill(); g.stroke(); g.strokeStyle='#14241a'; line(20,12,20,28); }
  else if(id==='weaponmaster'){ g.strokeStyle='#e8ecf4'; g.lineWidth=3; line(10,30,28,10); line(30,30,12,10); g.strokeStyle='#ffd860'; g.lineWidth=2; line(6,26,14,34); line(34,26,26,34); }
  else if(id==='fireball'){ g.fillStyle='#ff9a2a'; circ(22,22,9,true); g.fillStyle='#ffe28a'; circ(23,21,4.5,true); g.strokeStyle='#ff7a1a'; line(14,16,6,10); line(14,22,5,22); line(15,28,7,34); }
  else if(id==='nova'){ g.strokeStyle='#bfeaff'; g.lineWidth=2.2; for(let k=0;k<6;k++){ const a=k*Math.PI/3; line(20,20,20+Math.cos(a)*14,20+Math.sin(a)*14); line(20+Math.cos(a)*8,20+Math.sin(a)*8,20+Math.cos(a+.5)*11,20+Math.sin(a+.5)*11); } }
  else if(id==='manashield'){ g.strokeStyle='#9ad0ff'; g.fillStyle='rgba(140,190,255,.35)'; circ(20,20,12,true); circ(20,20,12,false); g.fillStyle='#fff'; circ(15,15,2.2,true); }
  else if(id==='chain'){ g.strokeStyle='#eaf4ff'; g.lineWidth=3; g.beginPath(); g.moveTo(24,4); g.lineTo(14,20); g.lineTo(22,20); g.lineTo(12,36); g.stroke(); g.strokeStyle='#8ab8ff'; g.lineWidth=1.6; g.beginPath(); g.moveTo(24,4); g.lineTo(14,20); g.lineTo(22,20); g.lineTo(12,36); g.stroke(); g.fillStyle='#fff'; circ(30,12,2.4,true); circ(32,26,2.4,true); }
  else if(id==='blink'){ g.strokeStyle='#e0c8ff'; circ(12,26,6,false); g.setLineDash([3,3]); line(16,22,28,14); g.setLineDash([]); g.fillStyle='#e0c8ff'; circ(30,12,6,true); g.fillStyle='#6a3a9a'; circ(30,12,2.6,true); }
  else if(id==='meteor'){ g.fillStyle='#ffa040'; circ(26,16,7,true); g.fillStyle='#ffe090'; circ(27,15,3,true); g.strokeStyle='#ff7a2a'; line(20,22,6,36); line(22,24,12,36); line(18,20,4,30); }
  else if(id==='arcane'){ g.strokeStyle='#d8c0ff'; g.fillStyle='#d8c0ff'; g.beginPath(); for(let k=0;k<5;k++){ const a=-Math.PI/2+k*Math.PI*4/5; g.lineTo(20+Math.cos(a)*13,21+Math.sin(a)*13); } g.closePath(); g.stroke(); circ(20,21,2.6,true); }
  else if(id==='meditation'){ g.strokeStyle='#9fe8f8'; for(let k=0;k<3;k++){ g.beginPath(); g.arc(20,24,5+k*4,3.4,6); g.stroke(); } g.fillStyle='#9fe8f8'; circ(20,26,2.4,true); }
  else if(id==='assassinate'){ g.strokeStyle='#e8d8ff'; g.lineWidth=3; line(10,30,28,10); g.strokeStyle='#8a5a2a'; line(8,32,13,27); g.strokeStyle='rgba(200,160,255,.6)'; g.lineWidth=1.6; line(6,22,14,22); line(6,28,11,28); }
  else if(id==='daggers'){ g.strokeStyle='#e8ecf4'; g.lineWidth=2.4; [[-10,0],[0,-3],[10,0]].forEach(p=>line(20+p[0]-6,30+p[1],20+p[0]+8,10+p[1])); }
  else if(id==='poison'){ g.fillStyle='#9aff6a'; g.beginPath(); g.moveTo(20,8); g.quadraticCurveTo(32,24,20,33); g.quadraticCurveTo(8,24,20,8); g.fill(); g.fillStyle='rgba(255,255,255,.5)'; circ(16,22,2.4,true); }
  else if(id==='smoke'){ g.fillStyle='rgba(210,210,230,.8)'; circ(14,24,7,true); circ(24,22,8,true); circ(20,15,6,true); g.fillStyle='rgba(120,120,150,.8)'; circ(26,27,5,true); }
  else if(id==='flurry'){ g.strokeStyle='#f0e8ff'; g.lineWidth=2.4; for(let k=0;k<5;k++){ const a=k*1.2; line(20+Math.cos(a)*4,20+Math.sin(a)*4,20+Math.cos(a)*15,20+Math.sin(a)*15); } }
  else if(id==='deathmark'){ g.fillStyle='#ffd0d8'; circ(20,18,9,true); g.fillStyle='#8a1a3a'; circ(16,18,2.4,true); circ(24,18,2.4,true); g.fillRect(17,26,6,6); g.strokeStyle='#ff4a6a'; circ(20,20,15,false); }
  else if(id==='agility'){ g.strokeStyle='#bff8d8'; line(8,14,26,14); line(5,21,30,21); line(8,28,26,28); g.fillStyle='#bff8d8'; g.beginPath(); g.moveTo(35,21); g.lineTo(27,15); g.lineTo(27,27); g.closePath(); g.fill(); }
  else if(id==='bloodthirst'){ g.fillStyle='#ff4a6a'; g.beginPath(); g.moveTo(20,6); g.quadraticCurveTo(34,24,20,34); g.quadraticCurveTo(6,24,20,6); g.fill(); g.fillStyle='rgba(255,255,255,.45)'; circ(15,22,2.6,true); }
  else if(id==='dodge'){ g.strokeStyle='#cfd8ff'; g.lineWidth=2.6; line(8,14,26,14); line(5,21,30,21); line(8,28,26,28); g.fillStyle='#cfd8ff'; g.beginPath(); g.moveTo(34,21); g.lineTo(26,15); g.lineTo(26,27); g.closePath(); g.fill(); }
  g.strokeStyle='rgba(0,0,0,.6)'; g.lineWidth=2; g.strokeRect(1,1,38,38);
  return ICON_CACHE['sk_'+id]=c.toDataURL();
}

/* ---------------- HUD: skill bar with rank bars ---------------- */
let _skCache={};
function rankPipsHTML(){ return '<i></i><i></i><i></i><i></i><i></i><i></i><i></i>'; }
function setPips(el,rank){ const key=el.id+':'+rank; if(_skCache[key]) return; _skCache[key]=1; el.querySelectorAll('.rk i').forEach((p,i)=>{ p.className=i<rank?'on':''; }); }
function setupSkillbar(){
  if(!S||!S.hero) return; const list=activeDefs();
  list.forEach((d,i)=>{
    const el=document.getElementById('sk'+i); if(!el) return;
    el.querySelector('img').src=skillIconURL(d.id); el.querySelector('.rk').innerHTML=rankPipsHTML();
    el.onclick=()=>useSkill(i);
    const tb=document.getElementById('btn-touch-s'+i); if(tb){ tb.innerHTML='<img src="'+skillIconURL(d.id)+'"><span>'+(i+1)+'</span>'; }
  });
  const d=document.getElementById('skD'); if(d){ d.querySelector('img').src=skillIconURL('dodge'); d.title='Unik [Shift] — krótki dash z nietykalnością, odnowienie 1,1 s'; d.onclick=()=>playerDodge(); }
  const tbd=document.getElementById('btn-touch-dodge'); if(tbd) tbd.innerHTML='<img src="'+skillIconURL('dodge')+'">';
  const p=document.getElementById('skP'); if(p){ p.querySelector('img').src=itemIcon({slot:'consumable',rarity:'potion',heal:30}); p.title='Szybka mikstura [H]'; p.onclick=()=>quickPotion(); }
  _skCache={};
}
function setCdOverlay(id,frac){
  const el=document.getElementById(id); if(!el) return; const cdo=el.querySelector('.cdo'); if(!cdo) return;
  const v=frac>0?('conic-gradient(rgba(0,0,0,.74) '+Math.round(frac*360)+'deg,transparent 0)'):'none';
  if(_skCache[id]!==v){ _skCache[id]=v; cdo.style.background=v; }
}
function updateCombatHud(){
  if(!S||!S.hero||!player||!player.cd) return;
  const act=isAction();
  const sb=document.getElementById('skillbar'); if(sb) sb.style.display=(act&&!(S.settings&&S.settings.touch))?'flex':'none';
  const pts=skillPointsAvail(); const kb=document.getElementById('btn-open-skills');
  if(kb){ const b=kb.querySelector('b'); if(b&&b.textContent!==String(pts)){ b.textContent=pts; } kb.classList.toggle('glow',pts>0); }
  if(act){
    activeDefs().forEach((d,i)=>{
      const r=skillRank(d.id), el=document.getElementById('sk'+i); if(!el) return;
      const p=r>0?d.p(r):null;
      const fr=(r>0&&player.cd['s'+i]>0)?player.cd['s'+i]/Math.max(.1,player.cdMax['s'+i]):0;
      setCdOverlay('sk'+i,fr); setPips(el,r);
      el.classList.toggle('locked',r<1); el.classList.toggle('nomp',!!p&&S.hero.mp<p.mp);
      const mpc=el.querySelector('.mpc'); const txt=p?String(p.mp):''; if(mpc.textContent!==txt) mpc.textContent=txt;
      const ttl=d.name+' [Rang '+r+'/7] — '+(p?(p.mp+' MP, odnowienie '+f1(p.cd)+' s\n'+d.desc(p,r)):'nienauczona (otwórz księgę umiejętności [K])');
      if(el.title!==ttl) el.title=ttl;
      const tb=document.getElementById('btn-touch-s'+i); if(tb) tb.style.opacity=(r<1||fr>0||(p&&S.hero.mp<p.mp))?.4:1;
    });
    setCdOverlay('skD',player.cd.dodge>0?player.cd.dodge/player.cdMax.dodge:0);
    setCdOverlay('skP',player.cd.potion>0?player.cd.potion/player.cdMax.potion:0);
    const pc2=document.getElementById('skP'); if(pc2){ const n=potionCount(); const c=pc2.querySelector('.mpc'); if(c&&c.textContent!==String(n)) c.textContent=n; }
    const tbd=document.getElementById('btn-touch-dodge'); if(tbd) tbd.style.opacity=player.cd.dodge>0?.45:1;
  }
  const hv=document.getElementById('hurt-vignette'); if(hv) hv.style.opacity=hurtFlash.toFixed(2);
  const lowHp=S.hero.hp/S.hero.maxHp<.3&&!player.dead; if(hv&&lowHp) hv.style.opacity=Math.max(hurtFlash,.18+.1*Math.sin(performance.now()/260)).toFixed(2);
  const bb=document.getElementById('boss-bar'); if(bb){
    const boss=world.monsters.find(m=>m.boss&&!m.dead&&Math.hypot(m.x-player.x,m.y-player.y)<14);
    if(boss){ bb.classList.add('show'); bb.querySelector('.bn').textContent='★ '+boss.def.name+(boss.enraged?' — WŚCIEKŁY':''); bb.querySelector('i').style.width=(100*Math.max(0,boss.curHp)/boss.def.hp)+'%'; } else bb.classList.remove('show');
  }
}

/* ---------------- skill book window ---------------- */
let skSel=null;
function renderSkills(){
  renderSpec();
  const H=S.hero, defs=classDefs(), pts=skillPointsAvail();
  document.getElementById('sk-points').innerHTML='Punkty umiejętności: <b style="color:'+(pts>0?'#7fe08a':'var(--gold)')+'">'+pts+'</b> &nbsp;•&nbsp; poziom '+H.lvl+' &nbsp;•&nbsp; wydane '+sumRanks()+' (każdy poziom daje +1 punkt, ranga maks. 7)';
  document.getElementById('btn-sk-reset').textContent='Resetuj punkty ('+resetCost()+' zł)';
  const grid=document.getElementById('skill-grid'); grid.innerHTML='';
  if(!skSel||!defs.some(d=>d.id===skSel)) skSel=defs[0].id;
  [['active','Aktywne — na pasku pod klawiszami 1-6'],['passive','Pasywne — działają zawsze']].forEach(([kind,label])=>{
    const h=document.createElement('div'); h.className='sk-sec'; h.textContent=label; grid.appendChild(h);
    defs.filter(d=>d.kind===kind).forEach((d,idx)=>{
      const r=skillRank(d.id), locked=H.lvl<d.req;
      const card=document.createElement('div'); card.className='skcard'+(skSel===d.id?' sel':'')+(locked?' locked':'')+(r>0?' learned':'');
      const slotKey=(kind==='active')?(' <span class="small">['+(idx+1)+']</span>'):'';
      card.innerHTML='<img src="'+skillIconURL(d.id)+'"><div class="skinfo"><div class="nm">'+d.name+slotKey+'</div><div class="rkbar">'+[1,2,3,4,5,6,7].map(i=>'<i class="'+(i<=r?'on':'')+'"></i>').join('')+'</div><div class="small">'+(locked?('Wymaga poziomu '+d.req):('Ranga '+r+'/7'))+'</div></div>';
      const plus=document.createElement('button'); plus.className='skplus'; plus.textContent='+'; plus.disabled=locked||r>=7||pts<1; plus.title='Wydaj punkt umiejętności';
      plus.onclick=(e)=>{ e.stopPropagation(); skSel=d.id; if(learnSkill(d.id)){ setupSkillbar(); } renderSkills(); };
      card.appendChild(plus);
      card.onclick=()=>{ skSel=d.id; renderSkills(); };
      grid.appendChild(card);
    });
  });
  const d=defs.find(x=>x.id===skSel), r=skillRank(d.id), box=document.getElementById('skill-detail');
  let html='<div class="nm" style="color:var(--gold)">'+d.name+' <span class="small">• '+(d.kind==='active'?'aktywna':'pasywna')+' • ranga '+r+'/7 • wymaga poziomu '+d.req+'</span></div>';
  if(r>0){ const p=d.p(r); html+='<div style="margin-top:6px;"><b>Teraz:</b> '+d.desc(p,r)+(d.kind==='active'?'<div class="small">Koszt '+p.mp+' MP • odnowienie '+f1(p.cd)+' s</div>':'')+'</div>'; }
  else html+='<div class="small" style="margin-top:6px;">Nienauczona. Wydaj punkt, aby odblokować.</div>';
  if(r<7){ const np=d.p(r+1); html+='<div style="margin-top:6px;color:#7fc48a;"><b>Ranga '+(r+1)+':</b> '+d.desc(np,r+1)+(d.kind==='active'?'<div class="small">Koszt '+np.mp+' MP • odnowienie '+f1(np.cd)+' s</div>':'')+'</div>'; }
  else html+='<div class="small" style="margin-top:6px;color:var(--gold)">Maksymalna ranga.</div>';
  box.innerHTML=html;
}

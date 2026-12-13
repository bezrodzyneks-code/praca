/* ============================================================
   ONLINE: konta, wybór serwera gry, postacie w bazie danych,
   gracze w czasie rzeczywistym, czat, wspólne walki z potworami
   ============================================================ */

/* ---------- konfiguracja z serwera: wartości z panelu admina + komunikaty ---------- */
const NET={ base:'', token:null, user:null, ws:null, online:false, connected:false, leaving:false, realm:null, realms:[], maxChars:3, charId:null, creating:false,
  others:{}, looks:{}, rules:{xp:1,drop:1,death:0.1}, saveTimer:null, saving:false, ping:0, onlineCount:0, whoList:[], retry:0, posT:0, lookT:0, lastPos:'', lastPosAt:0, lookStr:'', hudT:0, pingT:0 };
function defaultServerUrl(){ try{ const sv=localStorage.getItem('kc_server'); if(sv) return sv; }catch(e){} return /^https?:$/.test(location.protocol)?location.origin:'http://localhost:8080'; }
function normUrl(u){ u=String(u||'').trim().replace(/\/+$/,''); if(!u) return ''; if(!/^https?:\/\//i.test(u)) u='http://'+u; return u; }
function $(id){ return document.getElementById(id); }

/* ---------- ekrany logowania / serwerów / postaci ---------- */

/* ---------- zapis w bazie ---------- */
window.addEventListener('pagehide',()=>{ if(NET.online) netSaveNow(); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&NET.online) netSaveNow(); });

/* ---------- połączenie WebSocket ---------- */
const SAFE_LOOK_KEYS=['bodyColor','pants','accent','headColor','cloak','helm','plume','hat','hood','shield','weapon','belt','sleeve','glow','beard','hair'];
const SAFE_LOOK_FLAGS=['pads','robe'];
const SAFE_HEADS=['helm','wizard','hood','hair','cap','horns','skull','none'], SAFE_WEAPONS=['sword','staff','dagger','axe','hammer','spear','club','none'];


/* ---------- wspólne walki ---------- */
// Serwer przyznaje nagrody za walkę (tryb enforce): EXP, złoto i licznik zabójstw przychodzą w wiadomości 'reward'.

/* ---------- renderowanie i wysyłanie pozycji ---------- */

/* ---------- czat ---------- */
const CHAT_COL={map:'#e9e2d6',global:'#ffd060',w:'#e08aff',sys:'#8fd0ff'};

/* ============================================================
   SIEĆ (klasa Network): konfiguracja i logowanie, serwery i postacie, zapis w bazie, WebSocket, wspólne walki, pozycje graczy, czat.
   Stan połączenia leży w obiekcie NET (powyżej). Stare funkcje globalne (netSend, api, netTick ...) zostają jako cienkie opakowania.
   ============================================================ */
class Network {
  async netApplyConfig(){
    try{
      const r=await fetch((NET.base||'')+'/api/config'); if(!r.ok) return; const c=await r.json();
      (c.monsters||[]).forEach(m=>{ const d=MONSTER_DEFS[m.code]; if(!d) return;
        ['name','lvl','hp','atk','exp','gold'].forEach(k=>{ if(m[k]!==undefined&&m[k]!==null) d[k]=m[k]; }); });
      (c.items||[]).forEach(o=>{ const it=ITEM_POOL.find(x=>x.id===o.id); if(!it) return;
        if(o.name) it.name=o.name;
        if('atk' in it&&Number.isFinite(o.atk)) it.atk=o.atk;
        if('def' in it&&Number.isFinite(o.def)) it.def=o.def;
        if('price' in it&&o.price>0) it.price=o.price; });
      NET.config=c; this.netRenderNews(c);
    }catch(e){ /* tryb offline lub serwer niedostępny */ }
  }
  netRenderNews(c){
    const box=document.getElementById('kc-news'); if(!box) return;
    const mk=(cls,t,txt)=>{ const d=document.createElement('div'); d.className='kc-note '+cls;
      const i=document.createElement('span'); i.textContent=cls==='bad'?'🛠':cls==='info'?'📜':'🎉';
      const b=document.createElement('div'); const h=document.createElement('b'); h.textContent=t; b.appendChild(h);
      if(txt){ const p=document.createElement('span'); p.textContent=txt; b.appendChild(p); }
      d.appendChild(i); d.appendChild(b); return d; };
    box.textContent='';
    if(c.maintenance) box.appendChild(mk('bad','Prace techniczne',c.maintenance_msg));
    (c.events||[]).forEach(e=>box.appendChild(mk('', e.name, 'EXP ×'+e.exp_mult+' • złoto ×'+e.gold_mult+' • drop ×'+e.drop_mult+' — do '+new Date(e.ends_at).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short'}))));
    if(c.motd) box.appendChild(mk('info','Wiadomość dnia',c.motd));
    if(c.updates&&c.updates[0]) box.appendChild(mk('info','Aktualizacja '+c.updates[0].version+': '+c.updates[0].title,''));
  }
  async api(path,method,body){
    const opts={method:method||'GET',headers:{'Content-Type':'application/json'}};
    if(NET.token) opts.headers.Authorization='Bearer '+NET.token;
    if(body!==undefined) opts.body=JSON.stringify(body);
    let r; try{ r=await fetch(NET.base+path,opts); }catch(e){ throw new Error('Brak połączenia z serwerem ('+NET.base+').'); }
    let j={}; try{ j=await r.json(); }catch(e){}
    if(!r.ok){ const err=new Error(j.error||('Błąd serwera ('+r.status+')')); err.status=r.status; throw err; }
    return j;
  }
  onMsg(t,err){ const el=$('on-msg'); el.textContent=t||''; el.style.color=err?'#e0707a':'var(--ink-dim)'; }
  setLoginTab(online){
    $('tab-online').classList.toggle('active',online); $('tab-offline').classList.toggle('active',!online);
    $('login-online').classList.toggle('hidden',!online); $('login-offline').classList.toggle('hidden',online);
  }
  async probeServer(){
    const url=normUrl($('srv-url').value); if(!url){ this.onMsg('Wpisz adres serwera.',true); return false; }
    NET.base=url; this.onMsg('Sprawdzanie serwera…');
    try{ const ctrl=new AbortController(); const t=setTimeout(()=>ctrl.abort(),3500); const r=await fetch(url+'/api/health',{signal:ctrl.signal}); clearTimeout(t); const j=await r.json(); if(j&&j.ok){ { const _b=NET.base; NET.base=url; this.netApplyConfig().finally(()=>{ NET.base=_b; }); } this.onMsg('Serwer dostępny ✓ ('+(j.db==='postgres'?'PostgreSQL':'SQLite')+').'); $('on-msg').style.color='#7fc48a'; return true; } }catch(e){}
    this.onMsg('Brak serwera pod tym adresem. Uruchom serwer albo wybierz „Tryb offline”.',true); return false;
  }
  async onlineAuth(register){
    const url=normUrl($('srv-url').value); if(!url){ this.onMsg('Wpisz adres serwera.',true); return; }
    NET.base=url; try{ localStorage.setItem('kc_server',url); }catch(e){}
    const user=$('on-user').value.trim(), pass=$('on-pass').value;
    if(!user||!pass){ this.onMsg('Podaj login i hasło.',true); return; }
    this.onMsg('Łączenie…');
    try{
      const j=await this.api(register?'/api/register':'/api/login','POST',{username:user,password:pass});
      NET.token=j.token; NET.user=j.username; $('on-pass').value='';
      try{ sessionStorage.setItem('kc_token',j.token); sessionStorage.setItem('kc_user',j.username); sessionStorage.setItem('kc_base',url); }catch(e){}
      this.onMsg(''); await this.showRealms();
    }catch(e){ this.onMsg(e.message,true); }
  }
  chipsFor(r){ const x=r.rules||{}; const c=[]; if(x.xp&&x.xp!==1) c.push('EXP ×'+String(x.xp).replace('.',',')); if(x.drop&&x.drop!==1) c.push('Łupy ×'+String(x.drop).replace('.',',')); c.push('Kara za śmierć: '+Math.round((x.death||0)*100)+'% złota'); return c; }
  async showRealms(){
    const j=await this.api('/api/realms'); NET.realms=j.realms; NET.maxChars=j.maxChars||3;
    $('realm-user').textContent='Zalogowano jako '+NET.user;
    const list=$('realm-list'); list.innerHTML='';
    j.realms.forEach(r=>{
      const pct=Math.min(100,Math.round(100*r.online/r.max)); const status=pct>=100?'Pełny':(pct>=70?'Duży ruch':(r.online>0?'Aktywny':'Spokojny'));
      const card=document.createElement('div'); card.className='realm-card';
      card.innerHTML='<div class="rn"><span class="dot '+(pct>=100?'full':(pct>=70?'busy':'ok'))+'"></span>'+'<b></b><span class="small rs"></span></div><div class="small rd"></div><div class="chips"></div><div class="bar" style="margin:8px 0 4px;"><i style="width:'+pct+'%"></i></div><div class="small">Online: '+r.online+' / '+r.max+'</div>';
      card.querySelector('b').textContent=r.name; card.querySelector('.rs').textContent=' • '+status; card.querySelector('.rd').textContent=r.desc||'';
      this.chipsFor(r).forEach(t=>{ const s=document.createElement('span'); s.className='chip'; s.textContent=t; card.querySelector('.chips').appendChild(s); });
      const b=document.createElement('button'); b.textContent='Wybierz serwer'; b.style.cssText='width:100%;margin-top:8px;'; b.disabled=pct>=100; b.onclick=()=>this.showChars(r);
      card.appendChild(b); list.appendChild(card);
    });
    showScreen('screen-realms');
  }
  async showChars(realm){
    NET.realm=realm; NET.creating=false;
    let j; try{ j=await this.api('/api/characters?realm='+encodeURIComponent(realm.id)); }catch(e){ if(e.status===401){ this.netLogout(); this.onMsg(e.message,true); } else toast(e.message); return; }
    $('chars-title').textContent='Serwer: '+realm.name; $('chars-sub').textContent='Postacie ('+j.characters.length+' / '+NET.maxChars+')';
    const list=$('char-list'); list.innerHTML='';
    if(!j.characters.length){ list.innerHTML='<p class="small center">Nie masz jeszcze postaci na tym serwerze.</p>'; }
    j.characters.forEach(c=>{
      const row=document.createElement('div'); row.className='char-card';
      const cv=document.createElement('canvas'); cv.width=56; cv.height=64; this.drawCharPreview(cv,c.cls); row.appendChild(cv);
      const info=document.createElement('div'); info.className='ci'; const nm=document.createElement('b'); nm.textContent=c.name; const sm=document.createElement('div'); sm.className='small'; sm.textContent=c.cls+' • poziom '+c.level+' • ostatnio: '+new Date(c.updated).toLocaleDateString(); info.appendChild(nm); info.appendChild(sm); row.appendChild(info);
      const play=document.createElement('button'); play.textContent='Graj'; play.onclick=()=>this.playCharacter(c.id,c.name);
      const del=document.createElement('button'); del.textContent='✕'; del.title='Usuń postać'; del.style.cssText='padding:8px 11px;'; del.onclick=async()=>{ if(!confirm('Na pewno usunąć postać '+c.name+'? Tego nie da się cofnąć.')) return; try{ await this.api('/api/characters/'+c.id,'DELETE'); this.showChars(realm); }catch(e){ toast(e.message); } };
      row.appendChild(play); row.appendChild(del); list.appendChild(row);
    });
    $('btn-char-new').disabled=j.characters.length>=NET.maxChars;
    showScreen('screen-chars');
  }
  drawCharPreview(cv,cls){ const g=cv.getContext('2d'); g.clearRect(0,0,56,64); drawHumanoid(g,28,42,{...PLAYER_PALETTE[cls],dir:'down',frame:0,scale:1.7}); }
  async playCharacter(id,name){
    try{
      const j=await this.api('/api/characters/'+id);
      S=j.data; S.account=NET.user; S.charId=id; S.hero.name=j.name; ensureWorldState();
      NET.charId=id; NET.rules=Object.assign({xp:1,drop:1,gold:1,death:0.1},NET.realm.rules||{}); this.netApplyConfig();
      this.enterOnlineGame();
    }catch(e){ toast(e.message); }
  }
  async onlineCreate(name,cls){
    try{
      const hero=newHero(name,cls); const st={account:NET.user,hero:hero,world:defaultWorldState()};
      const j=await this.api('/api/characters','POST',{realm:NET.realm.id,name:name,cls:cls,data:st});
      S=st; S.charId=j.id; S.hero.name=j.name; ensureWorldState();
      NET.charId=j.id; NET.creating=false; NET.rules=Object.assign({xp:1,drop:1,gold:1,death:0.1},NET.realm.rules||{}); this.netApplyConfig();
      this.enterOnlineGame();
    }catch(e){ toast(e.message); }
  }
  netLogout(){
    NET.leaving=true; this.netDisconnect();
    if(NET.token){ try{ this.api('/api/logout','POST',{}).catch(()=>{}); }catch(e){} }
    NET.token=null; NET.user=null; NET.online=false;
    try{ sessionStorage.removeItem('kc_token'); sessionStorage.removeItem('kc_user'); }catch(e){}
    showScreen('screen-login');
  }
  async tryResume(){
    try{ const tk=sessionStorage.getItem('kc_token'), us=sessionStorage.getItem('kc_user'), bs=sessionStorage.getItem('kc_base'); if(!tk||!us||!bs) return;
      NET.token=tk; NET.user=us; NET.base=bs; $('srv-url').value=bs;
      await this.api('/api/me');
      await this.showRealms(); }catch(e){ NET.token=null; NET.user=null; }
  }
  netPayload(){ if(S.world&&player){ S.world.map=world.currentId; S.world.x=player.x; S.world.y=player.y; S.world.dir=player.dir; } return JSON.stringify({data:S}); }
  netSaveSoon(){ if(NET.saveTimer) return; NET.saveTimer=setTimeout(()=>{ NET.saveTimer=null; this.netSaveNow(); },2500); }
  async netSaveNow(){
    if(!NET.online||!NET.token||!S||!S.hero||NET.saving) return; if(NET.saveTimer){ clearTimeout(NET.saveTimer); NET.saveTimer=null; }
    NET.saving=true; const body=this.netPayload();
    try{ const r=await fetch(NET.base+'/api/characters/'+NET.charId+'/save',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+NET.token},body:body,keepalive:body.length<60000});
      if(r.status===401){ toast('Sesja wygasła — zaloguj się ponownie.'); } }catch(e){} NET.saving=false;
  }
  enterOnlineGame(){
    NET.online=true; NET.leaving=false; NET.retry=0; NET.others={}; NET.looks={};
    $('chat').classList.remove('hidden'); $('btn-open-chat').classList.remove('hidden'); $('btn-menu-who').classList.remove('hidden');
    $('chat-log').innerHTML=''; this.addChat('sys','','Łączenie z serwerem '+NET.realm.name+'…');
    this.connectWS(); enterWorld();
  }
  netDisconnect(){ if(NET.ws){ try{ NET.ws.onclose=null; NET.ws.close(); }catch(e){} NET.ws=null; } NET.connected=false; }
  connectWS(){
    this.netDisconnect(); NET.leaving=false;
    let w; try{ w=new WebSocket(NET.base.replace(/^http/i,'ws')+'/ws'); }catch(e){ this.addChat('sys','','Nie można otworzyć połączenia.'); return; }
    NET.ws=w;
    w.onopen=()=>{ w.send(JSON.stringify({t:'join',token:NET.token,charId:NET.charId})); };
    w.onmessage=e=>{ let m; try{ m=JSON.parse(e.data); }catch(err){ return; } this.netHandle(m); };
    w.onclose=ev=>{
      NET.connected=false; NET.others={}; if(!NET.online||NET.leaving) return;
      if(ev.code>=4000&&ev.code<=4005) return;
      if(NET.retry<8){ NET.retry++; this.addChat('sys','','Połączenie utracone — próba '+NET.retry+'/8…'); setTimeout(()=>{ if(NET.online&&!NET.leaving) this.connectWS(); },2000*NET.retry); }
      else this.addChat('sys','','Nie udało się odnowić połączenia. Gra działa dalej, ale bez trybu online.');
    };
  }
  netSend(o){ if(NET.ws&&NET.ws.readyState===1) NET.ws.send(JSON.stringify(o)); }
  safeLook(l,cls){
    const out={...(PLAYER_PALETTE[cls]||PLAYER_PALETTE.Wojownik)};
    if(!l||typeof l!=='object') return out;
    SAFE_LOOK_KEYS.forEach(k=>{ if(typeof l[k]==='string'&&/^#[0-9a-fA-F]{6}$/.test(l[k])) out[k]=l[k]; });
    SAFE_LOOK_FLAGS.forEach(k=>{ if(typeof l[k]==='boolean') out[k]=l[k]; });
    if(SAFE_HEADS.includes(l.head)) out.head=l.head; if(SAFE_WEAPONS.includes(l.wtype)) out.wtype=l.wtype;
    return out;
  }
  netMyLook(){ const l=buildPlayerLook(), o={}; SAFE_LOOK_KEYS.forEach(k=>{ if(typeof l[k]==='string'&&/^#[0-9a-fA-F]{6}$/.test(l[k])) o[k]=l[k]; }); SAFE_LOOK_FLAGS.forEach(k=>{ if(typeof l[k]==='boolean') o[k]=l[k]; }); if(l.head) o.head=l.head; if(l.wtype) o.wtype=l.wtype; return o; }
  netHandle(m){
    switch(m.t){
      case 'joined': {
        NET.connected=true; NET.retry=0; NET.combat=m.combat||'off'; NET.onlineCount=m.online; if(m.realm&&m.realm.rules) NET.rules=Object.assign({xp:1,drop:1,gold:1,death:0.1},m.realm.rules);
        (m.dead||[]).forEach(d=>{ this.netMarkDead(d.id,Date.now()-d.age); });
        this.addChat('sys','','Połączono z serwerem „'+m.realm.name+'”. Online: '+m.online+'. Wpisz /g, aby pisać do wszystkich.');
        NET.lookStr=''; NET.lastPos=''; break; }
      case 'snap': {
        const seen={};
        m.p.forEach(p=>{ seen[p.i]=1; let o=NET.others[p.i]; if(!o){ o=NET.others[p.i]={i:p.i,x:p.x,y:p.y,a:p.a,attackT:0,animT:0,frame:0}; }
          o.n=String(p.n).slice(0,16); o.c=p.c; o.l=p.l; o.tx=p.x; o.ty=p.y; o.d=p.d; o.v=p.v; if(p.a!==o.a){ o.a=p.a; o.attackT=.24; } });
        Object.keys(NET.others).forEach(k=>{ if(!seen[k]) delete NET.others[k]; }); break; }
      case 'look': NET.looks[m.i]=m.look; break;
      case 'chat': this.addChat(m.ch,m.from,m.msg,m.to); break;
      case 'sys': this.addChat('sys','',m.msg); break;
      case 'mdmg': this.netApplyDamage(m.id,m.d,m.from); break;
      case 'mhp': this.netSyncHp(m.id,m.hp,m.max); break;
      case 'reward': this.netApplyReward(m); break;
      case 'mkill': this.netRemoteKill(m.id,m.by); break;
      case 'who': NET.whoList=m.list||[]; this.renderWho(); break;
      case 'pong': NET.ping=Math.round(performance.now()-m.ts); break;
      case 'kicked': NET.leaving=true; toast(m.msg||'Rozłączono.'); alert(m.msg||'Rozłączono z serwerem.'); this.netLeaveToRealms(); break;
      case 'err': this.addChat('sys','',m.msg||'Błąd serwera.'); break;
    }
  }
  async netLeaveToRealms(){
    NET.leaving=true; if(NET.online&&S&&S.hero) await this.netSaveNow(); this.netDisconnect(); NET.online=false; NET.others={};
    gameRunning=false; S=null; $('chat').classList.add('hidden'); $('btn-open-chat').classList.add('hidden'); $('btn-menu-who').classList.add('hidden');
    if(NET.token){ try{ await this.showRealms(); }catch(e){ this.netLogout(); } } else showScreen('screen-login');
  }
  netMonsterDamage(m,d){ if(!NET.online||!NET.connected) return; m.myDmg=(m.myDmg||0)+d; m.myDmgT=Date.now(); this.netSend({t:'mdmg',id:m.id,d:d}); }
  netMonsterKill(m){ if(!NET.online||!NET.connected) return; this.netSend({t:'mkill',id:m.id}); }
  netMarkDead(id,ts){ if(!S||!S.world) return; const cur=S.world.deadMonsters[id]; if(!cur||ts>cur) S.world.deadMonsters[id]=ts; if(world&&world.monsters){ const m=world.monsters.find(x=>x.id===id&&!x.dead); if(m&&Date.now()-ts<(m.respawnMs||40000)) this.netRemoteKill(id,null,true); } }
  netApplyReward(m){
    if(!S||!S.hero||!netSrv()) return;
    const gold=Math.round((Number(m.gold)||0)*goldMul()), tpl=String(m.tpl||'');
    gainExp(Number(m.exp)||0); S.hero.gold+=gold;
    if(/^[a-z0-9_]{1,32}$/.test(tpl)) S.world.kills[tpl]=(S.world.kills[tpl]||0)+1;
    if(m.share<1) toast('Udział w pokonaniu potwora — nagroda od serwera.');
    if(m.drop){
      const base=ITEM_POOL.find(i=>i.id===m.drop);
      if(base){
        let it={...base}; if(typeof rollAffixes==='function') it=rollAffixes(it,S.hero.lvl);
        const mon=world&&world.monsters&&world.monsters.find(x=>x.id===m.id);
        const gx=Math.round(mon?mon.x:player.x), gy=Math.round(mon?mon.y:player.y);
        world.groundItems.push({x:gx,y:gy,item:it,id:'drop_'+Date.now()+'_'+Math.random()}); fxLoot(gx*TILE+16,gy*TILE+16,it.rarity);
      }
    }
    renderTopHud(); save();
  }
  netSyncHp(id,hp,max){
    const m=world.monsters&&world.monsters.find(x=>x.id===id&&!x.dead); if(!m||!(max>0)||!(hp>0)) return;
    m.curHp=Math.max(1,Math.round(m.def.hp*hp/max));
  }
  netApplyDamage(id,d,from){
    const m=world.monsters&&world.monsters.find(x=>x.id===id&&!x.dead); if(!m) return;
    m.curHp=Math.max(1,m.curHp-d); m.hitFlashT=.15; addFloater(m.x,m.y-.8,String(d),'#9fb0c8',false);
  }
  netRemoteKill(id,by,silent){
    if(S&&S.world) S.world.deadMonsters[id]=Date.now();
    const m=world.monsters&&world.monsters.find(x=>x.id===id&&!x.dead); if(!m) return;
    const contributed=!netSrv()&&(m.myDmg||0)>0&&Date.now()-(m.myDmgT||0)<30000;
    m.dead=true; m.curHp=0; m.tele=null; corpses.push({def:m.def,x:m.x,y:m.y,dir:m.dir,t:0,life:.9,boss:m.boss});
    if(combat&&combat.monster===m){ logFight('Ktoś inny pokonał przeciwnika.'); endWorldCombat(false,true); }
    if(contributed&&!silent){
      const exp=Math.round(m.def.exp*0.6*(NET.rules.xp||1)), gold=Math.round(m.def.gold*0.6*goldMul());
      gainExp(Math.round(m.def.exp*0.6)); S.hero.gold+=gold; S.world.kills[m.tpl]=(S.world.kills[m.tpl]||0)+1;
      if(m.boss){ S.world.flags[m.id]=true; Object.keys(QUESTS).forEach(qid=>{ if(QUESTS[qid].type==='boss') progressQuest(qid,'boss',m.id); }); }
      checkAllKillQuestsOnMonsterDeath(m.tpl);
      addFloater(m.x,m.y-1.3,'+'+exp+' EXP (współpraca)','#7fd0ff',false); toast((by||'Gracz')+' pokonał '+m.def.name+' — dostajesz udział w nagrodzie!');
      addHistory('Wspólnie pokonano: '+m.def.name); renderTopHud(); save();
    }
  }
  netTick(dt){
    if(!NET.online) return;
    Object.values(NET.others).forEach(o=>{
      o.x+=(o.tx-o.x)*Math.min(1,dt*12); o.y+=(o.ty-o.y)*Math.min(1,dt*12);
      if(o.attackT>0) o.attackT=Math.max(0,o.attackT-dt);
      o.animT+=dt; if(o.animT>.16){ o.animT=0; o.frame=(o.frame+1)%4; }
    });
    if(!NET.connected||!player||!world||!world.def) return;
    NET.posT+=dt; NET.lookT+=dt; NET.pingT+=dt; NET.hudT+=dt;
    if(NET.posT>=0.1){ NET.posT=0;
      const key=world.currentId+'|'+player.x.toFixed(2)+'|'+player.y.toFixed(2)+'|'+player.dir+'|'+(player.moving?1:0)+'|'+(player.atkSeq|0)+'|'+S.hero.lvl, t=performance.now();
      if(key!==NET.lastPos||t-NET.lastPosAt>1500){ NET.lastPos=key; NET.lastPosAt=t; this.netSend({t:'pos',m:world.currentId,x:+player.x.toFixed(2),y:+player.y.toFixed(2),d:player.dir,v:player.moving?1:0,a:player.atkSeq|0,l:S.hero.lvl}); }
    }
    if(NET.lookT>=2){ NET.lookT=0; const ls=JSON.stringify(this.netMyLook()); if(ls!==NET.lookStr){ NET.lookStr=ls; this.netSend({t:'look',look:JSON.parse(ls)}); } }
    if(NET.pingT>=5){ NET.pingT=0; this.netSend({t:'ping',ts:performance.now()}); }
    if(NET.hudT>=1){ NET.hudT=0; const el=$('hud-net'); if(el) el.textContent='● '+NET.realm.name+' • '+(Object.keys(NET.others).length+1)+' na mapie • '+NET.ping+' ms'; }
  }
  netOnMapChange(){ NET.others={}; NET.lastPos=''; NET.posT=1; }
  drawOtherPlayer(o){
    const z=camera.zoom; let ox=0,oy=0;
    if(o.attackT>0){ const k=Math.sin((1-o.attackT/0.24)*Math.PI), v=dirVec(o.d||'down'); ox=v[0]*k*10; oy=v[1]*k*8; }
    const sp=worldToScreen(o.x*TILE+TILE/2+ox,o.y*TILE+TILE+oy);
    const pal=this.safeLook(NET.looks[o.i],o.c);
    const frame=o.v?frameForAnim(performance.now()/1000,6):0;
    drawHumanoid(ctx,sp.x,sp.y,{...pal,dir:o.d||'down',frame,scale:z*1.15});
    plateText(o.n+' • '+o.l,sp.x,sp.y-48*z,'#9fe8b0',10);
  }
  addChat(ch,from,msg,to){
    const log=$('chat-log'); if(!log) return;
    const row=document.createElement('div'); row.className='cl'; row.style.color=CHAT_COL[ch]||'#fff';
    let text;
    if(ch==='sys') text=msg;
    else if(ch==='w') text=(S&&S.hero&&from===S.hero.name?'[do '+to+'] ':'[od '+from+'] ')+msg;
    else if(ch==='global') text='[Serwer] '+from+': '+msg;
    else text=from+': '+msg;
    row.textContent=text;
    log.appendChild(row); while(log.children.length>80) log.removeChild(log.firstChild); log.scrollTop=log.scrollHeight;
  }
  focusChat(){ const i=$('chat-input'); Object.keys(keys).forEach(k=>{ keys[k]=false; }); touchAttackHeld=false; i.focus(); $('chat').classList.add('focus'); }
  renderWho(){
    const box=$('who-list'); if(!box) return; box.innerHTML='';
    if(!NET.whoList.length) box.innerHTML='<p class="small">Brak danych.</p>';
    NET.whoList.sort((a,b)=>b.l-a.l).forEach(p=>{ const r=document.createElement('div'); r.className='statline'; const a=document.createElement('span'); a.textContent=p.n+' • '+p.c+' • Lv '+p.l; const b=document.createElement('span'); b.className='small'; b.textContent=(WORLD_MAPS[p.m]?WORLD_MAPS[p.m].name:p.m); r.appendChild(a); r.appendChild(b); box.appendChild(r); });
  }
}
const NETWORK=new Network();
// opakowania używane w pozostałych plikach
async function netApplyConfig(){ return NETWORK.netApplyConfig(); }
function netRenderNews(c){ return NETWORK.netRenderNews(c); }
async function api(path,method,body){ return NETWORK.api(path,method,body); }
function onMsg(t,err){ return NETWORK.onMsg(t,err); }
function setLoginTab(online){ return NETWORK.setLoginTab(online); }
async function probeServer(){ return NETWORK.probeServer(); }
async function onlineAuth(register){ return NETWORK.onlineAuth(register); }
function chipsFor(r){ return NETWORK.chipsFor(r); }
async function showRealms(){ return NETWORK.showRealms(); }
async function showChars(realm){ return NETWORK.showChars(realm); }
function drawCharPreview(cv,cls){ return NETWORK.drawCharPreview(cv,cls); }
async function playCharacter(id,name){ return NETWORK.playCharacter(id,name); }
async function onlineCreate(name,cls){ return NETWORK.onlineCreate(name,cls); }
function netLogout(){ return NETWORK.netLogout(); }
async function tryResume(){ return NETWORK.tryResume(); }
function netPayload(){ return NETWORK.netPayload(); }
function netSaveSoon(){ return NETWORK.netSaveSoon(); }
async function netSaveNow(){ return NETWORK.netSaveNow(); }
function enterOnlineGame(){ return NETWORK.enterOnlineGame(); }
function netDisconnect(){ return NETWORK.netDisconnect(); }
function connectWS(){ return NETWORK.connectWS(); }
function netSend(o){ return NETWORK.netSend(o); }
function safeLook(l,cls){ return NETWORK.safeLook(l,cls); }
function netMyLook(){ return NETWORK.netMyLook(); }
function netHandle(m){ return NETWORK.netHandle(m); }
async function netLeaveToRealms(){ return NETWORK.netLeaveToRealms(); }
function netMonsterDamage(m,d){ return NETWORK.netMonsterDamage(m,d); }
function netMonsterKill(m){ return NETWORK.netMonsterKill(m); }
function netMarkDead(id,ts){ return NETWORK.netMarkDead(id,ts); }
function netApplyReward(m){ return NETWORK.netApplyReward(m); }
function netSyncHp(id,hp,max){ return NETWORK.netSyncHp(id,hp,max); }
function netApplyDamage(id,d,from){ return NETWORK.netApplyDamage(id,d,from); }
function netRemoteKill(id,by,silent){ return NETWORK.netRemoteKill(id,by,silent); }
function netTick(dt){ return NETWORK.netTick(dt); }
function netOnMapChange(){ return NETWORK.netOnMapChange(); }
function drawOtherPlayer(o){ return NETWORK.drawOtherPlayer(o); }
function addChat(ch,from,msg,to){ return NETWORK.addChat(ch,from,msg,to); }
function focusChat(){ return NETWORK.focusChat(); }
function renderWho(){ return NETWORK.renderWho(); }

/* ---------- podpięcie przycisków ---------- */
$('tab-online').onclick=()=>setLoginTab(true); $('tab-offline').onclick=()=>setLoginTab(false);
$('btn-on-login').onclick=()=>onlineAuth(false); $('btn-on-register').onclick=()=>onlineAuth(true);
$('on-pass').addEventListener('keydown',e=>{ if(e.key==='Enter') onlineAuth(false); });
$('srv-url').addEventListener('change',()=>{ probeServer(); });
$('btn-realms-refresh').onclick=()=>showRealms().catch(e=>toast(e.message));
$('btn-realms-logout').onclick=()=>netLogout();
$('btn-chars-back').onclick=()=>showRealms().catch(e=>toast(e.message));
$('btn-char-new').onclick=()=>{ NET.creating=true; $('hero-name').value=''; showScreen('screen-create'); };
$('btn-create-back').onclick=()=>{ if(NET.creating){ NET.creating=false; showChars(NET.realm); } else showScreen('screen-login'); };
$('btn-open-chat').onclick=()=>{ focusChat(); };
$('btn-menu-who').onclick=()=>safeOpen('modal-who');
$('chat-input').addEventListener('keydown',e=>{
  if(e.key==='Enter'){ const v=e.target.value.trim(); if(v&&NET.connected) netSend({t:'chat',text:v}); else if(v) addChat('sys','','Brak połączenia z serwerem.'); e.target.value=''; e.target.blur(); }
  else if(e.key==='Escape'){ e.target.value=''; e.target.blur(); }
  e.stopPropagation();
});
$('chat-input').addEventListener('keyup',e=>e.stopPropagation());
$('chat-input').addEventListener('blur',()=>$('chat').classList.remove('focus'));
window.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&NET.online&&gameRunning&&!(e.target&&e.target.tagName==='INPUT')&&!anyModalOpen()){ e.preventDefault(); focusChat(); }
});
(function init(){
  $('srv-url').value=defaultServerUrl();
  probeServer().then(ok=>{ setLoginTab(ok); if(ok) tryResume(); });
})();

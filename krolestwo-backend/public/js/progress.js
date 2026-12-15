/* ============================================================
   ZADANIA DZIENNE, OSIĄGNIĘCIA, NAGRODY BESTIARIUSZA (nagrody tylko offline; stan w S.hero.ext)
   ============================================================ */
const ACHS=[
  {id:'k100',name:'Łowca',desc:'Pokonaj 100 potworów',cur:()=>totalKills(),max:100,gold:150,exp:0},
  {id:'k1000',name:'Rzeźnik',desc:'Pokonaj 1000 potworów',cur:()=>totalKills(),max:1000,gold:1200,exp:0},
  {id:'k5000',name:'Zmora Królestwa',desc:'Pokonaj 5000 potworów',cur:()=>totalKills(),max:5000,gold:6000,exp:0},
  {id:'b1',name:'Pogromca Bossa',desc:'Pokonaj bossa',cur:()=>bossKills(),max:1,gold:300,exp:200},
  {id:'b5',name:'Pogromca Wielu',desc:'Pokonaj 5 bossów',cur:()=>bossKills(),max:5,gold:1500,exp:1500},
  {id:'e25',name:'Łowca Elit',desc:'Pokonaj 25 elit',cur:()=>eliteKills(),max:25,gold:800,exp:600},
  {id:'l10',name:'Doświadczony',desc:'Osiągnij 10 poziom',cur:()=>S.hero.lvl,max:10,gold:200,exp:0},
  {id:'l25',name:'Weteran',desc:'Osiągnij 25 poziom',cur:()=>S.hero.lvl,max:25,gold:1500,exp:0},
  {id:'l40',name:'Mistrz',desc:'Osiągnij 40 poziom',cur:()=>S.hero.lvl,max:40,gold:5000,exp:0},
  {id:'l50',name:'Legenda',desc:'Osiągnij 50 poziom',cur:()=>S.hero.lvl,max:50,gold:15000,exp:0},
  {id:'m10',name:'Wędrowiec',desc:'Odwiedź 10 lokacji',cur:()=>S.world.visitedMaps.length,max:10,gold:300,exp:300},
  {id:'m25',name:'Podróżnik',desc:'Odwiedź 25 lokacji',cur:()=>S.world.visitedMaps.length,max:25,gold:1500,exp:1500},
  {id:'mall',name:'Kartograf',desc:'Odwiedź wszystkie lokacje',cur:()=>S.world.visitedMaps.length,get max(){ return MAP_ORDER.length; },gold:6000,exp:6000},
  {id:'q10',name:'Pomocnik',desc:'Wykonaj 10 zadań',cur:()=>doneQuests(),max:10,gold:600,exp:500},
  {id:'q30',name:'Bohater Ludu',desc:'Wykonaj 30 zadań',cur:()=>doneQuests(),max:30,gold:3500,exp:3500},
  {id:'cr5',name:'Rzemieślnik',desc:'Wytwórz 5 przedmiotów',cur:()=>(ext().stat||{}).crafted||0,max:5,gold:400,exp:300},
  {id:'sv20',name:'Złomiarz',desc:'Rozbij 20 przedmiotów',cur:()=>(ext().stat||{}).salvaged||0,max:20,gold:400,exp:300},
  {id:'leg',name:'Legendarny Łup',desc:'Załóż legendarny przedmiot',cur:()=>Object.values(S.hero.equip||{}).some(i=>i&&i.rarity==='legendary')?1:0,max:1,gold:2500,exp:2500},
  {id:'set4',name:'Pełny Komplet',desc:'Załóż 4 części jednego kompletu',cur:()=>Math.max(0,...Object.values(setCounts())),max:4,gold:2000,exp:2000},
  {id:'spec',name:'Wybrana Ścieżka',desc:'Wybierz specjalizację',cur:()=>curSpec()?1:0,max:1,gold:500,exp:400},
  {id:'gld',name:'Dostojnik Gildii',desc:'Osiągnij 4 rangę w gildii',cur:()=>guildRank(),max:4,gold:2000,exp:2000},
  {id:'cln',name:'Wódz Klanu',desc:'Rozwiń klan do 5 poziomu',cur:()=>clanLvl(),max:5,gold:2000,exp:2000},
  {id:'rich',name:'Skarbnik',desc:'Miej 20000 zł jednocześnie',cur:()=>S.hero.gold,max:20000,gold:0,exp:5000},
];
class Progress {
  todayKey(){ const d=new Date(); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate(); }
  ensureDaily(){
    const e=ext(), k=this.todayKey(); if(e.daily&&e.daily.day===k) return e.daily;
    const L=S.hero.lvl; const win=Object.keys(MONSTER_DEFS).filter(t=>{ const d=MONSTER_DEFS[t]; return !d.boss&&!d.elite&&d.lvl>=L-6&&d.lvl<=L+3; });
    const pool=win.length?win:Object.keys(MONSTER_DEFS).filter(t=>!MONSTER_DEFS[t].boss&&!MONSTER_DEFS[t].elite).sort((a,b)=>Math.abs(MONSTER_DEFS[a].lvl-L)-Math.abs(MONSTER_DEFS[b].lvl-L)).slice(0,4);
    let h=k; for(const ch of (S.hero.name||'')) h=(h*31+ch.charCodeAt(0))|0; const r=mulberry32(h);
    const tpl=pool[Math.floor(r()*pool.length)], base=Math.max(40,Math.round(xpNeeded(L)*0.05));
    e.daily={day:k,q:[
      {k:'any',need:20+Math.floor(L/3),prog:0,exp:base,gold:L*20,mat:'scrap',n:6,claimed:0},
      {k:'tpl',tpl:tpl,need:8+Math.floor(r()*5),prog:0,exp:Math.round(base*1.6),gold:L*30,mat:'essence',n:1,claimed:0},
      {k:'elite',need:1,prog:0,exp:Math.round(base*2.4),gold:L*50,mat:L>=25?'crystal':'essence',n:L>=25?1:2,claimed:0}]};
    return e.daily;
  }
  dailyText(q){ return q.k==='any'?'Pokonaj '+q.need+' potworów':(q.k==='tpl'?'Pokonaj '+q.need+'× '+MONSTER_DEFS[q.tpl].name:'Pokonaj elitę lub bossa'); }
  dailyOnKill(mr){ const d=this.ensureDaily(); d.q.forEach(q=>{ if(q.prog>=q.need) return; if(q.k==='any'||(q.k==='tpl'&&q.tpl===mr.tpl)||(q.k==='elite'&&(mr.elite||mr.boss))){ q.prog++; if(q.prog>=q.need) toast('Zadanie dzienne wykonane: '+this.dailyText(q)); } }); }
  totalKills(){ return Object.values(S.world.kills||{}).reduce((a,b)=>a+b,0); }
  bossKills(){ return Object.keys(S.world.kills||{}).filter(t=>MONSTER_DEFS[t]&&MONSTER_DEFS[t].boss).reduce((a,t)=>a+S.world.kills[t],0); }
  eliteKills(){ return Object.keys(S.world.kills||{}).filter(t=>MONSTER_DEFS[t]&&MONSTER_DEFS[t].elite&&!MONSTER_DEFS[t].boss).reduce((a,t)=>a+S.world.kills[t],0); }
  doneQuests(){ return Object.values(S.world.quests||{}).filter(q=>q.status==='done').length; }
  checkAch(){
    if(netSrv()||!S||!S.hero||!S.world) return; const e=ext(); if(!e.ach) e.ach={};
    ACHS.forEach(a=>{ if(e.ach[a.id]) return; let cur=0; try{ cur=a.cur(); }catch(x){} if(cur>=a.max){ e.ach[a.id]=1; if(a.gold) S.hero.gold+=a.gold; if(a.exp) gainExp(a.exp); sfx('ach'); toast('Osiągnięcie: '+a.name+(a.gold?' (+'+a.gold+' zł)':'')); addHistory('Osiągnięcie: '+a.name); } });
  }
  bestiaryMilestone(tpl,kills){ const e=ext(); if(!e.bm) e.bm={}; const got=e.bm[tpl]||0, d=MONSTER_DEFS[tpl]; const T=d.boss?[1,5,20]:(d.elite?[5,25,100]:[25,100,400]); const n=T[got]; if(n===undefined||kills<n) return null;
    return {n:n,idx:got,gold:Math.round((10+d.lvl*6)*(got+1)*(d.boss?4:(d.elite?2:1))),exp:Math.round(d.exp*(got+1)*3)}; }
  claimBestiary(tpl,ms){ if(netSrv()) return; const e=ext(); e.bm[tpl]=ms.idx+1; S.hero.gold+=ms.gold; gainExp(ms.exp); toast('Nagroda bestiariusza: +'+ms.gold+' zł, +'+ms.exp+' EXP'); save(); renderTopHud(); renderBestiary(); this.checkAch(); }
  renderAch(){
    const box=document.getElementById('ach-body'); const e=ext(), dq=this.ensureDaily(); if(!e.ach) e.ach={};
    let html='<div class="nm" style="margin:6px 0">Zadania dzienne <span class="small">(odnawiają się o północy; nagrody tylko offline)</span></div>';
    dq.q.forEach((q,i)=>{ const done=q.prog>=q.need; html+='<div class="itemrow"><span>'+this.dailyText(q)+' <span class="small">('+Math.min(q.prog,q.need)+'/'+q.need+')</span><br><span class="small">Nagroda: '+q.exp+' EXP, '+q.gold+' zł, '+q.n+' '+({scrap:'złomu',essence:'esencji',crystal:'kryształ.'})[q.mat]+'</span></span>'+(q.claimed?'<b class="small" style="color:#7fe08a">Odebrano</b>':'<button data-dq="'+i+'" style="padding:6px 10px;font-size:.76em" '+((!done||netSrv())?'disabled':'')+'>Odbierz</button>')+'</div>'; });
    const got=ACHS.filter(a=>e.ach[a.id]).length;
    html+='<div class="nm" style="margin:12px 0 6px">Osiągnięcia ('+got+'/'+ACHS.length+')</div>';
    ACHS.forEach(a=>{ const ok=!!e.ach[a.id]; let cur=0; try{ cur=a.cur(); }catch(x){} html+='<div class="itemrow" style="opacity:'+(ok?1:.75)+'"><span><b style="color:'+(ok?'#7fe08a':'#e8e2d6')+'">'+(ok?'✔ ':'')+a.name+'</b> <span class="small">— '+a.desc+'</span>'+(ok?'':'<br><span class="small">'+Math.min(cur,a.max)+' / '+a.max+'</span>')+'</span><span class="small">'+(a.gold?a.gold+' zł':'')+(a.exp?(a.gold?', ':'')+a.exp+' EXP':'')+'</span></div>'; });
    html+=PARAGON.render();
    box.innerHTML=html;
    PARAGON.bind(box,()=>this.renderAch());
    box.querySelectorAll('button[data-dq]').forEach(b=>b.onclick=()=>{ const q=dq.q[+b.dataset.dq]; if(q.claimed||q.prog<q.need||netSrv()) return; q.claimed=1; S.hero.gold+=q.gold; gainExp(q.exp); mats()[q.mat]+=q.n; toast('Nagroda dzienna odebrana'); save(); renderTopHud(); this.renderAch(); this.checkAch(); });
  }
}
const PROGRESS=new Progress();
// opakowania używane w pozostałych plikach
function ensureDaily(){ return PROGRESS.ensureDaily(); }
function dailyText(q){ return PROGRESS.dailyText(q); }
function dailyOnKill(mr){ return PROGRESS.dailyOnKill(mr); }
function totalKills(){ return PROGRESS.totalKills(); }
function bossKills(){ return PROGRESS.bossKills(); }
function eliteKills(){ return PROGRESS.eliteKills(); }
function doneQuests(){ return PROGRESS.doneQuests(); }
function checkAch(){ return PROGRESS.checkAch(); }
function bestiaryMilestone(tpl,kills){ return PROGRESS.bestiaryMilestone(tpl,kills); }
function claimBestiary(tpl,ms){ return PROGRESS.claimBestiary(tpl,ms); }
function renderAch(){ return PROGRESS.renderAch(); }

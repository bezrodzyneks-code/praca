/* ============================================================
   INTERFEJS UMIEJĘTNOŚCI (klasa SkillUI): ikony, pasek umiejętności z rangami, HUD walki, księga umiejętności.
   Tabele danych (SKILL_DEFS, SKILL_FN, SPECS) leżą w 16-action-combat.js i hero.js. Stare funkcje globalne zostają jako cienkie opakowania.
   ============================================================ */
class SkillUI {
  skillIconURL(id){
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
  rankPipsHTML(){ return '<i></i><i></i><i></i><i></i><i></i><i></i><i></i>'; }
  setPips(el,rank){ const key=el.id+':'+rank; if(_skCache[key]) return; _skCache[key]=1; el.querySelectorAll('.rk i').forEach((p,i)=>{ p.className=i<rank?'on':''; }); }
  setupSkillbar(){
    if(!S||!S.hero) return; const list=activeDefs();
    list.forEach((d,i)=>{
      const el=document.getElementById('sk'+i); if(!el) return;
      el.querySelector('img').src=this.skillIconURL(d.id); el.querySelector('.rk').innerHTML=this.rankPipsHTML();
      el.onclick=()=>useSkill(i);
      const tb=document.getElementById('btn-touch-s'+i); if(tb){ tb.innerHTML='<img src="'+this.skillIconURL(d.id)+'"><span>'+(i+1)+'</span>'; }
    });
    const d=document.getElementById('skD'); if(d){ d.querySelector('img').src=this.skillIconURL('dodge'); d.title='Unik [Shift] — krótki dash z nietykalnością, odnowienie 1,1 s'; d.onclick=()=>playerDodge(); }
    const tbd=document.getElementById('btn-touch-dodge'); if(tbd) tbd.innerHTML='<img src="'+this.skillIconURL('dodge')+'">';
    const p=document.getElementById('skP'); if(p){ p.querySelector('img').src=itemIcon({slot:'consumable',rarity:'potion',heal:30}); p.title='Szybka mikstura [H]'; p.onclick=()=>quickPotion(); }
    _skCache={};
  }
  setCdOverlay(id,frac){
    const el=document.getElementById(id); if(!el) return; const cdo=el.querySelector('.cdo'); if(!cdo) return;
    const v=frac>0?('conic-gradient(rgba(0,0,0,.74) '+Math.round(frac*360)+'deg,transparent 0)'):'none';
    if(_skCache[id]!==v){ _skCache[id]=v; cdo.style.background=v; }
  }
  updateCombatHud(){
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
        this.setCdOverlay('sk'+i,fr); this.setPips(el,r);
        el.classList.toggle('locked',r<1); el.classList.toggle('nomp',!!p&&S.hero.mp<p.mp);
        const mpc=el.querySelector('.mpc'); const txt=p?String(p.mp):''; if(mpc.textContent!==txt) mpc.textContent=txt;
        const ttl=d.name+' [Rang '+r+'/7] — '+(p?(p.mp+' MP, odnowienie '+f1(p.cd)+' s\n'+d.desc(p,r)):'nienauczona (otwórz księgę umiejętności [K])');
        if(el.title!==ttl) el.title=ttl;
        const tb=document.getElementById('btn-touch-s'+i); if(tb) tb.style.opacity=(r<1||fr>0||(p&&S.hero.mp<p.mp))?.4:1;
      });
      this.setCdOverlay('skD',player.cd.dodge>0?player.cd.dodge/player.cdMax.dodge:0);
      this.setCdOverlay('skP',player.cd.potion>0?player.cd.potion/player.cdMax.potion:0);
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
  renderSkills(){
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
        card.innerHTML='<img src="'+this.skillIconURL(d.id)+'"><div class="skinfo"><div class="nm">'+d.name+slotKey+'</div><div class="rkbar">'+[1,2,3,4,5,6,7].map(i=>'<i class="'+(i<=r?'on':'')+'"></i>').join('')+'</div><div class="small">'+(locked?('Wymaga poziomu '+d.req):('Ranga '+r+'/7'))+'</div></div>';
        const plus=document.createElement('button'); plus.className='skplus'; plus.textContent='+'; plus.disabled=locked||r>=7||pts<1; plus.title='Wydaj punkt umiejętności';
        plus.onclick=(e)=>{ e.stopPropagation(); skSel=d.id; if(learnSkill(d.id)){ this.setupSkillbar(); } this.renderSkills(); };
        card.appendChild(plus);
        card.onclick=()=>{ skSel=d.id; this.renderSkills(); };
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
}
const SKILLUI=new SkillUI();
// opakowania używane w pozostałych plikach
function skillIconURL(id){ return SKILLUI.skillIconURL(id); }
function rankPipsHTML(){ return SKILLUI.rankPipsHTML(); }
function setPips(el,rank){ return SKILLUI.setPips(el,rank); }
function setupSkillbar(){ return SKILLUI.setupSkillbar(); }
function setCdOverlay(id,frac){ return SKILLUI.setCdOverlay(id,frac); }
function updateCombatHud(){ return SKILLUI.updateCombatHud(); }
function renderSkills(){ return SKILLUI.renderSkills(); }

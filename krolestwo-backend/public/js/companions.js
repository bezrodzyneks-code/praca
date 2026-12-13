/* ============================================================
   TOWARZYSZE I WIERZCHOWCE (Stajenny w miastach). Stan w S.hero.ext: pets, pet (aktywny), mounts, mount (wybrany).
   Klasy: CompanionSystem (towarzysz u boku gracza), MountSystem (wierzchowiec), Stable (okno Stajennego).
   Towarzysz walczy tylko offline (online obrażenia przyznaje serwer); wierzchowiec przyspiesza ruch i znika przy walce.
   ============================================================ */
const PETS={
  wolfpup:{name:'Wilczek',lvl:1,price:400,mul:.30,cd:1.0,desc:'Wierny wilczek: gryzie wrogów (30% twojego ataku co sekundę).',art:{draw:drawBeast,bodyColor:'#9a9ea8',accent:'#3a3d46',scale:.78}},
  spiderling:{name:'Pająk Cienia',lvl:12,price:2500,mul:.42,cd:.9,desc:'Jadowity pomocnik: 42% ataku co 0,9 s.',art:{draw:drawSpider,bodyColor:'#4a2a6a',accent:'#1a0e28',accent2:'#ff6aff',scale:.62}},
  wisp:{name:'Błędny Ognik',lvl:22,price:8000,mul:.26,cd:1.1,heal:.015,desc:'Duch-opiekun: 26% ataku i leczy 1,5% maks. HP co 4 s.',art:{draw:drawGhost,accent2:'#9ff0ff',scale:.62}},
  drakeling:{name:'Smoczek',lvl:35,price:25000,mul:.72,cd:1.3,desc:'Młody smok: potężne ugryzienia (72% ataku co 1,3 s).',art:{draw:drawDragonish,bodyColor:'#c8582a',accent:'#4a1a0a',accent2:'#ffd060',scale:.5}},
};
const MOUNTS={
  horse:{name:'Gniady Rumak',lvl:5,price:700,ms:.30,desc:'+30% szybkości ruchu.',art:{draw:drawBeast,bodyColor:'#8a5a32',accent:'#3a2412',scale:1.35}},
  warg:{name:'Wilczy Rumak',lvl:20,price:5500,ms:.45,desc:'+45% szybkości ruchu.',art:{draw:drawBeast,bodyColor:'#3a3a48',accent:'#12121a',scale:1.45}},
  ashhound:{name:'Popielny Ogar',lvl:35,price:20000,ms:.58,desc:'+58% szybkości ruchu.',art:{draw:drawBeast,bodyColor:'#a8402a',accent:'#2a0e08',scale:1.55}},
};

class CompanionSystem {
  constructor(){ this.state=null; }
  get active(){ return !!this.state; }
  get y(){ return this.state.y; }
  reset(){ this.state=null; }
  hit(m,dmg){
    m.curHp-=dmg; m.hitFlashT=.2; addFloater(m.x,m.y-.8,String(dmg),'#9fe8a0',false); fxHit(m.x*TILE+16,m.y*TILE+10,'#9fe8a0',6,m.def.kind);
    if(m.state==='idle'||m.state==='patrol'||m.state==='return') aggro(m); if(m.curHp<=0) killMonster(m);
  }
  free(x,y){ const d=world.def; return tileWalkable(d,x,y)&&!isBlockedByObject(d,x,y); }
  update(dt){
    const id=(S.hero.ext||{}).pet, def=PETS[id];
    if(!def||netSrv()||player.dead){ this.state=null; return; }
    let P=this.state;
    if(!P||P.id!==id||P.map!==world.currentId){ P=this.state={id:id,map:world.currentId,x:player.x-1,y:player.y,cd:1,dir:'down',moving:false,heal:4}; }
    let tgt=null, bd=7; world.monsters.forEach(m=>{ if(m.dead||(m.nightOnly&&!isNight())) return; if(!(m.state==='chase'||m.state==='windup'||m.state==='recover')) return;
      const dp=Math.hypot(m.x-player.x,m.y-player.y); if(dp<bd){ bd=dp; tgt=m; } });
    let gx,gy; if(tgt){ const a=Math.atan2(tgt.y-P.y,tgt.x-P.x); gx=tgt.x-Math.cos(a)*1.0; gy=tgt.y-Math.sin(a)*1.0; } else { const v=dirVec(player.dir); gx=player.x-v[0]*1.2+0.4; gy=player.y-v[1]*1.2+0.4; }
    const dx=gx-P.x, dy=gy-P.y, dist=Math.hypot(dx,dy);
    if(Math.hypot(player.x-P.x,player.y-P.y)>12){ P.x=player.x; P.y=player.y; }
    P.moving=dist>0.25;
    if(P.moving){ const sp=Math.min(dist,(tgt?6.5:5.2)*dt), nx=P.x+dx/dist*sp, ny=P.y+dy/dist*sp;
      if(this.free(Math.round(nx),Math.round(P.y))) P.x=nx; if(this.free(Math.round(P.x),Math.round(ny))) P.y=ny;
      if(Math.abs(dx)>Math.abs(dy)) P.dir=dx>0?'right':'left'; else P.dir=dy>0?'down':'up'; }
    P.cd-=dt;
    if(tgt&&P.cd<=0&&Math.hypot(tgt.x-P.x,tgt.y-P.y)<1.5){ P.cd=def.cd; this.hit(tgt,Math.max(1,Math.round(S.hero.atk*def.mul*(0.9+Math.random()*0.25)))); }
    if(def.heal){ P.heal-=dt; if(P.heal<=0){ P.heal=4; if(S.hero.hp<S.hero.maxHp) healPlayer(S.hero.maxHp*def.heal); } }
  }
  draw(){
    const P=this.state; if(!P) return; const def=PETS[P.id]; if(!def) return; const z=camera.zoom, t=performance.now(), sp=worldToScreen(P.x*TILE+TILE/2,P.y*TILE+TILE);
    const frame=P.moving?frameForAnim(t/1000,7):0, fy=sp.y+(P.id==='wisp'?Math.sin(t/300)*3*z-6*z:0);
    def.art.draw(ctx,sp.x,fy,{...def.art,dir:P.dir,frame,scale:def.art.scale*z*1.15,t});
  }
}

class MountSystem {
  current(){ const id=(S&&S.hero&&S.hero.ext||{}).mount; return MOUNTS[id]||null; }
  dismount(quiet){ if(player&&player.mounted){ player.mounted=false; if(!quiet) toast('Zsiadasz z wierzchowca.'); } }
  toggle(){
    if(!canAct()) return; if(player.mounted){ this.dismount(); return; }
    const m=this.current(); if(!m){ toast('Nie masz wierzchowca — kup go u Stajennego w mieście.'); return; }
    if(player.combatT>0){ toast('Nie możesz dosiąść wierzchowca podczas walki.'); return; }
    player.mounted=true; toast('Dosiadasz: '+m.name+' ('+m.desc+')');
  }
}

class Stable {
  constructor(companions,mounts){ this.companions=companions; this.mounts=mounts; }
  open(npc){
    const opts=document.getElementById('dlg-opts'); opts.innerHTML=''; const H=S.hero, e=ext(); if(!e.pets) e.pets={}; if(!e.mounts) e.mounts={};
    const add=(txt,fn,dis)=>{ const b=document.createElement('button'); b.textContent=txt; b.disabled=!!dis; b.onclick=fn; opts.appendChild(b); };
    const again=()=>this.open(npc), self=this;
    let html='<p>Wierzchowce skracają podróże (klawisz <b>M</b> — dosiądź lub zsiądź; walka zrzuca z siodła). Towarzysze walczą u twego boku'+(netSrv()?' <span class="small">(tylko w grze offline)</span>':'')+'.</p>';
    Object.keys(MOUNTS).forEach(id=>{ const d=MOUNTS[id], own=!!e.mounts[id], sel=e.mount===id; html+='<p class="small"><b>'+d.name+'</b> (poz. '+d.lvl+') — '+d.desc+(own?'':' Cena: '+d.price+' zł')+'</p>';
      if(own) add(sel?'✔ Wybrany: '+d.name:'Wybierz: '+d.name,()=>{ e.mount=id; self.mounts.dismount(true); save(); again(); },sel);
      else add('Kup: '+d.name+' — '+d.price+' zł',()=>{ if(H.lvl<d.lvl){ toast('Wymagany poziom '+d.lvl+'.'); return; } if(H.gold<d.price){ toast('Za mało złota.'); return; } H.gold-=d.price; e.mounts[id]=1; e.mount=id; toast('Kupiono: '+d.name); save(); renderTopHud(); again(); },H.gold<d.price||H.lvl<d.lvl); });
    Object.keys(PETS).forEach(id=>{ const d=PETS[id], own=!!e.pets[id], act=e.pet===id; html+='<p class="small"><b>'+d.name+'</b> (poz. '+d.lvl+') — '+d.desc+(own?'':' Cena: '+d.price+' zł')+'</p>';
      if(own) add(act?'✔ Przy tobie: '+d.name+' (odwołaj)':'Przywołaj: '+d.name,()=>{ e.pet=act?null:id; self.companions.reset(); save(); again(); });
      else add('Kup: '+d.name+' — '+d.price+' zł',()=>{ if(H.lvl<d.lvl){ toast('Wymagany poziom '+d.lvl+'.'); return; } if(H.gold<d.price){ toast('Za mało złota.'); return; } H.gold-=d.price; e.pets[id]=1; e.pet=id; self.companions.reset(); toast('Kupiono: '+d.name); save(); renderTopHud(); again(); },H.gold<d.price||H.lvl<d.lvl); });
    document.getElementById('dlg-lines').innerHTML=html;
    add('Zamknij',()=>closeModal('modal-dialog'));
  }
}

const COMPANION=new CompanionSystem(), MOUNT=new MountSystem(), STABLE=new Stable(COMPANION,MOUNT);
// opakowania używane w pozostałych plikach
function updatePet(dt){ COMPANION.update(dt); }
function curMount(){ return MOUNT.current(); }
function dismount(quiet){ MOUNT.dismount(quiet); }
function toggleMount(){ MOUNT.toggle(); }
function openStableDialog(npc){ STABLE.open(npc); }
CITY_IDS.forEach(cid=>{ const def=WORLD_MAPS[cid]; const s=freeSpotNear(def,9,13); def.npcs.push({id:'st_'+cid, name:'Stajenny', x:s.x,y:s.y, role:'stable', color:'#7a5a2a', lines:['Konie, wilki i inne zwierzaki — każdy znajdzie towarzysza.'], stable:true}); });

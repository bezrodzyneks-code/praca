/* ============================================================
   DŹWIĘK (klasa AudioEngine): efekty i muzyka generowane na bieżąco przez WebAudio, bez plików audio.
   Głośność: S.settings.sfx / S.settings.music (0..1). Zewnętrzne funkcje sfx(), sndInit(), sndVol() zostają jako cienkie opakowania.
   ============================================================ */
class AudioEngine {
  // skala (półtony od A2), tempo (s/nuta), barwa, oktawa, głośność
  static THEMES = {
    town:{sc:[0,2,4,7,9],bpm:2.4,wave:'triangle',oct:1,vol:.5},
    forest:{sc:[0,3,5,7,10],bpm:2.8,wave:'sine',oct:1,vol:.5},
    cemetery:{sc:[0,1,5,7,8],bpm:3.4,wave:'sine',oct:0,vol:.55},
    dungeon:{sc:[0,1,3,6,7],bpm:3.0,wave:'sawtooth',oct:0,vol:.28},
    desert:{sc:[0,1,4,5,7,8],bpm:2.6,wave:'triangle',oct:1,vol:.5},
    snow:{sc:[0,2,3,7,9],bpm:3.2,wave:'sine',oct:2,vol:.45},
    fire:{sc:[0,1,4,5,8],bpm:2.2,wave:'sawtooth',oct:0,vol:.26},
    swamp:{sc:[0,2,3,6,8],bpm:3.2,wave:'sine',oct:0,vol:.5}
  };
  constructor(){ this.ctx=null; this.master=null; this.musicGain=null; this.timer=0; this.step=0; this.last={}; }
  settings(){ return (typeof S!=='undefined'&&S&&S.settings)?S.settings:{}; }
  init(){
    if(this.ctx) return this.ctx.state!=='closed';
    try{ const C=window.AudioContext||window.webkitAudioContext; if(!C) return false; this.ctx=new C(); this.master=this.ctx.createGain(); this.master.connect(this.ctx.destination);
      this.musicGain=this.ctx.createGain(); this.musicGain.connect(this.master); this.applyVolume(); }catch(e){ return false; }
    return true;
  }
  applyVolume(){ if(!this.ctx) return; const s=this.settings(); this.master.gain.value=(s.sfx===undefined?.6:s.sfx); this.musicGain.gain.value=(s.music===undefined?.35:s.music)*.5; }
  tone(f,t0,dur,type,vol,dest,slide){
    const c=this.ctx, o=c.createOscillator(), g=c.createGain(); o.type=type; o.frequency.setValueAtTime(f,t0); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t0+dur);
    g.gain.setValueAtTime(0.0001,t0); g.gain.exponentialRampToValueAtTime(vol,t0+0.012); g.gain.exponentialRampToValueAtTime(0.0001,t0+dur); o.connect(g); g.connect(dest||this.master); o.start(t0); o.stop(t0+dur+0.05);
  }
  noise(t0,dur,vol,freq){
    const c=this.ctx, n=Math.floor(c.sampleRate*dur), b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n);
    const s=c.createBufferSource(); s.buffer=b; const f=c.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq||1800; const g=c.createGain(); g.gain.value=vol; s.connect(f); f.connect(g); g.connect(this.master); s.start(t0);
  }
  sfx(name){
    if(!this.ctx||this.ctx.state==='closed') return; if(this.settings().sfx===0) return;
    const now=performance.now(); if(this.last[name]&&now-this.last[name]<60) return; this.last[name]=now; if(this.ctx.state==='suspended') this.ctx.resume();
    const t=this.ctx.currentTime, tone=(...a)=>this.tone(...a), noise=(...a)=>this.noise(...a);
    switch(name){
      case 'swing': noise(t,.12,.25,2600); break;
      case 'hit': noise(t,.08,.4,1200); tone(150,t,.09,'square',.18,null,70); break;
      case 'crit': noise(t,.12,.5,2000); tone(420,t,.14,'square',.2,null,160); break;
      case 'hurt': tone(200,t,.18,'sawtooth',.25,null,80); break;
      case 'kill': tone(330,t,.08,'triangle',.22); tone(220,t+.07,.14,'triangle',.22); break;
      case 'loot': tone(880,t,.08,'sine',.2); tone(1320,t+.07,.12,'sine',.2); break;
      case 'gold': tone(1200,t,.05,'square',.1); tone(1600,t+.05,.08,'square',.1); break;
      case 'level': [523,659,784,1047].forEach((f,i)=>tone(f,t+i*.11,.3,'triangle',.28)); break;
      case 'skill': tone(300,t,.25,'sawtooth',.16,null,900); noise(t,.18,.2,3200); break;
      case 'click': tone(700,t,.04,'square',.08); break;
      case 'ach': [660,880,1100].forEach((f,i)=>tone(f,t+i*.09,.25,'sine',.25)); break;
      case 'boss': tone(90,t,.9,'sawtooth',.3,null,45); break;
    }
  }
  musicTick(){
    if(!this.ctx||this.ctx.state!=='running'||typeof S==='undefined'||!S||!S.hero||!gameRunning) return; if(this.settings().music===0) return;
    const T=AudioEngine.THEMES, key=(world&&world.def&&world.def.ambient)||'town', th=T[key]||T.forest;
    const danger=world&&world.monsters&&world.monsters.some(m=>!m.dead&&(m.state==='chase'||m.state==='windup'));
    const t=this.ctx.currentTime+.05, base=110*Math.pow(2,th.oct)*0.5, n=th.sc[Math.floor(Math.random()*th.sc.length)], f=base*Math.pow(2,n/12), mg=this.musicGain;
    this.tone(f,t,th.bpm*1.6,th.wave,th.vol*.5,mg);
    if(this.step%4===0) this.tone(f/2,t,th.bpm*3.2,'sine',th.vol*.6,mg);
    if(Math.random()<.45) this.tone(f*Math.pow(2,th.sc[Math.floor(Math.random()*th.sc.length)]/12)*2,t+th.bpm*.5,th.bpm*1.2,'sine',th.vol*.25,mg);
    if(danger){ this.tone(f/2,t,.2,'square',th.vol*.25,mg); this.tone(f/2,t+.3,.2,'square',th.vol*.25,mg); }
    this.step++;
  }
  startMusic(){ if(this.timer) return; this.musicTick(); this.timer=setInterval(()=>this.musicTick(),1100); }
  // odblokowanie dźwięku po pierwszym geście użytkownika (wymóg przeglądarek)
  unlockOnGesture(){ ['pointerdown','keydown'].forEach(ev=>window.addEventListener(ev,()=>{ if(this.init()){ if(this.ctx.state==='suspended') this.ctx.resume(); this.startMusic(); } },{passive:true})); }
}
const AUDIO=new AudioEngine(); AUDIO.unlockOnGesture();
function sfx(name){ AUDIO.sfx(name); }
function sndInit(){ return AUDIO.init(); }
function sndVol(){ AUDIO.applyVolume(); }

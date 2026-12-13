/* ---------------- CEMETERY (lvl 6-10) ---------------- */
(function(){
  const w=28,h=20;
  const ground=makeGround(w,h,'grass2');
  pathLine(ground,14,19,14,0,'gravepath',3);
  fillRect(ground,10,8,8,5,'stone');
  pathLine(ground,18,9,27,9,'gravepath',3);
  const objects=[];
  lineBorder(objects,w,h,'fence',[{side:'s',from:13,to:16},{side:'n',from:13,to:16},{side:'e',from:8,to:10}]);
  for(let i=0;i<10;i++) objects.push({x:8+i%2*12+(i%3), y:4+i*1.4|0, type:'wall'});
  scatterObjects(objects,rngFor('cem-graves'),2,2,w-4,h-4,'gravestone',22,(x,y)=>ground[y][x]!=='grass2'&&ground[y][x]!=='grass');
  scatterObjects(objects,rngFor('cem-trees'),1,1,w-2,h-2,'deadtree',9,(x,y)=>ground[y][x]!=='grass2');
  objects.push({x:12,y:9,type:'column'}); objects.push({x:17,y:9,type:'column'});
  objects.push({x:14,y:10,type:'altar'});
  WORLD_MAPS.cemetery={
    id:'cemetery', name:'Cmentarzysko Cieni', levelRange:[6,10], width:w, height:h, ground, objects,
    ambient:'cemetery',
    npcs:[],
    monsterSpawns:[
      {id:'cem_sk1',tpl:'skeleton',x:6,y:6,radius:3},{id:'cem_sk2',tpl:'skeleton',x:21,y:6,radius:3},
      {id:'cem_sk3',tpl:'skeleton',x:6,y:15,radius:3},{id:'cem_sk4',tpl:'skeleton',x:21,y:15,radius:3},
      {id:'cem_gh1',tpl:'ghost',x:16,y:10,radius:4},{id:'cem_gh2',tpl:'ghost',x:4,y:10,radius:3},
    ],
    chests:[{id:'cem_chest1',x:14,y:9,loot:['potion1','ring1']}],
    portals:[
      {x:12,y:19,w:5,h:1,targetMap:'town',spawnX:15,spawnY:4,label:'Miasto'},
      {x:12,y:0,w:5,h:1,targetMap:'ruins',spawnX:14,spawnY:19,label:'Ruiny'},
      {x:27,y:8,w:1,h:3,targetMap:'crypt',spawnX:2,spawnY:9,label:'Krypta Umarłych'},
    ],
    spawn:{x:14,y:14},
  };
})();

/* ---------------- FOREST (lvl 11-15) ---------------- */
(function(){
  const w=32,h=24;
  const ground=makeGround(w,h,'grass2');
  pathLine(ground,31,11,0,11,'dirt',3);
  fillRect(ground,3,3,7,6,'grass'); // clearing patch
  pathLine(ground,15,0,15,10,'dirt',3);
  const objects=[];
  lineBorder(objects,w,h,'tree',[{side:'e',from:9,to:13},{side:'w',from:9,to:13},{side:'n',from:14,to:17}]);
  scatterObjects(objects,rngFor('forest-trees'),1,1,w-2,h-2,'tree',80,(x,y)=>{
    if(ground[y][x]!=='grass2'&&ground[y][x]!=='grass') return true;
    if(y>9&&y<13) return true; // keep the path corridor clear
    return false;
  });
  scatterObjects(objects,rngFor('forest-bush'),1,1,w-2,h-2,'bush',20,(x,y)=>objects.some(o=>o.x===x&&o.y===y));
  WORLD_MAPS.forest={
    id:'forest', name:'Las Cieni', levelRange:[11,15], width:w, height:h, ground, objects,
    ambient:'forest',
    npcs:[],
    monsterSpawns:[
      {id:'for_gob1',tpl:'goblin',x:6,y:6,radius:4},{id:'for_gob2',tpl:'goblin',x:26,y:6,radius:4},
      {id:'for_gob3',tpl:'goblin',x:16,y:18,radius:4},
      {id:'for_wolf1',tpl:'wolf',x:10,y:17,radius:4},{id:'for_wolf2',tpl:'wolf',x:22,y:17,radius:4},
      {id:'for_spider1',tpl:'spider',x:6,y:4,radius:3},{id:'for_spider2',tpl:'spider',x:26,y:20,radius:3},
    ],
    chests:[
      {id:'for_chest1',x:16,y:11,loot:['potion1','sword1']},
      {id:'for_chest2',x:6,y:5,loot:['amulet1'], quest:'q_lostcaravan'},
    ],
    portals:[
      {x:31,y:9,w:1,h:4,targetMap:'town',spawnX:1,spawnY:11,label:'Miasto'},
      {x:0,y:9,w:1,h:4,targetMap:'swamp',spawnX:24,spawnY:11,label:'Bagna'},
      {x:14,y:0,w:4,h:1,targetMap:'grove',spawnX:14,spawnY:19,label:'Przeklęty Gaj'},
    ],
    spawn:{x:29,y:11},
  };
})();

/* ---------------- SWAMP (lvl 16-20) ---------------- */
(function(){
  const w=26,h=20;
  const ground=makeGround(w,h,'mud');
  fillRect(ground,4,4,6,5,'water'); fillRect(ground,16,10,7,6,'water');
  fillRect(ground,2,10,3,3,'water'); fillRect(ground,20,3,4,4,'water');
  pathLine(ground,25,11,10,11,'mud',3);
  pathLine(ground,13,0,13,10,'dirt',3);
  fillRect(ground,9,10,2,3,'bridge');
  const objects=[];
  lineBorder(objects,w,h,'deadtree',[{side:'e',from:9,to:13},{side:'n',from:12,to:14}]);
  scatterObjects(objects,rngFor('swamp-reed'),1,1,w-2,h-2,'reed',26,(x,y)=>ground[y][x]!=='mud');
  scatterObjects(objects,rngFor('swamp-tree'),1,1,w-2,h-2,'deadtree',14,(x,y)=>ground[y][x]!=='mud'||objects.some(o=>o.x===x&&o.y===y));
  WORLD_MAPS.swamp={
    id:'swamp', name:'Zapomniane Bagna', levelRange:[16,20], width:w, height:h, ground, objects,
    ambient:'swamp',
    npcs:[{id:'wiedzma', name:'Wiedźma Bagien', x:15,y:15, role:'alchemist', color:'#3a5a2c',
      lines:['Bagna kryją więcej sekretów niż śmierć.'], shop:['potion1','potion2','ring2']}],
    monsterSpawns:[
      {id:'sw_sp1',tpl:'bogspider',x:6,y:3,radius:3},{id:'sw_sp2',tpl:'bogspider',x:19,y:6,radius:3},
      {id:'sw_wr1',tpl:'bogwraith',x:6,y:15,radius:3},{id:'sw_wr2',tpl:'bogwraith',x:19,y:17,radius:3},
    ],
    chests:[{id:'sw_chest1',x:11,y:10,loot:['potion2','armor2']}],
    portals:[{x:25,y:9,w:1,h:4,targetMap:'forest',spawnX:1,spawnY:11,label:'Las Cieni'},
      {x:12,y:0,w:3,h:1,targetMap:'witchhut',spawnX:7,spawnY:9,label:'Chata Wiedźmy'}],
    spawn:{x:23,y:11},
  };
})();

/* ---------------- RUINS (lvl 21-25) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'stone');
  pathLine(ground,14,21,14,0,'path',4);
  fillRect(ground,8,8,14,8,'dirt');
  pathLine(ground,14,11,29,11,'path',3);
  const objects=[];
  for(let i=0;i<6;i++) objects.push({x:9+i*2,y:8,type:'column'});
  for(let i=0;i<6;i++) objects.push({x:9+i*2,y:15,type:'column'});
  scatterObjects(objects,rngFor('ruins-wall'),1,1,w-2,h-2,'wall',24,(x,y)=>ground[y][x]!=='stone'||(x>6&&x<24&&y>6&&y<17));
  scatterObjects(objects,rngFor('ruins-rock'),1,1,w-2,h-2,'rock',10,(x,y)=>objects.some(o=>o.x===x&&o.y===y));
  objects.push({x:14,y:11,type:'statue'});
  for(let i=objects.length-1;i>=0;i--){ if(objects[i].x<=3&&objects[i].y>=8&&objects[i].y<=13) objects.splice(i,1); }
  WORLD_MAPS.ruins={
    id:'ruins', name:'Zapomniane Ruiny', levelRange:[21,25], width:w, height:h, ground, objects,
    ambient:'ruins',
    npcs:[],
    monsterSpawns:[
      {id:'ru_sk1',tpl:'ancientsk',x:6,y:5,radius:3},{id:'ru_sk2',tpl:'ancientsk',x:23,y:5,radius:3},
      {id:'ru_sk3',tpl:'ancientsk',x:14,y:18,radius:3},
      {id:'ru_orc1',tpl:'orcruin',x:6,y:17,radius:3},{id:'ru_orc2',tpl:'orcruin',x:23,y:17,radius:3},
      {id:'ru_orc3',tpl:'orcruin',x:14,y:4,radius:3},
    ],
    chests:[{id:'ru_chest1',x:10,y:11,loot:['sword2']},{id:'ru_chest2',x:18,y:11,loot:['armor2']}],
    portals:[
      {x:12,y:21,w:5,h:1,targetMap:'cemetery',spawnX:14,spawnY:1,label:'Cmentarzysko'},
      {x:12,y:0,w:5,h:1,targetMap:'mountains',spawnX:14,spawnY:19,label:'Góry'},
      {x:29,y:10,w:1,h:3,targetMap:'mine',spawnX:2,spawnY:10,label:'Opuszczona Kopalnia'},
      {x:0,y:9,w:1,h:4,targetMap:'dunes',spawnX:28,spawnY:11,label:'Wydmy Skorpionów'},
    ],
    spawn:{x:14,y:14},
  };
})();

/* ---------------- MOUNTAINS (lvl 26-30) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'stone');
  fillRect(ground,0,0,w,7,'snow');
  pathLine(ground,14,21,14,0,'dirt',3);
  pathLine(ground,14,11,29,11,'dirt',3);
  const objects=[];
  scatterObjects(objects,rngFor('mtn-rock'),1,1,w-2,h-2,'rock',36,(x,y)=>Math.abs(x-14)<2&&y>0||Math.abs(y-11)<2&&x>13);
  for(let i=objects.length-1;i>=0;i--){ if(objects[i].x<=3&&objects[i].y>=8&&objects[i].y<=13) objects.splice(i,1); }
  WORLD_MAPS.mountains={
    id:'mountains', name:'Mroźne Szczyty', levelRange:[26,30], width:w, height:h, ground, objects,
    ambient:'mountains',
    npcs:[],
    monsterSpawns:[
      {id:'mt_wolf1',tpl:'frostwolf',x:6,y:4,radius:3},{id:'mt_wolf2',tpl:'frostwolf',x:23,y:4,radius:3},
      {id:'mt_orc1',tpl:'mountorc',x:6,y:17,radius:3},{id:'mt_orc2',tpl:'mountorc',x:23,y:17,radius:3},
      {id:'mt_orc3',tpl:'mountorc',x:14,y:18,radius:3},
    ],
    chests:[{id:'mt_chest1',x:20,y:8,loot:['cloak1']}],
    portals:[
      {x:12,y:21,w:5,h:1,targetMap:'ruins',spawnX:14,spawnY:1,label:'Ruiny'},
      {x:12,y:0,w:5,h:1,targetMap:'demonlands',spawnX:14,spawnY:19,label:'Ziemie Demonów'},
      {x:29,y:9,w:1,h:4,targetMap:'cave',spawnX:1,spawnY:8,label:'Jaskinia'},
      {x:0,y:9,w:1,h:4,targetMap:'icecitadel',spawnX:24,spawnY:10,label:'Lodowa Cytadela'},
    ],
    spawn:{x:14,y:14},
  };
})();

/* ---------------- CAVE (lvl 31-35, dead-end) ---------------- */
(function(){
  const w=22,h=16;
  const ground=makeGround(w,h,'cave');
  const objects=[];
  lineBorder(objects,w,h,'rock',[{side:'w',from:6,to:9}]);
  scatterObjects(objects,rngFor('cave-rock'),1,1,w-2,h-2,'rock',18,()=>false);
  objects.push({x:3,y:7,type:'torch'}); objects.push({x:18,y:7,type:'torch'});
  WORLD_MAPS.cave={
    id:'cave', name:'Mroczna Jaskinia', levelRange:[31,35], width:w, height:h, ground, objects,
    ambient:'cave',
    npcs:[],
    monsterSpawns:[
      {id:'cv_sp1',tpl:'cavespider',x:8,y:5,radius:3},{id:'cv_sp2',tpl:'cavespider',x:14,y:11,radius:3},
      {id:'cv_wy1',tpl:'wyrmling',x:17,y:8,radius:2},
    ],
    chests:[{id:'cv_chest1',x:18,y:3,loot:['blade1','ring2']}],
    portals:[{x:0,y:6,w:1,h:4,targetMap:'mountains',spawnX:28,spawnY:11,label:'Góry'}],
    spawn:{x:2,y:8},
  };
})();

/* ---------------- DEMONLANDS (lvl 36-40) ---------------- */
(function(){
  const w=28,h=20;
  const ground=makeGround(w,h,'ash');
  fillRect(ground,4,4,6,4,'lava'); fillRect(ground,18,12,6,4,'lava'); fillRect(ground,2,14,4,3,'lava');
  pathLine(ground,14,19,14,0,'ash',4);
  const objects=[];
  scatterObjects(objects,rngFor('dl-rock'),1,1,w-2,h-2,'rock',18,(x,y)=>ground[y][x]==='lava');
  objects.push({x:14,y:9,type:'altar'}); objects.push({x:10,y:9,type:'crystal'}); objects.push({x:18,y:9,type:'crystal'});
  for(let i=objects.length-1;i>=0;i--){ if(objects[i].x>=24&&objects[i].y>=7&&objects[i].y<=12) objects.splice(i,1); }
  WORLD_MAPS.demonlands={
    id:'demonlands', name:'Ziemie Demonów', levelRange:[36,40], width:w, height:h, ground, objects,
    ambient:'demonlands',
    npcs:[],
    monsterSpawns:[
      {id:'dl_d1',tpl:'demonlesser',x:6,y:10,radius:3},{id:'dl_d2',tpl:'demonlesser',x:21,y:6,radius:3},
      {id:'dl_d3',tpl:'demonlesser',x:14,y:16,radius:3},
      {id:'dl_dg1',tpl:'demongreat',x:14,y:5,radius:2},
    ],
    chests:[{id:'dl_chest1',x:6,y:14,loot:['ring2','potion2']}],
    portals:[
      {x:12,y:19,w:5,h:1,targetMap:'mountains',spawnX:14,spawnY:1,label:'Góry'},
      {x:12,y:0,w:5,h:1,targetMap:'fortress',spawnX:14,spawnY:19,label:'Twierdza Cieni'},
      {x:27,y:8,w:1,h:4,targetMap:'forge',spawnX:1,spawnY:10,label:'Wulkaniczne Kuźnie'},
    ],
    spawn:{x:14,y:14},
  };
})();

/* ---------------- FORTRESS + THRONE ROOM (lvl 41-50, boss) ---------------- */
(function(){
  const w=26,h=22;
  const ground=makeGround(w,h,'floor');
  pathLine(ground,14,21,14,0,'stone',4);
  fillRect(ground,8,1,10,7,'stone'); // throne room floor
  const objects=[];
  for(let x=6;x<20;x++){ if(x<12||x>16){ objects.push({x,y:1,type:'wall'}); } }
  objects.push({x:12,y:1,type:'gate'});
  objects.push({x:9,y:3,type:'column'}); objects.push({x:16,y:3,type:'column'});
  objects.push({x:9,y:6,type:'column'}); objects.push({x:16,y:6,type:'column'});
  objects.push({x:14,y:3,type:'statue'});
  scatterObjects(objects,rngFor('fort-torch'),2,10,w-4,h-12,'torch',6,(x,y)=>false);
  WORLD_MAPS.fortress={
    id:'fortress', name:'Twierdza Cieni', levelRange:[41,50], width:w, height:h, ground, objects,
    ambient:'fortress',
    npcs:[],
    monsterSpawns:[
      {id:'ft_orc1',tpl:'fortorc',x:6,y:14,radius:3},{id:'ft_orc2',tpl:'fortorc',x:20,y:14,radius:3},
      {id:'ft_dem1',tpl:'fortdemon',x:14,y:12,radius:3},
      {id:'ft_boss',tpl:'shadowlord',x:14,y:5,radius:0, boss:true},
    ],
    chests:[
      {id:'ft_chest1',x:6,y:18,loot:['blade1']},
      {id:'ft_chest2',x:14,y:2,loot:['ring2','cloak1'], epic:true},
    ],
    portals:[{x:12,y:21,w:5,h:1,targetMap:'demonlands',spawnX:14,spawnY:1,label:'Ziemie Demonów'},
      {x:13,y:0,w:4,h:1,targetMap:'shadowrealm',spawnX:14,spawnY:19,label:'Królestwo Cieni',requiresFlag:'ft_boss'}],
    spawn:{x:14,y:16},
  };
})();

/* ---------------- FARM (lvl 4-8) ---------------- */
(function(){
  const w=32,h=22;
  const ground=makeGround(w,h,'grass');
  pathLine(ground,0,11,31,11,'path',3);
  fillRect(ground,4,3,10,6,'dirt'); fillRect(ground,4,14,10,6,'dirt');
  fillRect(ground,20,0,3,22,'water'); fillRect(ground,20,10,3,3,'bridge');
  const objects=[];
  lineBorder(objects,w,h,'fence',[{side:'w',from:9,to:13}]);
  for(let yy=5;yy<8;yy++) for(let xx=24;xx<28;xx++) objects.push({x:xx,y:yy,type:'woodwall'});
  scatterObjects(objects,rngFor('farm-hay'),4,3,10,6,'haystack',7,()=>false);
  scatterObjects(objects,rngFor('farm-hay2'),4,14,10,6,'haystack',7,()=>false);
  scatterObjects(objects,rngFor('farm-tree'),1,1,w-2,h-2,'tree',10,(x,y)=>ground[y][x]!=='grass'||Math.abs(y-11)<3);
  scatterObjects(objects,rngFor('farm-bush'),1,1,w-2,h-2,'bush',12,(x,y)=>ground[y][x]!=='grass');
  objects.push({x:23,y:9,type:'barrel'},{x:28,y:9,type:'crate'},{x:23,y:8,type:'barrel'});
  objects.push({x:2,y:9,type:'torch'});
  WORLD_MAPS.farm={
    id:'farm', name:'Opuszczone Pola', levelRange:[4,8], width:w, height:h, ground, objects, ambient:'farm',
    npcs:[{id:'rolnik', name:'Rolnik Tobiasz', x:25,y:9, role:'quest', color:'#8a7a2c',
      lines:['Wilki i szczury niszczą moje zbiory. Pomożesz?'], quest:'q_farm'}],
    monsterSpawns:[
      {id:'fm_rat1',tpl:'rat',x:6,y:5,radius:3},{id:'fm_rat2',tpl:'rat',x:10,y:17,radius:3},
      {id:'fm_wolf1',tpl:'wolf',x:16,y:5,radius:3},{id:'fm_wolf2',tpl:'wolf',x:16,y:17,radius:3},
      {id:'fm_gob1',tpl:'goblin',x:28,y:16,radius:3},{id:'fm_gob2',tpl:'goblin',x:28,y:3,radius:3},
    ],
    chests:[{id:'fm_chest1',x:13,y:16,loot:['potion1','helm1']},{id:'fm_chest2',x:29,y:19,loot:['boots1','potion2']}],
    portals:[{x:0,y:9,w:1,h:4,targetMap:'town',spawnX:28,spawnY:11,label:'Miasto'}],
    spawn:{x:2,y:11},
  };
})();

/* ---------------- CRYPT (lvl 8-12) ---------------- */
(function(){
  const w=24,h=18;
  const ground=makeGround(w,h,'gravepath');
  fillRect(ground,9,1,14,16,'stone');
  const objects=[];
  lineBorder(objects,w,h,'wall',[{side:'w',from:8,to:10}]);
  for(let y=1;y<h-1;y++){ if(y<8||y>10) objects.push({x:8,y,type:'wall'}); }
  [[11,3],[14,3],[17,3],[11,14],[14,14],[17,14]].forEach(([x,y])=>objects.push({x,y,type:'sarcophagus'}));
  [[12,6],[12,12],[16,6],[16,12]].forEach(([x,y])=>objects.push({x,y,type:'column'}));
  [[9,7],[9,11],[21,6],[21,12]].forEach(([x,y])=>objects.push({x,y,type:'torch'}));
  objects.push({x:21,y:9,type:'altar'});
  scatterObjects(objects,rngFor('crypt-bones'),9,2,12,14,'rubble',10,()=>false);
  WORLD_MAPS.crypt={
    id:'crypt', name:'Krypta Umarłych', levelRange:[8,12], width:w, height:h, ground, objects, ambient:'crypt', darkness:0.45,
    npcs:[],
    monsterSpawns:[
      {id:'cr_sk1',tpl:'cryptskel',x:11,y:8,radius:2},{id:'cr_sk2',tpl:'cryptskel',x:14,y:10,radius:2},{id:'cr_sk3',tpl:'cryptskel',x:11,y:11,radius:2},
      {id:'cr_gh1',tpl:'cryptghost',x:18,y:5,radius:3},{id:'cr_gh2',tpl:'cryptghost',x:18,y:13,radius:3},
      {id:'cr_lord',tpl:'cryptlord',x:19,y:9,radius:1},
    ],
    chests:[{id:'cr_chest1',x:21,y:3,loot:['ring1','potion2']},{id:'cr_chest2',x:21,y:15,loot:['helm2']}],
    portals:[{x:0,y:8,w:1,h:3,targetMap:'cemetery',spawnX:26,spawnY:9,label:'Cmentarzysko'}],
    spawn:{x:2,y:9},
  };
})();

/* ---------------- CURSED GROVE (lvl 13-17) ---------------- */
(function(){
  const w=28,h=22;
  const ground=makeGround(w,h,'grass2');
  fillRect(ground,3,12,7,6,'mud'); fillRect(ground,18,3,7,6,'mud');
  pathLine(ground,14,21,14,6,'dirt',3);
  const objects=[];
  lineBorder(objects,w,h,'deadtree',[{side:'s',from:12,to:15}]);
  scatterObjects(objects,rngFor('grove-trees'),1,1,w-2,h-2,'deadtree',60,(x,y)=>ground[y][x]==='dirt');
  scatterObjects(objects,rngFor('grove-shroom'),1,1,w-2,h-2,'mushroom',16,()=>false);
  [[6,4],[21,18],[4,9],[24,12]].forEach(([x,y])=>objects.push({x,y,type:'crystal'}));
  objects.push({x:14,y:8,type:'altar'});
  WORLD_MAPS.grove={
    id:'grove', name:'Przeklęty Gaj', levelRange:[13,17], width:w, height:h, ground, objects, ambient:'grove', darkness:0.25,
    npcs:[],
    monsterSpawns:[
      {id:'gr_dr1',tpl:'druid',x:6,y:6,radius:3},{id:'gr_dr2',tpl:'druid',x:21,y:6,radius:3},{id:'gr_dr3',tpl:'druid',x:7,y:14,radius:3},
      {id:'gr_wf1',tpl:'darkwolf',x:21,y:15,radius:3},{id:'gr_wf2',tpl:'darkwolf',x:5,y:18,radius:3},
      {id:'gr_ent',tpl:'ent',x:14,y:4,radius:2},
    ],
    chests:[{id:'gr_chest1',x:4,y:3,loot:['amulet1','potion2']},{id:'gr_chest2',x:23,y:18,loot:['boots2','ring1']}],
    portals:[{x:12,y:21,w:4,h:1,targetMap:'forest',spawnX:15,spawnY:2,label:'Las Cieni'}],
    spawn:{x:14,y:19},
  };
})();

/* ---------------- ABANDONED MINE (lvl 23-27) ---------------- */
(function(){
  const w=30,h=20;
  const ground=makeGround(w,h,'cave');
  pathLine(ground,0,10,29,10,'dirt',3);
  const objects=[];
  lineBorder(objects,w,h,'rock',[{side:'w',from:9,to:11}]);
  scatterObjects(objects,rngFor('mine-rock'),1,1,w-2,h-2,'rock',34,(x,y)=>ground[y][x]==='dirt');
  for(let x=6;x<27;x+=5){ objects.push({x:x,y:7,type:'beam'}); objects.push({x:x,y:13,type:'beam'}); }
  objects.push({x:3,y:7,type:'barrel'},{x:3,y:13,type:'crate'},{x:4,y:13,type:'barrel'});
  [[2,8],[2,12],[14,3],[14,17],[26,8]].forEach(([x,y])=>objects.push({x,y,type:'torch'}));
  WORLD_MAPS.mine={
    id:'mine', name:'Opuszczona Kopalnia', levelRange:[23,27], width:w, height:h, ground, objects, ambient:'mine', darkness:0.4,
    npcs:[{id:'gornik', name:'Górnik Durg', x:4,y:9, role:'merchant', color:'#6a6a72',
      lines:['Orki zajęły sztolnie. Zaopatrzę cię, jeśli je przepędzisz.'], shop:['potion2','boots2','helm2'], quest:'q_mine'}],
    monsterSpawns:[
      {id:'mn_sp1',tpl:'minespider',x:12,y:5,radius:3},{id:'mn_sp2',tpl:'minespider',x:12,y:16,radius:3},{id:'mn_sp3',tpl:'minespider',x:20,y:10,radius:3},
      {id:'mn_or1',tpl:'mineorc',x:16,y:4,radius:3},{id:'mn_or2',tpl:'mineorc',x:16,y:16,radius:3},{id:'mn_or3',tpl:'mineorc',x:24,y:5,radius:3},
      {id:'mn_fore',tpl:'minefore',x:26,y:14,radius:2},
    ],
    chests:[{id:'mn_chest1',x:27,y:3,loot:['sword2','potion2']},{id:'mn_chest2',x:27,y:17,loot:['armor2','boots2']}],
    portals:[{x:0,y:9,w:1,h:3,targetMap:'ruins',spawnX:28,spawnY:11,label:'Ruiny'}],
    spawn:{x:2,y:10},
  };
})();

/* ---------------- WITCH'S HUT (interior, safe) ---------------- */
(function(){
  const w=16,h=12;
  const ground=makeGround(w,h,'floor');
  const objects=[];
  lineBorder(objects,w,h,'woodwall',[{side:'s',from:7,to:8}]);
  objects.push({x:2,y:2,type:'barrel'},{x:3,y:2,type:'barrel'},{x:13,y:2,type:'crate'},{x:8,y:4,type:'cauldron'},{x:2,y:8,type:'altar'},{x:13,y:8,type:'crystal'});
  objects.push({x:5,y:2,type:'torch'},{x:11,y:2,type:'torch'});
  WORLD_MAPS.witchhut={
    id:'witchhut', name:'Chata Wiedźmy', levelRange:[16,20], width:w, height:h, ground, objects, ambient:'hut', darkness:0.3,
    npcs:[{id:'morga', name:'Stara Morga', x:8,y:7, role:'alchemist', color:'#4a2c6a',
      lines:['Duchy bagien nie dają mi spać. Pozbądź się ich, a odwdzięczę się.'], shop:['potion1','potion2','ring2','amulet1'], quest:'q_witch'}],
    monsterSpawns:[],
    chests:[{id:'wh_chest1',x:13,y:5,loot:['cloak1']}],
    portals:[{x:7,y:11,w:2,h:1,targetMap:'swamp',spawnX:13,spawnY:2,label:'Bagna'}],
    spawn:{x:7,y:9},
  };
})();

/* ---------------- SHADOW REALM (lvl 46-50) ---------------- */
(function(){
  const w=28,h=22;
  const ground=makeGround(w,h,'floor');
  fillRect(ground,3,8,5,4,'lava'); fillRect(ground,20,8,5,4,'lava'); fillRect(ground,11,12,6,2,'lava');
  pathLine(ground,14,21,14,0,'stone',4);
  fillRect(ground,9,1,10,7,'stone');
  const objects=[];
  lineBorder(objects,w,h,'rock',[{side:'s',from:12,to:16}]);
  scatterObjects(objects,rngFor('sr-rock'),1,1,w-2,h-2,'rock',16,(x,y)=>ground[y][x]!=='floor');
  [[9,3],[18,3],[9,6],[18,6]].forEach(([x,y])=>objects.push({x,y,type:'column'}));
  [[11,16],[17,16],[6,5],[22,5]].forEach(([x,y])=>objects.push({x,y,type:'crystal'}));
  objects.push({x:14,y:2,type:'altar'},{x:12,y:2,type:'torch'},{x:16,y:2,type:'torch'});
  WORLD_MAPS.shadowrealm={
    id:'shadowrealm', name:'Królestwo Cieni', levelRange:[46,50], width:w, height:h, ground, objects, ambient:'shadowrealm', darkness:0.5,
    npcs:[],
    monsterSpawns:[
      {id:'sr_gh1',tpl:'voidghost',x:6,y:16,radius:3},{id:'sr_gh2',tpl:'voidghost',x:21,y:16,radius:3},{id:'sr_gh3',tpl:'voidghost',x:6,y:4,radius:3},
      {id:'sr_kn1',tpl:'shadowknight',x:10,y:14,radius:3},{id:'sr_kn2',tpl:'shadowknight',x:18,y:14,radius:3},
      {id:'sr_boss',tpl:'voidking',x:14,y:4,radius:0,boss:true},
    ],
    chests:[{id:'sr_chest1',x:4,y:18,loot:['blade1','cloak1'],epic:true},{id:'sr_chest2',x:15,y:2,loot:['ring2','potion2'],epic:true}],
    portals:[{x:12,y:21,w:5,h:1,targetMap:'fortress',spawnX:15,spawnY:2,label:'Twierdza Cieni'}],
    spawn:{x:14,y:19},
  };
})();

/* ---------------- DUNES (lvl 18-22) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'sand');
  pathLine(ground,0,11,29,11,'path',3);
  fillRect(ground,13,2,6,4,'water'); fillRect(ground,12,1,8,6,'grass'); fillRect(ground,13,2,6,4,'water');
  fillRect(ground,20,14,8,6,'stone'); fillRect(ground,2,15,5,4,'dirt');
  const objects=[];
  [[21,15],[26,15],[21,18],[26,18]].forEach(([x,y])=>objects.push({x,y,type:'column'}));
  objects.push({x:23,y:16,type:'statue'}); objects.push({x:7,y:8,type:'torch'});
  scatterObjects(objects,rngFor('dunes-rock'),1,1,w-2,h-2,'rock',16,(x,y)=>Math.abs(y-11)<2||ground[y][x]==='water'||ground[y][x]==='stone'||(x>=12&&x<=20&&y<=7));
  scatterObjects(objects,rngFor('dunes-rubble'),1,1,w-2,h-2,'rubble',14,(x,y)=>Math.abs(y-11)<2||ground[y][x]==='water'||objects.some(o=>o.x===x&&o.y===y));
  [[15,17],[22,6],[8,5],[8,17],[16,9],[26,8],[24,17],[25,3],[4,9],[3,3],[27,19]].forEach(([x,y])=>{ for(let i=objects.length-1;i>=0;i--){ if(objects[i].x===x&&objects[i].y===y&&objects[i].type==='rubble') objects.splice(i,1); } });
  WORLD_MAPS.dunes={
    id:'dunes', name:'Wydmy Skorpionów', levelRange:[18,22], width:w, height:h, ground, objects,
    ambient:'dunes',
    npcs:[{id:'karawaniarz', name:'Karawaniarz Hassan', x:4,y:9, role:'alchemist', color:'#a8742c',
      lines:['Skorpiony rozpędzają moje wielbłądy. Pomóż, a hojnie zapłacę.'], shop:['potion1','potion2','helm2','boots2'], quest:'q_dunes'}],
    monsterSpawns:[
      {id:'du_sc1',tpl:'scorpion',x:8,y:5,radius:3},{id:'du_sc2',tpl:'scorpion',x:8,y:17,radius:3},{id:'du_sc3',tpl:'scorpion',x:15,y:17,radius:3},
      {id:'du_ban1',tpl:'dunebandit',x:22,y:6,radius:3},{id:'du_ban2',tpl:'dunebandit',x:16,y:9,radius:2},
      {id:'du_sw1',tpl:'sandwraith',x:26,y:8,radius:3},
      {id:'du_gol1',tpl:'sandgolem',x:24,y:17,radius:2},
      {id:'du_boss',tpl:'pharaoh',x:25,y:3,radius:0, boss:true},
    ],
    chests:[{id:'du_chest1',x:3,y:3,loot:['helm2','potion2']},{id:'du_chest2',x:27,y:19,loot:['ring2','cloak1'], epic:true}],
    portals:[{x:29,y:9,w:1,h:4,targetMap:'ruins',spawnX:1,spawnY:11,label:'Zapomniane Ruiny'}],
    spawn:{x:27,y:11},
  };
})();

/* ---------------- ICE CITADEL (lvl 28-32) ---------------- */
(function(){
  const w=26,h=22;
  const ground=makeGround(w,h,'snow');
  fillRect(ground,6,2,14,15,'stone'); fillRect(ground,2,15,5,5,'water'); pathLine(ground,25,10,12,10,'stone',3);
  const objects=[];
  for(let x=6;x<20;x++){ if(x<11||x>14) objects.push({x,y:16,type:'wall'}); }
  for(let y=2;y<16;y++){ if(y<8||y>12){ objects.push({x:6,y,type:'wall'}); objects.push({x:19,y,type:'wall'}); } }
  for(let x=6;x<20;x++) objects.push({x,y:2,type:'wall'});
  [[9,5],[16,5],[9,13],[16,13]].forEach(([x,y])=>objects.push({x,y,type:'column'}));
  [[13,6],[13,14]].forEach(([x,y])=>objects.push({x,y,type:'crystal'}));
  [[8,9],[8,11],[18,9],[18,11]].forEach(([x,y])=>objects.push({x,y,type:'torch'}));
  scatterObjects(objects,rngFor('ice-rock'),1,1,w-2,h-2,'rock',14,(x,y)=>(x>=5&&x<=20&&y>=1&&y<=17)||ground[y][x]==='water'||Math.abs(y-10)<2);
  WORLD_MAPS.icecitadel={
    id:'icecitadel', name:'Lodowa Cytadela', levelRange:[28,32], width:w, height:h, ground, objects,
    ambient:'icecitadel', darkness:0.2,
    npcs:[{id:'lowca', name:'Łowca Skarbów Ragnar', x:22,y:12, role:'quest', color:'#6a8aa8',
      lines:['Mróz zamienia dusze w widma. Ktoś musi je rozproszyć.'], quest:'q_ice'}],
    monsterSpawns:[
      {id:'ic_wr1',tpl:'icewraith',x:9,y:7,radius:2},{id:'ic_wr2',tpl:'icewraith',x:16,y:7,radius:2},
      {id:'ic_fg1',tpl:'frostgoblin',x:9,y:14,radius:2},{id:'ic_fg2',tpl:'frostgoblin',x:16,y:14,radius:2},
      {id:'ic_fg3',tpl:'frostgoblin',x:3,y:5,radius:3},
      {id:'ic_yeti',tpl:'yeti',x:13,y:10,radius:2},
      {id:'ic_boss',tpl:'frostqueen',x:13,y:4,radius:0, boss:true},
    ],
    chests:[{id:'ic_chest1',x:22,y:18,loot:['ring2','amulet1']},{id:'ic_chest2',x:13,y:3,loot:['blade1','potion2'], epic:true}],
    portals:[{x:25,y:9,w:1,h:4,targetMap:'mountains',spawnX:1,spawnY:11,label:'Mroźne Szczyty'}],
    spawn:{x:23,y:10},
  };
})();

/* ---------------- FORGE (lvl 38-42) ---------------- */
(function(){
  const w=28,h=20;
  const ground=makeGround(w,h,'ash');
  fillRect(ground,10,0,2,6,'lava'); fillRect(ground,10,14,2,6,'lava'); fillRect(ground,17,6,2,8,'lava'); fillRect(ground,3,2,3,3,'lava'); fillRect(ground,3,15,3,3,'lava');
  pathLine(ground,0,10,27,10,'stone',3); fillRect(ground,20,1,7,6,'stone');
  const objects=[];
  [[22,2],[25,2],[22,5],[25,5]].forEach(([x,y])=>objects.push({x,y,type:'column'}));
  objects.push({x:23,y:3,type:'altar'}); objects.push({x:6,y:8,type:'torch'}); objects.push({x:6,y:12,type:'torch'});
  scatterObjects(objects,rngFor('forge-rock'),1,1,w-2,h-2,'rock',16,(x,y)=>Math.abs(y-10)<2||ground[y][x]==='lava'||(x>=20&&y<=6)||objects.some(o=>o.x===x&&o.y===y));
  WORLD_MAPS.forge={
    id:'forge', name:'Wulkaniczne Kuźnie', levelRange:[38,42], width:w, height:h, ground, objects,
    ambient:'forge',
    npcs:[{id:'kowalognia', name:'Kowal Ognia Brakk', x:3,y:8, role:'blacksmith', color:'#c25a1a',
      lines:['Pan Kuźni zniszczył mój piec. Przynieś mi jego głowę.'], shop:['sword2','armor2','helm2','boots2','blade1','w6_weapon','w6_chest','w6_head','w6_boots'], quest:'q_forge'}],
    monsterSpawns:[
      {id:'fg_imp1',tpl:'lavaimp',x:7,y:5,radius:3},{id:'fg_imp2',tpl:'lavaimp',x:7,y:15,radius:3},{id:'fg_imp3',tpl:'lavaimp',x:14,y:3,radius:2},
      {id:'fg_gd1',tpl:'forgeguard',x:14,y:16,radius:3},{id:'fg_gd2',tpl:'forgeguard',x:14,y:10,radius:2},
      {id:'fg_gol',tpl:'magmagolem',x:22,y:12,radius:2},
      {id:'fg_boss',tpl:'forgelord',x:23,y:4,radius:0, boss:true},
    ],
    chests:[{id:'fg_chest1',x:2,y:18,loot:['ring2','potion2']},{id:'fg_chest2',x:25,y:17,loot:['cloak1','blade1'], epic:true}],
    portals:[{x:0,y:8,w:1,h:4,targetMap:'demonlands',spawnX:26,spawnY:10,label:'Ziemie Demonów'}],
    spawn:{x:2,y:10},
  };
})();

/* BEGIN GEN MAPS */
/* Ten blok generuje scripts/gen-maps.js — nie edytuj ręcznie (zmiany nadpisze generator). */
function scatterTiles(grid,rng,tile,n,rmin,rmax){ for(let i=0;i<n;i++){ const cx=Math.floor(rng()*grid[0].length), cy=Math.floor(rng()*grid.length), r=rmin+Math.floor(rng()*(rmax-rmin+1)); for(let y=cy-r;y<=cy+r;y++) for(let x=cx-r;x<=cx+r;x++){ if(grid[y]&&grid[y][x]!==undefined&&(x-cx)**2+(y-cy)**2<=r*r) grid[y][x]=tile; } } }
function riverFill(grid,x0,y0,w,h,tile){ for(let y=y0;y<y0+h;y++) for(let x=x0;x<x0+w;x++){ if(!grid[y]||grid[y][x]===undefined) continue; const c=grid[y][x]; grid[y][x]=(c==='path'||c==='bridge'||c==='stone')?'bridge':tile; } }
function addGenPortal(mapId,p){
  const def=WORLD_MAPS[mapId]; if(!def) return;
  const W=def.width,H=def.height; let x0,y0,x1,y1;
  if(p.w===1){ x0=p.x===0?0:W-4; x1=p.x===0?3:W-1; y0=p.y-1; y1=p.y+p.h; } else { y0=p.y===0?0:H-4; y1=p.y===0?3:H-1; x0=p.x-1; x1=p.x+p.w; }
  for(let y=Math.max(0,y0);y<=Math.min(H-1,y1);y++) for(let x=Math.max(0,x0);x<=Math.min(W-1,x1);x++){
    for(let i=def.objects.length-1;i>=0;i--){ if(def.objects[i].x===x&&def.objects[i].y===y) def.objects.splice(i,1); }
    if(!TILE_TYPES[def.ground[y][x]].walkable||p.w===1&&(y>=p.y&&y<p.y+p.h)||p.h===1&&(x>=p.x&&x<p.x+p.w)) def.ground[y][x]='path';
  }
  def.portals.push(p);
}

/* ---------------- ŁĄKI ŚWITU (lvl 2-5) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'grass');
  scatterTiles(ground,rngFor('meadow-g'),'grass2',8,3,4);
  pathLine(ground,0,11,15,11,'path',3);
  pathLine(ground,15,0,15,11,'path',3);
  fillRect(ground,18,2,8,6,'grass'); fillRect(ground,19,3,6,4,'water');
  const objects=[];
  const keep=[[15,12],[9,18],[6,3],[12,9],[21,12],[18,15],[3,18],[24,15],[9,12],[4,12],[15,18],[18,9],[1,10]];
  const pz=[[-3,6,3,15],[10,-3,19,3]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('meadow-bush'),1,1,w-2,h-2,'bush',12,avoid);
  scatterObjects(objects,rngFor('meadow-tree'),1,1,w-2,h-2,'tree',8,avoid);
  WORLD_MAPS.meadow={
    id:'meadow', name:'Łąki Świtu', levelRange:[2,5], width:w, height:h, ground, objects,
    ambient:'farm',
    npcs:[{id:'meadow_q', name:'Łowca Dariusz', x:4,y:12, role:'quest', color:'#4a8a6a', lines:['Okolica jest niebezpieczna: Dzik Łąkowy, Wściekły Zając. Pomóż mi.'], quest:'q_meadow'}],
    monsterSpawns:[
      {id:'meadow_m1',tpl:'boar',x:15,y:12,radius:3},{id:'meadow_m2',tpl:'wildhare',x:9,y:18,radius:3},{id:'meadow_m3',tpl:'roadbandit',x:6,y:3,radius:3},
      {id:'meadow_m4',tpl:'boar',x:12,y:9,radius:3},{id:'meadow_m5',tpl:'wildhare',x:21,y:12,radius:3},{id:'meadow_m6',tpl:'roadbandit',x:18,y:15,radius:3},
      {id:'meadow_m7',tpl:'boar',x:3,y:18,radius:3},{id:'meadow_m8',tpl:'wildhare',x:24,y:15,radius:3},{id:'meadow_m9',tpl:'roadbandit',x:9,y:12,radius:3},
    ],
    chests:[{id:'meadow_c1',x:15,y:18,loot:['boots1','potion1']},{id:'meadow_c2',x:18,y:9,loot:['helm2','potion2']}],
    portals:[{x:0,y:9,w:1,h:4,targetMap:'farm',spawnX:30,spawnY:10,label:'Opuszczone Pola'},
      {x:13,y:0,w:4,h:1,targetMap:'harbor',spawnX:14,spawnY:20,label:'Port Mgieł'}],
    spawn:{x:1,y:10},
  };
})();

/* ---------------- PORT MGIEŁ (miasto) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'grass');
  scatterTiles(ground,rngFor('harbor-g'),'sand',6,3,3);
  fillRect(ground,10,7,10,8,'path');
  pathLine(ground,15,21,15,11,'path',3);
  pathLine(ground,15,0,15,11,'path',3);
  pathLine(ground,29,11,15,11,'path',3);
  fillCircle(ground,15,11,2,'stone');
  fillRect(ground,2,18,5,3,'water'); fillRect(ground,24,2,4,3,'water');
  const objects=[];
  lineBorder(objects,w,h,'fence',[{side:'s',from:12,to:17},{side:'n',from:12,to:17},{side:'e',from:8,to:13}]);
  [[6,6],[20,6],[6,14],[20,14]].forEach(([bx,by])=>{ for(let yy=by;yy<by+3;yy++) for(let xx=bx;xx<bx+4;xx++) objects.push({x:xx,y:yy,type:'woodwall'}); });
  objects.push({x:15,y:11,type:'well'}); objects.push({x:9,y:10,type:'torch'}); objects.push({x:9,y:12,type:'torch'}); objects.push({x:15,y:7,type:'crystal'});
  const pz=[[10,18,19,24],[10,-3,19,3],[26,6,32,15]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='stone'||(x>=10&&x<=19&&y>=7&&y<=14)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||[[8,9],[22,9],[8,17],[22,17],[15,5],[12,12],[15,11]].some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('harbor-b'),1,1,w-2,h-2,'bush',10,avoid);
  scatterObjects(objects,rngFor('harbor-t'),1,1,w-2,h-2,'tree',7,avoid);
  WORLD_MAPS.harbor={
    id:'harbor', name:'Port Mgieł', levelRange:[6,10], width:w, height:h, ground, objects,
    ambient:'town', city:true,
    npcs:[
      {id:'harbor_smith', name:'Kowal Nils', x:8,y:9, role:'blacksmith', color:'#8a5a2c', lines:['Stal z portoweych stron. Zajrzyj do kuźni.'], shop:['sword1','sword2','armor1','armor2','helm1','helm2','boots1','boots2']},
      {id:'harbor_alch', name:'Alchemiczka Una', x:22,y:9, role:'alchemist', color:'#5a2c8a', lines:['Mikstury na każdą okazję.'], shop:['potion1','potion2']},
      {id:'harbor_inn', name:'Karczmarz Aldric', x:8,y:17, role:'innkeeper', color:'#8a2c2c', lines:['Odpocznij, podróżniku. Uzdrowię cię za drobną opłatą.'], heal:true},
      {id:'harbor_merch', name:'Kupiec Edmund', x:22,y:17, role:'merchant', color:'#2c6a8a', lines:['Kupię i sprzedam wszystko, co się przyda.'], shop:['amulet1','ring1','ring2','cloak1','bag1']},
      {id:'harbor_quest', name:'Zleceniodawca Kasper', x:15,y:5, role:'quest', color:'#4a4a52', lines:['W okolicy robi się niebezpiecznie: Krab Przybrzeżny. Pomożesz?'], quest:'q_harbor'},
    ],
    monsterSpawns:[],
    chests:[{id:'harbor_c1',x:15,y:9,loot:['potion1','potion2']}],
    portals:[{x:13,y:21,w:4,h:1,targetMap:'meadow',spawnX:14,spawnY:1,label:'Łąki Świtu'},
      {x:13,y:0,w:4,h:1,targetMap:'coast',spawnX:15,spawnY:20,label:'Wybrzeże Rozbitków'},
      {x:29,y:9,w:1,h:4,targetMap:'canyon',spawnX:1,spawnY:10,label:'Kanion Zachodu'}],
    spawn:{x:14,y:20},
  };
})();

/* ---------------- WYBRZEŻE ROZBITKÓW (lvl 9-13) ---------------- */
(function(){
  const w=32,h=22;
  const ground=makeGround(w,h,'sand');
  scatterTiles(ground,rngFor('coast-g'),'dirt',8,3,4);
  pathLine(ground,16,21,16,11,'path',3);
  pathLine(ground,16,0,16,11,'path',3);
  pathLine(ground,31,11,16,11,'path',3);
  pathLine(ground,2,11,29,11,'path',3);
  riverFill(ground,11,0,3,h,'water');
  // rzeka/lawa przecięta mostami tam, gdzie biegną ścieżki
  const objects=[];
  const keep=[[27,12],[24,6],[6,15],[3,12],[24,18],[9,9],[21,15],[6,3],[27,3],[17,17],[15,12],[15,6],[15,20]];
  const pz=[[11,18,20,24],[11,-3,20,3],[28,6,34,15]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('coast-rock'),1,1,w-2,h-2,'rock',10,avoid);
  scatterObjects(objects,rngFor('coast-rubble'),1,1,w-2,h-2,'rubble',8,avoid);
  scatterObjects(objects,rngFor('coast-deadtree'),1,1,w-2,h-2,'deadtree',5,avoid);
  WORLD_MAPS.coast={
    id:'coast', name:'Wybrzeże Rozbitków', levelRange:[9,13], width:w, height:h, ground, objects,
    ambient:'farm',
    npcs:[{id:'coast_q', name:'Łowca Marek', x:17,y:17, role:'quest', color:'#8a6a4a', lines:['Okolica jest niebezpieczna: Krab Przybrzeżny, Pirat Maruder. Pomóż mi.'], quest:'q_coast'}],
    monsterSpawns:[
      {id:'coast_elite',tpl:'cannoneer',x:27,y:12,radius:2},{id:'coast_m1',tpl:'crab',x:24,y:6,radius:3},{id:'coast_m2',tpl:'pirate',x:6,y:15,radius:3},
      {id:'coast_m3',tpl:'crab',x:3,y:12,radius:3},{id:'coast_m4',tpl:'pirate',x:24,y:18,radius:3},{id:'coast_m5',tpl:'crab',x:9,y:9,radius:3},
      {id:'coast_m6',tpl:'pirate',x:21,y:15,radius:3},{id:'coast_m7',tpl:'crab',x:6,y:3,radius:3},{id:'coast_m8',tpl:'pirate',x:27,y:3,radius:3},
    ],
    chests:[{id:'coast_c1',x:15,y:12,loot:['helm1','potion1']},{id:'coast_c2',x:15,y:6,loot:['armor2','potion2']}],
    portals:[{x:14,y:21,w:4,h:1,targetMap:'harbor',spawnX:14,spawnY:1,label:'Port Mgieł'},
      {x:14,y:0,w:4,h:1,targetMap:'shipwreck',spawnX:13,spawnY:18,label:'Wrak Galeonu'},
      {x:31,y:9,w:1,h:4,targetMap:'shoals',spawnX:1,spawnY:10,label:'Mielizny Syren'}],
    spawn:{x:15,y:20},
  };
})();

/* ---------------- WRAK GALEONU (lvl 14-18) ---------------- */
(function(){
  const w=28,h=20;
  const ground=makeGround(w,h,'floor');
  scatterTiles(ground,rngFor('shipwreck-g'),'mud',8,3,4);
  pathLine(ground,14,19,14,10,'stone',3);
  fillRect(ground,7,6,14,9,'stone');
  // dziedziniec 14x9
  const objects=[];
  objects.push({x:8,y:7,type:'column'});
  objects.push({x:19,y:7,type:'column'});
  objects.push({x:8,y:13,type:'column'});
  objects.push({x:19,y:13,type:'column'});
  objects.push({x:14,y:7,type:'column'});
  objects.push({x:14,y:13,type:'column'});
  objects.push({x:14,y:10,type:'statue'});
  const keep=[[24,3],[6,9],[18,3],[3,6],[3,15],[21,6],[24,12],[18,9],[15,15],[6,3],[12,9],[13,18]];
  const pz=[[9,16,18,22]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('shipwreck-rubble'),1,1,w-2,h-2,'rubble',10,avoid);
  WORLD_MAPS.shipwreck={
    id:'shipwreck', name:'Wrak Galeonu', levelRange:[14,18], width:w, height:h, ground, objects,
    ambient:'swamp', darkness:0.3,
    npcs:[{id:'shipwreck_q', name:'Wędrowiec Kasper', x:15,y:15, role:'quest', color:'#6a4a8a', lines:['Okolica jest niebezpieczna: Utopiec, Widmo Załogi. Pomóż mi.'], quest:'q_shipwreck'}],
    monsterSpawns:[
      {id:'shipwreck_boss',tpl:'ghostcaptain',x:24,y:3,radius:0, boss:true},{id:'shipwreck_elite',tpl:'firstmate',x:6,y:9,radius:2},{id:'shipwreck_m1',tpl:'drowned',x:18,y:3,radius:3},
      {id:'shipwreck_m2',tpl:'crewghost',x:3,y:6,radius:3},{id:'shipwreck_m3',tpl:'drowned',x:3,y:15,radius:3},{id:'shipwreck_m4',tpl:'crewghost',x:21,y:6,radius:3},
      {id:'shipwreck_m5',tpl:'drowned',x:24,y:12,radius:3},{id:'shipwreck_m6',tpl:'crewghost',x:18,y:9,radius:3},
    ],
    chests:[{id:'shipwreck_c1',x:6,y:3,loot:['ring1','potion1']},{id:'shipwreck_c2',x:12,y:9,loot:['armor2','potion2'], epic:true}],
    portals:[{x:12,y:19,w:4,h:1,targetMap:'coast',spawnX:15,spawnY:1,label:'Wybrzeże Rozbitków'}],
    spawn:{x:13,y:18},
  };
})();

/* ---------------- MIELIZNY SYREN (lvl 19-23) ---------------- */
(function(){
  const w=32,h=22;
  const ground=makeGround(w,h,'sand');
  scatterTiles(ground,rngFor('shoals-g'),'sand',8,3,4);
  pathLine(ground,0,11,16,11,'path',3);
  pathLine(ground,16,0,16,11,'path',3);
  fillRect(ground,20,9,8,6,'sand'); fillRect(ground,21,10,6,4,'water');
  fillRect(ground,19,2,7,5,'sand'); fillRect(ground,20,3,5,3,'water');
  fillRect(ground,3,2,6,5,'sand'); fillRect(ground,4,3,4,3,'water');
  const objects=[];
  const keep=[[18,12],[15,15],[15,9],[24,18],[9,9],[27,3],[3,18],[12,12],[9,15],[4,12],[18,18],[12,18],[1,10]];
  const pz=[[-3,6,3,15],[11,-3,20,3]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('shoals-rock'),1,1,w-2,h-2,'rock',8,avoid);
  scatterObjects(objects,rngFor('shoals-rubble'),1,1,w-2,h-2,'rubble',6,avoid);
  WORLD_MAPS.shoals={
    id:'shoals', name:'Mielizny Syren', levelRange:[19,23], width:w, height:h, ground, objects,
    ambient:'swamp',
    npcs:[{id:'shoals_q', name:'Wędrowiec Ulrik', x:4,y:12, role:'quest', color:'#6a4a8a', lines:['Okolica jest niebezpieczna: Syrena Zguby, Rafowy Krab. Pomóż mi.'], quest:'q_shoals'}],
    monsterSpawns:[
      {id:'shoals_elite',tpl:'seaserpent',x:18,y:12,radius:2},{id:'shoals_m1',tpl:'siren',x:15,y:15,radius:3},{id:'shoals_m2',tpl:'reefcrab',x:15,y:9,radius:3},
      {id:'shoals_m3',tpl:'siren',x:24,y:18,radius:3},{id:'shoals_m4',tpl:'reefcrab',x:9,y:9,radius:3},{id:'shoals_m5',tpl:'siren',x:27,y:3,radius:3},
      {id:'shoals_m6',tpl:'reefcrab',x:3,y:18,radius:3},{id:'shoals_m7',tpl:'siren',x:12,y:12,radius:3},{id:'shoals_m8',tpl:'reefcrab',x:9,y:15,radius:3},
    ],
    chests:[{id:'shoals_c1',x:18,y:18,loot:['amulet1','potion1']},{id:'shoals_c2',x:12,y:18,loot:['ring1','potion2']}],
    portals:[{x:0,y:9,w:1,h:4,targetMap:'coast',spawnX:30,spawnY:10,label:'Wybrzeże Rozbitków'},
      {x:14,y:0,w:4,h:1,targetMap:'sunken',spawnX:13,spawnY:18,label:'Zatopiona Świątynia'}],
    spawn:{x:1,y:10},
  };
})();

/* ---------------- KANION ZACHODU (lvl 23-27) ---------------- */
(function(){
  const w=34,h=22;
  const ground=makeGround(w,h,'dirt');
  scatterTiles(ground,rngFor('canyon-g'),'sand',8,3,4);
  pathLine(ground,0,11,17,11,'path',3);
  pathLine(ground,2,11,31,11,'path',3);
  riverFill(ground,11,0,3,h,'deepwater');
  // rzeka/lawa przecięta mostami tam, gdzie biegną ścieżki
  const objects=[];
  const keep=[[9,12],[18,15],[3,3],[18,3],[30,18],[9,6],[30,6],[24,9],[30,12],[4,12],[21,18],[24,15],[1,10]];
  const pz=[[-3,6,3,15]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('canyon-rock'),1,1,w-2,h-2,'rock',22,avoid);
  scatterObjects(objects,rngFor('canyon-rubble'),1,1,w-2,h-2,'rubble',6,avoid);
  WORLD_MAPS.canyon={
    id:'canyon', name:'Kanion Zachodu', levelRange:[23,27], width:w, height:h, ground, objects,
    ambient:'farm',
    npcs:[{id:'canyon_q', name:'Łowca Nils', x:4,y:12, role:'quest', color:'#4a6a8a', lines:['Okolica jest niebezpieczna: Najeźdźca Kanionu, Pająk Kanionu. Pomóż mi.'], quest:'q_canyon'}],
    monsterSpawns:[
      {id:'canyon_elite',tpl:'rockworm',x:9,y:12,radius:2},{id:'canyon_m1',tpl:'raider',x:18,y:15,radius:3},{id:'canyon_m2',tpl:'canyonspider',x:3,y:3,radius:3},
      {id:'canyon_m3',tpl:'canyonbeast',x:18,y:3,radius:3},{id:'canyon_m4',tpl:'raider',x:30,y:18,radius:3},{id:'canyon_m5',tpl:'canyonspider',x:9,y:6,radius:3},
      {id:'canyon_m6',tpl:'canyonbeast',x:30,y:6,radius:3},{id:'canyon_m7',tpl:'raider',x:24,y:9,radius:3},{id:'canyon_m8',tpl:'canyonspider',x:30,y:12,radius:3},
    ],
    chests:[{id:'canyon_c1',x:21,y:18,loot:['ring1','potion1']},{id:'canyon_c2',x:24,y:15,loot:['blade1','potion2']}],
    portals:[{x:0,y:9,w:1,h:4,targetMap:'harbor',spawnX:28,spawnY:10,label:'Port Mgieł'}],
    spawn:{x:1,y:10},
  };
})();

/* ---------------- ZATOPIONA ŚWIĄTYNIA (lvl 24-28) ---------------- */
(function(){
  const w=28,h=20;
  const ground=makeGround(w,h,'stone');
  scatterTiles(ground,rngFor('sunken-g'),'mud',8,3,4);
  pathLine(ground,14,19,14,10,'stone',3);
  fillRect(ground,7,6,14,9,'stone');
  // dziedziniec 14x9
  const objects=[];
  objects.push({x:8,y:7,type:'column'});
  objects.push({x:19,y:7,type:'column'});
  objects.push({x:8,y:13,type:'column'});
  objects.push({x:19,y:13,type:'column'});
  objects.push({x:14,y:7,type:'column'});
  objects.push({x:14,y:13,type:'column'});
  objects.push({x:14,y:10,type:'statue'});
  const keep=[[24,3],[3,9],[18,9],[3,15],[24,9],[12,6],[21,6],[6,3],[15,15],[15,3],[6,12],[13,18]];
  const pz=[[9,16,18,22]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('sunken-rubble'),1,1,w-2,h-2,'rubble',8,avoid);
  WORLD_MAPS.sunken={
    id:'sunken', name:'Zatopiona Świątynia', levelRange:[24,28], width:w, height:h, ground, objects,
    ambient:'crypt', darkness:0.4,
    npcs:[{id:'sunken_q', name:'Wędrowiec Aldric', x:15,y:15, role:'quest', color:'#8a6a4a', lines:['Okolica jest niebezpieczna: Utopiony Kapłan, Morski Ork. Pomóż mi.'], quest:'q_sunken'}],
    monsterSpawns:[
      {id:'sunken_boss',tpl:'kraken',x:24,y:3,radius:0, boss:true},{id:'sunken_elite',tpl:'deepguard',x:3,y:9,radius:2},{id:'sunken_m1',tpl:'drownedpriest',x:18,y:9,radius:3},
      {id:'sunken_m2',tpl:'seaorc',x:3,y:15,radius:3},{id:'sunken_m3',tpl:'coralghost',x:24,y:9,radius:3},{id:'sunken_m4',tpl:'drownedpriest',x:12,y:6,radius:3},
      {id:'sunken_m5',tpl:'seaorc',x:21,y:6,radius:3},{id:'sunken_m6',tpl:'coralghost',x:6,y:3,radius:3},
    ],
    chests:[{id:'sunken_c1',x:15,y:3,loot:['helm2','potion1']},{id:'sunken_c2',x:6,y:12,loot:['ring2','potion2'], epic:true}],
    portals:[{x:12,y:19,w:4,h:1,targetMap:'shoals',spawnX:15,spawnY:1,label:'Mielizny Syren'}],
    spawn:{x:13,y:18},
  };
})();

/* ---------------- OAZA KARAWAN (miasto) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'sand');
  scatterTiles(ground,rngFor('oasis-g'),'dirt',6,3,3);
  fillRect(ground,10,7,10,8,'path');
  pathLine(ground,29,11,15,11,'path',3);
  fillCircle(ground,15,11,2,'stone');
  fillRect(ground,2,18,5,3,'water'); fillRect(ground,24,2,4,3,'water');
  const objects=[];
  lineBorder(objects,w,h,'fence',[{side:'e',from:8,to:13}]);
  [[6,6],[20,6],[6,14],[20,14]].forEach(([bx,by])=>{ for(let yy=by;yy<by+3;yy++) for(let xx=bx;xx<bx+4;xx++) objects.push({x:xx,y:yy,type:'woodwall'}); });
  objects.push({x:15,y:11,type:'well'}); objects.push({x:9,y:10,type:'torch'}); objects.push({x:9,y:12,type:'torch'}); objects.push({x:15,y:7,type:'crystal'});
  const pz=[[26,6,32,15]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='stone'||(x>=10&&x<=19&&y>=7&&y<=14)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||[[8,9],[22,9],[8,17],[22,17],[15,5],[12,12],[15,11]].some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('oasis-b'),1,1,w-2,h-2,'bush',10,avoid);
  scatterObjects(objects,rngFor('oasis-t'),1,1,w-2,h-2,'tree',7,avoid);
  WORLD_MAPS.oasis={
    id:'oasis', name:'Oaza Karawan', levelRange:[18,22], width:w, height:h, ground, objects,
    ambient:'town', city:true,
    npcs:[
      {id:'oasis_smith', name:'Kowal Harald', x:8,y:9, role:'blacksmith', color:'#8a5a2c', lines:['Stal z pustynneych stron. Zajrzyj do kuźni.'], shop:['sword1','sword2','armor1','armor2','helm1','helm2','boots1','boots2','w4_weapon','w4_chest','w4_head','w4_boots']},
      {id:'oasis_alch', name:'Alchemiczka Vera', x:22,y:9, role:'alchemist', color:'#5a2c8a', lines:['Mikstury na każdą okazję.'], shop:['potion1','potion2']},
      {id:'oasis_inn', name:'Karczmarz Joren', x:8,y:17, role:'innkeeper', color:'#8a2c2c', lines:['Odpocznij, podróżniku. Uzdrowię cię za drobną opłatą.'], heal:true},
      {id:'oasis_merch', name:'Kupiec Joren', x:22,y:17, role:'merchant', color:'#2c6a8a', lines:['Kupię i sprzedam wszystko, co się przyda.'], shop:['amulet1','ring1','ring2','cloak1','bag1','j4_ring','j4_amulet','j4_cloak']},
      {id:'oasis_quest', name:'Zleceniodawca Harald', x:15,y:5, role:'quest', color:'#4a4a52', lines:['W okolicy robi się niebezpiecznie: Wilk Wrzosowisk. Pomożesz?'], quest:'q_oasis'},
    ],
    monsterSpawns:[],
    chests:[{id:'oasis_c1',x:15,y:9,loot:['potion1','potion2']}],
    portals:[{x:29,y:9,w:1,h:4,targetMap:'dunes',spawnX:1,spawnY:10,label:'Wydmy Skorpionów'}],
    spawn:{x:28,y:10},
  };
})();

/* ---------------- WRZOSOWISKA (lvl 12-16) ---------------- */
(function(){
  const w=32,h=22;
  const ground=makeGround(w,h,'grass2');
  scatterTiles(ground,rngFor('moors-g'),'mud',8,3,4);
  pathLine(ground,31,11,16,11,'dirt',3);
  pathLine(ground,16,0,16,11,'dirt',3);
  fillRect(ground,2,3,6,5,'grass2'); fillRect(ground,3,4,4,3,'water');
  fillRect(ground,4,11,7,5,'grass2'); fillRect(ground,5,12,5,3,'water');
  const objects=[];
  const keep=[[18,9],[12,15],[3,9],[15,18],[21,15],[15,12],[12,6],[21,3],[24,18],[27,12],[9,9],[6,18],[30,10]];
  const pz=[[28,6,34,15],[11,-3,20,3]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('moors-deadtree'),1,1,w-2,h-2,'deadtree',8,avoid);
  scatterObjects(objects,rngFor('moors-rock'),1,1,w-2,h-2,'rock',8,avoid);
  scatterObjects(objects,rngFor('moors-bush'),1,1,w-2,h-2,'bush',10,avoid);
  WORLD_MAPS.moors={
    id:'moors', name:'Wrzosowiska', levelRange:[12,16], width:w, height:h, ground, objects,
    ambient:'cemetery',
    npcs:[{id:'moors_q', name:'Łowca Stefan', x:27,y:12, role:'quest', color:'#4a6a8a', lines:['Okolica jest niebezpieczna: Wilk Wrzosowisk, Wrzosowa Jędza. Pomóż mi.'], quest:'q_moors'}],
    monsterSpawns:[
      {id:'moors_elite',tpl:'moorbeast',x:18,y:9,radius:2},{id:'moors_m1',tpl:'heathwolf',x:12,y:15,radius:3},{id:'moors_m2',tpl:'hag',x:3,y:9,radius:3},
      {id:'moors_m3',tpl:'bogwisp',x:15,y:18,radius:3},{id:'moors_m4',tpl:'heathwolf',x:21,y:15,radius:3},{id:'moors_m5',tpl:'hag',x:15,y:12,radius:3},
      {id:'moors_m6',tpl:'bogwisp',x:12,y:6,radius:3},{id:'moors_m7',tpl:'heathwolf',x:21,y:3,radius:3},{id:'moors_m8',tpl:'hag',x:24,y:18,radius:3},
    ],
    chests:[{id:'moors_c1',x:9,y:9,loot:['amulet1','potion1']},{id:'moors_c2',x:6,y:18,loot:['sword2','potion2']}],
    portals:[{x:31,y:9,w:1,h:4,targetMap:'grove',spawnX:1,spawnY:10,label:'Przeklęty Gaj'},
      {x:14,y:0,w:4,h:1,targetMap:'barrow',spawnX:13,spawnY:20,label:'Kurhany Zapomnianych'}],
    spawn:{x:30,y:10},
  };
})();

/* ---------------- KURHANY ZAPOMNIANYCH (lvl 17-21) ---------------- */
(function(){
  const w=28,h=22;
  const ground=makeGround(w,h,'gravepath');
  scatterTiles(ground,rngFor('barrow-g'),'dirt',8,3,4);
  pathLine(ground,14,21,14,11,'stone',3);
  pathLine(ground,14,0,14,11,'stone',3);
  fillRect(ground,7,7,14,9,'stone');
  // dziedziniec 14x9
  const objects=[];
  objects.push({x:8,y:8,type:'column'});
  objects.push({x:19,y:8,type:'column'});
  objects.push({x:8,y:14,type:'column'});
  objects.push({x:19,y:14,type:'column'});
  objects.push({x:14,y:8,type:'column'});
  objects.push({x:14,y:14,type:'column'});
  objects.push({x:14,y:11,type:'statue'});
  const keep=[[24,3],[6,3],[24,18],[15,6],[21,12],[24,9],[3,15],[6,12],[21,6],[15,17],[9,6],[3,9],[13,20]];
  const pz=[[9,18,18,24],[9,-3,18,3]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('barrow-sarcophagus'),1,1,w-2,h-2,'sarcophagus',6,avoid);
  scatterObjects(objects,rngFor('barrow-rubble'),1,1,w-2,h-2,'rubble',8,avoid);
  WORLD_MAPS.barrow={
    id:'barrow', name:'Kurhany Zapomnianych', levelRange:[17,21], width:w, height:h, ground, objects,
    ambient:'crypt', darkness:0.35,
    npcs:[{id:'barrow_q', name:'Łowca Edmund', x:15,y:17, role:'quest', color:'#8a6a4a', lines:['Okolica jest niebezpieczna: Upiór Kurhanu, Rabuś Grobów. Pomóż mi.'], quest:'q_barrow'}],
    monsterSpawns:[
      {id:'barrow_boss',tpl:'barrowking',x:24,y:3,radius:0, boss:true},{id:'barrow_elite',tpl:'barrowknight',x:6,y:3,radius:2},{id:'barrow_m1',tpl:'barrowwight',x:24,y:18,radius:3},
      {id:'barrow_m2',tpl:'gravethief',x:15,y:6,radius:3},{id:'barrow_m3',tpl:'barrowwight',x:21,y:12,radius:3},{id:'barrow_m4',tpl:'gravethief',x:24,y:9,radius:3},
      {id:'barrow_m5',tpl:'barrowwight',x:3,y:15,radius:3},{id:'barrow_m6',tpl:'gravethief',x:6,y:12,radius:3},{id:'barrow_m7',tpl:'barrowwight',x:21,y:6,radius:3},
    ],
    chests:[{id:'barrow_c1',x:9,y:6,loot:['amulet1','potion1']},{id:'barrow_c2',x:3,y:9,loot:['helm2','potion2'], epic:true}],
    portals:[{x:12,y:21,w:4,h:1,targetMap:'moors',spawnX:15,spawnY:1,label:'Wrzosowiska'},
      {x:12,y:0,w:4,h:1,targetMap:'stonewatch',spawnX:14,spawnY:20,label:'Strażnica Kamienna'}],
    spawn:{x:13,y:20},
  };
})();

/* ---------------- STRAŻNICA KAMIENNA (miasto) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'stone');
  scatterTiles(ground,rngFor('stonewatch-g'),'grass',6,3,3);
  fillRect(ground,10,7,10,8,'path');
  pathLine(ground,15,21,15,11,'path',3);
  pathLine(ground,15,0,15,11,'path',3);
  fillCircle(ground,15,11,2,'stone');
  const objects=[];
  lineBorder(objects,w,h,'fence',[{side:'s',from:12,to:17},{side:'n',from:12,to:17}]);
  [[6,6],[20,6],[6,14],[20,14]].forEach(([bx,by])=>{ for(let yy=by;yy<by+3;yy++) for(let xx=bx;xx<bx+4;xx++) objects.push({x:xx,y:yy,type:'woodwall'}); });
  objects.push({x:15,y:11,type:'well'}); objects.push({x:9,y:10,type:'torch'}); objects.push({x:9,y:12,type:'torch'}); objects.push({x:15,y:7,type:'crystal'});
  const pz=[[10,18,19,24],[10,-3,19,3]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='stone'||(x>=10&&x<=19&&y>=7&&y<=14)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||[[8,9],[22,9],[8,17],[22,17],[15,5],[12,12],[15,11]].some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('stonewatch-b'),1,1,w-2,h-2,'bush',10,avoid);
  scatterObjects(objects,rngFor('stonewatch-t'),1,1,w-2,h-2,'tree',3,avoid);
  WORLD_MAPS.stonewatch={
    id:'stonewatch', name:'Strażnica Kamienna', levelRange:[24,28], width:w, height:h, ground, objects,
    ambient:'town', city:true,
    npcs:[
      {id:'stonewatch_smith', name:'Kowal Cedrik', x:8,y:9, role:'blacksmith', color:'#8a5a2c', lines:['Stal z górskieych stron. Zajrzyj do kuźni.'], shop:['sword2','armor2','helm2','boots2','blade1','cloak1','w4_weapon','w4_chest','w4_head','w4_boots','w5_weapon','w5_chest','w5_head','w5_boots']},
      {id:'stonewatch_alch', name:'Alchemiczka Nora', x:22,y:9, role:'alchemist', color:'#5a2c8a', lines:['Mikstury na każdą okazję.'], shop:['potion1','potion2']},
      {id:'stonewatch_inn', name:'Karczmarz Joren', x:8,y:17, role:'innkeeper', color:'#8a2c2c', lines:['Odpocznij, podróżniku. Uzdrowię cię za drobną opłatą.'], heal:true},
      {id:'stonewatch_merch', name:'Kupiec Nils', x:22,y:17, role:'merchant', color:'#2c6a8a', lines:['Kupię i sprzedam wszystko, co się przyda.'], shop:['amulet1','ring1','ring2','cloak1','bag1','j4_ring','j4_amulet','j4_cloak','j5_ring','j5_amulet','j5_cloak']},
      {id:'stonewatch_quest', name:'Zleceniodawca Tomas', x:15,y:5, role:'quest', color:'#4a4a52', lines:['W okolicy robi się niebezpiecznie: Wilk Wichru. Pomożesz?'], quest:'q_stonewatch'},
    ],
    monsterSpawns:[],
    chests:[{id:'stonewatch_c1',x:15,y:9,loot:['potion1','potion2']}],
    portals:[{x:13,y:21,w:4,h:1,targetMap:'barrow',spawnX:13,spawnY:1,label:'Kurhany Zapomnianych'},
      {x:13,y:0,w:4,h:1,targetMap:'highlands',spawnX:15,spawnY:20,label:'Wyżyny Wichrów'}],
    spawn:{x:14,y:20},
  };
})();

/* ---------------- WYŻYNY WICHRÓW (lvl 24-28) ---------------- */
(function(){
  const w=32,h=22;
  const ground=makeGround(w,h,'stone');
  scatterTiles(ground,rngFor('highlands-g'),'snow',8,3,4);
  pathLine(ground,16,21,16,11,'dirt',3);
  fillRect(ground,20,6,8,6,'stone'); fillRect(ground,21,7,6,4,'water');
  const objects=[];
  const keep=[[27,3],[15,9],[21,3],[9,12],[24,18],[6,3],[9,6],[6,15],[18,12],[17,17],[3,18],[12,3],[15,20]];
  const pz=[[11,18,20,24]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('highlands-rock'),1,1,w-2,h-2,'rock',26,avoid);
  scatterObjects(objects,rngFor('highlands-deadtree'),1,1,w-2,h-2,'deadtree',4,avoid);
  WORLD_MAPS.highlands={
    id:'highlands', name:'Wyżyny Wichrów', levelRange:[24,28], width:w, height:h, ground, objects,
    ambient:'mountains',
    npcs:[{id:'highlands_q', name:'Łowca Harald', x:17,y:17, role:'quest', color:'#6a4a8a', lines:['Okolica jest niebezpieczna: Wilk Wichru, Harpia Wichrów. Pomóż mi.'], quest:'q_highlands'}],
    monsterSpawns:[
      {id:'highlands_boss',tpl:'stormroc',x:27,y:3,radius:0, boss:true},{id:'highlands_elite',tpl:'stonegiant',x:15,y:9,radius:2},{id:'highlands_m1',tpl:'windwolf',x:21,y:3,radius:3},
      {id:'highlands_m2',tpl:'harpy',x:9,y:12,radius:3},{id:'highlands_m3',tpl:'hilltroll',x:24,y:18,radius:3},{id:'highlands_m4',tpl:'windwolf',x:6,y:3,radius:3},
      {id:'highlands_m5',tpl:'harpy',x:9,y:6,radius:3},{id:'highlands_m6',tpl:'hilltroll',x:6,y:15,radius:3},{id:'highlands_m7',tpl:'windwolf',x:18,y:12,radius:3},
    ],
    chests:[{id:'highlands_c1',x:3,y:18,loot:['helm2','potion1']},{id:'highlands_c2',x:12,y:3,loot:['cloak1','potion2'], epic:true}],
    portals:[{x:14,y:21,w:4,h:1,targetMap:'stonewatch',spawnX:14,spawnY:1,label:'Strażnica Kamienna'}],
    spawn:{x:15,y:20},
  };
})();

/* ---------------- TUNDRA WILCZYCH CIENI (lvl 33-37) ---------------- */
(function(){
  const w=32,h=22;
  const ground=makeGround(w,h,'snow');
  scatterTiles(ground,rngFor('tundra-g'),'stone',8,3,4);
  pathLine(ground,16,21,16,11,'path',3);
  pathLine(ground,16,0,16,11,'path',3);
  fillRect(ground,4,3,8,5,'snow'); fillRect(ground,5,4,6,3,'water');
  fillRect(ground,22,5,7,6,'snow'); fillRect(ground,23,6,5,4,'water');
  const objects=[];
  const keep=[[6,12],[21,15],[15,12],[24,12],[3,9],[27,15],[15,6],[9,9],[3,15],[17,17],[27,3],[6,18],[15,20]];
  const pz=[[11,18,20,24],[11,-3,20,3]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('tundra-rock'),1,1,w-2,h-2,'rock',14,avoid);
  scatterObjects(objects,rngFor('tundra-deadtree'),1,1,w-2,h-2,'deadtree',8,avoid);
  WORLD_MAPS.tundra={
    id:'tundra', name:'Tundra Wilczych Cieni', levelRange:[33,37], width:w, height:h, ground, objects,
    ambient:'mountains',
    npcs:[{id:'tundra_q', name:'Wędrowiec Piotr', x:17,y:17, role:'quest', color:'#4a8a6a', lines:['Okolica jest niebezpieczna: Wilk Śnieżny, Mroźny Duch. Pomóż mi.'], quest:'q_tundra'}],
    monsterSpawns:[
      {id:'tundra_elite',tpl:'mammoth',x:6,y:12,radius:2},{id:'tundra_m1',tpl:'snowwolf',x:21,y:15,radius:3},{id:'tundra_m2',tpl:'frostspirit',x:15,y:12,radius:3},
      {id:'tundra_m3',tpl:'iceorc',x:24,y:12,radius:3},{id:'tundra_m4',tpl:'snowwolf',x:3,y:9,radius:3},{id:'tundra_m5',tpl:'frostspirit',x:27,y:15,radius:3},
      {id:'tundra_m6',tpl:'iceorc',x:15,y:6,radius:3},{id:'tundra_m7',tpl:'snowwolf',x:9,y:9,radius:3},{id:'tundra_m8',tpl:'frostspirit',x:3,y:15,radius:3},
    ],
    chests:[{id:'tundra_c1',x:27,y:3,loot:['ring2','potion1']},{id:'tundra_c2',x:6,y:18,loot:['ring2','potion2']}],
    portals:[{x:14,y:21,w:4,h:1,targetMap:'icecitadel',spawnX:12,spawnY:1,label:'Lodowa Cytadela'},
      {x:14,y:0,w:4,h:1,targetMap:'frostkeep',spawnX:14,spawnY:20,label:'Warownia Lodu'}],
    spawn:{x:15,y:20},
  };
})();

/* ---------------- WAROWNIA LODU (miasto) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'snow');
  scatterTiles(ground,rngFor('frostkeep-g'),'stone',6,3,3);
  fillRect(ground,10,7,10,8,'stone');
  pathLine(ground,15,21,15,11,'stone',3);
  pathLine(ground,15,0,15,11,'stone',3);
  fillCircle(ground,15,11,2,'stone');
  const objects=[];
  lineBorder(objects,w,h,'fence',[{side:'s',from:12,to:17},{side:'n',from:12,to:17}]);
  [[6,6],[20,6],[6,14],[20,14]].forEach(([bx,by])=>{ for(let yy=by;yy<by+3;yy++) for(let xx=bx;xx<bx+4;xx++) objects.push({x:xx,y:yy,type:'woodwall'}); });
  objects.push({x:15,y:11,type:'well'}); objects.push({x:9,y:10,type:'torch'}); objects.push({x:9,y:12,type:'torch'}); objects.push({x:15,y:7,type:'crystal'});
  const pz=[[10,18,19,24],[10,-3,19,3]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='stone'||(x>=10&&x<=19&&y>=7&&y<=14)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||[[8,9],[22,9],[8,17],[22,17],[15,5],[12,12],[15,11]].some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('frostkeep-b'),1,1,w-2,h-2,'bush',10,avoid);
  scatterObjects(objects,rngFor('frostkeep-t'),1,1,w-2,h-2,'tree',3,avoid);
  WORLD_MAPS.frostkeep={
    id:'frostkeep', name:'Warownia Lodu', levelRange:[33,37], width:w, height:h, ground, objects,
    ambient:'town', city:true,
    npcs:[
      {id:'frostkeep_smith', name:'Kowal Edmund', x:8,y:9, role:'blacksmith', color:'#8a5a2c', lines:['Stal z mroźneych stron. Zajrzyj do kuźni.'], shop:['sword2','armor2','helm2','boots2','blade1','cloak1','w5_weapon','w5_chest','w5_head','w5_boots','w6_weapon','w6_chest','w6_head','w6_boots']},
      {id:'frostkeep_alch', name:'Alchemiczka Freya', x:22,y:9, role:'alchemist', color:'#5a2c8a', lines:['Mikstury na każdą okazję.'], shop:['potion1','potion2']},
      {id:'frostkeep_inn', name:'Karczmarz Edmund', x:8,y:17, role:'innkeeper', color:'#8a2c2c', lines:['Odpocznij, podróżniku. Uzdrowię cię za drobną opłatą.'], heal:true},
      {id:'frostkeep_merch', name:'Kupiec Tomas', x:22,y:17, role:'merchant', color:'#2c6a8a', lines:['Kupię i sprzedam wszystko, co się przyda.'], shop:['amulet1','ring1','ring2','cloak1','bag1','j5_ring','j5_amulet','j5_cloak','j6_ring','j6_amulet','j6_cloak']},
      {id:'frostkeep_quest', name:'Zleceniodawca Marek', x:15,y:5, role:'quest', color:'#4a4a52', lines:['W okolicy robi się niebezpiecznie: Lodowy Żywiołak. Pomożesz?'], quest:'q_frostkeep'},
    ],
    monsterSpawns:[],
    chests:[{id:'frostkeep_c1',x:15,y:9,loot:['potion1','potion2']}],
    portals:[{x:13,y:21,w:4,h:1,targetMap:'tundra',spawnX:15,spawnY:1,label:'Tundra Wilczych Cieni'},
      {x:13,y:0,w:4,h:1,targetMap:'glacier',spawnX:14,spawnY:20,label:'Lodowiec Wieczny'}],
    spawn:{x:14,y:20},
  };
})();

/* ---------------- LODOWIEC WIECZNY (lvl 38-42) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'snow');
  scatterTiles(ground,rngFor('glacier-g'),'stone',8,3,4);
  pathLine(ground,15,21,15,11,'stone',3);
  fillRect(ground,8,7,14,9,'stone');
  // dziedziniec 14x9
  const objects=[];
  objects.push({x:9,y:8,type:'crystal'});
  objects.push({x:20,y:8,type:'crystal'});
  objects.push({x:9,y:14,type:'crystal'});
  objects.push({x:20,y:14,type:'crystal'});
  objects.push({x:15,y:8,type:'crystal'});
  objects.push({x:15,y:14,type:'crystal'});
  objects.push({x:15,y:11,type:'statue'});
  const keep=[[3,3],[24,15],[6,6],[3,9],[24,6],[15,3],[9,12],[21,3],[6,18],[16,17],[9,3],[18,12],[14,20]];
  const pz=[[10,18,19,24]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('glacier-crystal'),1,1,w-2,h-2,'crystal',8,avoid);
  scatterObjects(objects,rngFor('glacier-rock'),1,1,w-2,h-2,'rock',8,avoid);
  WORLD_MAPS.glacier={
    id:'glacier', name:'Lodowiec Wieczny', levelRange:[38,42], width:w, height:h, ground, objects,
    ambient:'icecitadel', darkness:0.15,
    npcs:[{id:'glacier_q', name:'Wędrowiec Osric', x:16,y:17, role:'quest', color:'#4a6a8a', lines:['Okolica jest niebezpieczna: Lodowy Żywiołak, Lodowy Strażnik. Pomóż mi.'], quest:'q_glacier'}],
    monsterSpawns:[
      {id:'glacier_boss',tpl:'glacierlord',x:3,y:3,radius:0, boss:true},{id:'glacier_elite',tpl:'frostdrake',x:24,y:15,radius:2},{id:'glacier_m1',tpl:'iceelem',x:6,y:6,radius:3},
      {id:'glacier_m2',tpl:'iceguard',x:3,y:9,radius:3},{id:'glacier_m3',tpl:'iceelem',x:24,y:6,radius:3},{id:'glacier_m4',tpl:'iceguard',x:15,y:3,radius:3},
      {id:'glacier_m5',tpl:'iceelem',x:9,y:12,radius:3},{id:'glacier_m6',tpl:'iceguard',x:21,y:3,radius:3},{id:'glacier_m7',tpl:'iceelem',x:6,y:18,radius:3},
    ],
    chests:[{id:'glacier_c1',x:9,y:3,loot:['blade1','potion1']},{id:'glacier_c2',x:18,y:12,loot:['cloak1','potion2'], epic:true}],
    portals:[{x:13,y:21,w:4,h:1,targetMap:'frostkeep',spawnX:14,spawnY:1,label:'Warownia Lodu'}],
    spawn:{x:14,y:20},
  };
})();

/* ---------------- OBSYDIANOWA PUSTYNIA (lvl 38-42) ---------------- */
(function(){
  const w=32,h=22;
  const ground=makeGround(w,h,'ash');
  scatterTiles(ground,rngFor('obsidian-g'),'sand',8,3,4);
  pathLine(ground,0,11,16,11,'stone',3);
  pathLine(ground,16,0,16,11,'stone',3);
  pathLine(ground,16,2,16,19,'stone',3);
  riverFill(ground,0,5,w,3,'lava');
  // rzeka/lawa przecięta mostami tam, gdzie biegną ścieżki
  const objects=[];
  const keep=[[21,9],[6,15],[18,18],[15,9],[18,12],[12,15],[24,15],[3,18],[9,9],[4,12],[9,3],[27,12],[1,10]];
  const pz=[[-3,6,3,15],[11,-3,20,3]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('obsidian-rock'),1,1,w-2,h-2,'rock',18,avoid);
  scatterObjects(objects,rngFor('obsidian-crystal'),1,1,w-2,h-2,'crystal',4,avoid);
  WORLD_MAPS.obsidian={
    id:'obsidian', name:'Obsydianowa Pustynia', levelRange:[38,42], width:w, height:h, ground, objects,
    ambient:'forge',
    npcs:[{id:'obsidian_q', name:'Wędrowiec Tomas', x:4,y:12, role:'quest', color:'#6a4a8a', lines:['Okolica jest niebezpieczna: Obsydianowy Skorpion, Szklany Diabeł. Pomóż mi.'], quest:'q_obsidian'}],
    monsterSpawns:[
      {id:'obsidian_elite',tpl:'obsgolem',x:21,y:9,radius:2},{id:'obsidian_m1',tpl:'obsscorp',x:6,y:15,radius:3},{id:'obsidian_m2',tpl:'glassimp',x:18,y:18,radius:3},
      {id:'obsidian_m3',tpl:'obsscorp',x:15,y:9,radius:3},{id:'obsidian_m4',tpl:'glassimp',x:18,y:12,radius:3},{id:'obsidian_m5',tpl:'obsscorp',x:12,y:15,radius:3},
      {id:'obsidian_m6',tpl:'glassimp',x:24,y:15,radius:3},{id:'obsidian_m7',tpl:'obsscorp',x:3,y:18,radius:3},{id:'obsidian_m8',tpl:'glassimp',x:9,y:9,radius:3},
    ],
    chests:[{id:'obsidian_c1',x:9,y:3,loot:['cloak1','potion1']},{id:'obsidian_c2',x:27,y:12,loot:['cloak1','potion2']}],
    portals:[{x:0,y:9,w:1,h:4,targetMap:'forge',spawnX:26,spawnY:9,label:'Wulkaniczne Kuźnie'},
      {x:14,y:0,w:4,h:1,targetMap:'spire',spawnX:13,spawnY:20,label:'Iglica Burz'}],
    spawn:{x:1,y:10},
  };
})();

/* ---------------- OSTOJA ŻARU (miasto) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'ash');
  scatterTiles(ground,rngFor('emberhold-g'),'stone',6,3,3);
  fillRect(ground,10,7,10,8,'stone');
  pathLine(ground,15,21,15,11,'stone',3);
  pathLine(ground,15,0,15,11,'stone',3);
  fillCircle(ground,15,11,2,'stone');
  const objects=[];
  lineBorder(objects,w,h,'fence',[{side:'s',from:12,to:17},{side:'n',from:12,to:17}]);
  [[6,6],[20,6],[6,14],[20,14]].forEach(([bx,by])=>{ for(let yy=by;yy<by+3;yy++) for(let xx=bx;xx<bx+4;xx++) objects.push({x:xx,y:yy,type:'woodwall'}); });
  objects.push({x:15,y:11,type:'well'}); objects.push({x:9,y:10,type:'torch'}); objects.push({x:9,y:12,type:'torch'}); objects.push({x:15,y:7,type:'crystal'});
  const pz=[[10,18,19,24],[10,-3,19,3]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='stone'||(x>=10&&x<=19&&y>=7&&y<=14)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||[[8,9],[22,9],[8,17],[22,17],[15,5],[12,12],[15,11]].some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('emberhold-b'),1,1,w-2,h-2,'bush',10,avoid);
  scatterObjects(objects,rngFor('emberhold-t'),1,1,w-2,h-2,'tree',3,avoid);
  WORLD_MAPS.emberhold={
    id:'emberhold', name:'Ostoja Żaru', levelRange:[43,47], width:w, height:h, ground, objects,
    ambient:'town', city:true,
    npcs:[
      {id:'emberhold_smith', name:'Kowal Ivar', x:8,y:9, role:'blacksmith', color:'#8a5a2c', lines:['Stal z ognisteych stron. Zajrzyj do kuźni.'], shop:['sword2','armor2','helm2','boots2','blade1','cloak1','w6_weapon','w6_chest','w6_head','w6_boots']},
      {id:'emberhold_alch', name:'Alchemiczka Freya', x:22,y:9, role:'alchemist', color:'#5a2c8a', lines:['Mikstury na każdą okazję.'], shop:['potion1','potion2']},
      {id:'emberhold_inn', name:'Karczmarz Rolf', x:8,y:17, role:'innkeeper', color:'#8a2c2c', lines:['Odpocznij, podróżniku. Uzdrowię cię za drobną opłatą.'], heal:true},
      {id:'emberhold_merch', name:'Kupiec Piotr', x:22,y:17, role:'merchant', color:'#2c6a8a', lines:['Kupię i sprzedam wszystko, co się przyda.'], shop:['amulet1','ring1','ring2','cloak1','bag1','j6_ring','j6_amulet','j6_cloak']},
      {id:'emberhold_quest', name:'Zleceniodawca Stefan', x:15,y:5, role:'quest', color:'#4a4a52', lines:['W okolicy robi się niebezpiecznie: Popielny Upiór. Pomożesz?'], quest:'q_emberhold'},
    ],
    monsterSpawns:[],
    chests:[{id:'emberhold_c1',x:15,y:9,loot:['potion1','potion2']}],
    portals:[{x:13,y:21,w:4,h:1,targetMap:'forge',spawnX:13,spawnY:1,label:'Wulkaniczne Kuźnie'},
      {x:13,y:0,w:4,h:1,targetMap:'ashfields',spawnX:15,spawnY:20,label:'Popielne Pola'}],
    spawn:{x:14,y:20},
  };
})();

/* ---------------- POPIELNE POLA (lvl 43-47) ---------------- */
(function(){
  const w=32,h=22;
  const ground=makeGround(w,h,'ash');
  scatterTiles(ground,rngFor('ashfields-g'),'dirt',8,3,4);
  pathLine(ground,16,21,16,11,'stone',3);
  pathLine(ground,16,2,16,19,'stone',3);
  riverFill(ground,0,5,w,3,'lava');
  // rzeka/lawa przecięta mostami tam, gdzie biegną ścieżki
  const objects=[];
  const keep=[[27,3],[21,9],[27,15],[24,18],[12,12],[6,12],[3,9],[21,15],[9,3],[17,17],[27,9],[3,18],[15,20]];
  const pz=[[11,18,20,24]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('ashfields-rock'),1,1,w-2,h-2,'rock',16,avoid);
  scatterObjects(objects,rngFor('ashfields-deadtree'),1,1,w-2,h-2,'deadtree',6,avoid);
  WORLD_MAPS.ashfields={
    id:'ashfields', name:'Popielne Pola', levelRange:[43,47], width:w, height:h, ground, objects,
    ambient:'demonlands',
    npcs:[{id:'ashfields_q', name:'Łowca Joren', x:17,y:17, role:'quest', color:'#4a6a8a', lines:['Okolica jest niebezpieczna: Popielny Upiór, Piekielny Ogar. Pomóż mi.'], quest:'q_ashfields'}],
    monsterSpawns:[
      {id:'ashfields_boss',tpl:'ashprince',x:27,y:3,radius:0, boss:true},{id:'ashfields_elite',tpl:'ashgolem',x:21,y:9,radius:2},{id:'ashfields_m1',tpl:'ashrev',x:27,y:15,radius:3},
      {id:'ashfields_m2',tpl:'hellhound',x:24,y:18,radius:3},{id:'ashfields_m3',tpl:'emberdemon',x:12,y:12,radius:3},{id:'ashfields_m4',tpl:'ashrev',x:6,y:12,radius:3},
      {id:'ashfields_m5',tpl:'hellhound',x:3,y:9,radius:3},{id:'ashfields_m6',tpl:'emberdemon',x:21,y:15,radius:3},{id:'ashfields_m7',tpl:'ashrev',x:9,y:3,radius:3},
    ],
    chests:[{id:'ashfields_c1',x:27,y:9,loot:['cloak1','potion1']},{id:'ashfields_c2',x:3,y:18,loot:['ring2','potion2'], epic:true}],
    portals:[{x:14,y:21,w:4,h:1,targetMap:'emberhold',spawnX:14,spawnY:1,label:'Ostoja Żaru'}],
    spawn:{x:15,y:20},
  };
})();

/* ---------------- IGLICA BURZ (lvl 44-48) ---------------- */
(function(){
  const w=28,h=22;
  const ground=makeGround(w,h,'stone');
  scatterTiles(ground,rngFor('spire-g'),'snow',8,3,4);
  pathLine(ground,14,21,14,11,'stone',3);
  pathLine(ground,14,0,14,11,'stone',3);
  fillRect(ground,7,7,14,9,'stone');
  // dziedziniec 14x9
  const objects=[];
  objects.push({x:8,y:8,type:'crystal'});
  objects.push({x:19,y:8,type:'crystal'});
  objects.push({x:8,y:14,type:'crystal'});
  objects.push({x:19,y:14,type:'crystal'});
  objects.push({x:14,y:8,type:'crystal'});
  objects.push({x:14,y:14,type:'crystal'});
  objects.push({x:14,y:11,type:'statue'});
  const keep=[[18,6],[9,12],[24,6],[3,18],[24,15],[3,6],[12,6],[6,3],[21,9],[15,17],[21,18],[6,15],[13,20]];
  const pz=[[9,18,18,24],[9,-3,18,3]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('spire-crystal'),1,1,w-2,h-2,'crystal',10,avoid);
  WORLD_MAPS.spire={
    id:'spire', name:'Iglica Burz', levelRange:[44,48], width:w, height:h, ground, objects,
    ambient:'fortress', darkness:0.2,
    npcs:[{id:'spire_q', name:'Wędrowiec Ivar', x:15,y:17, role:'quest', color:'#8a6a4a', lines:['Okolica jest niebezpieczna: Burzowy Duch, Rycerz Burz. Pomóż mi.'], quest:'q_spire'}],
    monsterSpawns:[
      {id:'spire_elite',tpl:'thunderdrake',x:18,y:6,radius:2},{id:'spire_m1',tpl:'stormspirit',x:9,y:12,radius:3},{id:'spire_m2',tpl:'skyknight',x:24,y:6,radius:3},
      {id:'spire_m3',tpl:'thunderimp',x:3,y:18,radius:3},{id:'spire_m4',tpl:'stormspirit',x:24,y:15,radius:3},{id:'spire_m5',tpl:'skyknight',x:3,y:6,radius:3},
      {id:'spire_m6',tpl:'thunderimp',x:12,y:6,radius:3},{id:'spire_m7',tpl:'stormspirit',x:6,y:3,radius:3},{id:'spire_m8',tpl:'skyknight',x:21,y:9,radius:3},
    ],
    chests:[{id:'spire_c1',x:21,y:18,loot:['cloak1','potion1']},{id:'spire_c2',x:6,y:15,loot:['blade1','potion2']}],
    portals:[{x:12,y:21,w:4,h:1,targetMap:'obsidian',spawnX:15,spawnY:1,label:'Obsydianowa Pustynia'},
      {x:12,y:0,w:4,h:1,targetMap:'wasteland',spawnX:14,spawnY:20,label:'Pustkowia Zapomnienia'}],
    spawn:{x:13,y:20},
  };
})();

/* ---------------- PUSTKOWIA ZAPOMNIENIA (lvl 48-50) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'ash');
  scatterTiles(ground,rngFor('wasteland-g'),'floor',8,3,4);
  pathLine(ground,15,21,15,11,'floor',3);
  fillRect(ground,8,7,14,9,'floor');
  // dziedziniec 14x9
  const objects=[];
  objects.push({x:9,y:8,type:'crystal'});
  objects.push({x:20,y:8,type:'crystal'});
  objects.push({x:9,y:14,type:'crystal'});
  objects.push({x:20,y:14,type:'crystal'});
  objects.push({x:15,y:8,type:'crystal'});
  objects.push({x:15,y:14,type:'crystal'});
  objects.push({x:15,y:11,type:'statue'});
  const keep=[[3,3],[6,6],[24,15],[24,9],[24,3],[12,9],[18,12],[15,3],[18,6],[16,17],[3,12],[9,3],[14,20]];
  const pz=[[10,18,19,24]];
  const avoid=(x,y)=>!TILE_TYPES[ground[y][x]].walkable||ground[y][x]==='path'||ground[y][x]==='bridge'||keep.some(k=>Math.abs(k[0]-x)<=1&&Math.abs(k[1]-y)<=1)||pz.some(z=>x>=z[0]&&x<=z[2]&&y>=z[1]&&y<=z[3])||objects.some(o=>o.x===x&&o.y===y);
  scatterObjects(objects,rngFor('wasteland-crystal'),1,1,w-2,h-2,'crystal',8,avoid);
  scatterObjects(objects,rngFor('wasteland-rubble'),1,1,w-2,h-2,'rubble',8,avoid);
  WORLD_MAPS.wasteland={
    id:'wasteland', name:'Pustkowia Zapomnienia', levelRange:[48,50], width:w, height:h, ground, objects,
    ambient:'shadowrealm', darkness:0.3,
    npcs:[{id:'wasteland_q', name:'Wędrowiec Stefan', x:16,y:17, role:'quest', color:'#4a8a6a', lines:['Okolica jest niebezpieczna: Łowca Pustki, Ogar Pustki. Pomóż mi.'], quest:'q_wasteland'}],
    monsterSpawns:[
      {id:'wasteland_boss',tpl:'wastetitan',x:3,y:3,radius:0, boss:true},{id:'wasteland_elite',tpl:'voidgolem',x:6,y:6,radius:2},{id:'wasteland_m1',tpl:'voidstalker',x:24,y:15,radius:3},
      {id:'wasteland_m2',tpl:'voidhound',x:24,y:9,radius:3},{id:'wasteland_m3',tpl:'wastewraith',x:24,y:3,radius:3},{id:'wasteland_m4',tpl:'voidstalker',x:12,y:9,radius:3},
      {id:'wasteland_m5',tpl:'voidhound',x:18,y:12,radius:3},{id:'wasteland_m6',tpl:'wastewraith',x:15,y:3,radius:3},{id:'wasteland_m7',tpl:'voidstalker',x:18,y:6,radius:3},
    ],
    chests:[{id:'wasteland_c1',x:3,y:12,loot:['blade1','potion1']},{id:'wasteland_c2',x:9,y:3,loot:['ring2','potion2'], epic:true}],
    portals:[{x:13,y:21,w:4,h:1,targetMap:'spire',spawnX:13,spawnY:1,label:'Iglica Burz'}],
    spawn:{x:14,y:20},
  };
})();

addGenPortal('farm',{x:31,y:9,w:1,h:4,targetMap:'meadow',spawnX:1,spawnY:10,label:'Łąki Świtu'});
addGenPortal('dunes',{x:0,y:9,w:1,h:4,targetMap:'oasis',spawnX:28,spawnY:10,label:'Oaza Karawan'});
addGenPortal('grove',{x:0,y:9,w:1,h:4,targetMap:'moors',spawnX:30,spawnY:10,label:'Wrzosowiska'});
addGenPortal('icecitadel',{x:11,y:0,w:4,h:1,targetMap:'tundra',spawnX:15,spawnY:20,label:'Tundra Wilczych Cieni'});
addGenPortal('forge',{x:12,y:0,w:4,h:1,targetMap:'emberhold',spawnX:14,spawnY:20,label:'Ostoja Żaru'});
addGenPortal('forge',{x:27,y:8,w:1,h:4,targetMap:'obsidian',spawnX:1,spawnY:10,label:'Obsydianowa Pustynia'});
const GEN_ORDER=["meadow","harbor","coast","shipwreck","shoals","canyon","sunken","oasis","moors","barrow","stonewatch","highlands","tundra","frostkeep","glacier","obsidian","emberhold","ashfields","spire","wasteland"];
const GEN_NODES={"meadow":{"x":112,"y":88},"harbor":{"x":112,"y":74},"coast":{"x":112,"y":60},"shipwreck":{"x":112,"y":46},"shoals":{"x":138,"y":60},"canyon":{"x":138,"y":74},"sunken":{"x":138,"y":46},"oasis":{"x":12,"y":60},"moors":{"x":12,"y":46},"barrow":{"x":12,"y":32},"stonewatch":{"x":12,"y":18},"highlands":{"x":12,"y":5},"tundra":{"x":34,"y":32},"frostkeep":{"x":34,"y":18},"glacier":{"x":34,"y":5},"obsidian":{"x":112,"y":32},"emberhold":{"x":88,"y":18},"ashfields":{"x":88,"y":5},"spire":{"x":112,"y":18},"wasteland":{"x":112,"y":5}};
const CITY_IDS=["town","harbor","oasis","stonewatch","frostkeep","emberhold"];
/* Mistrz Portali w każdym mieście: teleportacja między odwiedzonymi miastami */
function freeSpotNear(def,x,y){
  for(let r=0;r<8;r++) for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++){
    const px=x+dx,py=y+dy; if(px<1||py<1||px>=def.width-1||py>=def.height-1) continue;
    if(!TILE_TYPES[def.ground[py][px]].walkable) continue;
    if(def.objects.some(o=>o.x===px&&o.y===py)||def.npcs.some(n=>n.x===px&&n.y===py)||def.chests.some(c=>c.x===px&&c.y===py)) continue;
    if(def.portals.some(p=>px>=p.x-1&&px<=p.x+p.w&&py>=p.y-1&&py<=p.y+p.h)) continue;
    return {x:px,y:py};
  }
  return {x,y};
}
CITY_IDS.forEach(cid=>{ const def=WORLD_MAPS[cid]; const s=freeSpotNear(def,11,11); def.npcs.push({id:'tp_'+cid, name:'Mistrz Portali', x:s.x,y:s.y, role:'teleporter', color:'#6a4ac8', lines:['Mogę przenieść cię do każdego miasta, które już odwiedziłeś.'], teleport:true}); });
/* END GEN MAPS */

/* ============================================================
   GILDIE I KLAN
   - Gildia (jedna naraz): reputacja zbierana za zabójstwa i zlecenia daje rangi, a rangi stałe premie.
   - Klan: własny klan gracza (nazwa + tag), poziom rośnie od darowizn złota; daje małe stałe premie.
   Złoto za zlecenia i premie do złota/cen działają tylko offline (online złoto liczy serwer).
   ============================================================ */
const GUILDS={
  warriors:{name:'Bractwo Stali',color:'#d0703a',desc:'Najemnicy i wojownicy. Cenią siłę ciosu.',perk:'+3% zadawanych obrażeń na rangę'},
  mages:{name:'Krąg Arkanum',color:'#7a8aff',desc:'Magowie i uczeni. Uczą, jak trafiać w słabe punkty.',perk:'+2% szansy na krytyk na rangę'},
  rogues:{name:'Cienie Nocy',color:'#9a6ad0',desc:'Łotrzy i zwiadowcy. Unikają ciosów.',perk:'−3% otrzymywanych obrażeń na rangę'},
  merchants:{name:'Liga Kupców',color:'#d0b83a',desc:'Kupcy i karawaniarze. Znają każdą cenę.',perk:'−3% cen w sklepach i +4% złota z potworów na rangę (offline)'}
};
const GUILD_RANKS=['Nowicjusz','Rekrut','Członek','Weteran','Mistrz','Arcymistrz'], GUILD_REP=[0,40,120,300,650,1100];
function ensureGuild(){ const w=S.world; if(!w.guild) w.guild={id:null,rep:{warriors:0,mages:0,rogues:0,merchants:0},contract:null}; return w.guild; }
function guildRankOf(rep){ let r=0; GUILD_REP.forEach((t,i)=>{ if(rep>=t) r=i; }); return r; }
function guildRank(){ const g=S&&S.world&&S.world.guild; return g&&g.id?guildRankOf(g.rep[g.id]||0):0; }
function guildIs(id){ const g=S&&S.world&&S.world.guild; return !!(g&&g.id===id); }
function clanLvl(){ const c=S&&S.world&&S.world.clan; return c?Math.min(10,1+Math.floor(Math.sqrt((c.donated||0)/150))):0; }
const SET_BONUS={5:{2:{dmg:.04},4:{dmg:.08,taken:.04}},6:{2:{dmg:.06},4:{dmg:.12,taken:.08,crit:.03}},7:{2:{dmg:.08,crit:.03},4:{dmg:.16,taken:.12,crit:.06}}};
function setCounts(){ const c={}; Object.values((S.hero&&S.hero.equip)||{}).forEach(it=>{ const b=it&&(itemById(it.id)||it); if(b&&b.set) c[b.set]=(c[b.set]||0)+1; }); return c; }
function setBonus(){ const out={dmg:0,taken:0,crit:0}; if(!S||!S.hero) return out; const c=setCounts(); Object.keys(c).forEach(id=>{ const tb=SET_BONUS[+id.slice(1)]; if(!tb) return; [2,4].forEach(k=>{ if(c[id]>=k){ const b=tb[k]; out.dmg+=b.dmg||0; out.taken+=b.taken||0; out.crit+=b.crit||0; } }); }); return out; }
function setName(id){ const it=ITEM_POOL.find(i=>i.set===id); return it?'Komplet '+it.name.split(' ').slice(1).join(' '):id; }
function setInfoHTML(it){ const b=itemById(it.id)||it; if(!b.set) return ''; const c=setCounts()[b.set]||0, tb=SET_BONUS[+b.set.slice(1)]; if(!tb) return '';
  const txt=(x)=>[x.dmg?'+'+Math.round(x.dmg*100)+'% obrażeń':'',x.crit?'+'+Math.round(x.crit*100)+'% krytyka':'',x.taken?'−'+Math.round(x.taken*100)+'% otrzymywanych':''].filter(Boolean).join(', ');
  return '<div class="small" style="margin-top:6px;color:#ffcf6a">'+setName(b.set)+' ('+c+'/4)</div>'+[2,4].map(k=>'<div class="small" style="color:'+(c>=k?'#7fe08a':'#8a8498')+'">('+k+') '+txt(tb[k])+'</div>').join(''); }
function gDmgMul(){ return (guildIs('warriors')?1+0.03*guildRank():1)*(1+0.01*clanLvl())*(1+setBonus().dmg)*(1+specVal('dmg'))*((specVal('rage')&&S.hero.hp<S.hero.maxHp*0.4)?1+specVal('rage'):1); }
function gCritBonus(){ return (guildIs('mages')?0.02*guildRank():0)+setBonus().crit; }
function gTakenMul(){ return (guildIs('rogues')?1-0.03*guildRank():1)*(1-0.01*clanLvl())*(1-setBonus().taken)*(1-specVal('taken')); }
function gGoldMul(){ return guildIs('merchants')?1+0.04*guildRank():1; }
function shopPrice(it){ return (netSrv()||!guildIs('merchants'))?it.price:Math.max(1,Math.round(it.price*(1-0.03*guildRank()))); }
function guildAddRep(n){ const g=ensureGuild(); if(!g.id) return; const before=guildRankOf(g.rep[g.id]||0); g.rep[g.id]=Math.min(20000,(g.rep[g.id]||0)+n); const after=guildRankOf(g.rep[g.id]); if(after>before){ toast('Awans w gildii: '+GUILD_RANKS[after]+'!'); addHistory('Ranga w gildii '+GUILDS[g.id].name+': '+GUILD_RANKS[after]); } }
function guildOnKill(mr){
  const g=S.world.guild; if(!g||!g.id) return;
  guildAddRep(1+Math.floor((mr.def.lvl||1)/15)+(mr.elite?2:0)+(mr.boss?8:0));
  const c=g.contract; if(c&&c.progress<c.need&&mr.tpl===c.tpl){ c.progress++; toast('Zlecenie gildii: '+c.progress+'/'+c.need+' — '+MONSTER_DEFS[c.tpl].name); }
}
function newGuildContract(){
  const lvl=S.hero.lvl; let pool=Object.keys(MONSTER_DEFS).filter(k=>{ const d=MONSTER_DEFS[k]; return !d.boss&&!d.elite&&d.lvl>=lvl-6&&d.lvl<=lvl+3; });
  if(!pool.length) pool=Object.keys(MONSTER_DEFS).filter(k=>!MONSTER_DEFS[k].boss&&!MONSTER_DEFS[k].elite).sort((a,b)=>Math.abs(MONSTER_DEFS[a].lvl-lvl)-Math.abs(MONSTER_DEFS[b].lvl-lvl)).slice(0,4);
  const tpl=pool[Math.floor(Math.random()*pool.length)], need=5+Math.floor(Math.random()*6), d=MONSTER_DEFS[tpl];
  return {tpl,need,progress:0,rep:8+need*2,gold:Math.round(need*(8+d.lvl*1.5))};
}
function guildLines(html){ document.getElementById('dlg-lines').innerHTML=html; }
function openGuildDialog(npc){
  const g=ensureGuild(), opts=document.getElementById('dlg-opts'); opts.innerHTML='';
  const addBtn=(txt,fn,dis)=>{ const b=document.createElement('button'); b.textContent=txt; b.disabled=!!dis; b.onclick=fn; opts.appendChild(b); return b; };
  const again=()=>openGuildDialog(npc);
  let html='';
  if(!g.id){
    html+='<p>Wybierz gildię. Możesz należeć tylko do jednej naraz, ale zebrana reputacja zostaje, jeśli ją opuścisz.</p>';
    Object.keys(GUILDS).forEach(id=>{ const d=GUILDS[id], rk=guildRankOf(g.rep[id]||0); html+='<p class="small"><b style="color:'+d.color+'">'+d.name+'</b> — '+d.desc+' Premia: '+d.perk+(g.rep[id]?' (Twoja ranga: '+GUILD_RANKS[rk]+')':'')+'</p>'; addBtn('Dołącz: '+d.name,()=>{ g.id=id; toast('Dołączyłeś do gildii: '+d.name); addHistory('Dołączono do gildii: '+d.name); save(); again(); }); });
  } else {
    const d=GUILDS[g.id], rep=g.rep[g.id]||0, rk=guildRankOf(rep), next=GUILD_REP[rk+1];
    html+='<p><b style="color:'+d.color+'">'+d.name+'</b> — ranga: <b>'+GUILD_RANKS[rk]+'</b> ('+rep+' pkt reputacji'+(next!==undefined?', do następnej rangi: '+(next-rep):', ranga maksymalna')+')</p><p class="small">Premia: '+d.perk+' (obecnie ranga '+rk+').</p>';
    const c=g.contract;
    if(c){ const done=c.progress>=c.need; html+='<p class="small">Zlecenie: pokonaj '+c.need+'× '+MONSTER_DEFS[c.tpl].name+' ('+Math.min(c.progress,c.need)+'/'+c.need+'). Nagroda: '+c.rep+' pkt reputacji'+(!netSrv()?' i '+c.gold+' zł':'')+'.</p>';
      if(done) addBtn('Odbierz nagrodę za zlecenie',()=>{ guildAddRep(c.rep); if(!netSrv()) S.hero.gold+=c.gold; g.contract=null; toast('Zlecenie wykonane: +'+c.rep+' reputacji'); save(); renderTopHud(); again(); });
      addBtn('Porzuć zlecenie',()=>{ g.contract=null; save(); again(); });
    } else addBtn('Weź zlecenie gildii',()=>{ g.contract=newGuildContract(); toast('Nowe zlecenie gildii'); save(); again(); });
    addBtn('Darowizna 100 zł (+10 reputacji)',()=>{ if(S.hero.gold<100){ toast('Za mało złota.'); return; } S.hero.gold-=100; guildAddRep(10); save(); renderTopHud(); again(); },S.hero.gold<100);
    addBtn('Opuść gildię',()=>{ if(confirm('Opuścić gildię '+d.name+'? Reputacja zostanie zachowana, ale premie przestaną działać.')){ g.id=null; g.contract=null; save(); again(); } });
  }
  // klan
  const cl=S.world.clan;
  if(!cl){ html+='<p class="small"><b>Klan</b> — załóż własny klan (nazwa i 2–4 znakowy tag przy imieniu). Koszt: 300 zł. Poziom klanu rośnie od darowizn i daje do +10% obrażeń zadawanych i −10% otrzymywanych.</p>';
    addBtn('Załóż klan (300 zł)',()=>{ if(S.hero.gold<300){ toast('Za mało złota.'); return; } const name=(prompt('Nazwa klanu (3–16 znaków):')||'').trim().slice(0,16); const tag=(prompt('Tag klanu (2–4 litery lub cyfry):')||'').replace(/[^A-Za-z0-9]/g,'').slice(0,4).toUpperCase(); if(name.length<3||tag.length<2){ toast('Nieprawidłowa nazwa lub tag.'); return; } S.hero.gold-=300; S.world.clan={name:name.replace(/[<>&]/g,''),tag,donated:0}; toast('Założono klan: '+name+' ['+tag+']'); addHistory('Założono klan: '+name); save(); renderTopHud(); again(); },S.hero.gold<300);
  } else { const lv=clanLvl(), nxt=lv<10?Math.ceil(150*lv*lv):null; html+='<p><b>Klan '+cl.name+' ['+cl.tag+']</b> — poziom '+lv+'/10, wpłacono '+cl.donated+' zł'+(nxt?' (następny poziom od '+nxt+' zł)':'')+'. Premia: +'+lv+'% obrażeń zadawanych, −'+lv+'% otrzymywanych.</p>';
    addBtn('Wpłać 200 zł do skarbca klanu',()=>{ if(S.hero.gold<200){ toast('Za mało złota.'); return; } S.hero.gold-=200; cl.donated+=200; toast('Skarbiec klanu: '+cl.donated+' zł (poziom '+clanLvl()+')'); save(); renderTopHud(); again(); },S.hero.gold<200||lv>=10);
    addBtn('Rozwiąż klan',()=>{ if(confirm('Rozwiązać klan '+cl.name+'? Wpłacone złoto przepada.')){ S.world.clan=null; save(); renderTopHud(); again(); } });
  }
  guildLines(html);
  addBtn('Zamknij',()=>closeModal('modal-dialog'));
}
/* Mistrz Gildii w każdym mieście */
CITY_IDS.forEach(cid=>{ const def=WORLD_MAPS[cid]; const s=freeSpotNear(def,19,11); def.npcs.push({id:'gm_'+cid, name:'Mistrz Gildii', x:s.x,y:s.y, role:'guildmaster', color:'#b8862a', lines:['Gildie i klany dają siłę tym, którzy do nich należą.'], guild:true}); });

const FOOT_COL={snow:'236,243,250',sand:'214,186,120',mud:'78,62,42',ash:'104,92,90',dirt:'120,92,62',grass:'96,140,70',grass2:'80,120,64',cave:'110,104,120',bridge:'150,110,70'};

const MAP_ORDER=['town','farm','cemetery','crypt','forest','grove','swamp','witchhut','ruins','dunes','mine','mountains','icecitadel','cave','demonlands','forge','fortress','shadowrealm'].concat(GEN_ORDER);


/* ---------- extra decoration (stalls, banners, campfires, minecarts ...) ---------- */
const DECOR={
  town:[['stall',12,13,0],['stall',18,13,1],['banner',11,7,0],['banner',19,7,1],['lamppost',10,8],['lamppost',19,8],['lamppost',10,14],['lamppost',19,14],['flowerbed',14,12,0],['flowerbed',16,12,1],['flowerbed',13,5,1],['flowerbed',17,5,0],['sign',13,10]],
  farm:[['scarecrow',8,9],['log',26,13],['flowerbed',24,10,0],['sign',3,9],['campfire',29,9]],
  cemetery:[['skullpile',6,10],['skullpile',22,14],['banner',11,17,2],['banner',17,17,2]],
  crypt:[['skullpile',10,2],['skullpile',22,14],['brazier',10,5],['brazier',10,13],['brazier',20,5],['brazier',20,13]],
  forest:[['log',8,6],['log',23,16],['campfire',24,8],['sign',27,10]],
  grove:[['log',6,10],['log',20,14],['obelisk',11,12],['obelisk',17,12],['skullpile',4,8]],
  swamp:[['log',8,15],['log',18,6],['skullpile',15,8]],
  ruins:[['campfire',8,12],['skullpile',20,6],['obelisk',6,9],['banner',22,10,2]],
  mine:[['minecart',8,8],['minecart',13,12],['minecart',23,8],['brazier',2,6],['brazier',2,14],['skullpile',20,14]],
  mountains:[['campfire',10,8],['campfire',19,14],['sign',13,19],['skullpile',24,16]],
  cave:[['skullpile',6,4],['skullpile',10,13],['brazier',4,3],['brazier',4,13]],
  demonlands:[['obelisk',7,12],['obelisk',21,6],['brazier',11,14],['brazier',17,14],['skullpile',10,16]],
  fortress:[['banner',7,3,0],['banner',19,3,0],['banner',8,10,0],['banner',20,10,0],['brazier',11,13],['brazier',17,13],['brazier',11,18],['brazier',17,18]],
  shadowrealm:[['obelisk',11,9],['obelisk',17,9],['skullpile',6,18],['obelisk',8,14],['obelisk',20,14]],
  witchhut:[['skullpile',3,9]],
};
const TALLGRASS={town:12,farm:34,forest:44,grove:20,cemetery:10};
(function(){
  Object.keys(DECOR).forEach(id=>{
    const def=WORLD_MAPS[id]; if(!def) return;
    DECOR[id].forEach(d=>{
      const t=def.ground[d[2]]&&def.ground[d[2]][d[1]]; if(!t||!TILE_TYPES[t].walkable) return;
      if(def.objects.some(o=>o.x===d[1]&&o.y===d[2]&&objBlocks(o.type))) return;
      const o={x:d[1],y:d[2],type:d[0]}; if(d[3]!=null) o.fv=d[3]; def.objects.push(o);
    });
  });
  Object.keys(TALLGRASS).forEach(id=>{
    const def=WORLD_MAPS[id];
    scatterObjects(def.objects,rngFor('tg-'+id),1,1,def.width-2,def.height-2,'tallgrass',TALLGRASS[id],(x,y)=>{ const t=def.ground[y][x]; return t!=='grass'&&t!=='grass2'; });
  });
})();

/* ---- dekoracje w wygenerowanych lokacjach (miasta jak Rynek, mapy wg klimatu) ---- */
(function(){
  const CITY_DECOR=[['stall',12,13,0],['stall',18,13,1],['banner',11,7,0],['banner',19,7,1],['lamppost',10,8],['lamppost',19,8],['lamppost',10,14],['lamppost',19,14],['flowerbed',14,12,0],['flowerbed',16,12,1],['flowerbed',13,5,1],['flowerbed',17,5,0]];
  CITY_IDS.forEach(id=>{ if(id==='town') return; const def=WORLD_MAPS[id], dark=def.ground[0][0]!=='grass'&&def.ground[0][0]!=='sand';
    const ok=(d)=>{ const t=def.ground[d[2]]&&def.ground[d[2]][d[1]]; return t&&TILE_TYPES[t].walkable&&!def.objects.some(o=>o.x===d[1]&&o.y===d[2]&&objBlocks(o.type))&&!def.npcs.some(n=>n.x===d[1]&&n.y===d[2]); };
    CITY_DECOR.forEach(d=>{ if(!ok(d)) return; const type=(dark&&d[0]==='lamppost')?'brazier':(dark&&d[0]==='flowerbed')?'skullpile':d[0]; if(dark&&d[0]==='flowerbed') return; def.objects.push({x:d[1],y:d[2],type,...(d[3]!=null?{fv:d[3]}:{})}); });
  });
  const BY_AMB={farm:[['flowerbed',5],['log',2],['campfire',1],['sign',1]],cemetery:[['skullpile',3],['log',2],['sign',1]],swamp:[['skullpile',2],['log',3]],crypt:[['skullpile',4],['brazier',4]],mountains:[['campfire',2],['skullpile',2],['sign',1]],icecitadel:[['brazier',3],['skullpile',2]],forge:[['brazier',4],['obelisk',2],['skullpile',2]],demonlands:[['obelisk',2],['brazier',3],['skullpile',3]],fortress:[['banner',4],['brazier',4]],shadowrealm:[['obelisk',4],['skullpile',3]],dunes:[['skullpile',2],['campfire',1],['sign',1]]};
  const clear=(def,x,y)=>{ const t=def.ground[y]&&def.ground[y][x]; if(!t||!TILE_TYPES[t].walkable||t==='path'||t==='bridge') return false;
    if(def.objects.some(o=>o.x===x&&o.y===y)) return false;
    const near=(a)=>Math.abs(a.x-x)<=1&&Math.abs(a.y-y)<=1;
    if(def.npcs.some(near)||def.chests.some(near)||def.monsterSpawns.some(near)||near(def.spawn)) return false;
    if(def.portals.some(p=>x>=p.x-2&&x<=p.x+p.w+1&&y>=p.y-2&&y<=p.y+p.h+1)) return false; return true; };
  GEN_ORDER.forEach(id=>{ const def=WORLD_MAPS[id]; if(def.city) return; const r=rngFor('gdec-'+id);
    (BY_AMB[def.ambient]||[]).forEach(([type,n])=>{ for(let i=0;i<n;i++) for(let t=0;t<40;t++){ const x=1+Math.floor(r()*(def.width-2)), y=1+Math.floor(r()*(def.height-2)); if(!clear(def,x,y)) continue; const o={x,y,type}; if(type==='banner'||type==='flowerbed') o.fv=Math.floor(r()*3); def.objects.push(o); break; } });
    const g0=def.ground[0][0]; if(g0==='grass'||g0==='grass2') scatterObjects(def.objects,rngFor('tg-'+id),1,1,def.width-2,def.height-2,'tallgrass',30,(x,y)=>{ const t=def.ground[y][x]; return (t!=='grass'&&t!=='grass2')||!clear(def,x,y); });
  });
})();

// Safety net: clear any incidental scatter-decoration collisions with spawn points,
// NPCs, chests, or monster spawn markers (procedural scatter occasionally overlaps).
MAP_ORDER.forEach(id=>{
  const def=WORLD_MAPS[id];
  const reserved=[def.spawn, ...def.npcs, ...def.chests, ...def.monsterSpawns];
  def.objects = def.objects.filter(o=> !(objBlocks(o.type) && reserved.some(r=>r.x===o.x && r.y===o.y)));
});

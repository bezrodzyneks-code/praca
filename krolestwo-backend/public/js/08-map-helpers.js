/* ============================================================
   MAP BUILDING HELPERS
   ============================================================ */
function makeGround(w,h,base){ const g=[]; for(let y=0;y<h;y++){ g.push(new Array(w).fill(base)); } return g; }
function fillRect(grid,x0,y0,w,h,tile){ for(let y=y0;y<y0+h;y++){ if(!grid[y])continue; for(let x=x0;x<x0+w;x++){ if(x>=0&&x<grid[0].length&&y>=0&&y<grid.length) grid[y][x]=tile; } } }
function fillCircle(grid,cx,cy,r,tile){ for(let y=Math.max(0,cy-r);y<=cy+r;y++){ for(let x=Math.max(0,cx-r);x<=cx+r;x++){ if(!grid[y])continue; if((x-cx)**2+(y-cy)**2<=r*r && grid[0][x]!==undefined) grid[y][x]=tile; } } }
function pathLine(grid,x1,y1,x2,y2,tile,width){
  width=width||1;
  const steps=Math.max(Math.abs(x2-x1),Math.abs(y2-y1))*2;
  for(let i=0;i<=steps;i++){
    const t=i/steps; const x=Math.round(x1+(x2-x1)*t), y=Math.round(y1+(y2-y1)*t);
    fillRect(grid,x-Math.floor(width/2),y-Math.floor(width/2),width,width,tile);
  }
}
function scatterObjects(objects,rng,x0,y0,w,h,type,count,avoid){
  let placed=0,tries=0;
  while(placed<count && tries<count*20){
    tries++;
    const x=x0+Math.floor(rng()*w), y=y0+Math.floor(rng()*h);
    if(avoid && avoid(x,y)) continue;
    if(objects.some(o=>o.x===x&&o.y===y)) continue;
    objects.push({x,y,type});
    placed++;
  }
}
function lineBorder(objects,w,h,type,gaps){
  gaps=gaps||[];
  function inGap(side,pos){
    return gaps.some(g=>g.side===side && pos>=g.from && pos<=g.to);
  }
  for(let x=0;x<w;x++){ if(!inGap('n',x)) objects.push({x,y:0,type}); if(!inGap('s',x)) objects.push({x,y:h-1,type}); }
  for(let y=0;y<h;y++){ if(!inGap('w',y)) objects.push({x:0,y,type}); if(!inGap('e',y)) objects.push({x:w-1,y,type}); }
}
const NONBLOCKING_TYPES=new Set(['bush','reed','torch','portal','stairs','gravepath_marker','chest_closed','chest_open','mushroom','rubble','tallgrass','flowerbed','skullpile']);
function objBlocks(type){ return !NONBLOCKING_TYPES.has(type); }

const WORLD_MAPS={}; // id -> map def

/* ---------------- TOWN (lvl 1-5) ---------------- */
(function(){
  const w=30,h=22;
  const ground=makeGround(w,h,'grass');
  fillRect(ground,10,7,10,8,'path');
  pathLine(ground,15,2,15,7,'path',3);
  pathLine(ground,0,11,10,11,'path',3);
  pathLine(ground,19,11,29,11,'path',3);
  fillCircle(ground,15,11,2,'stone');
  const objects=[];
  lineBorder(objects,w,h,'fence',[{side:'n',from:13,to:17},{side:'w',from:9,to:13},{side:'e',from:9,to:13}]);
  // buildings (as wall blocks) with gaps for doors implied (NPC stands in front)
  function building(x,y,bw,bh){ fillRect(objects.map?null:null,0,0,0,0,0); }
  function buildBlock(x,y,bw,bh){
    for(let yy=y;yy<y+bh;yy++) for(let xx=x;xx<x+bw;xx++) objects.push({x:xx,y:yy,type:'woodwall'});
  }
  buildBlock(6,6,4,3);   // Kuźnia
  buildBlock(20,6,4,3);  // Alchemik
  buildBlock(6,14,4,3);  // Karczma
  buildBlock(20,14,4,3); // Kupiec
  objects.push({x:15,y:11,type:'well'});
  scatterObjects(objects,rngFor('town-deco'),1,1,w-2,h-2,'bush',10,(x,y)=>ground[y][x]!=='grass'&&ground[y][x]!=='grass2');
  scatterObjects(objects,rngFor('town-deco2'),1,1,w-2,h-2,'tree',6,(x,y)=>ground[y][x]!=='grass');
  objects.push({x:9,y:10,type:'torch'}); objects.push({x:9,y:12,type:'torch'});
  objects.push({x:15,y:2,type:'gate'});
  objects.push({x:15,y:7,type:'crystal'});
  WORLD_MAPS.town={
    id:'town', name:'Miasto — Rynek', levelRange:[1,5], width:w, height:h, ground, objects,
    ambient:'town',
    npcs:[
      {id:'kowal', name:'Kowal Harnad', x:8,y:9, role:'blacksmith', color:'#8a5a2c',
        lines:['Świeżo wykuta stal, spójrz tylko.'], shop:['sword1','sword2','armor1','armor2','helm1','helm2','boots1','boots2']},
      {id:'alchemik', name:'Alchemiczka Vess', x:22,y:9, role:'alchemist', color:'#5a2c8a',
        lines:['Mikstury na każdą okazję.'], shop:['potion1','potion2']},
      {id:'karczmarz', name:'Karczmarz Bron', x:8,y:17, role:'innkeeper', color:'#8a2c2c',
        lines:['Odpocznij, podróżniku. Uzdrowię cię za drobną opłatą.'], heal:true,
        quest:'q_rats'},
      {id:'kupiec', name:'Kupiec Aldous', x:22,y:17, role:'merchant', color:'#2c6a8a',
        lines:['Kupię i sprzedam wszystko, co się przyda.'], shop:['amulet1','ring1','cloak1','blade1','ring2','bag1'],
        quest:'q_lostcaravan'},
      {id:'straznik', name:'Strażnik Bramy', x:15,y:5, role:'guard', color:'#4a4a52',
        lines:['Za bramą czają się cienie. Bądź czujny.'], quest:'q_shadowlord'},
    ],
    monsterSpawns:[
      {id:'town_rat1', tpl:'rat', x:4,y:19, radius:3},
      {id:'town_rat2', tpl:'rat', x:26,y:5, radius:3},
    ],
    chests:[ {id:'town_chest1', x:15,y:9, loot:['potion1']} ],
    instances:[ {x:15,y:7, label:'Wejdź do Wieży Prób (Instancja)'} ],
    portals:[
      {x:14,y:1,w:3,h:1, targetMap:'cemetery', spawnX:14,spawnY:19, label:'Cmentarz'},
      {x:0,y:10,w:1,h:3, targetMap:'forest', spawnX:29,spawnY:11, label:'Las Cieni'},
      {x:29,y:10,w:1,h:3, targetMap:'farm', spawnX:2,spawnY:11, label:'Opuszczone Pola'},
    ],
    spawn:{x:12,y:10},
  };
})();

/* KEKIP CITY – 16.0.7 planned district landscaping / indexed collision. Coordinates in world tiles, unchanged projection. */
(function(root){'use strict';
const TILE=48,CHUNK=16,R=.24,SIZE=128,WIDTH=128,HEIGHT=128;
const project=(x,y)=>({x:(x-y)*TILE,y:(x+y)*TILE/2});
const inverse=(x,y)=>({x:(y*2+x)/(2*TILE),y:(y*2-x)/(2*TILE)});
const chunk=(x,y)=>[Math.floor(x/CHUNK),Math.floor(y/CHUNK)];
const districts=[{id:'city',x:0,y:0,w:WIDTH,h:HEIGHT}];
const zones=[{id:'park',name:'Gölet Çayırı',x:24,y:36,w:12,h:10},{id:'trade',name:'Ticaret Bölgesi',x:0,y:0,w:48,h:15},{id:'park',name:'KEKIP Parkı',x:0,y:25,w:24,h:13},{id:'pond',name:'Gölet ve İskele',x:24,y:22,w:16,h:13},{id:'civic',name:'Belediye ve Kültür',x:42,y:0,w:22,h:28},{id:'homes',name:'Konut Mahallesi',x:0,y:38,w:48,h:26},{id:'coast',name:'Sahil Bölgesi',x:48,y:32,w:32,h:32}];
const rect=(x,y,w,h)=>({x,y,w,h});const inRect=(x,y,r)=>x>=r.x&&y>=r.y&&x<r.x+r.w&&y<r.y+r.h;
const expansionZones=[{id:'south-gardens',name:'Güney Bahçeleri',x:0,y:64,w:38,h:28},{id:'south-quarter',name:'Yeni Şehir Mahallesi',x:38,y:64,w:74,h:28},{id:'south-residential',name:'Güney Konutları',x:0,y:96,w:68,h:32},{id:'future-district',name:'Yeni Bölge Rezervi',x:68,y:96,w:44,h:32}];
zones.push(...expansionZones);
const reserves=[{id:'garden-west',x:2,y:70,w:12,h:21},{id:'garden-east',x:20,y:70,w:17,h:21},{id:'homes-west',x:2,y:97,w:12,h:21},{id:'homes-east',x:20,y:97,w:17,h:21},{id:'future-plaza',x:42,y:97,w:24,h:21},{id:'future-east',x:73,y:97,w:18,h:21},{id:'future-coast',x:97,y:97,w:8,h:21}];
const plannedExits=[{id:'south-future',x:17,y:127,to:'residential',active:false},{id:'south-east-future',x:94,y:127,to:'harbor',active:false}];
const legacyRoads=[rect(1,13,61,2),rect(11,15,13,8),rect(15,1,4,62),rect(1,31,61,2),rect(1,36,61,2),rect(38,13,2,49),rect(48,1,3,62),rect(1,49,61,2),rect(1,59,61,2),rect(4,23,4,2),rect(26,13,2,5),rect(53,20,2,19),rect(15,63,4,65),rect(38,63,3,65),rect(48,63,3,5),rect(1,65,58,3),rect(1,92,105,4),rect(1,119,105,3),rect(68,80,4,48),rect(92,90,4,38)];
const parkPaths=[rect(4,26,19,1),rect(9,27,1,9),rect(20,23,1,8),rect(23,26,2,4),rect(40,27,8,2),rect(54,38,2,20)];
function legacyRoadAt(x,y){return legacyRoads.some(r=>inRect(x,y,r))}
// East coastline: walkable sand and a land-to-water pier, no swimming yet.
function shoreX(y){if(y>=64)return Math.min(112,60+Math.floor((y-64)*2));return y<28?64:y>=32?60:64-Math.floor(y-28);}
function isSea(x,y){return x>=shoreX(y);}
function legacySurface(x,y){if(isSea(x,y))return 'pond-water';if(y>=64){const shore=shoreX(y);if(x>=shore-3)return 'pond-shore';if(x>=shore-6)return 'paving';if(legacyRoadAt(x,y))return 'paving';return 'grass';}if(y>=32&&x>=57)return 'pond-shore';if(y>=32&&x>=54&&x<57)return 'paving';if(inRect(x,y,zones[0]))return 'grass';if(inRect(x,y,rect(2,23,6.5,6)))return 'wood-terrace';if(legacyRoadAt(x,y))return y>=36&&y<38||y>=49?'cobble':'paving';if(parkPaths.some(r=>inRect(x,y,r)))return 'park-path';return 'grass';}

// A pedestrian network is reserved before any prop is placed. The fountain and pond
// are fixed landmarks: paths use the plaza perimeter and bypass the water.
// Cross-sections are measured in tiles, excluding the sidewalks.
const eastWest=(role,x,y,length,width)=>({...rect(x,y,length,width),role});
const northSouth=(role,x,y,length,width)=>({...rect(x,y,width,length),role});
const localEastWest=(x,y,length)=>eastWest('local',x,y,length,2);
const localNorthSouth=(x,y,length)=>northSouth('local',x,y,length,2);
const roads=[
 eastWest('main',1,12,61,3),northSouth('main',15,1,14,3),northSouth('main',15,15,17,3),

 eastWest('main',1,47,56,2),northSouth('main',38,13,50,2),
 northSouth('main',48,1,67,3),localEastWest(1,59,56),
 northSouth('main',15,32,96,3),northSouth('main',38,63,65,3),
 eastWest('main',1,68,58,2),eastWest('main',1,92,105,4),eastWest('main',1,119,105,3),
 northSouth('main',68,80,48,4),northSouth('main',92,90,38,4)
];
const footpaths=[rect(11,26,4,1),rect(11,27,1,4),rect(10,34,5,1),rect(24,27,1,6),rect(29,33,2,3),rect(23,31,2,2),rect(28,15,1,5),rect(36,15,1,5),rect(40,27,8,1),rect(51,43,6,1),rect(51,54,6,1),rect(18,38,6,1),rect(1,69,1,23),rect(19,69,1,23),rect(37,69,1,23),rect(19,97,1,22),rect(37,97,1,22),rect(67,97,1,22),rect(23,23,1,4),rect(49,76,19,1),rect(67,76,1,5),rect(12,20,3,1)];
const walkGrid=new Uint8Array(WIDTH*HEIGHT);
const gridAt=(x,y)=>x>=0&&y>=0&&x<WIDTH&&y<HEIGHT?walkGrid[y*WIDTH+x]:0;
function rectTouch(x,y,r,pad=0){return x<r.x+r.w+pad&&x+1>r.x-pad&&y<r.y+r.h+pad&&y+1>r.y-pad;}
const fountain={x:30,y:41,w:2.6,h:2.6};
const fixedGround=[rect(26,21,12,10),rect(fountain.x-fountain.w/2,fountain.y-fountain.h/2,fountain.w,fountain.h)];
const reservedTile=(x,y)=>reserves.some(r=>rectTouch(x,y,r));
function landTile(x,y){return x>=0&&y>=0&&x<WIDTH&&y<HEIGHT&&!isSea(x+.99,y+.01)&&!isSea(x+.99,y+.99);}
function beachTile(x,y){return y>=32&&x>=shoreX(y)-3;}
function fixedTile(x,y){return fixedGround.some(r=>rectTouch(x,y,r,.24));}
function promenadeTile(x,y){return y>=32&&x>=shoreX(y)-7&&x<shoreX(y)-3;}
for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
 if(!landTile(x,y)||beachTile(x,y)||fixedTile(x,y)||reservedTile(x,y))continue;
 const cx=x+.5,cy=y+.5;
 if(roads.some(r=>inRect(cx,cy,r))||promenadeTile(x,y))walkGrid[y*WIDTH+x]=1;
 else if(footpaths.some(r=>inRect(cx,cy,r)))walkGrid[y*WIDTH+x]=3;
}
for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
 if(gridAt(x,y)||!landTile(x,y)||beachTile(x,y)||fixedTile(x,y)||reservedTile(x,y)||inRect(x+.5,y+.5,zones[0]))continue;
 if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>gridAt(x+dx,y+dy)===1&&roads.some(r=>r.role==='main'&&inRect(x+dx+.5,y+dy+.5,r))))walkGrid[y*WIDTH+x]=2;
}
function walkClass(x,y){return ['none','road','sidewalk','path'][gridAt(Math.floor(x),Math.floor(y))]||'none';}
function roadAt(x,y){return walkClass(x,y)==='road';}
function pedestrianAt(x,y){return walkClass(x,y)!=='none';}
function roadRoleAt(x,y){
 const ix=Math.floor(x),iy=Math.floor(y),type=gridAt(ix,iy);
 if(type===2)return 'sidewalk';
 if(type===3)return 'footpath';
 if(type!==1)return null;
 if(promenadeTile(ix,iy))return 'promenade';
 const cx=ix+.5,cy=iy+.5;
 if(roads.some(r=>r.role==='plaza-edge'&&inRect(cx,cy,r)))return 'plaza-edge';
 if(roads.some(r=>r.role==='main'&&inRect(cx,cy,r)))return 'main';
 return 'local';
}
const cafeTerrace=rect(2,30,10,6);
const marketSquare=rect(29,16,7,4);
const neighborhoodGreen=rect(19,51,4,5);
const centralLawns=[rect(7,27,7,5),rect(19,22,5,8)];
function surface(x,y){
 if(isSea(x,y))return 'pond-water';
 if(y>=32&&x>=shoreX(y)-3)return 'pond-shore';
 if(inRect(x,y,zones[0]))return 'grass';
 if(inRect(x,y,marketSquare))return 'paving';
 if(inRect(x,y,cafeTerrace))return 'wood-terrace';
 if(inRect(x,y,neighborhoodGreen)&&!pedestrianAt(x,y))return 'park-path';
 const type=walkClass(x,y);
 if(type==='sidewalk')return 'cobble';
 if(type==='road')return 'paving';
 if(type==='path')return 'park-path';
 if(inRect(x,y,cafeTerrace))return 'wood-terrace';
 return 'grass';
}

// District boundaries and visual identity are shared by the mini-map and future landscaping.
const districtStyles=Object.freeze({
 plaza:{name:'KEKIP Meydanı',use:'social',color:'#a5b48b',trees:'formal'},
 trade:{name:'Ticaret ve Oyun Merkezi',use:'commercial',color:'#a1ac89',trees:'street'},
 civic:{name:'Kültür Mahallesi',use:'civic',color:'#9eae9a',trees:'formal'},
 park:{name:'KEKIP Parkı',use:'park',color:'#779b68',trees:'clusters'},
 pond:{name:'Gölet ve İskele',use:'waterfront',color:'#8ca878',trees:'low'},
 homes:{name:'Konut Mahallesi',use:'residential',color:'#9bb58c',trees:'street'},
 coast:{name:'Sahil Bölgesi',use:'waterfront',color:'#b4ba90',trees:'open'},
 'south-gardens':{name:'Güney Bahçeleri',use:'park',color:'#91ad7a',trees:'clusters'},
 'south-quarter':{name:'Yeni Şehir Mahallesi',use:'mixed',color:'#a7b48f',trees:'street'},
 'south-residential':{name:'Güney Konutları',use:'residential',color:'#9cb592',trees:'street'},
 'future-district':{name:'Yeni Bölge Rezervi',use:'reserve',color:'#a5ba89',trees:'none'},
 'south-coast':{name:'Güney Sahili',use:'waterfront',color:'#b4ba90',trees:'open'},
 sea:{name:'KEKIP Denizi',use:'water',color:'#4e9db4',trees:'none'},
 streets:{name:'Şehir Sokakları',use:'mixed',color:'#90a77d',trees:'street'}
});
function districtAt(x,y){
 if(isSea(x,y)&&!onDeck(x,y))return 'sea';
 if(y>=64){if(x>=shoreX(y)-6)return 'south-coast';return expansionZones.find(r=>inRect(x,y,r))?.id||'streets';}
 return [zones[0],zones[6],zones[5],zones[3],zones[2],zones[4],zones[1]].find(r=>inRect(x,y,r))?.id||'streets';
}
function districtName(x,y){return districtStyles[districtAt(x,y)].name;}
const objects=[];function add(id,kind,x,y,w,h,extra={}){objects.push({id,kind,x,y,w,h,...extra});}
function building(id,x,y,w,h,action){add(id,'building',x,y,w,h,action?{action,entry:{x,y:y+h/2+.8}}:id.startsWith('house')?{style:'house'}:{});}
function bench(id,x,y){add(id,'bench',x,y,1.8,.7,{action:'sit',entry:{x,y:y+1}})}
building('shop',8,9,7,6,'shop');building('games',26,9,8,6,'games');building('atelier',18,7,5,5);building('library',36,9,6,6);building('cafe',5,20,5,5);building('townhall',56,9,7,6);
[[6,43],[12,55],[27,43],[34,55],[43,43],[43,55],[25,55],[6,55]].forEach(([x,y],i)=>building('house'+(i+1),x,y,5,5));
add('city-fountain','fountain',fountain.x,fountain.y,fountain.w,fountain.h);add('pond','water',32,26,12,10);add('pond-waterfall','waterfall',32,22.4,3.6,2.2);add('pier','pier',25.5,26,3,2,{action:'fish',entry:{x:25.5,y:26}});
bench('plaza-bench-west',12,19);bench('plaza-bench-east',22,19);bench('bench1',13,23);bench('bench2',19,29);bench('park-bench-3',7,29);bench('park-bench-4',13,35);bench('home-bench',22,46);bench('civic-bench',57,25);
add('park-gazebo','gazebo',5,34,3,3);add('park-arch','arch',10,34,2,.8);add('market-stall','market',34,19,5,5,{facing:'east',label:'KEKIP PAZAR'});add('civic-notice','notice',53,16,1.4,.6);add('plaza-clock','clock',15.05,21.35,.5,.5);add('cafe-bike-rack','rack',1.4,24,1.8,.8);
for(const [i,[x,y,lampStyle]] of [[14,12],[20,12],[14.5,19.75,'single'],[19.5,19.75,'single'],[14,25],[21.5,29.5],[14,34],[20,34],[28,35],[42,34],[47,14,'double'],[53,14,'double'],[47,49],[53,49],[20,49],[20,59],[38,59],[53,59]].entries())add('lamp'+i,'lamp',x,y,.28,.28,lampStyle?{lampStyle}:undefined);
for(const [i,[x,y]] of [[12,16],[18.95,21.35],[9,20],[9,22],[16,28],[22,34],[40,22],[40,30],[8,24],[2,29],[8,26],[52,12.7],[60,12.7],[27,17],[31,17],[24,46]].entries())add('planter-'+i,'planter',x,y,.75,.75);
for(const [i,[x,y]] of [[2.9,25.3],[2.85,22.55]].entries())add('cafe-table-'+i,'cafeTable',x,y,1.4,1.4);
for(const [i,[x,y,label]] of [[13,14,'MEYDAN'],[23,24,'GÖLET'],[9,17,'KAFE'],[30,14,'MERKEZ'],[47,32,'SAHİL'],[21,38,'KONUTLAR']].entries())add('sign-'+i,'sign',x,y,.45,.45,{label});
for(const [i,[x,y]] of [[11,18],[23,21],[24,30],[52,16],[21,49]].entries())add('bin-'+i,'bin',x,y,.45,.45);
for(const [i,[x,y]] of [[10,15],[28,14],[1.5,21]].entries())add('bike-'+i,'bike',x,y,1.1,.45);
add('coast-pier','pier',60.4,44,5.6,2.2,{action:'fish',entry:{x:62.5,y:44},cast:{x:64.7,y:44},coastal:true});
bench('coast-bench-west',54,41);bench('coast-bench-south',54,54);
for(let i=0;i<3;i++)add('coast-lamp-'+(i+1),'lamp',56.4,40+i*8,.28,.28);
add('coast-planter-1','planter',54,47,.75,.75);add('coast-planter-2','planter',54,57,.75,.75);
add('coast-sign','sign',53,44,.45,.45,{label:'İSKELE'});
const overlaps=(a,b,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.y-b.y)<(a.h+b.h)/2+pad;
const entryClear=(o)=>!objects.some(a=>a.entry&&Math.hypot(a.entry.x-o.x,a.entry.y-o.y)<1.5);
function collisionBody(o){return o.collision?{x:o.x+o.collision.dx,y:o.y+o.collision.dy,w:o.collision.w,h:o.collision.h}:o;}
function inside(x,y,o,r=0){o=collisionBody(o);return Math.abs(x-o.x)<o.w/2+r&&Math.abs(y-o.y)<o.h/2+r}

// Move obstructing objects, retaining identifiers, interaction offsets and all art.
const fixedIds=new Set(['city-fountain','pond','pond-waterfall','pier','coast-pier']);
const placementOrigins=new Map();
function footprint(o,pad=0){return {x:o.x-o.w/2-pad,y:o.y-o.h/2-pad,w:o.w+2*pad,h:o.h+2*pad};}
function intersects(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function blocksWalk(o){const f=footprint(o,R+.02);for(let y=Math.floor(f.y);y<Math.ceil(f.y+f.h);y++)for(let x=Math.floor(f.x);x<Math.ceil(f.x+f.w);x++)if(gridAt(x,y)&&rectTouch(x,y,f))return true;return false;}
function placeProps(){
 const placed=objects.filter(o=>fixedIds.has(o.id)), movable=objects.filter(o=>!fixedIds.has(o.id)).sort((a,b)=>(a.kind==='building'?0:a.entry?1:a.kind==='tree'?3:2)-(b.kind==='building'?0:b.entry?1:b.kind==='tree'?3:2));
 const inLand=(x,y)=>x>=R&&y>=R&&x<=WIDTH-R&&y<=HEIGHT-R&&!isSea(x+R,y-R)&&!isSea(x+R,y+R);
 const offsets=[{x:0,y:0}];for(let dx=-16;dx<=16;dx+=.5)for(let dy=-16;dy<=16;dy+=.5)if(dx||dy)offsets.push({x:dx,y:dy});
 offsets.sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y));
 function valid(o){
  const f=footprint(o,R+.02);
  if(f.x<R||f.y<R||f.x+f.w>WIDTH-R||f.y+f.h>HEIGHT-R||blocksWalk(o)||reserves.some(r=>intersects(f,r)))return false;
  for(let y=Math.floor(f.y);y<=Math.ceil(f.y+f.h);y++)if(isSea(f.x+f.w,Math.min(HEIGHT-.01,y)))return false;
  if(placed.some(a=>intersects(footprint(o,.10),footprint(a,.10))||a.entry&&inside(a.entry.x,a.entry.y,o,R)))return false;
  if(o.entry&&(!inLand(o.entry.x,o.entry.y)||placed.some(a=>a.kind!=='pier'&&inside(o.entry.x,o.entry.y,a,R))))return false;
  return true;
 }
 for(const original of movable){
  const frontageSeeds={atelier:{x:44,y:7.5},cafe:{x:8,y:27},house1:{x:8,y:20},house2:{x:23,y:20},house3:{x:7,y:54},house4:{x:27,y:54},house5:{x:44,y:40},house6:{x:44,y:76},house7:{x:47,y:87},house8:{x:58,y:87}};const seed=frontageSeeds[original.id]||original;
  let found=null;
  for(const off of offsets){const p={x:seed.x+off.x,y:seed.y+off.y},dx=p.x-original.x,dy=p.y-original.y,o={...original,x:p.x,y:p.y,...(original.entry?{entry:{x:original.entry.x+dx,y:original.entry.y+dy}}:{})};if(valid(o)){found=o;break;}}
  if(!found)throw Error('No planned placement: '+original.id);
  placementOrigins.set(original,{x:original.x,y:original.y});
  Object.assign(original,found);placed.push(original);
 }
}
placeProps();

function onDeck(x,y,coastal=true){
 return decks.some(o=>Boolean(o.coastal)===coastal&&Math.abs(x-o.x)<=o.w/2-R&&Math.abs(y-o.y)<=o.h/2-R);
}
// Static world footprints indexed by 4x4 cells, expanded by player radius.
const CELL=4,solidCells=new Map(),entryObjects=objects.filter(o=>o.entry),decks=objects.filter(o=>o.kind==='pier');
const cellKey=(x,y)=>Math.floor(x/CELL)+':'+Math.floor(y/CELL);
let spatialRevision=0;
function rebuildSpatial(){solidCells.clear();for(const o of objects){if(o.kind==='pier'||o.kind==='cafeSeat'||o.kind==='rentalSign'||o.backgroundVisual)continue;const b=collisionBody(o);for(let i=Math.floor((b.x-b.w/2-R)/CELL);i<=Math.floor((b.x+b.w/2+R)/CELL);i++)for(let j=Math.floor((b.y-b.h/2-R)/CELL);j<=Math.floor((b.y+b.h/2+R)/CELL);j++){const k=i+':'+j;let bucket=solidCells.get(k);if(!bucket)solidCells.set(k,bucket=[]);bucket.push(o);}}entryObjects.splice(0,entryObjects.length,...objects.filter(o=>o.entry));decks.splice(0,decks.length,...objects.filter(o=>o.kind==='pier'));spatialRevision++;}
rebuildSpatial();
const pondControlPoints=[
 [-.50,-.20],[-.46,-.34],[-.34,-.45],[-.15,-.49],[.05,-.47],[.24,-.49],[.40,-.39],
 [.48,-.23],[.49,-.05],[.46,.12],[.48,.25],[.39,.40],[.22,.48],[.04,.46],
 [-.15,.49],[-.32,.44],[-.43,.36],[-.49,.23],[-.50,.10]
];
// Chamfer each bend once. The straight western run keeps the pier approach aligned.
const pondContour=pondControlPoints.flatMap(([x,y],i)=>{
 const [nx,ny]=pondControlPoints[(i+1)%pondControlPoints.length];
 return [[x+(nx-x)*.23,y+(ny-y)*.23],[x+(nx-x)*.77,y+(ny-y)*.77]];
});
function pondOutline(o,margin=0){
 return pondContour.map(([x,y])=>[o.x+x*(o.w+margin*2),o.y+y*(o.h+margin*2)]);
}
function pondContains(o,x,y,margin=0){
 if(Math.abs(x-o.x)>o.w/2+margin||Math.abs(y-o.y)>o.h/2+margin)return false;
 let inside=false;
 for(let i=0,j=pondContour.length-1;i<pondContour.length;j=i++){
  const [au,av]=pondContour[i],[bu,bv]=pondContour[j];
  const ax=o.x+au*o.w,ay=o.y+av*o.h,bx=o.x+bu*o.w,by=o.y+bv*o.h;
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  if(margin>0){
   const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
   if(Math.hypot(x-ax-t*dx,y-ay-t*dy)<=margin)return true;
  }
 }
 return inside;
}
function free(x,y){if(Math.abs(x-14)<.82&&Math.abs(y-19)<.55)return false;return Number.isFinite(x)&&Number.isFinite(y)&&x>=R&&y>=R&&x<=WIDTH-R&&y<=HEIGHT-R&&(!isSea(x+R,y-R)&&!isSea(x+R,y+R)||onDeck(x,y))&&!(solidCells.get(cellKey(x,y))||[]).some(o=>(o.id==='pond'?pondContains(o,x,y,R)&&!onDeck(x,y,false):inside(x,y,o,R)));}
function move(p,dx,dy){if(!Number.isFinite(dx)||!Number.isFinite(dy))return p;const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.1));for(let i=0;i<n;i++){if(free(p.x+dx/n,p.y))p.x+=dx/n;if(free(p.x,p.y+dy/n))p.y+=dy/n;}return p;}
function interactionApproach(p,target,walk=move,canStand=free){
 const {entry}=target;
 if(!canStand(entry.x,entry.y))return null;
 const probe={x:p.x,y:p.y};
 walk(probe,entry.x-probe.x,entry.y-probe.y);
 return Math.hypot(probe.x-entry.x,probe.y-entry.y)<=1e-6?entry:null;
}
function nearestInteraction(p,entries,walk=move,canStand=free){
 let best=null,d=1.3;
 for(const o of entries){
  const distance=Math.hypot(p.x-o.entry.x,p.y-o.entry.y);
  const reach=o.kind==='cafeSeat'?.85:o.action==='rest'?1.1:1.3;
  if(distance>=d||distance>reach||!interactionApproach(p,o,walk,canStand))continue;
  best=o;d=distance;
 }
 return best;
}
function nearby(p){return nearestInteraction(p,entryObjects);}
function visible(p,w,h,zoom=1){const r=Math.ceil((w+h)/(TILE*zoom))+4;return {minX:Math.max(0,Math.floor(p.x-r)),maxX:Math.min(WIDTH,Math.ceil(p.x+r)),minY:Math.max(0,Math.floor(p.y-r)),maxY:Math.min(HEIGHT,Math.ceil(p.y+r))};}

 // Plan building plots around the existing safe footprints; facade rotation is deferred
 // until matching artwork exists. Active shop/game entries are not changed here.
const facingVectors={south:[0,1],north:[0,-1],east:[1,0],west:[-1,0]};
const buildingPlan={
 shop:['trade','commercial','south'],games:['trade','entertainment','south'],
 atelier:['civic','workshop','south'],library:['trade','culture','south'],
 cafe:['park','cafe','east'],townhall:['civic','civic','south'],
 house1:['homes','residential','east'],house2:['homes','residential','south'],
 house3:['homes','residential','south'],house4:['homes','residential','south'],
 house5:['homes','residential','east'],house6:['south-quarter','residential','east'],
 house7:['south-quarter','residential','south'],house8:['south-quarter','residential','south']
};
const reserveUses={
 'garden-west':['south-gardens','community-garden'],'garden-east':['south-gardens','park'],
 'new-quarter':['south-quarter','mixed-use'],'homes-west':['south-residential','player-homes'],
 'homes-east':['south-residential','player-homes'],'future-plaza':['south-residential','social-plaza'],
 'future-east':['future-district','expansion'],'future-coast':['future-district','harbor-services']
};
const parcels=[],parcelById=new Map();
function addParcel(p){if(parcelById.has(p.id))throw Error('Duplicate parcel '+p.id);parcels.push(p);parcelById.set(p.id,p);}
function frontage(o,facing){
 const [dx,dy]=facingVectors[facing],distance=(dx?o.w:o.h)/2+.8;
 const door={x:o.x+dx*distance,y:o.y+dy*distance};
 const approach=[];
 for(let t=0;t<=8;t+=.25){const x=door.x+dx*t,y=door.y+dy*t;
  if(!free(x,y))return null;approach.push({x,y});
  if(pedestrianAt(x,y))return {facing,door,road:{x,y},approach};
 }return null;
}
for(const o of objects.filter(o=>o.kind==='building')){
 const [district,use,facing]=buildingPlan[o.id]||[];
 if(!districtStyles[district]||!facingVectors[facing])throw Error('Missing plan '+o.id);
 const front=frontage(o,facing);if(!front)throw Error('Blocked frontage '+o.id);
 const p={id:'lot-'+o.id,buildingId:o.id,district,use,status:'occupied',...footprint(o,.10),front};
 addParcel(p);
}
for(const r of reserves){const [district,use]=reserveUses[r.id];addParcel({...r,district,use,status:'reserved'});}
function parcelAt(x,y){return parcels.find(p=>p.status==='occupied'&&inRect(x,y,p))||parcels.find(p=>inRect(x,y,p))||null;}
function parcelForBuilding(id){return parcelById.get('lot-'+id)||null;}
function landUseAt(x,y){const p=parcelAt(x,y);return p?p.use:pedestrianAt(x,y)?'pedestrian':districtStyles[districtAt(x,y)].use;}


const treeSizes=Object.freeze({small:{scale:.70,foot:.55},medium:{scale:1,foot:.80},large:{scale:1.32,foot:1.08},landmark:{scale:1.65,foot:1.32}});
const landscapeBeds=[],landscapeReport={trees:0,shrubs:0,flowerBeds:0,skipped:0,byDistrict:{},bySize:{}};
const protectedApproaches=parcels.filter(p=>p.front).flatMap(p=>p.front.approach);
// Reserve space for the visible doorway as well as the walkable ground.
const doorwayViews=objects.filter(o=>o.kind==='building').flatMap(o=>
 [parcelForBuilding(o.id).front.door,o.entry].filter(Boolean).map(p=>project(p.x,p.y)));
function treeClearsDoorways(o){
 const foot=project(o.x,o.y),scale=o.visualScale||1;
 const width=(o.species==='tree-pine'?90:142)*scale;
 return doorwayViews.every(door=>{
  const depth=foot.y-door.y;
  return depth<=0||depth>width*1.35||Math.abs(foot.x-door.x)>=width/2+TILE/2;
 });
}
const gateClear=[{x:0,y:11,w:4,h:6},{x:14,y:123,w:6,h:5},{x:91,y:123,w:6,h:5}];
function plantingSafe(o,extra=.12){
 const f=footprint(o,R+extra);
 if(f.x<.5||f.y<.5||f.x+f.w>WIDTH-.5||f.y+f.h>HEIGHT-.5||blocksWalk({...o,w:o.w+extra*2,h:o.h+extra*2}))return false;
 if(reserves.some(r=>intersects(f,r))||gateClear.some(r=>intersects(f,r)))return false;
 if(protectedApproaches.some(p=>inside(p.x,p.y,o,R+.45)))return false;
 if(objects.some(a=>intersects(footprint(a,a.kind==='building'?.55:.15),f)||a.entry&&inside(a.entry.x,a.entry.y,o,R+.65)))return false;
 for(let x=f.x;x<=f.x+f.w+.01;x+=Math.min(.25,f.w))for(let y=f.y;y<=f.y+f.h+.01;y+=Math.min(.25,f.h))if(surface(x,y)!=='grass')return false;
 return surface(f.x+f.w,f.y+f.h)==='grass'&&surface(f.x+f.w,f.y)==='grass'&&surface(f.x,f.y+f.h)==='grass';
}
const speciesByDistrict={trade:['tree-green','tree-gold'],civic:['tree-cherry','tree-green'],park:['tree-cherry','tree-wisteria','tree-green','tree-maple','tree-pine'],homes:['tree-green','tree-maple','tree-gold'],pond:['tree-wisteria','tree-green'],coast:['tree-green'],'south-gardens':['tree-maple','tree-green','tree-cherry'],'south-quarter':['tree-green','tree-gold'],'south-residential':['tree-green','tree-maple'],streets:['tree-green','tree-gold'],plaza:['tree-cherry'],'south-coast':['tree-green']};
function plantTree(x,y,species,size,group){
 const s=treeSizes[size],district=districtAt(x,y);
 if(!s||!speciesByDistrict[district]?.includes(species)){landscapeReport.skipped++;return false;}
 const o={id:'landscape-tree-'+group+'-'+landscapeReport.trees,kind:'tree',x,y,w:s.foot,h:s.foot,species,sizeClass:size,visualScale:s.scale,district,group};
 if(!treeClearsDoorways(o)||!plantingSafe(o,.12)||objects.some(a=>a.kind==='tree'&&Math.hypot(a.x-x,a.y-y)<(a.w+o.w)*.5+1.25)){landscapeReport.skipped++;return false;}
 objects.push(o);landscapeReport.trees++;landscapeReport.byDistrict[district]=(landscapeReport.byDistrict[district]||0)+1;landscapeReport.bySize[size]=(landscapeReport.bySize[size]||0)+1;return true;
}
function row(group,x,y,dx,dy,count,species,size='medium'){
 const palette=Array.isArray(species)?species:[species];
 const sizes=Array.isArray(size)?size:[size];
 let planted=0;
 for(let i=0;i<count;i++){
  if(plantTree(x+dx*i,y+dy*i,palette[planted%palette.length],sizes[planted%sizes.length],group))planted++;
 }
}
function grove(group,points){for(const [x,y,species,size] of points)plantTree(x,y,species,size,group);}
function bed(group,x,y,species,scale=.9){
 const o={id:'landscape-bed-'+group+'-'+landscapeBeds.length,kind:'flowerbed',x,y,w:.30*scale,h:.30*scale,species,visualScale:scale};
 if(!plantingSafe(o,.02)||landscapeBeds.some(b=>Math.hypot(x-b.x,y-b.y)<.65)){landscapeReport.skipped++;return false;}
 landscapeBeds.push(o);landscapeReport.flowerBeds++;if(species.startsWith('shrub'))landscapeReport.shrubs++;return true;
}
// Civic focal points first: reserve the large silhouettes before planting rows.
grove('landmarks',[[44,2,'tree-cherry','landmark'],[34,41.5,'tree-green','landmark'],[4,3,'tree-green','large']]);
row('trade-north',8,2,5,0,8,['tree-green','tree-gold'],'medium');
row('trade-side',22,3,5,0,4,'tree-gold','small');
row('civic-avenue',45,3,0,5,5,'tree-cherry','medium');
row('civic-edge',58,3,0,5,5,'tree-green','medium');
// Small park planting pockets: search only within named local garden plots.
const pockets=[['park-west',2,27,4,4],['park-middle',8,28,4,4],['park-east-lawn',20,26,3,4]];
for(const [group,x,y,w,h] of pockets){
 let n=0;
 for(let py=y+.5;py<y+h&&n<3;py+=.5)for(let px=x+.5;px<x+w&&n<3;px+=.5){
 if(districtAt(px,py)!=='park')continue;
 if(plantTree(px,py,['tree-cherry','tree-wisteria','tree-maple'][n%3],'small',group))n++;
 }
}
grove('park-east',[[22,28.5,'tree-cherry','small'],[20,27,'tree-green','medium']]);
grove('pond-border',[[27,22,'tree-wisteria','medium'],[30,22,'tree-green','small'],[35,22,'tree-wisteria','medium'],[36,34,'tree-green','small'],[25,34,'tree-green','small']]);
row('homes-north',2.5,40,4,0,12,'tree-green',['small','large','medium']);
row('homes-middle',3,46,5,0,9,'tree-maple','small');
row('homes-south',3,57,5,0,9,'tree-gold','medium');
row('homes-boundary',3,62,6,0,8,'tree-green','large');
grove('south-quarter-edge',[
 [43,70.5,'tree-gold','medium'],[46.25,71.3,'tree-green','large'],
 [57.5,71.25,'tree-gold','small'],[61,70.5,'tree-green','medium']
]);
grove('south-homes-west',[
 [2.7,124,'tree-maple','small'],[3.45,126.25,'tree-green','medium']
]);
grove('south-homes-central',[
 [22.6,123.9,'tree-green','medium'],[23,126.4,'tree-maple','small'],[26.4,125.2,'tree-green','large']
]);
grove('south-homes-east',[
 [45.1,123.9,'tree-maple','medium'],[45.8,126.3,'tree-green','small'],[50,125.4,'tree-green','large']
]);
// Flower beds are decorative and non-solid; plant only in explicitly designated gardens.
for(const [group,cx,cy] of [['park-west',3,29],['park-central',12,28.5],['park-east',21.5,28.5],['pond-north',30,20.5],['pond-south',33,34.5],['civic',44,19.5],['housing',10,46],['south',8,69]]){
 for(let i=0;i<7;i++){const angle=(i-3)*.48,dist=1.2+(i%2)*.35;bed(group,cx+Math.cos(angle)*dist,cy+Math.sin(angle)*dist,['shrub-pink','daisies','shrub-green','shrub-blue'][i%4],.8+(i%3)*.15);}
}
for(const [group,x,y,w,h] of pockets){let n=0;for(let py=y+.4;py<y+h&&n<6;py+=.6)for(let px=x+.4;px<x+w&&n<6;px+=.6){if(districtAt(px,py)==='park'&&bed(group,px,py,['daisies','shrub-pink','shrub-blue'][n%3],.8))n++;}}
rebuildSpatial();


/* 17.0.3 – the central civic square. Forecourt is purely visual and shares
   the existing pedestrian network. Solid furniture stays off protected paths. */
const plazaPlan=Object.freeze({
 bounds:{x:24,y:36,w:12,h:10},
 original:{x:24,y:36,w:12,h:10},
 center:{x:fountain.x,y:fountain.y},
 entrances:{northSouth:[26,29],eastWest:[37,39]},
 palette:{stone:'#d6c7b6',inlay:'#887397',gold:'#c6a46b',rim:'#eee2cb'},
 furniture:[
  {id:'plaza-royal-planter-west',kind:'planter',x:15,y:20.5,w:.5,h:.5,plazaStyle:'flowers'},
  {id:'plaza-royal-planter-east',kind:'planter',x:19,y:20.5,w:.5,h:.5,plazaStyle:'flowers'},
  {id:'plaza-royal-bench',kind:'bench',x:14.65,y:18.2,w:.7,h:1.8,action:'sit',entry:{x:15.65,y:18.2}},
  {id:'plaza-east-apron-bench',kind:'bench',x:19.35,y:18.2,w:.7,h:1.8,action:'sit',entry:{x:18.35,y:18.2}}
 ]
});
function plazaPropSafe(o){
 if(blocksWalk(o)||!inRect(o.x,o.y,plazaPlan.original))return false;
 if(objects.some(a=>overlaps(a,o,.22)||a.entry&&inside(a.entry.x,a.entry.y,o,R+.04)))return false;
 if(protectedApproaches.some(p=>inside(p.x,p.y,o,R+.04)))return false;
 return !o.entry||free(o.entry.x,o.entry.y)&&!inside(o.entry.x,o.entry.y,o,R);
}
const plazaReport={added:[],rejected:[]};
for(const o of plazaPlan.furniture){if(!plazaPropSafe(o)){plazaReport.rejected.push(o.id);continue;}objects.push({...o,entry:o.entry?{...o.entry}:undefined});plazaReport.added.push(o.id);}
rebuildSpatial();
function plazaTile(x,y){return false;

 if(!Number.isInteger(x)||!Number.isInteger(y)||!inRect(x+.5,y+.5,plazaPlan.bounds))return false;
 const s=surface(x+.5,y+.5);
 return s==='plaza'||s==='paving'||s==='cobble'||s==='park-path';
}


/* 17.0.4: public botanical garden on non-reserved land, with protected paths. */
const gardenZones=[{id:'botanical',name:'Botanik Bahçesi',x:73,y:82,w:14,h:9},{id:'pond-garden',name:'Gölet Bahçesi',x:32,y:16,w:5,h:6},{id:'civic-garden',name:'Kültür Bahçesi',x:59,y:17,w:4,h:10}];
const gardenPaths=[],gardenKeys=new Set(),gardenReport={paths:0,trees:0,beds:0,benches:0,features:0,rejected:0};
function gardenPathAt(x,y){return gardenKeys.has(Math.floor(x)+':'+Math.floor(y));}
function addGardenPath(x,y){
 const k=x+':'+y;if(gardenKeys.has(k))return;
 if(surface(x+.5,y+.5)!=='grass'||reserves.some(r=>rectTouch(x,y,r)))return;
 for(const dx of [.25,.5,.75])for(const dy of [.25,.5,.75])if(!free(x+dx,y+dy))return;
 if(landscapeBeds.some(b=>Math.floor(b.x)===x&&Math.floor(b.y)===y))return;
 gardenKeys.add(k);gardenPaths.push({x,y});gardenReport.paths++;
}
for(let x=73;x<=86;x++)addGardenPath(x,86);
for(const y of [85,87])addGardenPath(81,y);
for(let x=76;x<=86;x++){addGardenPath(x,82);addGardenPath(x,90);}
for(let y=82;y<=90;y++){addGardenPath(76,y);addGardenPath(86,y);}
function gardenSafe(o){
 if(!plantingSafe(o,.02))return false;
 const f=footprint(o,R+.08);
 if(gardenPaths.some(p=>intersects(f,{x:p.x,y:p.y,w:1,h:1})))return false;
 if(landscapeBeds.some(b=>overlaps(b,o,.15)))return false;
 return !o.entry||free(o.entry.x,o.entry.y)&&!reserves.some(r=>inRect(o.entry.x,o.entry.y,r));
}
function addGardenObject(o){
 if(!gardenSafe(o)||(o.kind==='tree'&&!treeClearsDoorways(o))){gardenReport.rejected++;return false;}
 objects.push(o);rebuildSpatial();
 const type=o.kind==='tree'?'trees':o.kind==='bench'?'benches':'features';gardenReport[type]++;return true;
}
for(const [id,x,y,species,size] of [['cherry',78.5,84.5,'tree-cherry','large'],['wisteria',84.5,84.5,'tree-wisteria','medium'],['maple',78.5,88.5,'tree-maple','medium'],['pine',84.5,88.5,'tree-pine','large']]){
 const s=treeSizes[size];addGardenObject({id:'garden-'+id,kind:'tree',x,y,w:s.foot,h:s.foot,species,sizeClass:size,visualScale:s.scale});
}
for(const [id,x,y] of [['north',81.5,84],['south',81.5,89],['pond',34.5,17.5],['civic',60.5,18.5]])addGardenObject({id:'garden-bench-'+id,kind:'bench',x,y,w:1.8,h:.7,action:'sit',entry:{x,y:y+1}});
for(const [id,kind,x,y,w,h] of [['arch','arch',74.5,84.5,1.4,.55],['lamp-north','lamp',80,83.5,.28,.28],['lamp-south','lamp',83,88.5,.28,.28],['gazebo','gazebo',61,23,2.2,2.2]])addGardenObject({id:'garden-'+id,kind,x,y,w,h});
for(const [name,x,y,w,h] of [['botanic-north',77.5,83.3,8,2.5],['botanic-south',77.5,87.4,8,2],['park-west',1,33.8,8,1.1],['park-east',20.8,28.2,2,2],['pond',32.5,17,4,4],['civic',59.5,19.5,3,6]]){
 let n=0;const limit=name.startsWith('botanic')?12:6;
 for(let py=y;py<y+h&&n<limit;py+=.8)for(let px=x;px<x+w&&n<limit;px+=.8){
  const scale=.8+(n%3)*.15,o={id:'garden-bed-'+name+'-'+n,kind:'flowerbed',x:px,y:py,w:.3*scale,h:.3*scale,species:['shrub-pink','daisies','shrub-blue','shrub-green'][n%4],visualScale:scale};
  if(!gardenSafe(o)||landscapeBeds.some(b=>Math.hypot(b.x-px,b.y-py)<.62))continue;
  landscapeBeds.push(o);gardenReport.beds++;n++;
 }
}
rebuildSpatial();


/* 17.0.5: waterfront additions, without changing the walking network. */
const coastBoats=[
 {id:'sail',x:65.7,y:38.5,w:2.10,h:1.03,color:'#937db8',sail:true},
 {id:'row',x:65.8,y:50.3,w:1.35,h:.65,color:'#bc8056',sail:false},
 {id:'blue',x:66.7,y:59.3,w:1.83,h:.87,color:'#628da9',sail:true}
];
const coastReport={landmarks:0,benches:0,boats:coastBoats.length};
function coastSafe(o){
 const f=footprint(o,R+.025);
 if(blocksWalk(o)||reserves.some(r=>intersects(f,r))||gardenPaths.some(p=>intersects(f,{x:p.x,y:p.y,w:1,h:1})))return false;
 if(objects.some(a=>overlaps(a,o,.25)||a.entry&&inside(a.entry.x,a.entry.y,o,R+.12)))return false;
 if(protectedApproaches.some(p=>inside(p.x,p.y,o,R+.12)))return false;
 for(const x of [f.x,f.x+f.w])for(const y of [f.y,f.y+f.h])if(surface(x,y)!=='pond-shore'||!free(x,y))return false;
 return !o.entry||free(o.entry.x,o.entry.y)&&!inside(o.entry.x,o.entry.y,o,R);
}
for(const o of [{id:'coast-lighthouse',kind:'lighthouse',x:shoreX(35)-1.15,y:35,w:1.15,h:1.15},{id:'coast-view-bench',kind:'bench',x:58.5,y:50.5,w:1.8,h:.7,action:'sit',entry:{x:58.5,y:51.5}},{id:'coast-sunset-bench',kind:'bench',x:58.5,y:60.5,w:1.8,h:.7,action:'sit',entry:{x:58.5,y:61.5}}]){
 if(!coastSafe(o))continue;objects.push(o);rebuildSpatial();coastReport[o.kind==='bench'?'benches':'landmarks']++;
}
function coastalProfile(x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||y<32||y>=HEIGHT)return null;
 const s=surface(x+.5,y+.5),d=shoreX(y+.5)-(x+.5);
 if(s==='pond-shore'&&d>0&&d<=3)return {kind:'sand',band:Math.floor(d),variation:(x*7+y*11)%4};
 if((s==='paving'||s==='cobble')&&d>3&&d<=7)return {kind:'promenade',band:Math.floor(d),variation:(x+y)%4};
 return null;
}


/* 17.0.6: eight individually styled front gardens. Lots and protected
   approaches are unchanged. Only validated off-network furniture is solid. */
const homeStyles={
 house1:{name:'Lavanta Evi',stone:'#c9b8d6',edge:'#8b789e',fence:'#c9b8d8',species:'shrub-pink'},
 house2:{name:'Mavi Konak',stone:'#b8cbd1',edge:'#708f9f',fence:'#c5d9de',species:'shrub-blue'},
 house3:{name:'Gül Evi',stone:'#d9b7ae',edge:'#a97b76',fence:'#d8b8a7',species:'shrub-pink',inlay:'cross'},
 house4:{name:'Zeytin Bahçesi',stone:'#c8ceb1',edge:'#8a9970',fence:'#c5cbaa',species:'shrub-green',inlay:'inset'},
 house5:{name:'Altın Yaprak',stone:'#ddc69d',edge:'#b29a64',fence:'#d8bf91',species:'daisies',inlay:'inset'},
 house6:{name:'İnci Evi',stone:'#dedbd1',edge:'#aba398',fence:'#e0d9cb',species:'daisies',inlay:'double'},
 house7:{name:'Orman Evi',stone:'#b8c5a5',edge:'#7f916c',fence:'#ae9b79',species:'shrub-green',inlay:'double'},
 house8:{name:'Menekşe Evi',stone:'#c8b9ce',edge:'#907d9e',fence:'#c6b5ce',species:'shrub-blue',inlay:'cross'}
};
const homeYards=[],homePavers=[],homePaverKeys=new Set(),homeReport={yards:0,pavers:0,beds:0,fences:0,mailboxes:0};
function homeSafe(o){
 if(!plantingSafe(o,.01)||landscapeBeds.some(b=>overlaps(b,o,.12)))return false;
 if(gardenPaths.some(p=>intersects(footprint(o,R+.08),{x:p.x,y:p.y,w:1,h:1})))return false;
 if(homePavers.some(p=>intersects(footprint(o,R+.08),{x:p.x-p.w/2,y:p.y-p.h/2,w:p.w,h:p.h})))return false;
 return true;
}
function homePaver(id,x,y,w,h,style,kind){
 const key=id+':'+x.toFixed(3)+':'+y.toFixed(3);if(homePaverKeys.has(key))return;
 const corners=[[-w/2,-h/2],[w/2,-h/2],[-w/2,h/2],[w/2,h/2],[0,0]];
 if(corners.some(([dx,dy])=>!free(x+dx,y+dy)||isSea(x+dx,y+dy)||walkClass(x+dx,y+dy)==='road'||reserves.some(r=>inRect(x+dx,y+dy,r))))return;
 homePaverKeys.add(key);homePavers.push({id,x,y,w,h,stone:style.stone,edge:style.edge,kind,
  ...(kind==='threshold'?{inlay:style.inlay||'diamond'}:{})});homeReport.pavers++;
}
for(const p of parcels.filter(p=>p.use==='residential'&&p.front)){
 const o=objects.find(o=>o.id===p.buildingId),style=homeStyles[o.id],[dx,dy]=facingVectors[p.front.facing],{door,road}=p.front;
 const yard={id:o.id,name:style.name,facing:p.front.facing,beds:0,fences:0,mailboxes:0};
 homeYards.push(yard);homeReport.yards++;
 // A distinctive doorstep mosaic for every house; no alteration of the walk grid.
 homePaver(o.id,door.x,door.y,.72,.72,style,'threshold');
 const length=Math.hypot(road.x-door.x,road.y-door.y);
 for(let t=.55;t<=length+.001;t+=.55)homePaver(o.id,door.x+dx*t,door.y+dy*t,dx?.48:.70,dy?.48:.70,style,'path');
 // Choose garden plots only on grass, preferentially beside and behind the house.
 const candidates=[];
 for(let y=o.y-4.5;y<=o.y+4.5;y+=.5)for(let x=o.x-4.5;x<=o.x+4.5;x+=.5){
  if(Math.hypot(x-o.x,y-o.y)<3.3)continue;
  const nearest=objects.filter(a=>a.kind==='building').sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
  if(nearest?.id!==o.id)continue;
  const score=Math.hypot(x-o.x,y-o.y)+.15*Math.abs((x-o.x)*dx+(y-o.y)*dy);
  candidates.push({x,y,score});
 }
 candidates.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
 // A compact fence segment, not a fully enclosed lot, so the yard remains accessible.
 for(const q of candidates){
  const horizontal=Math.abs(q.y-o.y)>Math.abs(q.x-o.x);
  const f={id:'home-fence-'+o.id,kind:'homeFence',x:q.x,y:q.y,w:horizontal?1.25:.16,h:horizontal?.16:1.25,color:style.fence};
  if(!homeSafe(f))continue;objects.push(f);rebuildSpatial();yard.fences++;homeReport.fences++;break;
 }
 for(const q of candidates){
  const f={id:'home-mail-'+o.id,kind:'mail',x:q.x,y:q.y,w:.35,h:.35};
  if(Math.hypot(q.x-door.x,q.y-door.y)>4.8||!homeSafe(f))continue;objects.push(f);rebuildSpatial();yard.mailboxes++;homeReport.mailboxes++;break;
 }
 for(const q of candidates){
  if(yard.beds>=5)break;
  const scale=.85+((yard.beds+1)%3)*.13;
  const b={id:'home-bed-'+o.id+'-'+yard.beds,kind:'flowerbed',x:q.x,y:q.y,w:.3*scale,h:.3*scale,species:yard.beds%3===2?'daisies':style.species,visualScale:scale};
  if(!homeSafe(b)||landscapeBeds.some(a=>Math.hypot(a.x-b.x,a.y-b.y)<.7))continue;
  landscapeBeds.push(b);yard.beds++;homeReport.beds++;
 }
}
rebuildSpatial();


/* 17.0.7: non-walkable relief islands, protected natural water and rock gardens.
   These are relief features, not a traversable elevation engine. */
const natureReport={hills:0,rocks:0,springs:0,rejected:0};
function naturalSafe(o){
 if(!plantingSafe(o,.10))return false;
 const f=footprint(o,R+.12);
 if(gardenPaths.some(p=>intersects(f,{x:p.x,y:p.y,w:1,h:1}))||homePavers.some(p=>intersects(f,{x:p.x-p.w/2,y:p.y-p.h/2,w:p.w,h:p.h})))return false;
 if(landscapeBeds.some(b=>overlaps(b,o,.22)))return false;
 return true;
}
function addNatural(o){
 if(!naturalSafe(o)){natureReport.rejected++;return false;}
 objects.push(o);rebuildSpatial();natureReport[o.kind==='natureHill'?'hills':o.kind==='natureSpring'?'springs':'rocks']++;return true;
}
for(const [id,x,y,w,h,height,style] of [['botanic-north',76,79.5,3.2,2.8,76,'moss'],['botanic-east',89.5,86.5,3.2,2.8,100,'slate'],['south-west',6,125,3.2,2.8,58,'moss'],['south-east',101,125,3.2,2.8,86,'slate'],['southern-grove',62,125,3.2,2.8,68,'gold']]){
 addNatural({id:'natural-hill-'+id,kind:'natureHill',x,y,w,h,height,style});
}
addNatural({id:'natural-spring-civic',kind:'natureSpring',x:61,y:26.5,w:2.6,h:2.4,height:45,style:'moss'});
const rockSites=[[10.5,2.5],[75,77.5],[78.5,80.5],[88,84],[90.5,87.5],[12,125.5],[24,125],[30,125],[48,125],[54,125],[65,125],[99,125.5],[103,125.5]];
for(let i=0;i<rockSites.length;i++){const [x,y]=rockSites[i];addNatural({id:'natural-rock-'+i,kind:'natureRock',x,y,w:.85+(i%3)*.15,h:.8+(i%2)*.2,height:22+(i%4)*9,style:i%3===0?'slate':'moss'});}
rebuildSpatial();


/* 18.0.1: social-use master plan. Keep plots, entrances and circulation
   intact. Bench seats face a destination, not an arbitrary sprite angle. */
const lifePlaces=[
 {id:'pond-meadow',name:'Gölet Çayırı',purpose:'Açık yeşil dinlenme alanı',x:30,y:41,r:7},
 {id:'shopping-street',name:'Alışveriş Sokağı',purpose:'Mağaza ve oyun merkezi',x:17,y:13,r:5},
 {id:'open-square',name:'Açık Meydan',purpose:'Peyzaj revizyonu için açık alan',x:32.5,y:18,r:3.5},
 {id:'park',name:'Park',purpose:'Dinlenme ve sosyalleşme',x:11.5,y:29,r:7},
 {id:'pond',name:'Gölet',purpose:'Balık tutma ve manzara',x:32,y:26,r:8},
 {id:'culture',name:'Kültür Bahçesi',purpose:'Sakin oturma alanı',x:61,y:23,r:5},
 {id:'homes',name:'Konut Sokakları',purpose:'Mahalle yaşamı',x:22,y:46,r:7},
 {id:'harbor',name:'Sahil Yürüyüşü',purpose:'Deniz manzarası ve balık tutma',x:59,y:44,r:10},
 {id:'botanical',name:'Botanik Bahçesi',purpose:'Bahçede dolaşma ve dinlenme',x:81.5,y:86,r:6}
];
const seatTargets={
 'plaza-bench-west':[17,20,'square'],'plaza-bench-east':[17,20,'square'],
 'plaza-royal-bench':[17,18.2,'square'],'plaza-east-apron-bench':[17,18.2,'square'],'bench1':[17,20,'park'],'bench2':[17,20,'park'],
 'park-bench-3':[11.5,29,'park'],'park-bench-4':[12.5,48,'park'],'home-bench':[25,46,'home'],
 'civic-bench':[61,23,'square'],'coast-bench-west':[65,41,'coast'],'coast-bench-south':[65,54,'coast'],
 'garden-bench-north':[81.5,86,'park'],'garden-bench-south':[81.5,86,'park'],
 'garden-bench-pond':[34.5,28,'park'],'garden-bench-civic':[61,23,'square'],
 'coast-view-bench':[65,50.5,'coast'],'coast-sunset-bench':[65,60.5,'coast']
};
const lifeReport={places:lifePlaces.length,seats:0,moved:0,faces:{north:0,east:0,south:0,west:0},towardTarget:0,fallback:0};
function seatVector(o){return facingVectors[o.facing]||facingVectors.south;}
function seatCandidateSafe(o,old){
 const f=footprint(o,R+.025);
 if(f.x<R||f.y<R||f.x+f.w>WIDTH-R||f.y+f.h>HEIGHT-R||blocksWalk(o)||reserves.some(r=>intersects(f,r))||gateClear.some(r=>intersects(f,r)))return false;
 if(objects.some(a=>a!==old&&(intersects(footprint(a,.04),f)||a.entry&&inside(a.entry.x,a.entry.y,o,R+.04))))return false;
 if(protectedApproaches.some(q=>inside(q.x,q.y,o,R+.04)))return false;
 if(gardenPaths.some(q=>intersects(f,{x:q.x,y:q.y,w:1,h:1}))||homePavers.some(q=>intersects(f,{x:q.x-q.w/2,y:q.y-q.h/2,w:q.w,h:q.h})))return false;
 if(landscapeBeds.some(b=>intersects(footprint(b,.04),f)))return false;
 for(const x of [f.x,f.x+f.w])for(const y of [f.y,f.y+f.h])if(isSea(x,y))return false;
 const e=o.entry;
 if(!free(e.x,e.y)||inside(e.x,e.y,o,R+.02)||reserves.some(r=>inRect(e.x,e.y,r)))return false;
 return true;
}
const offsets=[{x:0,y:0}];
for(let x=-2;x<=2;x+=.5)for(let y=-2;y<=2;y+=.5)if(x||y)offsets.push({x,y});
offsets.sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y));
for(const old of objects.filter(o=>o.kind==='bench')){
 const [tx,ty,style]=seatTargets[old.id]||[old.entry.x,old.entry.y,'park'];
 const len=Math.hypot(tx-old.x,ty-old.y)||1;
 const choices=Object.entries(facingVectors).sort((a,b)=>((b[1][0]-a[1][0])*(tx-old.x)+(b[1][1]-a[1][1])*(ty-old.y))/len);
 let chosen=null;
 // Prefer the intended view, even when a modest relocation is needed.
 for(const [facing,[dx,dy]] of choices){
  for(const d of offsets){
   const x=old.x+d.x,y=old.y+d.y,o={...old,x,y,w:dx?.7:1.8,h:dx?1.8:.7,facing,seatStyle:style,entry:{x:x+dx,y:y+dy},viewTarget:{x:tx,y:ty}};
   if(seatCandidateSafe(o,old)){chosen=o;break;}
  }if(chosen)break;
 }
 if(!chosen){
  const dx=old.entry.x-old.x,dy=old.entry.y-old.y,facing=Math.abs(dx)>Math.abs(dy)?dx>0?'east':'west':dy>0?'south':'north';
  chosen={...old,facing,seatStyle:style,viewTarget:{x:tx,y:ty}};lifeReport.fallback++;
 }
 if(chosen.x!==old.x||chosen.y!==old.y)lifeReport.moved++;
 if(chosen.facing===choices[0][0])lifeReport.towardTarget++;
 Object.assign(old,chosen);rebuildSpatial();lifeReport.seats++;lifeReport.faces[old.facing]++;
}
// Outdoor stock sits on the south side of the market, behind the main entrance line.
const marketDisplays=[
 {id:'market-produce-table',kind:'marketDisplay',type:'table',x:35.65,y:22.23,w:.92,h:.42},
 {id:'market-fruit-crate',kind:'marketDisplay',type:'crate',x:34.55,y:22.23,w:.42,h:.40},
 {id:'market-produce-basket',kind:'marketDisplay',type:'basket',x:36.65,y:22.47,w:.36,h:.36}
];
for(const display of marketDisplays){
 const clearance=footprint(display,R+.02);
 if(blocksWalk(display)||objects.some(o=>intersects(clearance,footprint(o,.04))))continue;
 objects.push(display);
}
rebuildSpatial();
function cafeChairLayout(table){
 return [[-.47,0],[.47,0],[0,-.47],[0,.47]].map(([dx,dy])=>({x:table.x+dx,y:table.y+dy,dx,dy}));
}
for(const table of objects.filter(o=>o.kind==='cafeTable')){
 const chair=cafeChairLayout(table).find(({dx})=>dx>0);
 const entry={x:table.x+table.w/2+R+.1,y:table.y};
 if(free(entry.x,entry.y))objects.push({id:table.id+'-seat-east',tableId:table.id,kind:'cafeSeat',action:'sit',x:chair.x,y:chair.y,w:.32,h:.32,entry});
}
rebuildSpatial();
// Low drifts in the narrow grass strip between the two west park lanes.
for(const [group,x,y,species,scale] of [
 ['park-west-drift',3.0,34.47,'shrub-green',1.10],
 ['park-west-drift',3.73,34.54,'daisies',.9],
 ['park-west-drift',4.46,34.46,'shrub-pink',1.02],
 ['park-central-drift',11.20,34.47,'shrub-green',1.14],
 ['park-central-drift',11.93,34.54,'shrub-blue',1.0],
 ['park-central-drift',12.66,34.46,'daisies',.84]
])bed(group,x,y,species,scale);
// Pave the clear approach from the park path to the western fishing deck.
for(const x of [21,22])addGardenPath(x,27);
for(const gazebo of objects.filter(o=>o.kind==='gazebo')){
 const entry={x:gazebo.x,y:gazebo.y+gazebo.h/2+.7};
 if(free(entry.x,entry.y)&&!nearby(entry))Object.assign(gazebo,{action:'rest',entry});
}
rebuildSpatial();
function marketDoorPoint(object){
 const [dx,dy]=facingVectors[object.facing]||facingVectors.east;
 return {x:object.x+dx*object.w/2,y:object.y+dy*object.h/2};
}
const marketEntryObject=objects.find(object=>object.id==='market-stall');
if(marketEntryObject){
 const door=marketDoorPoint(marketEntryObject),[dx,dy]=facingVectors[marketEntryObject.facing]||facingVectors.east;
 const entry={x:door.x+dx*.4,y:door.y+dy*.4};
 if(free(entry.x,entry.y))Object.assign(marketEntryObject,{action:'market',entry});
 rebuildSpatial();
}
// Report the final world placement, including the bench orientation pass.
const placementReport={moved:[],unchanged:0};
for(const [object,from] of placementOrigins){
 const {id,x,y}=object;
 if(x===from.x&&y===from.y)placementReport.unchanged++;
 else placementReport.moved.push({id,from,to:{x,y}});
}
function lifePlaceAt(x,y){let best=null,d=Infinity;for(const q of lifePlaces){const v=Math.hypot(x-q.x,y-q.y);if(v<=q.r&&v<d){best=q;d=v;}}return best;}

/* 19.1.1.1 — clear rejected city artwork before the new master plan.
   Keep the actual water, piers, buildings and circulation. Reserved sites are
   planning metadata only: they do not render or block movement. */
const retiredKinds=new Set(['fountain','clock','bench','cafeTable','cafeSeat','waterfall','market','marketDisplay','lighthouse','bin','planter','sign','gazebo','arch','notice','natureSpring','rack']);
const redesignSites=[];
for(let i=objects.length-1;i>=0;i--){
 const o=objects[i];
 if(!retiredKinds.has(o.kind))continue;
 redesignSites.unshift({id:o.id,kind:o.kind,x:o.x,y:o.y,w:o.w,h:o.h,status:'reserved-for-redesign'});
 placementOrigins.delete(o);
 objects.splice(i,1);
}
for(const boat of coastBoats)redesignSites.push({...boat,kind:'boat',status:'reserved-for-redesign'});
coastBoats.length=0;
for(const site of [{"id":"garden-bench-pond","kind":"bench","x":34.5,"y":17.5,"w":1.8,"h":0.7,"status":"needs-new-site"}])if(!redesignSites.some(o=>o.id===site.id))redesignSites.push(site);
for(const site of [{"id":"market-produce-table","kind":"marketDisplay","x":35.65,"y":22.23,"w":0.92,"h":0.42,"status":"needs-new-site"},{"id":"market-fruit-crate","kind":"marketDisplay","x":34.55,"y":22.23,"w":0.42,"h":0.4,"status":"needs-new-site"},{"id":"cafe-table-0-seat-east","kind":"cafeSeat","x":3.37,"y":25.3,"w":0.32,"h":0.32,"status":"needs-new-site"}])if(!redesignSites.some(o=>o.id===site.id))redesignSites.push(site);
// Retain redesign requests even when the new street layout rejects an old placement.
for(const site of [{"id":"plaza-royal-planter-west","kind":"planter","x":15,"y":20.5,"w":0.5,"h":0.5,"status":"needs-new-site"},{"id":"plaza-royal-planter-east","kind":"planter","x":19,"y":20.5,"w":0.5,"h":0.5,"status":"needs-new-site"},{"id":"plaza-royal-bench","kind":"bench","x":14.65,"y":18.2,"w":0.7,"h":1.8,"status":"needs-new-site"},{"id":"plaza-east-apron-bench","kind":"bench","x":19.35,"y":18.2,"w":0.7,"h":1.8,"status":"needs-new-site"},{"id":"cafe-table-1-seat-east","kind":"cafeSeat","x":3.3200000000000003,"y":22.55,"w":0.32,"h":0.32,"status":"needs-new-site"}])if(!redesignSites.some(o=>o.id===site.id))redesignSites.push(site);
natureReport.springs=0;
coastReport.boats=0;coastReport.benches=0;coastReport.landmarks=0;
lifeReport.seats=0;lifeReport.moved=0;lifeReport.towardTarget=0;lifeReport.fallback=0;
for(const key of Object.keys(lifeReport.faces))lifeReport.faces[key]=0;
gardenReport.benches=0;gardenReport.features=objects.filter(o=>o.id.startsWith('garden-')&&o.kind!=='tree').length;
plazaReport.added.length=0;
plazaPlan.furniture.length=0;
placementReport.moved=placementReport.moved.filter(p=>objects.some(o=>o.id===p.id));
placementReport.unchanged=Array.from(placementOrigins).filter(([o,p])=>o.x===p.x&&o.y===p.y).length;
rebuildSpatial();

// Waterfront sites are planning-only, never rendered as old artwork.
const waterfrontPlan=Object.freeze([
 {id:'lighthouse-site',use:'lighthouse',x:58.5,y:35,w:1.6,h:1.6},
 {id:'pier-forecourt',use:'public-space',x:54,y:42,w:3,h:4},
 {id:'sunset-rest',use:'seating',x:57.5,y:54,w:2,h:3},
 {id:'sail-mooring',use:'boat',x:65.7,y:38.5,w:2.4,h:1.4},
 {id:'row-mooring',use:'boat',x:65.8,y:50.3,w:1.8,h:1.2},
 {id:'blue-mooring',use:'boat',x:66.7,y:59.3,w:2.2,h:1.4}
]);
const commercePlan=Object.freeze({square:marketSquare,market:{x:32.5,y:17.5,w:5,h:2.5},eventSpace:{x:29,y:19,w:7,h:1},access:[{x:28.5,y:17},{x:36.5,y:17}]});
for(const site of redesignSites){if(site.id==='market-stall')Object.assign(site,{...commercePlan.market,status:'reserved-for-redesign'});else if(site.kind==='marketDisplay')Object.assign(site,{x:32.5+(site.id==='market-fruit-crate'?-1.3:site.id==='market-produce-basket'?1.3:0),y:19,status:'reserved-for-redesign'});}
const residentialPlan=Object.freeze({communityCourt:neighborhoodGreen,expansionLots:reserves.filter(r=>['homes-west','homes-east','future-plaza'].includes(r.id)).map(r=>({...r}))});
/* 19.1.2.7 — public gardens on land already earmarked for gardens.
   Keep future building lots untouched; reuse existing vegetation art. */
const publicGardenLots=reserves.filter(r=>r.id==='garden-west'||r.id==='garden-east');
const publicGardenReport={paths:0,trees:0,beds:0};
function addPublicGardenPath(x,y){
 const key=x+':'+y;
 if(gardenKeys.has(key)||!publicGardenLots.some(r=>inRect(x+.5,y+.5,r)))return;
 for(const dx of [.25,.5,.75])for(const dy of [.25,.5,.75])if(!free(x+dx,y+dy))return;
 gardenKeys.add(key);gardenPaths.push({x,y});gardenReport.paths++;publicGardenReport.paths++;
}
for(const r of publicGardenLots){
 const mx=Math.floor(r.x+r.w/2),my=Math.floor(r.y+r.h/2);
 for(let y=r.y;y<r.y+r.h;y++)addPublicGardenPath(mx,y);
 for(let x=r.x;x<r.x+r.w;x++)addPublicGardenPath(x,my);
 for(const x of [r.x+2,r.x+r.w-3])for(let y=r.y+3;y<r.y+r.h-3;y++)addPublicGardenPath(x,y);
 for(const y of [r.y+3,r.y+r.h-4])for(let x=r.x+2;x<=r.x+r.w-3;x++)addPublicGardenPath(x,y);
 // Connect the garden spine to the public avenue across its verge.
 for(const y of [r.y-1,r.y+r.h]){const key=mx+':'+y;if(!gardenKeys.has(key)&&surface(mx+.5,y+.5)==='grass'&&free(mx+.5,y+.5)){gardenKeys.add(key);gardenPaths.push({x:mx,y});gardenReport.paths++;publicGardenReport.paths++;}}
}
function publicGardenSafe(o){
 const f=footprint(o,R+.18);
 if(!publicGardenLots.some(r=>f.x>=r.x&&f.y>=r.y&&f.x+f.w<=r.x+r.w&&f.y+f.h<=r.y+r.h))return false;
 if(gardenPaths.some(p=>intersects(f,{x:p.x,y:p.y,w:1,h:1}))||objects.some(a=>intersects(f,footprint(a,.35)))||landscapeBeds.some(b=>overlaps(b,o,.45)))return false;
 return [f.x,f.x+f.w].every(x=>[f.y,f.y+f.h].every(y=>surface(x,y)==='grass'&&free(x,y)));
}
for(const r of publicGardenLots){
 let n=0;
 for(let y=r.y+1.3;y<r.y+r.h-1;y+=2.6)for(let x=r.x+1.3;x<r.x+r.w-1;x+=2.6){
  const species=['tree-green','tree-maple','tree-cherry'][n%3],size=n%4===0?'large':'medium',s=treeSizes[size];
  const o={id:'public-garden-tree-'+r.id+'-'+n,kind:'tree',x,y,w:s.foot,h:s.foot,species,sizeClass:size,visualScale:s.scale,district:'south-gardens',group:r.id};
  if(!publicGardenSafe(o)||objects.some(a=>a.kind==='tree'&&Math.hypot(a.x-x,a.y-y)<2.4))continue;
  objects.push(o);n++;publicGardenReport.trees++;landscapeReport.trees++;landscapeReport.byDistrict['south-gardens']=(landscapeReport.byDistrict['south-gardens']||0)+1;landscapeReport.bySize[size]=(landscapeReport.bySize[size]||0)+1;
 }
 for(let y=r.y+1;y<r.y+r.h-1;y+=2)for(let x=r.x+1;x<r.x+r.w-1;x+=2){
  const o={id:'public-garden-bed-'+r.id+'-'+publicGardenReport.beds,kind:'flowerbed',x,y,w:.3,h:.3,species:['daisies','shrub-pink','shrub-green'][publicGardenReport.beds%3],visualScale:.85};
  if(!publicGardenSafe(o))continue;
  landscapeBeds.push(o);publicGardenReport.beds++;landscapeReport.flowerBeds++;if(o.species.startsWith('shrub'))landscapeReport.shrubs++;
 }
}
rebuildSpatial();
/* 19.1.2.8 — future artwork sites; metadata only, never live props. */
const redesignReport={assigned:0,pending:[],byKind:{}};
const assignedSites=[];
const planRegions={square:rect(24,36,12,10),cafe:rect(2,29,11,7),park:rect(1,25,23,11),pond:rect(24,20,14,16),civic:rect(40,15,23,14),homes:rect(1,39,47,23),coast:rect(53,33,7,30),botanical:rect(73,82,14,9),trade:rect(1,1,61,14)};
function redesignRegion(s){
 if(s.id.startsWith('plaza-')||['bench1','city-fountain','planter-0','planter-1','planter-2'].includes(s.id))return 'square';
 if(s.kind==='cafeTable'||s.kind==='cafeSeat'||['cafe-bike-rack','planter-3','planter-8','planter-9','planter-10'].includes(s.id))return 'cafe';
 if(s.id.startsWith('coast-'))return 'coast';
 if(s.id.startsWith('park-')||['bench2','planter-4'].includes(s.id))return 'park';
 if(['garden-bench-pond','planter-5','pond-waterfall'].includes(s.id))return 'pond';
 if(s.id.includes('civic')||['garden-gazebo','planter-6','planter-7','planter-11','planter-12'].includes(s.id))return 'civic';
 if(s.id.startsWith('home-')||s.id==='planter-15')return 'homes';
 if(s.id.startsWith('garden-'))return 'botanical';
 return null;
}
function reserveClear(o,region,allowPaving=false){
 const f=footprint(o,.12);
 if(region&&(f.x<region.x||f.y<region.y||f.x+f.w>region.x+region.w||f.y+f.h>region.y+region.h))return false;
 if(f.x<R||f.y<R||f.x+f.w>WIDTH-R||f.y+f.h>HEIGHT-R)return false;
 if(objects.some(a=>intersects(f,footprint(a,.12)))||assignedSites.some(a=>intersects(f,footprint(a,.10))))return false;
 if(protectedApproaches.some(p=>inside(p.x,p.y,o,R+.2)))return false;
 if(gardenPaths.some(p=>intersects(f,rect(p.x,p.y,1,1)))||homePavers.some(p=>intersects(f,rect(p.x-p.w/2,p.y-p.h/2,p.w,p.h))))return false;
 if(landscapeBeds.some(b=>intersects(f,footprint(b,.08))))return false;
 if(reserves.some(r=>intersects(f,r)))return false;
 if(!allowPaving&&blocksWalk(o))return false;
 if(allowPaving&&o.kind!=='market'&&o.kind!=='marketDisplay'&&o.kind!=='cafeTable'){
  for(let y=Math.floor(f.y);y<Math.ceil(f.y+f.h);y++)for(let x=Math.floor(f.x);x<Math.ceil(f.x+f.w);x++)if(gridAt(x,y)===1||gridAt(x,y)===3)return false;
 }
 for(const x of [f.x,f.x+f.w,o.x])for(const y of [f.y,f.y+f.h,o.y])if(isSea(x,y)||!free(x,y))return false;
 return true;
}
function recordSite(s,o,region){
 Object.assign(s,o,{status:'reserved-for-redesign',region});assignedSites.push(s);redesignReport.assigned++;
 redesignReport.byKind[s.kind]=(redesignReport.byKind[s.kind]||0)+1;
}
function findSite(s,region,center,allowPaving=false,shape={}){
 const bounds=region||rect(Math.max(1,s.x-5),Math.max(1,s.y-5),10,10),candidates=[];
 for(let y=bounds.y+.25;y<bounds.y+bounds.h;y+=.5)for(let x=bounds.x+.25;x<bounds.x+bounds.w;x+=.5)candidates.push({x,y,d:Math.hypot(x-center.x,y-center.y)});
 candidates.sort((a,b)=>a.d-b.d);
 for(const {x,y} of candidates){const o={...s,...shape,x,y};if(reserveClear(o,region,allowPaving))return o;}
 return null;
}
const priority={fountain:0,waterfall:0,boat:0,market:1,marketDisplay:2,cafeTable:3,gazebo:3,natureSpring:3,lighthouse:3,bench:4,clock:4,rack:4,arch:4,notice:5,planter:6,bin:6,sign:6,cafeSeat:7};
for(const s of [...redesignSites].sort((a,b)=>(priority[a.kind]??9)-(priority[b.kind]??9))){
 if(s.kind==='boat'||s.kind==='waterfall'){recordSite(s,{},s.kind==='boat'?'sea':'pond');continue;}
 if(s.kind==='fountain'){recordSite(s,{x:fountain.x,y:fountain.y},'square');continue;}
 if(s.kind==='market'){
  const o=findSite(s,marketSquare,{x:33.1,y:17.4},true,{w:4.3,h:2.1});
  if(o){recordSite(s,o,'market');continue;}
 }
 if(s.kind==='marketDisplay'){
  const o=findSite(s,marketSquare,s,true);
  if(o){recordSite(s,o,'market');continue;}
 }
 if(s.kind==='cafeSeat'){
  const table=assignedSites.find(t=>t.id===s.id.replace('-seat-east',''));
  if(table){recordSite(s,{x:table.x+.47,y:table.y,tableId:table.id},'cafe');continue;}
 }
 const regionName=redesignRegion(s),region=regionName?planRegions[regionName]:null;
 const center=s.kind==='cafeTable'?{x:s.id.endsWith('0')?6:9,y:32}:s.kind==='lighthouse'?{x:58.5,y:35}:s.kind==='clock'?{x:27,y:41}:s;
 let found=findSite(s,region,center,regionName==='cafe'||(regionName==='square'&&s.kind==='planter'));
 if(!found&&s.kind==='gazebo'&&regionName==='park')found=findSite(s,region,center,false,{w:2,h:2});
 if(!found&&regionName==='square'&&s.kind==='planter')found=findSite(s,region,center,true,{w:.35,h:.35});
 if(!found&&s.id==='park-arch')found=findSite(s,region,center,true,{w:1.2,h:.45})||findSite(s,rect(1,24,23,13),center,true,{w:.45,h:1.2});
 if(!found&&s.id==='cafe-bike-rack')found=findSite(s,rect(2,24,11,11),{x:3,y:30},true,{w:1.2,h:.45})||findSite(s,rect(2,24,11,11),{x:3,y:30},true,{w:.45,h:1.2});
 if(found)recordSite(s,found,regionName||districtAt(found.x,found.y));
 else{s.status='needs-new-site';redesignReport.pending.push(s.id);}
}
/* 19.1.2.9 — final master-plan alignment, without restoring any retired art. */
const marketBike=objects.find(o=>o.id==='bike-1');
if(marketBike){
 const candidates=[];
 for(let y=2.5;y<35;y+=.5)for(let x=1.5;x<48;x+=.5)candidates.push({x,y,d:Math.hypot(x-28,y-18)});
 candidates.sort((a,b)=>a.d-b.d);
 for(const {x,y} of candidates){
  const o={...marketBike,x,y},f=footprint(o,R+.1);
  if(intersects(f,marketSquare)||blocksWalk(o)||reserves.some(r=>intersects(f,r))||objects.some(a=>a!==marketBike&&intersects(f,footprint(a,.15)))||assignedSites.some(a=>intersects(f,footprint(a,.12)))||landscapeBeds.some(b=>intersects(f,footprint(b,.1)))||protectedApproaches.some(p=>inside(p.x,p.y,o,R+.25)))continue;
  if(![f.x,f.x+f.w].every(a=>[f.y,f.y+f.h].every(b=>surface(a,b)==='grass'&&free(a,b))))continue;
  Object.assign(marketBike,{x,y});break;
 }
}
const finalMarket=redesignSites.find(s=>s.id==='market-stall');
if(finalMarket)Object.assign(commercePlan.market,{x:finalMarket.x,y:finalMarket.y,w:finalMarket.w,h:finalMarket.h});
for(const r of publicGardenLots){
 const p=parcelById.get(r.id);if(p)Object.assign(p,{status:'public-garden',use:'park'});
 const x=Math.floor(r.x+r.w/2)+.5,y=Math.floor(r.y+r.h/2)+.5;
 lifePlaces.push({id:r.id,name:r.id==='garden-west'?'Batı Bahçesi':'Doğu Bahçesi',purpose:'Yürüyüş ve dinlenme',x,y,r:Math.min(r.w,r.h)/2});
}
lifePlaces.push({id:'neighborhood-court',name:'Mahalle Meydanı',purpose:'Buluşma ve sohbet',x:21,y:53.5,r:3});
lifeReport.places=lifePlaces.length;
rebuildSpatial();
/* 19.1.3.3: landscape pockets around the social core. Preserve open lawn centers and reserved art sites. */
const coreLandscapeReport={trees:0,beds:0};
function corePlantSafe(o){
 const f=footprint(o,R+.15);
 return plantingSafe(o,.15)&&!assignedSites.some(s=>intersects(f,footprint(s,.3)))&&!centralLawns.some(r=>inRect(o.x,o.y,rect(r.x+1,r.y+1,r.w-2,r.h-2)))&&!gardenPaths.some(p=>intersects(f,rect(p.x,p.y,1,1)))&&!homePavers.some(p=>intersects(f,rect(p.x-p.w/2,p.y-p.h/2,p.w,p.h)))&&!landscapeBeds.some(b=>intersects(f,footprint(b,.15)));
}
for(const [x,y,species,size] of [[7.5,29.5,'tree-cherry','medium'],[12.5,29.5,'tree-green','medium'],[20,23,'tree-green','medium'],[23,23,'tree-gold','small'],[19.5,29.5,'tree-green','small'],[10.5,24,'tree-green','small'],[10.5,17,'tree-cherry','small'],[11,34,'tree-green','small']]){
 const s=treeSizes[size],o={id:'core-tree-'+coreLandscapeReport.trees,kind:'tree',x,y,w:s.foot,h:s.foot,species,sizeClass:size,visualScale:s.scale,group:'social-core'};
 if(!corePlantSafe(o)||!treeClearsDoorways(o)||objects.some(a=>a.kind==='tree'&&Math.hypot(a.x-x,a.y-y)<2.5))continue;
 objects.push(o);coreLandscapeReport.trees++;landscapeReport.trees++;
 const d=districtAt(x,y);landscapeReport.byDistrict[d]=(landscapeReport.byDistrict[d]||0)+1;landscapeReport.bySize[size]=(landscapeReport.bySize[size]||0)+1;
}
for(const [x,y,dx,dy,n] of [[7.5,27.8,1,0,6],[19.7,22.8,0,1,6],[23.3,23,0,1,6],[10.8,22.5,0,.8,4],[12,33.2,0,1,5]]){
 for(let i=0;i<n;i++){
 const o={id:'core-bed-'+coreLandscapeReport.beds,kind:'flowerbed',x:x+i*dx,y:y+i*dy,w:.32,h:.32,species:['shrub-green','daisies','shrub-pink'][i%3],visualScale:.85};
 if(!corePlantSafe(o))continue;landscapeBeds.push(o);coreLandscapeReport.beds++;landscapeReport.flowerBeds++;if(o.species.startsWith('shrub'))landscapeReport.shrubs++;
 }
}
rebuildSpatial();
/* 19.1.3.4: continuous doorstep approaches, no isolated decorative paving. */
const frontagePathReport={tiles:0,buildings:0};
for(const p of parcels.filter(p=>p.front)){
 let added=0;
 for(const point of p.front.approach){
  const x=Math.floor(point.x),y=Math.floor(point.y),key=x+':'+y;
  if(gardenKeys.has(key)||pedestrianAt(x+.5,y+.5)||surface(x+.5,y+.5)!=='grass')continue;
  if(![.25,.5,.75].every(dx=>[.25,.5,.75].every(dy=>free(x+dx,y+dy))))continue;
  if(assignedSites.some(s=>intersects(rect(x,y,1,1),footprint(s,.12))))continue;
  gardenKeys.add(key);gardenPaths.push({x,y});gardenReport.paths++;frontagePathReport.tiles++;added++;
 }
 if(added)frontagePathReport.buildings++;
}
// Remove orphan sidewalk tiles and close tiny one-cell grass gaps at major junctions.
const junctionChanges=[];
for(let y=1;y<64;y++)for(let x=1;x<WIDTH-1;x++){
 const v=gridAt(x,y),neighbors=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>gridAt(x+dx,y+dy));
 if(v===2&&!neighbors.includes(1))junctionChanges.push([x,y,0]);
 if(v!==0||neighbors.filter(n=>n===1||n===2).length!==4||surface(x+.5,y+.5)!=='grass'||fixedTile(x,y)||reservedTile(x,y))continue;
 if(objects.some(o=>intersects(rect(x,y,1,1),footprint(o,.1)))||assignedSites.some(o=>intersects(rect(x,y,1,1),footprint(o,.1)))||landscapeBeds.some(o=>intersects(rect(x,y,1,1),footprint(o,.1))))continue;
 junctionChanges.push([x,y,2]);
}
for(const [x,y,v] of junctionChanges)walkGrid[y*WIDTH+x]=v;
/* 19.1.4.4 — composed planting clusters, varied silhouettes, open lawns. */
const naturalLandscapeReport={groves:[],trees:0,beds:0};
const grovePlans=[
 {id:'cafe-garden',x:1,y:22,w:5,h:5,n:3,palette:['tree-green','tree-cherry','tree-maple']},
 {id:'former-cafe-lawn',x:2,y:16,w:10,h:6,n:4,palette:['tree-green','tree-maple','tree-gold']},
 {id:'park-canopy',x:2,y:35,w:10,h:5,n:3,palette:['tree-green','tree-cherry','tree-maple']},
 {id:'pond-north-garden',x:19,y:16,w:8,h:9,n:4,palette:['tree-green','tree-wisteria','tree-cherry']},
 {id:'pond-south-garden',x:26,y:37,w:11,h:4,n:3,palette:['tree-green','tree-wisteria','tree-maple']}
];
for(const g of grovePlans){
 const report={id:g.id,trees:0,beds:0}, candidates=[];
 for(let y=g.y+.75;y<g.y+g.h-.5;y+=.75)for(let x=g.x+.75;x<g.x+g.w-.5;x+=.75){
  const d=Math.min(x-g.x,g.x+g.w-x,y-g.y,g.y+g.h-y);
  candidates.push({x,y,score:d+((Math.round(x*13+y*17)%11)/20)});
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(const {x,y} of candidates){
  if(report.trees>=g.n)break;
  const size=['large','small','medium','small'][report.trees%4],s=treeSizes[size];
  const o={id:'natural-tree-'+g.id+'-'+report.trees,kind:'tree',x,y,w:s.foot,h:s.foot,species:g.palette[report.trees%g.palette.length],sizeClass:size,visualScale:s.scale,group:g.id,district:districtAt(x,y)};
  if(!corePlantSafe(o)||!treeClearsDoorways(o)||objects.some(a=>a.kind==='tree'&&Math.hypot(a.x-x,a.y-y)<(a.w+o.w)*.5+1.65))continue;
  objects.push(o);report.trees++;naturalLandscapeReport.trees++;
  landscapeReport.trees++;landscapeReport.byDistrict[o.district]=(landscapeReport.byDistrict[o.district]||0)+1;landscapeReport.bySize[size]=(landscapeReport.bySize[size]||0)+1;
  for(let i=0;i<5;i++){
   const angle=.8+i*1.17,dist=.95+(i%2)*.28,px=x+Math.cos(angle)*dist,py=y+Math.sin(angle)*dist;
   const b={id:'natural-bed-'+g.id+'-'+report.beds,kind:'flowerbed',x:px,y:py,w:.32,h:.32,species:['shrub-green','daisies','shrub-pink','shrub-green','daisies'][i],visualScale:[.95,.72,.85,1.05,.72][i]};
   if(!inRect(px,py,g)||!corePlantSafe(b))continue;
   landscapeBeds.push(b);report.beds++;naturalLandscapeReport.beds++;landscapeReport.flowerBeds++;if(b.species.startsWith('shrub'))landscapeReport.shrubs++;
  }
 }
 naturalLandscapeReport.groves.push(report);
}
rebuildSpatial();
/* 19.1.4.5 — place existing lamps on verges and plaza perimeter, never in walking lanes. */
const lightingLayoutReport={moved:0,unchanged:0,byArea:{}};
const lampTargets=[
 [7,16,'trade'],[24,16,'trade'],[24,35,'square'],[35,35,'square'],
 [12,26,'cafe'],[21,29,'park'],[24,44,'square'],[35,44,'square'],
 [28,37.5,'pond'],[36,37.5,'pond'],[46.5,16.5,'civic'],[54.5,16.5,'civic'],
 [46,49,'homes'],[52.5,43,'homes'],[20,49,'homes'],[20,58.5,'homes'],[36.5,58.5,'homes'],[52.5,58.5,'homes']
];
const lamps=objects.filter(o=>o.kind==='lamp'),placedLamps=[];
function lampSiteSafe(o,area){
 const f=footprint(o,R+.08);
 if(f.x<R||f.y<R||f.x+f.w>WIDTH-R||f.y+f.h>HEIGHT-R||isSea(o.x,o.y)||reservedTile(Math.floor(o.x),Math.floor(o.y)))return false;
 if(objects.some(a=>a.kind!=='lamp'&&intersects(f,footprint(a,.18)))||placedLamps.some(a=>Math.hypot(a.x-o.x,a.y-o.y)<3.5)||assignedSites.some(a=>intersects(f,footprint(a,.2)))||landscapeBeds.some(b=>intersects(f,footprint(b,.1)))||protectedApproaches.some(p=>inside(p.x,p.y,o,R+.45)))return false;
 if(gardenPaths.some(p=>intersects(f,rect(p.x,p.y,1,1)))||homePavers.some(p=>intersects(f,rect(p.x-p.w/2,p.y-p.h/2,p.w,p.h))))return false;
 const surfaceId=surface(o.x,o.y);
 if(surfaceId==='plaza'){
  const b=plazaPlan.bounds;
  if(area!=='square'||Math.min(o.x-b.x,b.x+b.w-o.x,o.y-b.y,b.y+b.h-o.y)>.65)return false;
 }else if(blocksWalk(o)||!['grass','pond-shore'].includes(surfaceId))return false;
 return true;
}
for(const lamp of lamps){
 const match=/^lamp(\d+)$/.exec(lamp.id),t=match?lampTargets[Number(match[1])]:[lamp.x,lamp.y,lamp.id.startsWith('coast')?'coast':'garden'];
 if(!t)continue;
 const [tx,ty,area]=t,choices=[];
 for(let dy=-2;dy<=2;dy+=.25)for(let dx=-2;dx<=2;dx+=.25)choices.push({x:tx+dx,y:ty+dy,d:Math.hypot(dx,dy)});
 choices.sort((a,b)=>a.d-b.d);
 const p=choices.find(q=>lampSiteSafe({...lamp,x:q.x,y:q.y},area));
 if(p){if(lamp.x!==p.x||lamp.y!==p.y)lightingLayoutReport.moved++;else lightingLayoutReport.unchanged++;Object.assign(lamp,{x:p.x,y:p.y});}
 else {lightingLayoutReport.unchanged++;}
 placedLamps.push(lamp);lightingLayoutReport.byArea[area]=(lightingLayoutReport.byArea[area]||0)+1;
}
rebuildSpatial();
/* 19.1.5.2 — clearly defined public lawns and roomier residential planting. */
const clarityReport={lawnTiles:0,homeBeds:0,homes:0};
const publicLawns=[{id:'west-social-lawn',x:19,y:40,w:4,h:6},{id:'neighborhood-lawn',...neighborhoodGreen}];
const originalSurface=surface;
const lawnMask=new Set();
for(const r of publicLawns)for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){
 if(originalSurface(x+.5,y+.5)!=='park-path'||pedestrianAt(x+.5,y+.5)||gardenPathAt(x+.5,y+.5))continue;
 if(objects.some(o=>intersects(rect(x,y,1,1),footprint(o,.12)))||assignedSites.some(o=>intersects(rect(x,y,1,1),footprint(o,.12))))continue;
 lawnMask.add(x+':'+y);clarityReport.lawnTiles++;
}
surface=function(x,y){return lawnMask.has(Math.floor(x)+':'+Math.floor(y))?'grass':originalSurface(x,y);};
for(const yard of homeYards){
 const o=objects.find(a=>a.id===yard.id),style=homeStyles[yard.id];
 const candidates=[];
 for(let y=o.y-5.5;y<=o.y+5.5;y+=.5)for(let x=o.x-5.5;x<=o.x+5.5;x+=.5){
  const d=Math.hypot(x-o.x,y-o.y);
  if(d<3.8||d>5.8)continue;
  if(objects.some(a=>a.kind==='building'&&a!==o&&Math.hypot(a.x-x,a.y-y)<d+.6))continue;
  candidates.push({x,y,d});
 }
 candidates.sort((a,b)=>a.d-b.d);
 let n=0;
 for(const {x,y} of candidates){
  if(n>=3)break;
  const b={id:'wide-yard-'+yard.id+'-'+n,kind:'flowerbed',x,y,w:.32,h:.32,species:n===1?'daisies':style.species,visualScale:.9+n*.08};
  if(!homeSafe(b)||!corePlantSafe(b)||landscapeBeds.some(a=>Math.hypot(a.x-x,a.y-y)<.85))continue;
  landscapeBeds.push(b);yard.beds++;homeReport.beds++;clarityReport.homeBeds++;n++;
 }
 if(n)clarityReport.homes++;
}
const cafeSite=objects.find(o=>o.id==='cafe');
lifePlaces.push({id:'cafe-terrace',name:'Kafe Terası',purpose:'Açık havada sohbet',x:cafeTerrace.x+cafeTerrace.w/2,y:cafeTerrace.y+cafeTerrace.h/2,r:4});
lifePlaces.push({id:'west-social-lawn',name:'Meydan Bahçesi',purpose:'Açık yeşil dinlenme alanı',x:21,y:43,r:3});
lifeReport.places=lifePlaces.length;
rebuildSpatial();
/* 19.1.5.3 — reserve plaza furniture along its perimeter, keep the central axis open. */
const socialCoreReport={relocated:0,promenadeTiles:0};
const squareSites=redesignSites.filter(s=>s.region==='square'&&s.kind!=='fountain');
const settled=redesignSites.filter(s=>!squareSites.includes(s));
const plazaBounds=plazaPlan.bounds;
const plazaAxis=rect(28.5,36,3,10);
for(const s of squareSites){
 const candidates=[];
 for(let y=plazaBounds.y+.75;y<plazaBounds.y+plazaBounds.h-.5;y+=.5)for(let x=plazaBounds.x+.75;x<plazaBounds.x+plazaBounds.w-.5;x+=.5){
  const edge=Math.min(x-plazaBounds.x,plazaBounds.x+plazaBounds.w-x,y-plazaBounds.y,plazaBounds.y+plazaBounds.h-y);
  if(edge>2.25)continue;
  candidates.push({x,y,score:edge+Math.hypot(x-s.x,y-s.y)*.06});
 }
 candidates.sort((a,b)=>a.score-b.score);
 const p=candidates.find(q=>{
  const o={...s,x:q.x,y:q.y},f=footprint(o,.15);
  return f.x>=plazaBounds.x&&f.y>=plazaBounds.y&&f.x+f.w<=plazaBounds.x+plazaBounds.w&&f.y+f.h<=plazaBounds.y+plazaBounds.h&&!intersects(f,plazaAxis)&&!objects.some(a=>intersects(f,footprint(a,.15)))&&!settled.some(a=>intersects(f,footprint(a,.2)))&&!squareSites.some(a=>a!==s&&!settled.includes(a)&&intersects(f,footprint(a,.12)))&&!protectedApproaches.some(a=>inside(a.x,a.y,o,R+.3));
 });
 if(p){Object.assign(s,{x:p.x,y:p.y});socialCoreReport.relocated++;}
 settled.push(s);
}
// Widen the short pond approach on clear ground, without covering existing props.
for(let y=33;y<36;y++)for(let x=27;x<33;x++){
 if(gridAt(x,y)||surface(x+.5,y+.5)!=='grass'||fixedTile(x,y)||reservedTile(x,y)||gardenPathAt(x+.5,y+.5))continue;
 const f=rect(x,y,1,1);
 if(objects.some(o=>intersects(f,footprint(o,R+.08)))||redesignSites.some(o=>intersects(f,footprint(o,.12)))||landscapeBeds.some(o=>intersects(f,footprint(o,.1))))continue;
 if(![.25,.5,.75].every(dx=>[.25,.5,.75].every(dy=>free(x+dx,y+dy))))continue;
 walkGrid[y*WIDTH+x]=3;socialCoreReport.promenadeTiles++;
}
rebuildSpatial();
/* 19.1.6.1: retire the monumental square, retain artwork requests for later. */
const meadowReport={retiredSquareTiles:120,relocated:0,pending:0};
const meadowSites=redesignSites.filter(s=>s.region==='square');
const meadowPlaced=redesignSites.filter(s=>s.region!=='square');
for(const s of meadowSites){
 const candidates=[];
 for(let y=34.75;y<46;y+=.75)for(let x=23.75;x<37;x+=.75){
  const edge=Math.min(Math.abs(x-24),Math.abs(x-36),Math.abs(y-36),Math.abs(y-46));
  if(edge>2.5)continue;
  candidates.push({x,y,d:Math.hypot(x-s.x,y-s.y)+edge});
 }
 candidates.sort((a,b)=>a.d-b.d);
 const p=candidates.find(q=>{
  const o={...s,x:q.x,y:q.y},f=footprint(o,R+.12);
  return surface(q.x,q.y)==='grass'&&!blocksWalk(o)&&!objects.some(a=>intersects(f,footprint(a,.15)))&&!meadowPlaced.some(a=>intersects(f,footprint(a,.2)))&&!landscapeBeds.some(a=>intersects(f,footprint(a,.1)))&&!gardenPaths.some(a=>intersects(f,rect(a.x,a.y,1,1)))&&!protectedApproaches.some(a=>inside(a.x,a.y,o,R+.3));
 });
 if(p){Object.assign(s,{x:p.x,y:p.y,region:'pond-meadow'});meadowPlaced.push(s);meadowReport.relocated++;}
 else{Object.assign(s,{region:'pond-meadow',status:'needs-new-site'});meadowReport.pending++;}
}
redesignReport.assigned=redesignSites.filter(s=>s.status==='reserved-for-redesign').length;
redesignReport.pending=redesignSites.filter(s=>s.status!=='reserved-for-redesign').map(s=>s.id);
rebuildSpatial();
/* 19.1.6.2: distributed residential gardens and meaningful green spaces. */
const distributedHousingReport={paths:0,trees:0,beds:0};
const housingDistricts=[
 {id:'north-homes',name:'Kuzey Evleri',x:15.5,y:20,r:10,homes:['house1','house2']},
 {id:'central-homes',name:'Orta Şehir Evleri',x:26,y:49,r:12,homes:['house3','house4','house5']},
 {id:'southern-homes',name:'Güney Evleri',x:50,y:82,r:12,homes:['house6','house7','house8']}
];
const oldHousing=lifePlaces.findIndex(p=>p.id==='homes');if(oldHousing>=0)lifePlaces.splice(oldHousing,1);
for(const d of housingDistricts)lifePlaces.push({id:d.id,name:d.name,purpose:'Bahçeli konutlar ve sakin sokaklar',x:d.x,y:d.y,r:d.r});
for(const p of lifePlaces){if(p.id==='west-social-lawn')p.name='Gölet Bahçesi';if(p.id==='neighborhood-court'){p.name='Mahalle Çayırı';p.purpose='Açık yeşil dinlenme alanı';}}
lifeReport.places=lifePlaces.length;
function housingClear(o){
 const f=footprint(o,R+.12);
 return plantingSafe(o,.12)&&!redesignSites.some(s=>intersects(f,footprint(s,.25)))&&!gardenPaths.some(p=>intersects(f,rect(p.x,p.y,1,1)))&&!homePavers.some(p=>intersects(f,rect(p.x-p.w/2,p.y-p.h/2,p.w,p.h)))&&!landscapeBeds.some(b=>intersects(f,footprint(b,.12)));
}
for(const d of housingDistricts)for(const id of d.homes){
 const o=objects.find(a=>a.id===id),p=parcelForBuilding(id);
 for(const q of p.front.approach){
  const x=Math.floor(q.x),y=Math.floor(q.y),key=x+':'+y;
  if(gardenKeys.has(key)||pedestrianAt(x+.5,y+.5)||surface(x+.5,y+.5)!=='grass'||redesignSites.some(s=>intersects(rect(x,y,1,1),footprint(s,.15))))continue;
  if(![.25,.5,.75].every(dx=>[.25,.5,.75].every(dy=>free(x+dx,y+dy))))continue;
  gardenKeys.add(key);gardenPaths.push({x,y});gardenReport.paths++;distributedHousingReport.paths++;
 }
 const candidates=[];
 for(let y=o.y-6;y<=o.y+6;y+=.5)for(let x=o.x-6;x<=o.x+6;x+=.5){
  const dist=Math.hypot(x-o.x,y-o.y);
  if(dist<4.2||dist>6||objects.some(a=>a.kind==='building'&&a!==o&&Math.hypot(a.x-x,a.y-y)<dist+.8))continue;
  candidates.push({x,y,score:Math.abs(dist-5.2)});
 }
 candidates.sort((a,b)=>a.score-b.score);
 const size='medium',s=treeSizes[size];
 for(const {x,y} of candidates){
  const tree={id:'district-yard-tree-'+id,kind:'tree',x,y,w:s.foot,h:s.foot,species:id==='house1'||id==='house7'?'tree-maple':'tree-green',sizeClass:size,visualScale:s.scale,group:d.id,district:districtAt(x,y)};
  if(!housingClear(tree)||!treeClearsDoorways(tree)||objects.some(a=>a.kind==='tree'&&Math.hypot(a.x-x,a.y-y)<3))continue;
  objects.push(tree);distributedHousingReport.trees++;landscapeReport.trees++;landscapeReport.byDistrict[tree.district]=(landscapeReport.byDistrict[tree.district]||0)+1;landscapeReport.bySize[size]=(landscapeReport.bySize[size]||0)+1;break;
 }
}
rebuildSpatial();
/* 19.1.6.4: prune ornamental paths that do not connect meaningful destinations. */
const pathCleanupReport={removed:0,grid:0,garden:0,isolatedGround:0};
const pathCells=new Map(),pathKey=(x,y)=>x+':'+y;
for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
 if(surface(x+.5,y+.5)==='park-path'||gardenPathAt(x+.5,y+.5))pathCells.set(pathKey(x,y),{x,y});
}
const pathNeighbors=(p)=>[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:p.x+dx,y:p.y+dy}));
const doorCells=new Set();
for(const p of parcels.filter(p=>p.front))for(const q of p.front.approach)doorCells.add(pathKey(Math.floor(q.x),Math.floor(q.y)));
for(const o of objects.filter(o=>o.entry))doorCells.add(pathKey(Math.floor(o.entry.x),Math.floor(o.entry.y)));
const pathAnchors=new Set();
for(const [k,p] of pathCells){
 if(doorCells.has(k)||pathNeighbors(p).some(q=>{
 const s=surface(q.x+.5,q.y+.5);
 return s==='paving'||s==='cobble'||s==='wood-terrace';
 }))pathAnchors.add(k);
}
const visitedPaths=new Set(),keepPaths=new Set();
for(const [k,p] of pathCells){
 if(visitedPaths.has(k))continue;
 const group=[k];visitedPaths.add(k);
 for(let i=0;i<group.length;i++)for(const q of pathNeighbors(pathCells.get(group[i]))){
  const n=pathKey(q.x,q.y);if(pathCells.has(n)&&!visitedPaths.has(n)){visitedPaths.add(n);group.push(n);}
 }
 // Keep routes between real connections; peel off branches ending in empty lawn.
 const anchors=group.filter(n=>pathAnchors.has(n));
 const live=new Set(group);
 if(anchors.length<2&&!group.some(n=>doorCells.has(n)))continue;
 let changed=true;
 while(changed){changed=false;for(const n of Array.from(live)){
  if(pathAnchors.has(n))continue;
  if(pathNeighbors(pathCells.get(n)).filter(q=>live.has(pathKey(q.x,q.y))).length<=1){live.delete(n);changed=true;}
 }}
 // Single pavement edge touching an otherwise empty patch is not a destination.
 for(const n of live)keepPaths.add(n);
}
const cleanedGround=new Set();
for(const [k,p] of pathCells){
 if(keepPaths.has(k))continue;
 if(gridAt(p.x,p.y)===3){walkGrid[p.y*WIDTH+p.x]=0;pathCleanupReport.grid++;}
 if(gardenKeys.delete(k))pathCleanupReport.garden++;
 if(surface(p.x+.5,p.y+.5)==='park-path'){cleanedGround.add(k);pathCleanupReport.isolatedGround++;}
 pathCleanupReport.removed++;
}
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const beforePathCleanupSurface=surface;
surface=function(x,y){return cleanedGround.has(pathKey(Math.floor(x),Math.floor(y)))?'grass':beforePathCleanupSurface(x,y);};
rebuildSpatial();
/* 19.1.6.5: continuous sidewalks; hide empty market hardscape until its objects return. */
const roadFinishReport={sidewalks:0,marketLawn:0,obsoletePaths:0,stoneConnectors:0};
const roadFinishBase=surface,roadFinishGrass=new Set(),stoneConnectors=new Set();
function clearGardenTile(x,y){gardenKeys.delete(pathKey(x,y));}
function mainRoadNeighbor(x,y){return pathNeighbors({x,y}).some(q=>gridAt(q.x,q.y)===1&&roads.some(r=>r.role==='main'&&inRect(q.x+.5,q.y+.5,r)));}
function realApproachTile(x,y){return doorCells.has(pathKey(x,y));}
for(let y=15;y<20;y++)for(let x=28;x<=36;x++){
 const k=pathKey(x,y),inMarket=inRect(x+.5,y+.5,marketSquare);
 if(!inMarket&&gridAt(x,y)!==3)continue;
 if(realApproachTile(x,y))continue;
 if(mainRoadNeighbor(x,y)){walkGrid[y*WIDTH+x]=2;clearGardenTile(x,y);roadFinishReport.sidewalks++;continue;}
 if(inMarket){roadFinishGrass.add(k);roadFinishReport.marketLawn++;}
 else{roadFinishGrass.add(k);roadFinishReport.obsoletePaths++;}
 if(gridAt(x,y)===3)walkGrid[y*WIDTH+x]=0;
 clearGardenTile(x,y);
}
// Keep one direct terrace connection, remove the redundant lower spur.
for(let x=10;x<=14;x++){
 const y=34,k=pathKey(x,y);
 if(gridAt(x,y)!==3||realApproachTile(x,y))continue;
 if(mainRoadNeighbor(x,y)){walkGrid[y*WIDTH+x]=2;roadFinishReport.sidewalks++;}
 else{walkGrid[y*WIDTH+x]=0;roadFinishGrass.add(k);roadFinishReport.obsoletePaths++;}
 clearGardenTile(x,y);
}
// Paths must not replace the continuous sidewalk strip or its stone texture.
for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
 const k=pathKey(x,y);
 if(gridAt(x,y)!==3&&!gardenKeys.has(k))continue;
 if(!mainRoadNeighbor(x,y))continue;
 walkGrid[y*WIDTH+x]=2;clearGardenTile(x,y);roadFinishGrass.delete(k);roadFinishReport.sidewalks++;
}
// Use matching small stone pavers for the cafe approach and house access lanes.
for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
 const k=pathKey(x,y);
 if(gridAt(x,y)!==3)continue;
 if(realApproachTile(x,y)||inRect(x+.5,y+.5,rect(11,26,4,4))){
  stoneConnectors.add(k);roadFinishReport.stoneConnectors++;
 }
}
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
surface=function(x,y){
 const ix=Math.floor(x),iy=Math.floor(y),k=pathKey(ix,iy);
 if(gridAt(ix,iy)===2&&mainRoadNeighbor(ix,iy))return 'cobble';
 if(roadFinishGrass.has(k))return 'grass';
 if(stoneConnectors.has(k))return 'cobble';
 return roadFinishBase(x,y);
};
rebuildSpatial();
/* 19.1.6.6: temporary clean planning view, with reversible decoration inventory. */
const planningDecor={objects:objects.filter(o=>!['building','water','pier'].includes(o.kind)),beds:landscapeBeds.slice()};
for(let i=objects.length-1;i>=0;i--)if(!['building','water','pier'].includes(objects[i].kind))objects.splice(i,1);
landscapeBeds.length=0;
const cleanLayoutReport={hiddenObjects:planningDecor.objects.length,hiddenBeds:planningDecor.beds.length,sidewalks:0,terraceArea:cafeTerrace.w*cafeTerrace.h};
rebuildSpatial();
for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
 if(!mainRoadNeighbor(x,y)||gridAt(x,y)===1||!landTile(x,y)||beachTile(x,y)||reservedTile(x,y)||inRect(x+.5,y+.5,cafeTerrace))continue;
 const f=rect(x,y,1,1);
 if(objects.some(o=>intersects(f,footprint(o,R))))continue;
 if(gridAt(x,y)!==2){walkGrid[y*WIDTH+x]=2;clearGardenTile(x,y);roadFinishGrass.delete(pathKey(x,y));cleanLayoutReport.sidewalks++;}
}
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const cleanBaseSurface=surface;
surface=function(x,y){const ix=Math.floor(x),iy=Math.floor(y);if(gridAt(ix,iy)===2&&mainRoadNeighbor(ix,iy))return 'cobble';return cleanBaseSurface(x,y);};
rebuildSpatial();
redesignSites.push({"id":"market-produce-basket","kind":"marketDisplay","x":33.75,"y":18.75,"w":0.36,"h":0.36,"status":"reserved-for-redesign","region":"market"});redesignReport.byKind["marketDisplay"]=(redesignReport.byKind["marketDisplay"]||0)+1;
redesignReport.assigned++;
/* 19.1.6.7: relocate the pond after planning, preserving all building and decoration records. */
const pondMoveReport={dx:-4.3,dy:8.2,roads:0,sidewalks:0};
const movedPond=objects.find(o=>o.id==='pond'),movedPier=objects.find(o=>o.id==='pier');
for(const o of [movedPond,movedPier]){
 o.x+=pondMoveReport.dx;o.y+=pondMoveReport.dy;
 if(o.entry){o.entry.x+=pondMoveReport.dx;o.entry.y+=pondMoveReport.dy;}
}
movedPier.cast={x:27+pondMoveReport.dx,y:28+pondMoveReport.dy};
const pondPlace=lifePlaces.find(p=>p.id==='pond');if(pondPlace){pondPlace.x=movedPond.x;pondPlace.y=movedPond.y;}
const pondZone=zones.find(z=>z.id==='pond');if(pondZone){pondZone.x+=pondMoveReport.dx;pondZone.y+=pondMoveReport.dy;}
rebuildSpatial();
const pondRoadFinish=new Map();
for(let y=20;y<=31;y++)for(let x=37;x<=40;x++){
 const f=rect(x,y,1,1);
 if(!landTile(x,y)||beachTile(x,y)||reservedTile(x,y)||objects.some(o=>intersects(f,footprint(o,R))))continue;
 const main=roads.some(r=>r.role==='main'&&inRect(x+.5,y+.5,r));
 if(!main&&x!==37&&x!==40)continue;
 const type=main?1:2;
 if(gridAt(x,y)!==type)pondMoveReport[main?'roads':'sidewalks']++;
 walkGrid[y*WIDTH+x]=type;clearGardenTile(x,y);roadFinishGrass.delete(pathKey(x,y));
 pondRoadFinish.set(pathKey(x,y),main?'paving':'cobble');
}
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const pondMoveBase=surface;
surface=function(x,y){return pondRoadFinish.get(pathKey(Math.floor(x),Math.floor(y)))||pondMoveBase(x,y);};
/* 19.1.6.8: align the pond's west edge with the adjacent house and connect its deck to the main street. */
const pondAccessReport={house:'house2',tiles:0};
const pondHouse=objects.find(o=>o.id===pondAccessReport.house);
const pondAlignDx=pondHouse.x-pondHouse.w/2+movedPond.w/2-movedPond.x;
for(const o of [movedPond,movedPier]){
 o.x+=pondAlignDx;
 if(o.entry)o.entry.x+=pondAlignDx;
 if(o.cast)o.cast.x+=pondAlignDx;
}
if(pondPlace)pondPlace.x=movedPond.x;
if(pondZone)pondZone.x+=pondAlignDx;
rebuildSpatial();
const pondAccessTiles=new Set();
for(let y=33;y<=34;y++)for(let x=19;x<=20;x++){
 if(!landTile(x,y)||!free(x+.5,y+.5))continue;
 const k=pathKey(x,y);walkGrid[y*WIDTH+x]=3;clearGardenTile(x,y);pondAccessTiles.add(k);pondAccessReport.tiles++;
}
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const pondAccessBase=surface;
surface=function(x,y){return pondAccessTiles.has(pathKey(Math.floor(x),Math.floor(y)))?'cobble':pondAccessBase(x,y);};
/* 19.1.6.9: bring the pond closer to the house and connect both entrances. */
const pondLinkReport={tiles:0,curbOpenings:0};
for(const o of [movedPond,movedPier]){
 o.x+=2;o.y-=3;
 if(o.entry){o.entry.x+=2;o.entry.y-=3;}
 if(o.cast){o.cast.x+=2;o.cast.y-=3;}
}
if(pondPlace){pondPlace.x=movedPond.x;pondPlace.y=movedPond.y;}
if(pondZone){pondZone.x+=2;pondZone.y-=3;}
rebuildSpatial();
for(const k of pondAccessTiles){const [x,y]=k.split(':').map(Number);walkGrid[y*WIDTH+x]=0;}
pondAccessTiles.clear();
const pondLinks=new Set();
function linkPondTile(x,y){
 if(!landTile(x,y)||!free(x+.5,y+.5))return;
 const k=pathKey(x,y);
 if(pondLinks.has(k))return;
 walkGrid[y*WIDTH+x]=3;clearGardenTile(x,y);pondLinks.add(k);pondLinkReport.tiles++;
}
// Two-tile approach from the street through an explicit opening in the curb.
// 19.1.6.11: exact two-tile centerline and a half-tile overlap under the wooden deck.
const pierCenterY=31, pierAlignDy=pierCenterY-movedPier.y;
movedPier.y=pierCenterY;
movedPier.entry.y+=pierAlignDy;
movedPier.cast.y+=pierAlignDy;
rebuildSpatial();
for(let y=30;y<=31;y++)for(let x=18;x<=20;x++)linkPondTile(x,y);
pondLinkReport.curbOpenings=2;
// 19.1.6.10: keep only the main-street-to-pier connection; retain the house's original doorstep.
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const pondLinkBase=surface;
surface=function(x,y){return pondLinks.has(pathKey(Math.floor(x),Math.floor(y)))?'paving':pondLinkBase(x,y);};
/* 19.1.7.1: first landscape pass, deliberately composed social gardens. */
const socialLandscapeReport={trees:0,beds:0,groups:[]};
const socialGardenPlans=[
 {id:'cafe-edge',trees:[[3,23,'tree-green','medium'],[2,26,'tree-cherry','small']]},
 {id:'cafe-lawn',trees:[[3,38,'tree-green','large'],[7,38,'tree-maple','medium'],[11,39,'tree-green','small']]},
 {id:'pond-upper',trees:[[32,24,'tree-green','medium'],[35,25,'tree-wisteria','small']]},
 {id:'pond-meadow-edge',trees:[[34,38,'tree-wisteria','medium'],[26,39,'tree-green','small'],[34,42,'tree-green','large']]}
];
for(const plan of socialGardenPlans){
 const group={id:plan.id,trees:0,beds:0};
 for(const [x,y,species,size] of plan.trees){
  const s=treeSizes[size],o={id:'social-garden-'+plan.id+'-'+group.trees,kind:'tree',x,y,w:s.foot,h:s.foot,species,sizeClass:size,visualScale:s.scale,district:districtAt(x,y),group:plan.id};
  if(!plantingSafe(o)||!treeClearsDoorways(o)||redesignSites.some(a=>intersects(footprint(a,.15),footprint(o,.2))))continue;
  objects.push(o);group.trees++;socialLandscapeReport.trees++;
  for(const [dx,dy,species,scale] of [[-.85,.9,'shrub-green',.9],[.2,1.15,'daisies',.75],[.95,.65,'shrub-pink',.85]]){
   const b={id:'social-bed-'+plan.id+'-'+group.beds,kind:'flowerbed',x:x+dx,y:y+dy,w:.3*scale,h:.3*scale,species,visualScale:scale};
   if(!plantingSafe(b,.02)||redesignSites.some(a=>intersects(footprint(a,.1),footprint(b,.1)))||landscapeBeds.some(a=>Math.hypot(a.x-b.x,a.y-b.y)<.6))continue;
   landscapeBeds.push(b);group.beds++;socialLandscapeReport.beds++;
  }
 }
 socialLandscapeReport.groups.push(group);
}
rebuildSpatial();
/* 19.1.7.2: residential gardens and park canopy, preserve clear streets and open lawns. */
const residentialLandscapeReport={trees:0,beds:0,groups:[]};
const residentialGardenPlans=[
 {id:'north-homes',homes:['house1','house2'],palette:['tree-maple','tree-cherry','tree-green']},
 {id:'central-homes',homes:['house3','house4','house5'],palette:['tree-green','tree-gold','tree-maple']},
 {id:'south-homes',homes:['house6','house7','house8'],palette:['tree-green','tree-maple','tree-cherry']}
];
function residentialPlant(id,x,y,species,size,group){
 const t=treeSizes[size],o={id,kind:'tree',x,y,w:t.foot,h:t.foot,species,sizeClass:size,visualScale:t.scale,district:districtAt(x,y),group:group.id};
 if(!plantingSafe(o)||!treeClearsDoorways(o)||redesignSites.some(a=>intersects(footprint(a,.25),footprint(o,.2)))||landscapeBeds.some(a=>intersects(footprint(a,.25),footprint(o,.2)))||objects.some(a=>a.kind==='tree'&&Math.hypot(a.x-x,a.y-y)<2.8))return false;
 objects.push(o);group.trees++;residentialLandscapeReport.trees++;
 for(const [dx,dy,sp,scale] of [[-.85,.65,'shrub-green',.85],[.25,1.05,'daisies',.75],[.95,.5,'shrub-pink',.9]]){
  const b={id:id+'-bed-'+group.beds,kind:'flowerbed',x:x+dx,y:y+dy,w:.3*scale,h:.3*scale,species:sp,visualScale:scale};
  if(!plantingSafe(b,.02)||redesignSites.some(a=>intersects(footprint(a,.15),footprint(b,.1)))||landscapeBeds.some(a=>Math.hypot(a.x-b.x,a.y-b.y)<.65))continue;
  landscapeBeds.push(b);group.beds++;residentialLandscapeReport.beds++;
 }
 return true;
}
for(const plan of residentialGardenPlans){
 const group={id:plan.id,trees:0,beds:0};
 for(const [i,id] of plan.homes.entries()){
  const house=objects.find(o=>o.id===id),front=parcelForBuilding(id).front, candidates=[];
  for(const radius of [4.5,5,5.5])for(let n=0;n<16;n++){
   const angle=n*Math.PI/8,x=house.x+Math.cos(angle)*radius,y=house.y+Math.sin(angle)*radius;
   const doorDist=Math.hypot(x-front.door.x,y-front.door.y);
   if(doorDist<3.5||objects.some(o=>o.kind==='building'&&o!==house&&Math.hypot(o.x-x,o.y-y)<radius))continue;
   candidates.push({x,y,score:Math.abs(radius-4.5)+Math.abs(doorDist-6)*.18});
  }
  candidates.sort((a,b)=>a.score-b.score);
  for(const c of candidates)if(residentialPlant('residential-garden-'+id,c.x,c.y,plan.palette[i%3],i%3===0?'medium':'small',group))break;
 }
 residentialLandscapeReport.groups.push(group);
}
// Loose tree groups on the park perimeter; the middle of each lawn stays open.
const parkGroup={id:'park-perimeter',trees:0,beds:0};
for(const [i,[x,y,species,size]] of [[3,41,'tree-cherry','medium'],[5,42,'tree-green','small'],[12,43,'tree-maple','large'],[20,43,'tree-green','medium'],[35,45,'tree-gold','small'],[4,34,'tree-green','medium'],[12,24,'tree-maple','small']].entries()){
 residentialPlant('park-perimeter-'+i,x,y,species,size,parkGroup);
}
residentialLandscapeReport.groups.push(parkGroup);
rebuildSpatial();
/* 19.1.7.3: retire all legacy tree visuals pending a new animated tree collection. */
const treeRedesignSites=objects.filter(o=>o.kind==='tree').map(o=>({id:o.id,x:o.x,y:o.y,species:o.species,sizeClass:o.sizeClass,status:'pending-animated-redesign'}));
for(let i=objects.length-1;i>=0;i--)if(objects[i].kind==='tree')objects.splice(i,1);
const treeRedesignReport={hidden:treeRedesignSites.length,active:0};
rebuildSpatial();
/* 19.1.7.4: commerce avenue landscaping; tree and street furniture artwork deferred. */
const avenueLandscapeReport={beds:0,groups:[],treeArtwork:'after-landscaping',furnitureArtwork:'after-landscaping'};
const avenuePlantingPlans=[
 {id:'shop-garden',centers:[[2.8,8.5],[12.4,8.5]]},
 {id:'games-garden',centers:[[20,8.5],[31,9.5]]},
 {id:'library-garden',centers:[[32,6],[40.8,9]]},
 {id:'atelier-garden',centers:[[40,4.5],[46.4,4]]},
 {id:'civic-garden',centers:[[52,4],[60,5],[60.5,10]]}
];
for(const plan of avenuePlantingPlans){
 const group={id:plan.id,beds:0};
 for(const [i,[x,y]] of plan.centers.entries()){
  for(const [j,[dx,dy,species,scale]] of [[-.45,-.4,'shrub-green',.95],[.4,-.3,'shrub-pink',.8],[.1,.55,'daisies',.75]].entries()){
   const b={id:'avenue-bed-'+plan.id+'-'+i+'-'+j,kind:'flowerbed',x:x+dx,y:y+dy,w:.3*scale,h:.3*scale,species,visualScale:scale};
   if(!plantingSafe(b,.04)||redesignSites.some(a=>intersects(footprint(a,.2),footprint(b,.1)))||landscapeBeds.some(a=>Math.hypot(a.x-b.x,a.y-b.y)<.65))continue;
   landscapeBeds.push(b);group.beds++;avenueLandscapeReport.beds++;
  }
 }
 avenueLandscapeReport.groups.push(group);
}
const landscapeDesignQueue={stage:'after-landscaping',collections:['animated-tree-set','street-furniture-and-lighting','reserved-object-redesigns'],treePlacementReferences:treeRedesignSites.length,objectPlacementReferences:redesignSites.length};
/* 19.1.7.5: defer planting until building sites and landscape geometry are final. */
const deferredPlantingSites=landscapeBeds.map(b=>({...b,status:'pending-final-planting'}));
landscapeBeds.length=0;
const deferredPlantingReport={hidden:deferredPlantingSites.length,active:0,stage:'after-building-and-landscape-design'};
landscapeDesignQueue.finalPlantingStage='after-building-and-object-placement';
rebuildSpatial();
/* 19.1.7.6: connected waterfront promenade and pier landing, without decoration. */
const waterfrontLandscapeReport={connections:0,landing:0,sidewalkOpenings:0};
const waterfrontLandscapeCells=new Map();
function waterfrontGround(x,y,type,group){
 if(!landTile(x,y)||reservedTile(x,y)||!free(x+.5,y+.5))return;
 const k=pathKey(x,y);walkGrid[y*WIDTH+x]=type;clearGardenTile(x,y);
 waterfrontLandscapeCells.set(k,type===3?'paving':'cobble');waterfrontLandscapeReport[group]++;
}
// Direct public access from the avenue into the promenade at the fishing pier.
for(let y=43;y<=44;y++)for(let x=51;x<=52;x++)waterfrontGround(x,y,3,x===51?'sidewalkOpenings':'connections');
// A second connection for the southern walking circuit.
for(let y=54;y<=55;y++)for(let x=51;x<=52;x++)waterfrontGround(x,y,3,x===51?'sidewalkOpenings':'connections');
// Continuous stone landing from the promenade to the existing coastal deck.
for(let y=43;y<=44;y++)for(let x=57;x<=59;x++)waterfrontGround(x,y,3,'landing');
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const waterfrontLandscapeBase=surface;
surface=function(x,y){return waterfrontLandscapeCells.get(pathKey(Math.floor(x),Math.floor(y)))||waterfrontLandscapeBase(x,y);};
rebuildSpatial();
/* 19.1.7.7: clear ornamental garden grids and retain useful public access. */
const southernLandscapeReport={cleared:0,connections:0,buildingReserves:0};
const southernCleared=new Set(),southernLinks=new Set();
const southernLots=publicGardenLots.slice();
for(const q of gardenPaths){
 if(!southernLots.some(r=>inRect(q.x+.5,q.y+.5,r)))continue;
 const k=pathKey(q.x,q.y);gardenKeys.delete(k);southernCleared.add(k);
 if(gridAt(q.x,q.y)===3)walkGrid[q.y*WIDTH+q.x]=0;
 southernLandscapeReport.cleared++;
}
// Two simple cross-park routes with uninterrupted connections to the streets.
for(const [start,end] of [[1,14],[18,37]])for(let x=start;x<=end;x++)for(const y of [80,81]){
 if(!landTile(x,y)||!free(x+.5,y+.5))continue;
 const k=pathKey(x,y);walkGrid[y*WIDTH+x]=3;gardenKeys.delete(k);southernCleared.delete(k);southernLinks.add(k);southernLandscapeReport.connections++;
}
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const southernLandscapeBase=surface;
surface=function(x,y){const k=pathKey(Math.floor(x),Math.floor(y));if(southernLinks.has(k))return 'paving';if(southernCleared.has(k))return 'grass';return southernLandscapeBase(x,y);};
const southernBuildingReserves=reserves.filter(r=>r.y>=97).map(r=>({...r,status:'reserved-unbuilt'}));
southernLandscapeReport.buildingReserves=southernBuildingReserves.length;
/* 19.1.7.8: reserve flexible southern building plots and prepare their street entrances. */
const expansionAccessReport={plots:0,entranceTiles:0,openings:0};
const expansionAccessCells=new Set();
const expansionUses={'homes-west':'residential','homes-east':'residential','future-plaza':'community-and-social','future-east':'mixed-use','future-coast':'waterfront-services'};
const expansionBuildingPlan=southernBuildingReserves.map(r=>{
 const x=Math.floor(r.x+r.w/2)-1;
 const access={x,y:r.y-1,w:2,h:3};
 const buildingEnvelope={x:r.x+2,y:r.y+3,w:r.w-4,h:r.h-5};
 for(let y=access.y;y<access.y+access.h;y++)for(let xx=x;xx<x+2;xx++){
  if(!landTile(xx,y)||!free(xx+.5,y+.5)||gridAt(xx,y)===1)continue;
  const k=pathKey(xx,y);if(expansionAccessCells.has(k))continue;
  walkGrid[y*WIDTH+xx]=3;clearGardenTile(xx,y);expansionAccessCells.add(k);
  expansionAccessReport.entranceTiles++;if(y===access.y)expansionAccessReport.openings++;
 }
 expansionAccessReport.plots++;
 return {id:r.id,use:expansionUses[r.id],status:'reserved-unbuilt',access,buildingEnvelope};
});
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const expansionAccessBase=surface;
surface=function(x,y){return expansionAccessCells.has(pathKey(Math.floor(x),Math.floor(y)))?'paving':expansionAccessBase(x,y);};
/* 19.1.7.9: stitch the southern park and residential pedestrian network together. */
const neighborhoodAccessReport={tiles:0,curbOpenings:0,socialLawns:0};
const neighborhoodAccessCells=new Set();
function neighborhoodLink(x,y){
 if(!landTile(x,y)||reservedTile(x,y)||gridAt(x,y)===1||!free(x+.5,y+.5))return;
 const k=pathKey(x,y);if(neighborhoodAccessCells.has(k))return;
 if(gridAt(x,y)===2)neighborhoodAccessReport.curbOpenings++;
 walkGrid[y*WIDTH+x]=3;clearGardenTile(x,y);neighborhoodAccessCells.add(k);neighborhoodAccessReport.tiles++;
}
// Continue the two-tile cross-park route through the residential quarter.
for(let x=41;x<=67;x++)for(const y of [80,81])neighborhoodLink(x,y);
// Connect the house-side approach to the cross-park walk and eastern avenue.
for(let y=76;y<=79;y++)for(const x of [65,66])neighborhoodLink(x,y);
// Keep open community lawns between routes and homes; no props or structures yet.
const neighborhoodSocialLawns=[
 {id:'southern-community-lawn',x:50,y:72,w:13,h:4,use:'open-social-space'},
 {id:'southern-rest-lawn',x:62,y:84,w:4,h:6,use:'open-social-space'}
];
neighborhoodAccessReport.socialLawns=neighborhoodSocialLawns.length;
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const neighborhoodAccessBase=surface;
surface=function(x,y){return neighborhoodAccessCells.has(pathKey(Math.floor(x),Math.floor(y)))?'paving':neighborhoodAccessBase(x,y);};
/* 19.1.7.10: simplify the remaining ornamental garden grid and unify public access. */
const finalGroundReport={removedGardenTiles:0,walkwayTiles:0,connectedComponents:0,blockedRoadTiles:0};
const botanicalCleared=new Set(),botanicalLinks=new Set();
const botanicalLot=gardenZones.find(z=>z.id==='botanical');
for(const q of gardenPaths){
 if(!inRect(q.x+.5,q.y+.5,botanicalLot))continue;
 const k=pathKey(q.x,q.y);gardenKeys.delete(k);botanicalCleared.add(k);
 if(gridAt(q.x,q.y)===3)walkGrid[q.y*WIDTH+q.x]=0;
 finalGroundReport.removedGardenTiles++;
}
// A simple L-shaped public walkway along two edges leaves the interior clear.
function botanicalLink(x,y){
 if(!landTile(x,y)||reservedTile(x,y)||gridAt(x,y)===1||!free(x+.5,y+.5))return;
 const k=pathKey(x,y);if(botanicalLinks.has(k))return;
 walkGrid[y*WIDTH+x]=3;gardenKeys.delete(k);botanicalCleared.delete(k);botanicalLinks.add(k);finalGroundReport.walkwayTiles++;
}
for(let x=72;x<=85;x++)for(const y of [86,87])botanicalLink(x,y);
for(let y=88;y<=91;y++)for(const x of [84,85])botanicalLink(x,y);
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const finalGroundBase=surface;
surface=function(x,y){const k=pathKey(Math.floor(x),Math.floor(y));if(botanicalLinks.has(k))return 'paving';if(botanicalCleared.has(k))return 'grass';return finalGroundBase(x,y);};
/* 19.1.7.11: final public-space access and flexible building-ready landscape. */
const landscapeHandoffReport={accessTiles:0,buildingPlots:expansionBuildingPlan.length,openSpaces:0};
const landscapeHandoffCells=new Set();
// Connect both existing southern social lawns to the pedestrian network without paving their interiors.
for(const [x0,y0,w,h] of [[63,76,2,4],[64,82,2,2]]){
 for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){
  if(!landTile(x,y)||reservedTile(x,y)||gridAt(x,y)===1||!free(x+.5,y+.5))continue;
  const k=pathKey(x,y);if(landscapeHandoffCells.has(k))continue;
  walkGrid[y*WIDTH+x]=3;clearGardenTile(x,y);landscapeHandoffCells.add(k);landscapeHandoffReport.accessTiles++;
 }
}
const landscapeOpenSpaces=[...neighborhoodSocialLawns.map(r=>({...r})),...publicGardenLots.map(r=>({...r,use:'public-park'})),{...botanicalLot,use:'public-garden'}];
landscapeHandoffReport.openSpaces=landscapeOpenSpaces.length;
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const landscapeHandoffBase=surface;
surface=function(x,y){return landscapeHandoffCells.has(pathKey(Math.floor(x),Math.floor(y)))?'paving':landscapeHandoffBase(x,y);};
// Record actual network diagnostics, excluding the intentionally isolated blue-house doorstep.
const landscapeVisited=new Set();
for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
 if(!gridAt(x,y))continue;
 if(!free(x+.5,y+.5))finalGroundReport.blockedRoadTiles++;
 const k=pathKey(x,y);if(landscapeVisited.has(k))continue;
 const queue=[{x,y}];landscapeVisited.add(k);
 for(let i=0;i<queue.length;i++)for(const q of pathNeighbors(queue[i])){
  const n=pathKey(q.x,q.y);if(gridAt(q.x,q.y)&&!landscapeVisited.has(n)){landscapeVisited.add(n);queue.push(q);}
 }
 if(queue.length>1)finalGroundReport.connectedComponents++;
}
/* 19.1.8.1: enlarge the cafe terrace, leaving all furnishing to the design phase. */
const expandedCafeTerrace=rect(1,30,12,8);
const cafeTerraceReport={previousArea:cleanLayoutReport.terraceArea,area:0,entranceTiles:0};
const expandedCafeCells=new Set(),cafeEntranceCells=new Set();
for(let y=30;y<38;y++)for(let x=1;x<13;x++){
 if(!landTile(x,y)||!free(x+.5,y+.5)||gridAt(x,y)===1||gridAt(x,y)===2)continue;
 const k=pathKey(x,y);expandedCafeCells.add(k);clearGardenTile(x,y);walkGrid[y*WIDTH+x]=0;cafeTerraceReport.area++;
}
// A short two-tile-wide entrance joins the terrace to the main street.
for(const y of [31,32])for(const x of [13,14]){
 if(!landTile(x,y)||!free(x+.5,y+.5)||gridAt(x,y)===1)continue;
 const k=pathKey(x,y);cafeEntranceCells.add(k);clearGardenTile(x,y);walkGrid[y*WIDTH+x]=3;cafeTerraceReport.entranceTiles++;
}
// 19.1.8.16: side passage from the cafe frontage to the terrace.
for(const y of [28,29,30])for(const x of [11,12]){
 if(!landTile(x,y)||!free(x+.5,y+.5)||gridAt(x,y)===1||gridAt(x,y)===2)continue;
 const k=pathKey(x,y);expandedCafeCells.delete(k);cafeEntranceCells.add(k);clearGardenTile(x,y);walkGrid[y*WIDTH+x]=3;
}
cafeTerraceReport.area=expandedCafeCells.size;cafeTerraceReport.entranceTiles=cafeEntranceCells.size;
for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
gardenReport.paths=gardenPaths.length;
const expandedCafeBase=surface;
surface=function(x,y){const k=pathKey(Math.floor(x),Math.floor(y));if(expandedCafeCells.has(k))return 'wood-terrace';if(cafeEntranceCells.has(k))return 'paving';return expandedCafeBase(x,y);};
cleanLayoutReport.terraceArea=cafeTerraceReport.area;
const expandedCafePlace=lifePlaces.find(p=>p.id==='cafe-terrace');
if(expandedCafePlace)Object.assign(expandedCafePlace,{x:7,y:34,r:6});
rebuildSpatial();
/* 19.1.8.2: bespoke cafe collection, six spaced tables and four usable seats each. */
const cafeCollectionReport={tables:0,seats:0};
const baseCafeChairLayout=cafeChairLayout;
cafeChairLayout=function(table){if(table.collection!=='terrace-premium')return baseCafeChairLayout(table);return [[-.77,0],[.77,0],[0,-.77],[0,.77]].map(([dx,dy])=>({x:table.x+dx,y:table.y+dy,dx:Math.sign(dx),dy:Math.sign(dy)}));};
for(const [i,[x,y]] of [[3.1,32],[7.1,31.65],[10.65,32.1],[3.55,36.15],[7.15,36.05],[10.7,35.85]].entries()){
 const table={id:'terrace-premium-'+i,kind:'cafeTable',collection:'terrace-premium',x,y,w:1.08,h:1.08,canopy:i%3!==1};
 objects.push(table);cafeCollectionReport.tables++;
}
rebuildSpatial();
for(const table of objects.filter(o=>o.collection==='terrace-premium')){
 for(const [i,c] of cafeChairLayout(table).entries()){
  const entry={x:table.x+c.dx*1.25,y:table.y+c.dy*1.25};
  if(!free(entry.x,entry.y))continue;
  objects.push({id:table.id+'-seat-'+i,tableId:table.id,kind:'cafeSeat',action:'sit',x:c.x,y:c.y,w:.44,h:.44,entry});
  cafeCollectionReport.seats++;
 }
}
rebuildSpatial();
/* 19.1.8.3: two comfortable lounge groups and a clear terrace perimeter. */
const cafeLoungeReport={groups:0,seats:0,edgeTiles:0};
for(const table of objects.filter(o=>o.collection==='terrace-premium'&&!o.canopy)){
 table.lounge=true;cafeLoungeReport.groups++;
 cafeLoungeReport.seats+=objects.filter(o=>o.tableId===table.id&&o.kind==='cafeSeat').length;
}
const cafeTerraceEdges=[
 {x:1.04,y:30.04,w:11.92,h:.075},
 {x:1.04,y:37.885,w:11.92,h:.075},
 {x:1.04,y:30.115,w:.075,h:7.77},
 {x:12.885,y:30.115,w:.075,h:.885},
 {x:12.885,y:33,w:.075,h:4.885}
];
cafeLoungeReport.edgeTiles=cafeTerraceEdges.length;
const cafeEdgeVisuals=(()=>{
 const out=[];let id=0;
 for(const [axis,fixed,start,end] of [['x',30.12,1.15,5.65],['x',30.12,10.65,10.95],['x',37.8,1.15,12.8],['y',1.15,30.12,37.8],['y',12.8,33.3,37.8]]){
  const count=Math.ceil((end-start)/1.5);
  for(let i=0;i<count;i++){const lo=start+(end-start)*i/count,hi=start+(end-start)*(i+1)/count,mid=(lo+hi)/2;out.push({id:'cafe-rail-'+id++,kind:'cafeRailVisual',x:axis==='x'?mid:fixed,y:axis==='x'?fixed:mid,w:axis==='x'?hi-lo:.12,h:axis==='y'?hi-lo:.12,axis,lo,hi,fixed});}
 }
 for(const [x,y] of [[1.15,30.12],[1.15,37.8],[12.8,37.8],[12.8,33.3]])out.push({id:'cafe-lantern-'+id++,kind:'cafeLanternVisual',x,y,w:.14,h:.14});
 return out;
})();

/* 19.1.9.1: cinema exterior site, first southern social building. */
const cinemaPlot=expansionBuildingPlan.find(p=>p.id==='future-plaza');
const cinemaSite={id:'cinema',kind:'building',style:'cinema',x:54,y:105,w:10,h:8,facing:'south'};
objects.push(cinemaSite);
const cinemaPaving=new Set();
for(let yy=99;yy<=100;yy++)for(let xx=49;xx<=58;xx++){const key=pathKey(xx,yy);cinemaPaving.add(key);walkGrid[yy*WIDTH+xx]=3;}
// South-facing artwork: flush entrance apron and centered link to the existing avenue.
for(let yy=109;yy<=117;yy++){
 const from=yy<=110?49:52,to=yy<=110?58:55;
 for(let xx=from;xx<=to;xx++){
  if(!landTile(xx,yy)||!free(xx+.5,yy+.5)||gridAt(xx,yy)===1||gridAt(xx,yy)===2)continue;
  cinemaPaving.add(pathKey(xx,yy));clearGardenTile(xx,yy);walkGrid[yy*WIDTH+xx]=3;
 }
}
const cinemaSurfaceBase=surface;
surface=function(x,y){return cinemaPaving.has(pathKey(Math.floor(x),Math.floor(y)))?'paving':cinemaSurfaceBase(x,y);};
cinemaPlot.status='painted-exterior-prepared';cinemaPlot.buildingId='cinema';
objects.push(...cafeEdgeVisuals);
objects.push(...[{"id":"cafe-terrace-pot-1","kind":"cafePotVisual","x":1.65,"y":35.5,"w":0.38,"h":0.38},{"id":"cafe-terrace-pot-2","kind":"cafePotVisual","x":5.3,"y":37.25,"w":0.38,"h":0.38},{"id":"cafe-terrace-pot-3","kind":"cafePotVisual","x":9.2,"y":37.25,"w":0.38,"h":0.38},{"id":"cafe-terrace-pot-4","kind":"cafePotVisual","x":5.25,"y":30.65,"w":0.38,"h":0.38}]);
rebuildSpatial();
/* 19.3.11: compact fishing shop outside the existing coastal promenade. */
const fishingShopSite={id:'fishing-shop',kind:'building',style:'fishing-shop',x:55.5,y:24.25,w:5.75,h:6.9,facing:'east',collision:{dx:-.25,dy:-.15,w:3.5,h:9.0}};
const fishingShopDoor={x:57.35,y:25.8};
function fishingShopSiteClear(){
 for(let x=fishingShopSite.x-fishingShopSite.w/2-R;x<=fishingShopSite.x+fishingShopSite.w/2+R;x+=.1)
  for(let y=fishingShopSite.y-fishingShopSite.h/2-R;y<=fishingShopSite.y+fishingShopSite.h/2+R;y+=.1)
   if(!free(x,y)||roadAt(x,y)||surface(x,y)!=='grass')return false;
 return free(fishingShopDoor.x,fishingShopDoor.y);
}
const fishingShopReport={placed:false,door:fishingShopDoor,site:{...fishingShopSite},approachTiles:0};
const fishingShopPaving=new Set();
if(fishingShopSiteClear()){
 objects.push(fishingShopSite);fishingShopReport.placed=true;rebuildSpatial();
 // South-facing entrance connects to the existing waterfront promenade, without changing roads.
 for(let yy=28;yy<=33;yy++)for(let xx=55;xx<=56;xx++){
  if(!landTile(xx,yy)||!free(xx+.5,yy+.5)||roadAt(xx+.5,yy+.5))continue;
  fishingShopPaving.add(pathKey(xx,yy));clearGardenTile(xx,yy);walkGrid[yy*WIDTH+xx]=3;
 }
 fishingShopReport.approachTiles=fishingShopPaving.size;
}
const fishingShopSurfaceBase=surface;
surface=function(x,y){return fishingShopPaving.has(pathKey(Math.floor(x),Math.floor(y)))?'paving':fishingShopSurfaceBase(x,y);};
rebuildSpatial();
/* 19.4.1 — Review-only decor placement planner. No collision or drawing activation. */
const decorTreeAssets={"tree-green":"tree-green","tree-cherry":"tree-cherry","tree-maple":"tree-maple","tree-wisteria":"tree-wisteria","tree-gold":"tree-orange"},decorPlantAssets={"daisies":"plant-daisy","shrub-pink":"shrub-azalea","shrub-green":"hedge-trimmed"};
function decorRectOverlap(a,b){return a.x-a.w/2<b.x+b.w/2&&a.x+a.w/2>b.x-b.w/2&&a.y-a.h/2<b.y+b.h/2&&a.y+a.h/2>b.y-b.h/2;}
function decorApproachPoints(){
 const points=[];
 for(const parcel of parcels){const f=parcel.front;if(!f)continue;for(const q of [f.door,f.road,...(f.approach||[])])if(q&&Number.isFinite(q.x)&&Number.isFinite(q.y))points.push(q);}
 for(const o of objects){if(o.entry)points.push(o.entry);if(o.kind==='pier'&&o.cast)points.push(o.cast);}
 if(fishingShopReport.placed){for(let y=fishingShopDoor.y;y<=33.5;y+=.25)points.push({x:fishingShopDoor.x,y});}
 const cinema=objects.find(o=>o.id==='cinema');if(cinema)for(let y=cinema.y+cinema.h/2;y<=117;y+=.25)points.push({x:cinema.x,y});
 return points;
}
function decorPlacementCheck(candidate,accepted=[],protectedPoints=decorApproachPoints()){
 if(!candidate||![candidate.x,candidate.y,candidate.w,candidate.h].every(Number.isFinite)||candidate.w<=0||candidate.h<=0||candidate.w>12||candidate.h>12)return 'invalid';
 const pad=.35,box={...candidate,w:candidate.w+2*pad,h:candidate.h+2*pad};
 const x0=box.x-box.w/2,x1=box.x+box.w/2,y0=box.y-box.h/2,y1=box.y+box.h/2;
 if(x0<R||y0<R||x1>WIDTH-R||y1>HEIGHT-R)return 'bounds';
 if(objects.some(o=>decorRectOverlap(box,o)))return 'existing-object';
 if(accepted.some(o=>decorRectOverlap(box,o)))return 'planned-overlap';
 if(protectedPoints.some(q=>Math.abs(q.x-box.x)<=box.w/2+.65&&Math.abs(q.y-box.y)<=box.h/2+.65))return 'entrance';
 if(reserves.some(r=>!['garden-west','garden-east'].includes(r.id)&&decorRectOverlap(box,{x:r.x+r.w/2,y:r.y+r.h/2,w:r.w,h:r.h})))return 'future-building';
 for(let x=Math.floor(x0);x<=Math.floor(x1);x++)for(let y=Math.floor(y0);y<=Math.floor(y1);y++){
  const a=Math.max(x0,Math.min(x1,x+.5)),b=Math.max(y0,Math.min(y1,y+.5));
  if(isSea(a,b)||surface(a,b)!=='grass'||walkClass(a,b)!=='none'||!free(a,b))return 'protected-ground';
 }
 return 'clear';
}
function buildDecorPlacementDraft(){
 const accepted=[],rows=[],points=decorApproachPoints();
 const append=(site,kind,map)=>{
  const key=map[site.species],scale=site.sizeClass==='large'?1.25:site.sizeClass==='small'?.8:1;
  const footprint=kind==='tree'?.55*scale:Math.max(.3,site.w||.3);
  const row={id:site.id,kind,asset:key?key+'-painted-v1.webp':null,x:site.x,y:site.y,w:footprint,h:kind==='tree'?footprint:Math.max(.3,site.h||.3),region:districtAt(site.x,site.y),active:false};
  row.result=key?decorPlacementCheck(row,accepted,points):'asset-review';
  if(row.result==='clear')accepted.push(row);
  rows.push(row);
 };
 for(const site of treeRedesignSites)append(site,'tree',decorTreeAssets);
 for(const site of deferredPlantingSites)append(site,'plant',decorPlantAssets);
 const reserved=redesignSites.map(site=>({id:site.id,kind:site.kind,x:site.x,y:site.y,region:site.region||districtAt(site.x,site.y),result:'manual-review',active:false}));
 return {version:'19.4.1',active:false,protectedPoints:points.length,rows,reserved,clear:accepted.length,rejected:rows.length-accepted.length};
}
const decorPlacementDraft=buildDecorPlacementDraft();
/* 19.4.2 — First safe landscape batch; keep small plants passable. */
const integratedVegetationReport={version:'19.4.2',trees:0,plants:0,skipped:0};
const vegetationSpecies={'tree-orange':'tree-gold','plant-daisy':'daisies','shrub-azalea':'shrub-pink','hedge-trimmed':'shrub-green'};
for(const row of decorPlacementDraft.rows){
 if(row.result!=='clear'){integratedVegetationReport.skipped++;continue;}
 const key=row.asset.replace('-painted-v1.webp',''),species=vegetationSpecies[key]||key,isTree=row.kind==='tree';
 const scale=isTree?row.w/.55:Math.max(.75,Math.min(1.15,row.w/.3));
 const o={id:'decor-'+row.id,kind:isTree?'tree':'flowerbed',x:row.x,y:row.y,w:row.w,h:row.h,species,visualScale:scale,decorAsset:row.asset,decorWidth:isTree?155*scale:(key==='hedge-trimmed'?54:42)*scale};
 if(isTree){objects.push(o);integratedVegetationReport.trees++;}else{landscapeBeds.push(o);integratedVegetationReport.plants++;}
 row.active=true;
}
rebuildSpatial();
/* 19.4.2.1 — Recover rejected vegetation near its original district without altering existing placements. */
const vegetationRecoveryReport={version:'19.4.2.1',relocated:[],unresolved:[]};
for(const row of decorPlacementDraft.rows.filter(row=>!row.active)){
 const occupied=landscapeBeds.filter(o=>o.decorAsset),options=[];
 for(let dx=-3;dx<=3;dx+=.25)for(let dy=-3;dy<=3;dy+=.25){
  const distance=Math.hypot(dx,dy);if(distance>3)continue;
  const c={...row,x:row.x+dx,y:row.y+dy};
  if(districtAt(c.x,c.y)!==row.region||decorPlacementCheck(c,occupied)!=='clear')continue;
  options.push({...c,distance});
 }
 options.sort((a,b)=>a.distance-b.distance||a.x-b.x||a.y-b.y);
 const c=options[0];if(!c){vegetationRecoveryReport.unresolved.push(row.id);continue;}
 const key=row.asset.replace('-painted-v1.webp',''),species=vegetationSpecies[key]||key,isTree=row.kind==='tree';
 const scale=isTree?row.w/.55:Math.max(.75,Math.min(1.15,row.w/.3));
 const o={id:'decor-'+row.id,kind:isTree?'tree':'flowerbed',x:c.x,y:c.y,w:row.w,h:row.h,species,visualScale:scale,decorAsset:row.asset,decorWidth:isTree?155*scale:(key==='hedge-trimmed'?54:42)*scale};
 if(isTree){objects.push(o);integratedVegetationReport.trees++;rebuildSpatial();}else{landscapeBeds.push(o);integratedVegetationReport.plants++;}
 vegetationRecoveryReport.relocated.push({id:row.id,from:{x:row.x,y:row.y},to:{x:c.x,y:c.y},distance:c.distance});
 row.x=c.x;row.y=c.y;row.result='clear';row.active=true;
}
integratedVegetationReport.skipped=vegetationRecoveryReport.unresolved.length;
integratedVegetationReport.version='19.4.2.1';
decorPlacementDraft.clear=decorPlacementDraft.rows.filter(r=>r.active).length;
decorPlacementDraft.rejected=decorPlacementDraft.rows.length-decorPlacementDraft.clear;
rebuildSpatial();

/* 19.4.2.2 — Curated perimeter planting groups; no new roads or buildings. */
const landscapeClusterPlans=[{"id":"coast","trees":[[54,18.5,"pine",1],[59.5,18.5,"willow",1.1],[60.5,26,"cypress",0.85]],"plants":[[53.5,29.5,"lavender"],[54.5,29.75,"grass"],[59,29.5,"iris"],[60,29.75,"green-hosta"],[60.75,24,"purple-hosta"],[60.5,19.8,"lavender"]]},{"id":"meadow","trees":[[26,38,"floral-dwarf",0.85],[36,39,"willow",1.1]],"plants":[[25.5,39.25,"violet"],[26.5,39.5,"daisy"],[27.5,38.25,"magenta"],[35.5,40.5,"iris"],[36.5,40.75,"grass"],[35.5,41.75,"purple-hosta"]]},{"id":"park","trees":[[3.5,27.5,"hydrangea",0.85],[21.5,34.5,"pine",0.9]],"plants":[[4.5,26.5,"green-hosta"],[4.5,28.5,"violet"],[20.5,33.5,"lavender"],[20.5,35.5,"magenta"]]},{"id":"south-west","trees":[[4.5,73.5,"pine",1],[11.5,76.5,"cherry",1],[4.5,87.5,"maple",1.1],[11.5,88.5,"wisteria",1]],"plants":[[3.5,74.5,"lavender"],[4.5,75.5,"violet"],[11.5,74.75,"iris"],[12.5,75.5,"grass"],[3.5,86,"green-hosta"],[4.5,85.75,"purple-hosta"],[10.5,87.5,"magenta"],[12.5,87,"daisy"]]},{"id":"south-east","trees":[[22.5,73.5,"orange",0.95],[34.5,74.5,"cypress",1],[22.5,87.5,"floral-dwarf",1],[34.5,87.5,"hydrangea",1]],"plants":[[21.5,74.5,"grass"],[22.5,75.5,"green-hosta"],[33.5,75.5,"lavender"],[35.5,75.75,"purple-hosta"],[21.5,86,"iris"],[23.5,86.5,"violet"],[33.5,86.5,"magenta"],[35.5,86.5,"daisy"]]},{"id":"botanical","trees":[[75.5,83.5,"cherry",0.9],[80.5,83.5,"wisteria",1],[85.5,83.5,"cypress",0.9]],"plants":[[74.5,84.5,"iris"],[76.5,84.5,"violet"],[79.5,84.5,"lavender"],[81.5,84.5,"magenta"],[84.5,84.5,"green-hosta"],[75.5,89.5,"purple-hosta"],[80.5,89.5,"daisy"],[85.5,89.5,"grass"]]}];
const landscapeClusterReport={version:'19.4.2.2',trees:0,plants:0,groups:[],skipped:[]};
const clusterFallbackSpecies={'tree-pine':'tree-pine','tree-willow':'tree-green','tree-cypress':'tree-pine','tree-floral-dwarf':'tree-cherry','tree-hydrangea':'tree-cherry','tree-orange':'tree-gold','tree-maple':'tree-maple','tree-cherry':'tree-cherry','tree-wisteria':'tree-wisteria'};
const clusterApproaches=decorApproachPoints();
for(const group of landscapeClusterPlans){
 const summary={id:group.id,trees:0,plants:0};
 for(const kind of ['tree','plant']){
  const list=kind==='tree'?group.trees:group.plants,isTree=kind==='tree';
  for(let i=0;i<list.length;i++){
   const [x,y,name,scale=1]=list[i],key=kind+'-'+name,id='decor-cluster-'+group.id+'-'+kind+'-'+i;
   const foot=isTree?.55*scale:.30,asset=key+'-painted-v1.webp';
   const row={id,x,y,w:foot,h:foot};
   const reason=decorPlacementCheck(row,landscapeBeds,clusterApproaches);
   // Keep trunks spaced, and preserve room for future seating and gathering.
   if(reason!=='clear'||(isTree&&objects.some(o=>o.kind==='tree'&&Math.hypot(o.x-x,o.y-y)<2.8))){landscapeClusterReport.skipped.push({id,reason:reason==='clear'?'tree-spacing':reason});continue;}
   const o={...row,kind:isTree?'tree':'flowerbed',species:isTree?(clusterFallbackSpecies[key]||'tree-green'):'daisies',visualScale:scale,decorAsset:asset,decorWidth:isTree?155*scale:42*scale};
   if(isTree){objects.push(o);rebuildSpatial();summary.trees++;landscapeClusterReport.trees++;}else{landscapeBeds.push(o);summary.plants++;landscapeClusterReport.plants++;}
  }
 }
 landscapeClusterReport.groups.push(summary);
}
integratedVegetationReport.trees+=landscapeClusterReport.trees;
integratedVegetationReport.plants+=landscapeClusterReport.plants;
integratedVegetationReport.version='19.4.2.2';
rebuildSpatial();
/* 19.4.3.1 — Curated bench sites, validated against the finished landscape. */
const integratedBenchPlan=[["plaza-bench-west",26,45.25,"north","royal","square"],["plaza-bench-east",24.5,41.5,"east","royal","square"],["bench1",25,37.5,"east","royal","square"],["bench2",20.25,28.75,"west","curved","park"],["park-bench-3",3.75,28.75,"east","curved","park"],["home-bench",21.75,43.75,"west","classic","park"],["civic-bench",59.75,24.75,"north","royal","square"],["coast-bench-west",58.25,39.75,"east","classic","coast"],["coast-bench-south",58.25,52.75,"east","classic","coast"],["garden-bench-north",82.25,83.75,"south","modern","park"],["garden-bench-south",81.25,88.75,"north","modern","park"],["garden-bench-civic",60.75,17.75,"west","royal","square"],["coast-view-bench",58.25,49.25,"east","classic","coast"],["coast-sunset-bench",58.25,59.25,"east","classic","coast"],["garden-bench-pond",35.5,31.75,"west","curved","park"],["plaza-royal-bench",29,37.75,"south","royal","square"],["plaza-east-apron-bench",34.25,38.5,"west","royal","square"]];
const integratedBenchReport={version:'19.4.3.1',placed:[],skipped:[{id:'park-bench-4',reason:'no safe nearby grass plot'}]};
const benchProtectedPoints=decorApproachPoints();
function integratedBenchClear(o){
 const coast=o.seatStyle==='coast',b={...o,w:o.w+.36,h:o.h+.36};
 const x0=b.x-b.w/2,x1=b.x+b.w/2,y0=b.y-b.h/2,y1=b.y+b.h/2;
 if(x0<R||y0<R||x1>WIDTH-R||y1>HEIGHT-R||objects.some(a=>a.id===o.id))return false;
 const padded={...b,w:b.w+.10,h:b.h+.10};
 if(objects.some(a=>decorRectOverlap(padded,a))||landscapeBeds.some(a=>decorRectOverlap(padded,a)))return false;
 if(reserves.some(a=>!['garden-west','garden-east'].includes(a.id)&&decorRectOverlap(b,{x:a.x+a.w/2,y:a.y+a.h/2,w:a.w,h:a.h})))return false;
 if(benchProtectedPoints.some(q=>Math.abs(q.x-b.x)<b.w/2+.75&&Math.abs(q.y-b.y)<b.h/2+.75))return false;
 if(objects.some(a=>a.kind==='bench'&&a.entry&&(Math.hypot(a.entry.x-o.entry.x,a.entry.y-o.entry.y)<1.1||decorRectOverlap(b,{...a.entry,w:.8,h:.8}))))return false;
 for(let i=Math.floor(x0);i<=Math.floor(x1);i++)for(let j=Math.floor(y0);j<=Math.floor(y1);j++){
  const x=Math.max(x0,Math.min(x1,i+.5)),y=Math.max(y0,Math.min(y1,j+.5));
  if(!free(x,y)||walkClass(x,y)!=='none'||!(surface(x,y)==='grass'||coast&&surface(x,y)==='pond-shore'))return false;
 }
 const canStand=(x,y)=>free(x,y)&&!inside(x,y,o,R);
 if(!canStand(o.entry.x,o.entry.y))return false;
 // Verify that the entry is not an isolated pocket, using a bounded local flood fill.
 const q=[[0,0]],seen=new Set(['0,0']);
 for(let i=0;i<q.length&&i<500;i++){
  const [u,v]=q[i],x=o.entry.x+u*.25,y=o.entry.y+v*.25;
  if(Math.hypot(u,v)>=8&&(walkClass(x,y)!=='none'||surface(x,y)==='grass'||coast&&x<o.x-.8))return true;
  for(const [a,c] of Object.values(facingVectors)){
   const U=u+a,V=v+c,k=U+','+V;
   if(Math.abs(U)>12||Math.abs(V)>12||seen.has(k)||!canStand(o.entry.x+U*.25,o.entry.y+V*.25))continue;
   seen.add(k);q.push([U,V]);
  }
 }
 return false;
}
for(const [id,x,y,facing,benchModel,seatStyle] of integratedBenchPlan){
 const [dx,dy]=facingVectors[facing],o={id,kind:'bench',x,y,w:dx?.7:1.8,h:dx?1.8:.7,facing,action:'sit',entry:{x:x+dx,y:y+dy},benchModel,seatStyle};
 if(!integratedBenchClear(o)){integratedBenchReport.skipped.push({id,reason:'placement guard'});continue;}
 objects.push(o);rebuildSpatial();integratedBenchReport.placed.push(id);
}
/* 19.4.3.2 — Restore street lamps on safe ground after landscape and bench placement. */
const integratedLampReport={version:'19.4.3.2',placed:[],skipped:[],moved:0,models:{}};
const lampApproachGuards=decorApproachPoints();
const lampModelFor=(o,area)=>o.lampStyle==='double'||area==='civic'?'double':area==='trade'?'neon':['park','pond','garden','cafe'].includes(area)?'cherry':'royal';
function integratedLampClear(o,area){
 const pad=.28,b={...o,w:o.w+pad*2,h:o.h+pad*2};
 const x0=b.x-b.w/2,x1=b.x+b.w/2,y0=b.y-b.h/2,y1=b.y+b.h/2;
 if(x0<R||y0<R||x1>WIDTH-R||y1>HEIGHT-R)return false;
 if(objects.some(a=>a.id===o.id||decorRectOverlap(b,a)||a.kind==='lamp'&&Math.hypot(a.x-o.x,a.y-o.y)<3.5)||landscapeBeds.some(a=>decorRectOverlap(b,a)))return false;
 if(reserves.some(a=>!['garden-west','garden-east'].includes(a.id)&&decorRectOverlap(b,{x:a.x+a.w/2,y:a.y+a.h/2,w:a.w,h:a.h})))return false;
 if(lampApproachGuards.some(q=>Math.abs(q.x-o.x)<b.w/2+.65&&Math.abs(q.y-o.y)<b.h/2+.65))return false;
 for(let i=Math.floor(x0);i<=Math.floor(x1);i++)for(let j=Math.floor(y0);j<=Math.floor(y1);j++){
  const x=Math.max(x0,Math.min(x1,i+.5)),y=Math.max(y0,Math.min(y1,j+.5));
  if(!free(x,y)||walkClass(x,y)!=='none'||!(surface(x,y)==='grass'||area==='coast'&&surface(x,y)==='pond-shore'))return false;
 }
 return true;
}
for(const oldLamp of placedLamps){
 const match=/^lamp(\d+)$/.exec(oldLamp.id),area=match?lampTargets[Number(match[1])]?.[2]:oldLamp.id.startsWith('coast')?'coast':'garden';
 const district=districtAt(oldLamp.x,oldLamp.y),choices=[];
 for(let dx=-3;dx<=3;dx+=.25)for(let dy=-3;dy<=3;dy+=.25){
  const distance=Math.hypot(dx,dy);if(distance>3)continue;
  const x=oldLamp.x+dx,y=oldLamp.y+dy;if(districtAt(x,y)!==district)continue;
  choices.push({x,y,distance});
 }
 choices.sort((a,b)=>a.distance-b.distance||a.x-b.x||a.y-b.y);
 const p=choices.find(c=>integratedLampClear({...oldLamp,x:c.x,y:c.y,w:.35,h:.35},area));
 if(!p){integratedLampReport.skipped.push({id:oldLamp.id,reason:'no safe nearby location'});continue;}
 const lampModel=lampModelFor(oldLamp,area),o={...oldLamp,x:p.x,y:p.y,w:.35,h:.35,lampStyle:lampModel==='double'?'double':'single',lampModel};
 objects.push(o);rebuildSpatial();
 integratedLampReport.placed.push({id:o.id,x:o.x,y:o.y,area,model:lampModel});
 if(p.distance>0)integratedLampReport.moved++;
 integratedLampReport.models[lampModel]=(integratedLampReport.models[lampModel]||0)+1;
}
/* 19.4.3.3 — Open L-shaped garden boundaries; shared corner and end posts. */
const modularFencePlans=[['west-garden',3.5,79.5,1,-1],['east-garden',21.5,79.5,1,-1],['botanical',73.75,85.5,1,-1],['coastal-green',59.5,21.5,1,-1],['meadow',27.5,42.5,1,-1],['home',41.5,43.25,1,1],['south-lawn',51,73,1,1]];
const modularFenceReport={version:'19.4.3.3',groups:[],rails:0,posts:0,skipped:[]};
for(const [id,x,y,vx,vy] of modularFencePlans){
 const fenceStyle=id==='coastal-green'?'classic':'floral';
 const prefix='garden-fence-'+id;
 const rails=[{id:prefix+'-rail-x',kind:'gardenFenceRail',axis:'x',length:2,x:x+vx,y,w:2.18,h:.28,fenceStyle},{id:prefix+'-rail-y',kind:'gardenFenceRail',axis:'y',length:2,x,y:y+vy,w:.28,h:2.18,fenceStyle}];
 const posts=[[x,y,'corner'],[x+2*vx,y,'end-x'],[x,y+2*vy,'end-y']].map(([x,y,role])=>({id:prefix+'-'+role,kind:'gardenFencePost',x,y,w:.28,h:.28,role,fenceStyle}));
 // Test all parts against the existing world before committing a whole connected group.
 if(![...rails,...posts].every(o=>decorPlacementCheck(o,landscapeBeds)==='clear')){modularFenceReport.skipped.push(id);continue;}
 // Do not close a yard: both ends stay open, with an approach on the inside.
 const probe={x:x+vx*.85,y:y+vy*.85};
 if(!free(probe.x,probe.y)){modularFenceReport.skipped.push(id);continue;}
 objects.push(...rails,...posts);rebuildSpatial();
 modularFenceReport.groups.push({id,corner:{x,y},openEnds:2,probe});modularFenceReport.rails+=2;modularFenceReport.posts+=3;
}
/* 19.4.3.4 — Small streetscape objects; protect all current entrances and landscaping. */
const integratedSmallDecorReport={version:'19.4.3.4',placed:[],skipped:[],counts:{},moved:0};
const smallDecorGuards=decorApproachPoints();
const signDestinations={'sign-0':{label:'ÇAYIR',targetPlace:'pond-meadow'},'sign-1':{label:'GÖLET',targetPlace:'pond'},'sign-2':{label:'KAFE',targetObject:'cafe'},'sign-3':{label:'MERKEZ',targetPlace:'culture'},'sign-4':{label:'SAHİL',targetPlace:'harbor'},'sign-5':{label:'KONUTLAR',targetPlace:'central-homes'},'coast-sign':{label:'İSKELE',targetObject:'coast-pier'}};
/* 19.4.4.2 — Keep the inner approaches of open modular fence groups clear. */
const fenceAccessGuards=modularFenceReport.groups.map(group=>{
 const vx=Math.sign(group.probe.x-group.corner.x),vy=Math.sign(group.probe.y-group.corner.y),{x,y}=group.corner;
 return {id:group.id,lanes:[{x:x+vx*1.6,y:y+vy*.85,w:2.1,h:.55},{x:x+vx*.85,y:y+vy*1.6,w:.55,h:2.1}]};
});
function smallDecorClear(o,area){
 const accessBox={...o,w:o.w+2*R,h:o.h+2*R};
 if(fenceAccessGuards.some(group=>group.lanes.some(lane=>decorRectOverlap(accessBox,lane))))return false;
 if(area!=='coast')return decorPlacementCheck(o,landscapeBeds,smallDecorGuards)==='clear';
 const b={...o,w:o.w+.7,h:o.h+.7},x0=b.x-b.w/2,x1=b.x+b.w/2,y0=b.y-b.h/2,y1=b.y+b.h/2;
 if(x0<R||y0<R||x1>WIDTH-R||y1>HEIGHT-R)return false;
 if(objects.some(a=>decorRectOverlap(b,a))||landscapeBeds.some(a=>decorRectOverlap(b,a)))return false;
 if(smallDecorGuards.some(q=>Math.abs(q.x-b.x)<=b.w/2+.65&&Math.abs(q.y-b.y)<=b.h/2+.65))return false;
 if(reserves.some(a=>decorRectOverlap(b,{x:a.x+a.w/2,y:a.y+a.h/2,w:a.w,h:a.h})))return false;
 for(let i=Math.floor(x0);i<=Math.floor(x1);i++)for(let j=Math.floor(y0);j<=Math.floor(y1);j++){const x=Math.max(x0,Math.min(x1,i+.5)),y=Math.max(y0,Math.min(y1,j+.5));if(!free(x,y)||walkClass(x,y)!=='none'||!['grass','pond-shore'].includes(surface(x,y)))return false;}
 return true;
}
const smallDecorKinds=['clock','sign','bin','planter'];
for(const kind of smallDecorKinds)for(const site of redesignSites.filter(o=>o.kind===kind)){
 const area=site.region,district=districtAt(site.x,site.y),choices=[];
 const size=kind==='planter'?.65:kind==='bin'?.55:kind==='sign'?.30:.5;
 const model=kind==='planter'?{planterModel:area==='coast'?'oval':area==='cafe'?'ceramic':area==='civic'?'rose':['wisteria','hydrangea','ceramic'][integratedSmallDecorReport.placed.length%3]}:kind==='bin'?{binModel:area==='streets'?'neon':area==='civic'?'royal':area==='homes'?'recycle':'classic'}:kind==='sign'?{signModel:'street',...signDestinations[site.id]}:{clockModel:'painted'};
 const searchRadius=site.id==='plaza-royal-planter-east'?6:3;
 for(let dx=-searchRadius;dx<=searchRadius;dx+=.25)for(let dy=-searchRadius;dy<=searchRadius;dy+=.25){const distance=Math.hypot(dx,dy);if(distance>searchRadius)continue;const x=site.x+dx,y=site.y+dy;if(districtAt(x,y)!==district)continue;choices.push({x,y,distance});}
 choices.sort((a,b)=>a.distance-b.distance||a.x-b.x||a.y-b.y);
 const c=choices.find(c=>smallDecorClear({id:site.id,kind,x:c.x,y:c.y,w:size,h:size},area));
 if(!c){integratedSmallDecorReport.skipped.push({id:site.id,reason:'no safe plot'});continue;}
 const o={id:site.id,kind,x:c.x,y:c.y,w:size,h:size,...model};
 objects.push(o);rebuildSpatial();
 integratedSmallDecorReport.placed.push({id:o.id,kind,x:o.x,y:o.y,region:area});
 integratedSmallDecorReport.counts[kind]=(integratedSmallDecorReport.counts[kind]||0)+1;
 if(c.distance>0)integratedSmallDecorReport.moved++;
}
/* 19.4.3.5 — Place water landmarks and lotus statues on open, safe grass. */
const integratedWaterLandmarkReport={version:'19.4.3.5',placed:[],skipped:[],counts:{}};
const waterLandmarkPlans=[
 {id:'city-fountain',kind:'fountain',x:31.75,y:43.75,w:2.6,h:2.6,waterFurnitureModel:'royal',waterRenderWidth:230},
 {id:'pond-waterfall',kind:'waterfall',x:32,y:22.4,w:2.4,h:2.1,waterFurnitureModel:'natural',waterRenderWidth:200},
 {id:'natural-spring-civic',kind:'natureSpring',x:60.75,y:27.75,w:2.2,h:2,waterFurnitureModel:'natural',waterRenderWidth:185,height:58,style:'moss'},
 {id:'park-fountain-new',kind:'fountain',x:20,y:34.5,w:.95,h:.85,waterFurnitureModel:'park',waterRenderWidth:65},
 {id:'lotus-statue-civic',kind:'gardenStatue',x:55.5,y:19,w:1.1,h:1.1,statueRenderWidth:120},
 {id:'lotus-statue-garden',kind:'gardenStatue',x:79,y:89,w:1.1,h:1.1,statueRenderWidth:120}
];
for(const o of waterLandmarkPlans){
 if(decorPlacementCheck(o,landscapeBeds)!=='clear'){integratedWaterLandmarkReport.skipped.push(o.id);continue;}
 objects.push(o);rebuildSpatial();
 integratedWaterLandmarkReport.placed.push(o.id);integratedWaterLandmarkReport.counts[o.kind]=(integratedWaterLandmarkReport.counts[o.kind]||0)+1;
}
/* 19.4.3.6 — Offshore landmark and decorative craft, entirely outside walkable routes. */
const coastBuoys=[];
const integratedCoastReport={version:'19.4.3.6',lighthouse:false,boats:[],buoys:[],skipped:[]};
const offshorePlaced=[];
function offshoreClear(o,pad=.35){
 const b={...o,w:o.w+2*pad,h:o.h+2*pad},x0=b.x-b.w/2,x1=b.x+b.w/2,y0=b.y-b.h/2,y1=b.y+b.h/2;
 if(x0<0||x1>=WIDTH||y0<0||y1>=HEIGHT)return false;
 for(let y=y0;y<=y1+.001;y+=.15)if(!isSea(x0,Math.min(y,y1)))return false;
 if(!isSea(x0,y1))return false;
 if(objects.some(a=>decorRectOverlap(b,a))||offshorePlaced.some(a=>decorRectOverlap(b,a)))return false;
 if(objects.some(a=>a.kind==='pier'&&[a.entry,a.cast].filter(Boolean).some(q=>Math.abs(q.x-b.x)<b.w/2+1&&Math.abs(q.y-b.y)<b.h/2+1)))return false;
 return true;
}
const offshoreLighthouse={id:'coast-lighthouse',kind:'lighthouse',x:63,y:34.5,w:2.1,h:2.1,offshore:true};
if(offshoreClear(offshoreLighthouse)){objects.push(offshoreLighthouse);integratedCoastReport.lighthouse=true;rebuildSpatial();}else integratedCoastReport.skipped.push(offshoreLighthouse.id);
const offshoreFleet=redesignSites.filter(o=>o.kind==='boat').map(({status,region,kind,...o})=>o).concat([{id:'fishing-craft',x:68,y:30.5,w:2.9,h:1.45,color:'#79599f',sail:false,vessel:'fishing'}]);
for(const o of offshoreFleet){
 if(!offshoreClear(o,.55)){integratedCoastReport.skipped.push(o.id);continue;}
 coastBoats.push(o);offshorePlaced.push({...o,w:o.w+.55,h:o.h+.55});integratedCoastReport.boats.push(o.id);
}
for(const o of [{id:'coast-buoy-1',x:61.4,y:37,w:.35,h:.35,color:'#b79ac9'},{id:'coast-buoy-2',x:62,y:47.2,w:.35,h:.35,color:'#d7ad69'},{id:'coast-buoy-3',x:61.4,y:55.5,w:.35,h:.35,color:'#b79ac9'}]){
 if(!offshoreClear(o,.4)){integratedCoastReport.skipped.push(o.id);continue;}
 coastBuoys.push(o);offshorePlaced.push({...o,w:o.w+.4,h:o.h+.4});integratedCoastReport.buoys.push(o.id);
}
coastReport.landmarks=objects.filter(o=>o.kind==='lighthouse').length;
coastReport.boats=coastBoats.length;
coastReport.benches=objects.filter(o=>o.kind==='bench'&&o.seatStyle==='coast').length;
/* 19.4.3.7 — Preserve the cafe terrace; extend its layered seating system to garden social corners. */
const integratedSocialReport={version:'19.4.3.7',cafeTables:0,cafeSeats:0,gardenTables:0,gardenSeats:0,groups:[],skipped:[]};
const gardenSocialPlans=[{id:'garden-social-0',x:9,y:75,canopy:true,lounge:false,region:'garden-west'},{id:'garden-social-1',x:29,y:85,canopy:false,lounge:true,region:'garden-east'}];
for(const plan of gardenSocialPlans){
 const {region,...site}=plan,table={...site,kind:'cafeTable',collection:'terrace-premium',socialRegion:region,w:1.08,h:1.08};
 const envelope={x:table.x,y:table.y,w:2.7,h:2.7};
 if(decorPlacementCheck(envelope,landscapeBeds)!=='clear'){integratedSocialReport.skipped.push(plan.id);continue;}
 const seats=cafeChairLayout(table).map((c,i)=>({id:table.id+'-seat-'+i,tableId:table.id,kind:'cafeSeat',action:'sit',x:c.x,y:c.y,w:.44,h:.44,entry:{x:table.x+c.dx*1.25,y:table.y+c.dy*1.25}}));
 if(!seats.every(o=>free(o.entry.x,o.entry.y)&&surface(o.entry.x,o.entry.y)==='grass')){integratedSocialReport.skipped.push(plan.id);continue;}
 objects.push(table,...seats);rebuildSpatial();
 if(!seats.every(o=>free(o.entry.x,o.entry.y)&&nearby(o.entry)?.id===o.id)){
  objects.splice(objects.indexOf(table),1+seats.length);rebuildSpatial();integratedSocialReport.skipped.push(plan.id);continue;
 }
 integratedSocialReport.groups.push({id:table.id,region,seats:seats.length,canopy:table.canopy,lounge:table.lounge});
 integratedSocialReport.gardenTables++;integratedSocialReport.gardenSeats+=seats.length;
}
integratedSocialReport.cafeTables=objects.filter(o=>o.kind==='cafeTable'&&!o.socialRegion).length;
const cafeTableIds=new Set(objects.filter(o=>o.kind==='cafeTable'&&!o.socialRegion).map(o=>o.id));
integratedSocialReport.cafeSeats=objects.filter(o=>o.kind==='cafeSeat'&&cafeTableIds.has(o.tableId)).length;
/* 19.7.2 — Market retired; keep the commercial ground available for landscape redesign. */
const integratedMarketReport={version:'19.7.2',placed:false,displays:[],skipped:[],approachTiles:0,retired:true};
for(let i=redesignSites.length-1;i>=0;i--)if(['market','marketDisplay'].includes(redesignSites[i].kind)||redesignSites[i].id==='market-stall')redesignSites.splice(i,1);
/* 19.4.5.1 — Low, passable planting around the side gardens of the eight residences. */
const neighborhoodDetailReport={version:'19.4.5.1',homes:[],plants:0,skipped:[]};
const neighborhoodPalettes=[
 ['lavender','purple-hosta','violet'],['iris','green-hosta','daisy'],
 ['magenta','green-hosta','daisy'],['green-hosta','grass','iris'],
 ['daisy','grass','lavender'],['iris','daisy','green-hosta'],
 ['green-hosta','grass','violet'],['violet','purple-hosta','lavender']
];
const neighborhoodGuards=decorApproachPoints();
for(const [index,home] of objects.filter(o=>o.kind==='building'&&o.style==='house').entries()){
 const front=parcelForBuilding(home.id)?.front;if(!front)continue;
 const [dx,dy]=({east:[1,0],west:[-1,0],north:[0,-1],south:[0,1]})[front.facing];
 const summary={id:home.id,plants:0};
 for(const side of [-1,1]){
  const candidates=[];
  for(const along of [-.6,.4,-1.6,1.4])for(const offset of [3.25,3.75,4.25]){
   const x=home.x-dy*side*offset+dx*along,y=home.y+dx*side*offset+dy*along;
   candidates.push({x,y,w:.30,h:.30});
  }
  for(const c of candidates){
   if(summary.plants>=3)break;
   if(districtAt(c.x,c.y)!==districtAt(home.x,home.y))continue;
   if(landscapeOpenSpaces.some(lot=>decorRectOverlap({...c,w:c.w+.7,h:c.h+.7},{x:lot.x+lot.w/2,y:lot.y+lot.h/2,w:lot.w,h:lot.h})))continue;
   if(fenceAccessGuards.some(group=>group.lanes.some(lane=>decorRectOverlap(c,lane))))continue;
   if(decorPlacementCheck(c,landscapeBeds,neighborhoodGuards)!=='clear'||landscapeBeds.some(b=>Math.hypot(b.x-c.x,b.y-c.y)<.85))continue;
   const name=neighborhoodPalettes[index%neighborhoodPalettes.length][summary.plants],scale=[.85,1,.9][summary.plants];
   landscapeBeds.push({...c,id:'neighborhood-detail-'+home.id+'-'+summary.plants,kind:'flowerbed',species:'daisies',visualScale:scale,decorAsset:'plant-'+name+'-painted-v1.webp',decorWidth:42*scale});
   summary.plants++;neighborhoodDetailReport.plants++;
   // At most two plants on one side, leaving a small open garden rather than a wall.
   if(summary.plants===(side===-1?2:3))break;
  }
 }
 neighborhoodDetailReport.homes.push(summary);
 if(summary.plants<3)neighborhoodDetailReport.skipped.push({id:home.id,missing:3-summary.plants});
}

/* 19.4.5.2 — Small perimeter planting clusters; keep public lawns open. */
const publicGreenDetailReport={version:'19.4.5.2',groups:[],plants:0,skipped:[]};
const publicGreenDetailPlans=[
 ['southern-community-lawn',[[[54.75,72.75,'lavender'],[55.75,72.75,'purple-hosta']],[[59.75,74.75,'daisy'],[60.75,74.75,'grass']]]],
 ['southern-rest-lawn',[[[62.75,84.75,'violet'],[62.75,85.75,'green-hosta']],[[64.75,87.75,'iris'],[64.75,88.75,'grass']]]],
 ['garden-west',[[[2.75,71.75,'lavender'],[3.75,70.75,'violet']],[[12.75,77.75,'iris'],[12.75,78.75,'green-hosta']],[[5.75,89.75,'daisy'],[6.75,89.75,'grass']],[[12.75,85.75,'purple-hosta'],[12.75,84.75,'magenta']]]],
 ['garden-east',[[[20.75,71.75,'iris'],[21.75,70.75,'grass']],[[32.75,70.75,'lavender'],[33.75,70.75,'purple-hosta']],[[20.75,83.75,'green-hosta'],[20.75,84.75,'daisy']],[[34.75,89.75,'magenta'],[35.75,88.75,'violet']]]],
 ['botanical',[[[76.75,82.75,'iris'],[77.75,82.75,'violet']],[[81.75,89.75,'lavender'],[82.75,89.75,'purple-hosta']],[[73.75,88.75,'green-hosta'],[73.75,89.75,'daisy']]]]
];
const publicGreenGuards=decorApproachPoints();
for(const [id,clusters] of publicGreenDetailPlans){
 const lot=landscapeOpenSpaces.find(o=>o.id===id);
 if(!lot)continue;
 const summary={id,clusters:0,plants:0};
 for(const [i,cluster] of clusters.entries()){
  const rows=cluster.map(([x,y,name],j)=>{
   const scale=j===0?.85:1;
   return {id:'public-green-'+id+'-'+i+'-'+j,kind:'flowerbed',x,y,w:.30,h:.30,species:'daisies',visualScale:scale,decorAsset:'plant-'+name+'-painted-v1.webp',decorWidth:42*scale};
  });
  const safe=rows.every(o=>{
   const edge=Math.min(o.x-lot.x,lot.x+lot.w-o.x,o.y-lot.y,lot.y+lot.h-o.y);
   if(edge<.5||edge>1.3)return false;
   if(fenceAccessGuards.some(group=>group.lanes.some(lane=>decorRectOverlap({...o,w:o.w+.6,h:o.h+.6},lane))))return false;
   return decorPlacementCheck(o,landscapeBeds,publicGreenGuards)==='clear'&&landscapeBeds.every(b=>Math.hypot(o.x-b.x,o.y-b.y)>.85);
  });
  if(!safe){publicGreenDetailReport.skipped.push({id,cluster:i});continue;}
  landscapeBeds.push(...rows);summary.clusters++;summary.plants+=rows.length;publicGreenDetailReport.plants+=rows.length;
 }
 publicGreenDetailReport.groups.push(summary);
}

/* 19.4.5.3 — Low waterside planting outside fishing and pedestrian approaches. */
const waterfrontDetailReport={version:'19.4.5.3',groups:[],plants:0,skipped:[]};
const waterfrontDetailPlans=[
 ['pond-north','grass',[[[24.5,24.5,'iris'],[25.5,25.5,'green-hosta']],[[29.5,24.5,'violet'],[30.5,25.5,'purple-hosta']],[[32.5,24.5,'grass'],[33.5,25.5,'iris']]]],
 ['pond-south','grass',[[[30.5,37.5,'lavender'],[31.5,38.5,'daisy']]]],
 ['pond-east','grass',[[[35.5,27.5,'iris'],[35.5,28.5,'grass']]]],
 ['fishing-quarter','grass',[[[52.5,19.5,'grass'],[53.5,19.5,'iris']],[[57.5,17.5,'lavender'],[58.5,16.5,'green-hosta']]]],
 ['shore-north','pond-shore',[[[59,34,'grass'],[59,35.5,'grass']]]],
 ['shore-middle','pond-shore',[[[59,55,'grass'],[59,56.5,'grass']]]],
 ['shore-south','pond-shore',[[[59,61.5,'grass'],[59,63,'grass']]]]
];
const waterfrontDetailGuards=decorApproachPoints();
for(const [id,ground,clusters] of waterfrontDetailPlans){
 const summary={id,clusters:0,plants:0};
 for(const [i,cluster] of clusters.entries()){
  const rows=cluster.map(([x,y,name],j)=>{
   const scale=ground==='pond-shore'?(j?.8:.7):(j?1:.85);
   return {id:'waterfront-detail-'+id+'-'+i+'-'+j,kind:'flowerbed',x,y,w:.30,h:.30,species:'daisies',visualScale:scale,decorAsset:'plant-'+name+'-painted-v1.webp',decorWidth:42*scale};
  });
  const safe=rows.every(o=>{
   if(surface(o.x,o.y)!==ground||isSea(o.x,o.y)||!free(o.x,o.y)||walkClass(o.x,o.y)!=='none')return false;
   if(ground==='pond-shore'&&(shoreX(o.y)-o.x<.7||shoreX(o.y)-o.x>1.25))return false;
   if(objects.some(b=>b.kind==='pier'&&Math.hypot(o.x-b.x,o.y-b.y)<4))return false;
   if(fenceAccessGuards.some(group=>group.lanes.some(lane=>decorRectOverlap({...o,w:o.w+.6,h:o.h+.6},lane))))return false;
   if(landscapeBeds.some(b=>Math.hypot(o.x-b.x,o.y-b.y)<.85))return false;
   return ground==='pond-shore'?smallDecorClear(o,'coast'):decorPlacementCheck(o,landscapeBeds,waterfrontDetailGuards)==='clear';
  });
  if(!safe){waterfrontDetailReport.skipped.push({id,cluster:i});continue;}
  landscapeBeds.push(...rows);summary.clusters++;summary.plants+=rows.length;waterfrontDetailReport.plants+=rows.length;
 }
 waterfrontDetailReport.groups.push(summary);
}

/* 19.7.3 — Temporary landscape reset. Preserve authored assets and infrastructure. */
const landscapeResetReport={version:'19.7.3',removedObjects:[],removedBeds:landscapeBeds.length};
const landscapeKeepKinds=new Set(['building','water','pier','lighthouse']);
for(let i=objects.length-1;i>=0;i--)if(!landscapeKeepKinds.has(objects[i].kind)){landscapeResetReport.removedObjects.push(objects[i].id);objects.splice(i,1);}
landscapeBeds.splice(0,landscapeBeds.length);
rebuildSpatial();
landscapeResetReport.remainingObjects=objects.length;
/* 19.7.4 — Layout blueprint; no furniture is spawned until its dedicated pass. */
const landscapeBlueprint=Object.freeze({
 version:'19.7.4',
 axes:['x','y'],
 rules:{roadClearance:0.75,entryClearance:1.25,primaryWalkWidth:1.5,pairedPlacement:true,protectReserved:true},
 avenues:roads.filter(r=>r.role==='main').map((r,i)=>({id:'avenue-'+i,x:r.x,y:r.y,w:r.w,h:r.h,axis:r.w>=r.h?'x':'y',lampSpacing:6,treeSpacing:8})),
 homes:parcels.filter(p=>p.use==='residential'&&p.front).map(p=>({id:p.id,buildingId:p.buildingId,facing:p.front.facing,door:p.front.door,approach:p.front.approach,style:'paired-front-garden'})),
 cafe:{...expandedCafeTerrace,style:'aligned-table-rows',aisleWidth:1.5},
 pond:{center:{x:28.5,y:31.2},style:'water-facing-seating',protectPier:true},
 parks:landscapeOpenSpaces.map(p=>({...p,style:'organized-perimeter',keepCenterOpen:true})),
 coast:{style:'water-facing-promenade',protectPier:true,sites:waterfrontPlan.filter(p=>p.use==='public-space'||p.use==='seating')},
 reserved:parcels.filter(p=>p.status==='reserved').map(p=>({id:p.id,x:p.x,y:p.y,w:p.w,h:p.h}))
});
/* 19.7.5 — Shared world-axis furniture dimensions and orientation. */
const landscapeStandards=Object.freeze({
 bench:Object.freeze({width:1.8,depth:.7,entry:1}),
 lamp:Object.freeze({width:.5,depth:.5,entry:0}),
 table:Object.freeze({width:1.4,depth:1.4,entry:0}),
 chair:Object.freeze({width:.65,depth:.65,entry:.8}),
 tree:Object.freeze({width:1.2,depth:1.2,entry:0}),
 planter:Object.freeze({width:.8,depth:.8,entry:0})
});
function landscapeFootprint(kind,x,y,facing){
 const spec=landscapeStandards[kind],v=facingVectors[facing];
 if(!Object.hasOwn(landscapeStandards,kind)||!Object.hasOwn(facingVectors,facing)||!Number.isFinite(x)||!Number.isFinite(y))throw Error('Invalid landscape footprint');
 const [dx,dy]=v;
 return {kind,x,y,facing,w:dx?spec.depth:spec.width,h:dx?spec.width:spec.depth,...(spec.entry?{entry:{x:x+dx*spec.entry,y:y+dy*spec.entry}}:{})};
}
/* 19.7.6 — Paired avenue lighting on the active city streets. */
const avenueLampReport={version:'19.7.6',pairs:[],skipped:[]};
const lampApproaches=objects.flatMap(o=>o.entry?[o.entry]:[]).concat(parcels.flatMap(p=>p.front?.approach||[]));
function avenueLampSafe(o){
 if(o.x<1||o.y<1||o.x>WIDTH-1||o.y>HEIGHT-1)return false;
 if(objects.some(p=>decorRectOverlap({...o,w:o.w+.7,h:o.h+.7},p)))return false;
 if(objects.some(p=>p.kind==='lamp'&&Math.hypot(p.x-o.x,p.y-o.y)<4))return false;
 if(lampApproaches.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<1.5))return false;
 if(landscapeBlueprint.reserved.some(p=>decorRectOverlap({...o,w:o.w+1,h:o.h+1},{x:p.x+p.w/2,y:p.y+p.h/2,w:p.w,h:p.h})))return false;
 for(const dx of [-.49,0,.49])for(const dy of [-.49,0,.49]){
  const x=o.x+dx,y=o.y+dy;
  if(!free(x,y)||surface(x,y)!=='grass'||walkClass(x,y)!=='none')return false;
 }
 return true;
}
for(const a of landscapeBlueprint.avenues.slice(0,9)){
 const horizontal=a.axis==='x',start=horizontal?a.x:a.y,end=Math.min(92,start+(horizontal?a.w:a.h));
 for(let t=start+3;t<end-2;t+=a.lampSpacing){
  const pair=[-1,1].map(side=>{
   const edge=horizontal?(side<0?a.y:a.y+a.h):(side<0?a.x:a.x+a.w);
   const cross=edge+side*1.5,facing=horizontal?(side<0?'south':'north'):(side<0?'east':'west');
   return {...landscapeFootprint('lamp',horizontal?t:cross,horizontal?cross:t,facing),id:'paired-lamp-'+a.id+'-'+t+'-'+side,lampModel:'royal',lampStyle:'single'};
  });
  if(!pair.every(avenueLampSafe)){avenueLampReport.skipped.push({avenue:a.id,t});continue;}
  objects.push(...pair);rebuildSpatial();avenueLampReport.pairs.push({avenue:a.id,t,ids:pair.map(o=>o.id)});
 }
}
/* 19.7.7 — Aligned waterfront benches; preserve complete pairs. */
const alignedBenchReport={version:'19.7.7',placed:[],skipped:[]};
const alignedBenchGroups=[
 ['pond-south','classic','park','north',[[25.5,39],[31.5,39]]],
 ['coast-north','classic','coast','east',[[58.25,38],[58.25,41]]],
 ['coast-south','classic','coast','east',[[58.25,51],[58.25,57]]],
 ['garden-west','classic','park','south',[[5,78],[11,78]]],
 ['garden-east','classic','park','south',[[25,78],[31,78]]]
];
for(const [group,benchModel,seatStyle,facing,points] of alignedBenchGroups){
 const pair=points.map(([x,y],i)=>({...landscapeFootprint('bench',x,y,facing),id:'aligned-bench-'+group+'-'+i,benchModel,seatStyle,action:'sit'}));
 if(!pair.every(integratedBenchClear)){alignedBenchReport.skipped.push(group);continue;}
 objects.push(...pair);rebuildSpatial();
 if(!pair.every(o=>free(o.entry.x,o.entry.y))){objects.splice(objects.length-pair.length,pair.length);rebuildSpatial();alignedBenchReport.skipped.push(group);continue;}
 alignedBenchReport.placed.push({group,ids:pair.map(o=>o.id)});
}
/* 19.7.8 — Four identical cafe groups, clear cross aisle and eastern entrance. */
const alignedCafeReport={version:'19.7.8',tables:0,seats:0,aisles:[{x:1.5,y:34,w:11,h:1.5},{x:10.5,y:30.5,w:2,h:7}]};
for(const [i,[x,y]] of [[3.25,32],[7.25,32],[3.25,36],[7.25,36]].entries()){
 const table={...landscapeFootprint('table',x,y,'south'),kind:'cafeTable',id:'aligned-cafe-'+i,collection:'terrace-premium',w:1.08,h:1.08,canopy:true};
 const seats=cafeChairLayout(table).map((c,j)=>({id:table.id+'-seat-'+j,tableId:table.id,kind:'cafeSeat',action:'sit',x:c.x,y:c.y,w:.44,h:.44,entry:{x:x+c.dx*1.25,y:y+c.dy*1.25}}));
 if(![table,...seats].every(o=>surface(o.x,o.y)==='wood-terrace'&&free(o.x,o.y))||!seats.every(o=>free(o.entry.x,o.entry.y)))throw Error('Unsafe aligned cafe layout');
 objects.push(table,...seats);rebuildSpatial();
 alignedCafeReport.tables++;alignedCafeReport.seats+=seats.length;
}
/* 19.7.9 — A continuous southern pond promenade with symmetric bench access. */
const pondPromenadeCells=new Set();
const pondPromenadeReport={version:'19.7.9',tiles:0,benchApproaches:0};
for(let x=23;x<=33;x++)for(const y of [37,38]){
 // Keep the furniture footprint on grass; row 38 is used only for the middle connection.
 if(y===38&&!(x>=27&&x<=29))continue;
 if(![.25,.5,.75].every(dx=>[.25,.5,.75].every(dy=>free(x+dx,y+dy)&&surface(x+dx,y+dy)==='grass'&&walkClass(x+dx,y+dy)==='none')))continue;
 pondPromenadeCells.add(pathKey(x,y));walkGrid[y*WIDTH+x]=3;clearGardenTile(x,y);
}
const pondPromenadeBase=surface;
surface=function(x,y){return pondPromenadeCells.has(pathKey(Math.floor(x),Math.floor(y)))?'paving':pondPromenadeBase(x,y);};
pondPromenadeReport.tiles=pondPromenadeCells.size;
pondPromenadeReport.benchApproaches=objects.filter(o=>o.id.startsWith('aligned-bench-pond')&&free(o.entry.x,o.entry.y)).length;
/* 19.7.10 — Plant complete, aligned groups only; reserve open walking areas. */
const alignedTreeReport={version:'19.7.10',groups:[],skipped:[]};
function placeAlignedTrees(id,region,species,scale,points){
 const trees=points.map(([x,y],i)=>({...landscapeFootprint('tree',x,y,'south'),id:'aligned-tree-'+id+'-'+i,species,visualScale:scale,decorAsset:species+'-painted-v1.webp',decorWidth:155*scale}));
 const safe=trees.every(o=>plantingSafe(o)&&treeClearsDoorways(o)&&objects.every(p=>p.kind!=='tree'||Math.hypot(o.x-p.x,o.y-p.y)>=3.5)&&objects.every(p=>p.kind!=='building'||Math.hypot(Math.max(0,Math.abs(o.x-p.x)-p.w/2),Math.max(0,Math.abs(o.y-p.y)-p.h/2))>=1.8))&&trees.every((o,i)=>trees.slice(i+1).every(p=>Math.hypot(o.x-p.x,o.y-p.y)>=3.5));
 if(!safe){alignedTreeReport.skipped.push(id);return;}
 objects.push(...trees);rebuildSpatial();alignedTreeReport.groups.push({id,region,ids:trees.map(o=>o.id)});
}
for(const a of landscapeBlueprint.avenues.slice(0,9)){
 const horizontal=a.axis==='x',start=horizontal?a.x:a.y,end=Math.min(92,start+(horizontal?a.w:a.h));
 for(let t=start+5;t<end-3;t+=a.treeSpacing){
  const points=[-1,1].map(side=>{const edge=horizontal?(side<0?a.y:a.y+a.h):(side<0?a.x:a.x+a.w),cross=edge+side*2;return horizontal?[t,cross]:[cross,t];});
  placeAlignedTrees(a.id+'-'+t,'avenue','tree-green',.85,points);
 }
}
placeAlignedTrees('pond-north','pond','tree-cherry',.8,[[26,24],[31,24]]);
placeAlignedTrees('pond-south','pond','tree-cherry',.8,[[23,41.5],[34,41.5]]);
placeAlignedTrees('west-park-north','park','tree-green',.9,[[5,73],[11,73]]);
placeAlignedTrees('west-park-south','park','tree-maple',.85,[[5,87],[11,87]]);
placeAlignedTrees('east-park-north','park','tree-green',.9,[[25,73],[31,73]]);
placeAlignedTrees('east-park-south','park','tree-maple',.85,[[25,87],[31,87]]);
for(const home of landscapeBlueprint.homes){
 const b=objects.find(o=>o.id===home.buildingId),[dx,dy]=facingVectors[home.facing];
 const points=[-1,1].map(side=>[b.x-dx*4.6+dy*side*2,b.y-dy*4.6+dx*side*2]);
 placeAlignedTrees(home.buildingId,'homes','tree-maple',.7,points);
}
/* 19.7.11 — Matched planting ribbons, with low foliage at seating and park edges. */
const alignedPlantReport={version:'19.7.11',groups:[],skipped:[],plants:0};
function placePlantRibbons(id,centers,axis,palette){
 const rows=centers.flatMap(([x,y],i)=>palette.map((name,j)=>{
  const offset=j-(palette.length-1)/2,scale=j===1?.95:.78;
  return {id:'aligned-plant-'+id+'-'+i+'-'+j,kind:'flowerbed',x:x+(axis==='x'?offset:0),y:y+(axis==='y'?offset:0),w:.3,h:.3,species:'daisies',visualScale:scale,decorAsset:name+'-painted-v1.webp',decorWidth:42*scale};
 }));
 const accepted=[];
 for(const o of rows){
  if(decorPlacementCheck(o,[...landscapeBeds,...accepted])!=='clear'){alignedPlantReport.skipped.push(id);return;}
  accepted.push(o);
 }
 landscapeBeds.push(...accepted);
 alignedPlantReport.groups.push({id,plants:accepted.length});alignedPlantReport.plants+=accepted.length;
}
placePlantRibbons('pond-north',[[26.5,24.5],[31.5,24.5]],'x',['plant-iris','plant-green-hosta','plant-iris']);
placePlantRibbons('pond-south',[[26.5,43.5],[30.5,43.5]],'x',['plant-lavender','plant-purple-hosta','plant-lavender']);
placePlantRibbons('cafe-border',[[3.5,39.5],[9.5,39.5]],'x',['plant-daisy','shrub-azalea','plant-daisy']);
placePlantRibbons('west-park-north',[[4.5,73.5],[10.5,73.5]],'x',['plant-lavender','plant-green-hosta','plant-lavender']);
placePlantRibbons('west-park-south',[[4.5,88.5],[10.5,88.5]],'x',['plant-violet','shrub-azalea','plant-violet']);
placePlantRibbons('east-park-north',[[24.5,73.5],[32.5,73.5]],'x',['plant-iris','plant-green-hosta','plant-iris']);
placePlantRibbons('east-park-south',[[24.5,88.5],[32.5,88.5]],'x',['plant-lavender','plant-purple-hosta','plant-lavender']);
placePlantRibbons('botanical-north',[[76.5,83.5],[82.5,83.5]],'x',['plant-magenta','shrub-azalea','plant-magenta']);
/* 19.7.12 — Purposeful landmarks and straight garden boundaries. */
const alignedDecorReport={version:'19.7.12',groups:[],skipped:[]};
function placeAlignedDecor(id,parts){
 if(!parts.every(o=>decorPlacementCheck(o,landscapeBeds)==='clear')){alignedDecorReport.skipped.push(id);return;}
 objects.push(...parts);rebuildSpatial();alignedDecorReport.groups.push({id,ids:parts.map(o=>o.id)});
}
for(const [id,x,y] of [['west',8,85.5],['east',28,85.5]]){
 placeAlignedDecor('fountain-'+id,[{id:'aligned-fountain-'+id,kind:'fountain',x,y,w:2.6,h:2.6,waterFurnitureModel:'royal',waterRenderWidth:230}]);
}
placeAlignedDecor('square-clock',[{id:'aligned-square-clock',kind:'clock',x:30.5,y:18.5,w:.5,h:.5,clockModel:'painted'}]);
placeAlignedDecor('cafe-planters',[3.5,9.5].map((x,i)=>({id:'aligned-cafe-planter-'+i,kind:'planter',x,y:42.5,w:.8,h:.8,planterModel:'ceramic'})));
for(const [id,x,y] of [['west',8,75],['east',28,75]]){
 const parts=[];
 for(const side of [-1,1]){
  const cx=x+side*3;
  parts.push({id:'aligned-fence-'+id+'-'+side+'-rail',kind:'gardenFenceRail',axis:'x',length:2,x:cx,y,w:2.18,h:.28,fenceStyle:'floral'});
  for(const end of [-1,1])parts.push({id:'aligned-fence-'+id+'-'+side+'-'+end,kind:'gardenFencePost',x:cx+end,y,w:.28,h:.28,role:'end-x',fenceStyle:'floral'});
 }
 placeAlignedDecor('garden-boundary-'+id,parts);
}
/* 19.7.13 — Directional signs at real junctions, pointing along the road network. */
const alignedSignReport={version:'19.7.13',placed:[],skipped:[]};
const junctionSigns=[
 ['cafe',19.5,16.5,'KAFE','south','cafe',null,16.5,13.5],
 ['square',36,16.5,'MEYDAN','west',null,'open-square',39,13.5],
 ['shore',52.5,16.5,'SAHİL','south',null,'harbor',49.5,13.5],
 ['pond',19.5,50.5,'GÖLET','north',null,'pond',16.5,48],
 ['pier',41.5,50.5,'İSKELE','east','coast-pier',null,39,48],
 ['parks',19.5,66,'BAHÇELER','south',null,'garden-east',16.5,69],
 ['cinema',36,71,'SİNEMA','south','cinema',null,39.5,69]
];
for(const [id,x,y,label,direction,targetObject,targetPlace,jx,jy] of junctionSigns){
 const [dx,dy]=facingVectors[direction];
 const o={id:'aligned-sign-'+id,kind:'sign',x,y,w:.3,h:.3,label,signModel:'street',routeDirection:direction,targetObject,targetPlace};
 const target=targetObject?objects.find(p=>p.id===targetObject):lifePlaces.find(p=>p.id===targetPlace);
 if(!target||!roadAt(jx,jy)||!roadAt(jx+dx*4,jy+dy*4)||decorPlacementCheck(o,landscapeBeds)!=='clear'){alignedSignReport.skipped.push(id);continue;}
 objects.push(o);rebuildSpatial();alignedSignReport.placed.push({id:o.id,label,direction,junction:{x:jx,y:jy}});
}
/* 19.7.20 — Compact, symmetrical planting at public lawn ends; never fill the central walking space. */
const lawnEnrichmentReport={version:'19.7.20',groups:[],skipped:[],trees:0,plants:0};
for(const lot of landscapeBlueprint.parks){
 const horizontal=lot.w>=lot.h,span=horizontal?lot.w:lot.h,cross=horizontal?lot.h:lot.w;
 if(span<6||cross<3)continue;
 const cx=lot.x+lot.w/2,cy=lot.y+lot.h/2;
 const point=(along,across)=>horizontal?[cx+along,cy+across]:[cx+across,cy+along];
 const edge=span/2-1.35;
 const points=[point(-edge,0),point(edge,0)];
 const trees=points.map(([x,y],i)=>({...landscapeFootprint('tree',x,y,'south'),id:'lawn-edge-tree-'+lot.id+'-'+i,species:'tree-green',visualScale:.72,decorAsset:'tree-green-painted-v1.webp',decorWidth:155*.72}));
 const safe=trees.every(o=>decorPlacementCheck(o,landscapeBeds)==='clear'&&treeClearsDoorways(o)&&objects.every(p=>p.kind!=='tree'||Math.hypot(o.x-p.x,o.y-p.y)>=3.5)&&objects.every(p=>p.kind!=='building'||Math.hypot(Math.max(0,Math.abs(o.x-p.x)-p.w/2),Math.max(0,Math.abs(o.y-p.y)-p.h/2))>=1.8))&&Math.hypot(trees[0].x-trees[1].x,trees[0].y-trees[1].y)>=3.5;
 if(!safe){lawnEnrichmentReport.skipped.push(lot.id);continue;}
 objects.push(...trees);rebuildSpatial();
 const beds=[-1,1].map((side,i)=>{const [x,y]=point(side*(edge-1.25),0);return {id:'lawn-edge-plant-'+lot.id+'-'+i,kind:'flowerbed',x,y,w:.3,h:.3,species:'daisies',visualScale:.85,decorAsset:'plant-lavender-painted-v1.webp',decorWidth:42*.85};});
 const planted=beds.every(o=>decorPlacementCheck(o,landscapeBeds)==='clear');
 if(planted)landscapeBeds.push(...beds);
 lawnEnrichmentReport.groups.push({id:lot.id,trees:2,plants:planted?2:0});lawnEnrichmentReport.trees+=2;lawnEnrichmentReport.plants+=planted?2:0;
}
/* 19.8.5.4 — Symmetric premium groves in public lawns, with open central aisles. */
const premiumGroveReport={version:'19.8.5.4',groups:[],skipped:[],trees:0};
for(const lot of landscapeBlueprint.parks){
 if(premiumGroveReport.trees>=24)break;
 const horizontal=lot.w>=lot.h,span=horizontal?lot.w:lot.h,cross=horizontal?lot.h:lot.w;
 if(span<7||cross<6)continue;
 const cx=lot.x+lot.w/2,cy=lot.y+lot.h/2;
 const point=(a,b)=>horizontal?[cx+a,cy+b]:[cx+b,cy+a];
 let placed=false;
 for(const offset of [0,-1,1]){
  const points=[point(offset,-cross/2+1.4),point(offset,cross/2-1.4)];
  const species=premiumGroveReport.groups.length%2?'tree-cherry':'tree-wisteria';
  const pair=points.map(([x,y],i)=>({...landscapeFootprint('tree',x,y,'south'),id:'premium-grove-'+lot.id+'-'+i,species,visualScale:.82,decorAsset:species+'-painted-v1.webp',decorWidth:155*.82}));
  const safe=pair.every(o=>decorPlacementCheck(o,landscapeBeds)==='clear'&&plantingSafe(o)&&treeClearsDoorways(o)&&objects.every(p=>p.kind!=='tree'||Math.hypot(o.x-p.x,o.y-p.y)>=3.5)&&objects.every(p=>p.kind!=='building'||Math.hypot(Math.max(0,Math.abs(o.x-p.x)-p.w/2),Math.max(0,Math.abs(o.y-p.y)-p.h/2))>=2.2)&&!landscapeBlueprint.reserved.some(p=>decorRectOverlap({...o,w:o.w+1,h:o.h+1},{x:p.x+p.w/2,y:p.y+p.h/2,w:p.w,h:p.h})));
  if(!safe||Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y)<3.5)continue;
  objects.push(...pair);rebuildSpatial();premiumGroveReport.groups.push({id:lot.id,ids:pair.map(o=>o.id)});premiumGroveReport.trees+=2;placed=true;break;
 }
 if(!placed)premiumGroveReport.skipped.push(lot.id);
}
/* 19.8.6.3 — Paired premium frontage gardens, outside protected entrances. */
const premiumFrontageReport={version:'19.8.6.3',groups:[],skipped:[],plants:0};
for(const lot of parcels.filter(p=>p.status==='occupied'&&p.front&&p.buildingId)){
 const b=objects.find(o=>o.id===lot.buildingId),v=facingVectors[lot.front.facing];
 if(!b||!v)continue;
 const [dx,dy]=v,depth=(dx?b.w:b.h)/2,span=(dx?b.h:b.w)/2;
 let placed=false;
 for(const extra of [.75,1.15,1.55]){
  const pair=[-1,1].map((side,i)=>{
   const lateral=Math.max(1.65,span-.15)+extra;
   const species=lot.use==='residential'?'shrub-pink':'shrub-blue';
   return {id:'premium-frontage-'+b.id+'-'+i,kind:'flowerbed',x:b.x+dx*(depth+.9)-dy*side*lateral,y:b.y+dy*(depth+.9)+dx*side*lateral,w:.36,h:.36,species,visualScale:1.05,decorAsset:species+'-painted-v1.webp',decorWidth:48};
  });
  if(!pair.every(o=>decorPlacementCheck(o,landscapeBeds)==='clear'))continue;
  landscapeBeds.push(...pair);
  premiumFrontageReport.groups.push({id:b.id,plants:2});premiumFrontageReport.plants+=2;
  landscapeReport.flowerBeds+=2;landscapeReport.shrubs+=2;placed=true;break;
 }
 if(!placed)premiumFrontageReport.skipped.push(b.id);
}
/* 19.8.6.4 — Low layered flower collars around selected park trees. */
const premiumTreeGardenReport={version:'19.8.6.4',groups:[],skipped:[],plants:0};
const treeGardenApproaches=decorApproachPoints();
for(const tree of objects.filter(o=>o.kind==='tree'&&/^(premium-grove-|aligned-tree-pond-|aligned-tree-west-park-|aligned-tree-east-park-|lawn-edge-tree-)/.test(o.id))){
 if(premiumTreeGardenReport.plants>=48)break;
 let placed=false;
 for(const axis of ['x','y']){
  const distance=(axis==='x'?tree.w:tree.h)/2+.78;
  const pair=[-1,1].map((side,i)=>{
   const species=i===0?'plant-lavender':'shrub-azalea';
   return {id:'premium-tree-garden-'+tree.id+'-'+i,kind:'flowerbed',x:tree.x+(axis==='x'?side*distance:0),y:tree.y+(axis==='y'?side*distance:0),w:.30,h:.30,species:i===0?'lavender':'shrub-pink',visualScale:.78,decorAsset:species+'-painted-v1.webp',decorWidth:i===0?34:39};
  });
  const accepted=[];
  for(const o of pair){
   if(decorPlacementCheck(o,[...landscapeBeds,...accepted],treeGardenApproaches)!=='clear')break;
   accepted.push(o);
  }
  if(accepted.length!==2)continue;
  landscapeBeds.push(...accepted);landscapeReport.flowerBeds+=2;landscapeReport.shrubs++;
  premiumTreeGardenReport.plants+=2;premiumTreeGardenReport.groups.push({tree:tree.id,ids:accepted.map(o=>o.id)});placed=true;break;
 }
 if(!placed)premiumTreeGardenReport.skipped.push(tree.id);
}
/* 19.8.6.5 — Small stone and flower transitions along existing park edges. */
const premiumGardenEdgeReport={version:'19.8.6.5',groups:[],skipped:[],stones:0,plants:0};
const gardenEdgeApproaches=decorApproachPoints();
for(const lot of landscapeBlueprint.parks){
 if(premiumGardenEdgeReport.groups.length>=10)break;
 const horizontal=lot.w>=lot.h,span=horizontal?lot.w:lot.h,cross=horizontal?lot.h:lot.w;
 if(span<7||cross<4)continue;
 const cx=lot.x+lot.w/2,cy=lot.y+lot.h/2;
 const point=(a,b)=>horizontal?[cx+a,cy+b]:[cx+b,cy+a];
 let placed=false;
 for(const side of [-1,1]){
  const [rx,ry]=point(side*(span/2-1.15),-cross/2+1.15);
  const [fx,fy]=point(side*(span/2-2.05),-cross/2+1.15);
  const rock={id:'premium-edge-rock-'+lot.id,kind:'natureRock',x:rx,y:ry,w:.48,h:.42,height:10,style:'slate'};
  const flower={id:'premium-edge-flower-'+lot.id,kind:'flowerbed',x:fx,y:fy,w:.28,h:.28,species:'lavender',visualScale:.65,decorAsset:'plant-lavender-painted-v1.webp',decorWidth:30};
  if(decorPlacementCheck(rock,landscapeBeds,gardenEdgeApproaches)!=='clear'||decorPlacementCheck(flower,[...landscapeBeds,rock],gardenEdgeApproaches)!=='clear')continue;
  objects.push(rock);landscapeBeds.push(flower);rebuildSpatial();
  landscapeReport.flowerBeds++;premiumGardenEdgeReport.stones++;premiumGardenEdgeReport.plants++;premiumGardenEdgeReport.groups.push({id:lot.id,ids:[rock.id,flower.id]});placed=true;break;
 }
 if(!placed)premiumGardenEdgeReport.skipped.push(lot.id);
}
/* 19.8.12.1 — Central canopy composition, not random roadside filler. */
const centralCanopyReport={version:'19.8.12.1',placed:[],skipped:[]};
const centralCanopySites=[
 ['cafe-back',1.5,26.5,'tree-wisteria',1.18],
 ['cafe-garden-west',6,41,'tree-cherry',1.12],
 ['cafe-garden-east',12,41,'tree-wisteria',1.12],
 ['pond-west',20.5,27,'tree-wisteria',1.18],
 ['pond-east',36,30,'tree-cherry',1.12],
 ['pond-south',28,41,'tree-wisteria',1.16]
];
for(const [id,x,y,species,scale] of centralCanopySites){
 const o={...landscapeFootprint('tree',x,y,'south'),id:'central-canopy-'+id,species,visualScale:scale,decorAsset:species+'-painted-v1.webp',decorWidth:155*scale};
 const safe=decorPlacementCheck(o,landscapeBeds)==='clear'&&plantingSafe(o)&&treeClearsDoorways(o)&&objects.every(p=>p.kind!=='tree'||Math.hypot(x-p.x,y-p.y)>=3.5)&&objects.every(p=>p.kind!=='building'||Math.hypot(Math.max(0,Math.abs(x-p.x)-p.w/2),Math.max(0,Math.abs(y-p.y)-p.h/2))>=2.2);
 if(!safe){centralCanopyReport.skipped.push(id);continue;}
 objects.push(o);rebuildSpatial();centralCanopyReport.placed.push(id);
}
/* 19.8.12.2 — Layered garden islands with open circulation corridors. */
const centralGardenReport={version:'19.8.12.2',groups:[],skipped:[],plants:0};
const centralGardenSites=[
 ['cafe-back',[[1.5,23.5],[3,23.5],[4.5,23.5],[3,25],[4.5,25],[4.5,26.5]]],
 ['cafe-west',[[1.5,39.5],[1.5,41],[1.5,42.5],[3,41],[4.5,41]]],
 ['cafe-south',[[6,44],[7.5,44],[9,44],[10.5,44],[10.5,41],[12,42.5]]],
 ['pond-west',[[20.5,24],[20.5,25.5],[22,25.5],[23.5,25.5]]],
 ['pond-east',[[34.5,22.5],[34.5,24],[36,24],[34.5,25.5]]],
 ['pond-south',[[25,42.5],[26.5,42.5],[28,42.5],[29.5,42.5],[31,42.5],[32.5,42.5]]]
];
const centralGardenApproaches=decorApproachPoints();
for(const [id,points] of centralGardenSites){
 const accepted=[];
 for(const [i,[x,y]] of points.entries()){
  const tall=i%3===1,name=tall?(id.includes('pond')?'shrub-blue':'shrub-azalea'):'plant-lavender';
  const o={id:'central-garden-'+id+'-'+i,kind:'flowerbed',x,y,w:.38,h:.38,species:tall?'shrub-pink':'lavender',visualScale:tall?1.35:1.12,decorAsset:name+'-painted-v1.webp',decorWidth:tall?66:52};
  if(decorPlacementCheck(o,[...landscapeBeds,...accepted],centralGardenApproaches)!=='clear'){centralGardenReport.skipped.push(o.id);continue;}
  accepted.push(o);
 }
 if(accepted.length<3)continue;
 landscapeBeds.push(...accepted);landscapeReport.flowerBeds+=accepted.length;
 landscapeReport.shrubs+=accepted.filter(o=>o.species==='shrub-pink').length;
 centralGardenReport.groups.push({id,plants:accepted.length});centralGardenReport.plants+=accepted.length;
}
/* 19.8.12.3 — Connect the pond promenade to the east pavement; frame the shore. */
const pondCompositionReport={version:'19.8.12.3',paths:0,plants:0,rocks:0,skipped:[]};
const pondCompositionCells=new Set();
for(const [x,y] of [[34,37],[35,37],[36,37]]){
 const candidate={x:x+.5,y:y+.5,w:1,h:1};
 if(objects.some(o=>decorRectOverlap(candidate,o))||landscapeBeds.some(o=>decorRectOverlap(candidate,o))||![.15,.5,.85].every(dx=>[.15,.5,.85].every(dy=>free(x+dx,y+dy)&&surface(x+dx,y+dy)==='grass'&&walkClass(x+dx,y+dy)==='none')))continue;
 pondCompositionCells.add(pathKey(x,y));walkGrid[y*WIDTH+x]=3;clearGardenTile(x,y);
}
const pondCompositionBase=surface;
surface=function(x,y){return pondCompositionCells.has(pathKey(Math.floor(x),Math.floor(y)))?'paving':pondCompositionBase(x,y);};
pondCompositionReport.paths=pondCompositionCells.size;
const pondCompositionApproaches=decorApproachPoints();
for(const [i,[x,y,name]] of [[21.5,28.5,'plant-lavender'],[21.5,33.5,'shrub-blue'],[21.5,34.5,'rock'],[24.5,25.5,'plant-lavender'],[25.5,25.5,'shrub-blue'],[27.5,25.5,'rock'],[29.5,25.5,'shrub-azalea'],[31.5,25.5,'plant-lavender'],[32.5,25.5,'rock'],[35.5,28.5,'shrub-blue'],[35.5,31.5,'plant-lavender'],[35.5,32.5,'rock']].entries()){
 const rock=name==='rock',o=rock?{id:'pond-composition-'+i,kind:'natureRock',x,y,w:.38,h:.34,height:9,style:'slate'}:{id:'pond-composition-'+i,kind:'flowerbed',x,y,w:.38,h:.38,species:name==='plant-lavender'?'lavender':'shrub-blue',visualScale:1.05,decorAsset:name+'-painted-v1.webp',decorWidth:name==='plant-lavender'?48:60};
 if(decorPlacementCheck(o,landscapeBeds,pondCompositionApproaches)!=='clear'){pondCompositionReport.skipped.push(i);continue;}
 if(rock){objects.push(o);rebuildSpatial();pondCompositionReport.rocks++;}else{landscapeBeds.push(o);landscapeReport.flowerBeds++;if(name!=='plant-lavender')landscapeReport.shrubs++;pondCompositionReport.plants++;}
}
/* 19.8.12.4 — Paired terrace planters framing the seating, not the aisles. */
const cafeCompositionReport={version:'19.8.12.4',planters:0,skipped:[]};
const terracePlanterApproaches=decorApproachPoints();
for(const [i,[x,y]] of [[1.6,30.6],[5.25,30.6],[9.5,30.6],[1.6,37.4],[5.25,37.4],[9.5,37.4]].entries()){
 const o={id:'premium-terrace-planter-'+i,kind:'planter',x,y,w:.64,h:.64,planterModel:'ceramic'};
 const safe=[-.32,0,.32].every(dx=>[-.32,0,.32].every(dy=>surface(x+dx,y+dy)==='wood-terrace'&&free(x+dx,y+dy)))&&!objects.some(p=>decorRectOverlap({...o,w:1,h:1},p))&&!terracePlanterApproaches.some(p=>Math.hypot(x-p.x,y-p.y)<1.25);
 if(!safe){cafeCompositionReport.skipped.push(i);continue;}
 objects.push(o);rebuildSpatial();cafeCompositionReport.planters++;
}
/* 19.8.12.5 — Stagger close avenue lamps; retain isolated pairs and junction accents. */
const lampCompositionReport={version:'19.8.12.5',before:objects.filter(o=>o.kind==='lamp').length,removed:[],remaining:0};
const staggerLampGroups=[
 ['avenue-1',4,10],['avenue-2',18,24],['avenue-3',4,10],['avenue-3',22,28,34],
 ['avenue-5',58,64],['avenue-6',35,41],['avenue-7',66,72]
];
const removedLampIds=new Set();
for(const [j,[avenue,...stations]] of staggerLampGroups.entries()){
 for(const [i,t] of stations.entries()){
  const side=(i+j)%2===0?-1:1;
  const id='paired-lamp-'+avenue+'-'+t+'-'+side;
  if(objects.some(o=>o.kind==='lamp'&&o.id===id))removedLampIds.add(id);
 }
}
for(let i=objects.length-1;i>=0;i--)if(removedLampIds.has(objects[i].id)){lampCompositionReport.removed.push(objects[i].id);objects.splice(i,1);}
rebuildSpatial();
lampCompositionReport.remaining=objects.filter(o=>o.kind==='lamp').length;
lampCompositionReport.activeStations=avenueLampReport.pairs.map(p=>({avenue:p.avenue,t:p.t,ids:p.ids.filter(id=>!removedLampIds.has(id))}));
/* 19.8.12.6 — Matched facade garden pairs; keep door approaches clear. */
const buildingGardenReport={version:'19.8.12.6',groups:[],skipped:[],plants:0};
const buildingGardenApproaches=decorApproachPoints();
const buildingGardenAxes=[
 ['shop','x',-1],['games','x',-1],['atelier','y',-1],['library','y',-1],['townhall','x',1],
 ['house1','x',1],['house2','y',1],['house3','y',1],['house4','y',1],['house5','y',-1],
 ['house6','x',1],['house7','x',-1],['house8','x',-1],['fishing-shop','y',-1]
];
for(const [id,axis,side] of buildingGardenAxes){
 const b=objects.find(o=>o.id===id&&o.kind==='building');if(!b)continue;
 const home=id.startsWith('house'),name=home?'shrub-azalea':'shrub-blue';
 const pair=[-1,1].map((v,i)=>({id:'facade-garden-'+id+'-'+i,kind:'flowerbed',x:b.x+(axis==='x'?side*(b.w/2+1.15):v*1.65),y:b.y+(axis==='y'?side*(b.h/2+1.15):v*1.65),w:.36,h:.36,species:home?'shrub-pink':'shrub-blue',visualScale:1.15,decorAsset:name+'-painted-v1.webp',decorWidth:58}));
 if(!pair.every(o=>decorPlacementCheck(o,landscapeBeds,buildingGardenApproaches)==='clear')){buildingGardenReport.skipped.push(id);continue;}
 landscapeBeds.push(...pair);landscapeReport.flowerBeds+=2;landscapeReport.shrubs+=2;buildingGardenReport.plants+=2;buildingGardenReport.groups.push(id);
}
/* 19.8.12.9 — Small social pockets around existing landmarks, never across walkways. */
const socialCompositionReport={version:'19.8.12.9',benches:0,planters:0,groups:[],skipped:[]};
const socialCompositionSites=[
 ['central-rest',28.5,18.5,'east'],
 ['central-garden',34.5,21.5,'north'],
 ['pond-garden',20.5,39.5,'north'],
 ['neighborhood-rest',21.5,55.5,'north'],
 ['botanical-west',75.5,84.5,'south'],
 ['botanical-east',84.5,84.5,'south'],
 ['community-west',53.5,74.5,'north'],
 ['community-east',59.5,74.5,'north']
];
for(const [id,x,y,facing] of socialCompositionSites){
 const o={...landscapeFootprint('bench',x,y,facing),id:'social-pocket-'+id,benchModel:'classic',seatStyle:'park',action:'sit'};
 if(!integratedBenchClear(o)||decorPlacementCheck(o,landscapeBeds)!=='clear'){socialCompositionReport.skipped.push(id);continue;}
 objects.push(o);rebuildSpatial();
 if(!free(o.entry.x,o.entry.y)){objects.pop();rebuildSpatial();socialCompositionReport.skipped.push(id);continue;}
 socialCompositionReport.benches++;
 const [dx,dy]=facingVectors[facing];
 const group={id,bench:o.id,planters:[]};
 for(const side of [-1,1]){
  const p={id:o.id+'-pot-'+side,kind:'planter',x:x+dy*side*1.55,y:y+dx*side*1.55,w:.55,h:.55,planterModel:'ceramic'};
  if(decorPlacementCheck(p,landscapeBeds)!=='clear')continue;
  objects.push(p);rebuildSpatial();
  if(!free(o.entry.x,o.entry.y)){objects.pop();rebuildSpatial();continue;}
  group.planters.push(p.id);socialCompositionReport.planters++;
 }
 socialCompositionReport.groups.push(group);
}
/* 19.9.1 — Shared visual scale standard. Keep the projection and collision footprints unchanged. */
const premiumScaleStandard=Object.freeze({landmark:2.10,large:1.65,park:1.35,street:1.25,small:1.10,treeBaseWidth:155,shrubWidth:76,flowerWidth:50});
const premiumScaleReport={version:'19.9.1',trees:[],plants:0,doorwayLimited:[]};
for(const o of objects.filter(o=>o.kind==='tree'&&o.decorAsset)){
 const role=o.id==='central-canopy-cafe-back'?'landmark':o.id.startsWith('central-canopy-')?'large':o.id.includes('pond-south')?'park':o.id.includes('house1')?'small':'street';
 const target=premiumScaleStandard[role],previous=o.visualScale||1;
 const safe=[target,target-.15,target-.30].find(scale=>scale>=previous&&treeClearsDoorways({...o,visualScale:scale*1.18*premiumScaleStandard.treeBaseWidth/142}));
 if(safe===undefined){premiumScaleReport.doorwayLimited.push(o.id);continue;}
 if(safe<target)premiumScaleReport.doorwayLimited.push(o.id);
 o.visualScale=safe;o.decorWidth=premiumScaleStandard.treeBaseWidth*safe;o.visualRole=role;
 premiumScaleReport.trees.push({id:o.id,role,previous,scale:safe});
}
for(const o of landscapeBeds){
 if(!o.decorAsset||!Number.isFinite(o.decorWidth))continue;
 const shrub=/shrub|hydrangea/.test(o.decorAsset),target=shrub?premiumScaleStandard.shrubWidth:premiumScaleStandard.flowerWidth;
 const width=Math.max(o.decorWidth,Math.min(target,o.decorWidth*1.45));
 // Keep entrances clear in projection by capping enlargement near their world-space approaches.
 const near=decorApproachPoints().some(p=>Math.hypot(p.x-o.x,p.y-o.y)<1.7);
 if(near)continue;
 o.decorWidth=width;premiumScaleReport.plants++;
}
/* 19.9.5A — Layered planting around existing trees, using the final protected layout. */
const premiumLayeredGardenReport={version:'19.9.5A',groups:[],plants:0,skipped:[]};
const layeredApproaches=decorApproachPoints();
for(const tree of objects.filter(o=>o.kind==='tree'&&/^(central-canopy-|premium-grove-|aligned-tree-pond-|aligned-tree-west-park-|aligned-tree-east-park-)/.test(o.id))){
 if(premiumLayeredGardenReport.plants>=24)break;
 let placed=false;
 for(const axis of ['x','y']){
  const d=(axis==='x'?tree.w:tree.h)/2+1.25;
  const pair=[-1,1].map((side,i)=>({id:'layered-garden-'+tree.id+'-'+i,kind:'flowerbed',x:tree.x+(axis==='x'?side*d:0),y:tree.y+(axis==='y'?side*d:0),w:.40,h:.40,species:i?'lavender':'shrub-pink',visualScale:i?.8:1.05,decorAsset:(i?'plant-lavender':'shrub-azalea')+'-painted-v1.webp',decorWidth:i?42:58}));
  const accepted=[];
  for(const o of pair){
   if(decorPlacementCheck(o,[...landscapeBeds,...accepted],layeredApproaches)!=='clear')break;
   if(layeredApproaches.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<2.0))break;
   accepted.push(o);
  }
  if(accepted.length!==2)continue;
  landscapeBeds.push(...accepted);landscapeReport.flowerBeds+=2;landscapeReport.shrubs++;
  premiumLayeredGardenReport.plants+=2;premiumLayeredGardenReport.groups.push({tree:tree.id,ids:accepted.map(o=>o.id)});placed=true;break;
 }
 if(!placed)premiumLayeredGardenReport.skipped.push(tree.id);
}
/* 19.9.5B — Symmetric low flower borders; keep the park interiors and walking grid intact. */
const premiumBorderGardenReport={version:'19.9.5B',groups:[],plants:0,skipped:[]};
for(const lot of landscapeBlueprint.parks){
 if(premiumBorderGardenReport.plants>=24)break;
 const horizontal=lot.w>=lot.h,span=horizontal?lot.w:lot.h,cross=horizontal?lot.h:lot.w;
 if(span<6||cross<4)continue;
 const cx=lot.x+lot.w/2,cy=lot.y+lot.h/2;
 const point=(a,b)=>horizontal?[cx+a,cy+b]:[cx+b,cy+a];
 let placed=false;
 for(const edge of [-1,1]){
  const rows=[-1.35,0,1.35].map((a,i)=>{
   const [x,y]=point(a,edge*(cross/2-1.05));
   const shrub=i===1;
   return {id:'premium-border-'+lot.id+'-'+i,kind:'flowerbed',x,y,w:.32,h:.32,species:shrub?'shrub-pink':'lavender',visualScale:shrub?.95:.8,decorAsset:(shrub?'shrub-azalea':'plant-lavender')+'-painted-v1.webp',decorWidth:shrub?52:38};
  });
  const accepted=[];
  for(const o of rows){
   if(decorPlacementCheck(o,[...landscapeBeds,...accepted],layeredApproaches)!=='clear'||layeredApproaches.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<2))break;
   accepted.push(o);
  }
  if(accepted.length!==rows.length)continue;
  landscapeBeds.push(...accepted);landscapeReport.flowerBeds+=3;landscapeReport.shrubs++;
  premiumBorderGardenReport.plants+=3;premiumBorderGardenReport.groups.push({lot:lot.id,ids:accepted.map(o=>o.id)});placed=true;break;
 }
 if(!placed)premiumBorderGardenReport.skipped.push(lot.id);
}
/* 19.9.5C — Small stone-and-flower transitions at park corners, outside the open center. */
const premiumGardenTransitionReport={version:'19.9.5C',groups:[],plants:0,stones:0,skipped:[]};
for(const lot of landscapeBlueprint.parks){
 if(premiumGardenTransitionReport.groups.length>=8)break;
 if(lot.w<6||lot.h<5)continue;
 let placed=false;
 for(const [sx,sy] of [[-1,-1],[1,1],[-1,1],[1,-1]]){
  const x=lot.x+lot.w/2+sx*(lot.w/2-1.15),y=lot.y+lot.h/2+sy*(lot.h/2-1.15);
  const rock={id:'premium-transition-rock-'+lot.id,kind:'natureRock',x,y,w:.44,h:.38,height:8,style:'slate'};
  const flower={id:'premium-transition-flower-'+lot.id,kind:'flowerbed',x:x-sx*1.10,y,w:.28,h:.28,species:'lavender',visualScale:.75,decorAsset:'plant-lavender-painted-v1.webp',decorWidth:34};
  if([rock,flower].some(o=>layeredApproaches.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<2)))continue;
  if(decorPlacementCheck(rock,landscapeBeds,layeredApproaches)!=='clear'||decorPlacementCheck(flower,[...landscapeBeds,rock],layeredApproaches)!=='clear')continue;
  objects.push(rock);landscapeBeds.push(flower);rebuildSpatial();
  landscapeReport.flowerBeds++;premiumGardenTransitionReport.plants++;premiumGardenTransitionReport.stones++;
  premiumGardenTransitionReport.groups.push({lot:lot.id,ids:[rock.id,flower.id]});placed=true;break;
 }
 if(!placed)premiumGardenTransitionReport.skipped.push(lot.id);
}
/* 19.9.13A — Fill sparse park margins with matched low planting, never the open center. */
const premiumCompositionReport={version:'19.9.13A',groups:[],plants:0,skipped:[]};
for(const lot of landscapeBlueprint.parks){
 if(premiumCompositionReport.plants>=16)break;
 if(lot.w<4||lot.h<4)continue;
 const cx=lot.x+lot.w/2,cy=lot.y+lot.h/2;
 let placed=false;
 search: for(const axis of ['x','y']){
  const span=axis==='x'?lot.w:lot.h,cross=axis==='x'?lot.h:lot.w;
  for(const side of [-1,1])for(const inset of [1,1.5,2,2.5])for(const spread of [1.5,2,2.5,3,3.5,4]){
   if(spread>span/2-.75||cross/2-inset<.7)continue;
   const pair=[-1,1].map((sign,i)=>{
    const along=sign*spread,edge=side*(cross/2-inset);
    return {id:'composition-margin-'+lot.id+'-'+i,kind:'flowerbed',x:cx+(axis==='x'?along:edge),y:cy+(axis==='x'?edge:along),w:.32,h:.32,species:'lavender',visualScale:.8,decorAsset:'plant-lavender-painted-v1.webp',decorWidth:42};
   });
   const accepted=[];
   for(const o of pair){
    if(layeredApproaches.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<2.1)||decorPlacementCheck(o,[...landscapeBeds,...accepted],layeredApproaches)!=='clear')break;
    accepted.push(o);
   }
   if(accepted.length!==2)continue;
   landscapeBeds.push(...accepted);landscapeReport.flowerBeds+=2;
   premiumCompositionReport.plants+=2;premiumCompositionReport.groups.push({lot:lot.id,ids:accepted.map(o=>o.id)});placed=true;break search;
  }
  if(placed)break;
 }
 if(!placed)premiumCompositionReport.skipped.push(lot.id);
}
/* 19.9.13C.2 — Repair two late decoration conflicts with the original access probes. */
const premiumAccessRepairReport={version:'19.9.13C.2',repairs:[],skipped:[]};
for(const [id,groupId,dx,dy] of [['social-pocket-botanical-west','botanical',.5,0],['central-canopy-pond-south','meadow',0,-.5]]){
 const index=objects.findIndex(o=>o.id===id),group=modularFenceReport.groups.find(g=>g.id===groupId);
 if(index<0||!group||free(group.probe.x,group.probe.y))continue;
 const original=objects[index],candidate={...original,x:original.x+dx,y:original.y+dy,...(original.entry?{entry:{x:original.entry.x+dx,y:original.entry.y+dy}}:{})};
 objects.splice(index,1);rebuildSpatial();
 const safe=decorPlacementCheck(candidate,landscapeBeds)==='clear'&&(candidate.kind!=='tree'||treeClearsDoorways(candidate));
 objects.splice(index,0,safe?candidate:original);rebuildSpatial();
 if(!safe||!free(group.probe.x,group.probe.y)||(candidate.entry&&!free(candidate.entry.x,candidate.entry.y))){
  objects[index]=original;rebuildSpatial();premiumAccessRepairReport.skipped.push(id);continue;
 }
 premiumAccessRepairReport.repairs.push({id,group:groupId,dx,dy});
}
/* 20.0.2A — Protected layered park-margin planting. */
const denseLandscapeReport={version:'20.0.2A',groups:[],plants:0,skipped:[]};
const denseGuards=[...layeredApproaches,...decorApproachPoints(),...modularFenceReport.groups.map(g=>g.probe)];
for(const lot of landscapeBlueprint.parks){
 if(denseLandscapeReport.groups.length>=6)break;
 if(lot.w<5||lot.h<5)continue;
 const cx=lot.x+lot.w/2,cy=lot.y+lot.h/2;
 let placed=false;
 denseSearch: for(const axis of ['x','y'])for(const side of [-1,1])for(const inset of [1,1.5,2])for(const spread of [1.6,2.2,2.8,3.4]){
  const span=axis==='x'?lot.w:lot.h,cross=axis==='x'?lot.h:lot.w;
  if(spread+0.6>span/2||cross/2-inset<1.2)continue;
  const edge=side*(cross/2-inset);
  const accepted=[];
  for(const [i,along] of [-spread,0,spread].entries()){
   const shrub=i===1;
   const o={id:'dense-margin-'+lot.id+'-'+i,kind:'flowerbed',x:cx+(axis==='x'?along:edge),y:cy+(axis==='x'?edge:along),w:.36,h:.36,species:shrub?'shrub-pink':'lavender',visualScale:shrub?1.15:.95,decorAsset:(shrub?'shrub-azalea':'plant-lavender')+'-painted-v1.webp',decorWidth:shrub?58:44};
   if(denseGuards.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<2.1)||decorPlacementCheck(o,[...landscapeBeds,...accepted],denseGuards)!=='clear')break;
   accepted.push(o);
  }
  if(accepted.length!==3)continue;
  landscapeBeds.push(...accepted);landscapeReport.flowerBeds+=3;landscapeReport.shrubs++;
  denseLandscapeReport.groups.push({lot:lot.id,ids:accepted.map(o=>o.id)});denseLandscapeReport.plants+=3;placed=true;break denseSearch;
 }
 if(!placed)denseLandscapeReport.skipped.push(lot.id);
}
/* 20.0.2B — Low flowering foreground paired with taller existing park clusters. */
const layeredFlowerReport={version:'20.0.2B',groups:[],plants:0,skipped:[]};
for(const group of denseLandscapeReport.groups){
 const row=group.ids.map(id=>landscapeBeds.find(o=>o.id===id));
 if(row.length!==3||row.some(o=>!o))continue;
 const lot=landscapeBlueprint.parks.find(p=>p.id===group.lot);
 if(!lot)continue;
 const [a,b,c]=row,alongX=Math.abs(a.x-c.x)>Math.abs(a.y-c.y);
 const center=alongX?lot.y+lot.h/2:lot.x+lot.w/2;
 const sign=Math.sign(center-(alongX?b.y:b.x));
 if(!sign)continue;
 let placed=false;
 for(const offset of [1.15,1.35,1.55]){
  const accepted=[];
  for(const [i,base] of [a,c].entries()){
   const x=base.x+(alongX?0:sign*offset),y=base.y+(alongX?sign*offset:0);
   if(x<lot.x+.5||x>lot.x+lot.w-.5||y<lot.y+.5||y>lot.y+lot.h-.5)break;
   const o={id:'dense-flower-'+lot.id+'-'+i,kind:'flowerbed',x,y,w:.32,h:.32,species:'violet',visualScale:.72,decorAsset:'plant-violet-painted-v1.webp',decorWidth:33};
   if(denseGuards.some(p=>Math.hypot(p.x-x,p.y-y)<2.1)||decorPlacementCheck(o,[...landscapeBeds,...accepted],denseGuards)!=='clear')break;
   accepted.push(o);
  }
  if(accepted.length!==2)continue;
  landscapeBeds.push(...accepted);landscapeReport.flowerBeds+=2;
  layeredFlowerReport.groups.push({lot:lot.id,ids:accepted.map(o=>o.id)});layeredFlowerReport.plants+=2;placed=true;break;
 }
 if(!placed)layeredFlowerReport.skipped.push(lot.id);
}
/* 20.0.2C — Bounded perimeter infill, retaining open social lawns. */
const denseInfillReport={version:'20.0.2C',groups:[],plants:0,skipped:[]};
for(const lot of landscapeBlueprint.parks){
 let placed=0;
 const cx=lot.x+lot.w/2,cy=lot.y+lot.h/2;
 for(const axis of ['x','y']){
  const span=axis==='x'?lot.w:lot.h,cross=axis==='x'?lot.h:lot.w;
  for(const side of [-1,1]){
   if(placed>=2||denseInfillReport.plants>=20)break;
   let done=false;
   infill: for(const inset of [.85,1.15,1.5])for(const spread of [1.4,2,2.6,3.2,4,5,6,7,8]){
    if(spread+.65>span/2||cross/2-inset<.7)continue;
    const edge=side*(cross/2-inset),accepted=[];
    for(const [i,sign] of [-1,1].entries()){
     const along=sign*spread,x=cx+(axis==='x'?along:edge),y=cy+(axis==='x'?edge:along);
     const o={id:'dense-infill-'+lot.id+'-'+axis+'-'+side+'-'+i,kind:'flowerbed',x,y,w:.32,h:.32,species:'lavender',visualScale:.85,decorAsset:'plant-lavender-painted-v1.webp',decorWidth:40};
     if(denseGuards.some(p=>Math.hypot(p.x-x,p.y-y)<2.1)||decorPlacementCheck(o,[...landscapeBeds,...accepted],denseGuards)!=='clear')break;
     accepted.push(o);
    }
    if(accepted.length!==2)continue;
    landscapeBeds.push(...accepted);landscapeReport.flowerBeds+=2;denseInfillReport.plants+=2;placed++;done=true;
    denseInfillReport.groups.push({lot:lot.id,ids:accepted.map(o=>o.id)});break infill;
   }
  }
 }
 if(!placed)denseInfillReport.skipped.push(lot.id);
}
/* 20.0.2E — Balance sparse public garden edges, preserve social lawns. */
const landscapeBalanceReport={version:'20.0.2E',groups:[],plants:0,skipped:[],density:[]};
for(const lot of landscapeBlueprint.parks){
 const inside=o=>o.x>=lot.x&&o.x<=lot.x+lot.w&&o.y>=lot.y&&o.y<=lot.y+lot.h;
 const before=landscapeBeds.filter(inside).length;
 if(lot.use!=='open-social-space'){
  const candidates=[];
  for(let x=lot.x+.75;x<=lot.x+lot.w-.75;x+=.5)for(let y=lot.y+.75;y<=lot.y+lot.h-.75;y+=.5){
   if(Math.min(x-lot.x,lot.x+lot.w-x,y-lot.y,lot.y+lot.h-y)>1.65)continue;
   const gap=Math.min(8,...landscapeBeds.map(b=>Math.hypot(x-b.x,y-b.y)));
   if(gap<1.7)continue;
   const o={id:'balance-'+lot.id+'-'+x+'-'+y,kind:'flowerbed',x,y,w:.32,h:.32,species:'violet',visualScale:.82,decorAsset:'plant-violet-painted-v1.webp',decorWidth:37};
   if(denseGuards.some(p=>Math.hypot(p.x-x,p.y-y)<2.1)||decorPlacementCheck(o,landscapeBeds,denseGuards)!=='clear')continue;
   candidates.push({o,gap});
  }
  candidates.sort((a,b)=>b.gap-a.gap||a.o.x-b.o.x||a.o.y-b.o.y);
  const accepted=[];
  for(const {o} of candidates){
   if(accepted.length>=2||landscapeBalanceReport.plants>=6)break;
   if(landscapeBeds.some(b=>Math.hypot(o.x-b.x,o.y-b.y)<1.7)||decorPlacementCheck(o,landscapeBeds,denseGuards)!=='clear')continue;
   landscapeBeds.push(o);landscapeReport.flowerBeds++;landscapeBalanceReport.plants++;accepted.push(o.id);
  }
  if(accepted.length)landscapeBalanceReport.groups.push({lot:lot.id,ids:accepted});else landscapeBalanceReport.skipped.push(lot.id);
 }
 landscapeBalanceReport.density.push({lot:lot.id,before,after:landscapeBeds.filter(inside).length});
}
/* 20.0.6A — Extend the existing southern promenade toward the pond, only on clear grass. */
const premiumPromenadeReport={version:'20.0.6A',tiles:0,cells:[],skipped:[],benchAccess:0};
const premiumPromenadeCells=new Set();
for(let x=23;x<=35;x++){
 const y=36,candidate={x:x+.5,y:y+.5,w:1,h:1};
 if(surface(x+.5,37.5)!=='paving'||objects.some(o=>decorRectOverlap(candidate,o))||landscapeBeds.some(o=>decorRectOverlap(candidate,o))||![.15,.5,.85].every(dx=>[.15,.5,.85].every(dy=>free(x+dx,y+dy)&&surface(x+dx,y+dy)==='grass'&&walkClass(x+dx,y+dy)==='none'))){premiumPromenadeReport.skipped.push([x,y]);continue;}
 premiumPromenadeCells.add(pathKey(x,y));walkGrid[y*WIDTH+x]=3;clearGardenTile(x,y);premiumPromenadeReport.cells.push([x,y]);
}
const premiumPromenadeBase=surface;
surface=function(x,y){return premiumPromenadeCells.has(pathKey(Math.floor(x),Math.floor(y)))?'paving':premiumPromenadeBase(x,y);};
premiumPromenadeReport.tiles=premiumPromenadeCells.size;
premiumPromenadeReport.benchAccess=objects.filter(o=>o.id.startsWith('aligned-bench-pond')&&free(o.entry.x,o.entry.y)).length;
/* 20.0.6C — Layered pond garden accents on verified grass, outside promenade. */
const premiumPondGardenReport={version:'20.0.6C',plants:0,rocks:0,groups:[],skipped:0};
const pondGardenPond=objects.find(o=>o.id==='pond');
if(pondGardenPond){
 const p=pondGardenPond,guards=[...denseGuards,...decorApproachPoints()];
 const zones=[{id:'north',x0:23,x1:34,y0:23,y1:25.5},{id:'west',x0:19.5,x1:22,y0:26,y1:36},{id:'east',x0:35,x1:37,y0:25,y1:36},{id:'south',x0:23,x1:35,y0:38,y1:40.5}];
 for(const z of zones){
  const candidates=[];
  for(let x=z.x0;x<=z.x1;x+=.5)for(let y=z.y0;y<=z.y1;y+=.5){
   const distance=Math.min(4,...landscapeBeds.map(b=>Math.hypot(x-b.x,y-b.y)));
   if(distance<1.05||distance>3||guards.some(q=>Math.hypot(x-q.x,y-q.y)<2))continue;
   const o={id:'premium-pond-'+z.id+'-'+x+'-'+y,kind:'flowerbed',x,y,w:.32,h:.32,species:'lavender',visualScale:.88,decorAsset:'plant-lavender-painted-v1.webp',decorWidth:40};
   if(decorPlacementCheck(o,landscapeBeds,guards)==='clear')candidates.push({o,distance});
  }
  candidates.sort((a,b)=>Math.abs(a.distance-1.5)-Math.abs(b.distance-1.5)||a.o.x-b.o.x||a.o.y-b.o.y);
  const ids=[];
  for(const {o} of candidates){
   if(ids.length>=3)break;
   if(landscapeBeds.some(b=>Math.hypot(o.x-b.x,o.y-b.y)<1.05)||decorPlacementCheck(o,landscapeBeds,guards)!=='clear')continue;
   if(ids.length%2){o.species='violet';o.decorAsset='plant-violet-painted-v1.webp';o.decorWidth=34;o.visualScale=.78;}
   landscapeBeds.push(o);landscapeReport.flowerBeds++;premiumPondGardenReport.plants++;ids.push(o.id);
  }
  if(ids.length)premiumPondGardenReport.groups.push({zone:z.id,ids});else premiumPondGardenReport.skipped++;
 }
}
/* 20.0.6D — Balanced pond lighting and small stone accents, preserve seating access. */
const premiumPondFurnitureReport={version:'20.0.6D',lamps:0,rocks:0,benchAccess:0,ids:[]};
const pondFurnitureGuards=decorApproachPoints();
const pondLampPair=[25.5,31.5].map((x,i)=>({id:'premium-pond-lamp-'+i,kind:'lamp',x,y:23.5,w:.5,h:.5,facing:'south',lampModel:'royal',lampStyle:'single'}));
if(pondLampPair.every(o=>decorPlacementCheck(o,landscapeBeds,pondFurnitureGuards)==='clear')){
 for(const o of pondLampPair){objects.push(o);premiumPondFurnitureReport.ids.push(o.id);premiumPondFurnitureReport.lamps++;}
 rebuildSpatial();
}
for(const [i,[x,y]] of [[29.5,40],[32.5,40.5]].entries()){
 const o={id:'premium-pond-slate-'+i,kind:'natureRock',x,y,w:.38,h:.34,height:9,style:'slate'};
 if(decorPlacementCheck(o,landscapeBeds,pondFurnitureGuards)!=='clear')continue;
 objects.push(o);rebuildSpatial();premiumPondFurnitureReport.ids.push(o.id);premiumPondFurnitureReport.rocks++;
}
premiumPondFurnitureReport.benchAccess=objects.filter(o=>o.id.startsWith('aligned-bench-pond')&&free(o.entry.x,o.entry.y)).length;
/* 20.0.6E — Complete safe pedestrian links from the southern promenade. */
const premiumPondLinkReport={version:'20.0.6E',cells:[],benchAccess:0,connected:false};
const premiumPondLinkCells=new Set();
const pondLinkRuns=[[[22,37],[21,37],[20,37],[19,37],[19,36],[19,35],[19,34]],[[36,36],[36,35],[35,35],[35,34]]];
for(const run of pondLinkRuns){
 if(!run.every(([x,y])=>{const o={x:x+.5,y:y+.5,w:.96,h:.96};return !objects.some(p=>decorRectOverlap(o,p))&&!landscapeBeds.some(p=>decorRectOverlap(o,p))&&[.1,.5,.9].every(dx=>[.1,.5,.9].every(dy=>free(x+dx,y+dy)&&surface(x+dx,y+dy)==='grass'&&walkClass(x+dx,y+dy)==='none'));}))continue;
 for(const [x,y] of run){premiumPondLinkCells.add(pathKey(x,y));walkGrid[y*WIDTH+x]=3;clearGardenTile(x,y);premiumPondLinkReport.cells.push([x,y]);}
}
const premiumPondLinkBase=surface;
surface=function(x,y){return premiumPondLinkCells.has(pathKey(Math.floor(x),Math.floor(y)))?'cobble':premiumPondLinkBase(x,y);};
premiumPondLinkReport.benchAccess=objects.filter(o=>o.id.startsWith('aligned-bench-pond')&&free(o.entry.x,o.entry.y)).length;
const pondLinkSeen=new Set(),pondLinkQueue=[[23,37]];
while(pondLinkQueue.length){const [x,y]=pondLinkQueue.pop(),k=pathKey(x,y);if(pondLinkSeen.has(k)||x<19||x>38||y<30||y>40||!['paving','cobble'].includes(surface(x+.5,y+.5))||!free(x+.5,y+.5))continue;pondLinkSeen.add(k);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])pondLinkQueue.push([x+dx,y+dy]);}
premiumPondLinkReport.connected=premiumPondLinkReport.cells.every(([x,y])=>pondLinkSeen.has(pathKey(x,y)))&&pondLinkSeen.has(pathKey(38,37));
/* 20.0.7A — Reserve continuous terrace circulation and expose its layout for rendering. */
const premiumCafeLayoutReport={version:'20.0.7A',tables:0,seats:0,accessibleSeats:0,aisleCells:0,connected:false};
const premiumCafeAisleCells=new Set();
for(let x=1;x<13;x++)for(const y of [33,34]){
 if(surface(x+.5,y+.5)==='wood-terrace'&&[.2,.5,.8].every(dx=>[.2,.5,.8].every(dy=>free(x+dx,y+dy))))premiumCafeAisleCells.add(pathKey(x,y));
}
for(let y=31;y<=34;y++)for(const x of [10,11,12]){
 if(surface(x+.5,y+.5)==='wood-terrace'&&[.2,.5,.8].every(dx=>[.2,.5,.8].every(dy=>free(x+dx,y+dy))))premiumCafeAisleCells.add(pathKey(x,y));
}
function premiumCafeAisleAt(x,y){return premiumCafeAisleCells.has(pathKey(Math.floor(x),Math.floor(y)));}
const premiumCafeTables=objects.filter(o=>o.kind==='cafeTable'),premiumCafeSeats=objects.filter(o=>o.kind==='cafeSeat');
premiumCafeLayoutReport.tables=premiumCafeTables.length;premiumCafeLayoutReport.seats=premiumCafeSeats.length;
const cafeSeen=new Set(),cafeQueue=[[13,32]];
while(cafeQueue.length){const [x,y]=cafeQueue.pop(),k=pathKey(x,y);if(cafeSeen.has(k)||x<1||x>14||y<28||y>37||!['wood-terrace','paving'].includes(surface(x+.5,y+.5))||!free(x+.5,y+.5))continue;cafeSeen.add(k);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])cafeQueue.push([x+dx,y+dy]);}
premiumCafeLayoutReport.aisleCells=premiumCafeAisleCells.size;
premiumCafeLayoutReport.accessibleSeats=premiumCafeSeats.filter(o=>free(o.entry.x,o.entry.y)&&[...cafeSeen].some(k=>{const [x,y]=k.split(':').map(Number);return Math.hypot(x+.5-o.entry.x,y+.5-o.entry.y)<1.1;})).length;
premiumCafeLayoutReport.connected=[...premiumCafeAisleCells].every(k=>cafeSeen.has(k));
/* 20.0.8A — Give paired avenues coherent flowering canopies without moving collision footprints. */
const premiumTreeVarietyReport={version:'20.0.8A',changed:[],species:{},pairs:0};
const premiumAvenueSpecies={'4-18':'tree-cherry','4-26':'tree-wisteria','5-30':'tree-green','6-45':'tree-cherry','6-53':'tree-wisteria','8-54':'tree-green'};
for(const [station,species] of Object.entries(premiumAvenueSpecies)){
 const pair=objects.filter(o=>o.kind==='tree'&&o.id.startsWith('aligned-tree-avenue-'+station+'-'));
 if(pair.length!==2)continue;
 const scale=station==='4-18'?1.1:station==='4-26'?1.25:station==='6-45'?1.25:station==='6-53'?1.1:1.25;
 for(const o of pair){if(o.species!==species||o.visualScale!==scale)premiumTreeVarietyReport.changed.push(o.id);o.species=species;o.decorAsset=species+'-painted-v1.webp';o.visualScale=scale;o.decorWidth=155*scale;}
 premiumTreeVarietyReport.pairs++;
}
for(const o of objects.filter(o=>o.kind==='tree'))premiumTreeVarietyReport.species[o.species]=(premiumTreeVarietyReport.species[o.species]||0)+1;
/* 20.0.9A — Distinct building garden palettes and symmetric layered companion planting. */
const premiumBuildingGardenReport={version:'20.0.9A',groups:[],plants:0,skipped:[]};
const buildingGardenThemes={shop:'plant-magenta',games:'plant-violet',atelier:'plant-lavender',library:'plant-daisy',townhall:'plant-lavender','fishing-shop':'plant-iris'};
for(const [id,axis,side] of buildingGardenAxes){
 const b=objects.find(o=>o.id===id),pair=landscapeBeds.filter(o=>o.id.startsWith('facade-garden-'+id+'-'));
 if(!b||pair.length!==2)continue;
 const theme=buildingGardenThemes[id]||(id.startsWith('house')?'plant-lavender':'plant-violet');
 let accepted=null;
 for(const offset of [1.15,1.4,1.65]){
  const candidates=pair.map((p,i)=>({id:'premium-building-garden-'+id+'-'+i,kind:'flowerbed',x:p.x+(axis==='x'?side*offset:0),y:p.y+(axis==='y'?side*offset:0),w:.30,h:.30,species:theme,decorAsset:theme+'-painted-v1.webp',decorWidth:38,visualScale:.9}));
  if(candidates.every(o=>decorPlacementCheck(o,landscapeBeds,buildingGardenApproaches)==='clear')){accepted=candidates;break;}
 }
 if(!accepted){premiumBuildingGardenReport.skipped.push(id);continue;}
 landscapeBeds.push(...accepted);landscapeReport.flowerBeds+=2;premiumBuildingGardenReport.plants+=2;premiumBuildingGardenReport.groups.push({id,theme});
}
/* 20.0.9C — Find safe symmetric entrance-side planting for previously constrained homes. */
const premiumGardenEntryReport={version:'20.0.9C',groups:[],skipped:[],plants:0};
const entryGardenProtected=decorApproachPoints();
for(const id of [...premiumBuildingGardenReport.skipped,'cinema']){
 const b=objects.find(o=>o.id===id);if(!b)continue;
 let pair=null;
 for(const side of [1,-1]){
  for(const gap of [.9,1.3,1.8,2.3]){
   for(const spread of [b.w/2+.6,b.w/2+1.1,b.w/2+1.6]){
    const candidates=[-1,1].map((v,i)=>({id:'premium-building-garden-entry-'+id+'-'+i,kind:'flowerbed',x:b.x+v*spread,y:b.y+side*(b.h/2+gap),w:.3,h:.3,species:'plant-lavender',decorAsset:'plant-lavender-painted-v1.webp',decorWidth:38,visualScale:.9}));
    if(candidates.every(o=>decorPlacementCheck(o,landscapeBeds,entryGardenProtected)==='clear')){pair=candidates;break;}
   }
   if(pair)break;
  }
  if(pair)break;
 }
 if(!pair){premiumGardenEntryReport.skipped.push(id);continue;}
 landscapeBeds.push(...pair);landscapeReport.flowerBeds+=2;premiumGardenEntryReport.plants+=2;premiumGardenEntryReport.groups.push(id);
}
/* 20.0.14D — Reference-style layered planting, visual only.
   Keep all collision objects and protected access routes unchanged. */
const referenceMeadowReport={version:'20.0.14D',plants:0,rocks:0,groups:[],rejected:0,limit:144};
const meadowGuards=[...denseGuards,...decorApproachPoints()];
const meadowOriginalBeds=landscapeBeds.slice();
const meadowSpacing=(x,y,space=.84)=>!landscapeBeds.some(b=>Math.hypot(b.x-x,b.y-y)<space);
function referenceMeadowAdd(group,x,y,variant,scale){
 if(referenceMeadowReport.plants+referenceMeadowReport.rocks>=referenceMeadowReport.limit||!meadowSpacing(x,y))return false;
 const rock=variant==='rock',width=rock?.42:.38;
 const o=rock?{id:'reference-meadow-'+group+'-'+referenceMeadowReport.rocks+'-rock',kind:'natureRock',x,y,w:.42,h:.36,height:12,style:'slate'}:
 {id:'reference-meadow-'+group+'-'+referenceMeadowReport.plants,kind:'flowerbed',x,y,w:width,h:width,species:variant==='shrub-azalea'?'shrub-pink':variant==='plant-violet'?'violet':variant==='plant-daisy'?'daisies':'lavender',decorAsset:variant+'-painted-v1.webp',decorWidth:Math.round((variant==='shrub-azalea'?56:44)*scale),visualScale:scale};
 if(decorPlacementCheck(o,landscapeBeds,meadowGuards)!=='clear'){referenceMeadowReport.rejected++;return false;}
 // These are visual layers, not solid objects; preserve world collision exactly.
 landscapeBeds.push(o);
 if(rock)referenceMeadowReport.rocks++;else{referenceMeadowReport.plants++;landscapeReport.flowerBeds++;}
 return true;
}
function referenceMeadowCluster(id,x,y,angle,scale=1,rock=false){
 const before=referenceMeadowReport.plants+referenceMeadowReport.rocks;
 const dx=Math.cos(angle),dy=Math.sin(angle);
 const offsets=[[0,0,'shrub-azalea',1.13],[-.96,0,'plant-lavender',.90],[.96,0,'plant-violet',.86],[.1,.96,'plant-daisy',.72],[.1,-.96,rock?'rock':'plant-magenta',.86]];
 for(const [u,v,kind,k] of offsets)referenceMeadowAdd(id,x+dx*u-dy*v,y+dy*u+dx*v,kind,k*scale);
 const count=referenceMeadowReport.plants+referenceMeadowReport.rocks-before;
 if(count)referenceMeadowReport.groups.push({id,count});
}
// The visible central park / cafe / waterfront receives the first allocation.
// Clusters follow tree bases and building sides, never the front-door axis.
const meadowTrees=objects.filter(o=>o.kind==='tree').sort((a,b)=>Number(b.y<50)-Number(a.y<50)||a.x+a.y-b.x-b.y);
for(const tree of meadowTrees){
 const distance=Math.max(1.45,Math.max(tree.w,tree.h)/2+1.03);
 const directions=[[1,0],[-1,0],[0,1],[0,-1]];
 let best=null;
 for(const [dx,dy] of directions){
  const x=tree.x+dx*distance,y=tree.y+dy*distance,score=meadowOriginalBeds.filter(b=>Math.hypot(b.x-x,b.y-y)<2).length;
  const probe={x,y,w:.38,h:.38};
  if(!meadowSpacing(x,y)||decorPlacementCheck(probe,landscapeBeds,meadowGuards)!=='clear')continue;
  if(!best||score<best.score)best={x,y,angle:Math.atan2(dy,dx)+Math.PI/2,score};
 }
 if(best)referenceMeadowCluster('tree-'+tree.id,best.x,best.y,best.angle,1,true);
 if(referenceMeadowReport.plants+referenceMeadowReport.rocks>=68)break;
}
const meadowBuildings=objects.filter(o=>o.kind==='building').sort((a,b)=>Number(b.y<50)-Number(a.y<50)||a.x+a.y-b.x-b.y);
for(const b of meadowBuildings){
 const entry=b.entry||{x:b.x,y:b.y+b.h/2},frontX=Math.abs(entry.x-b.x)>Math.abs(entry.y-b.y);
 for(const sign of [-1,1]){
  const x=b.x+(frontX?0:sign*(b.w/2+1.05)),y=b.y+(frontX?sign*(b.h/2+1.05):0);
  referenceMeadowCluster('facade-'+b.id+'-'+sign,x,y,frontX?0:Math.PI/2,.90,false);
 }
 if(referenceMeadowReport.plants+referenceMeadowReport.rocks>=100)break;
}
// Aligned ribbons around the pond and cafe, extending existing garden beds.
for(const [id,x0,y0,x1,y1] of [['pond-north',23,23,35,23],['pond-west',20,25,20,35],['pond-south',23,39.5,35,39.5],['pond-east',36,25,36,35],['cafe-west',2,25,2,33],['cafe-south',3,35,12,35],['park-margin',3,26,14,26],['games-margin',22,10,30,10]]){
 const span=Math.hypot(x1-x0,y1-y0),angle=Math.atan2(y1-y0,x1-x0);
 for(let d=1;d<span;d+=3){
  const f=d/span;
  referenceMeadowCluster(id+'-'+d,x0+(x1-x0)*f,y0+(y1-y0)*f,angle,.95,true);
 }
}

/* 20.0.14H.2 — bounded companion blooms beside existing meadow clusters.
   Reuse placement guards; never fill a walkway or create a solid obstacle. */
{
 const anchors=landscapeBeds.filter(b=>b.kind==='flowerbed'&&b.id.startsWith('reference-meadow-')&&b.decorAsset?.startsWith('shrub-azalea'));
 let added=0;
 for(const b of anchors){
  if(added>=36)break;
  let local=0;
  for(const [dx,dy] of [[.88,.45],[-.88,-.45],[.45,-.88],[-.45,.88]]){
   if(local>=2||added>=36)break;
   const x=b.x+dx,y=b.y+dy;
   if(!meadowSpacing(x,y,.82))continue;
   const variant=local===0?'plant-lavender':'plant-magenta';
   const o={id:'reference-companion-'+b.id+'-'+local,kind:'flowerbed',x,y,w:.30,h:.30,species:'lavender',decorAsset:variant+'-painted-v1.webp',decorWidth:34,visualScale:.78};
   if(decorPlacementCheck(o,landscapeBeds,meadowGuards)!=='clear')continue;
   if(![-.20,0,.20].every(u=>[-.20,0,.20].every(v=>surface(x+u,y+v)==='grass'&&free(x+u,y+v)&&!pedestrianAt(x+u,y+v))))continue;
   landscapeBeds.push(o);landscapeReport.flowerBeds++;added++;local++;
  }
 }
}

/* 20.0.14H.3: symmetric low flower borders along building side walls.
   Keep the entry axis and existing collision map untouched. */
{
 let count=0;
 const buildings=objects.filter(o=>o.kind==='building').sort((a,b)=>a.x+a.y-b.x-b.y);
 for(const b of buildings){
  if(count>=32)break;
  const entry=b.entry||{x:b.x,y:b.y+b.h/2};
  const frontX=Math.abs(entry.x-b.x)>Math.abs(entry.y-b.y);
  const theme=buildingGardenThemes[b.id]||'plant-lavender';
  for(const side of [-1,1]){
   if(count>=32)break;
   for(const gap of [.85,1.15,1.45]){
    const pair=[-1,1].map((v,i)=>({id:'reference-side-garden-'+b.id+'-'+side+'-'+i,kind:'flowerbed',x:b.x+(frontX?v*Math.min(.8,b.w*.24):side*(b.w/2+gap)),y:b.y+(frontX?side*(b.h/2+gap):v*Math.min(.8,b.h*.24)),w:.30,h:.30,species:'lavender',decorAsset:(i===0?theme:'plant-lavender')+'-painted-v1.webp',decorWidth:36,visualScale:.82}));
    if(Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y)<.85)continue;
    if(!pair.every(o=>meadowSpacing(o.x,o.y,.85)&&decorPlacementCheck(o,landscapeBeds,meadowGuards)==='clear'&&[-.23,0,.23].every(u=>[-.23,0,.23].every(v=>surface(o.x+u,o.y+v)==='grass'&&free(o.x+u,o.y+v)&&!pedestrianAt(o.x+u,o.y+v)))))continue;
    landscapeBeds.push(...pair);landscapeReport.flowerBeds+=2;count+=2;break;
   }
  }
 }
}

/* 20.0.14H.4: low, layered pond garden accents on dry grass only. */
{
 const pond=objects.find(o=>o.id==='pond');
 if(pond){
  const guards=[...meadowGuards,...decorApproachPoints()];
  const zones=[[23,23,34,25.5],[19.5,26,22,36],[35,25,37,36],[23,38,35,40.5]];
  for(let z=0;z<zones.length;z++){
   const [x0,y0,x1,y1]=zones[z],candidates=[];
   for(let x=x0;x<=x1;x+=.5)for(let y=y0;y<=y1;y+=.5){
    const nearest=Math.min(4,...landscapeBeds.map(b=>Math.hypot(x-b.x,y-b.y)));
    if(nearest<.95||nearest>2.5)continue;
    candidates.push({x,y,score:Math.abs(nearest-1.35)});
   }
   candidates.sort((a,b)=>a.score-b.score||a.x-b.x||a.y-b.y);
   let placed=0;
   for(const {x,y} of candidates){
    if(placed>=5)break;
    const shrub=placed%3===0,variant=shrub?'shrub-azalea':placed%3===1?'plant-lavender':'plant-violet';
    const o={id:'reference-pond-border-'+z+'-'+placed,kind:'flowerbed',x,y,w:.32,h:.32,species:shrub?'shrub-pink':'lavender',decorAsset:variant+'-painted-v1.webp',decorWidth:shrub?44:34,visualScale:.85};
    if(!meadowSpacing(x,y,.95)||guards.some(q=>Math.hypot(x-q.x,y-q.y)<2.1)||decorPlacementCheck(o,landscapeBeds,guards)!=='clear')continue;
    if(![-.42,0,.42].every(u=>[-.42,0,.42].every(v=>surface(x+u,y+v)==='grass'&&free(x+u,y+v)&&!pedestrianAt(x+u,y+v)&&!pondContains(pond,x+u,y+v))))continue;
    landscapeBeds.push(o);landscapeReport.flowerBeds++;placed++;
   }
  }
 }
}

/* 20.0.14H.7: bounded infill of sparse public garden margins.
   Leave social lawns, pedestrian routes and the center of each garden open. */
{
 let total=0;
 for(const lot of landscapeBlueprint.parks){
  if(total>=24)break;
  if(lot.use==='open-social-space')continue;
  const candidates=[];
  for(let x=lot.x+.85;x<=lot.x+lot.w-.85;x+=.75)for(let y=lot.y+.85;y<=lot.y+lot.h-.85;y+=.75){
   if(Math.min(x-lot.x,lot.x+lot.w-x,y-lot.y,lot.y+lot.h-y)>1.7)continue;
   const gap=Math.min(8,...landscapeBeds.map(b=>Math.hypot(x-b.x,y-b.y)));
   if(gap<1.6||gap>4)continue;
   candidates.push({x,y,gap});
  }
  candidates.sort((a,b)=>b.gap-a.gap||a.x-b.x||a.y-b.y);
  let count=0;
  for(const {x,y} of candidates){
   if(count>=4||total>=24)break;
   const variant=['plant-lavender','plant-violet','plant-magenta'][count%3];
   const o={id:'reference-lawn-margin-'+lot.id+'-'+count,kind:'flowerbed',x,y,w:.30,h:.30,species:'lavender',decorAsset:variant+'-painted-v1.webp',decorWidth:36,visualScale:.82};
   if(!meadowSpacing(x,y,1.45)||meadowGuards.some(q=>Math.hypot(x-q.x,y-q.y)<2.1)||decorPlacementCheck(o,landscapeBeds,meadowGuards)!=='clear')continue;
   if(![-.4,0,.4].every(u=>[-.4,0,.4].every(v=>surface(x+u,y+v)==='grass'&&free(x+u,y+v)&&!pedestrianAt(x+u,y+v))))continue;
   landscapeBeds.push(o);landscapeReport.flowerBeds++;count++;total++;
  }
 }
}

/* L.2 — connected flower drifts on safe grass, clustered around existing beds.
   Preserve all paths and building approaches; bounded visual-only additions. */
{
 const anchors=landscapeBeds.filter(b=>b.id.startsWith('reference-side-garden-')||b.id.startsWith('reference-meadow-')||b.id.startsWith('reference-lawn-margin-'));
 let total=0;
 for(const b of anchors){
  if(total>=96)break;
  let placed=0;
  for(const [dx,dy] of [[.85,0],[-.85,0],[0,.85],[0,-.85],[.68,.68],[-.68,-.68]]){
   if(placed>=2||total>=96)break;
   const x=b.x+dx,y=b.y+dy;
   if(!meadowSpacing(x,y,.80)||meadowGuards.some(q=>Math.hypot(x-q.x,y-q.y)<2.1))continue;
   const variant=placed===0?'plant-lavender':'plant-magenta';
   const o={id:'reference-drift-'+b.id+'-'+placed,kind:'flowerbed',x,y,w:.30,h:.30,species:'lavender',decorAsset:variant+'-painted-v1.webp',decorWidth:40,visualScale:.90};
   if(decorPlacementCheck(o,landscapeBeds,meadowGuards)!=='clear')continue;
   if(![-.36,0,.36].every(u=>[-.36,0,.36].every(v=>surface(x+u,y+v)==='grass'&&free(x+u,y+v)&&!pedestrianAt(x+u,y+v))))continue;
   landscapeBeds.push(o);landscapeReport.flowerBeds++;placed++;total++;
  }
 }
}
/* 20.0.14D-POND.3 — extend only the lakeward deck; retain approach and cast. */
const referencePierReport={version:'20.0.14D-POND.3',applied:false};
{
 const pier=objects.find(o=>o.id==='pier'),pond=objects.find(o=>o.id==='pond');
 if(pier&&pond){
  const extension=1.2,oldX=pier.x,oldW=pier.w;
  const x=pier.x+pier.w/2;
  const waterSafe=[.15,.45,.75,1.05,1.2].every(dx=>[-.82,0,.82].every(dy=>pondContains(pond,x+dx,pier.y+dy)));
  if(waterSafe){
   pier.x+=extension/2;pier.w+=extension;rebuildSpatial();
   if(free(pier.entry.x,pier.entry.y)&&free(pier.x+pier.w/2-R-.01,pier.y)&&pondContains(pond,pier.cast.x,pier.cast.y)){
    Object.assign(referencePierReport,{applied:true,oldWidth:oldW,width:pier.w,oldX,x:pier.x,entry:{...pier.entry}});
   }else{pier.x=oldX;pier.w=oldW;rebuildSpatial();}
  }
 }
}
/* 20.0.14D-POND.5 — widen the existing southern promenade in clear, connected cells. */
const referencePromenadeReport={version:'20.0.14D-POND.5',cells:[]},referencePromenadeCells=new Set();
{
 const guards=decorApproachPoints(),pond=objects.find(o=>o.id==='pond');
 for(const [x,y] of [[21,36],[22,36],[23,36],[24,36],[32,36],[33,36],[34,36],[21,35],[22,35],[34,35]]){
  const box={x:x+.5,y:y+.5,w:1,h:1};
  if(!pond||objects.some(o=>o!==pond&&decorRectOverlap(box,o))||landscapeBeds.some(o=>decorRectOverlap(box,o))||guards.some(q=>Math.hypot(q.x-box.x,q.y-box.y)<.45))continue;
  if(![.08,.5,.92].every(dx=>[.08,.5,.92].every(dy=>surface(x+dx,y+dy)==='grass'&&free(x+dx,y+dy)&&!pedestrianAt(x+dx,y+dy)&&!pondContains(pond,x+dx,y+dy,.62))))continue;
  if(![[0,1],[0,-1],[1,0],[-1,0]].some(([dx,dy])=>pedestrianAt(x+dx+.5,y+dy+.5)))continue;
  referencePromenadeCells.add(pathKey(x,y));walkGrid[y*WIDTH+x]=3;clearGardenTile(x,y);referencePromenadeReport.cells.push([x,y]);
 }
}
const referencePromenadeBase=surface;
surface=function(x,y){return referencePromenadeCells.has(pathKey(Math.floor(x),Math.floor(y)))?'cobble':referencePromenadeBase(x,y);};
/* 20.0.14F.2 — short, genuinely solid terrace rails; preserve all aisles and entries. */
const referenceCafeRailReport={version:'20.0.14F.2',rails:[],rejected:[],planters:objects.filter(o=>o.id.startsWith('premium-terrace-planter-')).length};
{
 const guards=decorApproachPoints(),original=objects.slice();
 // Deliberate breaks at the western cross aisle, the east access and the cafe rear door.
 const sections=[['x',37.88,2.12,4.68],['x',37.88,5.84,8.88],['x',37.88,10.12,12.65],['y',1.12,31.18,32.64],['y',1.12,35.24,36.74],['y',12.86,35.05,37.55],['x',30.12,2.12,4.68]];
 for(const [i,[axis,fixed,lo,hi]] of sections.entries()){
  const mid=(lo+hi)/2,o={id:'reference-cafe-rail-'+i,kind:'cafeRailVisual',referenceRail:true,axis,fixed,lo,hi,x:axis==='x'?mid:fixed,y:axis==='x'?fixed:mid,w:axis==='x'?hi-lo:.10,h:axis==='y'?hi-lo:.10};
  const padded={...o,w:o.w+.16,h:o.h+.16};
  if(original.some(q=>decorRectOverlap(padded,q))||landscapeBeds.some(q=>decorRectOverlap(padded,q))||guards.some(q=>Math.abs(q.x-o.x)<o.w/2+R+.15&&Math.abs(q.y-o.y)<o.h/2+R+.15)){referenceCafeRailReport.rejected.push(i);continue;}
  let clear=true;
  for(let v=lo;v<=hi+.001;v+=.12){const x=axis==='x'?v:fixed,y=axis==='x'?fixed:v;if(!free(x,y)||surface(x,y)!=='wood-terrace'||pedestrianAt(x,y)||premiumCafeAisleAt(x,y)){clear=false;break;}}
  if(!clear){referenceCafeRailReport.rejected.push(i);continue;}
  objects.push(o);rebuildSpatial();
  if(guards.some(q=>!free(q.x,q.y)&&Math.abs(q.x-o.x)<o.w/2+R+.15&&Math.abs(q.y-o.y)<o.h/2+R+.15)){objects.pop();rebuildSpatial();referenceCafeRailReport.rejected.push(i);continue;}
  referenceCafeRailReport.rails.push(o.id);
 }
}
/* 20.0.14F.3 — strengthen the established cafe border, never the walking deck. */
const referenceCafeGardenReport={version:'20.0.14F.3',added:0,layered:0};
for(const b of landscapeBeds)if(b.id.startsWith('aligned-plant-cafe-border-')){b.cafeBorderBloom=true;referenceCafeGardenReport.layered++;}
for(const [i,x,y] of [[0,7,38.85],[1,7.5,38.85],[2,7,40.3],[3,11.6,40.35],[4,5.1,40.55]]){
 const b={id:'reference-cafe-bloom-'+i,kind:'flowerbed',x,y,w:.32,h:.32,species:'lavender',decorAsset:(i%2?'plant-lavender':'shrub-azalea')+'-painted-v1.webp',decorWidth:48,visualScale:.9,cafeBorderBloom:true};
 if(decorPlacementCheck(b,landscapeBeds)!=='clear'||![-.16,0,.16].every(dx=>[-.16,0,.16].every(dy=>surface(x+dx,y+dy)==='grass'&&free(x+dx,y+dy)&&!pedestrianAt(x+dx,y+dy))))continue;
 landscapeBeds.push(b);landscapeReport.flowerBeds++;referenceCafeGardenReport.added++;
}
/* Audit the actual final world, after all later decoration batches have run. */
modularFenceReport.version='19.4.4.2';
modularFenceReport.finalAccess=modularFenceReport.groups.map(group=>({id:group.id,probeClear:free(group.probe.x,group.probe.y)}));
modularFenceReport.blockedAccess=modularFenceReport.finalAccess.filter(group=>!group.probeClear).map(group=>group.id);
/* 20.0.10E — Audit final furniture placement without changing established collision geometry. */
// 20.0.10F: separate actual player-radius obstruction from optional clearance margin.
function furnitureBlocksWalk(o){
 const f=footprint(o,R);
 for(let y=Math.floor(f.y);y<Math.ceil(f.y+f.h);y++)for(let x=Math.floor(f.x);x<Math.ceil(f.x+f.w);x++){
  if(gridAt(x,y)&&rectTouch(x,y,f))return true;
 }
 return false;
}
function auditStreetFurniture(){
 const kinds=new Set(['bench','lamp','bin','cafeTable','cafeSeat']);
 const furniture=objects.filter(o=>kinds.has(o.kind)), counts={},overlaps=[],blockedEntries=[],roadFootprints=[],tightClearance=[],asymmetricCafe=[];
 for(const o of furniture){
  counts[o.kind]=(counts[o.kind]||0)+1;
  if(o.entry&&!free(o.entry.x,o.entry.y))blockedEntries.push(o.id);
  if(o.kind!=='cafeSeat'&&o.kind!=='cafeTable'){if(furnitureBlocksWalk(o))roadFootprints.push(o.id);else if(blocksWalk(o))tightClearance.push(o.id);}
  for(const p of objects){
   if(p===o||p.kind==='cafeSeat'&&p.tableId===o.id||o.kind==='cafeSeat'&&o.tableId===p.id)continue;
   if(kinds.has(p.kind)&&p.id<o.id)continue;
   if(decorRectOverlap(o,p))overlaps.push([o.id,p.id]);
  }
 }
 for(const t of furniture.filter(o=>o.kind==='cafeTable'&&o.id.startsWith('aligned-cafe-'))){
  const seats=furniture.filter(o=>o.kind==='cafeSeat'&&o.tableId===t.id);
  if(seats.length!==4||!seats.every(c=>seats.some(p=>p!==c&&Math.abs(p.x+c.x-2*t.x)<1e-6&&Math.abs(p.y+c.y-2*t.y)<1e-6)))asymmetricCafe.push(t.id);
 }
 return {version:'20.0.10F',counts,overlaps,blockedEntries,roadFootprints,tightClearance,asymmetricCafe};
}
/* 20.0.15.2 — retain only coastal benches in the final world. */
const coastalBenchReport={version:'20.0.15.2',removed:[],retained:[]};
for(let i=objects.length-1;i>=0;i--){
 const o=objects[i];
 if(o.kind!=='bench')continue;
 if(o.seatStyle==='coast'){coastalBenchReport.retained.push(o.id);continue;}
 coastalBenchReport.removed.push(o.id);objects.splice(i,1);
}
rebuildSpatial();
coastReport.benches=coastalBenchReport.retained.length;
pondPromenadeReport.benchApproaches=0;
premiumPromenadeReport.benchAccess=0;
premiumPondFurnitureReport.benchAccess=0;
premiumPondLinkReport.benchAccess=0;
socialCompositionReport.benches=0;
gardenReport.benches=0;
let streetFurnitureAudit=auditStreetFurniture();
// 20.0.14H.8: audit only the newly added reference planting after all terrain edits.
function auditReferenceLandscape(){
 const limits={'reference-companion-':36,'reference-side-garden-':32,'reference-pond-border-':20,'reference-lawn-margin-':24,'reference-drift-':96};
 const counts={},issues=[],seen=new Set();
 const selected=landscapeBeds.filter(b=>Object.keys(limits).some(prefix=>b.id.startsWith(prefix)));
 for(const b of selected){
  const key=Object.keys(limits).find(prefix=>b.id.startsWith(prefix));counts[key]=(counts[key]||0)+1;
  if(seen.has(b.id))issues.push({id:b.id,reason:'duplicate-id'});seen.add(b.id);
  const r=Math.max(b.w,b.h)/2;
  if(![-r,0,r].every(dx=>[-r,0,r].every(dy=>surface(b.x+dx,b.y+dy)==='grass'&&free(b.x+dx,b.y+dy)&&!pedestrianAt(b.x+dx,b.y+dy))))issues.push({id:b.id,reason:'final-ground-clearance'});
  if(landscapeBeds.some(other=>other!==b&&Math.hypot(other.x-b.x,other.y-b.y)<.8))issues.push({id:b.id,reason:'plant-spacing'});
 }
 for(const key of Object.keys(limits))if((counts[key]||0)>limits[key])issues.push({id:key,reason:'budget'});
 return {version:'20.0.14H.8',counts,limits,total:selected.length,issues};
}
// Painted fishing-shop front faces positive world X; keep its raster size unchanged.
const fishingShopAccessAudit=(()=>{
 const shop=objects.find(o=>o.id==='fishing-shop');
 if(!shop)return {placed:false};
 const door={...fishingShopDoor},route=[];
 for(let y=door.y;y<=33.3;y+=.25)route.push({x:door.x,y});
 // Preserve existing road tiles; mark the clear eastern frontage and its south connection.
 for(let y=Math.floor(door.y);y<=33;y++)for(const x of [57,58]){
  if(!landTile(x,y)||roadAt(x+.5,y+.5)||!free(x+.5,y+.5))continue;
  fishingShopPaving.add(pathKey(x,y));clearGardenTile(x,y);walkGrid[y*WIDTH+x]=3;
 }
 fishingShopReport.approachTiles=fishingShopPaving.size;
 return {placed:true,door,doorFree:free(door.x,door.y),routeBlocked:route.filter(p=>!free(p.x,p.y)),bodyBlocked:!free(shop.x,shop.y)};
})();
/* 20.0.15.3 — final sidewalk continuity and surface reconciliation.
   Run after every terrain override; preserve water, terraces, doors and planted beds. */
const sidewalkRepairReport={version:'20.0.15.3',restored:[],textures:[],protected:[],scanned:0};
const sidewalkRepairCells=new Set(),sidewalkRepairBase=surface;
{
 const directions=[[1,0],[-1,0],[0,1],[0,-1]];
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  const type=gridAt(x,y),adjacent=mainRoadNeighbor(x,y);
  if(type!==2&&!adjacent)continue;
  sidewalkRepairReport.scanned++;
  if(type===1)continue;
  const k=pathKey(x,y),s=sidewalkRepairBase(x+.5,y+.5);
  if(!landTile(x,y)||beachTile(x,y)||reservedTile(x,y)||s==='wood-terrace'||s==='pond-water'||s==='pond-shore'){
   sidewalkRepairReport.protected.push([x,y]);continue;
  }
  if(type===2){
   if(s!=='cobble'){sidewalkRepairCells.add(k);sidewalkRepairReport.textures.push([x,y]);}
   continue;
  }
  if(type!==0||s!=='grass'||!adjacent||!directions.some(([dx,dy])=>gridAt(x+dx,y+dy)===2))continue;
  const box={x:x+.5,y:y+.5,w:1,h:1};
  if(objects.some(o=>decorRectOverlap(box,o))||landscapeBeds.some(o=>decorRectOverlap(box,o))||
     ![.08,.5,.92].every(dx=>[.08,.5,.92].every(dy=>free(x+dx,y+dy)&&sidewalkRepairBase(x+dx,y+dy)==='grass'))) {
   sidewalkRepairReport.protected.push([x,y]);continue;
  }
  sidewalkRepairReport.restored.push([x,y]);sidewalkRepairCells.add(k);
 }
 for(const [x,y] of sidewalkRepairReport.restored){walkGrid[y*WIDTH+x]=2;clearGardenTile(x,y);}
 for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
 gardenReport.paths=gardenPaths.length;
}
surface=function(x,y){return sidewalkRepairCells.has(pathKey(Math.floor(x),Math.floor(y)))?'cobble':sidewalkRepairBase(x,y);};
/* 20.0.15.3B — reconcile planned road geometry and continuous curbs on all streets. */
const roadGeometryReport={version:'20.0.15.3B',roadCells:[],curbCells:[],protected:[],orphanCurbs:[]};
const geometrySurfaceBase=surface,geometryMaterials=new Map();
{
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 const planned=(x,y)=>roads.some(r=>inRect(x+.5,y+.5,r));
 const safe=(x,y)=>{
  if(!landTile(x,y)||beachTile(x,y)||reservedTile(x,y))return false;
  const s=geometrySurfaceBase(x+.5,y+.5);
  if(!['grass','paving','cobble','park-path'].includes(s))return false;
  const box={x:x+.5,y:y+.5,w:1,h:1};
  return !objects.some(o=>!o.backgroundVisual&&decorRectOverlap(box,o))&&!landscapeBeds.some(o=>decorRectOverlap(box,o))&&
   [.12,.5,.88].every(dx=>[.12,.5,.88].every(dy=>free(x+dx,y+dy)));
 };
 const set=(x,y,type,material)=>{walkGrid[y*WIDTH+x]=type;geometryMaterials.set(pathKey(x,y),material);clearGardenTile(x,y);};
 // Restore missing planned carriageway cells, including road ends and intersections.
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  if(!planned(x,y)||gridAt(x,y)===1)continue;
  if(!safe(x,y)){roadGeometryReport.protected.push([x,y]);continue;}
  set(x,y,1,'paving');roadGeometryReport.roadCells.push([x,y]);
 }
 // Derive the curb from the final carriageway, including local streets and end caps.
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  const type=gridAt(x,y);
  if(type===1||!dirs.some(([dx,dy])=>gridAt(x+dx,y+dy)===1&&planned(x+dx,y+dy)))continue;
  if(!safe(x,y)){roadGeometryReport.protected.push([x,y]);continue;}
  if(type===2&&geometrySurfaceBase(x+.5,y+.5)==='cobble')continue;
  set(x,y,2,'cobble');roadGeometryReport.curbCells.push([x,y]);
 }
 // Report detached curb fragments rather than deleting potentially intentional paths.
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++)if(gridAt(x,y)===2&&!dirs.some(([dx,dy])=>gridAt(x+dx,y+dy)===1))roadGeometryReport.orphanCurbs.push([x,y]);
 for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
 gardenReport.paths=gardenPaths.length;
}
surface=function(x,y){return geometryMaterials.get(pathKey(Math.floor(x),Math.floor(y)))||geometrySurfaceBase(x,y);};
/* 20.0.16.7C — close paved gaps at cafe frontage, traffic islands and waterfront. */
const pavingContinuityReport={version:'20.0.16.7C',cafe:[],island:[],coast:[],protected:[]};
const continuityBase=surface,continuityMaterials=new Map();
{
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 const safe=(x,y)=>{
  if(!landTile(x,y)||beachTile(x,y)||reservedTile(x,y))return false;
  if(!['grass','paving','cobble','park-path'].includes(continuityBase(x+.5,y+.5)))return false;
  const box={x:x+.5,y:y+.5,w:1,h:1};
  if(objects.some(o=>['building','water','pier','tree','cafeTable','cafeSeat'].includes(o.kind)&&decorRectOverlap(box,o)))return false;
  return !landscapeBeds.some(o=>decorRectOverlap(box,o))&&free(x+.5,y+.5);
 };
 const set=(x,y,region,type=2)=>{
  if(!safe(x,y)){pavingContinuityReport.protected.push([x,y,region]);return;}
  walkGrid[y*WIDTH+x]=type;continuityMaterials.set(pathKey(x,y),'cobble');clearGardenTile(x,y);
  pavingContinuityReport[region].push([x,y]);
 };
 // Existing two-cell cafe approach plus its missing parallel connection.
 for(const y of [28,29,30,31,32])for(const x of [11,12,13,14]){
  const k=pathKey(x,y),s=continuityBase(x+.5,y+.5);
  if(gridAt(x,y)===1||expandedCafeCells.has(k)||s==='wood-terrace')continue;
  if(cafeEntranceCells.has(k)||((x===13||x===14)&&(y===30||y===31||y===32)))set(x,y,'cafe',3);
 }
 // Repair one-cell interruptions on a sidewalk perimeter; don't pave entire green islands.
 const candidates=[];
 for(let y=1;y<HEIGHT-1;y++)for(let x=1;x<WIDTH-1;x++){
  if(gridAt(x,y)!==0||continuityBase(x+.5,y+.5)!=='grass')continue;
  const n=dirs.map(([dx,dy])=>gridAt(x+dx,y+dy));
  const aligned=(n[0]===2&&n[1]===2)||(n[2]===2&&n[3]===2);
  const corner=n.filter(v=>v===2).length>=2&&n.includes(1);
  if((aligned&&n.includes(1))||corner)candidates.push([x,y]);
 }
 for(const [x,y] of candidates)set(x,y,'island');
 // Normalize all land-side promenade cells to the same stone material.
 for(let y=32;y<HEIGHT;y++)for(let x=Math.max(0,Math.floor(shoreX(y+.5)-7));x<shoreX(y+.5)-3;x++){
  const s=continuityBase(x+.5,y+.5);
  if(!['grass','paving','cobble','park-path'].includes(s))continue;
  if(gridAt(x,y)===1&&s==='paving')continue; // existing promenade road is rendered as stone
  if(gridAt(x,y)===2&&s==='cobble')continue;
  set(x,y,'coast');
 }
 for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
 gardenReport.paths=gardenPaths.length;
}
surface=function(x,y){return continuityMaterials.get(pathKey(Math.floor(x),Math.floor(y)))||continuityBase(x,y);};
/* 20.0.17.1 — compact the southern city and relocate cinema to a connected plot. */
const compactCityReport={version:'20.0.17.1',applied:false,oldCinema:{x:cinemaSite.x,y:cinemaSite.y},removed:0};
let playableHeight=HEIGHT;
{
 const cinema=cinemaSite,old={x:cinema.x,y:cinema.y};
 // Preserve every other building; the new southern boundary is just beyond the 92nd avenue.
 const limit=112;
 const otherBuildings=objects.filter(o=>o.kind==='building'&&o!==cinema);
 const candidates=[];
 for(let y=24;y<=85;y+=.5)for(let x=7;x<=62;x+=.5){
  const f=rect(x-5-.35,y-4-.35,10.7,8.7);
  if(f.x<1||f.y<1||f.y+f.h+3>=limit||!landTile(Math.floor(f.x+f.w),Math.floor(f.y)))continue;
  if(otherBuildings.some(o=>intersects(f,footprint(o,.6)))||objects.some(o=>o!==cinema&&['water','pier','fountain','waterfall','gazebo'].includes(o.kind)&&intersects(f,footprint(o,.8))))continue;
  let valid=true;
  for(let yy=Math.floor(f.y);yy<Math.ceil(f.y+f.h)&&valid;yy++)for(let xx=Math.floor(f.x);xx<Math.ceil(f.x+f.w);xx++){
   if(!landTile(xx,yy)||beachTile(xx,yy)||gridAt(xx,yy)||surface(xx+.5,yy+.5)!=='grass'){valid=false;break;}
  }
  if(!valid)continue;
  let distance=0;
  for(let d=1;d<=8;d++){if(roadAt(x,y+4+d)){distance=d;break;}if(!free(x,y+4+d))break;}
  if(!distance)continue;
  candidates.push({x,y,distance,score:Math.hypot(x-32,y-53)+distance*2});
 }
 candidates.sort((a,b)=>a.score-b.score);
 const site=candidates.find(q=>!intersects(rect(q.x-5.7,q.y-4.7,11.4,9.4),rect(1,71,37,22)))||{x:old.x,y:old.y,distance:0,preserved:true};
 if(site&&otherBuildings.every(o=>o.y+o.h/2<limit)){
  if(!site.preserved)cinemaPaving.clear();
  Object.assign(cinema,{x:site.x,y:site.y});
  const body=footprint(cinema,.7);
  for(let i=objects.length-1;i>=0;i--){const o=objects[i];if(o===cinema)continue;
   if(o.y>=limit||(['tree','flowerbed','lamp','sign','planter','natureRock'].includes(o.kind)&&intersects(body,footprint(o,.2)))){objects.splice(i,1);compactCityReport.removed++;}
  }
  for(let i=landscapeBeds.length-1;i>=0;i--){const o=landscapeBeds[i];if(o.y>=limit||intersects(body,footprint(o,.2)))landscapeBeds.splice(i,1);}
  rebuildSpatial();
  if(!site.preserved)for(let y=Math.floor(site.y+4);y<=Math.floor(site.y+4+site.distance);y++)for(let x=Math.floor(site.x)-1;x<=Math.floor(site.x)+1;x++){
   if(gridAt(x,y)===1||!free(x+.5,y+.5))continue;
   cinemaPaving.add(pathKey(x,y));walkGrid[y*WIDTH+x]=3;clearGardenTile(x,y);
  }
  for(let y=limit;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){walkGrid[y*WIDTH+x]=0;clearGardenTile(x,y);}
  for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
  for(const exit of plannedExits)if(exit.y>=limit)exit.y=limit-1;
  playableHeight=limit;
  const baseFree=free,baseSurface=surface;
  free=function(x,y){return y<=playableHeight-R&&baseFree(x,y);};
  surface=function(x,y){if(y>=playableHeight)return isSea(x,y)?'pond-water':'grass';if(cinemaPaving.has(pathKey(Math.floor(x),Math.floor(y))))return 'paving';return baseSurface(x,y);};
  Object.assign(compactCityReport,{applied:true,newCinema:{x:site.x,y:site.y},playableHeight,oldHeight:HEIGHT});
 }
}
/* 20.0.17.2 — finish the shortened southern avenue without altering retained landmarks. */
const compactStreetReport={version:'20.0.17.2',applied:compactCityReport.applied,closed:[],protected:[]};
if(compactCityReport.applied){
 const base=surface,ends=new Set(),y=playableHeight-1;
 for(let x=1;x<WIDTH-1;x++){
  if(gridAt(x,y)!==0||gridAt(x,y-1)!==1||!landTile(x,y)||beachTile(x,y))continue;
  const box={x:x+.5,y:y+.5,w:1,h:1};
  if(objects.some(o=>decorRectOverlap(box,o))||landscapeBeds.some(o=>decorRectOverlap(box,o))||!free(x+.5,y+.5)){
   compactStreetReport.protected.push([x,y]);continue;
  }
  walkGrid[y*WIDTH+x]=2;ends.add(pathKey(x,y));clearGardenTile(x,y);compactStreetReport.closed.push([x,y]);
 }
 surface=function(x,y){return ends.has(pathKey(Math.floor(x),Math.floor(y)))?'cobble':base(x,y);};
 // Discard obsolete southern route definitions; clip remaining roads to the new boundary.
 for(let i=roads.length-1;i>=0;i--){
  const road=roads[i];if(road.y>=playableHeight){roads.splice(i,1);continue;}
  road.h=Math.min(road.h,playableHeight-road.y);
 }
 for(let i=footpaths.length-1;i>=0;i--){
  const path=footpaths[i];if(path.y>=playableHeight){footpaths.splice(i,1);continue;}
  path.h=Math.min(path.h,playableHeight-path.y);
 }
 for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
 gardenReport.paths=gardenPaths.length;
}
/* 20.0.15.4R — undo misplaced playable-parcel planting; original landscape remains intact. */
const backgroundLandscapeReport={version:'20.0.15.4R',trees:0,beds:0,regions:{}};
/* 20.0.15.4N.1 — distinguish actual movement boundaries from empty playable land.
   Only exterior land is eligible for the decorative backdrop. Never use blocked
   building footprints, inland grass, reserved plots, water, or the fishing decks. */
function backgroundExteriorAt(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 if(x>=0&&y>=0&&x<WIDTH&&y<playableHeight)return false;
 if(isSea(x,y)||free(x,y))return false;
 return x>=-24&&y>=-24&&x<WIDTH+24&&y<HEIGHT+24;
}
const backgroundBoundaryReport=(()=>{
 const edges={north:[],west:[],south:[],east:[]};
 for(let x=1;x<WIDTH;x+=2){
  if(backgroundExteriorAt(x,-3)&&!isSea(x,1))edges.north.push({x,y:-3});
  if(backgroundExteriorAt(x,playableHeight+3)&&!isSea(x,playableHeight-1))edges.south.push({x,y:playableHeight+3});
 }
 for(let y=1;y<playableHeight;y+=2){
  if(backgroundExteriorAt(-3,y)&&!isSea(1,y))edges.west.push({x:-3,y});
  if(backgroundExteriorAt(WIDTH+3,y))edges.east.push({x:WIDTH+3,y});
 }
 return {version:'20.0.15.4N.1',edges,eligible:Object.values(edges).reduce((n,a)=>n+a.length,0),interiorEligible:false};
})();
/* 20.0.16.1 — layered exterior woodland, with staggered canopy and understory. */
{
 const palette=['tree-wisteria','tree-cherry','tree-green','tree-maple','tree-cherry','tree-wisteria'];
 const plants=['plant-lavender','shrub-azalea','plant-magenta'];
 const occupied=new Map(),step=2.6;
 const safe=(x,y,r)=>[-r,0,r].every(dx=>[-r,0,r].every(dy=>backgroundExteriorAt(x+dx,y+dy)));
 function spacing(x,y){const i=Math.floor(x/step),j=Math.floor(y/step);for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){const q=occupied.get(u+':'+v);if(q&&Math.hypot(x-q.x,y-q.y)<2.3)return false;}return true;}
 for(const [edge,points] of Object.entries(backgroundBoundaryReport.edges)){
  let count=0;
  for(let row=0;row<7;row++)for(let i=0;i<points.length;i++){
   const q=points[i],seed=(i*37+row*53+edge.charCodeAt(0)*13)%101;
   const depth=1.7+row*2.8+(seed%5-2)*.15,along=(row%2)*1.0+(seed%7-3)*.14;
   const x=edge==='west'?-depth:edge==='east'?WIDTH+depth:q.x+along;
   const y=edge==='north'?-depth:edge==='south'?playableHeight+depth:q.y+along;
   if(!safe(x,y,.65)||!spacing(x,y))continue;
   const id='exterior-'+edge+'-'+row+'-'+i,species=palette[(i+row*3+seed)%palette.length],scale=.92+(seed%7)*.085+row*.025;
   const tree={id,kind:'tree',x,y,w:.7,h:.7,species,visualScale:scale,decorAsset:species+'-painted-v1.webp',decorWidth:155*scale,backgroundVisual:true};
   objects.push(tree);occupied.set(Math.floor(x/step)+':'+Math.floor(y/step),tree);count++;backgroundLandscapeReport.trees++;
   if(row<3&&seed%2===0){
    const bx=x+.8,by=y+.65;if(!safe(bx,by,.25))continue;
    if(seed%5===0){objects.push({id:id+'-rock',kind:'natureRock',x:bx,y:by,w:.64,h:.55,height:18,style:'slate',backgroundVisual:true});continue;}
    landscapeBeds.push({id:id+'-plant',kind:'flowerbed',x:bx,y:by,w:.3,h:.3,species:'lavender',visualScale:.85,decorAsset:plants[seed%plants.length]+'-painted-v1.webp',decorWidth:42,backgroundVisual:true});backgroundLandscapeReport.beds++;
   }
  }
  backgroundLandscapeReport.regions[edge]=count;
 }
 backgroundLandscapeReport.version='20.0.16.1';
 rebuildSpatial();
}
/* 20.0.16.6 — connect exterior forest strips across dry corner quadrants. */
{
 const step=2.25,occupied=new Map();
 const key=(x,y)=>Math.floor(x/step)+':'+Math.floor(y/step);
 function mark(o){const k=key(o.x,o.y),a=occupied.get(k)||[];a.push(o);occupied.set(k,a);}
 for(const o of objects)if(o.backgroundVisual&&o.kind==='tree')mark(o);
 const clear=(x,y,r)=>[-r,0,r].every(dx=>[-r,0,r].every(dy=>backgroundExteriorAt(x+dx,y+dy)));
 function spaced(x,y){
  const i=Math.floor(x/step),j=Math.floor(y/step);
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)
   if((occupied.get(u+':'+v)||[]).some(o=>Math.hypot(o.x-x,o.y-y)<2.05))return false;
  return true;
 }
 const palette=['tree-cherry','tree-wisteria','tree-maple','tree-green','tree-wisteria','tree-cherry'];
 const plants=['plant-lavender','shrub-azalea','plant-magenta'];
 for(const [name,sx,sy] of [['nw',-1,-1],['sw',-1,1],['ne',1,-1],['se',1,1]]){
  let count=0;
  for(let row=0;row<10;row++)for(let col=0;col<10;col++){
   const seed=(row*71+col*37+name.charCodeAt(0)*13+name.charCodeAt(1)*17)%997;
   const dx=1.3+col*2.25+(row%2)*.6+(seed%5-2)*.12;
   const dy=1.3+row*2.25+(seed%7-3)*.09;
   const x=(sx<0?0:WIDTH)+sx*dx,y=(sy<0?0:playableHeight)+sy*dy;
   if(!clear(x,y,.65)||!spaced(x,y))continue;
   const species=palette[seed%palette.length],scale=1.0+(seed%7)*.085,id='corner-'+name+'-'+row+'-'+col;
   const o={id,kind:'tree',x,y,w:.7,h:.7,species,visualScale:scale,decorAsset:species+'-painted-v1.webp',decorWidth:155*scale,backgroundVisual:true};
   objects.push(o);mark(o);count++;backgroundLandscapeReport.trees++;
   if(seed%3===0&&clear(x+.85,y+.55,.25)){
    if(seed%9===0)objects.push({id:id+'-rock',kind:'natureRock',x:x+.85,y:y+.55,w:.64,h:.55,height:18,style:'slate',backgroundVisual:true});
    else{landscapeBeds.push({id:id+'-plant',kind:'flowerbed',x:x+.85,y:y+.55,w:.3,h:.3,species:'lavender',visualScale:.85,decorAsset:plants[seed%plants.length]+'-painted-v1.webp',decorWidth:42,backgroundVisual:true});backgroundLandscapeReport.beds++;}
   }
  }
  backgroundLandscapeReport.regions['corner-'+name]=count;
 }
 backgroundLandscapeReport.version='20.0.16.6';
 rebuildSpatial();
}
/* 20.0.17.4 — close the compact city's new forest transition on dry land. */
const compactForestReport={version:'20.0.17.4',applied:compactCityReport.applied,trees:0,beds:0};
if(compactCityReport.applied){
 const step=2.4,buckets=new Map();
 function mark(o){const k=Math.floor(o.x/step)+':'+Math.floor(o.y/step),list=buckets.get(k)||[];list.push(o);buckets.set(k,list);}
 for(const o of objects)if(o.backgroundVisual&&o.kind==='tree')mark(o);
 const safe=(x,y,r)=>[-r,0,r].every(dx=>[-r,0,r].every(dy=>backgroundExteriorAt(x+dx,y+dy)));
 function spaced(x,y){const i=Math.floor(x/step),j=Math.floor(y/step);for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)if((buckets.get(u+':'+v)||[]).some(o=>Math.hypot(o.x-x,o.y-y)<2.2))return false;return true;}
 const palette=['tree-wisteria','tree-cherry','tree-maple','tree-green'];
 for(let row=0;row<12;row++)for(let col=0;col<Math.ceil(WIDTH/step);col++){
  const seed=(row*71+col*37+19)%997;
  const x=1.2+col*step+(row%2)*.9+(seed%5-2)*.12,y=playableHeight+1.25+row*step+(seed%7-3)*.09;
  if(!safe(x,y,.65)||!spaced(x,y))continue;
  const species=palette[(seed+row)%palette.length],scale=.92+(seed%7)*.085,id='compact-forest-'+row+'-'+col;
  const tree={id,kind:'tree',x,y,w:.7,h:.7,species,visualScale:scale,decorAsset:species+'-painted-v1.webp',decorWidth:155*scale,backgroundVisual:true};
  objects.push(tree);mark(tree);compactForestReport.trees++;backgroundLandscapeReport.trees++;
  if(row<4&&seed%3===0&&safe(x+.85,y+.55,.25)){
   const plant=['plant-lavender','shrub-azalea','plant-magenta'][Math.floor(seed/3)%3];
   landscapeBeds.push({id:id+'-plant',kind:'flowerbed',x:x+.85,y:y+.55,w:.3,h:.3,species:'lavender',visualScale:.85,decorAsset:plant+'-painted-v1.webp',decorWidth:42,backgroundVisual:true});
   compactForestReport.beds++;backgroundLandscapeReport.beds++;
  }
 }
 backgroundLandscapeReport.regions.compactSouth=compactForestReport.trees;
 backgroundLandscapeReport.version='20.0.17.4';
 rebuildSpatial();
}
/* 20.0.18.2 — remove redundant southern garden fences and twin ornamental fountains. */
const southernDecorCleanup={version:'20.0.18.2',removed:[]};
{
 for(let i=objects.length-1;i>=0;i--){
  const o=objects[i];
  if(!o.id.startsWith('aligned-fence-')&&!['aligned-fountain-west','aligned-fountain-east'].includes(o.id))continue;
  southernDecorCleanup.removed.push(o.id);objects.splice(i,1);
 }
 const removed=new Set(southernDecorCleanup.removed);
 for(let i=alignedDecorReport.groups.length-1;i>=0;i--){
  const group=alignedDecorReport.groups[i];
  group.ids=group.ids.filter(id=>!removed.has(id));
  if(!group.ids.length)alignedDecorReport.groups.splice(i,1);
 }
 rebuildSpatial();
}
/* 20.0.19.1 — retain purposeful route lighting, remove isolated lawn lamps. */
const neighborhoodLampReport={version:'20.0.19.1',before:objects.filter(o=>o.kind==='lamp').length,removed:[],retained:0};
{
 const lamps=objects.filter(o=>o.kind==='lamp'),keep=new Set();
 const routes=lamp=>{
  let nearest=Infinity;
  for(let y=Math.floor(lamp.y)-4;y<=Math.floor(lamp.y)+4;y++)for(let x=Math.floor(lamp.x)-4;x<=Math.floor(lamp.x)+4;x++){
   if(!gridAt(x,y))continue;
   nearest=Math.min(nearest,Math.hypot(x+.5-lamp.x,y+.5-lamp.y));
  }
  return nearest;
 };
 const important=lamp=>/pond|cafe|coast|pier|harbor/i.test(lamp.id)||objects.some(o=>o.kind==='building'&&o.entry&&Math.hypot(o.entry.x-lamp.x,o.entry.y-lamp.y)<3);
 const ranked=lamps.map(o=>({o,d:routes(o),protected:important(o)})).sort((a,b)=>Number(b.protected)-Number(a.protected)||a.d-b.d||a.o.id.localeCompare(b.o.id));
 for(const {o,d,protected:essential} of ranked){
  if(essential){keep.add(o);continue;}
  if(d>2.4)continue;
  if([...keep].some(q=>Math.hypot(q.x-o.x,q.y-o.y)<3.5))continue;
  keep.add(o);
 }
 for(let i=objects.length-1;i>=0;i--){
  const o=objects[i];if(o.kind!=='lamp'||keep.has(o))continue;
  neighborhoodLampReport.removed.push(o.id);objects.splice(i,1);
 }
 neighborhoodLampReport.retained=keep.size;
 rebuildSpatial();
}
/* 20.0.19.2 — plan compact residential lots along existing streets. */
const neighborhoodParcelReport={version:'20.0.19.2',lots:[],rejected:[],target:8};
{
 const districts=[{id:'west',x:2,y:71,w:12,h:20,axis:'x',direction:1},{id:'east',x:20,y:71,w:17,h:20,axis:'x',direction:-1}];
 const hard=objects.filter(o=>!o.backgroundVisual&&!['tree','flowerbed','natureRock','planter','gardenFenceRail','gardenFencePost'].includes(o.kind));
 const doors=objects.flatMap(o=>o.entry?[o.entry]:[]);
 const lots=neighborhoodParcelReport.lots;
 for(const d of districts){
  const candidates=[];
  for(let y=d.y+4;y<=Math.min(d.y+d.h-4,playableHeight-5);y+=1)for(let x=d.x+4;x<=d.x+d.w-4;x+=1){
   const w=4.5,h=5.5,body={x,y,w,h},envelope=footprint(body,.8);
   if(hard.some(o=>intersects(envelope,footprint(o,.65)))||doors.some(p=>inRect(p.x,p.y,envelope)))continue;
   let valid=true;
   for(let yy=Math.floor(envelope.y);yy<Math.ceil(envelope.y+envelope.h)&&valid;yy++)for(let xx=Math.floor(envelope.x);xx<Math.ceil(envelope.x+envelope.w);xx++){
    if(!landTile(xx,yy)||beachTile(xx,yy)||gridAt(xx,yy)||surface(xx+.5,yy+.5)!=='grass'){valid=false;break;}
   }
   if(!valid)continue;
   for(const [dx,dy,facing] of [[1,0,'east'],[0,1,'south']]){
    const edge=dx?w/2:h/2;let route=null;
    const entrance={x:x+dx*(edge+.65),y:y+dy*(edge+.65)};
    for(let k=1;k<=7;k++){
     const px=x+dx*(edge+k),py=y+dy*(edge+k);
     if(px<1||py<1||py>=playableHeight-1||isSea(px,py))break;
     if(hard.some(o=>inside(px,py,o,.45)))break;
     if(pedestrianAt(px,py)){route={x:px,y:py};break;}
    }
    if(!route)continue;
    const corridor={x:(entrance.x+route.x)/2,y:(entrance.y+route.y)/2,w:Math.abs(entrance.x-route.x)+1.5,h:Math.abs(entrance.y-route.y)+1.5};
    if(hard.some(o=>intersects(footprint(corridor),footprint(o,.15))))continue;
    candidates.push({x,y,w,h,facing,entrance,route,corridor,envelope,score:Math.hypot(route.x-entrance.x,route.y-entrance.y)+Math.abs(y-(d.y+10))*.035+(dx===d.direction?0:.35)});
   }
  }
  candidates.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
  let count=0;
  for(const p of candidates){
   if(count>=4)break;
   if(lots.some(q=>intersects(p.envelope,q.envelope)||intersects(p.envelope,footprint(q.corridor))||intersects(q.envelope,footprint(p.corridor))))continue;
   lots.push({...p,id:'neighborhood-'+d.id+'-'+(++count),district:d.id});
  }
  if(count<4)neighborhoodParcelReport.rejected.push({district:d.id,unfilled:4-count});
 }
}
/* 20.0.19.3 — instantiate planned residential houses using four-direction facades. */
const neighborhoodHouseReport={version:'20.0.19.3',placed:[],skipped:[],removedDecor:[]};
{
 const removable=new Set(['tree','flowerbed','natureRock','planter','gardenFenceRail','gardenFencePost']);
 for(const lot of neighborhoodParcelReport.lots){
  const house={id:lot.id,kind:'building',style:'house',x:lot.x,y:lot.y,w:lot.w,h:lot.h,facing:lot.facing};
  const body=footprint(house,.35),corridor=footprint(lot.corridor);
  const overlapsLot=o=>intersects(body,footprint(o,.15))||intersects(corridor,footprint(o,.15));
  if(objects.some(o=>!o.backgroundVisual&&!removable.has(o.kind)&&overlapsLot(o))){neighborhoodHouseReport.skipped.push(lot.id);continue;}
  for(let i=objects.length-1;i>=0;i--){const o=objects[i];if(removable.has(o.kind)&&!o.backgroundVisual&&overlapsLot(o)){neighborhoodHouseReport.removedDecor.push(o.id);objects.splice(i,1);}}
  for(let i=landscapeBeds.length-1;i>=0;i--){const o=landscapeBeds[i];if(!o.backgroundVisual&&overlapsLot(o)){neighborhoodHouseReport.removedDecor.push(o.id);landscapeBeds.splice(i,1);}}
  objects.push(house);rebuildSpatial();
  const front=frontage(house,lot.facing);
  if(!front){objects.splice(objects.indexOf(house),1);rebuildSpatial();neighborhoodHouseReport.skipped.push(lot.id);continue;}
  const parcel={id:'lot-'+house.id,buildingId:house.id,district:'south-gardens',use:'residential',status:'occupied',...footprint(house,.1),front};
  addParcel(parcel);
  protectedApproaches.push(...front.approach);
  doorwayViews.push(project(front.door.x,front.door.y));
  neighborhoodHouseReport.placed.push({id:house.id,x:house.x,y:house.y,facing:house.facing});
 }
}
/* 20.0.19.4 — connect residential thresholds to existing pedestrian network. */
const neighborhoodPathReport={version:'20.0.19.4',connected:[],tiles:[],protected:[]};
const neighborhoodPathBase=surface,neighborhoodPathCells=new Set();
{
 for(const placed of neighborhoodHouseReport.placed){
  const house=objects.find(o=>o.id===placed.id),front=parcelForBuilding(placed.id)?.front;
  if(!house||!front)continue;
  const [dx,dy]=facingVectors[front.facing];
  const cells=new Map();
  for(const p of front.approach)for(const offset of [-.35,0,.35]){
   const x=Math.floor(p.x-dy*offset),y=Math.floor(p.y+dx*offset);
   cells.set(pathKey(x,y),[x,y]);
  }
  for(const [key,[x,y]] of cells){
   if(gridAt(x,y)===1||gridAt(x,y)===2)continue;
   const s=neighborhoodPathBase(x+.5,y+.5);
   if(y>=playableHeight||!landTile(x,y)||beachTile(x,y)||!['grass','paving','cobble','park-path'].includes(s)||!free(x+.5,y+.5)){
    neighborhoodPathReport.protected.push({id:house.id,x,y});continue;
   }
   walkGrid[y*WIDTH+x]=3;clearGardenTile(x,y);neighborhoodPathCells.add(key);neighborhoodPathReport.tiles.push({id:house.id,x,y});
  }
  if(front.approach.every(p=>free(p.x,p.y)))neighborhoodPathReport.connected.push(house.id);
 }
 for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
 gardenReport.paths=gardenPaths.length;
}
surface=function(x,y){return neighborhoodPathCells.has(pathKey(Math.floor(x),Math.floor(y)))?'cobble':neighborhoodPathBase(x,y);};
/* 20.0.19.5 — residential garden planting with clear pedestrian entrances. */
const neighborhoodGardenReport={version:'20.0.19.5',trees:[],beds:[],skipped:[]};
{
 const occupied=[...objects,...landscapeBeds].filter(o=>!o.backgroundVisual);
 const safe=(o,pad)=>{
  const f=footprint(o,pad);
  if(f.x<.5||f.y<.5||f.x+f.w>WIDTH-.5||f.y+f.h>playableHeight-.5)return false;
  if(occupied.some(q=>intersects(f,footprint(q,q.kind==='building'?.35:.12))))return false;
  if(protectedApproaches.some(p=>inside(p.x,p.y,o,R+.55)))return false;
  for(let y=Math.floor(f.y);y<Math.ceil(f.y+f.h);y++)for(let x=Math.floor(f.x);x<Math.ceil(f.x+f.w);x++){
   if(!landTile(x,y)||beachTile(x,y)||gridAt(x,y)||surface(x+.5,y+.5)!=='grass')return false;
  }
  return true;
 };
 for(const [i,placed] of neighborhoodHouseReport.placed.entries()){
  const h=objects.find(o=>o.id===placed.id),front=parcelForBuilding(placed.id)?.front;
  if(!h||!front)continue;
  const [dx,dy]=facingVectors[front.facing],side=dx?h.h/2:h.w/2,depth=dx?h.w/2:h.h/2;
  const pos=(s,d)=>({x:h.x-dy*s+dx*d,y:h.y+dx*s+dy*d});
  for(const [j,sign] of [-1,1].entries()){
   const species=['tree-wisteria','tree-cherry','tree-maple'][(i+j)%3],scale=j===0?.91:1.05;
   let planted=false;
   for(const [s,d] of [[sign*(side+1.55),-depth*.35],[sign*(side+1.65),0],[sign*(side+.9),-depth-1.4]]){
    const o={id:h.id+'-garden-tree-'+j,kind:'tree',...pos(s,d),w:.7,h:.7,species,visualScale:scale,decorAsset:species+'-painted-v1.webp',decorWidth:155*scale,group:h.id+'-garden'};
    if(!safe(o,.28)||!treeClearsDoorways(o)||occupied.some(q=>q.kind==='tree'&&Math.hypot(q.x-o.x,q.y-o.y)<2.2))continue;
    objects.push(o);occupied.push(o);neighborhoodGardenReport.trees.push(o.id);planted=true;break;
   }
   if(!planted)neighborhoodGardenReport.skipped.push(h.id+'-tree-'+j);
   for(let k=0;k<3;k++){
    const asset=['plant-lavender','shrub-azalea','plant-magenta'][(i+j+k)%3];
    const o={id:h.id+'-garden-bed-'+j+'-'+k,kind:'flowerbed',...pos(sign*(side-.45-k*.52),depth+.85),w:.32,h:.32,species:'lavender',visualScale:.85,decorAsset:asset+'-painted-v1.webp',decorWidth:42,group:h.id+'-garden'};
    if(!safe(o,.08))continue;
    landscapeBeds.push(o);occupied.push(o);neighborhoodGardenReport.beds.push(o.id);
   }
  }
 }
 rebuildSpatial();
}
/* 20.0.19.6 — restrained residential garden ornaments, aligned with each facade. */
const neighborhoodDecorReport={version:'20.0.19.6',pots:[],rocks:[],skipped:[]};
{
 const occupied=[...objects,...landscapeBeds].filter(o=>!o.backgroundVisual);
 function safe(o){
  const f=footprint(o,.16);
  if(f.x<.5||f.y<.5||f.x+f.w>WIDTH-.5||f.y+f.h>playableHeight-.5)return false;
  if(occupied.some(q=>intersects(f,footprint(q,q.kind==='building'?.18:.12))))return false;
  if(protectedApproaches.some(p=>inside(p.x,p.y,o,R+.65)))return false;
  for(let y=Math.floor(f.y);y<Math.ceil(f.y+f.h);y++)for(let x=Math.floor(f.x);x<Math.ceil(f.x+f.w);x++){
   if(!landTile(x,y)||beachTile(x,y)||gridAt(x,y)||surface(x+.5,y+.5)!=='grass')return false;
  }
  return free(o.x,o.y);
 }
 for(const [i,placed] of neighborhoodHouseReport.placed.entries()){
  const h=objects.find(o=>o.id===placed.id),front=parcelForBuilding(placed.id)?.front;
  if(!h||!front)continue;
  const [dx,dy]=facingVectors[front.facing],side=dx?h.h/2:h.w/2,depth=dx?h.w/2:h.h/2;
  const pos=(s,d)=>({x:h.x-dy*s+dx*d,y:h.y+dx*s+dy*d});
  for(const sign of [-1,1]){
   const id=h.id+'-garden-pot-'+(sign<0?'left':'right');
   let chosen=null;
   for(const [s,d] of [[sign*1.4,depth+.8],[sign*(side+.65),depth-.35],[sign*(side+.75),depth*.35]]){
    const o={id,kind:'planter',...pos(s,d),w:.48,h:.48,planterModel:'ceramic',group:h.id+'-garden'};
    if(safe(o)){chosen=o;break;}
   }
   if(chosen){objects.push(chosen);occupied.push(chosen);neighborhoodDecorReport.pots.push(id);}
   else neighborhoodDecorReport.skipped.push(id);
  }
  const sign=i%2===0?1:-1,id=h.id+'-garden-stone';
  for(const [s,d] of [[sign*(side+1.05),-depth*.6],[sign*(side+.85),-depth-1],[sign*(side+1.2),depth*.15]]){
   const o={id,kind:'natureRock',...pos(s,d),w:.42,h:.36,height:10,style:i%2?'moss':'slate',group:h.id+'-garden'};
   if(!safe(o))continue;
   objects.push(o);occupied.push(o);neighborhoodDecorReport.rocks.push(id);break;
  }
 }
 rebuildSpatial();
}
/* 20.1.2 — reconcile final sidewalk junctions after cafe and neighborhood paving. */
const finalJunctionReport={version:'20.1.2',repaired:[],protected:[]};
{
 for(const [x,y] of roadGeometryReport.curbCells){
  if(gridAt(x,y)===2&&surface(x+.5,y+.5)==='cobble')continue;
  if(y>=playableHeight||!landTile(x,y)||beachTile(x,y)||gridAt(x,y)===1||!free(x+.5,y+.5)||surface(x+.5,y+.5)!=='cobble'){
   finalJunctionReport.protected.push([x,y]);continue;
  }
  walkGrid[y*WIDTH+x]=2;
  clearGardenTile(x,y);finalJunctionReport.repaired.push([x,y]);
 }
 for(let i=gardenPaths.length-1;i>=0;i--)if(!gardenKeys.has(pathKey(gardenPaths[i].x,gardenPaths[i].y)))gardenPaths.splice(i,1);
 gardenReport.paths=gardenPaths.length;
}
/* 20.1.3 — remove obsolete southern road tails and synchronize reserved plots. */
const southernLayoutReport={version:'20.1.3',trimmedRoads:[],trimmedPaths:[],clippedPlots:[],removedCells:0,cinemaAccess:false};
{
 const cutoff=97,removed=new Set(),priorSurface=surface;
 // The cinema stays in the center south plot. No destinations remain on the four outer road tails.
 for(const road of roads){
  if(road.y+road.h<=cutoff||![15,38,68,92].includes(road.x))continue;
  const end=road.y+road.h;road.h=cutoff-road.y;
  southernLayoutReport.trimmedRoads.push({x:road.x,from:end,to:cutoff});
  for(let y=cutoff;y<end;y++)for(let x=road.x-1;x<=road.x+road.w;x++){
   if(!landTile(x,y)||beachTile(x,y)||cinemaPaving.has(pathKey(x,y)))continue;
   if(gridAt(x,y)===1||gridAt(x,y)===2){walkGrid[y*WIDTH+x]=0;removed.add(pathKey(x,y));clearGardenTile(x,y);}
  }
 }
 for(let i=footpaths.length-1;i>=0;i--){
  const p=footpaths[i];if(p.y<cutoff||![19,37,67].includes(p.x))continue;
  footpaths.splice(i,1);southernLayoutReport.trimmedPaths.push({x:p.x,y:p.y});
  for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++)if(gridAt(x,y)===3&&!cinemaPaving.has(pathKey(x,y))){walkGrid[y*WIDTH+x]=0;removed.add(pathKey(x,y));clearGardenTile(x,y);}
 }
 for(const p of [...reserves,...parcels])if(p.y<playableHeight&&p.y+p.h>playableHeight){p.h=playableHeight-p.y;southernLayoutReport.clippedPlots.push(p.id);}
 // Link the existing south-facing cinema entrance to the main avenue along the east side.
 for(let y=96;y<=110;y++)for(let x=60;x<=61;x++){
  if(!landTile(x,y)||beachTile(x,y)||!free(x+.5,y+.5)||gridAt(x,y)===1||gridAt(x,y)===2)continue;
  walkGrid[y*WIDTH+x]=3;cinemaPaving.add(pathKey(x,y));clearGardenTile(x,y);
 }
 for(let x=54;x<=61;x++)for(let y=109;y<=110;y++){
  if(!landTile(x,y)||!free(x+.5,y+.5)||gridAt(x,y)===1||gridAt(x,y)===2)continue;
  walkGrid[y*WIDTH+x]=3;cinemaPaving.add(pathKey(x,y));clearGardenTile(x,y);
 }
 surface=function(x,y){const k=pathKey(Math.floor(x),Math.floor(y));return cinemaPaving.has(k)&&y<playableHeight?'paving':removed.has(k)?'grass':priorSurface(x,y);};
 southernLayoutReport.removedCells=removed.size;
 southernLayoutReport.cinemaAccess=Array.from({length:15},(_,i)=>96+i).every(y=>pedestrianAt(60.5,y+.5)&&free(60.5,y+.5))&&Array.from({length:8},(_,i)=>54+i).every(x=>pedestrianAt(x+.5,110.5)&&free(x+.5,110.5));
}
/* 20.2.1 — living residential gardens and selective street lamp spacing. */
const premiumNeighborhoodReport={version:'20.2.1',trees:[],flowers:[],lampsRemoved:[]};
{
 const occupied=[...objects,...landscapeBeds].filter(o=>!o.backgroundVisual);
 const safe=(o,pad)=>{
  const f=footprint(o,pad);
  if(f.x<.5||f.y<.5||f.x+f.w>WIDTH-.5||f.y+f.h>playableHeight-.5)return false;
  if(occupied.some(q=>intersects(f,footprint(q,q.kind==='building'?.25:.10))))return false;
  if(protectedApproaches.some(p=>inside(p.x,p.y,o,R+.65)))return false;
  for(let y=Math.floor(f.y);y<Math.ceil(f.y+f.h);y++)for(let x=Math.floor(f.x);x<Math.ceil(f.x+f.w);x++)
   if(!landTile(x,y)||beachTile(x,y)||gridAt(x,y)||surface(x+.5,y+.5)!=='grass')return false;
  return true;
 };
 for(const [i,p] of neighborhoodHouseReport.placed.entries()){
  const h=objects.find(o=>o.id===p.id),front=parcelForBuilding(p.id).front,[dx,dy]=facingVectors[front.facing];
  const existing=objects.filter(o=>o.kind==='tree'&&o.group===h.id+'-garden').length;
  const candidates=[];
  for(let y=h.y-6;y<=h.y+6;y+=.5)for(let x=h.x-6;x<=h.x+6;x+=.5){
   const d=Math.hypot(x-h.x,y-h.y),back=(x-h.x)*dx+(y-h.y)*dy;
   if(d<3||d>6||back>1.2)continue;
   candidates.push({x,y,score:d+back*.25});
  }
  candidates.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
  for(let j=existing;j<2;j++){
   const species=['tree-wisteria','tree-cherry','tree-maple'][(i+j)%3],scale=.76+j*.11;
   const site=candidates.find(q=>{const o={...q,w:.65,h:.65,species,visualScale:scale};return safe(o,.16)&&treeClearsDoorways(o)&&!occupied.some(a=>a.kind==='tree'&&Math.hypot(a.x-q.x,a.y-q.y)<2.1);});
   if(!site)continue;
   const o={id:h.id+'-premium-tree-'+j,kind:'tree',x:site.x,y:site.y,w:.65,h:.65,species,visualScale:scale,decorAsset:species+'-painted-v1.webp',decorWidth:155*scale,group:h.id+'-garden'};
   objects.push(o);occupied.push(o);premiumNeighborhoodReport.trees.push(o.id);
   for(let k=0;k<4;k++){
    const angle=k*Math.PI/2,asset=['plant-lavender','shrub-azalea','plant-magenta'][(i+k)%3];
    const b={id:o.id+'-understory-'+k,kind:'flowerbed',x:o.x+Math.cos(angle)*.9,y:o.y+Math.sin(angle)*.9,w:.28,h:.28,species:'lavender',decorAsset:asset+'-painted-v1.webp',decorWidth:39,group:h.id+'-garden'};
    if(safe(b,.05)){landscapeBeds.push(b);occupied.push(b);premiumNeighborhoodReport.flowers.push(b.id);}
   }
  }
 }
 const lamps=objects.filter(o=>o.kind==='lamp'),keep=[];
 for(const o of lamps){
  const protect=/pond|cafe|coast|pier|harbor/i.test(o.id);
  if(!protect&&keep.some(q=>Math.hypot(q.x-o.x,q.y-o.y)<6.1)){
   objects.splice(objects.indexOf(o),1);premiumNeighborhoodReport.lampsRemoved.push(o.id);
  }else keep.push(o);
 }
 rebuildSpatial();
}
/* 20.9.5 — reconcile street furniture against final terrain, not intermediate layout. */
{
 const conflicts=new Set(auditStreetFurniture().roadFootprints);
 for(let i=objects.length-1;i>=0;i--){
  const o=objects[i];
  if(o.kind==='lamp'&&conflicts.has(o.id)&&! /pond|cafe|coast|pier|harbor/i.test(o.id)){
   objects.splice(i,1);premiumNeighborhoodReport.lampsRemoved.push(o.id);
  }
 }
 rebuildSpatial();
 streetFurnitureAudit=auditStreetFurniture();
}
/* 20.0.15.6 — final-world diagnostics, evaluated once, never in the frame loop. */
const cityReleaseAudit=(()=>{
 const issues=[],ids=new Set(),decor=objects.filter(o=>o.backgroundVisual);
 for(const o of objects){if(ids.has(o.id))issues.push({id:o.id,reason:'duplicate-object'});ids.add(o.id);
  if(o.kind==='bench'&&o.seatStyle!=='coast')issues.push({id:o.id,reason:'inland-bench'});
  if(o.backgroundVisual&&(o.entry||o.action||!backgroundExteriorAt(o.x,o.y)))issues.push({id:o.id,reason:'background-access'});
 }
 for(const [x,y] of [...sidewalkRepairReport.restored,...sidewalkRepairReport.textures])
  if(surface(x+.5,y+.5)!=='cobble')issues.push({x,y,reason:'sidewalk-texture'});
 if(!fishingShopAccessAudit.placed||!fishingShopAccessAudit.doorFree||!fishingShopAccessAudit.bodyBlocked||fishingShopAccessAudit.routeBlocked?.length)issues.push({id:'fishing-shop',reason:'access'});
 for(const b of landscapeBeds)if(b.backgroundVisual&&!backgroundExteriorAt(b.x,b.y))issues.push({id:b.id,reason:'interior-background-bed'});
 for(const [x,y] of roadGeometryReport.roadCells)if(gridAt(x,y)!==1||surface(x+.5,y+.5)!=='paving')issues.push({x,y,reason:'road-geometry'});
 for(const [x,y] of roadGeometryReport.curbCells)if(gridAt(x,y)!==2||surface(x+.5,y+.5)!=='cobble')issues.push({x,y,reason:'curb-geometry'});
 return {version:'20.0.15.7',roadGeometry:{restored:roadGeometryReport.roadCells.length,curbs:roadGeometryReport.curbCells.length,protected:roadGeometryReport.protected.length,detached:roadGeometryReport.orphanCurbs.length},issues,objects:objects.length,backgroundTrees:decor.filter(o=>o.kind==='tree').length,backgroundBeds:backgroundLandscapeReport.beds,coastalBenches:coastalBenchReport.retained.length,sidewalks:sidewalkRepairReport.restored.length,textures:sidewalkRepairReport.textures.length};
})();
const referenceLandscapeAudit=auditReferenceLandscape();
// Find a cast from the player's actual position, without teleporting or
// extending the walkable map. Water uses the final pond contour and coastline.
// Search 32 bearings only near a water body; reject solid obstacles and decks.
function fishingShoreTarget(p){
 if(!p||!free(p.x,p.y))return null;
 const pond=objects.find(o=>o.id==='pond'),limit=2.4,step=.15;
 const nearPond=pond&&Math.abs(p.x-pond.x)<=pond.w/2+limit&&Math.abs(p.y-pond.y)<=pond.h/2+limit;
 const nearSea=p.x+limit>=Math.min(shoreX(p.y-limit),shoreX(p.y),shoreX(p.y+limit));
 if(!nearPond&&!nearSea)return null;
 const water=(x,y)=>{if(x<.15||y<.15||x>WIDTH-.15||y>playableHeight-.15)return null;if(nearPond&&pondContains(pond,x,y)&&!onDeck(x,y,false))return 'pond';if(nearSea&&isSea(x,y)&&!onDeck(x,y))return 'sea';return null;};
 const solid=(x,y)=>(solidCells.get(cellKey(x,y))||[]).some(o=>o.id!=='pond'&&inside(x,y,o,.05));
 let best=null;
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,dx=Math.cos(a),dy=Math.sin(a);let first=0,body=null;
  for(let d=step;d<=limit+1e-7;d+=step){
   const x=p.x+dx*d,y=p.y+dy*d;
   if(x<.15||y<.15||x>WIDTH-.15||y>playableHeight-.15||solid(x,y))break;
   const w=water(x,y);
   if(!w){if(body)break;continue;}
   if(!body){first=d;body=w;}if(w!==body)break;
   if(d-first<.44)continue;
   // Keep the float in open water, away from the contour and dock edge.
   if(![[.12,0],[-.12,0],[0,.12],[0,-.12]].every(([ox,oy])=>water(x+ox,y+oy)===w&&!solid(x+ox,y+oy)))continue;
   if(!best||d<best.distance-1e-6){
    const v=project(dx,dy),yaw=Math.atan2(v.x,v.y/.28),index=(Math.round(yaw/(Math.PI/4))+8)%8;
    best={id:'shore-fishing-'+w,kind:'shoreFishing',action:'fish',entry:{x:p.x,y:p.y},cast:{x,y},waterBody:w,direction:['front','front-right','right','back-right','back','back-left','left','front-left'][index],distance:d};
   }
   break;
  }
 }
 return best;
}

// Activate only the existing accessible fishing shop doorway.
const fishingShopEntry=objects.find(o=>o.id==='fishing-shop');
if(fishingShopEntry&&free(fishingShopDoor.x,fishingShopDoor.y)){
 Object.assign(fishingShopEntry,{action:'fishShop',entry:{...fishingShopDoor}});rebuildSpatial();
}
// Production district: reserve a real collision footprint and east-facing doorway.
const butcherPlacementReport=(()=>{
 const o={id:'butcher-shop',kind:'building',x:44.5,y:22,w:4.6,h:5.6,facing:'east',modelScale:.65,productionDoor:{x:47.45,y:23.0075}};
 const door=o.productionDoor,road={x:48.05,y:door.y};
 const route=Array.from({length:7},(_,i)=>({x:door.x+(road.x-door.x)*i/6,y:door.y}));
 const overlap=(a,pad=0)=>Math.abs(a.x-o.x)<(a.w+o.w)/2+pad&&Math.abs(a.y-o.y)<(a.h+o.h)/2+pad;
 // Do not relocate existing assets or overwrite any occupied/reserved parcel.
 if(objects.some(a=>!a.backgroundVisual&&overlap(a,.24))||parcels.some(a=>intersects(footprint(o,.10),a))||route.some(p=>!free(p.x,p.y))||!roadAt(road.x,road.y))return {placed:false,reason:'existing layout conflict'};
 for(let y=o.y-o.h/2;y<=o.y+o.h/2;y+=.25)for(let x=o.x-o.w/2;x<=o.x+o.w/2;x+=.25)if(!free(x,y)||pedestrianAt(x,y)||surface(x,y)!=='grass')return {placed:false,reason:'ground conflict'};
 objects.push(o);rebuildSpatial();
 if(free(o.x,o.y)||route.some(p=>!free(p.x,p.y))){objects.pop();rebuildSpatial();return {placed:false,reason:'collision check'};}
 const removedBeds=[];
 for(let i=landscapeBeds.length-1;i>=0;i--)if(overlap(landscapeBeds[i],.22)){removedBeds.push(landscapeBeds[i].id);landscapeBeds.splice(i,1);}
 addParcel({id:'lot-'+o.id,buildingId:o.id,district:districtAt(o.x,o.y),use:'commercial',status:'occupied',...footprint(o,.10),front:{facing:'east',door:{...door},road,approach:route}});
 // Interior entrance shares the authoritative city doorway.
 o.action='butcherShop';o.entry={...door};rebuildSpatial();
 return {placed:true,id:o.id,door,road,bodyBlocked:!free(o.x,o.y),doorFree:free(door.x,door.y),roadConnected:route.every(p=>free(p.x,p.y)),removedBeds};
})();
// Grocery: independent parcel on the same east-facing avenue as the butcher.
const groceryPlacementReport=(()=>{
 const o={id:'grocery-shop',kind:'building',x:44,y:33.5,w:3.908,h:5.272,facing:'east',modelScale:.62,productionDoor:{x:46.604,y:33.5}};
 const door=o.productionDoor,road={x:48.10,y:door.y};
 const route=Array.from({length:17},(_,i)=>({x:door.x+(road.x-door.x)*i/16,y:door.y}));
 const overlap=(a,pad=0)=>Math.abs(a.x-o.x)<(a.w+o.w)/2+pad&&Math.abs(a.y-o.y)<(a.h+o.h)/2+pad;
 if(objects.some(a=>!a.backgroundVisual&&overlap(a,.24))||parcels.some(a=>intersects(footprint(o,.10),a))||route.some(p=>!free(p.x,p.y))||!roadAt(road.x,road.y))return {placed:false,reason:'existing layout conflict'};
 for(let iy=0;iy<=24;iy++)for(let ix=0;ix<=24;ix++){const x=o.x-o.w/2+o.w*ix/24,y=o.y-o.h/2+o.h*iy/24;if(!free(x,y)||pedestrianAt(x,y)||surface(x,y)!=='grass')return {placed:false,reason:'ground conflict'};}
 objects.push(o);rebuildSpatial();
 if(free(o.x,o.y)||route.some(p=>!free(p.x,p.y))){objects.pop();rebuildSpatial();return {placed:false,reason:'collision check'};}
 const removedBeds=[];for(let i=landscapeBeds.length-1;i>=0;i--)if(overlap(landscapeBeds[i],.22)){removedBeds.push(landscapeBeds[i].id);landscapeBeds.splice(i,1);}
 addParcel({id:'lot-'+o.id,buildingId:o.id,district:districtAt(o.x,o.y),use:'commercial',status:'occupied',...footprint(o,.10),front:{facing:o.facing,door:{...door},road,approach:route}});
 // Grocery entrance shares its authoritative commercial doorway.
 // Keep the existing avenue light clear of the door and its approach.
 const lamp=objects.find(v=>v.id==='paired-lamp-avenue-5-34--1');
 if(lamp)lamp.y=32;
 o.action='groceryShop';o.entry={...door};rebuildSpatial();
 return {placed:true,id:o.id,door,road,bodyBlocked:!free(o.x,o.y),doorFree:free(door.x,door.y),roadConnected:route.every(p=>free(p.x,p.y)),removedBeds};
})();
// City revision: retire the outdoor café entirely, keeping the building and public access.
const terraceRemoved=o=>o.id!=='cafe'&&(o.kind==='cafeTable'||o.kind==='cafeSeat'||/^cafe(?:-terrace|-rail|-lantern|-menu|-pot)|^terrace-premium|^aligned-cafe-|^premium-terrace-|^reference-cafe-(?:rail|bloom)|^aligned-plant-cafe-border-/.test(o.id)||['cafeRailVisual','cafeLanternVisual','cafePotVisual','cafeMenuVisual'].includes(o.kind));
for(let i=objects.length-1;i>=0;i--)if(terraceRemoved(objects[i]))objects.splice(i,1);
for(let i=landscapeBeds.length-1;i>=0;i--)if(terraceRemoved(landscapeBeds[i])||landscapeBeds[i].cafeBorderBloom)landscapeBeds.splice(i,1);
for(let i=lifePlaces.length-1;i>=0;i--)if(lifePlaces[i].id==='cafe-terrace')lifePlaces.splice(i,1);
cafeTerraceEdges.length=0;expandedCafeCells.clear();cafeTerraceReport.area=0;cafeCollectionReport.tables=0;cafeCollectionReport.seats=0;cafeLoungeReport.groups=0;cafeLoungeReport.seats=0;cafeLoungeReport.edgeTiles=0;
const retiredTerraceSurface=surface;
surface=function(x,y){const v=retiredTerraceSurface(x,y);return v==='wood-terrace'?'grass':v;};
rebuildSpatial();
// Signs use world depth only. Keep the approach and walking paths free.
// Rented properties keep their small identification board, not a misleading "Kiralık" label.
const rentalSignFacings={east:[1,0],south:[0,1],west:[-1,0],north:[0,-1]};
for(const parcel of parcels.filter(p=>p.use==='residential')){
 const d=parcel.front?.door,dir=rentalSignFacings[parcel.front?.facing];if(!d||!dir)continue;
 const [dx,dy]=dir;let point=null;
 for(const offset of [1.15,-1.15,1.55,-1.55,1.85,-1.85,.85,-.85]){
  for(const outward of [.15,.45,-.4,.75]){
   const x=d.x-dy*offset+dx*outward,y=d.y+dx*offset+dy*outward;
   if(walkClass(x,y)!=='none'||![-.15,0,.15].every(a=>[-.15,0,.15].every(b=>free(x+a,y+b))))continue;
   point={x,y};break;
  }if(point)break;
 }
 if(!point)continue;
 const sign={id:'rental-sign:'+parcel.buildingId,kind:'rentalSign',houseId:parcel.buildingId,...point,w:.24,h:.24};
 objects.push(sign);rebuildSpatial();
 if(!free(d.x,d.y)){objects.pop();rebuildSpatial();}
}
// Preserve the cafe building and enable its doorway.
const cafeMealEntry=(()=>{const o=objects.find(v=>v.id==='cafe'),p=parcels.find(v=>v.buildingId==='cafe'),entry=p?.front?.door;if(!o||!entry||!free(entry.x,entry.y))return false;o.action='cafeShop';o.entry={...entry};rebuildSpatial();return true;})();
streetFurnitureAudit=auditStreetFurniture();
const api={cafeMealEntry,groceryPlacementReport,butcherPlacementReport,fishingShoreTarget,premiumNeighborhoodReport,southernLayoutReport,finalJunctionReport,neighborhoodDecorReport,neighborhoodGardenReport,neighborhoodPathReport,neighborhoodHouseReport,neighborhoodParcelReport,neighborhoodLampReport,southernDecorCleanup,compactForestReport,compactStreetReport,compactCityReport,get playableHeight(){return playableHeight;},pavingContinuityReport,roadGeometryReport,backgroundExteriorAt,backgroundBoundaryReport,cityReleaseAudit,backgroundLandscapeReport,sidewalkRepairReport,coastalBenchReport,fishingShopAccessAudit,referenceLandscapeAudit,auditReferenceLandscape,referenceCafeGardenReport,referenceCafeRailReport,referencePromenadeReport,referencePierReport,referenceMeadowReport,streetFurnitureAudit,auditStreetFurniture,premiumGardenEntryReport,premiumBuildingGardenReport,premiumTreeVarietyReport,premiumCafeLayoutReport,premiumCafeAisleAt,premiumPondLinkReport,premiumPondFurnitureReport,premiumPondGardenReport,premiumPromenadeReport,landscapeBalanceReport,denseInfillReport,layeredFlowerReport,denseLandscapeReport,premiumAccessRepairReport,premiumCompositionReport,premiumGardenTransitionReport,premiumBorderGardenReport,premiumLayeredGardenReport,premiumScaleStandard,premiumScaleReport,socialCompositionReport,buildingGardenReport,lampCompositionReport,cafeCompositionReport,pondCompositionReport,centralGardenReport,centralCanopyReport,premiumGardenEdgeReport,premiumTreeGardenReport,premiumFrontageReport,premiumGroveReport,lawnEnrichmentReport,alignedSignReport,alignedDecorReport,alignedPlantReport,alignedTreeReport,pondPromenadeReport,alignedCafeReport,alignedBenchReport,avenueLampReport,landscapeStandards,landscapeFootprint,landscapeBlueprint,landscapeResetReport,waterfrontDetailReport,publicGreenDetailReport,neighborhoodDetailReport,integratedMarketReport,integratedSocialReport,integratedCoastReport,coastBuoys,integratedWaterLandmarkReport,integratedSmallDecorReport,modularFenceReport,integratedLampReport,integratedBenchReport,landscapeClusterReport,vegetationRecoveryReport,integratedVegetationReport,decorPlacementDraft,decorPlacementCheck,fishingShopReport,cafeLoungeReport,cafeTerraceEdges,cafeCollectionReport,expandedCafeTerrace,cafeTerraceReport,landscapeHandoffReport,landscapeOpenSpaces,finalGroundReport,neighborhoodAccessReport,neighborhoodSocialLawns,expansionBuildingPlan,expansionAccessReport,southernLandscapeReport,southernBuildingReserves,waterfrontLandscapeReport,deferredPlantingSites,deferredPlantingReport,avenueLandscapeReport,landscapeDesignQueue,treeRedesignSites,treeRedesignReport,residentialLandscapeReport,socialLandscapeReport,pondLinkReport,pondAccessReport,pondMoveReport,cleanLayoutReport,planningDecor,roadFinishReport,pathCleanupReport,distributedHousingReport,housingDistricts,meadowReport,socialCoreReport,clarityReport,publicLawns,lightingLayoutReport,naturalLandscapeReport,frontagePathReport,junctionChanges,coreLandscapeReport,centralLawns,redesignReport,publicGardenLots,publicGardenReport,residentialPlan,commercePlan,waterfrontPlan,redesignSites,SIZE,WIDTH,HEIGHT,reserves,plannedExits,lifePlaces,lifePlaceAt,lifeReport,seatVector,marketDoorPoint,cafeChairLayout,natureReport,pondOutline,pondContains,homeStyles,homeYards,homePavers,homeReport,coastBoats,coastReport,coastalProfile,gardenZones,gardenPaths,gardenPathAt,gardenReport,plazaPlan,plazaReport,plazaTile,treeSizes,landscapeBeds,landscapeReport,plantingSafe,treeClearsDoorways,districtStyles,districtAt,parcels,parcelAt,parcelForBuilding,landUseAt,walkClass,pedestrianAt,blocksWalk,placementReport,footpaths,shoreX,isSea,onDeck,TILE,CHUNK,project,inverse,chunk,districts,zones,objects,roads,roadAt,roadRoleAt,surface,districtName,free,move,nearby,interactionApproach,nearestInteraction,visible,rebuildSpatial,get spatialRevision(){return spatialRevision;}};if(typeof module!=='undefined')module.exports=api;else root.KekipCity=api;
})(globalThis);

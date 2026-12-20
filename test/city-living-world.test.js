const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../public/party-lab/city-living-world.js'),'utf8');

function load(sceneId='city',search=''){
 const ctx={document:{documentElement:{classList:{add(){}}}},location:{search},
  URLSearchParams,W:Object.freeze({sceneId}),width:5000,height:5000,zoom:1,
  P:(x,y)=>[2500+48*(x-y),24*(x+y)]};
 vm.runInNewContext(source,ctx);
 return ctx.CityLivingWorld;
}
test('garden batches are visual only, reusable and cheaper on low graphics',()=>{
 const art=load(),high=[],low=[],next=[];
 art.gardensInView(high,2);
 art.gardensInView(low,0);
 art.gardensInView(next,2);
 assert.ok(high.length>low.length&&low.length>0);
 assert.equal(new Set(high.map(o=>o.id)).size,high.length);
 high.forEach((o,i)=>{
  assert.equal(next[i],o);
  assert.equal(o.kind,'flowerbed');
  assert.equal(o.action,undefined);
  for(const [x,y] of [[11.3,27],[22,31],[17,16]])assert.ok(Math.hypot(x-o.x,y-o.y)>1.35);
 });
});
test('world gardens stay outside interiors and forest, and the comparison flag disables them',()=>{
 for(const scene of ['forest','cafe-interior','shop-interior']){
  const list=[];load(scene).gardensInView(list,2);assert.equal(list.length,0);
 }
 assert.equal(load('city','?living=0'),undefined);
});

const architecture=fs.readFileSync(require.resolve('../public/party-lab/city-living-architecture.js'),'utf8');
function facadeScene(){
 const world=load(),angles=[],sprites=[],paths=[];
 let allocated=0;
 function drawing(surface){
  const state=[];
  return new Proxy({globalAlpha:1,
   save(){state.push(this.globalAlpha);},restore(){this.globalAlpha=state.pop();},
   rotate(a){if(surface)angles.push(a);},
   drawImage(b){if(surface)sprites.push(b);},
   createLinearGradient(){return {addColorStop(){}};},
   createRadialGradient(){return {addColorStop(){}};},
   get depth(){return state.length;}
  },{get:(o,k)=>k in o?o[k]:()=>{}});
 }
 const ctx=drawing(true);
 const env={width:1000,height:900,CityLivingWorld:world,Path2D:class{constructor(d){paths.push(d);}},
  document:{createElement(){allocated++;return {getContext:()=>drawing(false)};}}};
 vm.runInNewContext(architecture,env);
 const parts=[{from:0,to:300,sx:1,sy:1,shear:.12,tx:0,ty:0},{from:300,to:880,sx:1,sy:1,shear:-.15,tx:0,ty:30}];
 function paint(id,hour=12,t=0,facing='south',still=true){
  world.lit.length=angles.length=sprites.length=paths.length=0;
  const a=Object.freeze({facadeBuilding:id,facing,expectedWidth:880});
  world.architecture(ctx,a,{parts},220,220,.75,t,{hour,lamps:1},{wind:.8},still);
  assert.equal(ctx.depth,0);
  return {angles:[...angles],count:sprites.length,allocated,paths:[...paths],lights:world.lit.length};
 }
 return {ctx,paint};
}
test('city hall follows world time and reduced motion freezes the flag',()=>{
 const {paint}=facadeScene();
 const morning=paint('townhall',3.5),later=paint('townhall',3.5,800);
 assert.ok(Math.abs(morning.angles[0]-3.5*Math.PI/6)<1e-8);
 assert.ok(Math.abs(Math.sin(morning.angles[1]))<1e-8&&Math.cos(morning.angles[1])<0);
 const still=paint('townhall',3.5,1400);
 assert.deepEqual(later.paths,still.paths);
 assert.notDeepEqual(still.paths,paint('townhall',3.5,1400,'south',false).paths);
});
test('architecture caches finite designs, respects fading and leaves unsupported frontages alone',()=>{
 const {paint,ctx}=facadeScene();
 for(const id of ['townhall','shop','games','atelier','library','house-red','house-blue']){
  const first=paint(id),next=paint(id,17,320);
  assert.ok(first.count>0);
  assert.equal(first.allocated,next.allocated);
 }
 for(const side of ['east','west','north','south'])assert.ok(paint('house-red',12,0,side).count>0);
 assert.equal(paint('cafe').count,0);
 ctx.globalAlpha=.025;
 const hidden=paint('library');
 assert.equal(hidden.count+hidden.lights,0);
});

const clock=require('../public/party-lab/city-atmosphere-1608.js');
test('sky follows sampled shadows and weather, independent of snow depth',()=>{
 const {sky}=load();
 for(let i=0;i<288;i++){
  const state=clock.sample(i/12);
  for(const channel of Object.values(sky(state,{rain:.4,cloud:.5,wet:.6})))
   assert.ok(Number.isFinite(channel)&&channel>=0&&channel<=1);
  assert.deepEqual(sky(state,{}),sky(state,{cover:1}));
 }
 const dawn=sky(clock.sample(7),{}),dusk=sky(clock.sample(19.5),{});
 assert.ok(dawn.dawn>0&&dawn.dusk===0&&dawn.mist>dusk.mist);
 assert.ok(dusk.dusk>0&&dusk.dawn===0);
 assert.ok(sky(clock.sample(0),{}).moon>.99);
 assert.equal(sky(clock.sample(12),{}).moon,0);
 for(const weather of [{rain:1},{snow:1}]){
  const s=sky(clock.sample(19.5),weather);
  assert.equal(s.clear,0);
  assert.ok(s.mist>0);
 }
});
test('pond reuses stamps, freezes reduced motion and drops detail on low graphics',()=>{
 let allocated=0,ops=[];
 const g=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}})},{
  get:(target,key)=>target[key]??((...args)=>ops.push([key,...args]))
 });
 const document={documentElement:{classList:{add(){}}},createElement(){
  allocated++;return {getContext:()=>g};
 }};
 const ctx={document,g,location:{search:''},URLSearchParams,zoom:1};
 vm.runInNewContext(source,ctx);
 const render=(t,reduced,level=2)=>{
  ops=[];
  ctx.CityLivingWorld.water(0,0,t,clock.sample(7),{rain:.35,cover:0,wind:.4},level,reduced);
  return ops;
 };
 render(0,true);
 const initial=allocated;
 assert.deepEqual(render(50,true),render(5000,true));
 assert.notDeepEqual(render(50,false),render(5000,false));
 assert.ok(render(50,false,0).length<render(50,false).length);
 assert.equal(allocated,initial);
});

test('ducklings follow one loop with delayed turns and stay in the open water',()=>{
 const {swim,breeze}=load();
 for(let t=0;t<60;t+=.125){
  const q=swim(t,0);
  assert.ok(q.x>=-122&&q.x<=86&&q.y>=7&&q.y<=91);
  for(const i of [1,2]){
   const next=swim(t+i*.59/.23,i);
   assert.ok(Math.hypot(q.x-next.x,q.y-next.y)<1e-9);
  }
  const wind=breeze(t*1000,4,31,1);
  assert.ok(Math.abs(wind)<=.033);
  assert.ok(Math.abs(wind-breeze(t*1000,4.1,31,1))<.004);
 }
});
test('pond wildlife honours scene, daylight, reduced motion and quality gates',()=>{
 const city=load(),night=clock.sample(0),noon=clock.sample(12),dry={rain:0,snow:0};
 // No canvas is installed in this context. Suppressed draws must exit early.
 city.ducks(10,10,100,noon,dry,2,true);
 city.ducks(10,10,100,noon,dry,0,false);
 city.ducks(10,10,100,night,dry,2,false);
 city.ducks(10,10,100,noon,{rain:0,snow:1},2,false);
 load('forest').ducks(10,10,100,noon,dry,2,false);
 assert.equal(city.swallows(100,noon,dry,0),0);
 assert.equal(city.swallows(100,noon,{rain:1,snow:0},3),0);
});

test('stone edges track adjacent paving without closing intersections',()=>{
 const {streetKey}=load();
 const paving=(x,y)=>x===4||y===7?'paving':'cobble';
 assert.equal(streetKey(4,7,paving).edges,0);
 assert.equal(streetKey(4,6,paving).edges,10);
 assert.equal(streetKey(3,7,paving).edges,5);
 const variants=new Set();
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const cell=streetKey(x,y,paving);
  variants.add(cell.variant);
  assert.ok(cell.edges>=0&&cell.edges<=15);
 }
 assert.equal(variants.size,8);
});
test('sight opening is local to overlapping city trees and houses',()=>{
 const {overlap,opening}=load();
 const actor=Object.freeze({x:17,y:16});
 assert.equal(overlap(0,60,180,200),1);
 assert.equal(overlap(140,60,180,200),0);
 assert.equal(overlap(0,305,180,200),0);
 assert.ok(overlap(86,60,180,200)>0&&overlap(86,60,180,200)<1);
 const tree=Object.freeze({x:17,y:17,kind:'tree',decorWidth:190});
 assert.equal(opening({...tree,backgroundVisual:true},actor),undefined);
 assert.equal(opening({...tree,x:74},actor),undefined);
 assert.equal(opening({...tree,kind:'building',id:'cafe'},actor),undefined);
 assert.equal(load('forest').opening(tree,actor),undefined);
});

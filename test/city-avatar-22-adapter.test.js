'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const core=require('../public/party-lab/avatar-core-shared.js');
const city=require('../public/party-lab/city-avatar-22-adapter.js');
const dist=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
test('city gait consumes actual travel, not held input or elapsed time',()=>{
 for(const hz of [30,60,120,144]){
  for(const run of [false,true]){
   let state=null;
   for(let i=0;i<hz*2;i++)state=city.advance(state,{dx:0,dy:50/hz,dt:1/hz,run});
   const old=state.phase;
   for(let i=0;i<hz;i++)state=city.advance(state,{dx:0,dy:0,dt:1/hz,run});
   assert.equal(state.phase,old);
   assert.equal(state.mode,'idle');
   assert.ok(state.walk+state.run<.001);
  }
 }
});
test('steady city displacement cancels local planted foot motion',()=>{
 const height=city.HEIGHT,stride=.095*height;
 let state={dir:'front',angle:0,phase:.1,walk:1,run:0};
 for(let i=0;i<10;i++){
  const dy=.25;
  const before=core.rig(state.dir,state.mode||'walk',state.phase,height,state);
  state=city.advance(state,{dx:0,dy,dt:1/60});
  const after=core.rig(state.dir,state.mode,state.phase,height,state);
  assert.ok(before.feet.left.planted&&after.feet.left.planted);
  assert.ok(Math.abs(dy+after.joints.leftFoot.y-before.joints.leftFoot.y)<1e-8);
 }
});
test('all directions converge, teleports do not advance the animation',()=>{
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;let state=null;
  for(let j=0;j<120;j++)state=city.advance(state,{dx:-Math.sin(angle),dy:Math.cos(angle)*city.DEPTH,dt:1/60});
  assert.ok(dist(state.angle,angle)<1e-8);
  assert.equal(state.dir,core.directions[i]);
  const next=city.advance(state,{dx:1000,dy:1000,dt:1/60});
  assert.equal(next.phase,state.phase);assert.equal(next.mode,'idle');
 }
});

test('world contact correction holds planted feet during continuous turns and stays within reach',()=>{
 let state=null,held=0,total=0;
 for(let i=0;i<1800;i++){
  const angle=i<600?0:i<1200?(i-600)/600*Math.PI*2:Math.PI*2,speed=i<1500?100:0;
  const dx=-Math.sin(angle)*speed/60,dy=Math.cos(angle)*speed/60*city.DEPTH,old=state;
  state=city.advance(state,{dx,dy,dt:1/60,run:i>700&&i<1500});
  const pose=core.rig(state.dir,state.mode,state.phase,city.HEIGHT,state),j=pose.worldJoints;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  for(const side of ['left','right']){
   assert.ok(Math.abs(distance(j[side+'Hip'],j[side+'Knee'])-.18)<1e-7);
   assert.ok(Math.abs(distance(j[side+'Knee'],j[side+'Foot'])-.19)<1e-7);
   const q=state.contacts?.[side],p=old?.contacts?.[side];
   if(!q){
    assert.equal(state.mode,'idle');assert.equal(state.walk+state.run,0);
    assert.equal(state.footOverrides,null);
    continue;
   }
   assert.ok(Math.hypot(q.ox,q.oz)<=.0900001);
   if(p?.planted&&q.planted&&state.mode!=='idle'){
    total++;
    const x=(Math.cos(state.angle)*q.x-Math.sin(state.angle)*q.z-Math.cos(old.angle)*p.x+Math.sin(old.angle)*p.z)*city.HEIGHT+dx;
    const y=(Math.sin(state.angle)*q.x+Math.cos(state.angle)*q.z-Math.sin(old.angle)*p.x-Math.cos(old.angle)*p.z)*city.HEIGHT*city.DEPTH+dy;
    if(Math.hypot(x,y)<1e-6)held++;
   }
  }
 }
 assert.ok(total>1000&&held/total>.98);
 assert.equal(state.contacts,null);assert.equal(state.footOverrides,null);
 const standing=core.rig(state.dir,'idle',state.phase,city.HEIGHT,state);
 for(const side of ['left','right'])assert.ok(Math.abs(standing.worldJoints[side+'Foot'].z)<1e-9);
 const resumed=city.advance(state,{dx:0,dy:.5,dt:1/60});
 assert.equal(resumed.mode,'walk');assert.ok(resumed.contacts?.left&&resumed.contacts?.right);
});

test('lightweight contacts match the complete rig across all movement phases',()=>{
 for(const height of [70,140,280])for(let i=0;i<128;i++)for(const [walk,run] of [[0,0],[1,0],[0,1],[.3,.6],[.05,.01]]){
  const phase=i/128,mode=run?'run':walk?'walk':'idle',motion={walk,run};
  const full=core.rig('front-right',mode,phase,height,motion),light=core.contactGeometry(phase,walk,run,height);
  for(const side of ['left','right']){
   for(const part of ['hip','foot'])for(const axis of ['x','y','z']){
    const expected=full.worldJoints[side+(part==='hip'?'Hip':'Foot')][axis];
    assert.ok(Math.abs(light[side][part][axis]-expected)<1e-12);
   }
   assert.equal(light[side].planted,full.feet[side].planted);
  }
 }
});

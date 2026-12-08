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
  const dy=.5;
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

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const core=require('../public/party-lab/avatar-core-shared.js');
const base=require('../public/party-lab/avatar-base-renderer-22.js');

test('locomotion converges without phase reset at common refresh rates',()=>{
 for(const hz of [30,60,120,144]){
  let state=core.advanceMotion(null,'idle',0);
  for(const mode of ['walk','run','walk','idle']){
   for(let i=0;i<hz;i++){
    const prev=state;state=core.advanceMotion(state,mode,1/hz);
    assert.ok(state.walk>=0&&state.run>=0&&state.walk+state.run<=1+1e-12);
    assert.ok(Math.abs(state.speed-prev.speed)<.8);
    const delta=(state.phase-prev.phase+1)%1;
    assert.ok(Math.abs(delta-state.speed/hz)<1e-9);
   }
   assert.ok(Math.abs(state.speed-({idle:0,walk:1.35,run:2.1}[mode]))<.001);
  }
 }
});
test('fixed head and at least one planted foot across eight directions and blended poses',()=>{
 for(const direction of core.directions){
  for(const height of [96,150,280]){
   for(const [walk,run] of [[0,0],[1,0],[0,1],[.5,.5],[.25,.15]]){
    for(let i=0;i<32;i++){
     const pose=core.rig(direction,'walk',i/32,height,{walk,run});
     assert.equal(pose.headScale,1);
     assert.equal(pose.headRadius,height*.205);
     assert.ok(pose.feet.left.planted||pose.feet.right.planted);
     for(const joint of Object.values(pose.joints)){
      assert.ok(Number.isFinite(joint.x)&&Number.isFinite(joint.y)&&Number.isFinite(joint.depth));
     }
    }
   }
  }
 }
});
test('both renderers preserve identical head geometry in blended motion',()=>{
 const noop=()=>{};
 const gradient={addColorStop:noop};
 const ctx=new Proxy({createRadialGradient:()=>gradient},{get:(obj,key)=>key in obj?obj[key]:noop});
 for(const dir of core.directions){
  for(const phase of [0,.125,.375,.625,.875]){
   const options={dir,phase,mode:'run',motion:{walk:.3,run:.6},height:150,guides:true};
   const a=base.render(ctx,{...options,character:'gece'});
   const b=base.render(ctx,{...options,character:'golge'});
   assert.deepEqual(a.joints,b.joints);
   assert.equal(a.headRadius,b.headRadius);
  }
 }
});

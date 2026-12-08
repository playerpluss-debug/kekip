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
   assert.ok(Math.abs(state.speed-({idle:0,walk:.945,run:1.47}[mode]))<.001);
  }
 }
});
test('fixed head and mode-appropriate ground support across eight directions and blended poses',()=>{
 for(const direction of core.directions){
  for(const height of [96,150,280]){
   for(const [walk,run] of [[0,0],[1,0],[0,1],[.5,.5],[.25,.15]]){
    for(let i=0;i<32;i++){
     const pose=core.rig(direction,'walk',i/32,height,{walk,run});
     assert.equal(pose.headScale,1);
     assert.equal(pose.headRadius,height*.145);
     if(core.stanceFraction(walk,run)>=.5)assert.ok(pose.feet.left.planted||pose.feet.right.planted);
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

test('continuous yaw follows shortest arc and preserves head size',()=>{
 const distance=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
 for(const hz of [30,60,120,144]){
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   let angle=i*Math.PI/4;const target=j*Math.PI/4;
   for(let t=0;t<hz;t++){
    const next=core.advanceFacing(angle,core.directions[j],1/hz);
    assert.ok(distance(next,angle)<=3*Math.PI/hz+1e-10);
    assert.ok(distance(next,target)<=distance(angle,target)+1e-10);
    angle=next;
   }
   assert.ok(distance(angle,target)<1e-9);
  }
 }
 for(let i=0;i<64;i++){
  const pose=core.rig('front','run',i/64,150,{walk:0,run:1,angle:i*Math.PI/32});
  assert.equal(pose.headRadius,150*.145);
  assert.equal(pose.angle,i*Math.PI/32);
  assert.ok(pose.feet.left.planted||pose.feet.right.planted||(pose.feet.left.lift>0&&pose.feet.right.lift>0));
 }
});
test('stance travels at constant speed and swing reconnects continuously',()=>{
 const stride=.15,lift=.085;
 for(let i=0;i<=1000;i++){
  const q=i/1000,a=core.footCycle(q,stride,lift),b=core.footCycle(q+.5,stride,lift);
  assert.ok(a.planted||b.planted);
  assert.ok(a.up>=0&&a.up<=lift+1e-9);
  assert.ok(Math.abs(a.z)<=stride*1.2);
  if(q<=.5){assert.equal(a.up,0);assert.ok(Math.abs(a.z-stride*(1-4*q))<1e-9);}
 }
 for(const q of [0,.5,1]){
  const h=1e-6,a=core.footCycle(q-h,stride,lift),b=core.footCycle(q,stride,lift),c=core.footCycle(q+h,stride,lift);
  assert.ok(Math.abs((b.z-a.z)/h-(c.z-b.z)/h)<1e-4);
  assert.ok(Math.abs(c.up-a.up)<1e-8);
 }
});

test('shared rig maintains fixed anatomical lengths during weight transfer',()=>{
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 for(let w=0;w<=10;w++)for(let u=0;u<=10-w;u++)for(let i=0;i<128;i++){
  const walk=w/10,run=u/10;
  const pose=core.rig('front','run',i/128,150,{walk,run,angle:i*Math.PI/64});
  const j=pose.worldJoints;
  for(const s of ['left','right']){
   assert.ok(Math.abs(distance(j[s+'Hip'],j[s+'Knee'])-.18)<1e-7);
   assert.ok(Math.abs(distance(j[s+'Knee'],j[s+'Foot'])-.19)<1e-7);
   assert.ok(Math.abs(distance(j[s+'Shoulder'],j[s+'Elbow'])-.142)<1e-7);
   assert.ok(Math.abs(distance(j[s+'Elbow'],j[s+'Hand'])-.128)<1e-7);
   if(pose.feet[s].planted)assert.ok(Math.abs(j[s+'Foot'].y)<1e-9);
  }
  assert.equal(pose.headScale,1);
  assert.ok(Math.abs(pose.strideDistance-4*(.095*walk+.155*run)*150)<1e-9);
 }
});
test('steady straight motion exactly offsets stance travel in the forward axis',()=>{
 for(const stride of [.095,.155])for(let i=0;i<50;i++){
  const q=i/100,next=q+.01;
  const a=core.footCycle(q,stride,.05),b=core.footCycle(next,stride,.05);
  assert.ok(Math.abs(b.z-a.z+4*stride*(next-q))<1e-9);
 }
});

 test('relaxed standing stance and opposite arm swing',()=>{
 const idle=core.rig('front','idle',0,108),j=idle.worldJoints;
 for(const side of ['left','right']){assert.ok(j[side+'Hip'].y<-.33);assert.ok(j[side+'Knee'].z<.10);}
 for(const mode of ['walk','run']){const a=core.rig('front',mode,.0,108).worldJoints,b=core.rig('front',mode,.5,108).worldJoints;
 assert.ok(a.leftElbow.z<b.leftElbow.z);assert.ok(a.rightElbow.z>b.rightElbow.z);}
 });

test('standing human silhouette has smaller head, relaxed arms and longer reach',()=>{
 const r=core.rig('front','idle',0,1),j=r.worldJoints;
 assert.equal(r.headRadius,.145);
 for(const s of ['left','right']){
  assert.ok(j[s+'Hand'].y>j[s+'Hip'].y&&j[s+'Hand'].y<j[s+'Knee'].y);
  assert.ok(Math.abs(j[s+'Elbow'].x)>Math.abs(j[s+'Shoulder'].x));
 }
});

test('walking and running arm swing is continuous, opposite and proportionate',()=>{
 for(const mode of ['walk','run'])for(let i=0;i<128;i++){
  const a=core.rig('front',mode,i/128,1),b=core.rig('front',mode,(i+1)/128,1);
  for(const side of ['left','right']){
   const j=a.worldJoints[side+'Elbow'],k=b.worldJoints[side+'Elbow'];
   assert.ok(Math.hypot(j.x-k.x,j.y-k.y,j.z-k.z)<.02);
   assert.ok(Math.abs(a.feet[side].pitch)<=.23);
  }
 }
});

test('pelvis transfers weight smoothly and knee alignment remains anatomically bounded',()=>{
 for(const mode of ['walk','run'])for(let i=0;i<128;i++){
  const r=core.rig('front',mode,i/128,1),n=core.rig('front',mode,(i+1)/128,1);
  assert.ok(Math.abs(r.body.hipTilt)<=.0060001);
  assert.ok(Math.abs(r.body.hipTilt-n.body.hipTilt)<.001);
  for(const s of ['left','right']){
   const j=r.worldJoints,k=j[s+'Knee'],h=j[s+'Hip'];
   assert.ok(Math.abs(k.x-h.x)<.08);
   assert.ok(Math.abs(r.feet[s].pitch-n.feet[s].pitch)<.05);
  }
 }
});

test('walking has double support and running has a brief flight phase without changing stance travel',()=>{
 for(const [walk,run] of [[1,0],[0,1]]){
  const stance=core.stanceFraction(walk,run);let double=0,air=0;
  for(let i=0;i<1000;i++){
   const q=i/1000,a=core.footCycle(q,.1,.04,stance),b=core.footCycle(q+.5,.1,.04,stance);
   if(a.planted&&b.planted)double++;if(!a.planted&&!b.planted)air++;
   if(q+.0001<stance){const n=core.footCycle(q+.0001,.1,.04,stance);assert.ok(Math.abs(n.z-a.z+.00004)<1e-8);}
  }
  if(walk){assert.ok(double>0);assert.equal(air,0);}else{assert.ok(air>0);assert.equal(double,0);}
 }
});

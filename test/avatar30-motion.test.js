'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
test('idle is deterministic, finite and keeps leg and root positions fixed',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');
 for(let i=0;i<1000;i++){const p=m.idlePose(i*.016);assert.deepEqual(p,m.idlePose(i*.016));assert.deepEqual(p.root,[0,0,0]);assert.equal(Object.keys(p.joints).length,18);for(const [k,a] of Object.entries(p.joints)){assert.ok(a.every(Number.isFinite));if(/hip|knee|foot/.test(k))assert.deepEqual(a,[0,0,0]);}}
});
test('transition is continuous and rejects unsupported motions',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');const c=m.createMotionController();const before=c.pose;c.setMode('idle');assert.deepEqual(c.update(0),before);for(let i=0;i<30;i++)c.update(1/60);assert.deepEqual(c.pose,m.idlePose(c.time));const moving=c.pose;c.setMode('neutral');assert.deepEqual(c.update(0),moving);for(let i=0;i<30;i++)c.update(1/60);assert.deepEqual(c.pose,m.neutralPose());assert.throws(()=>c.setMode('unknown'),RangeError);
});

test('walk has double support, bounded joint angles and deterministic targets',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');let double=0;
 for(let i=0;i<1000;i++){const p=m.walkPose(i*m.WALK.cycle/1000);assert.deepEqual(p,m.walkPose(i*m.WALK.cycle/1000));assert.ok(p.contacts.left.planted||p.contacts.right.planted);if(p.contacts.left.planted&&p.contacts.right.planted)double++;for(const a of Object.values(p.joints))assert.ok(a.every(Number.isFinite));for(const side of ['left','right']){const h=p.joints[side+'_hip'][0],k=p.joints[side+'_knee'][0],f=p.contacts[side];const y=m.WALK.upper*Math.cos(h)+m.WALK.lower*Math.cos(h+k)+m.WALK.ankleZ*Math.sin(h+k);const z=-m.WALK.upper*Math.sin(h)-m.WALK.lower*Math.sin(h+k)+m.WALK.ankleZ*Math.cos(h+k);assert.ok(Math.abs(y-(m.WALK.upper+m.WALK.lower+p.root[1]-f.lift))<1e-5);assert.ok(Math.abs(z-f.z-m.WALK.ankleZ)<1e-5);}}
 assert.ok(double>0);
 const c=m.createMotionController();c.setMode('walk');for(let i=0;i<60;i++)c.update(1/60);assert.deepEqual(c.pose,m.walkPose(c.time));
});

test('run has flight without double support and remains deterministic',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');let flight=0;
 for(let i=0;i<1000;i++){const p=m.runPose(i*m.RUN.cycle/1000);assert.deepEqual(p,m.runPose(i*m.RUN.cycle/1000));assert.ok(!(p.contacts.left.planted&&p.contacts.right.planted));if(!p.contacts.left.planted&&!p.contacts.right.planted)flight++;for(const side of ['left','right']){const h=p.joints[side+'_hip'][0],k=p.joints[side+'_knee'][0],f=p.contacts[side];const y=m.WALK.upper*Math.cos(h)+m.WALK.lower*Math.cos(h+k)+m.WALK.ankleZ*Math.sin(h+k);const z=-m.WALK.upper*Math.sin(h)-m.WALK.lower*Math.sin(h+k)+m.WALK.ankleZ*Math.cos(h+k);assert.ok(Math.abs(y-(m.WALK.upper+m.WALK.lower+p.root[1]-f.lift))<1e-5);assert.ok(Math.abs(z-f.z-m.WALK.ankleZ)<1e-5);}}
 assert.ok(flight>0);const c=m.createMotionController();c.setMode('walk');c.update(.1);const before=c.pose;c.setMode('run');assert.deepEqual(c.update(0),before);for(let i=0;i<60;i++)c.update(1/60);assert.deepEqual(c.pose,m.runPose(c.time));
});

test('jump is one-shot, has preparation, flight and landing, resumes every locomotion mode',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');
 for(const mode of ['idle','walk','run']){
  const c=m.createMotionController();c.setMode(mode);for(let i=0;i<60;i++)c.update(1/60);
  const before=c.pose;assert.equal(c.jump(),true);assert.equal(c.jump(),false);assert.deepEqual(c.update(0),before);
  let peak=0,air=false,landing=false;
  for(let i=0;i<120;i++){const p=c.update(1/120);peak=Math.max(peak,p.root[1]);if(p.phase==='air'){air=true;assert.equal(p.contacts.left.planted,false);assert.equal(p.contacts.right.planted,false);}if(p.phase==='land'){landing=true;assert.equal(p.contacts.left.planted,true);}}
  for(let i=0;i<60;i++)c.update(1/60);assert.equal(c.action,null);assert.equal(c.mode,mode);assert.ok(air&&landing&&peak>.39);assert.equal(c.jump(),true);c.cancelAction();assert.equal(c.action,null);
 }
 for(let i=0;i<=1020;i++){const p=m.jumpPose(i/1000,'run');for(const a of Object.values(p.joints))assert.ok(a.every(Number.isFinite));assert.ok(p.root.every(Number.isFinite));}
});

'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
test('idle is deterministic, finite and keeps leg and root positions fixed',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');
 for(let i=0;i<1000;i++){const p=m.idlePose(i*.016);assert.deepEqual(p,m.idlePose(i*.016));assert.deepEqual(p.root,[0,0,0]);assert.equal(Object.keys(p.joints).length,18);for(const [k,a] of Object.entries(p.joints)){assert.ok(a.every(Number.isFinite));if(/hip|knee|foot/.test(k))assert.deepEqual(a,[0,0,0]);}}
});
test('transition is continuous and rejects unsupported motions',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');const c=m.createMotionController();const before=c.pose;c.setMode('idle');assert.deepEqual(c.update(0),before);for(let i=0;i<30;i++)c.update(1/60);assert.deepEqual(c.pose,m.idlePose(c.time));const moving=c.pose;c.setMode('neutral');assert.deepEqual(c.update(0),moving);for(let i=0;i<30;i++)c.update(1/60);assert.deepEqual(c.pose,m.neutralPose());assert.throws(()=>c.setMode('run'),RangeError);
});

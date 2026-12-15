'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createCdnMiddleware,selfContainedGlb}=require('../cdn-media-pilot');
function glb(json){
 const payload=Buffer.from(JSON.stringify(json));
 const len=Math.ceil(payload.length/4)*4;
 const out=Buffer.alloc(20+len,0x20);
 out.writeUInt32LE(0x46546c67,0);out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(len,12);out.writeUInt32LE(0x4e4f534a,16);payload.copy(out,20);
 return out;
}
test('self-contained and external GLB checks',()=>{
 assert.equal(selfContainedGlb(glb({buffers:[{byteLength:0}]})),true);
 assert.equal(selfContainedGlb(glb({images:[{uri:'external.png'}]})),false);
 assert.equal(selfContainedGlb(Buffer.alloc(12)),false);
});
test('default disabled, unknown paths and missing files pass through',async()=>{
 for(const [enabled,req] of [[false,{method:'GET',path:'/party-lab/Golge_GUNCEL_ORTAK_CORE.glb'}],[true,{method:'GET',path:'/api/account'}],[true,{method:'POST',path:'/party-lab/Golge_GUNCEL_ORTAK_CORE.glb'}],[true,{method:'GET',path:'/party-lab/Golge_GUNCEL_ORTAK_CORE.glb'}]]){
   let passed=0;
   await createCdnMiddleware('/nonexistent-cdn-pilot-test',enabled)(req,{},()=>{passed++});
   assert.equal(passed,1);
 }
});

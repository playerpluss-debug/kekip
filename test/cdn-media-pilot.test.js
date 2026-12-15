'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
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
test('redirect only verified, opted-in CORS assets',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'kekip-cdn-'));
 t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const bytes=Buffer.from('sample');
 const hash=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 await fs.writeFile(path.join(root,'image.png'),bytes);
 const manifest={origin:'https://example.invalid',files:{'/image.png':[hash,bytes.length]}};
 const req={method:'GET',path:'/image.png',headers:{'sec-fetch-mode':'cors','sec-fetch-dest':'image'}};
 const invoke=async(m,r=req)=>{
  let result='next';
  await m(r,{set(){},redirect(status,url){result=[status,url];}},()=>{});
  return result;
 };
 const enabled=createCdnMiddleware(root,true,true,manifest);
 assert.equal(await invoke(createCdnMiddleware(root,false,true,manifest)),'next');
 assert.equal(await invoke(createCdnMiddleware(root,true,false,manifest)),'next');
 assert.equal(await invoke(enabled,{...req,headers:{'sec-fetch-mode':'no-cors','sec-fetch-dest':'image'}}),'next');
 assert.equal(await invoke(enabled,{...req,headers:{...req.headers,range:'bytes=0-1'}}),'next');
 assert.equal(await invoke(enabled,{...req,path:'/api/account'}),'next');
 assert.deepEqual(await invoke(enabled),[302,'https://example.invalid/image.png']);
 const versioned=createCdnMiddleware(root,true,true,{...manifest,contentAddressed:true});
 const digest=crypto.createHash('sha256').update(bytes).digest('hex');
 assert.deepEqual(await invoke(versioned),[302,'https://example.invalid/media-v1/'+digest+'/image.png']);
 await fs.writeFile(path.join(root,'image.png'),'change');
 assert.equal(await invoke(createCdnMiddleware(root,true,true,manifest)),'next');
});

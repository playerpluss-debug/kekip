'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const {createCdnMiddleware}=require('./cdn-media-pilot');
test('CDN verifies bytes and preserves incompatible request fallback',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'kekip-cdn-'));
 try{
 const data=Buffer.from('test image bytes');
 const p='/test.webp';
 await fs.writeFile(path.join(root,'test.webp'),data);
 const git=crypto.createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
 const digest=crypto.createHash('sha256').update(data).digest('hex');
 const origin='https://example.invalid';
 const alias='/media-v1/'+digest+p;
 const middleware=createCdnMiddleware(root,true,true,{origin,files:{[p]:[git,data.length,alias]}});
 async function request(headers={},method='GET'){
 let result='fallback';
 await middleware({path:p,method,headers:{'sec-fetch-mode':'cors','sec-fetch-dest':'image',...headers}},{set(){},redirect(code,url){result={code,url};}},()=>{});
 return result;
 }
 assert.deepEqual(await request(),{code:302,url:origin+alias});
 assert.equal(await request({'sec-fetch-mode':'no-cors'}),'fallback');
 assert.equal(await request({range:'bytes=0-2'}),'fallback');
 assert.equal(await request({authorization:'test'}),'fallback');
 assert.equal(await request({},'POST'),'fallback');
 await fs.writeFile(path.join(root,'test.webp'),Buffer.alloc(data.length,0));
 assert.equal(await request(),'fallback');
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

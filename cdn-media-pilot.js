'use strict';
// Opt-in public media only; pinned Pages deployment, exact Git blob equality.
// Do not redirect no-cors images (canvas/WebGL taint), ranges, or credentials.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const snapshot=require('./cdn-media-manifest.json');
function selfContainedGlb(data,total=data.length){
 try{
  if(data.length<20||data.readUInt32LE(0)!==0x46546c67||data.readUInt32LE(4)!==2||data.readUInt32LE(8)!==total||data.readUInt32LE(16)!==0x4e4f534a)return false;
  const len=data.readUInt32LE(12);
  if(len>data.length-20||len>4*1024*1024)return false;
  const json=JSON.parse(data.subarray(20,20+len).toString('utf8'));
  return [...(json.buffers||[]),...(json.images||[])].every(item=>item.uri===undefined||(typeof item.uri==='string'&&item.uri.startsWith('data:')));
 }catch{return false;}
}
async function verifyFile(file,expected,size,glb){
 const hash=crypto.createHash('sha1').update('blob '+size+'\0');
 const sha256=crypto.createHash('sha256');
 let actual=0;
 for await(const chunk of fs.createReadStream(file)){
  actual+=chunk.length;if(actual>size)return false;hash.update(chunk);sha256.update(chunk);
 }
 if(actual!==size||hash.digest('hex')!==expected)return false;
 const digest=sha256.digest('hex');
 if(!glb)return digest;
 const handle=await fs.promises.open(file,'r');
 try{
  const head=Buffer.alloc(20);
  if((await handle.read(head,0,20,0)).bytesRead!==20)return false;
  const length=head.readUInt32LE(12);
  if(length>4*1024*1024||length>size-20)return false;
  const json=Buffer.alloc(20+length);head.copy(json);
  if((await handle.read(json,20,length,20)).bytesRead!==length)return false;
  return selfContainedGlb(json,size)?digest:false;
 }finally{await handle.close();}
}
function createCdnMiddleware(root,enabled=process.env.KEKIP_CDN_ENABLED==='true',imageEnabled=process.env.KEKIP_CDN_IMAGES==='true',manifest=snapshot){
 const checks=new Map();
 let active=0;
 const queue=[];
 const MAX_QUEUED=32;
 function schedule(work){
   if(active>=4&&queue.length>=MAX_QUEUED)return null;
   return new Promise(resolve=>{
     const run=()=>{
       active++;
       Promise.resolve().then(work).catch(()=>false).then(resolve).finally(()=>{
         active--;
         const next=queue.shift();if(next)next();
       });
     };
     if(active<4)run();else queue.push(run);
   });
 }
 async function eligible(p){
   const [expected,size]=manifest.files[p];
   const file=path.join(root,p.slice(1));
   const stat=await fs.promises.stat(file);
   if(!stat.isFile()||stat.size!==size)return false;
   const key=stat.size+':'+stat.mtimeMs+':'+stat.ctimeMs;
   const prev=checks.get(p);
   if(prev?.key===key)return prev.promise;
   // Bound cold-start work and share queued verification for identical files.
   const promise=schedule(()=>verifyFile(file,expected,size,p.endsWith('.glb')));
   if(!promise)return false;
   checks.set(p,{key,promise});
   return promise;
 }
 return async function cdnPilot(req,res,next){
   const p=req.path,headers=req.headers||{};
   if(!enabled||!['GET','HEAD'].includes(req.method)||!Object.hasOwn(manifest.files,p))return next();
   if(!p.endsWith('.glb')&&!imageEnabled)return next();
   if(headers['sec-fetch-mode']!=='cors'||headers.range||headers['if-range']||headers.authorization)return next();
   if(!['empty','image'].includes(headers['sec-fetch-dest']))return next();
   try{
     const digest=await eligible(p);
     if(!digest)return next();
     res.set('Cache-Control','no-store');
     const versioned=manifest.contentAddressed?'/media-v1/'+digest+p:manifest.files[p][2];
     return res.redirect(302,manifest.origin+(typeof versioned==='string'&&/^\/media-v1\/[a-f0-9]{64}\//.test(versioned)&&versioned==='/media-v1/'+digest+p?versioned:p));
   }catch{return next();}
 };
}
module.exports={createCdnMiddleware,selfContainedGlb};

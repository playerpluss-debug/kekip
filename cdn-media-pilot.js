'use strict';
// Pilot: only byte-identical, self-contained public GLB models from the
// confirmed Pages deployment. Default off. No API/session/socket changes.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const origin='https://9165ccad.kekip-assets.pages.dev';
const models=Object.freeze({
 '/party-lab/Golge_GUNCEL_ORTAK_CORE.glb':['5766e295e3cc25ceb733df85ac7ad3ad574aa7ed',19260448],
 '/party-lab/gece/Gece_FaceCore_332.glb':['372ebfa2fac7cec6220c3369042d40f632cf8998',13509736],
 '/party-lab/gece/Gece_Natural_50.glb':['762527951aa4bce3c65d88d13fb447efddeba3c5',13509692],
 '/party-lab/gece/Gece_V73_Uzak.glb':['11f59e32295cdd7e7d385d12d4161854c9a4bdab',9199576]
});
function selfContainedGlb(data){
 if(data.length<20||data.readUInt32LE(0)!==0x46546c67||data.readUInt32LE(4)!==2||data.readUInt32LE(8)!==data.length||data.readUInt32LE(16)!==0x4e4f534a)return false;
 const jsonLength=data.readUInt32LE(12);
 if(jsonLength>data.length-20||jsonLength>4*1024*1024)return false;
 const json=JSON.parse(data.subarray(20,20+jsonLength).toString('utf8'));
 return [...(json.buffers||[]),...(json.images||[])].every(item=>item.uri===undefined||(typeof item.uri==='string'&&item.uri.startsWith('data:')));
}
function createCdnMiddleware(root,enabled=process.env.KEKIP_CDN_ENABLED==='true'){
 const checks=new Map();
 async function eligible(p){
   const [expected,size]=models[p];
   const file=path.join(root,p.slice(1));
   const stat=await fs.promises.stat(file);
   if(!stat.isFile()||stat.size!==size)return false;
   const key=stat.size+':'+stat.mtimeMs;
   const prev=checks.get(p);
   if(prev?.key===key)return prev.promise;
   const promise=(async()=>{
     const bytes=await fs.promises.readFile(file);
     if(bytes.length!==size)return false;
     const hash=crypto.createHash('sha1').update('blob '+size+'\0').update(bytes).digest('hex');
     return hash===expected&&selfContainedGlb(bytes);
   })().catch(()=>false);
   checks.set(p,{key,promise});
   return promise;
 }
 return async function cdnPilot(req,res,next){
   if(!enabled||!['GET','HEAD'].includes(req.method)||!Object.hasOwn(models,req.path))return next();
   try{
     if(!await eligible(req.path))return next();
     // Never cache the redirect; rollback remains possible. The actual bytes
     // use a fixed Pages deployment URL, not the mutable production alias.
     res.set('Cache-Control','no-store');
     return res.redirect(302,origin+req.path);
   }catch{return next();}
 };
}
module.exports={createCdnMiddleware,selfContainedGlb};

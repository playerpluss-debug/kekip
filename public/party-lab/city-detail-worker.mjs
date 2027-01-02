import {MeshoptSimplifier as m} from './meshoptimizer/simplifier.mjs';
const cache=new Map();
let bytes=0;
self.onmessage=async({data:{id,positions,indices}})=>{
 try{
  await m.ready;
  const key=(await Promise.all([positions,indices].map(async a=>
   new Uint32Array(await crypto.subtle.digest('SHA-256',a)).join('.')))).join('/');
  let result=cache.get(key);
  const hit=!!result;
  if(!result){
   const [reduced,error]=m.simplify(indices,positions,3,3*Math.ceil(indices.length/24),.0018,['LockBorder']);
   if(!Number.isFinite(error)||error>.00181||!reduced.length||reduced.length>=indices.length)return postMessage({id});
   result=reduced;
   if(result.byteLength<=8*1024*1024){
    while(bytes+result.byteLength>8*1024*1024){
     const first=cache.keys().next().value;
     bytes-=cache.get(first).byteLength;cache.delete(first);
    }
    cache.set(key,result);bytes+=result.byteLength;
   }
  }
  postMessage({id,result,hit});
 }catch{postMessage({id});}
};

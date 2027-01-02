/* Bounded model warmup and verified public GLB byte cache; native loader validation remains active. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CityBootAssets=api;})(globalThis,()=>{
 function createWarmFetch(fetchImpl=globalThis.fetch,{ttl=30000,schedule=setTimeout,unschedule=clearTimeout}={}){
  let slot=null;
  function clear(){const old=slot;slot=null;if(old){unschedule(old.timer);old.controller.abort();}}
  function warm(url){
   if(slot?.url===url)return;clear();
   const controller=new AbortController(),entry={url,controller,timer:null,promise:null};
   slot=entry;entry.timer=schedule(()=>{if(slot===entry)clear();},ttl);
   entry.promise=Promise.resolve().then(()=>fetchImpl(url,{signal:controller.signal,credentials:'same-origin'})).then(async response=>{
    if(!response.ok)return null;
    const bytes=await response.arrayBuffer();return {ok:true,status:response.status,arrayBuffer:async()=>bytes};
   }).catch(()=>null);
  }
  async function take(url,options={}){
   const signal=options.signal;if(signal?.aborted)throw new Error('Model loading cancelled');
   const entry=slot;if(!entry||entry.url!==url)return fetchImpl(url,options);
   slot=null;unschedule(entry.timer);
   const abort=()=>entry.controller.abort();signal?.addEventListener('abort',abort,{once:true});
   try{const response=await entry.promise;if(signal?.aborted)throw new Error('Model loading cancelled');if(response)return response;}
   finally{signal?.removeEventListener('abort',abort);}
   return fetchImpl(url,options);
  }
  return Object.freeze({warm,take,clear});
 }
 // Only these immutable public models may enter this dedicated cache (42 MB total).
 const MODEL_ASSETS=Object.freeze([
  Object.freeze({path:'/party-lab/gece/Gece_V73_Uzak.glb',bytes:9199576,sha256:'e21343f17eb8bcb123865b5eccc11c41520ef3b9cadd27b77304516460c703d2'}),
  Object.freeze({path:'/party-lab/gece/Gece_Natural_50.glb',bytes:13509692,sha256:'3a8548757934ce78955b34e9c7530d06914476ebd8a755bec3f4c713b6863b47'}),
  Object.freeze({path:'/party-lab/Golge_GUNCEL_ORTAK_CORE.glb',bytes:19260448,sha256:'3f02a7fcb9024341d09e7138395e0063e21885c9b34103c16607006378a103a8'})
 ]);
 const MODEL_CACHE_NAME='kekip-city-public-models-v1';
 function createVerifiedModelFetch({fetchImpl=globalThis.fetch,cacheStorage,cryptoImpl=globalThis.crypto,origin=globalThis.location?.origin,assets=MODEL_ASSETS,lookupTimeoutMs=5000,readTimeoutMs=25000}={}){
  if(cacheStorage===undefined){try{cacheStorage=globalThis.caches;}catch{cacheStorage=null;}}
  const stats={hits:0,misses:0,writes:0,corrupt:0,unavailable:0,hitBytes:0,networkBytes:0};
  let cacheTask;const writes=new Set();
  const records=new Map(assets.map(a=>[a.path+'?asset='+a.sha256,a]));
  const cancelled=signal=>{if(signal?.aborted)throw Error('Model loading cancelled');};
  // Cache access is best-effort; a slow or denied storage backend must not delay City entry indefinitely.
  function bounded(promise,timeout=lookupTimeoutMs){
   let timer;return Promise.race([Promise.resolve(promise).catch(()=>null),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),timeout);})]).finally(()=>clearTimeout(timer));
  }
  function open(){
   if(!cacheStorage?.open||!cryptoImpl?.subtle||!origin)return Promise.resolve(null);
   if(!cacheTask)cacheTask=Promise.resolve().then(()=>cacheStorage.open(MODEL_CACHE_NAME)).then(cache=>{
    // Prune old hashes exclusively from our named public-model cache, never user/site caches.
    Promise.resolve().then(()=>cache.keys()).then(keys=>Promise.all(keys.filter(key=>{try{const url=new URL(key.url??key,origin);return url.origin!==origin||!records.has(url.pathname+url.search);}catch{return true;}}).map(key=>cache.delete(key)))).catch(()=>{});
    return cache;
   }).catch(()=>null);
   return bounded(cacheTask);
  }
  async function valid(bytes,asset){
   if(bytes.byteLength!==asset.bytes)return false;
   const hash=Array.from(new Uint8Array(await cryptoImpl.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
   return hash===asset.sha256;
  }
  const responseFor=bytes=>new Response(bytes,{headers:{'Content-Type':'model/gltf-binary'}});
  const keyFor=url=>origin+url.pathname+url.search;
  function remember(cache,key,response){
   const task=Promise.resolve().then(()=>cache.put(key,response)).then(()=>{stats.writes++;}).catch(()=>{stats.unavailable++;});
   writes.add(task);task.finally(()=>writes.delete(task));
  }
  const inflight=new Map();
  async function load(input,options={}){
   const signal=options.signal;cancelled(signal);
   // Only coalesce default public model GETs. Explicit request options,
   // account APIs and non-manifest URLs retain their own transport.
   if(Object.keys(options).some(k=>k!=='signal')||typeof input!=='string')return read(input,options);
   let url;
   try{url=new URL(input,origin);}catch{return read(input,options);}
   if(url.origin!==origin||url.hash||url.username||url.password||!records.has(url.pathname+url.search))return read(input,options);
   const key=keyFor(url);
   let job=inflight.get(key);
   if(!job){
    const controller=new AbortController();
    job={controller,count:0};inflight.set(key,job);
    job.task=read(input,{signal:controller.signal}).finally(()=>{
     if(inflight.get(key)===job)inflight.delete(key);
    });
   }else stats.joined=(stats.joined||0)+1;
   job.count++;
   let abort;
   try{
    const result=signal?await Promise.race([job.task,new Promise((_,reject)=>{
     abort=()=>reject(Error('Model loading cancelled'));
     signal.addEventListener('abort',abort,{once:true});
     if(signal.aborted)abort();
    })]):await job.task;
    cancelled(signal);
    // Only the last waiter takes the original body. Earlier readers
    // receive independent streams without transferring shared buffers.
    return job.count>1?result.clone():result;
   }finally{
    if(abort)signal.removeEventListener('abort',abort);
    if(--job.count===0&&inflight.get(key)===job){inflight.delete(key);job.controller.abort();}
   }
  }
  async function read(input,options={}){
   const signal=options.signal;cancelled(signal);
   let url,asset;try{url=new URL(input,origin);asset=url.origin===origin&&records.get(url.pathname+url.search);}catch{}
   // Do not intercept API/account requests, unknown digests, other origins, ranges, or explicit cache bypasses.
   if(!asset||url.hash||(options.method&&options.method.toUpperCase()!=='GET')||options.headers||['no-store','reload','no-cache'].includes(options.cache))return fetchImpl(input,options);
   const cache=await open();cancelled(signal);
   if(!cache){stats.unavailable++;return fetchImpl(input,options);}
   const key=keyFor(url);
   const entry=await bounded(Promise.resolve().then(()=>cache.match(key)));cancelled(signal);
   if(entry){
    let bytes,ok=false;const readStart=performance.now();
    try{bytes=await bounded(entry.arrayBuffer().catch(error=>{stats.lastReadError=String(error);return null;}),readTimeoutMs);if(bytes)ok=await valid(bytes,asset);else if(!stats.lastReadError)stats.lastReadError='cache body read timed out';}catch(error){stats.lastReadError=String(error);}
    stats.lastReadMs=Math.round(performance.now()-readStart);
    cancelled(signal);
    if(ok){stats.hits++;stats.hitBytes+=bytes.byteLength;return responseFor(bytes);}
    if(bytes){stats.corrupt++;await bounded(Promise.resolve().then(()=>cache.delete(key)));cancelled(signal);}
    else stats.unavailable++;
   }
   stats.misses++;
   const response=await fetchImpl(input,options);cancelled(signal);
   if(!response.ok||response.status!==200)return response;
   const bytes=await response.arrayBuffer();cancelled(signal);stats.networkBytes+=bytes.byteLength;
   let ok=false;try{ok=await valid(bytes,asset);}catch{}
   cancelled(signal);
   // Return exact fetched bytes even on integrity failure so the original loader rejects them.
   if(ok)remember(cache,key,responseFor(bytes));
   return responseFor(bytes);
  }
  return Object.freeze({fetch:load,stats:()=>({...stats}),whenIdle:()=>Promise.all([...writes])});
 }
 // During the first idle/offline avatar load only, reserve main-thread
 // time for model parsing and decoding. Fast draws are not throttled.
 // An explicit input, a ready actor or online play always bypasses the gate.
 function createStartupFrameBudget({thresholdMs=12,maxPauseMs=400}={}){
  let nextAt=0;
  return Object.freeze({
   shouldYield({now,waiting,interactive=false,worldVisible=true}){
    if(!waiting||interactive||!worldVisible){nextAt=0;return false;}
    return now<nextAt;
   },
   afterFrame({now,cost,waiting,interactive=false}){
    nextAt=waiting&&!interactive&&Number.isFinite(cost)&&cost>thresholdMs?now+Math.min(maxPauseMs,(cost-thresholdMs)*1.25):0;
   },
   reset(){nextAt=0;}
  });
 }
 return Object.freeze({createWarmFetch,createVerifiedModelFetch,MODEL_ASSETS,MODEL_CACHE_NAME,createStartupFrameBudget});
});

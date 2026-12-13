/* One-shot bounded model warmup; original GLB validation remains active. */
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
 return Object.freeze({createWarmFetch});
});

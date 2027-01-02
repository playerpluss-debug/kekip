const {test}=require('node:test');const assert=require('node:assert/strict');
const {createWarmFetch}=require('../public/party-lab/city-boot-assets');
test('one warm fetch is claimed once; different URLs use normal fetch',async()=>{
 let calls=[];const fetcher=async(url)=>{calls.push(url);return {ok:true,status:200,arrayBuffer:async()=>new Uint8Array([7]).buffer};};
 const warm=createWarmFetch(fetcher);warm.warm('a');warm.warm('a');
 assert.deepEqual([...new Uint8Array(await (await warm.take('a')).arrayBuffer())],[7]);
 assert.deepEqual(calls,['a']);await warm.take('a');await warm.take('b');assert.deepEqual(calls,['a','a','b']);
});
test('failed warmup falls back to ordinary request',async()=>{
 let n=0;const warm=createWarmFetch(async()=>{if(++n===1)throw Error('network');return {ok:true};});
 warm.warm('a');assert.equal((await warm.take('a')).ok,true);assert.equal(n,2);
});
test('aborted claim does not retry',async()=>{
 let n=0;const warm=createWarmFetch(async(_url,{signal})=>{n++;return new Promise((_,reject)=>{if(signal.aborted)reject(Error('aborted'));else signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true});});});
 warm.warm('a');const ac=new AbortController();const result=warm.take('a',{signal:ac.signal});ac.abort();await assert.rejects(result,/cancelled/);assert.equal(n,1);
});
const {createVerifiedModelFetch,MODEL_ASSETS,MODEL_CACHE_NAME}=require('../public/party-lab/city-boot-assets');
const {webcrypto,createHash}=require('node:crypto');
const origin='https://kekip.example';
const data=new Uint8Array([103,108,84,70,2,0,0,0]);
const asset={path:'/party-lab/test.glb',bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};
const url=origin+asset.path+'?asset='+asset.sha256;
const bytes=async r=>[...new Uint8Array(await r.arrayBuffer())];
function storage({failOpen=false,failPut=false}={}){
 const entries=new Map();
 const cache={match:async k=>entries.get(k)?.clone(),put:async(k,r)=>{if(failPut)throw Error('quota');entries.set(k,r.clone());},delete:async k=>entries.delete(k?.url??k),keys:async()=>[...entries.keys()].map(url=>({url}))};
 return {entries,cache,open:async name=>{assert.equal(name,MODEL_CACHE_NAME);if(failOpen)throw Error('disabled');return cache;}};
}
function setup(cacheStorage,fetchImpl,extra={}){
 return createVerifiedModelFetch({origin,assets:[asset],cacheStorage,fetchImpl,cryptoImpl:webcrypto,...extra});
}
test('public model whitelist is limited to the three exact immutable assets',()=>{
 assert.equal(MODEL_ASSETS.length,3);
 assert.equal(MODEL_ASSETS.reduce((n,a)=>n+a.bytes,0),41969716);
 assert.equal(new Set(MODEL_ASSETS.map(a=>a.sha256)).size,3);
});
test('cold fetch persists verified bytes, a new page reads them without another network request',async()=>{
 const st=storage();let calls=0;const fetcher=async()=>{calls++;return new Response(data);};
 const cold=setup(st,fetcher);assert.deepEqual(await bytes(await cold.fetch(url)),[...data]);await cold.whenIdle();
 const warm=setup(st,fetcher);assert.deepEqual(await bytes(await warm.fetch(url)),[...data]);assert.equal(calls,1);
 assert.equal(cold.stats().networkBytes,data.length);assert.equal(warm.stats().hitBytes,data.length);assert.equal(warm.stats().hits,1);
});
test('wrong bytes with the correct length are evicted and recovered from network',async()=>{
 const st=storage();st.entries.set(url,new Response(new Uint8Array(data.length)));
 let calls=0;const client=setup(st,async()=>{calls++;return new Response(data);});
 assert.deepEqual(await bytes(await client.fetch(url)),[...data]);await client.whenIdle();assert.equal(calls,1);assert.equal(client.stats().corrupt,1);
 assert.deepEqual(await bytes(st.entries.get(url).clone()),[...data]);
});
test('invalid network bytes, partial responses and unapproved URLs are never stored',async()=>{
 const st=storage();let invalid=true;const client=setup(st,async()=>invalid?new Response(new Uint8Array(data.length)):new Response(data,{status:206}));
 await client.fetch(url);invalid=false;await client.fetch(url);await client.whenIdle();assert.equal(st.entries.size,0);
 const unapproved=setup(st,async()=>new Response(data));for(const input of [url.replace(asset.sha256,'stale'),origin+'/api/account/avatar','https://other.example'+asset.path+'?asset='+asset.sha256,url+'&extra=1'])await unapproved.fetch(input);
 await unapproved.fetch(url,{cache:'no-store'});await unapproved.fetch(url,{headers:{Range:'bytes=0-2'}});await unapproved.whenIdle();assert.equal(st.entries.size,0);
});
test('storage disabled or quota full remains a successful ordinary network load',async()=>{
 for(const st of [null,storage({failOpen:true}),storage({failPut:true})]){
  const c=setup(st,async()=>new Response(data));assert.deepEqual(await bytes(await c.fetch(url)),[...data]);await c.whenIdle();assert.equal(c.stats().hits,0);
 }
});
test('storage lookup timeout falls through; existing abort prevents access and late results',async()=>{
 const st=storage();st.cache.match=()=>new Promise(()=>{});
 let reads=0;const c=setup(st,async()=>{reads++;return new Response(data);},{lookupTimeoutMs:10});
 assert.deepEqual(await bytes(await c.fetch(url)),[...data]);await c.whenIdle();const ac=new AbortController();ac.abort();
 await assert.rejects(c.fetch(url,{signal:ac.signal}),/cancelled/);assert.equal(reads,1);
});
test('parallel warmup starts the face before body completion and claims each only once',async()=>{
 const started=[];let releaseBody;const f=async url=>{started.push(url);if(url==='body')await new Promise(r=>releaseBody=r);return new Response(data);};
 const face=createWarmFetch(f),body=createWarmFetch(f);face.warm('face');const bodyPromise=body.take('body');await new Promise(r=>setImmediate(r));
 assert.deepEqual(new Set(started),new Set(['body','face']));releaseBody();await bodyPromise;assert.deepEqual(await bytes(await face.take('face')),[...data]);assert.equal(started.filter(x=>x==='face').length,1);
});

const {createStartupFrameBudget}=require('../public/party-lab/city-boot-assets');
test('idle startup yields after costly renders, but first frame, input, ready and online paths bypass',()=>{
 const b=createStartupFrameBudget();
 b.afterFrame({now:100,cost:80,waiting:true});
 assert.equal(b.shouldYield({now:110,waiting:true}),true);
 assert.equal(b.shouldYield({now:110,waiting:true,worldVisible:false}),false);
 b.afterFrame({now:200,cost:100,waiting:true});
 assert.equal(b.shouldYield({now:220,waiting:true,interactive:true}),false);
 b.afterFrame({now:300,cost:100,waiting:true});
 assert.equal(b.shouldYield({now:310,waiting:false}),false);
 b.afterFrame({now:400,cost:8,waiting:true});
 assert.equal(b.shouldYield({now:401,waiting:true}),false);
 b.afterFrame({now:500,cost:10000,waiting:true});
 assert.equal(b.shouldYield({now:899,waiting:true}),true);assert.equal(b.shouldYield({now:900,waiting:true}),false);
 b.afterFrame({now:1000,cost:40,waiting:true,interactive:true});
 assert.equal(b.shouldYield({now:1001,waiting:true}),false);
 b.afterFrame({now:1100,cost:50,waiting:true});b.reset();assert.equal(b.shouldYield({now:1101,waiting:true}),false);
});
test('startup gate has explicit first-frame, input, readiness and online safeguards in City entry',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public/party-lab/city.html'),'utf8');
 assert.match(html,/function cityInitialAvatarWaiting\(\)\{[^}]*!cityBootMarks\.has\('avatar-visible'\)[^}]*!window\.CityOnline\?\.online[^}]*getActorStatus\?\.\(\)!=='ready'/);
 assert.match(html,/function cityStartupInteracting\(\)\{[^}]*activity\|\|keys\.size\|\|pointer!==null/);
 assert.match(html,/worldVisible:cityBootMarks\.has\('world-frame'\)/);
});
test('verified model readers share the fetch and can cancel independently',async()=>{
 let calls=0,release;
 const gate=new Promise(resolve=>{release=resolve});
 const c=setup(storage(),async(_,options)=>{
  calls++;await gate;assert.equal(options.signal.aborted,false);
  return new Response(data);
 });
 const ac=new AbortController(),one=c.fetch(url,{signal:ac.signal}),two=c.fetch(url),three=c.fetch(url);
 ac.abort();await assert.rejects(one,/cancelled/);release();
 const results=await Promise.all([two,three].map(async r=>bytes(await r)));
 assert.deepEqual(results,[[...data],[...data]]);assert.equal(calls,1);
});

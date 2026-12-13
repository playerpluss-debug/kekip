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

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../public/party-lab/city-audio-engine.js');
const resolve=globalThis.KEKIPCityAudio.createAudioCdnResolver;
const path='/party-lab/audio/city.ogg',hash='a'.repeat(64);
const url='/media-v1/'+hash+path;
test('uses only Cloudflare manifest and immutable audio URLs; deduplicates requests',async()=>{
 let calls=0;
 const r=resolve(async(u,o)=>{calls++;assert.equal(u,'https://kekip-assets.pages.dev/media-manifest.json');assert.equal(o.credentials,'omit');return {ok:true,json:async()=>({version:1,files:{[path]:{sha256:hash,url,size:100}}})}});
 assert.deepEqual(await Promise.all([r(path),r(path)]),Array(2).fill('https://kekip-assets.pages.dev'+url));
 assert.equal(calls,1);
 await assert.rejects(r('/party-lab/audio/missing.ogg'),/not published/);
 await assert.rejects(r('https://evil.invalid/x.ogg'),/Unapproved/);
});
test('rejects untrusted URLs and fails closed on outage; retry backoff',async()=>{
 const r=resolve(async()=>({ok:true,json:async()=>({version:1,files:{[path]:{sha256:hash,url:'https://evil.invalid/x.ogg',size:100}}})}));
 await assert.rejects(r(path),/not published/);
 let calls=0,now=0;
 const bad=resolve(async()=>{calls++;throw Error('offline')},()=>now);
 await assert.rejects(bad(path),/offline/);await assert.rejects(bad(path),/temporarily/);assert.equal(calls,1);
 now=30001;await assert.rejects(bad(path),/offline/);assert.equal(calls,2);
});

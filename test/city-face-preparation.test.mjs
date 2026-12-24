import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {prepareGeceFaceAsset,NATURAL_FACE_ASSET} from '../public/party-lab/gece-face-core-city.mjs';
const bytes=readFileSync(new URL('../public/party-lab/gece/Gece_Natural_50.glb',import.meta.url));
function fixture(){
 let release,started=0,disposed=0;
 const parse=new Promise(resolve=>release=resolve);
 const scene={parent:null,traverse(fn){fn({geometry:{dispose(){disposed++;}}});}};
 const loader={async parseAsync(buffer){assert.equal(buffer.byteLength,NATURAL_FACE_ASSET.bytes);started++;await parse;return {scene};}};
 const fetchImpl=async()=>new Response(bytes);
 return {loader,fetchImpl,scene,release,started:()=>started,disposed:()=>disposed};
}
const wait=async check=>{for(let i=0;i<100&&!check();i++)await new Promise(r=>setTimeout(r,5));assert.ok(check());};
test('face parsing starts independently, claims exact validated asset once and transfers ownership',async()=>{
 const f=fixture(),h=prepareGeceFaceAsset({...f,natural:true,cryptoImpl:webcrypto});
 await wait(()=>f.started()===1);f.release();assert.equal(await h.take(),f.scene);await assert.rejects(h.take(),/cancelled/);h.dispose();assert.equal(f.disposed(),0);
});
test('cancelled independent face parsing releases decoded resources even if the decoder finishes late',async()=>{
 const f=fixture(),controller=new AbortController(),h=prepareGeceFaceAsset({...f,natural:true,signal:controller.signal,cryptoImpl:webcrypto});
 await wait(()=>f.started()===1);controller.abort();h.dispose();f.release();await assert.rejects(h.take(),/cancelled/);assert.equal(f.disposed(),1);
});
test('discarding an unclaimed completed candidate disposes it without double disposal',async()=>{
 const f=fixture(),h=prepareGeceFaceAsset({...f,natural:true,cryptoImpl:webcrypto});
 await wait(()=>f.started()===1);f.release();await new Promise(r=>setImmediate(r));h.dispose();h.dispose();await assert.rejects(h.take(),/cancelled/);assert.equal(f.disposed(),1);
});
test('invalid face bytes never parse or attach, even if equal length',async()=>{
 const f=fixture(),h=prepareGeceFaceAsset({...f,natural:true,cryptoImpl:webcrypto,fetchImpl:async()=>new Response(new Uint8Array(bytes.length))});
 await assert.rejects(h.take(),/hash/);h.dispose();assert.equal(f.started(),0);
});

import {readAccountCityLook} from '../public/party-lab/city-account-look-read.mjs';
test('the job-local wardrobe read makes a single uncached authoritative character request',async()=>{
 const data={character:'golge',saved:true,look:{colors:{top:'lavender'}}};let calls=0;
 const fetchImpl=async(url,options)=>{calls++;assert.equal(url,'/api/account/home-wardrobe-read');assert.equal(options.method,'POST');assert.equal(options.cache,'no-store');assert.equal(options.credentials,'same-origin');assert.deepEqual(JSON.parse(options.body),{character:'golge'});return new Response(JSON.stringify(data));};
 assert.deepEqual(await readAccountCityLook('golge',{fetchImpl}),data);assert.equal(calls,1);
 const aborted=new AbortController();aborted.abort();assert.equal(await readAccountCityLook('golge',{fetchImpl,signal:aborted.signal}),null);assert.equal(calls,1);
 assert.equal(await readAccountCityLook('golge',{fetchImpl:async()=>new Response(JSON.stringify({...data,character:'gece'}))}),null);
 assert.equal(await readAccountCityLook('golge',{fetchImpl:async()=>new Response(JSON.stringify({...data,saved:false}))}),null);
});

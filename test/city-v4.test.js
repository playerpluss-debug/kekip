'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createCityRooms}=require('../city-motion-core');
const {cityModelVersions,serve,fileFor}=require('../city-models.cjs');
const fs=require('node:fs'),crypto=require('node:crypto'),express=require('express');
test('model install, negotiated bytes, SHA, validators, identity, ranges and unrelated requests',async t=>{
 if(!Object.values(cityModelVersions).every(hash=>fs.existsSync(fileFor(hash))))require('node:child_process').execFileSync(process.execPath,['city-models.cjs']);
 const server=express().use(serve).use(express.static('public')).listen(0,'127.0.0.1');
 await require('node:events').once(server,'listening');
 t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 for(const [path,hash] of Object.entries(cityModelVersions)){
  const url=base+path+'?asset='+hash;
  const r=await fetch(url,{headers:{'accept-encoding':'gzip'}});
  assert.equal(r.headers.get('content-encoding'),'gzip');
  assert.match(r.headers.get('vary'),/Accept-Encoding/i);
  assert.match(r.headers.get('cache-control'),/immutable/);
  assert.equal(crypto.createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex'),hash);
  const head=await fetch(url,{method:'HEAD',headers:{'accept-encoding':'gzip'}});
  assert.equal(head.headers.get('content-length'),r.headers.get('content-length'));
  assert.equal(head.headers.get('etag'),r.headers.get('etag'));
  const range=await fetch(url,{headers:{range:'bytes=0-3'}});
  assert.equal(range.status,206);assert.equal(await range.text(),'glTF');
  const identity=await fetch(base+path,{method:'HEAD',headers:{'accept-encoding':'gzip;q=0, identity'}});
  assert.equal(identity.headers.get('content-encoding'),null);
  assert.doesNotMatch(identity.headers.get('cache-control'),/immutable/);
 }
 const missing=await fetch(base+'/api/account/avatar');
 assert.equal(missing.status,404);assert.equal(missing.headers.get('cache-control'),null);
});
test('24 players share only tick-local chat roster, not input acknowledgements',()=>{
 const rooms=createCityRooms({roomFor:()=>1,maxPlayers:24});
 for(let i=0;i<24;i++)rooms.join('p'+i,'u'+i,'test','gece',{},{scope:'public'});
 const cache=new Map(),first=rooms.view('p1',cache);
 assert.equal(first.chatRoster.length,24);
 assert.equal(first.chatRoster,rooms.view('p2',cache).chatRoster);
 rooms.leave('p2');
 assert.equal(rooms.view('p1',new Map()).chatRoster.length,23);
});
test('detail selection keeps original index, supports restoration and avoids stale geometry',async()=>{
 const {cityDetail}=await import('../public/party-lab/city-detail.mjs');
 const d=cityDetail({}),index={array:new Uint16Array([0,1,2,2,1,0])};
 const g={index,setDrawRange(start,count){this.count=count}};
 const full=index.array.slice(),rows=[{g,index,full,result:new Uint32Array([1,2,0]),small:false}];
 d.select(rows,true);assert.equal(g.count,3);assert.equal(index.array[0],1);
 d.select(rows,false);assert.deepEqual(index.array,full);assert.equal(g.count,Infinity);
 g.index={};d.select(rows,true);assert.deepEqual(index.array,full);d.stop();
});
test('compact snapshots survive dropped movement frames, clear actions and reject wrong rosters',()=>{
 const {compactPlayers,expand}=require('../public/party-lab/city-motion-client');
 const rooms=createCityRooms({roomFor:()=>1});rooms.join('p','u','test');
 const state=rooms.view('p'),previous=structuredClone(state);
 previous.players[0].seat={id:'old'};
 const {players,...head}=state;
 const packet=JSON.parse(JSON.stringify({...head,poses:compactPlayers(players)}));
 assert.deepEqual(expand(packet,previous),state);
 assert.equal(expand(packet,{...previous,scene:'forest'}),null);
 previous.players[0].id='other';assert.equal(expand(packet,previous),null);
});

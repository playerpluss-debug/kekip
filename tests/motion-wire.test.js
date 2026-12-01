'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/party-lab/motion-wire-806'),E=require('../public/party-lab/party-engine-600'),M=require('../public/party-lab/party-map-610'),{createRooms}=require('../party-motion-core');
const roundtrip=x=>JSON.parse(JSON.stringify(x));
function setup(mapId='auction_royal_gallery'){let now=0;const rooms=createRooms(E,M,{mapId,now:()=>now,roomFor:id=>id==='other'?'outside':'room'});for(let i=0;i<8;i++)rooms.join('s'+i,'a'+i,'Oyuncu '+i,{character:i%2?'golge':'gece',selection:{av_hair:'example_hair_'+i,av_top:'example_top',av_bottom:'example_bottom',av_shoes:'example_shoes',av_eye:'example_eye',av_brow:'example_brow'}});return {rooms,tick(){now+=50;rooms.tick(.05);},advance(){now+=50;}};}
test('compact snapshots preserve all room state in every scene',()=>{
 for(const mapId of ['arena_championship','late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery']){
  const {rooms,tick}=setup(mapId),e=W.encodeFactory(),d=W.decodeFactory();
  for(let k=0;k<10;k++){tick();const v=rooms.view('s0'),p=e.encode(v);assert.deepEqual(d.decode(roundtrip(p.packet)).view,roundtrip(v));}
 }
});
test('eight player snapshots reduce payload while retaining all fields and ignoring lost compact packets',()=>{
 const {rooms,tick}=setup(),enc=Array.from({length:8},()=>W.encodeFactory()),dec=Array.from({length:8},()=>W.decodeFactory());let raw=0,compact=0;
 for(let k=0;k<100;k++){if(k%4===0)for(let i=0;i<8;i++)rooms.input('s'+i,{seq:k,x:k<40?(i%2?1:-1):0,y:k<40?-1:0,run:i%3===0});if(k===20)rooms.setLook('s2',{character:'gece',selection:{av_hair:'changed_hair'}});if(k===50)rooms.action('s0',{action:'solo',kind:'paddle'});tick();const shared=new Map();for(let i=0;i<8;i++){const v={...rooms.view('s'+i,shared),broadcast:{phase:'lobby',host:'Oyuncu 0',players:8,seats:8,ready:k>=60?8:0,min:3,max:8,lots:24,automatic:true,canStart:k>=60}},p=enc[i].encode(v);raw+=JSON.stringify(v).length;compact+=JSON.stringify(p.packet).length;if(k%17===0&&k>0&&!p.full)continue;assert.deepEqual(dec[i].decode(roundtrip(p.packet)).view,roundtrip(v));}}
 assert.ok(compact<raw*.65);
});
test('lost metadata is rejected, resync and reconnect recover without applying stale packets',()=>{
 const {rooms}=setup(),e=W.encodeFactory({keyframeTicks:3}),d=W.decodeFactory();const a=e.encode(rooms.view('s0'));assert.ok(a.reliable);assert.ok(d.decode(a.packet).view);
 assert.equal(d.decode(a.packet).error,'stale');rooms.setLook('s1',{character:'golge',selection:{av_hair:'new'}});const lost=e.encode(rooms.view('s0'));assert.ok(lost.reliable);
 assert.equal(d.decode(e.encode(rooms.view('s0')).packet).error,'missing');e.forceFull();const recovered=e.encode(rooms.view('s0'));assert.ok(recovered.reliable);assert.deepEqual(d.decode(roundtrip(recovered.packet)).view,roundtrip(rooms.view('s0')));assert.equal(d.decode(lost.packet).error,'stale');
 d.reset();assert.ok(d.decode(W.encodeFactory().encode(rooms.view('s0')).packet).view);
});
test('metadata includes only the recipient view, and preserves recipient-only invitations',()=>{
 const {rooms}=setup();rooms.join('other','other','Other',null);const d=W.decodeFactory(),v=rooms.view('other'),p=W.encodeFactory().encode(v);assert.equal(d.decode(p.packet).view.players.length,1);assert.equal(p.packet.m.p[0][0],'other');assert.equal(d.decode({...p.packet,q:2,s:'s0'}).error,'invalid');
});
test('periodic keyframes repair missing baselines and malformed indexes do not mutate state',()=>{
 const {rooms}=setup(),e=W.encodeFactory({keyframeTicks:3}),d=W.decodeFactory();e.encode(rooms.view('s0'));const b=e.encode(rooms.view('s0'));assert.equal(d.decode(b.packet).error,'missing');e.encode(rooms.view('s0'));const full=e.encode(rooms.view('s0'));assert.ok(full.full&&!full.reliable);assert.ok(d.decode(full.packet).view);const p=e.encode(rooms.view('s0')).packet;assert.equal(d.decode({...p,p:p.p.map((r,i)=>i===0?[999,...r.slice(1)]:r)}).error,'invalid');assert.ok(d.decode(p).view);
});

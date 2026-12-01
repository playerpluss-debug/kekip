'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const P=require('../public/party-lab/motion-prediction-802'),C=require('../public/party-lab/party-collision-703'),E=require('../public/party-lab/party-engine-600'),M=require('../public/party-lab/party-map-610'),S=require('../public/party-lab/motion-smooth-693'),{createRooms}=require('../party-motion-core');
const map=M.maps.find(m=>m.id==='auction_royal_gallery');
for(const delay of [50,100,200])test('prediction under '+delay*2+' ms simulated round trip',()=>{
 let t=0;const R=createRooms(E,M,{mapId:map.id,roomFor:()=>'room',now:()=>t}),v=R.join('s','a','A',null),actor=v.players[0],p={x:actor.x,y:actor.y},pred=P.create(map,C.move);pred.snapshot(actor,v.ack,v.ackAge,0,p);
 let queue=[],snapshots=[],seq=0,nextPacket=0,stall=0,travel=0;const initial=p.y;
 for(t=10;t<=1500;t+=10){const input={x:0,y:t<=1000?-1:0,run:false};pred.record(input,t);if(t>=nextPacket||t===1010){const packet={seq:seq++,...input};pred.sent(packet.seq,t);queue.push({at:t+delay,packet});nextPacket=t+200;}for(const q of queue.filter(q=>q.at<=t))R.input('s',q.packet);queue=queue.filter(q=>q.at>t);if(t%50===0){R.tick(.05);snapshots.push({at:t+delay,v:R.view('s')});}for(const q of snapshots.filter(q=>q.at<=t))pred.snapshot(q.v.players[0],q.v.ack,q.v.ackAge,t,p);snapshots=snapshots.filter(q=>q.at>t);const before=p.y;pred.step(t,p);if(t>10&&t<delay*2&&input.y&&Math.abs(p.y-before)<.001)stall+=10;if(t===1000)travel=initial-p.y;}
 assert.equal(stall,0);assert.ok(travel>115);assert.ok(Math.abs(R.view('s').players[0].y-p.y)<5);
});
test('prediction freezes on stale connection, resumes on snapshot, and respects holding',()=>{
 const d={x:1000,y:1100},p=P.create(map,C.move);p.snapshot({...d,age:0},-1,null,0,d);p.record({x:0,y:-1},0);p.sent(0,0);p.step(1000,d);const y=d.y;assert.ok(p.step(1100,d).stale);assert.equal(d.y,y);p.snapshot({x:1000,y:1100,age:1,holding:'bench'},0,.1,1200,d);assert.equal(d.y,1100);assert.ok(p.step(1250,d).blocked);p.snapshot({x:1000,y:1100,age:1.05},0,.1,1250,d);p.step(1300,d);assert.ok(d.y<1100);p.reset();assert.equal(p.step(1400,d),null);
});
test('prediction normalizes diagonal input and honors the map boundary',()=>{
 const p=P.create(map,C.move),d={x:map.width-map.margin-1,y:700};p.snapshot({...d,age:0},-1,null,0,d);p.record({x:1,y:0,run:true},0);p.step(300,d);assert.ok(d.x<=map.width-map.margin);assert.ok(Math.abs(Math.hypot(...Object.values(P.normalize({x:1,y:1})).slice(0,2))-1)<.001);
});
test('server acknowledgement age is authoritative and rate-limit rejection cannot alter it',()=>{
 let t=100;const R=createRooms(E,M,{mapId:map.id,roomFor:()=>'room',now:()=>t});assert.equal(R.join('s','a','A',null).ackAge,null);R.tick(.05);assert.equal(R.input('s',{seq:0,x:1,y:0,run:false}),true);assert.equal(R.view('s').ackAge,.05);t+=10;R.tick(.05);assert.equal(R.input('s',{seq:1,x:-1,y:0,run:false}),false);assert.equal(R.view('s').ackAge,.05);assert.equal(R.input('s',{seq:2,x:0,y:0,run:false}),true);assert.equal(R.view('s').ackAge,.1);
});

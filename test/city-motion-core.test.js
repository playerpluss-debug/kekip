'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createCityRooms,SPEED}=require('../city-motion-core');
const world=require('../public/party-lab/city-world-1301');
const get=(rooms,id)=>rooms.view(id).players.find(p=>p.id===id);
test('city authority: normalized movement, shared positions and independent parties',()=>{
 let t=0;
 const rooms=createCityRooms({now:()=>t,roomFor:id=>id==='c'?'other':'party'});
 rooms.join('A','a','A');rooms.join('B','b','B');rooms.join('C','c','C');
 assert.equal(rooms.view('A').players.length,2);
 assert.equal(rooms.view('C').players.length,1);
 const start=get(rooms,'A');
 assert.ok(rooms.input('A',{seq:1,x:1,y:1,run:true}));
 assert.equal(rooms.input('A',{seq:1,x:0,y:0,run:false}),false);
 assert.equal(rooms.input('A',{seq:2,x:2,y:0,run:false}),false);
 for(let i=0;i<20;i++){
  t+=50;rooms.tick(.05);
  const a=get(rooms,'A'),b=rooms.view('B').players.find(p=>p.id==='A');
  assert.deepEqual(a,b);assert.ok(world.free(a.x,a.y));
 }
 const a=get(rooms,'A');
 assert.ok(Math.hypot(a.x-start.x,a.y-start.y)<=SPEED.run+1e-6);
 assert.ok(rooms.input('A',{seq:3,x:0,y:0,run:false}));
 t+=50;rooms.tick(.05);assert.equal(get(rooms,'A').mode,'idle');
});
test('city authority: immediate stop, stale input timeout and party membership removal',()=>{
 let t=0;const membership={a:'party',b:'party'};
 const rooms=createCityRooms({now:()=>t,roomFor:id=>membership[id]});
 rooms.join('A','a','A');rooms.join('B','b','B');
 assert.throws(()=>rooms.join('D','a','A'));
 assert.ok(rooms.input('A',{seq:1,x:1,y:0,run:true}));
 t=10;assert.equal(rooms.input('A',{seq:2,x:1,y:0,run:true}),false);
 assert.ok(rooms.input('A',{seq:3,x:0,y:0,run:false}));
 t=50;rooms.tick(.05);assert.equal(get(rooms,'A').mode,'idle');
 assert.ok(rooms.input('A',{seq:4,x:1,y:0,run:true}));
 t=1600;rooms.tick(.05);assert.equal(get(rooms,'A').mode,'idle');
 membership.b=null;rooms.tick(.05);assert.equal(rooms.view('B'),null);
 t=16000;rooms.tick(.05);assert.equal(rooms.size,0);
});

 test('shop authority rejects remote entry and invalid actions',()=>{
 const rooms=createCityRooms({roomFor:()=> 'party'});rooms.join('A','a','A');
 assert.equal(rooms.shop('A','enter'),false);assert.equal(rooms.shop('A','exit'),false);assert.equal(rooms.shop('A','teleport'),false);assert.equal(rooms.view('A').scene,'city');
 });

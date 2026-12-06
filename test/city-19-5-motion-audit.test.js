'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const world=require('../public/party-lab/city-world-1301.js');
const regions=require('../public/party-lab/city-regions-1601.js');
const {createRooms}=require('../party-motion-core');
const E=require('../public/party-lab/party-engine-600.js');
const M=require('../public/party-lab/party-map-610.js');
const Wire=require('../public/party-lab/motion-wire-806.js');

test('city movement stays in free space across directions and frame intervals',()=>{
 for(let x=3;x<world.WIDTH;x+=4)for(let y=3;y<world.HEIGHT;y+=4){
  if(!world.free(x,y))continue;
  for(let i=0;i<8;i++)for(const dt of [.016,.033,.05]){
   const p={x,y},a=i*Math.PI/4,d=4*dt;
   for(let n=0;n<6;n++){
    world.move(p,Math.cos(a)*d,Math.sin(a)*d);
    assert.ok(world.free(p.x,p.y),'collision '+x+','+y);
   }
  }
 }
});

test('city and forest transition preserves safe spawn and cooldown',()=>{
 const r=regions.create(world);assert.ok(r.validate());
 const p={x:.8,y:14};
 assert.equal(r.advance(p,100,false),null);
 assert.equal(r.advance(p,100,true).to,'forest');
 assert.ok(r.facade.free(p.x,p.y));
 p.x=31;p.y=12.5;
 assert.equal(r.advance(p,500,true),null);
 assert.equal(r.advance(p,1100,true).to,'city');
 assert.ok(world.free(p.x,p.y));
});

test('party motion: two clients share authoritative position, reject stale inputs and recover packet loss',()=>{
 let now=0;
 const rooms=createRooms(E,M,{now:()=>now,roomFor:id=>id==='c'?'other':'shared'});
 rooms.join('A','a','A',null);rooms.join('B','b','B',null);rooms.join('C','c','C',null);
 assert.equal(rooms.view('C').players.length,1);
 const send=Wire.encodeFactory({keyframeTicks:5}),recv=Wire.decodeFactory();
 const initial=send.encode(rooms.view('B')).packet;
 assert.ok(recv.decode(initial).view);
 const start=rooms.view('A').players.find(p=>p.id==='A');
 assert.ok(rooms.input('A',{seq:1,x:1,y:0,run:false}));
 assert.equal(rooms.input('A',{seq:0,x:0,y:0,run:false}),false);
 assert.equal(rooms.input('A',{seq:2,x:2,y:0,run:false}),false);
 for(let i=0;i<10;i++){now+=50;rooms.tick(.05);}
 const a=rooms.view('A'),b=rooms.view('B');
 assert.deepEqual(a.players,b.players);
 assert.ok(a.players.find(p=>p.id==='A').x>start.x);
 assert.equal(a.ack,1);
 const lost=send.encode(b).packet;
 const next=send.encode(b).packet;
 assert.ok(recv.decode(next).view);
 assert.equal(recv.decode(lost).error,'stale');
 const fresh=Wire.decodeFactory();assert.equal(fresh.decode(next).error,'missing');
 send.forceFull();assert.ok(fresh.decode(send.encode(b).packet).view);
 assert.ok(rooms.input('A',{seq:3,x:0,y:0,run:false}));
 const stopped=rooms.view('A').players.find(p=>p.id==='A');
 now+=50;rooms.tick(.05);
 assert.equal(rooms.view('B').players.find(p=>p.id==='A').x,stopped.x);
 rooms.leave('A');assert.equal(rooms.view('B').players.length,1);
 assert.equal(rooms.view('A'),null);
});

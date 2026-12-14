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

test('real door is reachable from party spawn; server entry and exit preserve party isolation',()=>{
 let t=0,seq=0;
 const rooms=createCityRooms({now:()=>t,roomFor:id=>id==='c'?'other':'party'});
 rooms.join('A','a','A');rooms.join('B','b','B');rooms.join('C','c','C');
 const door=world.objects.find(o=>o.action==='shop').entry;
 // Breadth-first search over quarter-unit positions, using exactly the same collision predicate as movement.
 const start=get(rooms,'A'),step=.2,tag=(x,y)=>x+','+y;
 const sx=Math.round(start.x/step),sy=Math.round(start.y/step),queue=[{x:sx,y:sy,path:[]}],seen=new Set([tag(sx,sy)]);
 let route=null;
 for(let i=0;i<queue.length&&i<30000;i++){
  const n=queue[i],p={x:n.x*step,y:n.y*step};
  if(world.nearby(p)?.action==='shop'){route=n.path;break;}
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=n.x+dx,y=n.y+dy,k=tag(x,y);
   if(seen.has(k)||!world.free(x*step,y*step)||Math.hypot(x*step-door.x,y*step-door.y)>30)continue;
   const probe={...p};world.move(probe,dx*step,dy*step);
   if(Math.hypot(probe.x-x*step,probe.y-y*step)>1e-7)continue;
   seen.add(k);queue.push({x,y,path:[...n.path,[dx,dy]]});
  }
 }
 assert.ok(route,'No walkable route to actual shop door');
 for(const [x,y] of route){t+=50;rooms.input('B',{seq:seq+1,x:0,y:0,run:false});rooms.input('C',{seq:seq+1,x:0,y:0,run:false});assert.ok(rooms.input('A',{seq:++seq,x:x*step/(SPEED.run*.05),y:y*step/(SPEED.run*.05),run:true}));rooms.tick(.05);}
 assert.equal(world.nearby(get(rooms,'A'))?.action,'shop');
 assert.ok(rooms.shop('A','enter'));assert.equal(rooms.view('A').scene,'shop-interior');
 assert.equal(rooms.view('A').players.length,1);assert.equal(rooms.view('B').scene,'city');assert.equal(rooms.view('C').players.length,1);
 assert.ok(rooms.shop('A','exit'));assert.equal(rooms.view('A').scene,'city');
 assert.ok(Math.hypot(get(rooms,'A').x-door.x,get(rooms,'A').y-door.y)<1e-8);
});

 test('public capacity, party isolation and detached position resume',()=>{
 let t=0;const rooms=createCityRooms({now:()=>t,maxPlayers:24,roomFor:(id,scope)=>scope==='public'?'public':'party'});
 for(let i=0;i<24;i++)rooms.join('p'+i,i,'P','gece',{},{scope:'public'});
 const all=rooms.view('p0').players;assert.equal(all.length,24);
 for(let i=0;i<all.length;i++){assert.ok(world.free(all[i].x,all[i].y));for(let j=0;j<i;j++)assert.ok(Math.hypot(all[i].x-all[j].x,all[i].y-all[j].y)>=.5,'overlapping spawn '+i+' '+j);}
 assert.throws(()=>rooms.join('full',24,'P','gece',{},{scope:'public'}),/dolu/);
 rooms.join('party',99,'Party');assert.equal(rooms.view('party').players.length,1);
 rooms.input('p0',{seq:0,x:1,y:0,run:false});t+=50;rooms.tick(.05);
 const position=rooms.view('p0').players.find(p=>p.id==='p0'),saved=rooms.detach('p0');
 assert.equal(rooms.view('p1').players.length,23);
 const resumed=rooms.join('new',0,'P','gece',{},{scope:'public',resume:saved}).players.find(p=>p.id==='new');
 assert.equal(resumed.x,position.x);assert.equal(resumed.y,position.y);assert.equal(resumed.mode,'idle');
 assert.equal(rooms.view('new').ack,-1);
 });

test('same-scene snapshots share one immutable-in-practice player array per server tick',()=>{
 const rooms=createCityRooms({roomFor:(id,scope)=>scope==='public'?'public':'party',maxPlayers:24});
 rooms.join('A','a','A','gece',{},{scope:'public'});rooms.join('B','b','B','golge',{},{scope:'public'});rooms.join('C','c','C');
 const cache=new Map(),a=rooms.view('A',cache),b=rooms.view('B',cache),c=rooms.view('C',cache);
 assert.equal(a.players,b.players);assert.notEqual(a.players,c.players);assert.equal(a.self,'A');assert.equal(b.self,'B');
 assert.equal(a.players.length,2);assert.equal(c.players.length,1);
 rooms.leave('B');assert.equal(rooms.view('A',new Map()).players.length,1);assert.equal(a.players.length,2);
});

test('city authority: seating is validated and synchronized; moving releases the bench',()=>{
 const Regions=require('../public/party-lab/city-regions-1601');
 const bench=world.objects.find(o=>o.kind==='bench'&&o.action==='sit');
 assert.ok(bench);
 const rooms=createCityRooms({roomFor:()=> 'party',now:()=>1000});
 for(const [id,account] of [['A','a'],['B','b']])rooms.join(id,account,id,'gece',{}, {resume:{account,key:'party',scope:'party',regions:Regions.create(world),x:bench.entry.x,y:bench.entry.y}});
 rooms.join('C','c','C');
 assert.equal(rooms.seat('C',bench.id),false);
 assert.equal(rooms.seat('A','invalid'),false);
 assert.equal(rooms.seat('A',bench.id),true);
 assert.equal(rooms.view('B').players.find(v=>v.id==='A').seat.id,bench.id);
 assert.equal(rooms.seat('B',bench.id),false);
 assert.equal(rooms.input('A',{seq:1,x:1,y:0,run:false}),true);
 assert.equal(get(rooms,'A').seat,undefined);
 assert.equal(rooms.seat('B',bench.id),true);
 assert.equal(rooms.seat('B',null),true);
 assert.equal(get(rooms,'B').seat,undefined);
});

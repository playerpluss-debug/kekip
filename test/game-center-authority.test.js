'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createCityRooms,SPEED}=require('../city-motion-core');
const world=require('../public/party-lab/city-world-1301');
const get=(rooms,id)=>rooms.view(id).players.find(p=>p.id===id);
test('game center doorway, authoritative entry and exit preserve scene and party isolation',()=>{
 let t=0,seq=0;
 const rooms=createCityRooms({now:()=>t,roomFor:id=>id==='c'?'other':'party'});
 rooms.join('A','a','A');rooms.join('B','b','B');rooms.join('C','c','C');
 const door=world.objects.find(o=>o.action==='games').entry;assert.equal(rooms.shop('A','games-enter'),false);
 // Breadth-first search over quarter-unit positions, using exactly the same collision predicate as movement.
 const start=get(rooms,'A'),step=.2,tag=(x,y)=>x+','+y;
 const sx=Math.round(start.x/step),sy=Math.round(start.y/step),queue=[{x:sx,y:sy,path:[]}],seen=new Set([tag(sx,sy)]);
 let route=null;
 for(let i=0;i<queue.length&&i<30000;i++){
  const n=queue[i],p={x:n.x*step,y:n.y*step};
  if(world.nearby(p)?.action==='games'){route=n.path;break;}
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
 assert.equal(world.nearby(get(rooms,'A'))?.action,'games');
 assert.ok(rooms.shop('A','games-enter'));assert.equal(rooms.view('A').scene,'game-center-interior');
 assert.equal(rooms.view('A').players.length,1);assert.equal(rooms.view('B').scene,'city');assert.equal(rooms.view('C').players.length,1);
 // Walk to the terminal; exit is forbidden away from the doorway.
 for(let i=0;i<18;i++){t+=50;assert.ok(rooms.input('A',{seq:++seq,x:0,y:-1,run:true}));rooms.tick(.05);}
 assert.ok(get(rooms,'A').y<9);assert.equal(rooms.shop('A','exit'),false);
 for(let i=0;i<18;i++){t+=50;assert.ok(rooms.input('A',{seq:++seq,x:0,y:1,run:true}));rooms.tick(.05);}
 assert.ok(rooms.shop('A','exit'));assert.equal(rooms.view('A').scene,'city');
 assert.ok(Math.hypot(get(rooms,'A').x-door.x,get(rooms,'A').y-door.y)<1e-8);
});
test('local room layout, terminal range, collision and exit match shared scene',()=>{const {create}=require('../public/party-lab/city-regions-1601');const region=create(world),w=region.facade,door=world.objects.find(o=>o.action==='games').entry,p={...door};assert.ok(region.requestShop(door,'game-center-interior'));assert.equal(region.advance(p,1000,false).to,'game-center-interior');assert.equal(w.nearby(p),null);w.move(p,0,-3.85);assert.equal(w.nearby(p)?.kind,'game-terminal');w.move(p,0,-4);assert.ok(w.free(p.x,p.y));assert.ok(p.y>7.65);w.move(p,0,5);assert.equal(w.nearby(p)?.kind,'exit');assert.equal(region.advance(p,3000,true).to,'city');assert.deepEqual(p,door);});

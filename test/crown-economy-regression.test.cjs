'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {raceReward,createRace}=require('../arena-world-crown.js');
const {shortCrownOptions,chooseCrown,distances}=require('../crown-routes.cjs');

test('existing KA reward curve and final chaos multiplier are preserved for 2–8 seats',()=>{
 const expected=[[40,25],[40,25,15],[40,25,15,10],[40,25,15,10,3],[40,30,20,15,5,3],[40,30,25,15,10,5,3],[40,30,25,20,15,10,5,3]];
 for(let n=2;n<=8;n++){
  assert.deepEqual(Array.from({length:n},(_,i)=>raceReward(i,n)),expected[n-2]);
  assert.deepEqual(Array.from({length:n},(_,i)=>raceReward(i,n,true)),expected[n-2].map(v=>Math.round(v*1.5)));
  assert.equal(raceReward(n,n),0);
 }
});

test('short matches prioritize a funded walking route and fall back when none exists',()=>{
 const seats=[{slot:0},{slot:1}],walks=[new Map([[5,5],[6,11]]),new Map([[6,4],[7,8]])];
 assert.deepEqual(shortCrownOptions([5,6,7],seats,walks,[0]),[5]);
 assert.deepEqual(shortCrownOptions([5,6,7],seats,walks,[]),[5,6,7]);
 assert.deepEqual(shortCrownOptions([6,7],seats,walks,[0]),[6,7]);
});

test('a short crown never occupies a seat or repeats the removed crown; funded reachable targets take priority',()=>{
 for(let n=2;n<=8;n++)for(let offset=0;offset<44;offset+=3){
  const seats=Array.from({length:n},(_,slot)=>({slot,node:(offset+slot*5)%44+1}));
  const buyers=[0],old=(offset+32)%44+1,existing=[(offset+39)%44+1],rng=(lo,hi)=>lo;
  const maps=seats.map(p=>distances(p.node));
  const occupied=new Set(seats.map(p=>p.node));
  const valid=Array.from({length:44},(_,i)=>i+1).filter(k=>k!==old&&!existing.includes(k)&&!occupied.has(k));
  const eligible=valid.filter(k=>maps.every(m=>m.has(k))&&maps[0].get(k)>2);
  const funded=eligible.filter(k=>maps[0].get(k)>=4&&maps[0].get(k)<=10);
  const crown=chooseCrown(seats,existing,old,rng,[],buyers,true);
  assert.ok(valid.includes(crown));
  if(funded.length)assert.ok(funded.includes(crown));
 }
});

test('blocked offensive card counts as a consumed item without granting a hit or taking cash',()=>{
 const seats=[{slot:0,id:'a',node:1},{slot:1,id:'b',node:1}];
 const items=[4,5],race=createRace(seats,5,()=>items.shift());
 assert.ok(race.use(seats[0],{action:'use',item:9}));race.reset();
 assert.ok(race.use(seats[0],{action:'use',item:4}));race.reset();
 assert.ok(race.use(seats[1],{action:'use',item:9}));race.reset();
 assert.ok(race.use(seats[1],{action:'use',item:5,toSlot:0}));
 const [a,b]=race.snapshot().players;
 assert.equal(a.cash,60);assert.equal(b.cash,60);
 assert.equal(a.shield,false);assert.equal(b.hits,0);assert.equal(b.uses,2);
 assert.deepEqual(b.items,[]);
});

test('Final Chaos prefers a region without an active crown, without relaxing the safe pool',()=>{
 const seats=[{slot:0,node:1},{slot:1,node:1}],region=n=>Math.floor((n-1)*6/44);
 const buyers=[0,1],active=[16];
 for(let i=0;i<60;i++){
  const rng=(a,b)=>b===100?99:a+i%(b-a);
  const n=chooseCrown(seats,active,undefined,rng,[],buyers,false);
  assert.notEqual(region(n),region(active[0]));
  assert.ok(distances(1).get(n)>2);
 }
});
test('client and server crown selection agree for short and long matches with existing crowns',async()=>{
 const client=await import('../public/party-lab/crown-routes.mjs');
 for(let count=2;count<=8;count++)for(const short of [false,true])for(let i=0;i<44;i+=3){
  const seats=Array.from({length:count},(_,slot)=>({slot,node:(i+slot*5)%44+1}));
  const buyers=[0,count-1],active=[(i+17)%44+1],old=(i+25)%44+1;
  const rng=(a,b)=>a+i%(b-a);
  assert.equal(client.chooseCrown(seats,active,old,rng,[],buyers,short),chooseCrown(seats,active,old,rng,[],buyers,short));
 }
});

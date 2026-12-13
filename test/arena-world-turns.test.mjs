import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createBoardMatch,VISUAL_TIMING}=engine;
function harness(count,rolls=[6]){
 let t=1000,i=0;const players=Array.from({length:count},(_,slot)=>({id:'p'+slot,slot}));
 const match=createBoardMatch({players:[...players].reverse(),nodes,now:()=>t,random:(min,max)=>{assert.equal(min,1);assert.equal(max,7);return rolls[i++%rolls.length]},id:'test-match'});
 const request=()=>({matchId:'test-match',turn:match.snapshot().turn});
 return {match,request,advance(v){t=v;return match.tick()},rolls:()=>i};
}
for(const count of [2,4,8])test(count+' players: one roll each, server arrival, then mini game gate',()=>{
 const h=harness(count,[1,6,2,5,3,4]),m=h.match;
 assert.equal(m.snapshot().activeSlot,0);
 for(let slot=0;slot<count;slot++){
  const req=h.request();assert.equal(m.roll('intruder',req).ok,false);
  assert.equal(m.roll('p'+slot,{...req,value:6}).ok,false);
  const r=m.roll('p'+slot,req);assert.equal(r.ok,true);const motion=r.state.motion;
  assert.equal(r.state.players[slot].node,1);assert.equal(motion.path.length,motion.value);
  assert.equal(motion.moveAt-motion.startedAt,VISUAL_TIMING.dice+VISUAL_TIMING.reveal);
  assert.equal(motion.endsAt-motion.moveAt,motion.value*VISUAL_TIMING.step);
  assert.equal(m.roll('p'+slot,req).ok,false);assert.equal(m.nextRound(1),false);
  assert.equal(h.advance(motion.endsAt-1),false);assert.equal(h.advance(motion.endsAt),true);
  assert.equal(m.snapshot().players[slot].node,motion.path.at(-1));assert.equal(m.roll('p'+slot,req).ok,false);
 }
 assert.equal(h.rolls(),count);assert.equal(m.snapshot().phase,'minigame-pending');assert.equal(m.snapshot().activeSlot,null);
 assert.equal(m.roll('p0',h.request()).ok,false);assert.equal(m.nextRound(2),false);
 assert.equal(m.nextRound(1),true);assert.equal(m.nextRound(1),false);assert.equal(m.snapshot().round,2);assert.equal(m.snapshot().activeSlot,0);
});
test('wraparound, disconnect and reconnect preserve authoritative seat and in-flight path',()=>{
 const h=harness(2),m=h.match;
 for(let round=1;round<=8;round++){for(let slot=0;slot<2;slot++){
  const r=m.roll('p'+slot,h.request());assert.equal(r.ok,true);const a=r.state.motion;
  if(round===1&&slot===0){m.setOnline('p0',false);assert.equal(m.snapshot().players[0].online,false);m.setOnline('p0',true);assert.deepEqual(m.snapshot().motion,a);}
  const clone=m.snapshot();clone.motion.path[0]=99;assert.notEqual(m.snapshot().motion.path[0],99);
  h.advance(a.endsAt);assert.equal(m.snapshot().players[slot].node,(round*6)%44+1);
 }assert.equal(m.nextRound(round),true);}
 m.setOnline('p0',false);assert.equal(m.roll('p0',h.request()).error,'OFFLINE');
 m.setOnline('p0',true);assert.equal(m.roll('p0',h.request()).ok,true);
});
test('reject invalid seats and route',()=>{
 assert.throws(()=>createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:0}],nodes}));
 assert.throws(()=>createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes:nodes.map((n,i)=>i===0?{...n,next:1}:n)}));
});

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

test('live-only offline grace: reconnect cancels deadline; automatic roll and rent settle exactly once',()=>{
 let t=1000;const m=createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:3}],nodes,now:()=>t,random:()=>1,economyEnabled:true,offlineTurnMs:45000,id:'offline'});
 const req=action=>({matchId:'offline',turn:m.snapshot().turn,...(action?{action}:{})});
 m.setOnline('a',false);assert.equal(m.snapshot().offlineDeadline,46000);t=45999;assert.equal(m.tick(),false);
 m.setOnline('a',true);assert.equal(m.snapshot().offlineDeadline,null);t+=60000;assert.equal(m.tick(),false);
 assert.equal(m.roll('a',req()).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction('a',req('buy')).ok,true);assert.equal(m.propertyAction('a',req('finish')).ok,true);
 m.setOnline('b',false);const deadline=m.snapshot().offlineDeadline;t=deadline-1;assert.equal(m.tick(),false);t++;assert.equal(m.tick(),true);assert.equal(m.snapshot().motion.slot,3);assert.equal(m.snapshot().motion.value,1);assert.equal(m.snapshot().offlineDeadline,null);
 t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.snapshot().economy.active.due,10);assert.equal(m.snapshot().offlineDeadline,t+45000);
 t+=45000;assert.equal(m.tick(),true);assert.equal(m.snapshot().phase,'minigame-pending');assert.equal(m.snapshot().offlineDeadline,null);assert.deepEqual(m.snapshot().economy.players.map(p=>p.cash),[510,590]);assert.equal(m.tick(),false);
 assert.equal(m.nextRound(1,['a','b']),true);assert.equal(m.snapshot().phase,'await-roll');assert.equal(m.snapshot().offlineDeadline,null);assert.deepEqual(m.snapshot().economy.players.map(p=>p.cash),[570,635]);
});
test('disconnect during movement does not alter dice path; property grace starts on arrival',()=>{
 let t=1000;const m=createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>t,random:()=>6,economyEnabled:true,offlineTurnMs:45000,id:'moving'});
 assert.equal(m.roll('a',{matchId:'moving',turn:1}).ok,true);const motion=m.snapshot().motion;m.setOnline('a',false);assert.deepEqual(m.snapshot().motion,motion);assert.equal(m.snapshot().offlineDeadline,null);
 t=motion.endsAt;m.tick();assert.equal(m.snapshot().phase,'property-action');assert.equal(m.snapshot().offlineDeadline,t+45000);m.setOnline('a',true);assert.equal(m.snapshot().offlineDeadline,null);t+=60000;assert.equal(m.tick(),false);assert.equal(m.propertyAction('a',{matchId:'moving',turn:1,action:'finish'}).ok,true);
});

test('reconnecting on the expired offline deadline cannot revive the turn or rent decision',()=>{
 let t=1000;const m=createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>t,random:()=>1,economyEnabled:true,offlineTurnMs:45000,id:'expired'});
 m.setOnline('a',false);t=m.snapshot().offlineDeadline;
 m.setOnline('a',true);assert.equal(m.snapshot().phase,'moving');assert.equal(m.snapshot().players[0].online,true);
 assert.equal(m.roll('a',{matchId:'expired',turn:1}).ok,false);
 t=m.snapshot().motion.endsAt;m.tick();m.setOnline('a',false);t=m.snapshot().offlineDeadline;
 m.setOnline('a',true);assert.equal(m.snapshot().activeSlot,1);assert.equal(m.snapshot().turn,2);
 assert.equal(m.propertyAction('a',{matchId:'expired',turn:1,action:'finish'}).ok,false);
});
test('production reconnect restores a live grace but never resurrects an expired AFK roll',()=>{
 let t=1000;const m=createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>t,random:()=>1,economyRandom:lo=>lo,crownRace:true,branching:true,maxRounds:15,relaxedDecisions:true});
 m.beginClock();const original=m.snapshot().offlineDeadline;
 m.setOnline('a',false);t+=1000;m.setOnline('a',true);assert.equal(m.snapshot().offlineDeadline,original);
 m.setOnline('a',false);t=m.snapshot().offlineDeadline;
 m.setOnline('a',true);assert.equal(m.snapshot().phase,'moving');assert.equal(m.snapshot().motion.fork,undefined);
 assert.equal(m.roll('a',{matchId:m.snapshot().id,turn:1}).ok,false);
 t=m.snapshot().motion.endsAt;m.tick();m.setOnline('a',false);t=m.snapshot().offlineDeadline;
 m.setOnline('a',true);assert.equal(m.snapshot().activeSlot,1);assert.equal(m.snapshot().turn,2);
});

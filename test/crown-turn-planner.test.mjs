import test from 'node:test';
import assert from 'node:assert/strict';
import {turnWaitInfo,crownPlan,keepPlannedItem} from '../public/party-lab/crown-turn-planner.mjs';
import {primary,alternates,skyways,distances} from '../public/party-lab/crown-routes.mjs';

test('waiting count follows actual rotated round order, including sparse seats',()=>{
 for(const slots of [[1,6],[0,2,4,7],[0,1,3,4,5,7],[0,1,2,3,4,5,6,7]]){
  const players=slots.map(slot=>({slot})),n=slots.length;
  for(let round=1;round<=5;round++){
   const order=slots.map((_,i)=>slots[(i+round)%n]);
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const r=turnWaitInfo({players,turn:(round-1)*n+i+1,activeSlot:order[i],you:order[j]});
    assert.equal(r.kind,j===i?'active':j>i?'waiting':'played');
    assert.equal(r.remaining,j>=i?j-i:null);
   }
  }
 }
 assert.equal(turnWaitInfo({players:[{slot:0}],turn:1,activeSlot:0,you:0}),null);
});
function state(here=6){return {you:0,players:[{slot:0,node:here},{slot:1,node:3}],economy:{price:60,crowns:[1,20],players:[{slot:0,cash:35}],traps:[{slot:0,node:1},{slot:1,node:1},{slot:1,node:3}]}};}
test('route planner distinguishes costly crossing, alternative, opposing traps and missing balance',()=>{
 const s=state(),before=structuredClone(s),r=crownPlan(s,1);
 assert.deepEqual(r.shortest,{path:[6,1],steps:1,crossingCost:9,trapCount:1});
 assert.ok(r.noCrossing.steps>1);assert.equal(r.noCrossing.crossingCost,0);
 assert.equal(r.missing,25);assert.deepEqual(s,before);
 assert.equal(crownPlan(s,2),null);
 assert.equal(crownPlan(state(1),1).shortest.steps,0);
});
test('all valid walking routes agree with board graph, no-crossing alternative avoids charged edges',()=>{
 for(let n=1;n<=44;n++){
  const s=state(n);s.economy.crowns=Array.from({length:44},(_,i)=>i+1);
  for(const target of s.economy.crowns){
   const r=crownPlan(s,target);assert.equal(r.shortest.steps,distances(n).get(target));
   for(const path of [r.shortest.path,r.noCrossing.path]){
    assert.equal(path[0],n);assert.equal(path.at(-1),target);
    for(let i=1;i<path.length;i++)assert.ok([primary.get(path[i-1]),alternates.get(path[i-1])].includes(path[i]));
   }
   assert.equal(r.noCrossing.crossingCost,0);
   for(let i=1;i<r.noCrossing.path.length;i++)assert.notEqual(skyways.get(r.noCrossing.path[i-1])?.to,r.noCrossing.path[i]);
  }
 }
});
test('planned item survives only if the original slot and ID still match',()=>{
 assert.equal(keepPlannedItem([2,9],0,2),0);
 assert.equal(keepPlannedItem([9,2],0,2),null);
 assert.equal(keepPlannedItem([],0,2),null);
 assert.equal(keepPlannedItem([2],null,2),null);
});
test('wait labels follow the server minigame order across non-adjacent seats',()=>{
 const s={players:[0,2,5,7].map(slot=>({slot})),rollOrder:[7,2,0,5],turn:6,activeSlot:2};
 assert.equal(turnWaitInfo({...s,you:7}).kind,'played');
 assert.equal(turnWaitInfo({...s,you:0}).remaining,1);
 assert.equal(turnWaitInfo({...s,you:5}).remaining,2);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {seatOffsets,poseSchedule,followSlot,finalGesture} from '../public/party-lab/arena-world-seat-layout.mjs';
test('stable formation separates all 2–8 players by at least 0.90 world units',()=>{
 for(let count=2;count<=8;count++){
  const slots=Array.from({length:count},(_,i)=>i),a=seatOffsets(slots);
  assert.deepEqual(a,seatOffsets([...slots].reverse()));
  for(let i=0;i<count;i++){assert.ok(Math.hypot(a[i].x,a[i].z)<=1.18);for(let j=i+1;j<count;j++)assert.ok(Math.hypot(a[i].x-a[j].x,a[i].z-a[j].z)>=.90-1e-9);}
 }
 assert.throws(()=>seatOffsets([1,1]));assert.throws(()=>seatOffsets([0,8]));
});
test('idle work is reduced but active animation and transitions are never throttled',()=>{
 let frame=poseSchedule(null,{time:0,mode:'idle',slot:0,count:8}),updates=1;
 for(let t=16;t<=1000;t+=16){const next=poseSchedule(frame,{time:t,mode:'idle',slot:0,count:8});if(next){frame=next;updates++;}}
 assert.ok(updates<=11);assert.ok(updates>=9);
 const run=poseSchedule(frame,{time:1001,mode:'run',slot:0,count:8});assert.ok(run);
 assert.ok(poseSchedule(run,{time:1002,mode:'run',slot:0,count:8}));assert.ok(poseSchedule(run,{time:1002,mode:'idle',slot:0,count:8}));
});

test('Automatic camera follows the active seat after movement; manual focus stays on own seat',()=>{
 const state={phase:'moving',you:1,activeSlot:0,motion:{slot:0}};
 assert.equal(followSlot(state,'active'),0);assert.equal(followSlot(state,'self'),1);
 const stopped={...state,phase:'property-action',motion:null};assert.equal(followSlot(stopped,'active'),0);
 assert.equal(followSlot(stopped,'off'),null);assert.equal(followSlot({...stopped,phase:'finished'},'active'),null);
});
test('Final gestures retain their timeline when presence snapshots arrive',()=>{
 const state={phase:'finished',serverTime:1000,standings:[{slot:0,rank:1},{slot:1,rank:2}]};
 assert.deepEqual(finalGesture(state,0,2100,1000),{kind:'dance',age:1.1});
 assert.deepEqual(finalGesture({...state,serverTime:2000},0,2100,1000),{kind:'dance',age:1.1});
 assert.deepEqual(finalGesture(state,1,2100,1000),{kind:'clap',age:1.1});
});

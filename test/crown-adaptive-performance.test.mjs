import test from 'node:test';
import assert from 'node:assert/strict';
import {frameBudget,adaptiveScale} from '../public/party-lab/crown-frame-budget.mjs';
import {economyRenderKey} from '../public/party-lab/crown-ui.mjs';

test('adaptive resolution falls under persistent load and recovers gradually',()=>{
 for(const cap of [.75,1,1.5]){
  let state={scale:cap,slow:0,fast:0};
  for(let i=0;i<240;i++)state=adaptiveScale(state,55,cap);
  assert.equal(state.scale,.75);
  for(let i=0;i<2400;i++)state=adaptiveScale(state,16,cap);
  assert.equal(state.scale,cap);
  assert.deepEqual(adaptiveScale({scale:cap,slow:23,fast:0},1000,cap),{scale:cap,slow:0,fast:0});
 }
});

test('GPU frame gate never submits another pending fence and stops during context loss',()=>{
 let lost=false,submitted=0,released=0;
 const gl={TIMEOUT_EXPIRED:1,WAIT_FAILED:2,SYNC_GPU_COMMANDS_COMPLETE:3,isContextLost:()=>lost,
  fenceSync:()=>++submitted,deleteSync:()=>released++,clientWaitSync:()=>1,flush(){}};
 const gate=frameBudget(gl);
 assert.equal(gate.ready(0),true);gate.submit(0);gate.submit(1);assert.equal(submitted,1);
 assert.equal(gate.ready(20),false);assert.equal(gate.ready(1001),true);assert.equal(released,1);
 lost=true;assert.equal(gate.ready(1002),false);gate.submit(1002);assert.equal(submitted,1);
 lost=false;assert.equal(gate.ready(1003),true);gate.dispose();
});

test('HUD signature ignores heartbeat-only changes but includes authoritative economy and position changes',()=>{
 const state={matchId:'a',connected:true,you:0,turn:1,phase:'await-roll',activeSlot:0,players:[{slot:0,node:1,name:'A'}],economy:{serial:1,players:[{slot:0,cash:50}]}};
 assert.equal(economyRenderKey(state),economyRenderKey({...state,serverTime:100,revision:10,received:20}));
 assert.notEqual(economyRenderKey(state),economyRenderKey({...state,players:[{slot:0,node:2,name:'A'}]}));
 assert.notEqual(economyRenderKey(state),economyRenderKey({...state,economy:{serial:1,players:[{slot:0,cash:60}]}}));
});

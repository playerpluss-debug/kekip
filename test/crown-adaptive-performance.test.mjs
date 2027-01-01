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

test('viewport caps respond to rotation and preserve explicit quality preferences',async()=>{
 const {qualityPixelCap}=await import('../public/party-lab/crown-frame-budget.mjs');
 assert.equal(qualityPixelCap(390,844,3),1);
 assert.equal(qualityPixelCap(844,390,3),1.5);
 assert.equal(qualityPixelCap(390,844,3,{puzzle:true}),1.5);
 assert.equal(qualityPixelCap(390,844,3,{quality:'high'}),2);
 assert.equal(qualityPixelCap(1280,720,2,{quality:'eco'}),.85);
 assert.equal(qualityPixelCap(1280,720,1),1);
 assert.equal(qualityPixelCap(390,844,.6),.6);
});
test('diagnostics measure actual frame intervals, separate scenes and ignore hidden-tab gaps',async()=>{
 const {frameMonitor}=await import('../public/party-lab/crown-frame-budget.mjs');
 const m=frameMonitor();let sample;
 assert.equal(m.record(0,2,'board'),null);
 for(let t=20;t<=1000;t+=20){if(t===100)m.skip();sample=m.record(t,2,'board');}
 assert.deepEqual(sample,{scene:'board',fps:50,gpuWaitSkips:1,meanCpuMs:2,p95FrameMs:20});
 assert.equal(m.record(1020,8,'glass'),null);
 for(let t=1070;t<=2020;t+=50)sample=m.record(t,8,'glass');
 assert.deepEqual(sample,{scene:'glass',fps:20,gpuWaitSkips:0,meanCpuMs:8,p95FrameMs:50});
 m.reset();assert.equal(m.record(50000,3,'glass'),null);
 for(let t=50020;t<=51000;t+=20)sample=m.record(t,3,'glass');
 assert.equal(sample.p95FrameMs,20);assert.equal(sample.fps,50);
});

test('automatic shadow cadence refreshes immediately on state change and limits quiet shadow passes',async()=>{
 const {shadowRefresh}=await import('../public/party-lab/crown-frame-budget.mjs');
 assert.equal(shadowRefresh(null,0,false),true);
 assert.equal(shadowRefresh(0,16,false),false);
 assert.equal(shadowRefresh(0,79,false),false);
 assert.equal(shadowRefresh(0,80,false),true);
 assert.equal(shadowRefresh(0,32,true),false);
 assert.equal(shadowRefresh(0,33,true),true);
 assert.equal(shadowRefresh(100,101,false,true),true);
});

test('severe GPU stalls reduce only the render buffer and recover after sustained fast frames',()=>{
 let state={scale:1,slow:0,fast:0};
 for(let i=0;i<9;i++)state=adaptiveScale(state,245,1);
 assert.equal(state.scale,.5);
 for(let i=0;i<1200;i++)state=adaptiveScale(state,16,1);
 assert.equal(state.scale,1);
});

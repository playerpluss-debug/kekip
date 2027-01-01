import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/first-light/three-170.mjs';
import {mountBoardSync} from '../public/party-lab/arena-world-sync.mjs';
import {CARD_MS} from '../public/party-lab/crown-stunts.mjs';
import {flightProgress} from '../public/party-lab/crown-camera.mjs';

test('a packet received just after the frame timestamp still tracks the arrow and shows seat zero at impact',async()=>{
 const handlers={},socket={connected:true,on(k,f){handlers[k]=f},connect(){},disconnect(){},off(){}};
 globalThis.window={io:()=>socket,addEventListener(){},removeEventListener(){}};
 const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx}),addEventListener(){},removeEventListener(){}};
 const controls=new T.EventDispatcher(),camera=new T.PerspectiveCamera(39,1.6,.1,500);
 Object.assign(controls,{enabled:true,target:new T.Vector3(),update(){camera.lookAt(this.target);camera.updateMatrixWorld()}});
 const nodes=[{id:1,x:0,y:.34,z:0,yaw:0},{id:2,x:48,y:.34,z:16,yaw:0}];
 const board=mountBoardSync({T,renderer:{},scene:new T.Scene(),controls,camera,nodes,onState(){}});
 await Promise.resolve();
 for(const aspect of [1.6,.46]){
  camera.aspect=aspect;camera.updateProjectionMatrix();camera.position.set(4,12,10);
  const turn=aspect===1.6?1:2;
  const snapshot=(used)=>({id:'m',revision:turn*2+Number(used),serverTime:1000,phase:'await-roll',turn,round:1,activeSlot:1,you:1,
   players:[{slot:1,node:1},{slot:0,node:2}],economy:{race:true,branching:true,used,serial:turn*2+Number(used),itemCue:used?10:null,itemTarget:used?0:null,players:[{slot:1,hp:100},{slot:0,hp:used?68:100}]}});
  handlers['board:state'](snapshot(false));board.update(performance.now());
  handlers['board:state'](snapshot(true));const start=board.stats.cardCue.start;
  for(const u of [-.001,0,.25,.36,.44,.55,.62,.83,.94,1.24]){
   board.update(start+CARD_MS*u);controls.update();
   if(u>=.36&&u<1){
    const v=flightProgress(10,u);
    const point=new T.Vector3(48*v,1.34+1.65*Math.sin(v*Math.PI),16*v).project(camera);
    assert.ok(Math.abs(point.x)<.6&&Math.abs(point.y)<.6&&Math.abs(point.z)<1,JSON.stringify({aspect,u,point}));
   }
  }
  assert.ok(controls.target.x<2);
 }
 board.dispose()
});

test('alternating rolls, delayed motion and walk keep the authoritative seat in frame',async()=>{
 const handlers={},socket={connected:true,on(k,f){handlers[k]=f},connect(){},disconnect(){},off(){}};
 globalThis.window={io:()=>socket,addEventListener(){},removeEventListener(){}};
 const ctx=new Proxy({createLinearGradient:()=>ctx,createRadialGradient:()=>ctx},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx}),addEventListener(){},removeEventListener(){}};
 const controls=new T.EventDispatcher(),camera=new T.PerspectiveCamera(39,1.6,.1,500);
 Object.assign(controls,{enabled:true,target:new T.Vector3(),update(){camera.lookAt(this.target);camera.updateMatrixWorld()}});
 const nodes=[0,1,2,3].map(i=>({id:i+1,x:i*3,y:.34,z:i,yaw:0}));
 const routeBetweenStops=(a,b,u)=>({x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,y:.34});
 const board=mountBoardSync({T,renderer:{},scene:new T.Scene(),controls,camera,nodes,onState(){},routeBetweenStops});
 await Promise.resolve();camera.position.set(4,12,10);
 for(const turn of [1,2,3,4]){
  const slot=turn%2,from=slot+1,start=turn*4000;
  const motion={slot,turn,from,startedAt:start,moveAt:start+1300,endsAt:start+2300,value:2,path:[from+1,from+2],stepMs:500};
  handlers['board:state']({id:'roll',turn,revision:turn,round:turn,phase:'moving',motion,activeSlot:slot,you:0,
    serverTime:start+(turn%2?0:360),players:[{slot:0,node:1},{slot:1,node:2}],
    economy:{race:true,branching:true,players:[{slot:0,hp:100},{slot:1,hp:100}]}});
  const t=performance.now();
  for(let ms=0;ms<=1900;ms+=16){
   const previous=camera.position.clone();
   board.update(t+ms);controls.update();
   assert.equal(board.stats.visual.followSlot,slot);
   if(ms>320)assert.equal(board.stats.visual.cameraFraming.visible,true);
   if(ms>32)assert(camera.position.distanceTo(previous)<1.8);
  }
 }
 board.dispose?.();
});

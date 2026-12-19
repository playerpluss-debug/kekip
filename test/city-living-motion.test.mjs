import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {advance,glance,renderPose} from '../public/party-lab/city-living-motion.mjs';

const scene=time=>({time,motion:true,origin:{x:0,y:0},others:[{x:1,y:0}],weather:{rain:1}});
test('attention ignores people behind, out of range or at the same point',()=>{
 const {origin,others}=scene(0);
 assert.equal(glance(origin,[origin,{x:-1,y:-1},{x:4,y:1}],0),0);
 assert.ok(glance(origin,others,0)>0);
 assert.ok(glance(origin,[{x:0,y:1}],0)<0);
});
test('glance fades, turns wrap and motion settles at different raster rates',()=>{
 for(const hz of [8,12,30]){
  const s={};
  for(let i=0;i<=2*hz;i++)advance(s,scene(i/hz),0,'idle',true);
  assert.ok(s.look>.45&&s.rain>.99);
  for(let i=2*hz+1;i<=4*hz;i++)advance(s,scene(i/hz),0,'idle',true);
  assert.ok(s.look<.01);
  advance(s,scene(5),Math.PI-.01,'run',false);
  advance(s,scene(5+1/hz),-Math.PI+.01,'run',false);
  assert.ok(s.bank>0&&s.bank<.05&&s.lean>0);
  for(let i=2;i<=hz;i++)advance(s,scene(5+i/hz),0,'idle',false);
  assert.ok(s.lean<.001);
 }
});
test('both rigs restore exact poses on exceptions and respect actions and accessibility',()=>{
 for(const id of ['geceGLB','golgeGLB']){
  const model=new T.Group(),rig={model,[id]:true};
  for(const name of ['spine','chest','neck','head','shoulder_L','shoulder_R','hips']){
   const n=new T.Bone();n.name=name;model.add(n);
  }
  const frame={animation:{mode:'idle'}};
  const changed=()=>model.children.some(b=>b.quaternion.w!==1);
  renderPose(T,rig,scene(0),0,frame,()=>{});
  assert.throws(()=>renderPose(T,rig,scene(.1),0,frame,()=>{
   assert.ok(changed());assert.equal(model.getObjectByName('hips').quaternion.w,1);
   throw Error('draw failed');
  }),/draw failed/);
  assert.equal(changed(),false);
  for(const action of ['jump','seated','wave','fishing',null]){
   renderPose(T,rig,{...scene(.2),motion:!!action},0,{animation:{mode:'idle',action}},()=>assert.equal(changed(),false));
  }
 }
});
test('one ground ring per half cycle, no jump, teleport or reduced-motion trails',()=>{
 let rings=0;
 const p={x:0,y:0},g={save(){},restore(){},beginPath(){},ellipse(){rings++},stroke(){}};
 const ctx={document:{documentElement:{classList:{add(){}}}},W:{sceneId:'city'},activity:null,p,g,P:()=>[0,0],zoom:1,location:{search:''},URLSearchParams};
 vm.runInNewContext(readFileSync(new URL('../public/party-lab/city-living-world.js',import.meta.url),'utf8'),ctx);
 const {sampleGait,footfall}=ctx.CityLivingWorld;
 function tick(t,x,phase,action=null,still=false){
  p.x=x;footfall(t,2,still,{rain:1});
  sampleGait({animation:{mode:'walk',action},mixamoWalking:{active:true,phase}},'gece');
 }
 tick(0,0,.4);tick(50,.1,.55);tick(100,.2,.65);
 assert.equal(rings,1);
 tick(600,.3,.1,'jump');tick(650,.4,.6);tick(700,5,.1);tick(750,5.1,.6);tick(800,5.2,.7,null,true);
 assert.equal(rings,1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {portraitKey,portraitLighting,withThreads} from '../public/party-lab/city-living-portrait.mjs';
import {advance} from '../public/party-lab/city-living-motion.mjs';
import {createHairMotionState} from '../public/party-lab/city-hair-motion.mjs';

const scene=(shadowX,weather={})=>({scene:'city',sun:{shadowX,warm:.21},weather});
test('actor lighting buckets follow sun direction, weather and scene',()=>{
 assert.equal(portraitKey(null),0);
 assert.equal(portraitKey({...scene(.3),scene:'forest'}),0);
 const key=portraitKey(scene(.3));
 assert.equal(key,portraitKey(scene(.301)));
 assert.notEqual(key,portraitKey(scene(-.3)));
 assert.notEqual(key,portraitKey(scene(.3,{rain:1})));
 const lights=[new T.DirectionalLight(),new T.DirectionalLight(),new T.DirectionalLight(),new T.HemisphereLight()];
 const renderer={toneMappingExposure:.94};
 const paint=portraitLighting(T,...lights,renderer);
 const snapshot=()=>lights.map(l=>[l.position.toArray(),l.color.toArray(),l.intensity,renderer.toneMappingExposure]);
 const original=snapshot();
 assert.throws(()=>paint(key,.5,()=>{
  assert.ok(lights[0].position.x<0);
  assert.ok(lights[2].intensity>2);
  throw Error('interrupted');
 }),/interrupted/);
 assert.deepEqual(snapshot(),original);
 paint(portraitKey(scene(-.8)),0,()=>assert.ok(lights[0].position.x>0));
 assert.deepEqual(snapshot(),original);
});

test('embroidery belongs only to the native tee and releases the material after a draw',()=>{
 for(const gece of [false,true]){
  const mesh=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial());
  mesh.name=gece?'Top_continuous_sleeves':'Base_tee';
  const rig={model:mesh,geceGLB:gece,golgeGLB:!gece},env={},base=mesh.material;
  const unchanged=()=>assert.equal(mesh.material,base);
  withThreads(rig,env,false,unchanged);
  withThreads({...rig,cityClothing:{}},env,true,unchanged);
  base.userData.kekipClothingColor=true;withThreads(rig,env,true,unchanged);
  delete base.userData.kekipClothingColor;
  assert.equal(env.stitches,undefined);
  let embroidered;
  withThreads(rig,env,true,()=>{embroidered=mesh.material;assert.notEqual(embroidered,base);});
  unchanged();
  assert.throws(()=>withThreads(rig,env,true,()=>{
   assert.equal(mesh.material,embroidered);throw Error('cancel');
  }),/cancel/);
  unchanged();assert.equal(env.stitches.size,1);
 }
});

test('stopping decays without lingering on a resumed clip, wind stays on loose hair',()=>{
 for(const hz of [8,12,30]){
  const s={},env={weather:{},origin:{x:0,y:0},others:[]};
  for(let i=0;i<=hz*2;i++){
   advance(s,{...env,time:i/hz},0,i<=hz?'run':'idle',true);
   if(i===hz+1)assert.ok(s.settle>.15);
  }
  assert.ok(Math.abs(s.settle)<.003);
  advance(s,{...env,time:8},0,'idle',true);
  assert.equal(s.settle,0);
 }
 const hair=createHairMotionState('longNatural');
 hair.step({time:0});
 assert.ok(hair.step({time:.1,breeze:1}).x>0);
 hair.reset();
 assert.equal(hair.step({time:1,breeze:1,action:'seated'}).x,0);
 assert.equal(createHairMotionState('bunsNatural'),null);
});

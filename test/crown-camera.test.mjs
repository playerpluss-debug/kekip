import test from 'node:test';
import assert from 'node:assert/strict';
import {boardCameraFrame,cameraEase} from '../public/party-lab/crown-camera.mjs';
test('responsive turn camera gives close dice shots and readable junctions',()=>{
 for(const aspect of [.38,.46,.56,1,1.33,1.77,2.4]){
  const phases=['idle','roll','walk','arrival','fork'];
  const frames=Object.fromEntries(phases.map(phase=>[phase,boardCameraFrame({aspect,fov:39,phase})]));
  for(const f of Object.values(frames)){
   assert.ok(Object.values(f).every(Number.isFinite));
   assert.ok(f.distance>=9&&f.distance<=40);
   assert.ok(f.elevation>0&&f.elevation<1);
   assert.ok(f.targetY>0);
  }
  assert.ok(frames.roll.distance<frames.walk.distance);
  assert.ok(frames.fork.distance>frames.walk.distance);
  const width=frames.fork.distance*2*Math.tan(39*Math.PI/360)*aspect;
  assert.ok(width>=8-1e-9);
 }
});
test('smooth camera interpolation is bounded, frame-rate aware and reduced-motion safe',()=>{
 assert.equal(cameraEase(0),0);
 assert.ok(cameraEase(.016)>0&&cameraEase(.016)<cameraEase(.033));
 assert.equal(cameraEase(10),cameraEase(.1));
 assert.equal(cameraEase(-1),0);
 assert.equal(cameraEase(NaN),0);
 assert.equal(cameraEase(.016,true),1);
 const one=cameraEase(.032),two=cameraEase(.016);
 assert.ok(Math.abs(one-(1-(1-two)**2))<1e-12);
});

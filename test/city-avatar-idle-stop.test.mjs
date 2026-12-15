import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityAvatar30Adapter} from '../public/party-lab/city-avatar-30-adapter.mjs';
import {idlePose} from '../public/party-lab/avatar30-motion.mjs';

test('release exits both gaits even with residual position correction',()=>{
 for(const run of [false,true]){
  const a=createCityAvatar30Adapter();
  a.setWalkingProfile({modelSpeed:1,duration:1});
  a.setRunningProfile({modelSpeed:2,duration:.8});
  for(let i=0;i<20;i++){
   const f=a.advance({dx:run?4:2,dt:.025,run,movementIntent:true});
   assert.equal(f.mode,run?'run':'walk');
  }
  const f=a.advance({dx:.2,dy:.03,dt:.025,run,movementIntent:false,intentYaw:0});
  assert.equal(f.mode,'idle');assert.equal(f.animation.mode,'idle');
  assert.equal(f.mixamoWalking.active,false);assert.equal(f.mixamoRunning.active,false);
  assert.deepEqual(f.pose,idlePose(f.animation.time));
  for(const leg of ['left','right'])for(const joint of ['hip','knee','foot'])assert.deepEqual(f.pose.joints[leg+'_'+joint],[0,0,0]);
 }
});
test('tiny residual motion remains idle, actual movement still animates',()=>{
 const a=createCityAvatar30Adapter();
 assert.equal(a.advance({dx:.001,dt:.025}).mode,'idle');
 assert.equal(a.advance({dx:2,dt:.025,movementIntent:true}).mode,'walk');
});
test('release does not cancel an active jump or seated pose',()=>{
 const a=createCityAvatar30Adapter();
 a.advance({dx:2,dt:.025,movementIntent:true});
 assert.equal(a.jump(),true);
 const airborne=a.advance({dx:.05,dt:.025,movementIntent:false});
 assert.equal(airborne.action,'jump');
 for(let i=0;i<50;i++)a.advance({dt:.025,movementIntent:false});
 const seat=a.advance({dt:.025,seated:true,movementIntent:false});
 assert.equal(seat.action,'sitting');
});

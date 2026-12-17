import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraFollowContext,nextFollowMode,liveFollowMode,insideFollowFrame,shouldRescueFollow} from '../public/party-lab/crown-camera-follow.mjs';
const idle={id:'test',turn:1,phase:'await-roll',activeSlot:0,you:1,economy:{branching:true}};
const moving={...idle,phase:'moving',motion:{slot:0}};
const own={...idle,turn:2,activeSlot:1};
const ownMoving={...own,phase:'moving',motion:{slot:1}};
test('spectator view persists through rival roll, arrival and successive rival turns',()=>{
 for(const mode of ['off','self']){
  assert.equal(nextFollowMode(idle,{...idle,revision:5},mode),mode);
  assert.equal(nextFollowMode(idle,moving,mode),mode);
  assert.equal(nextFollowMode(moving,{...moving,phase:'property-action'},mode),mode);
  assert.equal(nextFollowMode(moving,{...idle,turn:2,activeSlot:2},mode),mode);
  assert.equal(nextFollowMode(moving,own,mode),'active');
 }
});
test('own roll returns to tracking unless the player is still dragging',()=>{
 assert.equal(nextFollowMode(own,ownMoving,'off'),'active');
 assert.equal(nextFollowMode(own,ownMoving,'self'),'active');
 assert.equal(nextFollowMode(own,ownMoving,'off',true,{dragging:true}),'off');
 assert.equal(nextFollowMode(moving,own,'off',true,{dragging:true}),'off');
});
test('opening, hall and reconnect transitions reacquire but legacy boards are untouched',()=>{
 assert.equal(cameraFollowContext({...idle,opening:{}}),null);
 assert.equal(nextFollowMode({...idle,opening:{}},idle,'off'),'active');
 assert.equal(nextFollowMode({...idle,phase:'minigame-pending'},idle,'off'),'active');
 assert.equal(nextFollowMode(idle,idle,'off',false),'active');
 assert.equal(nextFollowMode(idle,{...moving,economy:{branching:false}},'off'),'off');
});
test('spectator inspection never expires; own walk preserves manual grace and fork ownership',()=>{
 assert.equal(liveFollowMode(moving,'off',{manualAge:10000}),'off');
 assert.equal(liveFollowMode(moving,'self',{manualAge:10000}),'self');
 assert.equal(liveFollowMode(ownMoving,'off',{route:true,manualAge:5000}),'off');
 assert.equal(liveFollowMode(ownMoving,'off',{manualAge:200}),'off');
 assert.equal(liveFollowMode(ownMoving,'self',{manualAge:1250}),'active');
 assert.equal(liveFollowMode(ownMoving,'off',{manualAge:5000,dragging:true}),'off');
 assert.equal(liveFollowMode(idle,'off',{manualAge:5000}),'off');
});
test('auto handoff allows short glide unless walking, choosing a fork or reduced motion',()=>{
 for(const phase of ['idle','roll','arrival']){
  assert.equal(shouldRescueFollow({visible:false,phase,age:0}),false);
  assert.equal(shouldRescueFollow({visible:false,phase,age:359}),false);
  assert.equal(shouldRescueFollow({visible:false,phase,age:360}),true);
 }
 for(const phase of ['walk','fork'])assert.equal(shouldRescueFollow({visible:false,phase,age:0}),true);
 assert.equal(shouldRescueFollow({visible:true,phase:'walk',age:1000}),false);
 assert.equal(shouldRescueFollow({visible:false,phase:'idle',age:0,reduced:true}),true);
});
test('safe-frame includes both head and feet and rejects clipped and invalid coordinates',()=>{
 const head={x:.1,y:.5,z:.4},feet={x:.2,y:-.4,z:.3};
 assert.equal(insideFollowFrame(head,feet),true);
 for(const p of [{x:.81,y:0,z:0},{x:0,y:-.77,z:0},{x:0,y:0,z:1.01},{x:NaN,y:0,z:0}])assert.equal(insideFollowFrame(head,p),false);
 assert.equal(insideFollowFrame({...head,y:.79},feet),false);
});

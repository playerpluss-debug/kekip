import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraFollowContext,nextFollowMode,liveFollowMode,insideFollowFrame} from '../public/party-lab/crown-camera-follow.mjs';
const idle={id:'test',turn:1,phase:'await-roll',activeSlot:0,you:1,economy:{branching:true}};
const moving={...idle,phase:'moving',motion:{slot:0}};
test('manual overview remains while idle but roll and new turn reacquire the active pawn',()=>{
 assert.equal(nextFollowMode(idle,{...idle,revision:5},'off'),'off');
 assert.equal(nextFollowMode(idle,moving,'off'),'active');
 assert.equal(nextFollowMode(idle,moving,'self'),'active');
 assert.equal(nextFollowMode(moving,{...moving,phase:'property-action'},'off'),'active');
 assert.equal(nextFollowMode(idle,{...idle,turn:2,activeSlot:1},'off'),'active');
});
test('opening, hall and reconnect transitions reacquire but legacy boards are untouched',()=>{
 assert.equal(cameraFollowContext({...idle,opening:{}}),null);
 assert.equal(nextFollowMode({...idle,opening:{}},idle,'off'),'active');
 assert.equal(nextFollowMode({...idle,phase:'minigame-pending'},idle,'off'),'active');
 assert.equal(nextFollowMode(idle,idle,'off',false),'active');
 assert.equal(nextFollowMode(idle,{...moving,economy:{branching:false}},'off'),'off');
});
test('fork inspection keeps camera ownership; movement recovers after manual grace or lost pawn',()=>{
 assert.equal(liveFollowMode(moving,'off',{route:true,manualAge:5000,visible:false}),'off');
 assert.equal(liveFollowMode(moving,'off',{manualAge:200,visible:true}),'off');
 assert.equal(liveFollowMode(moving,'off',{manualAge:200,visible:false}),'active');
 assert.equal(liveFollowMode(moving,'self',{manualAge:1250,visible:true}),'active');
 assert.equal(liveFollowMode(idle,'off',{manualAge:5000,visible:false}),'off');
});
test('safe-frame includes both head and feet and rejects clipped and invalid coordinates',()=>{
 const head={x:.1,y:.5,z:.4},feet={x:.2,y:-.4,z:.3};
 assert.equal(insideFollowFrame(head,feet),true);
 for(const p of [{x:.81,y:0,z:0},{x:0,y:-.77,z:0},{x:0,y:0,z:1.01},{x:NaN,y:0,z:0}])assert.equal(insideFollowFrame(head,p),false);
 assert.equal(insideFollowFrame({...head,y:.79},feet),false);
});

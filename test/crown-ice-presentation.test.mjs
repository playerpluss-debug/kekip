import test from 'node:test';
import assert from 'node:assert/strict';
import {iceCameraFrame,icePushCooldown} from '../public/party-lab/arena-world-ice.mjs';
import {iceImpactPose} from '../public/party-lab/arena-world-ice-effects.mjs';
test('ice camera fits public radius and zooms in as rink contracts',()=>{
 for(const aspect of [.35,.46,.84,.85,1,1.77,2.4]){
  const full=iceCameraFrame(aspect,8.4),small=iceCameraFrame(aspect,3);
  assert.equal(full.mobile,aspect<.85);
  assert.ok(full.distance*Math.tan(full.fov*Math.PI/360)*Math.min(1,aspect)>=10.2-1e-9);
  assert.ok(small.distance<=full.distance);
  assert.ok(small.distance>=15.5);
 }
 assert.ok(Number.isFinite(iceCameraFrame(NaN,NaN).distance));
});
test('shove readiness follows server cooldown, not client time',()=>{
 assert.equal(icePushCooldown(2000,1500),500);
 assert.equal(icePushCooldown(2000,2000),0);
 assert.equal(icePushCooldown(2000,3000),0);
 assert.equal(icePushCooldown(null,3000),Infinity);
});
test('confirmed impact is distinct from an attempted shove and expires',()=>{
 assert.equal(iceImpactPose(-.01),null);
 assert.equal(iceImpactPose(.36),null);
 assert.equal(iceImpactPose(.55,true),null);
 assert.ok(iceImpactPose(.4,true));
 assert.equal(iceImpactPose(.1,true,true).scale,1);
 assert.ok(iceImpactPose(.4,true).opacity<iceImpactPose(.1,true).opacity);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {glassFragmentPose} from '../public/party-lab/arena-world-glass-effects.mjs';
test('pooled glass shards have bounded lifetime and descend after their initial launch',()=>{
 const p={x:2,z:-3,vx:1,vz:-.5,vy:1.2,scale:.4};
 assert.equal(glassFragmentPose(-1,p),null);
 assert.equal(glassFragmentPose(1.6,p),null);
 assert.equal(glassFragmentPose(NaN,p),null);
 assert.deepEqual(glassFragmentPose(0,p),{x:2,y:.08,z:-3,scale:.4});
 const a=glassFragmentPose(.5,p),b=glassFragmentPose(1.5,p);
 assert.ok(b.y<a.y);assert.ok(b.scale<a.scale);assert.ok(b.scale>0);
 assert.ok(Object.values(b).every(Number.isFinite));
});

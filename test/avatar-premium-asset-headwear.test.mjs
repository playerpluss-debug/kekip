import test from 'node:test';
import assert from 'node:assert/strict';
import {ASSET_HATS,fitAssetHat} from '../public/party-lab/avatar-asset-headwear.mjs';
const head={size:{x:.18,z:.22},center:{x:0,z:.005},middle:{y:1.65},rise:.11};
test('all four asset hats use measured head dimensions and positive fit scales',()=>{
 for(const [id,p] of Object.entries(ASSET_HATS)){
  const base=fitAssetHat(head,id,false),hair=fitAssetHat(head,id,true);
  assert.ok(base.scale.every(n=>Number.isFinite(n)&&n>0));
  assert.ok(base.position.every(Number.isFinite));
  assert.ok(hair.scale[0]>base.scale[0]&&hair.scale[2]>base.scale[2]);
  assert.equal(hair.scale[1],base.scale[1]);
  assert.ok(Math.abs(base.position[2]+p.centerZ*base.scale[2]-head.center.z)<1e-9);
 }
});
test('unknown hat IDs fail closed',()=>assert.throws(()=>fitAssetHat(head,'unknown')));

import test from 'node:test';
import assert from 'node:assert/strict';
import {ASSET_HATS,fitAssetHat,crownSection} from '../public/party-lab/avatar-asset-headwear.mjs';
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

test('asset seat lands at the specified head height, not the bottom of the brim',()=>{
 for(const [id,p] of Object.entries(ASSET_HATS)){
  const f=fitAssetHat(head,id,true);
  assert.ok(Math.abs(f.position[1]+p.height*p.seat*f.scale[1]-(head.middle.y+head.rise*p.base))<1e-9);
 }
});
test('closed crown sections narrow at the top and retain source cap offset',()=>{
 for(const id of ['neon','guardian','street']){
  const a=crownSection(id,.35),b=crownSection(id,.85);
  assert.ok(a[0]>b[0]&&a[1]>b[1]);
  assert.ok(a.every(Number.isFinite)&&b.every(Number.isFinite));
 }
 assert.ok(crownSection('neon',.5)[2]<0);
 assert.equal(crownSection('moonlight',.5),null);
});

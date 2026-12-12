import assert from 'node:assert/strict';
import {interpolateCrownBand,HAIR_CATALOG,HAIR_FIT_PRESETS,defaultHairFit,refineHairRegion} from '../public/party-lab/avatar-quaternius-hair.mjs';
const bands=[[0,1,2,3],[1,2,3,4],[2,3,4,5],[3,4,5,6],[4,5,6,7]];
assert.deepEqual(interpolateCrownBand(bands,-1),bands[0]);
assert.deepEqual(interpolateCrownBand(bands,1),bands[4]);
assert.deepEqual(interpolateCrownBand(bands,.25),bands[2]);
assert.deepEqual(interpolateCrownBand(bands,.375),[2.5,3.5,4.5,5.5]);
assert.deepEqual(Object.values(HAIR_CATALOG).map(x=>x.character),['gece','gece','golge']);
console.log('Hair crown interpolation and character catalog verified');

assert.deepEqual(Object.keys(HAIR_FIT_PRESETS),Object.keys(HAIR_CATALOG));
for(const id of Object.keys(HAIR_CATALOG)){
 const v=defaultHairFit(id);
 assert.ok([v.width,v.height,v.depth].every(n=>n>=.75&&n<=1.35));
 assert.ok([v.lift,v.forward].every(n=>Math.abs(n)<=.35));
 assert.ok(v.lift<0);
 v.height=1;assert.notEqual(defaultHairFit(id).height,1);
}
assert.deepEqual(defaultHairFit('none'),{width:1,height:1,depth:1,lift:0,forward:0});
assert.ok(defaultHairFit('buns').height<defaultHairFit('long').height);
console.log('Per-style calibration and neutral defaults verified');

const scalp=[-1,1,-1,1];
assert.ok(refineHairRegion('long',0,1.1,0,scalp).lift>.15);
assert.equal(refineHairRegion('long',0,-1.3,-1,scalp).lift,0);
assert.equal(refineHairRegion('long',0,-1.3,-1,scalp).z,-1.3);
for(const id of ['buns','parted']){const z=refineHairRegion(id,0,-1.5,0,scalp).z;assert.ok(z>-1.5&&z<-1);}
assert.equal(refineHairRegion('parted',0,-1.5,.9,scalp).z,-1.5);
assert.equal(refineHairRegion('buns',0,-.5,.2,scalp).z,-.5);
console.log('Regional adjustments preserve untouched hair and remain outside the scalp envelope');

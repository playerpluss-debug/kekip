import assert from 'node:assert/strict';
import {interpolateCrownBand,HAIR_CATALOG,HAIR_FIT_PRESETS,defaultHairFit,refineHairRegion,scalpHairline,clipScalpTriangle,rootContact,scalpClearance,bunEarWeight,styleScalpHairline,bunCollarContact} from '../public/party-lab/avatar-quaternius-hair.mjs';
const bands=[[0,1,2,3],[1,2,3,4],[2,3,4,5],[3,4,5,6],[4,5,6,7]];
assert.deepEqual(interpolateCrownBand(bands,-1),bands[0]);
assert.deepEqual(interpolateCrownBand(bands,1),bands[4]);
assert.deepEqual(interpolateCrownBand(bands,.25),bands[2]);
assert.deepEqual(interpolateCrownBand(bands,.375),[2.5,3.5,4.5,5.5]);
assert.deepEqual(Object.values(HAIR_CATALOG).map(x=>x.character).sort(),[...Array(6).fill('gece'),...Array(3).fill('golge')]);
console.log('Hair crown interpolation and character catalog verified');

assert.deepEqual(Object.keys(HAIR_FIT_PRESETS),['long','buns','parted']);
for(const [id,style] of Object.entries(HAIR_CATALOG))if(!style.archived){assert.ok(style.visualApproved&&style.fitTag);assert.deepEqual(defaultHairFit(id),defaultHairFit('none'))}
for(const id of Object.keys(HAIR_FIT_PRESETS)){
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

assert.ok(scalpHairline(1)>scalpHairline(0));
assert.ok(scalpHairline(0)>scalpHairline(-1));
const p=(x,d)=>({p:[x,0,0],n:[0,1,0],d});
assert.equal(clipScalpTriangle([p(0,-1),p(1,-1),p(2,-1)]).length,0);
assert.equal(clipScalpTriangle([p(0,1),p(1,1),p(2,1)]).length,3);
const clipped=clipScalpTriangle([p(0,-1),p(1,1),p(2,1)]);
assert.equal(clipped.length,4);assert.ok(clipped.every(v=>v.d>=0));
assert.deepEqual(clipped[0].p,[.5,0,0]);
console.log('Scalp hairline and triangle clipping verified');

assert.equal(rootContact(-.1,.3,0,'buns'),0);
assert.equal(rootContact(.5,.3,0,'buns'),0);
assert.equal(rootContact(.08,-1,0,'long'),0);
assert.equal(rootContact(.08,1.3,0,'buns'),0);
assert.ok(rootContact(.08,.3,0,'parted')>0);
assert.ok(rootContact(.08,.3,1,'long')<rootContact(.08,.3,0,'long'));
console.log('Root contact mask protects tips and outer silhouette');

assert.equal(scalpClearance(-.1,.3,0,'parted'),0);
assert.equal(scalpClearance(.02,.3,0,'parted'),0);
assert.equal(scalpClearance(-.03,-1,0,'parted'),0);
assert.ok(scalpClearance(-.03,.3,0,'parted')>0);
assert.ok(scalpClearance(-.03,.3,1,'long')<scalpClearance(-.03,.3,0,'long'));
console.log('Shallow scalp clearance protects embedded roots and long fringe');

assert.ok(refineHairRegion('parted',0,-1.3,-.5,scalp).lift>0);
assert.equal(refineHairRegion('parted',0,1.2,-.5,scalp).lift,0);
assert.equal(refineHairRegion('parted',0,-1.3,.9,scalp).lift,0);

assert.ok(bunEarWeight(1,0,-.3)>.5);
assert.equal(bunEarWeight(1,.9,-.3),0);
assert.equal(bunEarWeight(1,-1.2,-.3),0);
assert.equal(bunEarWeight(1,0,.8),0);
assert.equal(bunEarWeight(.2,0,-.3),0);
const earFit=refineHairRegion('buns',1.15,-.35,0,scalp);
assert.ok(earFit.x<1.15&&earFit.x>1.015);
assert.ok(earFit.lift>0);
assert.equal(refineHairRegion('buns',1.15,.9,0,scalp).x,1.15);
console.log('Bun ear collar fit protects fringe, tips and crown');

assert.ok(styleScalpHairline('buns',-.55)<scalpHairline(-.55)-.3);
assert.equal(styleScalpHairline('buns',.3),scalpHairline(.3));
assert.equal(styleScalpHairline('buns',-1),scalpHairline(-1));
assert.equal(styleScalpHairline('long',-.55),scalpHairline(-.55));
assert.ok(bunCollarContact(.3,0,.9,-.5)>.1);
assert.equal(bunCollarContact(.3,0,.9,.5),0);
assert.equal(bunCollarContact(.3,1,.9,-.5),0);
assert.equal(bunCollarContact(1,0,.9,-.5),0);
assert.equal(bunCollarContact(-.1,0,.9,-.5),0);

'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const Q=require('../public/party-lab/motion-quality-807');
test('automatic quality degrades quickly but only recovers after sustained good frames',()=>{
 const a=Q.create();for(let i=0;i<17;i++)a.sample(40);assert.equal(a.state().level,1);for(let i=0;i<17;i++)a.sample(40);assert.equal(a.state().level,2);
 for(let i=0;i<300;i++)a.sample(1000/60);assert.equal(a.state().level,2);
 for(let i=0;i<40;i++)a.sample(1000/60);assert.equal(a.state().level,1);
});
test('manual quality settings override adaptation and mobile auto starts balanced',()=>{
 const a=Q.create({lowPower:true});assert.equal(a.state().level,1);a.select('high');for(let i=0;i<50;i++)a.sample(100);assert.equal(a.state().level,0);
 a.select('performance');for(let i=0;i<500;i++)a.sample(10);assert.equal(a.state().level,2);
 a.select('balanced');assert.equal(a.state().level,1);a.select('auto');assert.equal(a.state().level,1);
});
test('emergency adaptation ignores hidden or invalid frame samples',()=>{
 const a=Q.create();a.sample(100);a.sample(100);a.pause();a.sample(100);a.sample(100);assert.equal(a.state().level,0);a.sample(100);assert.equal(a.state().level,1);a.sample(5000);a.sample(NaN);assert.equal(a.state().level,1);
});
test('canvas scaling preserves the logical viewport in landscape and portrait',()=>{
 assert.deepEqual(Q.size(960,540,0),{width:960,height:540,scale:1});assert.deepEqual(Q.size(960,540,2),{width:672,height:378,scale:.7});assert.deepEqual(Q.size(720,720,1),{width:612,height:612,scale:.85});
});
test('preference is validated and blocked browser storage is safe',()=>{
 const values=new Map(),store={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};assert.equal(Q.read(store),'auto');assert.ok(Q.write(store,'balanced'));assert.equal(Q.read(store),'balanced');Q.write(store,'unknown');assert.equal(Q.read(store),'auto');const blocked={getItem(){throw Error()},setItem(){throw Error()}};assert.equal(Q.read(blocked),'auto');assert.equal(Q.write(blocked,'high'),false);
});

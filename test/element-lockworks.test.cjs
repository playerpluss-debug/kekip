const test = require('node:test');
const assert = require('node:assert/strict');
const {lockworks,gather} = require('../public/element/v5/lockworks.mjs');
const {boatyard} = require('../public/element/v5/drydock.mjs');

test('sail gathering is continuous on approach and isolated to the last gate',()=>{
  for(let index=0;index<11;index++) assert.equal(gather({index,d:0}),0);
  let prev=0;
  for(let i=90;i>=-10;i--){
    const u=gather(Object.freeze({index:11,d:i/10}));
    assert.ok(u>=prev && u<=1 && u-prev<.02);
    prev=u;
  }
  assert.equal(prev,1);
  assert.equal(gather({index:11,d:4}),.5);
});
for(const low of [false,true]) test('finite gate geometry and clear shipyard lane, low='+low,()=>{
  const points=[];
  function point(x,y,z,...rest){
    assert.ok([x,y,z,...rest].every(Number.isFinite));
    points.push([x,y,z]);
  }
  const batch={low,put:(shape,color,...args)=>point(...args),box:(color,...args)=>point(...args),
    rod:(a,b,r)=>{point(...a,r);point(...b,r)}};
  boatyard(batch);
  assert.ok(points.length>0 && points.every(([x])=>x>7));
  for(let index=0;index<12;index++) for(const arch of [false,true]){
    points.length=0;
    lockworks(batch,{index,arch,x:0,z:0,hue:0xffcc22,good:false,t:1,active:true});
    assert.ok(points.length>0);
    if(!arch) assert.ok(points.every(([x,y])=>Math.abs(x)>1 || y>4.9));
    else assert.ok(points.some(([x,y])=>x===0 && y===3.1));
  }
});

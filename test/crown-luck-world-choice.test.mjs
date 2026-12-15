import test from 'node:test';
import assert from 'node:assert/strict';
import {luckWorldChoice,luckRevealBurst} from '../public/party-lab/arena-world-luck.mjs';
test('direct pillar choice never bypasses nearest available pillar rule',()=>{
 const r={position:{x:0,z:0},buttons:[{index:0,x:1,z:0,state:'available'},{index:1,x:1.4,z:0,state:'available'},{index:2,x:5,z:0,state:'available'}]};
 assert.equal(luckWorldChoice(r,0),0);
 assert.equal(luckWorldChoice(r,1),null);
 assert.equal(luckWorldChoice(r,2),null);
 assert.equal(luckWorldChoice({...r,position:{x:8,z:8}},0),null);
 assert.equal(luckWorldChoice({...r,buttons:r.buttons.map(b=>({...b,state:'safe'}))},0),null);
 assert.equal(luckWorldChoice(null,0),null);
});
test('particle burst only describes revealed outcomes in its bounded visual window',()=>{
 for(const kind of ['choose','timeout',null,undefined])assert.equal(luckRevealBurst(kind,450),null);
 for(const kind of ['safe','red']){
  assert.equal(luckRevealBurst(kind,-1),null);assert.equal(luckRevealBurst(kind,900),null);
  assert.equal(luckRevealBurst(kind,450).u,.5);
  assert.equal(luckRevealBurst(kind,450).scale,1);
 }
 assert.ok(luckRevealBurst('red',450).spread>luckRevealBurst('safe',450).spread);
});

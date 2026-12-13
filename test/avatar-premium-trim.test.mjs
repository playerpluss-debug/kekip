import test from 'node:test';
import assert from 'node:assert/strict';
import {blendSkinWeights,TRIM_LAYOUTS} from '../public/party-lab/avatar-premium-trim.mjs';
test('trim weights merge shared joints and normalize to four influences',()=>{
 const result=blendSkinWeights([
  {joints:[1,2,3,4],weights:[.6,.2,.1,.1],factor:.5},
  {joints:[1,5,6,7],weights:[.4,.3,.2,.1],factor:.5}
 ]);
 assert.equal(result.joints.length,4);
 assert.equal(result.joints[0],1);
 assert.ok(Math.abs(result.weights.reduce((a,b)=>a+b,0)-1)<1e-9);
 assert.ok(result.weights.every(w=>w>=0));
});
test('all four trim layouts contain bounded coordinates and positive widths',()=>{
 assert.deepEqual(Object.keys(TRIM_LAYOUTS),['moonlight','neon','guardian','street']);
 for(const layout of Object.values(TRIM_LAYOUTS)){
  assert.ok(layout.length>=7);
  for(const [slot,x0,y0,x1,y1,width,lift,color] of layout){
   assert.ok(['top','bottom','left','right'].includes(slot));
   assert.ok([x0,x1].every(x=>Math.abs(x)<=1));
   assert.ok([y0,y1].every(y=>y>=0&&y<=1));
   assert.ok(width>0&&lift>0&&Number.isInteger(color));
  }
 }
});

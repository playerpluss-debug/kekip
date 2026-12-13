import test from 'node:test';
import assert from 'node:assert/strict';
import {HAT_PATTERNS,patternRadius} from '../public/party-lab/avatar-designed-headwear.mjs';
test('four independent patterns keep bounded authored radii',()=>{
 assert.equal(Object.keys(HAT_PATTERNS).length,4);
 for(const p of Object.values(HAT_PATTERNS)){
  assert.ok(p.top>p.base);
  for(let i=0;i<=100;i++){const r=patternRadius(p,i/100);assert.ok(Number.isFinite(r)&&r>=0&&r<=1.05);}
 }
 assert.equal(patternRadius(HAT_PATTERNS.neon,1),0);
 assert.equal(patternRadius(HAT_PATTERNS.guardian,1),0);
 assert.equal(patternRadius(HAT_PATTERNS.street,1),1);
});

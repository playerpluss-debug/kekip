import test from 'node:test';
import assert from 'node:assert/strict';
import {jacketCut} from '../public/party-lab/avatar-premium-jackets.mjs';
test('both jackets expose the front inner shirt while preserving the back and sides',()=>{
 for(const id of ['neon','street']){
  assert.ok(jacketCut(id,0,.5,.8)<0);
  assert.ok(jacketCut(id,0,.5,-.8)>0);
  assert.ok(jacketCut(id,.8,.5,.8)>0);
  assert.ok(jacketCut(id,-.8,.5,.8)>0);
 }
 assert.ok(jacketCut('street',.16,.5,.8)<0);
 assert.ok(jacketCut('neon',.16,.5,.8)>0);
});

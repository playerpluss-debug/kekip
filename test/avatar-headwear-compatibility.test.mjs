import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileHeadwear,headwearNotice} from '../public/party-lab/avatar-headwear-compatibility.mjs';
test('hair selection wins over unverified hat without changing other pieces',()=>{
 const look={hat:'moonlight',clip:'neon',top:'neon'};
 const result=reconcileHeadwear(look,'longNatural');
 assert.deepEqual(result.look,{hat:'none',clip:'neon',top:'neon'});
 assert.deepEqual(result.removed,['hat']);
 assert.equal(look.hat,'moonlight');
 assert.match(headwearNotice(result.removed),/Saçın korundu/);
});
test('hat and clip cannot overlap in the initial preview',()=>{
 assert.deepEqual(reconcileHeadwear({hat:'street',clip:'guardian'},'none'),{look:{hat:'street',clip:'none'},removed:['clip']});
});
test('unrelated items and hairless headwear are unchanged',()=>{
 const look={hat:'street',clip:'none',glasses:'guardian'};
 assert.deepEqual(reconcileHeadwear(look),{look,removed:[]});
});

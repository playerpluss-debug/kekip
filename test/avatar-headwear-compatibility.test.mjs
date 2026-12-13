import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileHeadwear,headwearNotice} from '../public/party-lab/avatar-headwear-compatibility.mjs';
test('hair selection wins over unverified hat without changing other pieces',()=>{
 const look={hat:'moonlight',clip:'neon',top:'neon'};
 const result=reconcileHeadwear(look,'bunsNatural');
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

test('experimental long hair crown stays on; clip is removed',()=>{
 assert.deepEqual(reconcileHeadwear({hat:'moonlight',clip:'neon'},'longNatural'),{look:{hat:'moonlight',clip:'none'},removed:['clip']});
 assert.equal(reconcileHeadwear({hat:'neon'},'longNatural').look.hat,'none');
});

test('short hair can be paired with guardian beanie only in experimental preview',()=>{
 assert.deepEqual(reconcileHeadwear({hat:'guardian',clip:'guardian'},'shortNatural'),{look:{hat:'guardian',clip:'none'},removed:['clip']});
 assert.equal(reconcileHeadwear({hat:'guardian'},'curtainNatural').look.hat,'none');
});

test('remaining experimental pairs preserve hair and reject cross-pairs',()=>{
 for(const [hat,hair] of [['neon','ponyNatural'],['street','curtainNatural']])assert.equal(reconcileHeadwear({hat},hair).look.hat,hat);
 assert.equal(reconcileHeadwear({hat:'neon'},'bobNatural').look.hat,'none');
 assert.equal(reconcileHeadwear({hat:'street'},'wolfNatural').look.hat,'none');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {timingCanPress} from '../public/party-lab/arena-world-timing.mjs';
test('direct scene input obeys the same active timing phase and single request guard',()=>{
 const s={connected:true,timing:{phase:'active',answered:false}};
 assert.equal(timingCanPress(s),true);
 assert.equal(timingCanPress(s,true),false);
 assert.equal(timingCanPress({...s,connected:false}),false);
 assert.equal(timingCanPress({...s,timing:{...s.timing,answered:true}}),false);
 for(const phase of ['prepare','preview','review','results'])assert.equal(timingCanPress({...s,timing:{phase,answered:false}}),false);
 assert.equal(timingCanPress(null),false);
});

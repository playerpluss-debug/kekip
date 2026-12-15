import test from 'node:test';
import assert from 'node:assert/strict';
import {liveHudState} from '../public/party-lab/crown-live-hud.mjs';
const base={connected:true,matchId:'m',turn:1,phase:'await-roll',activeSlot:0,you:0,economy:{branching:true,race:true,players:[{slot:0,items:[9]},{slot:1,items:[]}],used:false}};
test('live HUD exists only during the connected branching board',()=>{
 assert.ok(liveHudState(base));
 for(const change of [{connected:false},{opening:{}},{phase:'finished'},{phase:'minigame-pending'},{economy:{...base.economy,branching:false}},{you:2}])assert.equal(liveHudState({...base,...change}),null);
});
test('HUD decision controls follow active seat and authoritative item or duel state',()=>{
 assert.equal(liveHudState(base).canUse,true);
 assert.equal(liveHudState({...base,activeSlot:1}).canUse,false);
 assert.equal(liveHudState({...base,economy:{...base.economy,used:true}}).canUse,false);
 assert.equal(liveHudState({...base,phase:'moving'}).canUse,false);
 assert.equal(liveHudState({...base,phase:'property-action'}).atStop,true);
 const duel={...base,phase:'property-action',activeSlot:1,economy:{...base.economy,duel:{slots:[0,1],ready:[1]}}};
 assert.equal(liveHudState(duel).responding,true);
 assert.equal(liveHudState(duel).atStop,false);
 assert.equal(liveHudState({...duel,economy:{...duel.economy,duel:{slots:[0,1],ready:[0]}}}).responding,false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {liveHudState,liveHudRanks,liveHudRound} from '../public/party-lab/crown-live-hud.mjs';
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

test('live leaderboard follows crown, cash and wins order with shared ranks for ties',()=>{
 const p=[{slot:0,crowns:1,cash:20,wins:1},{slot:1,crowns:2,cash:0,wins:0},{slot:2,crowns:1,cash:20,wins:1},{slot:3,crowns:1,cash:20,wins:0},{slot:4,crowns:0,cash:999,wins:9}];
 const ranks=liveHudRanks(p);
 assert.deepEqual(p.map(x=>ranks.get(x.slot)),[2,1,2,4,5]);
 assert.deepEqual(p.map(x=>x.slot),[0,1,2,3,4]);
});
test('round progress stays bounded and handles missing total',()=>{
 assert.deepEqual(liveHudRound(3,10),{label:'TUR 3 / 10',progress:.3});
 assert.equal(liveHudRound(15,10).progress,1);
 assert.equal(liveHudRound(1,null).progress,null);
});

test('waiting players may inspect but cannot spend an item',()=>{
 const waiting={...base,activeSlot:1};
 for(const phase of ['await-roll','moving','property-action']){
  const h=liveHudState({...waiting,phase});assert.equal(h.canInspect,true);assert.equal(h.canUse,false);
 }
 assert.equal(liveHudState({...base,economy:{...base.economy,used:true}}).canInspect,true);
 assert.equal(liveHudState({...base,phase:'moving'}).canInspect,false);
 assert.equal(liveHudState({...waiting,economy:{...base.economy,duel:{slots:[0,1],ready:[]}}}).canInspect,false);
});

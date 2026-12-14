import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-timing.js';
import boardEngine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createTimingGame}=engine;
function setup(){let t=0;const game=createTimingGame({slots:[0,1],id:'time',now:()=>t,random:()=>0});return {game,at(v){t=v;return game.tick()},press(slot,q){return game.press(slot,{id:'time',question:q})},set(v){t=v}}}
test('three increasing targets, private input and no active timing cues',()=>{
 const h=setup();let base=0;
 for(let q=1;q<=3;q++){
  assert.equal(h.game.snapshot(0).targetMs,undefined);assert.equal(h.press(0,q).ok,false);
  h.at(base+2000);const target=h.game.snapshot(0).targetMs;assert.equal(target,[3000,4000,6000][q-1]);assert.equal(h.game.snapshot(1).targetMs,target);
  h.at(base+4000);const active=h.game.snapshot(0);assert.equal(active.targetMs,undefined);assert.equal(active.startedAt,undefined);assert.equal(active.deadline,undefined);assert.equal(active.serverTime,undefined);
  const other=h.game.snapshot(1);h.set(base+4000+target-100);assert.equal(h.press(0,q).ok,true);assert.deepEqual(h.game.snapshot(1),other);assert.equal(h.press(0,q).ok,false);
  h.set(base+4000+target+200);assert.equal(h.press(1,q-1).ok,false);assert.equal(h.press(1,q).ok,true);
  if(q<3){assert.equal(h.game.snapshot(0).review.errorMs,100);assert.equal(h.game.snapshot(1).review.errorMs,200);base+=4000+target+200+2400;h.at(base);}
 }
 assert.deepEqual(h.game.snapshot().ranking,[{slot:0,totalErrorMs:300,answered:3},{slot:1,totalErrorMs:600,answered:3}]);
});
test('early and late equal, timeout penalty and boundary',()=>{
 const h=setup();let base=0;for(let q=1;q<=3;q++){h.at(base+2000);h.at(base+4000);const target=[3000,4000,6000][q-1];h.set(base+4000+target-50);h.press(0,q);if(q===1){h.set(base+4000+target+50);h.press(1,q);base+=4000+target+50;}else{h.set(base+14000);assert.equal(h.press(1,q).ok,false);h.at(base+14000);base+=14000;}if(q<3){base+=2400;h.at(base);}}
 assert.deepEqual(h.game.snapshot().ranking,[{slot:0,totalErrorMs:150,answered:3},{slot:1,totalErrorMs:20050,answered:1}]);
});
test('trusted board rewards validate actual error and pay once',()=>{
 let t=1000;const m=boardEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>t,random:()=>1,economyEnabled:true,id:'board'});
 for(const [i,id] of ['a','b'].entries()){assert.equal(m.roll(id,{matchId:'board',turn:i+1}).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(id,{matchId:'board',turn:i+1,action:'finish'}).ok,true);}
 const targets=[3000,4000,6000],rank=[{slot:0,totalErrorMs:300,answered:3,attempts:targets.map(targetMs=>({targetMs,status:'press',elapsedMs:targetMs+100,errorMs:100}))},{slot:1,totalErrorMs:30000,answered:0,attempts:targets.map(targetMs=>({targetMs,status:'miss',elapsedMs:null,errorMs:10000}))}];
 assert.equal(m.completeTiming(1,[{...rank[0],totalErrorMs:0},rank[1]]),false);assert.equal(m.completeTiming(1,rank),true);assert.equal(m.snapshot().round,2);assert.equal(m.snapshot().lastMiniGame.kind,'timing');assert.deepEqual(m.snapshot().economy.players.map(p=>p.cash),[660,600]);assert.equal(m.completeTiming(1,rank),false);
});

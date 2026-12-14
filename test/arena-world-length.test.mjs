import test from 'node:test';
import assert from 'node:assert/strict';
import lengthEngine from '../arena-world-length.js';
import boardEngine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createLengthGame}=lengthEngine;
function setup(slots=[0,1]){let t=0;const game=createLengthGame({slots,id:'length',now:()=>t,random:()=>0});return {game,at(v){t=v;return game.tick()},choose(slot,choice,id=game.snapshot(slot).id){return game.choose(slot,{id,choice})}}}
test('three rounds, phase privacy, stale choices, accuracy before total time',()=>{
 const h=setup();let base=0;
 for(let q=1;q<=3;q++){
  assert.equal(h.game.snapshot(0).question,q);assert.equal(h.game.snapshot(0).targetImage,undefined);
  h.at(base+2000);const p=h.game.snapshot(0);assert.ok(p.targetImage.startsWith('data:image/png;base64,'));assert.equal(p.lengthImage,undefined);assert.equal(h.choose(0,3).ok,false);
  h.at(base+4000);const a=h.game.snapshot(0);assert.equal(a.targetImage,undefined);assert.equal(a.correct,undefined);assert.equal(a.lengthImage,h.game.snapshot(1).lengthImage);
  h.at(base+4200);if(q>1)assert.equal(h.choose(1,3,'length:'+(q-1)).ok,false);assert.equal(h.choose(1,q===1?3:0).ok,true);assert.equal(h.game.snapshot(0).choice,null);
  h.at(base+4500);assert.equal(h.choose(0,3).ok,true);base+=4500;if(q<3){assert.equal(h.game.snapshot().phase,'prepare');assert.equal(h.game.snapshot().ranking,undefined);}
 }
 const end=h.game.snapshot();assert.equal(end.phase,'results');assert.deepEqual(end.ranking,[{slot:0,correct:3,totalMs:1500},{slot:1,correct:1,totalMs:600}]);assert.equal(h.game.result()[0].answers.length,3);
});
test('equal accuracy uses exact time; early and timeout use full window',()=>{
 const h=setup([0,1,2]);let base=0;
 for(let q=1;q<=3;q++){h.at(base+2000);h.at(base+4000);h.at(base+4119);assert.equal(h.choose(2,3).ok,true);assert.equal(h.choose(2,3).ok,false);h.at(base+4120);assert.equal(h.choose(1,3).ok,true);assert.equal(h.choose(0,4).ok,false);if(q===3){h.at(base+9000);assert.equal(h.choose(0,3).ok,false);base+=9000;}else{h.at(base+4500);assert.equal(h.choose(0,3).ok,true);base+=4500;}}
 assert.deepEqual(h.game.snapshot().ranking,[{slot:1,correct:3,totalMs:360},{slot:0,correct:2,totalMs:6000},{slot:2,correct:0,totalMs:15000}]);assert.equal(h.game.result()[1].answers[2].status,'miss');
});
test('equal correct counts are sorted by unrounded time',()=>{
 const h=setup();let base=0;for(let q=0;q<3;q++){h.at(base+2000);h.at(base+4000);h.at(base+4201);h.choose(1,3);h.at(base+4202);h.choose(0,3);base+=4202;}assert.deepEqual(h.game.snapshot().ranking.map(p=>p.slot),[1,0]);
});
test('trusted three-round results settle once and return to board',()=>{
 let t=1000;const m=boardEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>t,random:()=>1,economyEnabled:true,id:'board'});
 for(const [i,id] of ['a','b'].entries()){assert.equal(m.roll(id,{matchId:'board',turn:i+1}).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(id,{matchId:'board',turn:i+1,action:'finish'}).ok,true);}
 const rank=[{slot:0,correct:3,totalMs:3000,answers:Array.from({length:3},()=>({status:'hit',ms:1000,choice:3}))},{slot:1,correct:0,totalMs:600,answers:Array.from({length:3},()=>({status:'wrong',ms:200,choice:0}))}];
 assert.equal(m.completeLength(1,[{...rank[0],correct:4},rank[1]]),false);assert.equal(m.completeLength(1,[rank[1],rank[0]]),false);assert.equal(m.completeLength(1,rank),true);assert.equal(m.snapshot().round,2);assert.equal(m.snapshot().lastMiniGame.kind,'length');assert.deepEqual(m.snapshot().economy.players.map(p=>p.cash),[660,600]);assert.equal(m.completeLength(1,rank),false);
});

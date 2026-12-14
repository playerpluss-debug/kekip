import test from 'node:test';
import assert from 'node:assert/strict';
import lengthEngine from '../arena-world-length.js';
import boardEngine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createLengthGame}=lengthEngine;
function setup(slots=[0,1]){let t=0;const game=createLengthGame({slots,id:'length',now:()=>t,random:()=>0});return {game,at(v){t=v;return game.tick()},choose(slot,choice){return game.choose(slot,{id:'length',choice})}}}
test('target and options are phase separated and answer hidden until results',()=>{
 const h=setup();assert.equal(h.game.snapshot(0).targetImage,undefined);h.at(2000);const preview=h.game.snapshot(0);assert.ok(preview.targetImage.startsWith('data:image/png;base64,'));assert.equal(preview.lengthImage,undefined);assert.equal(h.choose(0,3).ok,false);
 h.at(4000);const active=h.game.snapshot(0);assert.equal(active.targetImage,undefined);assert.equal(active.correct,undefined);assert.equal(active.lengthImage,h.game.snapshot(1).lengthImage);
 h.at(4200);assert.equal(h.choose(0,3).ok,true);assert.equal(h.game.snapshot(1).choice,null);assert.equal(h.game.snapshot(0).ranking,undefined);h.at(4500);assert.equal(h.choose(1,0).ok,true);const end=h.game.snapshot();assert.equal(end.phase,'results');assert.equal(end.correct,3);assert.equal(end.targetImage,preview.targetImage);assert.deepEqual(end.ranking.map(p=>p.points),[100,0]);
});
test('minimum reaction, duplicate, malformed and exact deadline enforced',()=>{
 const h=setup([0,1,2]);h.at(2000);h.at(4000);h.at(4119);assert.equal(h.choose(0,3).ok,true);assert.equal(h.choose(0,3).ok,false);assert.equal(h.choose(1,4).ok,false);assert.equal(h.game.choose(1,{id:'length',choice:3,ms:1}).ok,false);h.at(4120);assert.equal(h.choose(1,3).ok,true);h.at(9000);assert.equal(h.choose(2,3).ok,false);assert.deepEqual(h.game.snapshot().ranking.map(p=>p.status),['hit','early','miss']);
});
test('trusted length results settle once and return to board',()=>{
 let t=1000;const m=boardEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>t,random:()=>1,economyEnabled:true,id:'board'});
 for(const [i,id] of ['a','b'].entries()){assert.equal(m.roll(id,{matchId:'board',turn:i+1}).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(id,{matchId:'board',turn:i+1,action:'finish'}).ok,true);}
 const rank=[{slot:0,status:'hit',points:99,ms:1000,choice:3},{slot:1,status:'wrong',points:0,ms:200,choice:0}];assert.equal(m.completeLength(1,[{...rank[0],points:200},rank[1]]),false);assert.equal(m.completeLength(1,rank),true);assert.equal(m.snapshot().round,2);assert.equal(m.snapshot().lastMiniGame.kind,'length');assert.deepEqual(m.snapshot().economy.players.map(p=>p.cash),[660,600]);assert.equal(m.completeLength(1,rank),false);
});

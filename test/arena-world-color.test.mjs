import test from 'node:test';
import assert from 'node:assert/strict';
import colorEngine from '../arena-world-color.js';
import boardEngine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createColorGame}=colorEngine;
function setup(slots=[0,1]){let t=0;const game=createColorGame({slots,id:'color',now:()=>t,random:()=>0});return {game,at(v){t=v;return game.tick()},choose(slot,choice,question=game.snapshot(slot).question){return game.choose(slot,{id:'color',choice,question})}}}
test('private nonidentical PNGs and independent question progression',()=>{
 const h=setup();assert.equal(h.game.snapshot(0).colorImage,undefined);assert.equal(h.choose(0,1).ok,false);h.at(2000);const a=h.game.snapshot(0),b=h.game.snapshot(1);assert.ok(a.colorImage.startsWith('data:image/png;base64,'));assert.notEqual(a.colorImage,b.colorImage);assert.equal(a.correct,undefined);assert.equal(a.answers,undefined);h.at(2200);assert.equal(h.choose(0,1).ok,true);assert.equal(h.game.snapshot(0).question,2);assert.equal(h.game.snapshot(1).question,1);assert.equal(h.game.snapshot(1).colorImage,b.colorImage);assert.equal(h.choose(0,1,1).ok,false);assert.equal(h.game.snapshot(1).ranking,undefined);
});
test('ten questions rank by accuracy before speed; equal accuracy ranks by time',()=>{
 const h=setup([0,1,2]);h.at(2000);
 // Slot 0 answers every question slowly but correctly, slot 1 answers nine fast,
 // slot 2 answers nine more slowly. Deterministic shuffled odd slots are 1,2,3.
 for(let i=0;i<10;i++){h.at(2200+i*200);assert.equal(h.choose(1,i===9?0:2).ok,true);}
 assert.equal(h.game.snapshot(1).phase,'waiting');assert.equal(h.game.snapshot(1).ranking,undefined);
 for(let i=0;i<10;i++){const t=4000+i*200;h.at(t);assert.equal(h.choose(0,1).ok,true);assert.equal(h.choose(2,i===9?0:3).ok,true);}
 assert.equal(h.game.snapshot(0).phase,'results');assert.deepEqual(h.game.snapshot(0).ranking.map(p=>p.slot),[0,1,2]);assert.deepEqual(h.game.snapshot(0).ranking.map(p=>p.correct),[10,9,9]);assert.equal(h.game.result()[0].answers.length,10);
});
test('minimum time, stale question, timeout and finished stream enforced',()=>{
 const h=setup();h.at(2000);h.at(2119);assert.equal(h.choose(0,1).ok,true);assert.equal(h.choose(0,1,1).ok,false);assert.equal(h.game.choose(0,{id:'color',choice:1,question:2,ms:1}).ok,false);h.at(6000);assert.equal(h.game.snapshot(1).completed,1);assert.equal(h.choose(1,2,1).ok,false);
 for(let i=0;i<10;i++)h.at(10000+i*4000);
 assert.equal(h.game.snapshot(0).phase,'results');assert.equal(h.game.result().every(p=>p.correct===0&&p.totalMs===40000),true);assert.equal(h.game.result()[0].answers[0].status,'early');
});
test('eight players each have a different board at every ordinal',()=>{
 const h=setup([0,1,2,3,4,5,6,7]);h.at(2000);
 for(let q=0;q<10;q++){const images=Array.from({length:8},(_,slot)=>h.game.snapshot(slot).colorImage);assert.equal(new Set(images).size,8);h.at(2200+q*200);for(let slot=0;slot<8;slot++)assert.equal(h.choose(slot,slot+1).ok,true);}
 assert.equal(h.game.result().every(p=>p.correct===10&&p.totalMs===2000),true);
});
test('trusted ten-question scores settle once and restore board',()=>{
 let t=1000;const m=boardEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>t,random:()=>1,economyEnabled:true,id:'board'});
 for(const [i,id] of ['a','b'].entries()){assert.equal(m.roll(id,{matchId:'board',turn:i+1}).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(id,{matchId:'board',turn:i+1,action:'finish'}).ok,true);}
 const row=(slot,n,ms)=>({slot,correct:n,totalMs:10*ms,answers:Array.from({length:10},(_,i)=>({status:i<n?'hit':'wrong',ms,choice:0}))});
 const rank=[row(0,10,800),row(1,9,500)];assert.equal(m.completeColor(1,[{...rank[0],correct:11},rank[1]]),false);assert.equal(m.completeColor(1,[rank[1],rank[0]]),false);assert.equal(m.completeColor(1,rank),true);assert.equal(m.snapshot().round,2);assert.equal(m.snapshot().lastMiniGame.kind,'color');assert.deepEqual(m.snapshot().economy.players.map(p=>p.cash),[660,645]);assert.equal(m.completeColor(1,rank),false);
});

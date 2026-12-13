import test from 'node:test';
import assert from 'node:assert/strict';
import colorEngine from '../arena-world-color.js';
import boardEngine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createColorGame}=colorEngine;
function setup(slots=[0,1]){let t=0;const game=createColorGame({slots,id:'color',now:()=>t,random:()=>0});return {game,at(v){t=v;return game.tick()},choose(slot,choice){return game.choose(slot,{id:'color',choice})}}}
test('shared PNG appears only in active phase; answer and other choices stay private',()=>{
 const h=setup();assert.equal(h.game.snapshot(0).colorImage,undefined);assert.equal(h.choose(0,0).ok,false);h.at(2000);const a=h.game.snapshot(0),b=h.game.snapshot(1);assert.equal(a.colorImage,b.colorImage);assert.ok(a.colorImage.startsWith('data:image/png;base64,'));assert.equal(a.correct,undefined);h.at(2200);assert.equal(h.choose(0,0).ok,true);assert.equal(h.game.snapshot(1).choice,null);assert.equal(h.game.snapshot(0).choice,0);assert.equal(h.game.snapshot(1).ranking,undefined);
 h.at(3000);assert.equal(h.choose(1,1).ok,true);assert.equal(h.game.snapshot(0).phase,'results');assert.equal(h.game.snapshot(0).correct,0);assert.equal(h.game.snapshot(0).ranking[0].points,100);assert.equal(h.game.snapshot(0).ranking[1].points,0);
});
test('minimum time, duplicate, malformed, stale id and deadline enforced',()=>{
 const h=setup([0,1,2]);h.at(2000);h.at(2119);assert.equal(h.choose(0,0).ok,true);assert.equal(h.choose(0,0).ok,false);assert.equal(h.game.choose(1,{id:'bad',choice:0}).ok,false);assert.equal(h.game.choose(1,{id:'color',choice:0,ms:1}).ok,false);assert.equal(h.choose(1,9).ok,false);h.at(2120);assert.equal(h.choose(1,0).ok,true);h.at(6000);assert.equal(h.choose(2,0).ok,false);const r=h.game.snapshot().ranking;assert.deepEqual(r.map(p=>p.status),['hit','early','miss']);assert.equal(r[0].points,100);
});
test('trusted color scores settle only once and restore board',()=>{
 let t=1000;const m=boardEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>t,random:()=>1,economyEnabled:true,id:'board'});
 for(const [i,id] of ['a','b'].entries()){assert.equal(m.roll(id,{matchId:'board',turn:i+1}).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(id,{matchId:'board',turn:i+1,action:'finish'}).ok,true);}
 const rank=[{slot:0,status:'hit',points:99,ms:800,choice:0},{slot:1,status:'wrong',points:0,ms:500,choice:1}];
 assert.equal(m.completeColor(1,[{...rank[0],points:200},rank[1]]),false);assert.equal(m.completeColor(1,rank),true);assert.equal(m.snapshot().round,2);assert.equal(m.snapshot().lastMiniGame.kind,'color');assert.deepEqual(m.snapshot().economy.players.map(p=>p.cash),[660,600]);assert.equal(m.completeColor(1,rank),false);
});

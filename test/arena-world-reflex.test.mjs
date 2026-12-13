import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-reflex.js';
const {createReflex}=engine;
function setup(slots=[0,1,2,3],decoys=[1,0,1,0,0],target=3600){let t=0,i=0;const r=createReflex({slots,id:'trial',now:()=>t,random:(min,max)=>min===2000?target:min===350?600:decoys[i++%decoys.length]});return {r,at(v){t=v;return r.tick()},press(s){return r.press(s,{id:'trial'})}}}
test('random decoys can reverse order and green follows red without preparation',()=>{
 const h=setup(),{r}=h;assert.equal(r.snapshot().phase,'dark');assert.equal(h.at(599),false);
 h.at(600);assert.equal(r.snapshot().phase,'yellow');h.at(1200);assert.equal(r.snapshot().phase,'red');h.at(1800);assert.equal(r.snapshot().phase,'yellow');h.at(2400);assert.equal(r.snapshot().phase,'red');h.at(3000);assert.equal(r.snapshot().phase,'red');
 assert.equal('greenAt' in r.snapshot(),false);assert.equal('targetAt' in r.snapshot(),false);assert.equal('deadline' in r.snapshot(),false);
 h.at(3600);assert.equal(r.snapshot().phase,'green');h.at(3750);assert.equal(h.press(2).status,'hit');h.at(3810);h.press(1);h.at(3900);h.press(0);h.at(4000);h.press(3);
 assert.equal(r.snapshot().phase,'results');assert.deepEqual(r.snapshot().ranking.map(p=>p.slot),[2,1,0,3]);assert.equal(r.snapshot().ranking[0].ms,150);
});
test('green can follow yellow or neutral without any mandatory red sequence',()=>{
 for(const [decoy,color] of [[1,'yellow'],[2,'dark']]){const h=setup([0,1],[decoy],2000);h.at(600);assert.equal(h.r.snapshot().phase,color);h.at(1200);h.at(1800);h.at(2000);assert.equal(h.r.snapshot().phase,'green');}
});
test('decoy input, duplicates, spoofed times and outsiders cannot score',()=>{
 const h=setup([0,1,2]);const {r}=h;h.at(600);assert.equal(h.press(0).status,'early');assert.equal(h.press(0).ok,false);assert.equal(h.press(7).ok,false);
 h.at(1200);assert.equal(r.press(1,{id:'trial',ms:1}).ok,false);h.at(3600);h.at(3800);assert.equal(h.press(1).status,'hit');assert.equal(h.press(0).ok,false);h.at(6100);
 assert.deepEqual(r.snapshot().ranking.map(p=>p.status),['hit','early','missed']);assert.equal(h.press(2).ok,false);
});
test('eight seats and all early responses resolve safely',()=>{
 const h=setup([0,1,2,3,4,5,6,7]);for(let i=0;i<8;i++)h.press(i);h.at(3600);assert.equal(h.r.snapshot().phase,'results');assert.equal(h.r.snapshot().ranking.length,8);assert.equal(h.r.snapshot().ranking.every(p=>p.status==='early'),true);
});

import boardEngine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
function boardFixture(count=8){let t=1000;const seats=Array.from({length:count},(_,slot)=>({id:'p'+slot,slot}));const m=boardEngine.createBoardMatch({players:seats,nodes,now:()=>t,random:()=>1,economyEnabled:true,id:'loop'});for(const p of seats){const turn=m.snapshot().turn;assert.equal(m.roll(p.id,{matchId:'loop',turn}).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(p.id,{matchId:'loop',turn,action:'finish'}).ok,true);}return m;}
test('trusted reflex ranking settles only valid hits exactly once and returns to board',()=>{
 const m=boardFixture(),rank=[{slot:3,status:'hit',ms:150},{slot:1,status:'hit',ms:200},{slot:4,status:'hit',ms:220},{slot:2,status:'hit',ms:350},{slot:0,status:'hit',ms:400},{slot:5,status:'early',ms:null},{slot:6,status:'missed',ms:null},{slot:7,status:'missed',ms:null}];
 assert.equal(m.completeReflex(1,[...rank.slice(0,7),rank[0]]),false);
 assert.equal(m.completeReflex(1,[rank[1],rank[0],...rank.slice(2)]),false);
 assert.equal(m.completeReflex(1,rank),true);const s=m.snapshot();assert.equal(s.round,2);assert.equal(s.phase,'await-roll');assert.deepEqual(s.economy.players.map(p=>p.cash),[600,645,615,660,630,600,600,600]);assert.deepEqual(s.lastMiniGame.ranking.map(p=>p.reward),[60,45,30,15,0,0,0,0]);assert.equal(m.completeReflex(1,rank),false);assert.deepEqual(m.snapshot().economy.players,s.economy.players);
});
test('all invalid attempts grant neither gold nor wins, while the next turn opens',()=>{
 const m=boardFixture(2);assert.equal(m.completeReflex(1,[{slot:0,status:'early',ms:null},{slot:1,status:'missed',ms:null}]),true);const s=m.snapshot();assert.equal(s.round,2);assert.equal(s.phase,'await-roll');assert.deepEqual(s.economy.players.map(p=>[p.cash,p.wins]),[[600,0],[600,0]]);
});

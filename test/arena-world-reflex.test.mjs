import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-reflex.js';
import boardEngine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createReflex,PENALTY_MS,BREAK_MS}=engine;
function setup(slots=[0,1],decoys=[1,0,1,2],target=3600){let t=0,i=0;const r=createReflex({slots,id:'trial',now:()=>t,random:min=>min===2000?target:min===350?600:decoys[i++%decoys.length]});return {r,at(v){t=v;return r.tick()},press(s){return r.press(s,{id:'trial',attempt:r.snapshot().attempt})}}}
test('random decoys reverse order without exposing future cue',()=>{
 const h=setup();h.at(600);assert.equal(h.r.snapshot().phase,'yellow');h.at(1200);assert.equal(h.r.snapshot().phase,'red');h.at(1800);assert.equal(h.r.snapshot().phase,'yellow');h.at(2400);assert.equal(h.r.snapshot().phase,'dark');
 assert.equal('targetAt' in h.r.snapshot(),false);assert.equal('deadline' in h.r.snapshot(),false);h.at(3600);assert.equal(h.r.snapshot().phase,'green');
});
test('three separate attempts rank by sum, not fastest single hit',()=>{
 const h=setup();let start=0;
 for(const [i,[a,b]] of [[100,200],[400,200],[400,200]].entries()){
  assert.equal(h.r.snapshot().attempt,i+1);h.at(start+3600);h.at(start+3600+Math.min(a,b));h.press(a<b?0:1);h.at(start+3600+Math.max(a,b));h.press(a<b?1:0);
  assert.equal(h.r.snapshot().phase,i===2?'results':'intermission');
  if(i<2){assert.equal(h.r.snapshot().ranking,undefined);start+=3600+Math.max(a,b)+BREAK_MS;h.at(start);}
 }
 const r=h.r.snapshot().ranking;assert.deepEqual(r.map(p=>[p.slot,p.ms]),[[1,600],[0,900]]);assert.deepEqual(r[1].attempts.map(a=>a.ms),[100,400,400]);
});
test('wrong presses and missed attempts add penalty; next attempt permits fresh input',()=>{
 const h=setup();h.at(600);assert.equal(h.press(0).status,'early');assert.equal(h.press(0).ok,false);assert.equal(h.press(7).ok,false);assert.equal(h.r.press(1,{id:'trial',attempt:1,ms:1}).ok,false);h.at(3600);h.at(6100);assert.deepEqual(h.r.snapshot().players.map(p=>p.totalMs),[PENALTY_MS,PENALTY_MS]);assert.equal(h.press(1).ok,false);
 h.at(7300);assert.equal(h.r.snapshot().attempt,2);assert.equal(h.r.press(0,{id:'trial',attempt:1}).ok,false);h.at(10900);h.at(11000);assert.equal(h.press(0).status,'hit');h.at(11100);h.press(1);h.at(12300);h.at(15900);h.at(16000);h.press(1);h.at(16100);h.press(0);
 assert.deepEqual(h.r.snapshot().ranking.map(p=>p.ms),[2800,2800]);assert.deepEqual(h.r.snapshot().ranking.map(p=>p.slot),[0,1]);
});
test('eight players all invalid complete three attempts safely',()=>{
 const h=setup([0,1,2,3,4,5,6,7]);let start=0;for(let i=0;i<3;i++){for(let s=0;s<8;s++)h.press(s);h.at(start+3600);if(i<2){start+=4800;h.at(start);}}
 assert.equal(h.r.snapshot().phase,'results');assert.equal(h.r.snapshot().ranking.every(p=>p.ms===7500&&p.hits===0),true);
});
function fixture(count=8){let t=1000;const seats=Array.from({length:count},(_,slot)=>({id:'p'+slot,slot}));const m=boardEngine.createBoardMatch({players:seats,nodes,now:()=>t,random:()=>1,economyEnabled:true,id:'loop'});for(const p of seats){const turn=m.snapshot().turn;assert.equal(m.roll(p.id,{matchId:'loop',turn}).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(p.id,{matchId:'loop',turn,action:'finish'}).ok,true);}return m;}
function row(slot,ms){const attempts=ms.map(n=>({status:n===2500?'missed':'hit',ms:n})),hits=attempts.filter(a=>a.status==='hit').length;return {slot,ms:ms.reduce((a,b)=>a+b,0),status:hits?'hit':'missed',attempts,hits};}
test('trusted three-attempt total settles four valid rewards only once',()=>{
 const m=fixture(),rank=[row(3,[50,50,50]),row(1,[100,100,100]),row(4,[200,200,200]),row(2,[300,300,300]),row(0,[2500,200,200]),row(5,[2500,2500,2500]),row(6,[2500,2500,2500]),row(7,[2500,2500,2500])];
 assert.equal(m.completeReflex(1,[{...rank[0],ms:1},...rank.slice(1)]),false);assert.equal(m.completeReflex(1,[rank[1],rank[0],...rank.slice(2)]),false);assert.equal(m.completeReflex(1,rank),true);const s=m.snapshot();assert.equal(s.round,2);assert.deepEqual(s.economy.players.map(p=>p.cash),[600,645,615,660,630,600,600,600]);assert.deepEqual(s.lastMiniGame.ranking.map(p=>p.reward),[60,45,30,15,0,0,0,0]);assert.equal(m.completeReflex(1,rank),false);
});
test('all invalid totals grant no rewards or wins',()=>{const m=fixture(2);assert.equal(m.completeReflex(1,[row(0,[2500,2500,2500]),row(1,[2500,2500,2500])]),true);assert.deepEqual(m.snapshot().economy.players.map(p=>[p.cash,p.wins]),[[600,0],[600,0]]);});

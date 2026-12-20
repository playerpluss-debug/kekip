import test from 'node:test';
import assert from 'node:assert/strict';
import {activeFork} from '../public/party-lab/crown-route-choice.mjs';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
import turns from '../arena-world-turns.js';
import luck from '../arena-world-luck.js';

test('world choice is only visible to the connected active player during the server window',()=>{
 const fork={node:1,at:100,until:20100,paths:{main:[2],side:[4]}};
 const s={connected:true,economy:{branching:true},phase:'moving',activeSlot:0,you:0,motion:{fork}};
 assert.equal(activeFork(s,99),null);assert.equal(activeFork(s,100),fork);
 assert.equal(activeFork(s,20099),fork);assert.equal(activeFork(s,20100),null);
 for(const change of [{connected:false},{you:1},{opening:{}},{phase:'await-roll'},{economy:{branching:false}},{motion:{fork:{...fork,chosen:true}}}])assert.equal(activeFork({...s,...change},101),null);
});

test('live decision profile gives a 60-second junction and validates lane ownership and deadline',()=>{
 let time=0;const m=turns.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,crownRace:true,branching:true,maxRounds:15,relaxedDecisions:true,random:()=>3,economyRandom:lo=>lo,now:()=>time});
 m.beginClock();assert.equal(m.snapshot().offlineDeadline,60000);
 const req={matchId:m.snapshot().id,turn:1};assert.ok(m.roll('a',req).ok);
 const f=m.snapshot().motion.fork;assert.equal(f.until-f.at,60000);
 const pick=id=>m.propertyAction(id,{...req,action:'fork',fast:true});
 assert.equal(pick('a').ok,false);time=f.at+12000;assert.equal(pick('b').ok,false);assert.ok(pick('a').ok);assert.equal(pick('a').ok,false);
 assert.deepEqual(m.snapshot().motion.path.slice(f.index),f.paths.side);
});

test('Luck accepts a 30-second decision window without changing the default isolated game',()=>{
 let time=0;const create=extra=>luck.createLuckGame({slots:[0,1],now:()=>time,random:()=>0,...extra});
 const game=create({turnMs:30000}),legacy=create({});
 assert.equal(game.snapshot().endsAt,30000);assert.equal(game.snapshot().turnMs,30000);assert.equal(legacy.snapshot().endsAt,15000);
 time=16000;game.tick();legacy.tick();assert.equal(game.snapshot().phase,'choose');assert.equal(legacy.snapshot().phase,'reveal');
 time=30000;game.tick();assert.equal(game.snapshot().last.kind,'timeout');
});

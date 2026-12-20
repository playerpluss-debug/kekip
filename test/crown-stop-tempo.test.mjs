import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createBoardMatch,STOP_PRESENTATION}=engine;
function harness(dice=2,side=true,near=false){
 let now=1000;let draws=0;
 const m=createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>now,random:()=>dice,economyRandom:(lo,hi)=>near&&hi===100&&draws++===0?99:lo,crownRace:true,branching:true,maxRounds:15,relaxedDecisions:true,id:'tempo'});
 const req=(action,extra={})=>({matchId:'tempo',turn:m.snapshot().turn,...(action?{action,...extra}:{})});
 const act=(action,extra,actor='a')=>m.propertyAction(actor,req(action,extra));
 const tick=t=>{now=t;return m.tick()};
 m.beginClock();assert.ok(m.roll('a',req()).ok);
 while(m.snapshot().motion.fork&&!m.snapshot().motion.fork.chosen){
  const f=m.snapshot().motion.fork;now=f.at;assert.ok(act('fork',{index:f.index,fast:side}).ok);
 }
 tick(m.snapshot().motion.endsAt);
 return {m,act,tick,req,now:()=>now};
}
test('successful shop purchase restarts only a short presentation window, and expires exactly once',()=>{
 const {m,act,tick,now}=harness();
 const s=m.snapshot(),p=s.economy.players[0],item=s.economy.offer.stock.items.find(i=>s.economy.catalog[i].price<=p.cash);
 assert.equal(s.autoFinishMs,null);assert.equal(s.offlineDeadline-now(),60000);
 assert.equal(act('shop',{item:999}).ok,false);assert.equal(m.snapshot().offlineDeadline,s.offlineDeadline);
 assert.ok(act('shop',{item}).ok);
 const next=m.snapshot();assert.equal(next.autoFinishMs,STOP_PRESENTATION.purchase);
 assert.equal(next.offlineDeadline-now(),STOP_PRESENTATION.purchase);
 assert.equal(next.economy.players[0].cash,p.cash-s.economy.catalog[item].price);
 assert.equal(act('shop',{item}).ok,false);
 assert.equal(tick(next.offlineDeadline-1),false);
 assert.equal(tick(next.offlineDeadline),true);assert.equal(m.snapshot().turn,2);
 assert.equal(m.snapshot().autoFinishMs,null);assert.equal(m.snapshot().economy.players[0].items.length,p.items.length+1);
 assert.equal(tick(next.offlineDeadline),false);
 assert.equal(m.propertyAction('a',{matchId:'tempo',turn:1,action:'finish'}).ok,false);
});
test('a crown stops the walk before the next fork; reconnect cannot replay an expired decision',()=>{
 const {m,act,tick,now}=harness(6,false,true);
 const before=m.snapshot(),checkpoint=before.economy.serial;
 assert.equal(before.players[0].node,2);assert.equal(before.economy.offer.buy,2);
 assert.deepEqual(before.last.path,[2]);assert.equal(before.offlineDeadline-now(),45000);
 assert.equal(act('crown',{checkpoint}).ok,false);
 assert.equal(act('finish',{checkpoint},'b').ok,false);
 m.setOnline('a',false);const deadline=m.snapshot().offlineDeadline;
 assert.equal(deadline-now(),4500);tick(deadline);m.setOnline('a',true);
 const s=m.snapshot();assert.equal(s.turn,1);assert.equal(s.motion.resumed,true);
 assert.deepEqual(s.motion.path,[3,6,7,8,9]);assert.equal(s.motion.moveAt,deadline);
 assert.equal(act('finish',{checkpoint}).ok,false);
 tick(s.motion.endsAt);assert.equal(m.snapshot().players[0].node,9);
 assert.equal(m.snapshot().economy.offer.buy,null);
});
test('a timely pass resumes only unused steps and offers the next junction',()=>{
 const {m,act}=harness(6,false,true),checkpoint=m.snapshot().economy.serial;
 assert.ok(act('finish',{checkpoint}).ok);assert.equal(m.snapshot().motion.fork.node,6);
 assert.equal(act('finish',{checkpoint}).ok,false);
});
test('duel resolution releases the decision clock, ordinary event keeps presentation',()=>{
 const {m,act,now}=harness(4,false);
 assert.equal(m.snapshot().offlineDeadline-now(),20000);
 assert.equal(m.snapshot().autoFinishMs,null);
 assert.ok(act('duel',{move:0}).ok);assert.ok(act('duel',{move:0},'b').ok);
 assert.equal(m.snapshot().autoFinishMs,STOP_PRESENTATION.event);assert.equal(m.snapshot().offlineDeadline-now(),STOP_PRESENTATION.event);
 const gain=harness(1,false);
 assert.equal(gain.m.snapshot().economy.arrival.tile,'gain');
 assert.equal(gain.m.snapshot().offlineDeadline-gain.now(),STOP_PRESENTATION.event);
});
test('valid portal decision remains a real decision until used; transfer preserves event time',()=>{
 const {m,act,now}=harness(2,false);const s=m.snapshot();
 assert.ok(s.economy.offer.transfer);assert.equal(s.autoFinishMs,null);assert.equal(s.offlineDeadline-now(),45000);
 assert.ok(act('transfer').ok);
 const next=m.snapshot();
 assert.equal(next.economy.players[0].cash,s.economy.players[0].cash-s.economy.offer.transfer.cost);
 if(next.economy.offer.buy&&next.economy.players[0].cash>=next.economy.price){assert.equal(next.autoFinishMs,null);assert.equal(next.offlineDeadline,s.offlineDeadline);}
 else assert.equal(next.offlineDeadline-now(),STOP_PRESENTATION.event);
});

test('seeded board-only benchmark covers all 12 live seat and round combinations',async()=>{
 const {simulateTempo}=await import('../scripts/kekipoly-tempo-audit.mjs');
 let quiet=0,bought=0,purchases=0;
 for(const size of [2,4,6,8])for(const rounds of [10,15,20]){
  const r=simulateTempo({size,rounds});quiet+=r.quiet;bought+=r.crownsBought;purchases+=r.shopBuys;
  assert.equal(r.final.length,size);assert.ok(r.boardMs>0);
  assert.ok(r.shopBuys<=r.shopOffers);
 }
 assert.ok(quiet>0&&bought>0&&purchases>0);
});

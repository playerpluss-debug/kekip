import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-economy.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createEconomy,prices}=engine;
function setup(){const e=createEconomy({players:['a','b'],nodes,random:()=>0});let t=0;const arrive=(id,node)=>{const from=node===1?44:node-1;return e.arrive(id,{turn:++t,from,path:[node]});};return {e,arrive,turn:()=>t,finish:id=>e.finishTurn(id,t),cash:id=>e.snapshot().players.find(p=>p.id===id).cash,lot:n=>e.snapshot().properties.find(p=>p.id===n)};}
test('city purchase, duplicate prevention, rental transfer, no self rent',()=>{
 const h=setup(),{e}=h;h.arrive('a',2);assert.equal(e.buy('b',h.turn()).ok,false);assert.equal(e.buy('a',h.turn()).cost,100);assert.equal(e.buy('a',h.turn()).ok,false);assert.equal(h.cash('a'),500);h.finish('a');
 h.arrive('b',2);assert.equal(e.buy('b',h.turn()).ok,false);assert.equal(h.finish('b').paid,10);assert.equal(h.cash('a'),510);assert.equal(h.cash('b'),590);h.arrive('a',2);assert.equal(h.finish('a').paid,0);
});
test('three cities unlock balanced buildings and tier rent, sale refund',()=>{
 const h=setup(),{e}=h;
 for(const n of [2,4,6]){h.arrive('a',n);assert.equal(e.buy('a',h.turn()).ok,true);if(n!==6)assert.equal(e.upgrade('a',h.turn(),n).ok,false);h.finish('a');}
 assert.equal(e.rent(2),20);h.arrive('a',13);assert.equal(e.upgrade('a',h.turn(),2).cost,80);assert.equal(e.rent(2),30);assert.equal(e.upgrade('a',h.turn(),4).ok,false);h.finish('a');
 h.arrive('a',13);assert.equal(e.upgrade('a',h.turn(),2).error,'UNEQUAL_BUILDING');assert.equal(e.sellCity('a',h.turn(),4).ok,false);assert.equal(e.sellBuilding('a',h.turn(),2).value,40);assert.equal(e.sellCity('a',h.turn(),4).value,60);assert.equal(e.rent(2),10);h.finish('a');
});
test('atomic voluntary trade and stale acceptance protection',()=>{
 const h=setup(),{e}=h;h.arrive('a',2);e.buy('a',h.turn());h.finish('a');h.arrive('b',4);e.buy('b',h.turn());h.finish('b');h.arrive('a',13);
 const offer=e.propose('a',h.turn(),'b',{cash:20,cities:[2]},{cash:0,cities:[4]});assert.equal(offer.ok,true);assert.equal(e.respond('a',h.turn(),offer.offerId,true).ok,false);assert.equal(e.respond('b',h.turn(),offer.offerId,true).ok,true);assert.equal(h.lot(2).owner,'b');assert.equal(h.lot(4).owner,'a');assert.equal(h.cash('a'),480);assert.equal(h.cash('b'),520);assert.equal(e.respond('b',h.turn(),offer.offerId,true).ok,false);h.finish('a');
});
test('lap and special rewards, ranking replay denied, final valuation',()=>{
 const h=setup(),{e}=h;h.arrive('a',1);h.finish('a');assert.equal(h.cash('a'),700);h.arrive('b',3);h.finish('b');assert.equal(h.cash('b'),580);assert.equal(e.rewardRound(1,['a','a']).ok,false);assert.equal(e.rewardRound(1,['a','b']).ok,true);assert.equal(e.rewardRound(1,['a','b']).ok,false);assert.equal(h.cash('a'),760);assert.equal(h.cash('b'),625);assert.equal(e.standings()[0].id,'a');
});
test('unpayable rent is capped, never negative; no elimination',()=>{
 const h=setup(),{e}=h;h.arrive('a',44);e.buy('a',h.turn());h.finish('a');for(const n of [41,43,36,2]){h.arrive('b',n);assert.equal(e.buy('b',h.turn()).ok,true);h.finish('b');}assert.equal(h.cash('b'),0);h.arrive('b',44);const r=h.finish('b');assert.equal(r.paid,0);assert.equal(r.forgiven,17);assert.equal(h.cash('b'),0);assert.equal(e.snapshot().players.length,2);
});
test('invalid route, replay, immutable public snapshots and full price table',()=>{
 const h=setup(),{e}=h;assert.throws(()=>e.arrive('a',{turn:1,from:1,path:[4]}));h.arrive('a',2);assert.throws(()=>e.arrive('a',{turn:1,from:1,path:[2]}));const s=e.snapshot();s.players[0].cash=99999;s.properties[0].owner='b';assert.equal(h.cash('a'),600);assert.equal(h.lot(2).owner,null);assert.equal(Object.keys(prices).length,8);assert.equal(s.properties.length,24);
});

import turnEngine from '../arena-world-turns.js';
test('opt-in economy waits for property decisions; default board still advances automatically',()=>{
 let time=1000;const m=turnEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>time,random:()=>1,id:'economy',economyEnabled:true});
 const req=action=>({matchId:'economy',turn:m.snapshot().turn,action});
 assert.equal(m.snapshot().economy.players[0].cash,600);
 assert.equal(m.roll('a',{matchId:'economy',turn:1}).ok,true);time=m.snapshot().motion.endsAt;m.tick();
 assert.equal(m.snapshot().phase,'property-action');assert.equal(m.snapshot().activeSlot,0);assert.equal(m.snapshot().economy.active.buyOpen,true);
 assert.equal(m.roll('b',{matchId:'economy',turn:1}).ok,false);
 assert.equal(m.propertyAction('b',req('buy')).ok,false);assert.equal(m.propertyAction('a',req('buy')).ok,true);assert.equal(m.propertyAction('a',req('finish')).ok,true);
 assert.equal(m.snapshot().economy.properties.find(p=>p.id===2).ownerSlot,0);assert.equal(m.snapshot().activeSlot,1);
 assert.equal(m.roll('b',{matchId:'economy',turn:2}).ok,true);time=m.snapshot().motion.endsAt;m.tick();
 assert.equal(m.snapshot().economy.active.due,10);assert.equal(m.propertyAction('b',req('finish')).paid,10);assert.equal(m.snapshot().phase,'minigame-pending');
 assert.equal(m.nextRound(1,['a','a']),false);assert.equal(m.nextRound(1,['a','b']),true);assert.equal(m.snapshot().economy.players[0].cash,570);assert.equal(m.snapshot().economy.players[1].cash,635);
 const plain=turnEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,id:'plain'});
 assert.equal(plain.snapshot().economy,undefined);
});
test('12-round opt-in match finishes once and produces ranked standings',()=>{
 let time=1000;const m=turnEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>time,random:()=>1,economyRandom:()=>0,id:'end',economyEnabled:true,maxRounds:12});
 for(let r=1;r<=12;r++){for(const id of ['a','b']){const turn=m.snapshot().turn;assert.equal(m.roll(id,{matchId:'end',turn}).ok,true);time=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(id,{matchId:'end',turn,action:'finish'}).ok,true);}assert.equal(m.nextRound(r,['a','b']),true);}
 assert.equal(m.snapshot().phase,'finished');assert.equal(m.snapshot().standings[0].slot,0);assert.equal(m.nextRound(12,['a','b']),false);
});

test('16-round board progression buys a district, builds all tiers, collects rent and settles a voluntary KA trade',()=>{
 let t=1000,rollIndex=0;const rolls=[1,1,2,2,2,2,...Array(26).fill(1)];
 const m=turnEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>t,random:()=>rolls[rollIndex++],economyRandom:()=>3,id:'district',economyEnabled:true,maxRounds:16});
 const cash=slot=>m.snapshot().economy.players.find(p=>p.slot===slot).cash,lot=id=>m.snapshot().economy.properties.find(p=>p.id===id);
 const action=(id,action,extra={})=>m.propertyAction(id,{matchId:'district',turn:m.snapshot().turn,action,...extra});
 const roll=id=>{assert.equal(m.roll(id,{matchId:'district',turn:m.snapshot().turn}).ok,true);t=m.snapshot().motion.endsAt;assert.equal(m.tick(),true);};
 let totalRent=0;
 for(let round=1;round<=16;round++){
  roll('a');
  if(round<=3){const n=[2,4,6][round-1],before=cash(0);assert.equal(action('a','buy').cost,100);assert.equal(cash(0),before-100);assert.equal(lot(n).ownerSlot,0);}
  if(round===10){const beforeA=cash(0),beforeB=cash(1);const o=action('a','propose',{toSlot:1,give:{cash:0,cities:[]},take:{cash:150,cities:[]}});assert.equal(o.ok,true);assert.equal(action('b','respond',{offerId:o.offerId,accept:true}).ok,true);assert.equal(cash(0),beforeA+150);assert.equal(cash(1),beforeB-150);assert.equal(action('b','respond',{offerId:o.offerId,accept:true}).ok,false);}
  if(round>=3&&round<=11){const n=[2,4,6][(round-3)%3],before=cash(0),level=lot(n).level;const r=action('a','upgrade',{node:n});assert.equal(r.ok,true,'upgrade round '+round+' '+JSON.stringify(r));assert.equal(cash(0),before-r.cost);assert.equal(lot(n).level,level+1);assert.equal(action('a','upgrade',{node:n}).ok,false);}
  assert.equal(action('a','finish').ok,true);roll('b');
  const due=m.snapshot().economy.active.due,beforeA=cash(0),beforeB=cash(1);
  if(due){const r=action('b','finish');assert.equal(r.paid,Math.min(beforeB,due));assert.equal(cash(0),beforeA+r.paid);assert.equal(cash(1),beforeB-r.paid);totalRent+=r.paid;}
  else assert.equal(action('b','finish').ok,true);
  assert.equal(m.nextRound(round,['a','b']),true);
 }
 assert.ok(totalRent>0);for(const n of [2,4,6]){assert.equal(lot(n).level,3);assert.equal(lot(n).rent,80);}assert.equal(m.snapshot().phase,'finished');assert.equal(m.snapshot().standings.find(p=>p.slot===0).regions,1);
 assert.equal(m.snapshot().standings.find(p=>p.slot===0).buildingValue,612);
});

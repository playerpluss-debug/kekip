// Synthetic board-only benchmark: no real player timing or actual mini-game
// duration is claimed. Separate seeded dice/economy/stock streams; no DB.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
import engine from '../arena-world-turns.js';
function rng(seed){
 let state=seed>>>0;
 return (lo,hi)=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return lo+Math.floor(state/4294967296*(hi-lo));};
}
export function simulateTempo({size,rounds,seed=7,implementation=engine}){
 let time=0,firstCrownMs=null,shopOffers=0,shopBuys=0,crownsBought=0,transfers=0,quiet=0,multiChoices=0;
 const players=Array.from({length:size},(_,slot)=>({slot,id:'p'+slot}));
 const m=implementation.createBoardMatch({players,nodes,now:()=>time,random:rng(seed),economyRandom:rng(seed+1),stockRandom:rng(seed+2),crownRace:true,branching:true,maxRounds:rounds,relaxedDecisions:true,id:'audit'});
 const req=(s,action,extra={})=>({matchId:s.id,turn:s.turn,...(action?{action,...extra}:{})});
 const act=(s,action,extra={},slot=s.activeSlot)=>assert.equal(m.propertyAction('p'+slot,req(s,action,extra)).ok,true,action);
 m.beginClock();
 for(let round=1;round<=rounds;round++){
  for(let i=0;i<size;i++){
   let s=m.snapshot();assert.equal(s.phase,'await-roll');time+=1000;assert.ok(m.roll('p'+s.activeSlot,req(s)).ok);
   while(m.snapshot().motion){
   for(let j=0;j<20;j++){
    s=m.snapshot();const f=s.motion.fork;
    if(!f||f.chosen)break;
    time=f.at+600;act(s,'fork',{index:f.index,fast:(round+i+j)%2===0});
    if(j===19)throw Error('fork loop');
   }
   time=m.snapshot().motion.endsAt;assert.ok(m.tick());s=m.snapshot();
   assert.equal(s.phase,'property-action');
   if(s.economy.offer.checkpoint){
    const e=s.economy,buy=e.players.find(p=>p.slot===s.activeSlot).cash>=e.price;
    time+=800;act(s,buy?'crown':'finish',{checkpoint:e.serial});
    if(buy){crownsBought++;firstCrownMs??=time}
   }
   }
   s=m.snapshot();
   if(s.economy.offer.shop)shopOffers++;
   if(s.economy.duel){
    const slots=s.economy.duel.slots;
    for(const [j,slot] of slots.entries()){time+=700;act(m.snapshot(),'duel',{move:(round+j)%3},slot);}
   }
   for(let j=0;j<5;j++){
    s=m.snapshot();const e=s.economy,p=e.players.find(x=>x.slot===s.activeSlot),o=e.offer;
    const item=o.shop?o.stock.items.find(id=>p.cash>=e.catalog[id].price):null;
    let action=null,extra={};
    if(o.buy&&p.cash>=e.price)action='crown';
    else if(item!=null){action='shop';extra={item,...(p.items.length===3?{replace:0,previous:p.items[0]}:{})};}
    else if(o.transfer&&p.cash>=o.transfer.cost)action='transfer';
    if(!action)break;
    assert.equal(s.autoFinishMs??null,null,'remaining choice must not auto-finish');
    if(j>0)multiChoices++;
    time+=800;act(s,action,extra);
    if(action==='crown'){crownsBought++;firstCrownMs??=time;}
    if(action==='shop')shopBuys++;
    if(action==='transfer')transfers++;
    if(j===4)throw Error('stop choice loop');
   }
   s=m.snapshot();
   if(s.autoFinishMs===2200)quiet++;
   assert.ok(s.offlineDeadline>=time);time=s.offlineDeadline;assert.ok(m.tick());
  }
  assert.equal(m.snapshot().phase,'minigame-pending');
  // Identical rotated synthetic rankings, not timing or play of the five halls.
  const ranks=players.map((_,i)=>players[(i+round-1)%size].id);
  assert.ok(m.nextRound(round,ranks,size));
 }
 const s=m.snapshot();assert.equal(s.phase,'finished');
 const final=s.economy.players.map(p=>({slot:p.slot,cash:p.cash,crowns:p.crowns,hp:p.hp}));
 assert.equal(final.reduce((n,p)=>n+p.crowns,0),crownsBought);
 return {size,rounds,seed,boardMs:time,firstCrownMs,shopOffers,shopBuys,crownsBought,transfers,quiet,multiChoices,final};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const implementation=process.argv[2]?(await import(pathToFileURL(resolve(process.argv[2])).href)).default:engine;
 for(const size of [2,4,6,8])for(const rounds of [10,15,20])console.log(JSON.stringify(simulateTempo({size,rounds,implementation})));
}

'use strict';
// E01: isolated match-only ledger. No KC, account or database writes.
// Only trusted board engine calls arrive, finishTurn and rewardRound.
const {randomInt}=require('node:crypto');
const prices=Object.freeze(Object.fromEntries([
 ['lavanta',100,80,110,150],['gul',110,80,110,150],['ay',120,90,120,160],['orman',130,90,120,160],['kristal',140,100,130,170],['safak',150,100,130,170],['kraliyet',160,110,140,180],['yildiz',170,110,140,180]
].map(([group,price,...build])=>[group,Object.freeze({price,rent:price/10,build:Object.freeze(build)})])));
function createEconomy({players,nodes,random=randomInt}){
 if(!Array.isArray(players)||players.length<2||players.length>8||new Set(players).size!==players.length||players.some(x=>typeof x!=='string'||!x))throw Error('Invalid players');
 const accounts=new Map(players.map(id=>[id,{cash:600,wins:0}])),board=new Map(nodes.map(n=>[n.id,n])),lots=new Map(nodes.filter(n=>n.type==='property').map(n=>[n.id,{id:n.id,group:n.group,owner:null,level:0}]));
 if(lots.size!==24||Object.keys(prices).some(g=>[...lots.values()].filter(p=>p.group===g).length!==3))throw Error('Invalid properties');
 const groups=g=>[...lots.values()].filter(p=>p.group===g),complete=(g,id)=>!!id&&groups(g).every(p=>p.owner===id);
 const fail=error=>({ok:false,error}),ok=extra=>({ok:true,...extra});
 let active=null,lastTurn=0,lastReward=0,revision=0,offer=null,offerSerial=0;
 const account=id=>accounts.get(id),property=id=>lots.get(id);
 function rent(id){const p=property(id);if(!p||!p.owner)return 0;return prices[p.group].rent*(p.level?[0,3,5,8][p.level]:complete(p.group,p.owner)?2:1);}
 function snapshot(){return {revision,active:active?{...active}:null,players:[...accounts].map(([id,a])=>({id,...a})),properties:[...lots.values()].map(p=>({...p,price:prices[p.group].price,build:[...prices[p.group].build],rent:rent(p.id)})),offer:offer?structuredClone(offer):null};}
 function changed(){revision++;}
 function arrive(id,{turn,from,path}){
  const a=account(id);if(active||!a||!Number.isSafeInteger(turn)||turn!==lastTurn+1||!Array.isArray(path)||path.length<1||path.length>6||!board.has(from))throw Error('Invalid arrival');
  let n=from;for(const to of path){if(board.get(n)?.next!==to)throw Error('Invalid path');n=to;}
  const tile=board.get(n);let delta=path.includes(1)?100:0;
  if(tile.type==='chance'){const i=random(0,4);if(!Number.isInteger(i)||i<0||i>3)throw Error('Invalid random');delta+=[-20,0,20,40][i];}
  else delta+=({income:35,treasure:50,bonus:40,tax:-25}[tile.type]||0);
  a.cash=Math.max(0,a.cash+delta);const p=property(n);const due=p?.owner&&p.owner!==id?rent(n):0;
  active={id,turn,node:n,upgraded:false,due,creditor:due?p.owner:null,buyOpen:!!p&&!p.owner,arrivalDelta:delta};lastTurn=turn;changed();return snapshot();
 }
 function authorized(id,turn){return active?.id===id&&active.turn===turn;}
 function buy(id,turn){if(!authorized(id,turn))return fail('NOT_YOUR_TURN');const p=property(active.node),a=account(id);if(!active.buyOpen||!p||p.owner)return fail('NOT_AVAILABLE');const cost=prices[p.group].price;if(a.cash<cost)return fail('INSUFFICIENT_CASH');a.cash-=cost;p.owner=id;active.buyOpen=false;changed();return ok({cost});}
 function upgrade(id,turn,node){if(!authorized(id,turn))return fail('NOT_YOUR_TURN');const p=property(node),a=account(id);if(active.due)return fail('RENT_PENDING');if(active.upgraded||!p||p.owner!==id||!complete(p.group,id)||p.level>=3)return fail('UPGRADE_LOCKED');if(groups(p.group).some(q=>p.level+1-q.level>1))return fail('UNEQUAL_BUILDING');const cost=prices[p.group].build[p.level];if(a.cash<cost)return fail('INSUFFICIENT_CASH');a.cash-=cost;p.level++;active.upgraded=true;changed();return ok({cost,level:p.level});}
 function sellBuilding(id,turn,node){if(!authorized(id,turn))return fail('NOT_YOUR_TURN');const p=property(node);if(!p||p.owner!==id||p.level===0||groups(p.group).some(q=>q.level-(p.level-1)>1))return fail('SELL_LOCKED');const value=Math.floor(prices[p.group].build[p.level-1]*.5);p.level--;account(id).cash+=value;offer=null;changed();return ok({value});}
 function sellCity(id,turn,node){if(!authorized(id,turn))return fail('NOT_YOUR_TURN');const p=property(node);if(!p||p.owner!==id||groups(p.group).some(q=>q.level>0))return fail('SELL_LOCKED');const value=Math.floor(prices[p.group].price*.6);p.owner=null;account(id).cash+=value;offer=null;changed();return ok({value});}
 function validSide(side,id){return !!side&&Number.isSafeInteger(side.cash)&&side.cash>=0&&Array.isArray(side.cities)&&side.cities.length<=24&&new Set(side.cities).size===side.cities.length&&side.cities.every(n=>property(n)?.owner===id&&groups(property(n).group).every(p=>p.level===0))&&account(id).cash>=side.cash;}
 function propose(id,turn,to,give,take){if(!authorized(id,turn)||active.due||id===to||!account(to)||!validSide(give,id)||!validSide(take,to)||(!give.cash&&!take.cash&&!give.cities.length&&!take.cities.length))return fail('INVALID_OFFER');offer={id:++offerSerial,turn,from:id,to,give:{cash:give.cash,cities:[...give.cities]},take:{cash:take.cash,cities:[...take.cities]}};changed();return ok({offerId:offer.id});}
 function respond(id,turn,offerId,accept){if(!offer||offer.to!==id||offer.turn!==turn||offer.id!==offerId||typeof accept!=='boolean'||!authorized(offer.from,turn))return fail('STALE_OFFER');const o=offer;if(accept&&(!validSide(o.give,o.from)||!validSide(o.take,o.to))){offer=null;changed();return fail('OFFER_CHANGED');}if(accept){account(o.from).cash+=o.take.cash-o.give.cash;account(o.to).cash+=o.give.cash-o.take.cash;for(const n of o.give.cities)property(n).owner=o.to;for(const n of o.take.cities)property(n).owner=o.from;}offer=null;changed();return ok({accepted:accept});}
 function finishTurn(id,turn){if(!authorized(id,turn))return fail('NOT_YOUR_TURN');const a=account(id),paid=Math.min(a.cash,active.due);if(paid){a.cash-=paid;account(active.creditor).cash+=paid;}const forgiven=active.due-paid;active=null;offer=null;changed();return ok({paid,forgiven});}
 function rewardRound(round,ranking,qualifiedCount=ranking?.length){if(active||!Number.isSafeInteger(round)||round!==lastReward+1||lastTurn!==round*players.length||!Array.isArray(ranking)||ranking.length!==players.length||new Set(ranking).size!==ranking.length||ranking.some(id=>!account(id))||!Number.isInteger(qualifiedCount)||qualifiedCount<0||qualifiedCount>ranking.length)return fail('INVALID_RANKING');ranking.forEach((id,i)=>{if(i>=qualifiedCount)return;account(id).cash+=[60,45,30,15][i]||0;if(i===0)account(id).wins++;});lastReward=round;changed();return ok();}
 function standings(){const rows=[...accounts].map(([id,a])=>{const owned=[...lots.values()].filter(p=>p.owner===id),cityValue=owned.reduce((s,p)=>s+prices[p.group].price,0),buildingValue=Math.floor(owned.reduce((s,p)=>s+prices[p.group].build.slice(0,p.level).reduce((x,y)=>x+y,0),0)*.6),regions=Object.keys(prices).filter(g=>complete(g,id)).length;return {id,cash:a.cash,cityValue,buildingValue,score:a.cash+cityValue+buildingValue,regions,wins:a.wins};}).sort((a,b)=>b.score-a.score||b.regions-a.regions||b.wins-a.wins);return rows.map(p=>({...p,rank:rows.findIndex(q=>q.score===p.score&&q.regions===p.regions&&q.wins===p.wins)+1}));}
 return {snapshot,arrive,buy,upgrade,sellBuilding,sellCity,propose,respond,finishTurn,rewardRound,standings,rent};
}
module.exports={createEconomy,prices};

'use strict';
const {randomInt}=require('node:crypto');
const STARTING_CASH=1000,MIN_BID=50,INCREMENT=25,INITIAL=15000,EXTEND=5000,CAP=40000,REVEAL=6000;
const Items=require('./acik-artirma-items');
const active=r=>r.phase==='bidding'||r.phase==='reveal';
const money=n=>Number.isSafeInteger(n)&&n>=0;
const JOKER_LIMITS=Object.freeze({appraisal:2,authenticity:1,hint:2});
const JOKERS=Object.keys(JOKER_LIMITS);
function newJokers(){return {...JOKER_LIMITS};}
function privateResult(item,kind){
 if(kind==='appraisal'){const min=Math.floor(item.value/100)*100;return {min,max:min+100};}
 if(kind==='authenticity'&&item.type==='chest')return {authentic:item.contents.every(c=>c.condition!=='replica'),chest:true};
 if(kind==='hint'&&item.type==='chest')return {text:'Uzman sandıkta '+item.contents.length+' eser olduğunu tespit etti.'};
 if(kind==='authenticity')return {authentic:item.condition==='replica'?false:['original','damaged'].includes(item.condition)?true:null};
 if(kind==='hint'){const tier=Items.TIERS.findIndex(t=>t.id===item.rarity);return {text:tier<0?'Uzman kaydı bulunamadı.':tier<2?'Uzman talebin sınırlı olabileceğini düşünüyor.':tier===2?'Uzman orta-üst düzey koleksiyon ilgisi bekliyor.':'Uzman güçlü koleksiyon talebi olabileceğini düşünüyor.'};}
 return null;
}
function useJoker(r,id,seq,kind,t){
 if(!valid(r,id,seq,t)||!JOKERS.includes(kind))return false;
 const p=r.players.find(p=>p.id===id),item=r.deck[r.index];
 if(!available(r,p)&&r.leader!==id)return false;
 if(!p.jokers||!(p.jokers[kind]>0)||p.jokerResults?.[kind])return false;
 const result=privateResult(item,kind);
 if(!result||kind==='authenticity'&&result.authentic===null)return false;
 p.jokers[kind]--;p.jokerResults??={};p.jokerResults[kind]=result;return true;
}
function jokerView(r,p,live){
 if(r.phase==='lobby'||!p)return null;
 const remaining={...newJokers(),...p.jokers},results=active(r)?p.jokerResults||{}:{};
 return {remaining,results:Object.fromEntries(JOKERS.filter(k=>results[k]).map(k=>[k,{...results[k]}])),available:JOKERS.filter(k=>live&&(available(r,p)||r.leader===p.id)&&remaining[k]>0&&!results[k]&&(k!=='authenticity'||(!!r.deck[r.index]?.condition||r.deck[r.index]?.type==='chest')))};
}
function nextLot(r,t){r.index++;r.sequence++;r.passed=[];for(const p of r.players)p.jokerResults={};r.leader=null;r.bid=0;r.sale=null;r.pausedRemaining=null;r.pausedCap=null;if(r.index>=r.deck.length){r.phase='final';r.deadline=null;r.hardDeadline=null;r.finalStandings=standings(r);return;}r.phase='bidding';const item=r.deck[r.index];if(item.type!=='chest')remember(r,[item.id]);r.deadline=t+(r.players.some(p=>p.cash>=minBid(r))?INITIAL:2000);r.hardDeadline=t+CAP;}
function remember(r,ids){r.recentItems=[...(r.recentItems||[]).filter(x=>!ids.includes(x)),...ids].slice(-Items.RECENT_LIMIT);}
function start(r,t,rng=randomInt){if(r.phase!=='lobby'||r.players.length<3||r.players.length>8||!r.players.every(p=>p.online&&p.ready))return false;r.deck=Items.makeAuctionDeck(r.settings.lots||r.players.length*3,r.recentItems||[],rng);r.index=-1;r.sequence=(r.sequence||0);r.history=[];r.aborted=false;r.finalStandings=null;r.players.forEach(p=>{p.cash=STARTING_CASH;p.items=[];p.bidCount=0;p.jokers=newJokers();p.jokerResults={};});nextLot(r,t);return true;}
function minBid(r){return r.bid?r.bid+INCREMENT:r.deck?.[r.index]?.type==='chest'?100:MIN_BID;}
function available(r,p){return p.id!==r.leader&&!r.passed.includes(p.id)&&p.cash>=minBid(r);}
function valid(r,id,seq,t){return r.phase==='bidding'&&r.deadline!==null&&t<r.deadline&&seq===r.sequence&&r.players.some(p=>p.id===id&&p.online);}
function publicItem(i){return {id:i.id,condition:i.condition??null,title:i.title,category:i.category,rarity:i.rarity??null,value:i.value,...(i.paid!=null?{paid:i.paid}:{}),...(i.chest?{chest:true}:{})};}
function settle(r,t){
 const item=r.deck[r.index],winner=r.players.find(p=>p.id===r.leader),chest=item.type==='chest',contents=chest?item.contents:[item];
 if(chest)remember(r,contents.map(c=>c.id));
 if(winner){winner.cash-=r.bid;let assigned=0;for(const [i,c] of contents.entries()){const paid=i===contents.length-1?r.bid-assigned:Math.floor(r.bid*c.value/item.value);assigned+=paid;winner.items.push({...c,paid,...(chest?{chest:true}:{})});}}
 r.sale={...publicItem(item),type:chest?'chest':'item',paid:winner?r.bid:0,winner:winner?.username??null,profit:winner?item.value-r.bid:null,...(chest?{contents:contents.map(publicItem)}:{})};
 r.history.push({...r.sale});r.phase='reveal';r.sequence++;r.deadline=t+REVEAL;r.hardDeadline=null;r.pausedRemaining=null;r.pausedCap=null;
}
function closeIfDone(r,t){if(!r.players.some(p=>available(r,p)))settle(r,t);}
function bid(r,id,seq,amount,expected,t){if(!valid(r,id,seq,t)||!money(amount)||expected!==r.bid||amount<minBid(r)||amount%INCREMENT!==0)return false;const p=r.players.find(p=>p.id===id);if(!available(r,p)||amount>p.cash)return false;p.bidCount=(p.bidCount||0)+1;r.bid=amount;r.leader=id;if(r.deadline-t<EXTEND)r.deadline=Math.min(r.hardDeadline,t+EXTEND);closeIfDone(r,t);return true;}
function pass(r,id,seq,t){if(!valid(r,id,seq,t))return false;const p=r.players.find(p=>p.id===id);if(!available(r,p))return false;r.passed.push(id);closeIfDone(r,t);return true;}
function advance(r,t){if(!active(r)||r.deadline===null||t<r.deadline)return false;if(r.phase==='bidding')settle(r,t);else nextLot(r,t);return true;}
function reconcile(r,t){if(!active(r))return false;const all=r.players.every(p=>p.online);if(!all&&r.deadline!==null){r.pausedRemaining=Math.max(1,r.deadline-t);r.pausedCap=r.hardDeadline===null?null:Math.max(r.pausedRemaining,r.hardDeadline-t);r.deadline=null;r.hardDeadline=null;return true;}if(all&&r.pausedRemaining!=null){r.deadline=t+r.pausedRemaining;r.hardDeadline=r.pausedCap===null?null:t+r.pausedCap;r.pausedRemaining=null;r.pausedCap=null;return true;}return false;}
function collectionStats(items=[]){const groups=new Map();for(const i of items){if(!groups.has(i.category))groups.set(i.category,new Map());const group=groups.get(i.category);if(!group.has(i.id))group.set(i.id,i.value);}return [...groups].map(([category,group])=>{const value=[...group.values()].reduce((n,v)=>n+v,0);return {category,count:group.size,value,bonus:group.size>=3?Math.floor(value*15/100):0};});}
function standings(r){if(r.phase==='final'&&r.finalStandings)return r.finalStandings;const rows=r.players.map(p=>{const value=(p.items||[]).reduce((n,i)=>n+i.value,0),cash=p.cash??STARTING_CASH,bonus=collectionStats(p.items).reduce((n,c)=>n+c.bonus,0);return {username:p.username,cash,value,bonus,wealth:cash+value+bonus,items:p.items?.length||0};}).sort((a,b)=>b.wealth-a.wealth||a.username.localeCompare(b.username,'tr'));return rows.map(p=>({...p,rank:1+rows.filter(q=>q.wealth>p.wealth).length}));}
function resultRows(r){
 if(r.phase!=='final'||r.aborted||!r.matchId||r.history.length!==r.deck.length||r.players.filter(p=>p.bidCount>0).length<2)return [];
 const ranks=new Map(standings(r).map(p=>[p.username,p]));
 return r.players.filter(p=>p.bidCount>0).map(p=>{const s=ranks.get(p.username);return {accountId:p.id,result:{complete:true,win:s.rank===1,rank:s.rank,wealth:s.wealth,items:s.items,collections:collectionStats(p.items).filter(c=>c.bonus>0).length}};});
}
function afterRemove(r){if(!active(r))return;r.aborted=true;r.phase='final';r.sequence++;r.deadline=null;r.hardDeadline=null;r.pausedRemaining=null;r.pausedCap=null;r.finalStandings=standings(r);}
function reset(r){r.phase='lobby';r.sequence++;r.deck=[];r.history=[];r.index=-1;r.sale=null;r.deadline=null;r.hardDeadline=null;r.pausedRemaining=null;r.pausedCap=null;r.finalStandings=null;r.aborted=false;for(const p of r.players){p.ready=false;delete p.cash;delete p.items;delete p.bidCount;delete p.jokers;delete p.jokerResults;}}
function finalDetails(r,id){
 if(r.phase!=='final')return null;
 const p=r.players.find(p=>p.id===id),sales=(r.history||[]).filter(s=>s.winner!=null),own=sales.filter(s=>s.winner===p?.username),ordered=[...sales].sort((a,b)=>b.profit-a.profit),best=ordered.find(s=>s.profit>0),worst=[...ordered].reverse().find(s=>s.profit<0);
 const valuable=sales.flatMap(s=>(s.contents||[s]).map(i=>({...publicItem(i),winner:s.winner}))).sort((a,b)=>b.value-a.value)[0];
 const summarize=s=>s?{id:s.id,title:s.title,type:s.type,winner:s.winner,paid:s.paid,value:s.value,profit:s.profit}:null;
 const items=p?.items||[],value=items.reduce((n,i)=>n+i.value,0),spent=items.reduce((n,i)=>n+i.paid,0),bonus=collectionStats(items).reduce((n,c)=>n+c.bonus,0);
 return {personal:{spent,value,profit:value-spent,bonus,net:value-spent+bonus,purchases:own.length,items:items.length,collections:collectionStats(items).filter(c=>c.bonus>0).length},best:summarize(best),worst:summarize(worst),valuable:valuable?{id:valuable.id,title:valuable.title,value:valuable.value,winner:valuable.winner}:null,own:own.map(summarize),sold:sales.length};
}
function view(r,id,t){const p=r.players.find(p=>p.id===id),item=active(r)?r.deck[r.index]:null,live=r.phase==='bidding'&&r.deadline!==null&&t<r.deadline&&p?.online;return {sequence:r.sequence||0,serverNow:t,deadline:r.deadline??null,pausedRemaining:r.pausedRemaining??null,lotCount:r.phase==='lobby'?r.settings.lots||r.players.length*3:r.deck.length,lotIndex:active(r)?r.index+1:0,completed:r.history?.length||0,lot:item?{id:item.id,type:item.type==='chest'?'chest':'item',title:item.title,category:item.category,clues:[...item.clues]}:null,bid:r.bid||0,minBid:minBid(r),leader:r.players.find(p=>p.id===r.leader)?.username??null,noAffordable:r.phase==='bidding'&&!r.leader&&!r.players.some(p=>p.cash>=minBid(r)),canBid:!!live&&available(r,p),canPass:!!live&&available(r,p),passed:r.passed?.includes(id)||false,cash:p?.cash??STARTING_CASH,jokers:jokerView(r,p,!!live),items:(p?.items||[]).map(publicItem),collections:collectionStats(p?.items),bidders:active(r)?r.players.map(p=>({username:p.username,passed:r.passed.includes(p.id),leader:p.id===r.leader,online:p.online})):[],sale:r.phase==='reveal'?{...r.sale}:null,standings:r.phase==='final'?standings(r):[],finalDetails:finalDetails(r,id),aborted:!!r.aborted};}
function checkpoint(r,t){if(r.phase==='lobby')return {recentItems:r.recentItems||[]};return {recentItems:r.recentItems||[],phase:r.phase,sequence:r.sequence,deck:r.deck,index:r.index,history:r.history,passed:r.passed,leader:r.leader,bid:r.bid,sale:r.sale,aborted:r.aborted,finalStandings:r.finalStandings,pausedRemaining:active(r)?r.pausedRemaining??Math.max(1,r.deadline-t):null,pausedCap:active(r)?r.pausedCap??(r.hardDeadline===null?null:Math.max(1,r.hardDeadline-t)):null};}
function restore(r,s){if(!['bidding','reveal','final'].includes(s.phase)||!Array.isArray(s.deck)||!s.deck.length||s.deck.length>24||!Array.isArray(s.history)||!Number.isInteger(s.index)||!Array.isArray(s.passed)||!money(s.bid)||!r.players.every(p=>money(p.cash)&&Array.isArray(p.items)))return false;if(s.phase!=='final'&&(!s.deck[s.index]||!Number.isFinite(s.pausedRemaining)||s.pausedRemaining<=0))return false;Object.assign(r,checkpoint({...s,deadline:null,hardDeadline:null},0),{deadline:null,hardDeadline:null});for(const p of r.players){p.jokers=Object.fromEntries(JOKERS.map(k=>[k,Number.isInteger(p.jokers?.[k])?Math.max(0,Math.min(JOKER_LIMITS[k],p.jokers[k])):0]));p.jokerResults=Object.fromEntries(JOKERS.filter(k=>p.jokerResults?.[k]&&typeof p.jokerResults[k]==='object').map(k=>[k,p.jokerResults[k]]));}return true;}
module.exports={STARTING_CASH,MIN_BID,INCREMENT,INITIAL,CAP,REVEAL,active,start,bid,pass,advance,reconcile,afterRemove,reset,view,checkpoint,restore,standings,useJoker,JOKER_LIMITS,collectionStats,resultRows};

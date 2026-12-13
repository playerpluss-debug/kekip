'use strict';
// Server-authoritative board pilot. No account writes, economy, winner or live lobby wiring.
// Caller must supply authenticated participant IDs and the trusted server clock.
// Timing constants are visual synchronization timings, not approved gameplay time limits.
const {randomInt,randomUUID}=require('node:crypto');
const VISUAL_TIMING=Object.freeze({dice:2250,reveal:700,step:1050});
function createBoardMatch({players,nodes,now=Date.now,random=randomInt,id=randomUUID()}={}){
 if(!Array.isArray(players)||players.length<2||players.length>8)throw Error('2–8 oyuncu gerekli.');
 const seats=players.map(p=>{
  if(!p||typeof p.id!=='string'||!p.id||!Number.isInteger(p.slot)||p.slot<0||p.slot>7)throw Error('Geçersiz oyuncu.');
  return {id:p.id,slot:p.slot,node:1,online:true};
 }).sort((a,b)=>a.slot-b.slot);
 if(new Set(seats.map(p=>p.id)).size!==seats.length||new Set(seats.map(p=>p.slot)).size!==seats.length)throw Error('Tekrarlanan oyuncu veya koltuk.');
 if(!Array.isArray(nodes)||nodes.length!==44)throw Error('44 durak gerekli.');
 const route=new Map(nodes.map(n=>[n.id,n.next]));let cursor=1;const seen=new Set();
 for(let i=0;i<44;i++){if(seen.has(cursor)||!route.has(cursor)||!Number.isInteger(cursor)||cursor<1||cursor>44)throw Error('Geçersiz rota.');seen.add(cursor);cursor=route.get(cursor);}
 if(cursor!==1||route.size!==44)throw Error('Rota kapalı değil.');
 let phase='await-roll',round=1,index=0,turn=1,revision=0,motion=null,last=null;
 const fail=error=>({ok:false,error});
 const current=()=>seats[index];
 function snapshot(){
  const active=['await-roll','moving'].includes(phase)?current():null;
  return {id,revision,round,turn,phase,activeSlot:active?.slot??null,players:seats.map(({slot,node,online})=>({slot,node,online})),motion:motion?{...motion,path:[...motion.path]}:null,last:last?{...last,path:[...last.path]}:null,serverTime:now()};
 }
 function tick(){
  if(phase!=='moving'||now()<motion.endsAt)return false;
  const p=current();p.node=motion.path.at(-1);last=motion;motion=null;revision++;
  if(index===seats.length-1){phase='minigame-pending';}
  else{index++;turn++;phase='await-roll';}
  return true;
 }
 function roll(playerId,request){
  tick();
  // Never accept client-supplied value, path, node, time or completion.
  if(!request||typeof request!=='object'||Array.isArray(request)||Object.keys(request).length!==2||request.matchId!==id||request.turn!==turn)return fail('STALE_OR_INVALID_TURN');
  if(phase!=='await-roll')return fail('PHASE_LOCKED');
  if(current().id!==playerId)return fail('NOT_YOUR_TURN');
  if(!current().online)return fail('OFFLINE');
  const value=random(1,7);if(!Number.isInteger(value)||value<1||value>6)throw Error('Invalid server random source');
  const path=[];let n=current().node;for(let i=0;i<value;i++){n=route.get(n);path.push(n);}
  const startedAt=now(),moveAt=startedAt+VISUAL_TIMING.dice+VISUAL_TIMING.reveal;
  motion={slot:current().slot,turn,from:current().node,value,path,startedAt,moveAt,stepMs:VISUAL_TIMING.step,endsAt:moveAt+path.length*VISUAL_TIMING.step};
  phase='moving';revision++;
  return {ok:true,state:snapshot()};
 }
 function setOnline(playerId,online){const p=seats.find(p=>p.id===playerId);if(!p||typeof online!=='boolean')return false;if(p.online!==online){p.online=online;revision++;}return true;}
 // Only the future trusted minigame service may call this. No client event is exposed.
 function nextRound(completedRound){
  if(phase!=='minigame-pending'||completedRound!==round)return false;
  round++;turn++;index=0;phase='await-roll';revision++;return true;
 }
 return {snapshot,roll,tick,setOnline,nextRound};
}
module.exports={createBoardMatch,VISUAL_TIMING};

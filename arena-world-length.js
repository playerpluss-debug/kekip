'use strict';
// Legacy Length Core: shared target, four same-scale choices, server-owned answer.
const {randomInt,randomUUID}=require('node:crypto');
const {openRound,advanceRound,visibleRound,registerPress,settleRound}=require('./arena-games');
function createLengthGame({slots,now=Date.now,random=randomInt,id=randomUUID()}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const players=[...slots].sort((a,b)=>a-b),round=openRound(now(),random,'length');let revision=0,ranking=null;
 function finish(){const scores=settleRound(round,players);ranking=players.map(slot=>{const p=scores.get(slot);return {slot,status:p.kind,points:p.points,ms:p.ms??null,choice:p.choice??null};}).sort((a,b)=>b.points-a.points||a.slot-b.slot);revision++;}
 function tick(){if(ranking)return false;const t=now();if(round.phase==='lit'&&t>=round.litAt+round.responseWindow){finish();return true;}if(advanceRound(round,t)){revision++;return true;}return false;}
 function snapshot(slot){const t=now(),v=visibleRound(round,slot,t),phase=ranking?'results':round.phase;
 return {id,kind:'length',revision,phase,serverTime:t,endsAt:phase==='prepare'?round.startsAt:phase==='preview'?round.previewEndsAt:phase==='lit'?v.endsAt:null,players:players.map(slot=>({slot,answered:round.presses.has(slot)})),choice:v.press?.choice??null,
 ...(phase==='preview'&&t<round.previewEndsAt?{targetImage:v.targetImage}:{}),
 ...(phase==='lit'&&t<v.endsAt?{lengthImage:v.lengthImage}:{}),
 ...(ranking?{ranking:ranking.map(p=>({...p})),correct:round.odd,targetImage:round.targetImage,lengthImage:round.lengthImage}:{})};}
 function choose(slot,request){if(!players.includes(slot)||ranking||!request||Object.keys(request).length!==2||request.id!==id||!Number.isInteger(request.choice)||request.choice<0||request.choice>3)return {ok:false,error:'INVALID_CHOICE'};
 const t=now();if(round.phase!=='lit'||t<round.litAt)return {ok:false,error:'PHASE_LOCKED'};
 const p=registerPress(round,slot,t,request.choice);if(!p)return {ok:false,error:'INVALID_CHOICE'};revision++;if(round.presses.size===players.length)finish();return {ok:true};}
 return {tick,snapshot,choose};
}
module.exports={createLengthGame};

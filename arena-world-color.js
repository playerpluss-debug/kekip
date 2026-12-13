'use strict';
// Reuse the existing Color Core's OKLab PNG puzzle and scoring, without exposing its answer.
const {randomInt,randomUUID}=require('node:crypto');
const {openRound,advanceRound,visibleRound,registerPress,settleRound}=require('./arena-games');
function createColorGame({slots,now=Date.now,random=randomInt,id=randomUUID()}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const players=[...slots].sort((a,b)=>a-b),round=openRound(now(),random,'color');let revision=0,ranking=null;
 function finish(){const scores=settleRound(round,players);ranking=players.map(slot=>{const p=scores.get(slot);return {slot,status:p.kind,points:p.points,ms:p.ms??null,choice:p.choice??null};}).sort((a,b)=>b.points-a.points||a.slot-b.slot);revision++;}
 function tick(){if(ranking)return false;const t=now();if(round.phase==='lit'&&t>=round.litAt+round.responseWindow){finish();return true;}if(advanceRound(round,t)){revision++;return true;}return false;}
 function snapshot(slot){const v=visibleRound(round,slot,now());return {id,kind:'color',revision,phase:ranking?'results':round.phase,startsAt:v.startsAt,endsAt:v.endsAt,serverTime:now(),players:players.map(slot=>({slot,answered:round.presses.has(slot)})),choice:v.press?.choice??null,...(ranking?{ranking:ranking.map(p=>({...p})),correct:round.odd,colorImage:round.colorImage}:round.phase==='lit'&&now()<v.endsAt?{colorImage:v.colorImage}: {})};}
 function choose(slot,request){if(!players.includes(slot)||ranking||!request||Object.keys(request).length!==2||request.id!==id||!Number.isInteger(request.choice)||request.choice<0||request.choice>8)return {ok:false,error:'INVALID_CHOICE'};const t=now();if(round.phase!=='lit'||t<round.litAt)return {ok:false,error:'PHASE_LOCKED'};const p=registerPress(round,slot,t,request.choice);if(!p)return {ok:false,error:'INVALID_CHOICE'};revision++;if(round.presses.size===players.length)finish();return {ok:true};}
 return {tick,snapshot,choose};
}
module.exports={createColorGame};

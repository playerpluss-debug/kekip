'use strict';
// Three synchronized rounds. Correctness first, then total server-measured answer time.
const {randomInt,randomUUID}=require('node:crypto');
const {openRound,advanceRound,visibleRound,registerPress}=require('./arena-games');
const ROUND_COUNT=3,WINDOW_MS=5000;
const compareLength=(a,b)=>b.correct-a.correct||a.totalMs-b.totalMs||a.slot-b.slot;
function createLengthGame({slots,now=Date.now,random=randomInt,id=randomUUID()}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const players=[...slots].sort((a,b)=>a-b),answers=new Map(players.map(s=>[s,[]]));
 const solutions=[];
 let question=1,round=openRound(now(),random,'length'),revision=0,ranking=null;
 const questionId=()=>id+':'+question;
 function finish(t){
  solutions.push(round.odd);
  for(const slot of players){const p=round.presses.get(slot);answers.get(slot).push(p?{status:p.kind,ms:p.kind==='early'?WINDOW_MS:p.ms,choice:p.choice}:{status:'miss',ms:WINDOW_MS,choice:null});}
  if(question===ROUND_COUNT){ranking=players.map(slot=>{const a=answers.get(slot);return {slot,correct:a.filter(p=>p.status==='hit').length,totalMs:a.reduce((n,p)=>n+p.ms,0),answers:a.map(p=>({...p}))};}).sort(compareLength);}
  else {question++;round=openRound(t,random,'length');}
  revision++;
 }
 function tick(){if(ranking)return false;const t=now();if(round.phase==='lit'&&t>=round.litAt+round.responseWindow){finish(t);return true;}if(advanceRound(round,t)){revision++;return true;}return false;}
 function snapshot(slot){const t=now(),v=visibleRound(round,slot,t),phase=ranking?'results':round.phase;
 return {id:questionId(),kind:'length',revision,question,questionCount:ROUND_COUNT,phase,serverTime:t,endsAt:phase==='prepare'?round.startsAt:phase==='preview'?round.previewEndsAt:phase==='lit'?v.endsAt:null,players:players.map(slot=>({slot,answered:round.presses.has(slot)})),choice:v.press?.choice??null,
 ...(phase==='preview'&&t<round.previewEndsAt?{targetImage:v.targetImage}:{}),
 ...(phase==='lit'&&t<v.endsAt?{lengthImage:v.lengthImage}:{}),
 ...(ranking?{ranking:ranking.map(({slot,correct,totalMs})=>({slot,correct,totalMs})),answers:answers.get(slot)?.map((a,i)=>({...a,correctChoice:solutions[i]}))??[]}: {})};}
 function result(){return ranking?.map(p=>({...p,answers:p.answers.map(a=>({...a}))}))??null;}
 function choose(slot,request){if(!players.includes(slot)||ranking||!request||Object.keys(request).length!==2||request.id!==questionId()||!Number.isInteger(request.choice)||request.choice<0||request.choice>3)return {ok:false,error:'INVALID_CHOICE'};
 const t=now();if(round.phase!=='lit'||t<round.litAt)return {ok:false,error:'PHASE_LOCKED'};
 const p=registerPress(round,slot,t,request.choice);if(!p)return {ok:false,error:'INVALID_CHOICE'};revision++;if(round.presses.size===players.length)finish(t);return {ok:true};}
 return {tick,snapshot,choose,result};
}
module.exports={createLengthGame,compareLength,ROUND_COUNT,WINDOW_MS};

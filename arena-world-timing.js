'use strict';
// Server-owned target and receive time; no live timer or opponent response state.
const {randomInt,randomUUID}=require('node:crypto');
const RANGES=Object.freeze([[3000,4000],[4000,6000],[6000,8000]].map(Object.freeze));
const WINDOW_MS=10000,PENALTY_MS=10000,PREPARE_MS=2000,PREVIEW_MS=2000,REVIEW_MS=2400;
const compareTiming=(a,b)=>a.totalErrorMs-b.totalErrorMs||a.slot-b.slot;
function createTimingGame({slots,now=Date.now,random=randomInt,id=randomUUID()}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const players=[...slots].sort((a,b)=>a-b),history=new Map(players.map(s=>[s,[]]));
 let question=0,phase,deadline,targetMs,startedAt,presses,revision=0,ranking=null;
 function begin(t){question++;const [lo,hi]=RANGES[question-1];targetMs=lo+10*random((hi-lo)/10+1);phase='prepare';deadline=t+PREPARE_MS;startedAt=null;presses=new Map();revision++;}
 begin(now());
 function finish(t){for(const slot of players){history.get(slot).push(presses.get(slot)??{status:'miss',targetMs,elapsedMs:null,errorMs:PENALTY_MS});}
  if(question===RANGES.length){phase='results';deadline=null;ranking=players.map(slot=>{const attempts=history.get(slot);return {slot,totalErrorMs:attempts.reduce((n,a)=>n+a.errorMs,0),answered:attempts.filter(a=>a.status==='press').length,attempts:attempts.map(a=>({...a}))};}).sort(compareTiming);}
  else{phase='review';deadline=t+REVIEW_MS;}revision++;}
 function tick(){const t=now();if(phase==='results'||t<deadline)return false;
  if(phase==='prepare'){phase='preview';deadline=t+PREVIEW_MS;revision++;}
  else if(phase==='preview'){phase='active';startedAt=t;deadline=t+WINDOW_MS;revision++;}
  else if(phase==='active')finish(t);
  else if(phase==='review')begin(t);return true;}
 function press(slot,request){if(!players.includes(slot)||!request||Object.keys(request).length!==2||request.id!==id||request.question!==question||phase!=='active'||presses.has(slot))return {ok:false,error:'INVALID_PRESS'};
  const t=now();if(t<startedAt||t>=deadline)return {ok:false,error:'CLOSED'};
  const elapsedMs=t-startedAt;presses.set(slot,{status:'press',targetMs,elapsedMs,errorMs:Math.abs(elapsedMs-targetMs)});
  if(presses.size===players.length)finish(t);return {ok:true};}
 function snapshot(slot){const own=history.get(slot);return {id,kind:'timing',revision,question,questionCount:RANGES.length,phase,answered:presses.has(slot),playerCount:players.length,
  ...(phase==='preview'&&now()<deadline?{targetMs}:{}),
  ...(phase==='review'&&own?{review:{...own.at(-1)}}:{}),
  ...(ranking?{ranking:ranking.map(({slot,totalErrorMs,answered})=>({slot,totalErrorMs,answered})),attempts:own?.map(a=>({...a}))??[]}: {})};}
 function result(){return ranking?.map(p=>({...p,attempts:p.attempts.map(a=>({...a}))}))??null;}
 return {tick,press,snapshot,result};
}
module.exports={createTimingGame,RANGES,WINDOW_MS,PENALTY_MS,compareTiming};

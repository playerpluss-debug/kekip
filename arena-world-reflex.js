'use strict';
// Three independent cues; server receipt times, no client clock or future cue time.
const {randomInt,randomUUID}=require('node:crypto');
const ATTEMPTS=3,PENALTY_MS=2500,BREAK_MS=1200;
function createReflex({slots,now=Date.now,random=randomInt,id=randomUUID()}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const players=[...slots].sort((a,b)=>a-b),history=new Map(players.map(s=>[s,[]])),decoys=['red','yellow','dark'];
 let attempt=0,phase,deadline,targetAt,nextDecoy,greenAt,revision=0,responses;
 function begin(t){attempt++;responses=new Map();phase='dark';targetAt=t+random(2000,8001);nextDecoy=t+random(350,1001);greenAt=null;deadline=null;revision++;}
 begin(now());
 function finishAttempt(t){
  for(const slot of players){const r=responses.get(slot)??{status:'missed',ms:PENALTY_MS};history.get(slot).push({...r});}
  phase=attempt===ATTEMPTS?'results':'intermission';deadline=t+BREAK_MS;revision++;
 }
 function tick(){const t=now();
  if(phase==='results')return false;
  if(phase==='intermission'){if(t>=deadline){begin(t);return true;}return false;}
  if(phase==='green'){if(t>=deadline){finishAttempt(t);return true;}return false;}
  if(t>=targetAt){phase='green';greenAt=t;deadline=t+PENALTY_MS;revision++;if(responses.size===players.length)finishAttempt(t);return true;}
  if(t>=nextDecoy){const next=decoys[random(0,decoys.length)];nextDecoy=t+random(350,1001);if(next!==phase){phase=next;revision++;return true;}}
  return false;
 }
 const total=rows=>rows.reduce((sum,r)=>sum+r.ms,0);
 function snapshot(){return {id,phase,revision,attempt,attemptCount:ATTEMPTS,penaltyMs:PENALTY_MS,players:players.map(slot=>{const rows=history.get(slot),r=responses.get(slot);return {slot,status:r?.status??(['results','intermission'].includes(phase)?'missed':'waiting'),attempts:rows.map(x=>({...x})),totalMs:total(rows),...(r?{ms:r.ms}:{})};}),...(phase==='results'?{ranking:players.map(slot=>{const rows=history.get(slot),hits=rows.filter(r=>r.status==='hit').length;return {slot,status:hits?'hit':rows.some(r=>r.status==='early')?'early':'missed',ms:total(rows),attempts:rows.map(x=>({...x})),hits};}).sort((a,b)=>a.ms-b.ms||a.slot-b.slot)}:{})};}
 function press(slot,request){
  if(!players.includes(slot)||!request||Object.keys(request).length!==2||request.id!==id||request.attempt!==attempt||['results','intermission'].includes(phase)||responses.has(slot))return {ok:false,error:'INVALID_PRESS'};
  const t=now();if(phase==='green'&&t>=deadline)return {ok:false,error:'CLOSED'};
  const hit=phase==='green';responses.set(slot,{status:hit?'hit':'early',ms:hit?Math.max(0,t-greenAt):PENALTY_MS});revision++;
  if(hit&&responses.size===players.length)finishAttempt(t);
  return {ok:true,status:hit?'hit':'early'};
 }
 return {tick,snapshot,press};
}
module.exports={createReflex,ATTEMPTS,PENALTY_MS,BREAK_MS};

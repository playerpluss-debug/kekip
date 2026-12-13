'use strict';
// One-attempt laboratory rules, not final balancing. Server receipt time only;
// real device/network fairness still needs validation. No client clock or future green time.
const {randomInt,randomUUID}=require('node:crypto');
function createReflex({slots,now=Date.now,random=randomInt,id=randomUUID()}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const players=[...slots].sort((a,b)=>a-b),responses=new Map();
 let phase='red',deadline=now()+1800,greenAt=null,revision=0;
 function finish(){phase='results';revision++;}
 function tick(){const t=now();if(phase==='red'&&t>=deadline){phase='yellow';deadline=t+random(1400,3601);revision++;return true;}if(phase==='yellow'&&t>=deadline){phase='green';greenAt=t;deadline=t+2500;revision++;if(responses.size===players.length)finish();return true;}if(phase==='green'&&t>=deadline){finish();return true;}return false;}
 function snapshot(){return {id,phase,revision,players:players.map(slot=>({slot,status:responses.get(slot)?.status??(phase==='results'?'missed':'waiting'),...(phase==='results'&&responses.get(slot)?.status==='hit'?{ms:responses.get(slot).ms}:{})})),...(phase==='results'?{ranking:players.map(slot=>({slot,status:responses.get(slot)?.status??'missed',ms:responses.get(slot)?.ms??null})).sort((a,b)=>(a.status==='hit'?0:a.status==='early'?1:2)-(b.status==='hit'?0:b.status==='early'?1:2)||(a.ms??Infinity)-(b.ms??Infinity)||a.slot-b.slot)}:{})};}
 function press(slot,request){
  if(!players.includes(slot)||!request||Object.keys(request).length!==1||request.id!==id||phase==='results'||responses.has(slot))return {ok:false,error:'INVALID_PRESS'};
  // Never advance signal on input: green begins only on a server tick/broadcast.
  if(phase==='green'&&now()>=deadline)return {ok:false,error:'CLOSED'};
  const hit=phase==='green';responses.set(slot,hit?{status:'hit',ms:Math.max(0,now()-greenAt)}:{status:'early'});revision++;
  if(hit&&responses.size===players.length)finish();
  return {ok:true,status:hit?'hit':'early'};
 }
 return {tick,snapshot,press};
}
module.exports={createReflex};

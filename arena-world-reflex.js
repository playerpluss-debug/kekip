'use strict';
// One-attempt laboratory rules, not final balancing. Server receipt time only;
// real device/network fairness still needs validation. No client clock or future green time.
const {randomInt,randomUUID}=require('node:crypto');
function createReflex({slots,now=Date.now,random=randomInt,id=randomUUID()}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const players=[...slots].sort((a,b)=>a-b),responses=new Map();
 // The green cue has its own secret random deadline, independent of decoys.
 // Red/yellow/neutral carry no timing information or ordered preparation stage.
 const started=now(),targetAt=started+random(2000,8001),decoys=['red','yellow','dark'];
 let phase='dark',nextDecoy=started+random(350,1001),deadline=null,greenAt=null,revision=0;
 function finish(){phase='results';revision++;}
 function tick(){
  const t=now();
  if(phase==='results')return false;
  if(phase==='green'){if(t>=deadline){finish();return true;}return false;}
  if(t>=targetAt){phase='green';greenAt=t;deadline=t+2500;revision++;if(responses.size===players.length)finish();return true;}
  if(t>=nextDecoy){const next=decoys[random(0,decoys.length)];nextDecoy=t+random(350,1001);if(next!==phase){phase=next;revision++;return true;}}
  return false;
 }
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

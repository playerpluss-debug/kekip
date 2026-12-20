'use strict';
// Server-owned hidden trap, cyclic turn order, movement and elimination.
// Positions are in hall-local world units; no client position or result is trusted.
const {randomInt,randomUUID}=require('node:crypto');
const BUTTONS=Object.freeze(Array.from({length:5},(_,index)=>Object.freeze({index,x:(index-2)*2.6,z:-2.6})));
const TURN_MS=15000,REVEAL_MS=1600,SPEED=5,REACH=1.55,INPUT_TTL=400;
const SPAWN=Object.freeze({x:0,z:2.8});
function createLuckGame({slots,now=Date.now,random=randomInt,id=randomUUID(),turnMs=TURN_MS,offlineTurnMs=null}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 if(!Number.isSafeInteger(turnMs)||turnMs<5000||turnMs>60000)throw Error('Invalid turn duration');
 if(offlineTurnMs!==null&&(!Number.isSafeInteger(offlineTurnMs)||offlineTurnMs<1000||offlineTurnMs>turnMs))throw Error('Invalid offline turn duration');
 const onlineSeats=new Set(slots);
 const order=[...slots];for(let i=order.length-1;i>0;i--){const j=random(i+1);[order[i],order[j]]=[order[j],order[i]];}
 const eliminated=[],used=new Set();let trap,cycle=0,turn=0,index=0,phase,deadline,turnDeadline,last=null,revision=0,position,input,simAt,ranking=null;
 const active=()=>order[index],alive=()=>order.filter(s=>!eliminated.some(e=>e.slot===s));
 function reset(){used.clear();trap=random(BUTTONS.length);cycle++;}
 function begin(t){turn++;phase='choose';turnDeadline=t+turnMs;deadline=offlineTurnMs!==null&&!onlineSeats.has(active())?t+offlineTurnMs:turnDeadline;position={...SPAWN};input={x:0,z:0,until:t};simAt=t;revision++;}
 function advance(t){do{index=(index+1)%order.length;}while(eliminated.some(e=>e.slot===active()));begin(t);}
 function settle(t,kind,button=null){const slot=active();last={slot,kind,button,turn,cycle};
  if(kind==='safe')used.add(button);else eliminated.push({slot,kind,turn});
  phase='reveal';deadline=t+REVEAL_MS;input={x:0,z:0,until:t};revision++;
 }
 function finish(){phase='results';deadline=null;const winner=alive()[0];ranking=[{slot:winner,rank:1,status:'winner',eliminatedTurn:null},...eliminated.slice().reverse().map((e,i)=>({slot:e.slot,rank:i+2,status:e.kind,eliminatedTurn:e.turn}))];revision++;}
 function simulate(t){
  // Consume the valid input interval even after a delayed server tick.
  // At most INPUT_TTL is integrated; substeps prevent tunneling through buttons.
  const end=Math.min(t,deadline,input.until);let remaining=Math.max(0,end-simAt);simAt=t;
  if(!remaining||(!input.x&&!input.z))return false;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),valid=(x,z)=>BUTTONS.every(b=>Math.hypot(x-b.x,z-b.z)>=.78);
  let changed=false;
  while(remaining>0){
   const ms=Math.min(25,remaining),dt=ms/1000;remaining-=ms;
   const nx=clamp(position.x+input.x*SPEED*dt,-7.3,7.3),nz=clamp(position.z+input.z*SPEED*dt,-4.8,4.8);
   if(nx!==position.x&&valid(nx,position.z)){position.x=nx;changed=true;}
   if(nz!==position.z&&valid(position.x,nz)){position.z=nz;changed=true;}
  }
  if(changed)revision++;return changed;
 }
 function tick(){const t=now();if(phase==='results')return false;
  if(phase==='choose'){if(t>=deadline){simulate(deadline);settle(t,'timeout');return true;}return simulate(t);}
  if(t<deadline)return false;if(alive().length===1){finish();return true;}if(last.kind==='red'||used.size===BUTTONS.length-1)reset();advance(t);return true;}
 function validRequest(slot,r,fields){return phase==='choose'&&slot===active()&&r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===fields&&r.id===id&&r.turn===turn&&now()<deadline;}
 function move(slot,r){if(!validRequest(slot,r,4)||!Number.isFinite(r.x)||!Number.isFinite(r.z)||Math.abs(r.x)>1||Math.abs(r.z)>1)return {ok:false,error:'INVALID_MOVE'};
  const t=now();simulate(t);const len=Math.max(1,Math.hypot(r.x,r.z));input={x:r.x/len,z:r.z/len,until:t+INPUT_TTL};return {ok:true};}
 function choose(slot,r){if(!validRequest(slot,r,3)||!Number.isInteger(r.button)||r.button<0||r.button>=BUTTONS.length||used.has(r.button))return {ok:false,error:'INVALID_CHOICE'};
  const t=now();simulate(t);const b=BUTTONS[r.button];if(Math.hypot(position.x-b.x,position.z-b.z)>REACH)return {ok:false,error:'TOO_FAR'};
  settle(t,r.button===trap?'red':'safe',r.button);return {ok:true};}
 // Offline players keep their seat and result eligibility, but do not hold
 // everyone else for a full decision window. Reconnect can only restore the
 // original window while the shorter offline deadline is still open.
 function setOnline(slot,online){
  if(!order.includes(slot)||typeof online!=='boolean'||onlineSeats.has(slot)===online)return;
  const t=now();
  if(offlineTurnMs!==null&&slot===active()&&phase==='choose'&&t>=deadline)tick();
  if(online)onlineSeats.add(slot);else onlineSeats.delete(slot);
  if(offlineTurnMs===null||phase!=='choose'||slot!==active())return;
  const next=online?turnDeadline:Math.min(deadline,t+offlineTurnMs);
  if(next!==deadline){deadline=next;revision++;}
 }
 function snapshot(){return {id,kind:'luck',revision,phase,turn,cycle,serverTime:now(),endsAt:deadline,turnMs,activeSlot:phase==='results'?null:active(),order:[...order],players:order.map(slot=>({slot,status:eliminated.some(e=>e.slot===slot)?'eliminated':slot===active()&&phase!=='results'?'active':'waiting'})),buttons:BUTTONS.map(b=>({...b,state:phase==='reveal'&&last.kind==='red'&&last.button===b.index?'red':used.has(b.index)?'safe':'available'})),position:{...position},last:last?{...last}:null,...(ranking?{ranking:ranking.map(r=>({...r}))}:{})};}
 function result(){return ranking?.map(r=>({...r}))??null;}
 function clearInput(slot){if(phase!=='choose'||slot!==active())return;simulate(now());input={x:0,z:0,until:now()};}
 reset();begin(now());return {tick,move,choose,clearInput,setOnline,snapshot,result};
}
module.exports={createLuckGame,BUTTONS,TURN_MS,REVEAL_MS,SPEED,REACH,SPAWN};

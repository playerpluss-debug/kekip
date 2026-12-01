'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MotionPrediction802=api;})(globalThis,()=>{
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),finite=Number.isFinite,neutral=()=>({x:0,y:0,run:false});
function normalize(input){const x=finite(input?.x)?clamp(input.x,-1,1):0,y=finite(input?.y)?clamp(input.y,-1,1):0,n=Math.max(1,Math.hypot(x,y));return {x:x/n,y:y/n,run:!!input?.run};}
const same=(a,b)=>a.x===b.x&&a.y===b.y&&a.run===b.run;
function create(map,move,{maxGapMs=750,maxHistoryMs=2500}={}){
 if(!map||typeof move!=='function')throw Error('Prediction map required');
 let history=[],sentTimes=new Map(),anchor=null,acknowledged=-1,base=null,sim=null,simAt=null,resumeFloor=-Infinity,transition=null;
 function reset(){history=[];sentTimes.clear();anchor=null;acknowledged=-1;base=null;sim=null;simAt=null;resumeFloor=-Infinity;transition=null;}
 function record(input,t){if(!finite(t))return;const v=normalize(input),last=history[history.length-1];if(last&&t<last.t)return;if(!last||!same(last.input,v)){if(last||v.x||v.y)transition={t,seq:null};if(last&&t===last.t)last.input=v;else history.push({t,input:v});}while(history.length>1&&(history[1].t<t-maxHistoryMs||history.length>256))history.shift();}
 function sent(seq,t){if(!Number.isSafeInteger(seq)||!finite(t))return;sentTimes.set(seq,t);if(transition&&transition.seq===null)transition.seq=seq;while(sentTimes.size>96)sentTimes.delete(sentTimes.keys().next().value);}
 function advance(p,input,ms){if(!input.x&&!input.y)return p;const speed=input.run?(map.runSpeed??225):(map.walkSpeed??125);for(let left=ms;left>0;){const slice=Math.min(50,left),dt=slice/1000;const next=move(map,p.x,p.y,p.x+input.x*speed*dt,p.y+input.y*speed*dt);p={x:next.x,y:next.y};left-=slice;}return p;}
 function replay(p,from,to){if(to<=from)return p;let input=neutral(),at=from;for(const h of history){if(h.t<=from){input=h.input;continue;}if(h.t>=to)break;p=advance(p,input,h.t-at);at=h.t;input=h.input;}return advance(p,input,to-at);}
 function snapshot(actor,ack,ackAge,t,display){
  if(!actor||![actor.x,actor.y,actor.age,t].every(finite))return false;
  if(base&&actor.age+1e-6<base.age)return false;
  const blocked=!!(actor.holding||actor.emote||actor.effect),wasBlocked=base?.blocked===true;
  if(!anchor)anchor={age:actor.age,client:t};
  if(Number.isSafeInteger(ack)&&ack>acknowledged){const sentAt=sentTimes.get(ack);if(finite(sentAt)&&finite(ackAge)&&ackAge>=0&&ackAge<=actor.age+1e-6)anchor={age:ackAge,client:sentAt};acknowledged=ack;for(const k of sentTimes.keys())if(k<=ack)sentTimes.delete(k);}
  if(transition&&transition.seq!==null&&acknowledged>=transition.seq)transition=null;
  if(blocked||wasBlocked){resumeFloor=t;transition=null;}
  if(base&&sim&&transition&&!blocked&&!wasBlocked&&t-transition.t<maxGapMs&&Math.hypot(actor.x-sim.x,actor.y-sim.y)<=160){base={x:actor.x,y:actor.y,age:actor.age,receivedAt:t,blocked:false};return true;}
  if(transition&&t-transition.t>=maxGapMs)transition=null;
  const from=clamp(Math.max(resumeFloor,anchor.client+(actor.age-anchor.age)*1000),t-maxGapMs,t);
  base={x:actor.x,y:actor.y,age:actor.age,receivedAt:t,blocked};
  sim=blocked?{x:actor.x,y:actor.y}:replay({x:actor.x,y:actor.y},from,t);simAt=t;
  if(display&&(!finite(display.x)||!finite(display.y)||blocked||Math.hypot(sim.x-display.x,sim.y-display.y)>160)){display.x=sim.x;display.y=sim.y;}
  return true;
 }
 function step(t,display){if(!base||!sim||!display||!finite(t))return null;
  if(base.blocked){display.x=base.x;display.y=base.y;return {blocked:true,stale:false,correction:0};}
  const end=Math.max(simAt,Math.min(t,base.receivedAt+maxGapMs)),elapsed=end-simAt,old=sim;
  sim=replay(sim,simAt,end);simAt=end;
  const stale=t-base.receivedAt>=maxGapMs,errX=old.x-display.x,errY=old.y-display.y,correction=Math.hypot(errX,errY);
  const blend=1-Math.exp(-Math.min(100,elapsed)/85);
  const targetX=display.x+(sim.x-old.x)+errX*blend,targetY=display.y+(sim.y-old.y)+errY*blend;
  const next=move(map,display.x,display.y,targetX,targetY);display.x=next.x;display.y=next.y;
  return {blocked:false,stale,correction};
 }
 return {record,sent,snapshot,step,reset,info:()=>({history:history.length,pending:sentTimes.size,ack:acknowledged})};
}
return Object.freeze({create,normalize});
});

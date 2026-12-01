'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MotionDiagnostics801=api;})(globalThis,()=>{
const finite=Number.isFinite,round=v=>Math.round(v*100)/100;
function utf8Size(s){let n=0;for(const c of s){const p=c.codePointAt(0);n+=p<128?1:p<2048?2:p<65536?3:4;}return n;}
function create({now=()=>performance.now(),limit=240}={}){
 const cap=Math.max(16,Math.min(600,Math.floor(limit)||240));let started=now(),samples=new Map(),counts=Object.create(null),pending=new Map(),lastSnapshot=null,lastFrame=null,stallMs=0,activeMs=0,avatarLoads={},lastAck=-1;
 function sample(name,value){if(!finite(value)||value<0)return;let r=samples.get(name);if(!r){r={values:[],next:0};samples.set(name,r);}if(r.values.length<cap)r.values.push(value);else{r.values[r.next]=value;r.next=(r.next+1)%cap;}}
 function count(name,amount=1){if(finite(amount)&&amount>=0)counts[name]=(counts[name]||0)+amount;}
 function summarize(name){const a=samples.get(name)?.values;if(!a?.length)return null;const v=[...a].sort((a,b)=>a-b);return {n:v.length,avg:round(v.reduce((a,b)=>a+b,0)/v.length),p95:round(v[Math.max(0,Math.ceil(v.length*.95)-1)]),max:round(v[v.length-1])};}
 function frame(t,dt){if(lastFrame!==null&&finite(dt)&&dt>0&&dt<1000){sample('frameMs',dt);if(dt>50)count('slowFrames');}lastFrame=t;}
 function snapshot(t,data){if(lastSnapshot!==null&&t>=lastSnapshot)sample('snapshotGapMs',t-lastSnapshot);lastSnapshot=t;count('snapshots');if(counts.snapshots%10===1){try{sample('snapshotJsonBytes',utf8Size(JSON.stringify(data)));}catch{}}}
 function sent(seq,t,changed){if(!changed||!Number.isSafeInteger(seq)||!finite(t))return;pending.set(seq,t);while(pending.size>64)pending.delete(pending.keys().next().value);}
 function ack(seq,t){if(!Number.isSafeInteger(seq)||seq<=lastAck)return;lastAck=seq;for(const [n,start] of pending){if(n>seq)continue;if(n===seq)sample('inputAckMs',t-start);else count('supersededInput');pending.delete(n);}}
 function movement(dt,input,dx,dy,{blocked=false,collision=false}={}){if(!finite(dt)||dt<=0||dt>1000||blocked||collision||!input||!Math.hypot(input.x,input.y))return;activeMs+=dt;if(Math.hypot(dx,dy)<.01){stallMs+=dt;count('stationaryInputFrames');}}
 function avatar(ch,stage,ms){if(!['gece','golge'].includes(ch)||!['attempt','ready','error','assets','adapter'].includes(stage))return;const a=avatarLoads[ch]||(avatarLoads[ch]={attempts:0,errors:0});if(stage==='attempt')a.attempts++;else if(stage==='error')a.errors++;else if(finite(ms)&&ms>=0)a[stage+'Ms']=round(ms);}
 function pause(){lastSnapshot=null;lastFrame=null;pending.clear();}
 function reset(){started=now();samples=new Map();counts=Object.create(null);pending.clear();lastSnapshot=null;lastFrame=null;stallMs=activeMs=0;avatarLoads={};lastAck=-1;}
 function report(extra={}){const metrics={};for(const name of samples.keys())metrics[name]=summarize(name);return {version:'8.0.1',elapsedMs:round(Math.max(0,now()-started)),metrics,counts:{...counts},motion:{activeMs:round(activeMs),stationaryMs:round(stallMs),stationaryPercent:activeMs?round(stallMs/activeMs*100):null},avatarLoads:JSON.parse(JSON.stringify(avatarLoads)),...extra};}
 return {sample,count,frame,snapshot,sent,ack,movement,avatar,pause,reset,report};
}
return Object.freeze({create,utf8Size});
});

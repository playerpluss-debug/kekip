'use strict';
// Authoritative local coordinates on a tilting disk. Positive downhillX/Z means that edge lowers.
const {randomUUID,randomInt}=require('node:crypto');
const STEP=25,COUNTDOWN=3000,DURATION=75000,GRACE=2000,FINAL=20000,RADIUS=7.2,BODY=.38,TTL=450;
const WALK=3.5,RUN=5.2,JUMP=5.5,GRAVITY=16;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const compareBalance=(a,b)=>(a.eliminatedMs!==null)-(b.eliminatedMs!==null)||(a.eliminatedMs!==null&&b.eliminatedMs!==null?b.eliminatedMs-a.eliminatedMs:0)||a.distanceMm-b.distanceMm||a.slot-b.slot;
function createBalanceGame({slots,now=Date.now,random=randomInt,id=randomUUID()}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const created=now(),startsAt=created+COUNTDOWN,endsAt=startsAt+DURATION,players=new Map(),offset=random(360)*Math.PI/180;
 let sim=created,phase='countdown',revision=0,ranking=null,downhillX=0,downhillZ=0,angularX=0,angularZ=0,stage='grace',lastPulse=created;
 for(const [i,slot] of [...slots].sort((a,b)=>a-b).entries()){const a=offset+i*2*Math.PI/slots.length;players.set(slot,{slot,x:Math.cos(a)*2.4,z:Math.sin(a)*2.4,y:0,vx:0,vz:0,vy:0,heading:a+Math.PI/2,grounded:true,slip:0,status:'active',eliminatedMs:null,distanceMm:2400,seq:-1,input:{x:0,z:0,run:false,until:created},jumpQueued:false});}
 const living=()=>[...players.values()].filter(p=>p.status==='active');
 function tilt(list,elapsed,dt){
  stage=elapsed<GRACE?'grace':elapsed>=DURATION-FINAL?'final':'normal';
  const progress=clamp(elapsed/DURATION,0,1),final=stage==='final',grace=stage==='grace';
  let x=0,z=0;for(const p of list){const w=p.grounded?1:.2;x+=p.x*w;z+=p.z*w;}x/=Math.max(1,list.length)*RADIUS;z/=Math.max(1,list.length)*RADIUS;
  const strength=grace?.10:final?1.24:.79+progress*.24,max=grace?.07:final?.68:.48;
  // Gentle moving disturbance prevents stationary centre camping in the final stage.
  const wobble=grace?0:final?.19+.10*clamp((elapsed-(DURATION-FINAL))/FINAL,0,1):.035;
  let tx=x*strength+wobble*Math.sin(elapsed*.0019+offset),tz=z*strength+wobble*Math.cos(elapsed*.0015+offset);
  const len=Math.hypot(tx,tz);if(len>max){tx*=max/len;tz*=max/len;}
  const stiffness=final?15:9,damping=final?4.1:4.8;
  angularX+=(stiffness*(tx-downhillX)-damping*angularX)*dt;angularZ+=(stiffness*(tz-downhillZ)-damping*angularZ)*dt;
  downhillX+=angularX*dt;downhillZ+=angularZ*dt;const angle=Math.hypot(downhillX,downhillZ);if(angle>max){downhillX*=max/angle;downhillZ*=max/angle;}
 }
 function collide(list,elapsed){
  // Resolve contacts with symmetric separation and bounded impulses; no client hit claims.
  for(let pass=0;pass<3;pass++)for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const a=list[i],b=list[j];if(Math.abs(a.y-b.y)>.95)continue;
   const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>=BODY*2)continue;
   const nx=d>1e-6?dx/d:Math.cos((a.slot+1)*2),nz=d>1e-6?dz/d:Math.sin((a.slot+1)*2),over=(BODY*2-d)/2+.0001;
   a.x-=nx*over;a.z-=nz*over;b.x+=nx*over;b.z+=nz*over;
   if(pass===0){const closing=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(closing>0){const impulse=Math.min(2.8,closing*(elapsed<GRACE?.5:stage==='final'?.76:.68));a.vx-=nx*impulse;a.vz-=nz*impulse;b.vx+=nx*impulse;b.vz+=nz*impulse;}}
  }
 }
 // Landing on the disk sends one shallow wave. Jump over it to evade.
 // One strongest wave per target per step, with a short stagger immunity.
 function waves(list,t){
  const sources=list.filter(p=>p.waveAt===t);
  if(!sources.length)return;
  // An off-centre landing tips the disk. Opposite landings cancel.
  const scale=(stage==="grace"?.035:.16)/(sources.length*RADIUS);
  for(const q of sources){angularX+=q.x*scale;angularZ+=q.z*scale;}
  for(const p of list){
   if(!p.grounded||p.waveAt===t||t-(p.staggerAt??-Infinity)<650)continue;
   let source=null,d=3.15;
   for(const q of sources){
    const r=Math.hypot(p.x-q.x,p.z-q.z);
    if(r<d&&r>.001){d=r;source=q}
   }
   if(!source)continue;
   const force=Math.min(9,3+(3.15-d)*3.2);
   p.vx+=force*(p.x-source.x)/d;p.vz+=force*(p.z-source.z)/d;
   const cap=Math.max(1,Math.hypot(p.vx,p.vz)/8);
   p.vx/=cap;p.vz/=cap;p.staggerAt=t;
  }
 }
 function eliminate(p,elapsed){p.status='eliminated';p.slip=0;p.eliminatedMs=elapsed;p.distanceMm=Math.round(Math.hypot(p.x,p.z)*1000);p.grounded=false;p.vy=Math.min(-.6,p.vy);p.input={x:0,z:0,run:false,until:sim};p.jumpQueued=false;}
 function finish(){phase='results';ranking=[...players.values()].map(p=>({slot:p.slot,eliminatedMs:p.eliminatedMs,distanceMm:p.status==='active'?Math.round(Math.hypot(p.x,p.z)*1000):p.distanceMm})).sort(compareBalance).map((p,i)=>({...p,rank:i+1,status:i===0?'winner':p.eliminatedMs===null?'survivor':'eliminated'}));revision++;}
 function step(t){const dt=STEP/1000,elapsed=t-startsAt,list=living();tilt(list,elapsed,dt);
  for(const p of list){
   const v=t<=p.input.until?p.input:{x:0,z:0,run:false};if(v.x||v.z)p.heading=Math.atan2(v.x,v.z);
   if(p.jumpQueued&&p.grounded){p.vy=JUMP;p.grounded=false;}p.jumpQueued=false;
   const speed=v.run?RUN:WALK,traction=p.grounded?Math.max(.36,1-Math.hypot(downhillX,downhillZ)*1.23):.25;
   const response=t-(p.staggerAt??-Infinity)<310?1.15:p.grounded?7*traction:2.6;
   p.vx+=(v.x*speed-p.vx)*Math.min(1,dt*response);
   p.vz+=(v.z*speed-p.vz)*Math.min(1,dt*response);
   // Steep slopes overcome traction; airborne players still follow their momentum.
   const slope=Math.hypot(downhillX,downhillZ);
   const slide=p.grounded?17+9*elapsed/DURATION+Math.min(10,Math.max(0,slope-.16)*34):2.5;
   p.vx+=Math.sin(downhillX)*slide*dt;p.vz+=Math.sin(downhillZ)*slide*dt;
   const len=Math.hypot(p.vx,p.vz);if(len>8){p.vx*=8/len;p.vz*=8/len;}
   // Downhill velocity not explained by the player's requested movement drives visual skid cues.
   const angle=Math.hypot(downhillX,downhillZ),residual=angle>1e-5?((p.vx-v.x*speed)*downhillX+(p.vz-v.z*speed)*downhillZ)/angle:0;
   p.slip=p.grounded?clamp((residual-.35)/2.3,0,1)*clamp((angle-.07)/.19,0,1):0;
   p.x+=p.vx*dt;p.z+=p.vz*dt;
   if(!p.grounded){p.vy-=GRAVITY*dt;p.y+=p.vy*dt;if(p.y<=0){p.y=0;p.vy=0;p.grounded=true;
     if(elapsed>=GRACE&&Math.hypot(p.x,p.z)<=RADIUS&&t-(p.waveAt??-Infinity)>=3000)p.waveAt=t;}}
  }
  collide(list,elapsed);waves(list,t);
  for(const p of list){if((p.grounded||elapsed>=DURATION)&&Math.hypot(p.x,p.z)>RADIUS){if(elapsed<GRACE){const d=Math.hypot(p.x,p.z);p.x*= (RADIUS-.1)/d;p.z*=(RADIUS-.1)/d;p.vx*=.15;p.vz*=.15;}else eliminate(p,elapsed);}}
  for(const p of players.values())if(p.status==='eliminated'&&p.y>-10){p.vy-=GRAVITY*dt;p.y=Math.max(-10,p.y+p.vy*dt);}
  if(living().length<=1){finish();return;}
 }
 function tick(){if(phase==='results')return false;const t=Math.min(now(),endsAt);let changed=false;
  while(sim+STEP<=t){sim+=STEP;if(sim<startsAt)continue;if(phase==='countdown'){phase='play';changed=true;}step(sim);changed=true;if(phase==='results')return true;}
  if(t>=endsAt){for(const p of living())if(Math.hypot(p.x,p.z)>RADIUS)eliminate(p,DURATION);finish();return true;}if(changed||t-lastPulse>=100){lastPulse=t;revision++;return true;}return false;
 }
 function input(slot,r){const p=players.get(slot);if(!p||phase==='results'||now()>=endsAt||!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==6||r.id!==id||!Number.isSafeInteger(r.seq)||r.seq<=p.seq||!Number.isFinite(r.x)||!Number.isFinite(r.z)||Math.abs(r.x)>1||Math.abs(r.z)>1||typeof r.run!=='boolean'||typeof r.jump!=='boolean')return {ok:false,error:'INVALID_INPUT'};
  tick();if(phase!=='play'||p.status!=='active')return {ok:false,error:'PHASE_LOCKED'};
  const len=Math.max(1,Math.hypot(r.x,r.z));p.seq=r.seq;p.input={x:r.x/len,z:r.z/len,run:r.run,until:now()+TTL};if(r.jump&&p.grounded)p.jumpQueued=true;return {ok:true};
 }
 function snapshot(){return {id,kind:'balance',phase,revision,serverTime:now(),startsAt,endsAt,stage,radius:RADIUS,downhillX,downhillZ,players:[...players.values()].map(p=>({slot:p.slot,x:p.x,y:p.y,z:p.z,heading:p.heading,grounded:p.grounded,status:p.status,eliminatedMs:p.eliminatedMs,inputSeq:p.seq,waveAt:p.waveAt??null,staggerAt:p.staggerAt??null,slip:p.slip,speed:Math.hypot(p.vx,p.vz),jumpProgress:p.grounded?0:clamp((JUMP-p.vy)/(2*JUMP),0,1)})),...(ranking?{ranking:ranking.map(p=>({...p}))}:{})};}
 // Disconnect cancels intent, not existing physical momentum or game time.
 function clearInput(slot){const p=players.get(slot);if(!p)return;tick();p.input={x:0,z:0,run:false,until:now()};p.jumpQueued=false;}
 return {tick,input,clearInput,snapshot,result:()=>ranking?.map(p=>({...p}))??null};
}
module.exports={createBalanceGame,compareBalance,STEP,COUNTDOWN,DURATION,GRACE,FINAL,RADIUS,BODY};

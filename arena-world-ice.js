'use strict';
// Fixed-step server simulation. Clients send direction and action intents only.
const {randomUUID,randomInt}=require('node:crypto');
const STEP=25,COUNTDOWN=3000,DURATION=75000,SHRINK=25000,COOLDOWN=3000,RADIUS=8.4,MIN_RADIUS=3.4,BODY=.4,TTL=450,CREDIT=4500;
const WALK=4.5,RUN=7.0,JUMP=5.5,GRAVITY=17,MAX_SPEED=12;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function radiusAt(ms){if(ms>=DURATION)return MIN_RADIUS;if(ms<=DURATION-SHRINK)return RADIUS;return RADIUS-(RADIUS-MIN_RADIUS)*(ms-DURATION+SHRINK)/SHRINK;}
const compareIce=(a,b)=>(a.eliminatedMs!==null)-(b.eliminatedMs!==null)||(a.eliminatedMs!==null&&b.eliminatedMs!==null?b.eliminatedMs-a.eliminatedMs:0)||b.kills-a.kills||a.distanceMm-b.distanceMm||a.slot-b.slot;
function createIceGame({slots,now=Date.now,random=randomInt,id=randomUUID()}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const created=now(),startsAt=created+COUNTDOWN,endsAt=startsAt+DURATION,players=new Map(),offset=random(360)*Math.PI/180;
 let sim=created,phase='countdown',revision=0,ranking=null,radius=RADIUS,pulse=created;
 for(const [i,slot] of [...slots].sort((a,b)=>a-b).entries()){
  const a=offset+2*Math.PI*i/slots.length;
  players.set(slot,{slot,x:Math.cos(a)*3.2,z:Math.sin(a)*3.2,y:0,vx:0,vz:0,vy:0,heading:Math.atan2(-Math.cos(a),-Math.sin(a)),grounded:true,status:'active',kills:0,eliminatedMs:null,eliminatedBy:null,distanceMm:3200,lastHit:null,seq:-1,pushReadyAt:startsAt,pushAt:null,pushTarget:null,jumpQueued:false,pushQueued:false,input:{x:0,z:0,run:false,until:created}});
 }
 const active=()=>[...players.values()].filter(p=>p.status==='active');
 function cap(p){const l=Math.hypot(p.vx,p.vz);if(l>MAX_SPEED){p.vx*=MAX_SPEED/l;p.vz*=MAX_SPEED/l;}}
 function hit(target,by,t){if(target!==by)target.lastHit={slot:by.slot,time:t};}
 const balls=[];
 function snowStep(list,t){
  for(let i=balls.length-1;i>=0;i--){
   const ball=balls[i],source=players.get(ball.slot);
   ball.x+=ball.dx*.36;ball.z+=ball.dz*.36;
   const q=list.find(p=>p!==source && p.y<.78 && Math.hypot(p.x-ball.x,p.z-ball.z)<.67);
   if(q){
    const closing=(source.vx-q.vx)*ball.dx+(source.vz-q.vz)*ball.dz;
    const impulse=clamp(6+closing*.32,4.5,9.5);
    q.vx+=impulse*ball.dx;q.vz+=impulse*ball.dz;
    q.staggerUntil=t+360;hit(q,source,t);cap(q);
    source.snowAt=t;source.pushTarget=q.slot;
   }
   if(q||t>=ball.end||source.status!=='active')balls.splice(i,1);
  }
 }
 function push(p,list,t){
  if(!p.grounded||t<p.pushReadyAt)return;
  p.snowAt=null;p.pushAt=t;p.pushReadyAt=t+COOLDOWN;p.pushTarget=null;
  const fx=Math.sin(p.heading),fz=Math.cos(p.heading);
  // One nearest opponent in a forward cone; a missed shove still lunges.
  const candidates=list.filter(q=>q!==p&&Math.abs(q.y-p.y)<.8).map(q=>({q,d:Math.hypot(q.x-p.x,q.z-p.z)})).filter(({q,d})=>d<=2.05&&d>1e-6&&((q.x-p.x)*fx+(q.z-p.z)*fz)/d>=.45).sort((a,b)=>a.d-b.d||a.q.slot-b.q.slot);
  const target=candidates[0];p.vx+=fx*(target?.q?1.0:2.6);p.vz+=fz*(target?.q?1.0:2.6);
  if(!target)balls.push({slot:p.slot,x:p.x,z:p.z,dx:fx,dz:fz,end:t+525});
  if(target){const q=target.q,nx=(q.x-p.x)/target.d,nz=(q.z-p.z)/target.d;const force=9.5+Math.min(3,Math.max(0,(p.vx-q.vx)*nx+(p.vz-q.vz)*nz)*.32);q.staggerUntil=t+310;q.vx+=nx*force;q.vz+=nz*force;hit(q,p,t);p.pushTarget=q.slot;cap(q);}
  cap(p);
 }
 // Opposing grounded shoves on the same server step rebound symmetrically.
 // A seat may join only one pair and both pay the full cooldown.
 function clashes(list,t){
  const pairs=[];
  for(const p of list)if(p.pushQueued&&p.grounded&&p.pushReadyAt<=t){
   for(const q of list){
    if(q.slot<=p.slot||!q.pushQueued||!q.grounded||q.pushReadyAt>t)continue;
    const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
    if(d<.001||d>1.65)continue;
    const x=dx/d,z=dz/d;
    if(x*Math.sin(p.heading)+z*Math.cos(p.heading)<.45||x*Math.sin(q.heading)+z*Math.cos(q.heading)>-.45)continue;
    pairs.push({p,q,d,x,z});
   }
  }
  for(const {p,q,x,z} of pairs.sort((a,b)=>a.d-b.d)){
   if(!p.pushQueued||!q.pushQueued)continue;
   for(const a of [p,q]){
    const sign=a===p?-1:1;
    a.pushQueued=false;a.snowAt=null;a.pushAt=a.clashAt=t;a.pushTarget=null;a.pushReadyAt=t+COOLDOWN;
    a.vx=a.vx*.22+sign*x*5.2;a.vz=a.vz*.22+sign*z*5.2;
    cap(a);hit(a,a===p?q:p,t);
   }
  }
 }
 function contacts(list,t){
  for(let pass=0;pass<4;pass++)for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const a=list[i],b=list[j];if(Math.abs(a.y-b.y)>.85)continue;
   const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>=BODY*2)continue;
   const nx=d>1e-6?dx/d:Math.cos((a.slot+1)*2),nz=d>1e-6?dz/d:Math.sin((a.slot+1)*2),over=(BODY*2-d)/2+.00001;
   a.x-=nx*over;a.z-=nz*over;b.x+=nx*over;b.z+=nz*over;
   if(pass!==0)continue;
   const av=a.vx*nx+a.vz*nz,bv=b.vx*nx+b.vz*nz,closing=av-bv;
   if(closing<=0)continue;
   // A glancing brush dissipates more energy than a head-on charge.
   if(closing>3){a.contactAt=b.contactAt=t;}
   const impulse=Math.min(8,closing*(.78+.14*Math.min(1,closing/9)));a.vx-=nx*impulse;a.vz-=nz*impulse;b.vx+=nx*impulse;b.vz+=nz*impulse;
   // Only clearly dominant incoming momentum earns credit, not a passive contact.
   if(closing>1.6){if(av>Math.max(0,-bv)+.65)hit(b,a,t);else if(-bv>Math.max(0,av)+.65)hit(a,b,t);}
   cap(a);cap(b);
  }
 }
 function eliminate(p,t){
  p.status='eliminated';p.eliminatedMs=t-startsAt;p.distanceMm=Math.round(Math.hypot(p.x,p.z)*1000);p.grounded=false;p.vy=Math.min(-.6,p.vy);p.jumpQueued=p.pushQueued=false;
  if(p.lastHit&&t-p.lastHit.time<=CREDIT){const attacker=players.get(p.lastHit.slot);if(attacker&&attacker!==p){attacker.kills++;p.eliminatedBy=attacker.slot;}}
 }
 function finish(){
  phase='results';ranking=[...players.values()].map(p=>({slot:p.slot,kills:p.kills,eliminatedMs:p.eliminatedMs,eliminatedBy:p.eliminatedBy,distanceMm:p.status==='active'?Math.round(Math.hypot(p.x,p.z)*1000):p.distanceMm})).sort(compareIce).map((p,i)=>({...p,rank:i+1,status:i===0?'winner':p.eliminatedMs===null?'survivor':'eliminated'}));revision++;
 }
 function step(t){
  const elapsed=t-startsAt,dt=STEP/1000,list=active();radius=radiusAt(elapsed);
  for(const p of list){
   const v=t<=p.input.until?p.input:{x:0,z:0,run:false};if(v.x||v.z)p.heading=Math.atan2(v.x,v.z);
   if(p.jumpQueued&&p.grounded){p.grounded=false;p.vy=JUMP;}p.jumpQueued=false;
   // Deliberate countersteering gives a narrow recovery window at the rim.
   // Ramp grip continuously as the skater approaches the edge.
   const rim=clamp((Math.hypot(p.x,p.z)/radius-.53)/.39,0,1);
   const braking=clamp(-(v.x*p.vx+v.z*p.vz)/3,0,1);
   const control=t<p.staggerUntil?.62:p.grounded?(2.15+braking*(.32+.83*rim)):.65,speed=v.run?RUN:WALK,hasInput=Math.hypot(v.x,v.z)>.01;
   // Low friction: without input speed decays slowly; countersteering brakes gradually.
   if(hasInput){p.vx+=(v.x*speed-p.vx)*control*dt;p.vz+=(v.z*speed-p.vz)*control*dt;}
   else{const drag=Math.exp(-(p.grounded?.70:.12)*dt);p.vx*=drag;p.vz*=drag;}
   cap(p);
  }
  // Rotate action processing order, rather than favoring the lowest seat.
  snowStep(list,t);
  clashes(list,t);
  const offset=Math.floor(elapsed/STEP)%list.length;
  for(let i=0;i<list.length;i++){const p=list[(i+offset)%list.length];if(p.pushQueued)push(p,list,t);p.pushQueued=false;}
  for(const p of list){
   p.x+=p.vx*dt;p.z+=p.vz*dt;
   if(!p.grounded){p.vy-=GRAVITY*dt;p.y+=p.vy*dt;if(p.y<=0){p.y=0;p.vy=0;p.grounded=true;}}
  }
  contacts(list,t);
  for(const p of list)if((p.grounded||elapsed>=DURATION)&&Math.hypot(p.x,p.z)>radius)eliminate(p,t);
  for(const p of players.values())if(p.status==='eliminated'&&p.y>-10){p.vy-=GRAVITY*dt;p.y=Math.max(-10,p.y+p.vy*dt);}
  if(active().length<=1)finish();
 }
 function tick(){
  if(phase==='results')return false;const t=Math.min(now(),endsAt);let changed=false;
  while(sim+STEP<=t){sim+=STEP;if(sim<startsAt)continue;if(phase==='countdown')phase='play';step(sim);changed=true;if(phase==='results')return true;}
  if(t>=endsAt){for(const p of active())if(Math.hypot(p.x,p.z)>radiusAt(DURATION))eliminate(p,endsAt);finish();return true;}
  if(changed||t-pulse>=100){pulse=t;revision++;return true;}return false;
 }
 function input(slot,r){
  const p=players.get(slot);
  if(!p||phase==='results'||now()>=endsAt||!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==7||r.id!==id||!Number.isSafeInteger(r.seq)||r.seq<=p.seq||!Number.isFinite(r.x)||!Number.isFinite(r.z)||Math.abs(r.x)>1||Math.abs(r.z)>1||typeof r.run!=='boolean'||typeof r.jump!=='boolean'||typeof r.push!=='boolean')return {ok:false,error:'INVALID_INPUT'};
  tick();if(phase!=='play'||p.status!=='active')return {ok:false,error:'PHASE_LOCKED'};
  const len=Math.max(1,Math.hypot(r.x,r.z));p.seq=r.seq;p.input={x:r.x/len,z:r.z/len,run:r.run,until:now()+TTL};
  if(r.jump&&p.grounded&&!p.pushQueued)p.jumpQueued=true;
  if(r.push&&p.grounded&&!p.jumpQueued&&now()>=p.pushReadyAt)p.pushQueued=true;
  return {ok:true};
 }
 function snapshot(){return {id,kind:'ice',balls:balls.map(({x,z})=>({x,z})),phase,revision,serverTime:now(),startsAt,endsAt,radius,stage:radius<RADIUS?'shrink':'normal',players:[...players.values()].map(p=>({slot:p.slot,x:p.x,y:p.y,z:p.z,vx:p.vx,vz:p.vz,heading:p.heading,grounded:p.grounded,status:p.status,kills:p.kills,eliminatedMs:p.eliminatedMs,eliminatedBy:p.eliminatedBy,inputSeq:p.seq,pushReadyAt:p.pushReadyAt,pushAt:p.pushAt,snowAt:p.snowAt??null,contactAt:p.contactAt??null,clashAt:p.clashAt??null,pushTarget:p.pushTarget,speed:Math.hypot(p.vx,p.vz),jumpProgress:p.grounded?0:clamp((JUMP-p.vy)/(2*JUMP),0,1)})),...(ranking?{ranking:ranking.map(p=>({...p}))}:{})};}
 // Disconnect cancels intent, not existing physical momentum or game time.
 function clearInput(slot){const p=players.get(slot);if(!p)return;tick();p.input={x:0,z:0,run:false,until:now()};p.jumpQueued=false;p.pushQueued=false;}
 return {tick,input,clearInput,snapshot,result:()=>ranking?.map(p=>({...p}))??null};
}
module.exports={createIceGame,compareIce,radiusAt,STEP,COUNTDOWN,DURATION,SHRINK,COOLDOWN,RADIUS,MIN_RADIUS,BODY,CREDIT};

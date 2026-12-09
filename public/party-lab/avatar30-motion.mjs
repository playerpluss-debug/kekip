// Engine-independent motion state and deterministic poses; usable by city and future games.
export const MOTION_VERSION=28;
export const JOINTS=['root','pelvis','spine','chest','neck','head','left_shoulder','left_elbow','left_hand','left_hip','left_knee','left_foot','right_shoulder','right_elbow','right_hand','right_hip','right_knee','right_foot'];
const tau=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const empty=()=>Object.fromEntries(JOINTS.map(k=>[k,[0,0,0]]));
export function idlePose(time=0){
 const t=Number.isFinite(time)?time:0,a=t*tau/4.2,b=t*tau/7.4;
 const joints=empty();
 // Soft breathing is rotational, never scales the head or changes leg length.
 joints.spine=[-.008*Math.sin(a),0,0];
 joints.chest=[-.012*Math.sin(a),.006*Math.sin(b),.008*Math.sin(b)];
 joints.neck=[.007*Math.sin(a),-.004*Math.sin(b),-.004*Math.sin(b)];
 joints.head=[.006*Math.sin(a+.4),.018*Math.sin(b+.4),-.005*Math.sin(b)];
 for(const side of ['left','right']){
  const sign=side==='left'?-1:1;
  joints[side+'_shoulder']=[.035+.012*Math.sin(a+sign*.4),0,sign*(.012+.010*Math.sin(b))];
  joints[side+'_elbow']=[-.10-.014*Math.sin(a+sign*.3),0,0];
  joints[side+'_hand']=[-.016*Math.sin(b+sign),0,sign*.013*Math.sin(a)];
 }
 return {joints,root:[0,0,0]};
}
// Model-space foot targets and two-bone inverse kinematics. +Z is forward.
export const WALK=Object.freeze({cycle:1.12,stance:.60,stride:.31,lift:.075,upper:.35,lower:.345,ankleZ:.035});
// Ease contact correction at touchdown and toe-off to avoid abrupt joint snaps.
export function stanceLockWeight(progress){
 if(!Number.isFinite(progress))return 0;
 return smooth(progress/.12)*smooth((1-progress)/.18);
}
export function walkFoot(phase){
 const q=((phase%1)+1)%1,d=WALK.stance,L=WALK.stride;
 if(q<d)return {z:L*(.5-q/d),lift:0,planted:true,lockWeight:stanceLockWeight(q/d)};
 const t=(q-d)/(1-d),k=t*t*(3-2*t);
 return {z:L*(k-.5),lift:WALK.lift*Math.sin(Math.PI*t)**2,planted:false};
}
export function solveLeg(y,z){
 const {upper:a,lower:b,ankleZ:offset}=WALK;
 // Foot bone has a fixed forward offset. Fold it into the second segment.
 const B=Math.hypot(b,offset),phi=Math.atan2(offset,b),r=clamp(Math.hypot(y,z),.08,a+B-.0001);
 const knee=Math.acos(clamp((r*r-a*a-B*B)/(2*a*B),-1,1));
 const hip=Math.atan2(-z,y)-Math.atan2(B*Math.sin(knee),a+B*Math.cos(knee));
 return {hip,knee:phi+knee,ankle:-(hip+phi+knee)};
}
export function walkPose(time=0){
 const phase=(Number.isFinite(time)?time:0)/WALK.cycle,a=phase*tau;
 const joints=empty(),height=.659+.008*Math.cos(2*a);
 const contacts={};
 for(const side of ['left','right']){
  const sign=side==='left'?1:-1,q=phase+(sign===1?0:.5),f=walkFoot(q),leg=solveLeg(height-f.lift,f.z+WALK.ankleZ);
  joints[side+'_hip']=[leg.hip,0,0];joints[side+'_knee']=[leg.knee,0,0];joints[side+'_foot']=[leg.ankle,0,0];
  // P140: a slightly wider arm corridor accommodates the fuller chibi forearms.
  joints[side+'_shoulder']=[sign*.25*Math.cos(a),0,sign*.032];
  joints[side+'_elbow']=[-.18-.09*(1-sign*Math.cos(a)),0,0];
  joints[side+'_hand']=[sign*.03*Math.sin(a),0,0];
  contacts[side]=f;
 }
 joints.spine=[.025,0,0];joints.chest=[.015,.055*Math.cos(a),.025*Math.sin(a)];
 joints.neck=[-.025,-.025*Math.cos(a),-.012*Math.sin(a)];joints.head=[-.012,-.015*Math.cos(a),0];
 return {joints,root:[0,height-(WALK.upper+WALK.lower),0],contacts};
}
// Running is a separate gait: shorter stance, flight, flexed elbows and forward lean.
export const RUN=Object.freeze({cycle:.82,stance:.42,stride:.40,lift:.14});
export function runFoot(phase){
 const q=((phase%1)+1)%1,d=RUN.stance,L=RUN.stride;
 if(q<d)return {z:L*(.5-q/d),lift:0,planted:true,lockWeight:stanceLockWeight(q/d)};
 const t=(q-d)/(1-d),k=t*t*(3-2*t);
 return {z:L*(k-.5),lift:RUN.lift*Math.sin(Math.PI*t)**2,planted:false};
}
export function runPose(time=0){
 const phase=(Number.isFinite(time)?time:0)/RUN.cycle,a=phase*tau;
 const q=((phase%.5)+.5)%.5,flight=q>RUN.stance?Math.sin(Math.PI*(q-RUN.stance)/(.5-RUN.stance))**2:0;
 const base=.635+.010*Math.cos(2*a),rise=.045*flight,joints=empty(),contacts={};
 for(const side of ['left','right']){
  const sign=side==='left'?1:-1,f=runFoot(phase+(sign===1?0:.5)),leg=solveLeg(base-f.lift,f.z+WALK.ankleZ);
  joints[side+'_hip']=[leg.hip,0,0];joints[side+'_knee']=[leg.knee,0,0];joints[side+'_foot']=[leg.ankle,0,0];
  joints[side+'_shoulder']=[sign*.47*Math.cos(a),0,sign*.055];
  joints[side+'_elbow']=[-.95-.20*(1-sign*Math.cos(a)),0,0];
  joints[side+'_hand']=[sign*.04*Math.sin(a),0,0];contacts[side]={...f,lift:f.lift+rise};
 }
 joints.spine=[.10,0,0];joints.chest=[.055,.070*Math.cos(a),.020*Math.sin(a)];
 joints.neck=[-.08,-.030*Math.cos(a),-.012*Math.sin(a)];joints.head=[-.04,-.020*Math.cos(a),0];
 return {joints,root:[0,base+rise-WALK.upper-WALK.lower,0],contacts};
}
// Jump uses a single action timeline, not a looping locomotion animation.
// Root height is visual displacement; a game can use the same phases with its own physics.
export const JUMP=Object.freeze({prepare:.20,air:.58,land:.24,duration:1.02,height:.40});
export function jumpPose(time=0,variant='idle'){
 const t=clamp(Number.isFinite(time)?time:0,0,JUMP.duration);
 const joints=empty(),contacts={};let crouch=0,rise=0,tuck=0,swing=0,phase='prepare';
 if(t<JUMP.prepare){const u=t/JUMP.prepare;crouch=.13*Math.sin(Math.PI*u);swing=-.40*Math.sin(Math.PI*u);}
 else if(t<JUMP.prepare+JUMP.air){phase='air';const u=(t-JUMP.prepare)/JUMP.air;rise=4*JUMP.height*u*(1-u);tuck=.11*Math.sin(Math.PI*u)**2;swing=.85*Math.sin(Math.PI*u);}
 else{phase='land';const u=clamp((t-JUMP.prepare-JUMP.air)/JUMP.land,0,1);// P139: absorb impact early, then recover gradually; endpoints remain neutral.
 const impact=Math.sin(Math.PI*u)*(1.35-.70*u);crouch=.145*impact;swing=.30*impact;}
 const neutralHeight=WALK.upper+WALK.lower,base=neutralHeight-crouch;
 const moving=variant==='run'?1:variant==='walk'?.55:0;
 for(const side of ['left','right']){
  const sign=side==='left'?1:-1,stagger=sign*.07*moving*(phase==='air'?Math.sin(Math.PI*(t-JUMP.prepare)/JUMP.air)**2:0);
  const leg=solveLeg(base-tuck,WALK.ankleZ+stagger);
  joints[side+'_hip']=[leg.hip,0,0];joints[side+'_knee']=[leg.knee,0,0];joints[side+'_foot']=[leg.ankle,0,0];
  joints[side+'_shoulder']=[-swing+sign*.12*moving*(tuck/.11),0,sign*.02*(tuck/.11)];
  joints[side+'_elbow']=[-.12-.60*(tuck/.11),0,0];
  contacts[side]={z:stagger,lift:rise+tuck,planted:phase!=='air'};
 }
 joints.spine=[(phase==='land'?.76:.50)*crouch+.08*moving*(tuck/.11),0,0];
 joints.chest=[.25*crouch,0,0];joints.neck=[-.25*crouch,0,0];
 return {joints,root:[0,rise-crouch,0],contacts,phase,variant};
}
// Seated pose: hips and knees bend in opposite directions, feet stay level.
// Seat height and world anchor are owned by the game, not this pose module.
export const SEAT=Object.freeze({duration:.65,hipHeight:.47,rootY:-.33,rootZ:-.30});
export function seatedPose(time=0){
 const joints=empty(),breath=Math.sin(time*2*Math.PI/4.2);
 for(const side of ['left','right']){
  joints[side+'_hip']=[-1.48,0,0];joints[side+'_knee']=[1.48,0,0];
  // P141: relaxed arms with clearance around the wider thighs and torso.
  joints[side+'_shoulder']=[-.42,0,side==='left'?.065:-.065];joints[side+'_elbow']=[-.40,0,0];
  joints[side+'_hand']=[.05,0,side==='left'?-.025:.025];
 }
 joints.spine=[.045,0,0];joints.chest=[.018+.006*breath,0,0];joints.neck=[-.025,0,0];joints.head=[-.035,0,0];
 return {joints,root:[0,SEAT.rootY,SEAT.rootZ],phase:'seated'};
}
export const FISH=Object.freeze({cast:1.15,reel:1.4,bite:.75,catch:1.15});
export function carryPose(time=0){
 const p=idlePose(time);
 for(const side of ['left','right']){
  p.joints[side+'_shoulder']=[-.48,0,side==='left'?.09:-.09];
  p.joints[side+'_elbow']=[-1.02,0,0];
 }
 return {...p,phase:'carry',grip:.70,handGrip:{left:.70,right:.70}};
}
// Keep locomotion legs and root while holding an object with both arms.
export function carryLocomotionPose(base,time=0){
 const carry=carryPose(time),joints={...base.joints};
 for(const side of ['left','right'])for(const part of ['shoulder','elbow','hand'])joints[side+'_'+part]=carry.joints[side+'_'+part];
 return {...base,joints,phase:'carry',grip:.70,handGrip:{left:.70,right:.70}};
}
export function fishingPose(time=0,phase='wait'){
 const p=idlePose(time),u=clamp(time/(phase==='cast'?FISH.cast:FISH.reel),0,1);
 const arc=phase==='cast'?Math.sin(Math.PI*u)**1.5:0;
 const reel=phase==='reel'?Math.sin(u*Math.PI*6)*Math.sin(Math.PI*u):0;
 p.joints.right_shoulder=[-.62+1.04*arc,0,-.15];
 p.joints.right_elbow=[-.68-.65*arc,0,0];
 p.joints.right_hand=[-.12+.35*arc,0,0];
 p.joints.left_shoulder=[-.42,0,.16];
 p.joints.left_elbow=[-.90+.18*reel,0,0];
 p.joints.left_hand=[.24*reel,0,0];
 p.joints.chest=[.04-.10*arc,.16*arc,0];
 p.joints.head=[.065,-.035*arc,0];
 if(phase==='bite'||phase==='catch'){
 const duration=FISH[phase],v=clamp(time/duration,0,1),pull=Math.sin(Math.PI*v)**2;
 p.joints.right_shoulder[0]-=(phase==='catch'?.85:.22)*pull;
 p.joints.right_elbow[0]-=.35*pull;p.joints.chest[0]-=.12*pull;
 }
 // P144: rod hand maintains its grip; support hand relaxes between reel strokes.
 return {...p,phase,grip:.85,handGrip:{right:.88,left:phase==='reel'||phase==='catch'?.78:.48}};
}
export const EMOTES=Object.freeze({wave:2.4,clap:2.4,cheer:1.8,dance:4.8});
export function emotePose(time=0,kind='wave'){
 const duration=EMOTES[kind];if(!duration)throw new RangeError('Unknown emote '+kind);
 const t=clamp(Number.isFinite(time)?time:0,0,duration),u=t/duration,p=idlePose(t),a=Math.min(smooth(u/.15),smooth((1-u)/.18)),beat=Math.sin(t*tau/0.6);
 const j=p.joints;
 if(kind==='wave'){
  j.right_shoulder=[-.42*a,0,-1.22*a];j.right_elbow=[-1.12*a,0,0];j.right_hand=[0,0,.40*beat*a];j.head=[0,-.10*a,.06*a];
 }else if(kind==='clap'){
  const pulse=(1+Math.cos(t*tau/.42))/2;
  for(const side of ['left','right']){const sign=side==='left'?1:-1;j[side+'_shoulder']=[-.65*a,sign*(.30+.18*pulse)*a,sign*.25*a];j[side+'_elbow']=[-1.20*a,0,0];}
 }else if(kind==='cheer'){
  for(const side of ['left','right']){const sign=side==='left'?1:-1;j[side+'_shoulder']=[-.25*a,0,sign*(1.48+.12*beat)*a];j[side+'_elbow']=[-.65*a,0,0];}
  j.chest=[-.10*a,0,0];
 }else{
  j.pelvis=[0,.14*beat*a,.06*beat*a];j.chest=[.04*a,-.14*beat*a,-.075*beat*a];j.head=[0,.065*beat*a,.025*beat*a];
  for(const side of ['left','right']){const sign=side==='left'?1:-1;j[side+'_shoulder']=[(-.38+.40*sign*beat)*a,0,sign*.45*a];j[side+'_elbow']=[-.95*a,0,0];j[side+'_hip']=[-.10*a,0,0];j[side+'_knee']=[.20*a,0,0];j[side+'_foot']=[-.10*a,0,0];}
  p.root=[0,-.012*a,0];
 }
 return {...p,phase:kind,grip:kind==='wave'?.05*a:kind==='cheer'?.65*a:0,handContact:kind==='clap'?a*Math.pow((1+Math.cos(t*tau/.42))/2,3):0};
}
export function neutralPose(){return {joints:empty(),root:[0,0,0]};}
export function mixPose(a,b,weight){
 const t=smooth(weight),joints=empty();for(const k of JOINTS)for(let i=0;i<3;i++)joints[k][i]=a.joints[k][i]+(b.joints[k][i]-a.joints[k][i])*t;
 if(t===1)return b;if(t===0)return a;
 const grip=(a.grip??0)+((b.grip??0)-(a.grip??0))*t;
 const handGrip=Object.fromEntries(['left','right'].map(side=>{const start=a.handGrip?.[side]??a.grip??0,end=b.handGrip?.[side]??b.grip??0;return [side,start+(end-start)*t];}));
 return {joints,root:a.root.map((v,i)=>v+(b.root[i]-v)*t),grip,handGrip,handContact:(a.handContact??0)+((b.handContact??0)-(a.handContact??0))*t};
}
export function createMotionController({blendTime=.25}={}){
 let time=0,gaitRate=1,gaitPhase=0,mode='neutral',elapsed=0,from=neutralPose(),current=neutralPose(),duration=Math.max(.001,Number(blendTime)||.25);
 let action=null,seat=null,activity=null;
 const sample=()=>mode==='idle'?idlePose(time):mode==='walk'?walkPose(gaitPhase*WALK.cycle):mode==='run'?runPose(gaitPhase*RUN.cycle):neutralPose();
 function setMode(next){if(!['neutral','idle','walk','run'].includes(next))throw new RangeError('Unknown motion '+next);if(next===mode)return;from=current;mode=next;elapsed=0;}
 function setGaitRate(rate){gaitRate=Number.isFinite(rate)?clamp(rate,0,1):1;}
 function jump(){if(action||seat||activity)return false;action={time:0,variant:mode,from:current};return true;}
 function cancelAction(){action=null;seat=null;activity=null;from=current;elapsed=0;}
 function sit(){if(action||seat||activity)return false;seat={phase:'sitting',time:0,from:current};return true;}
 function stand(){if(!seat||seat.phase==='standing')return false;seat={phase:'standing',time:0,from:current};return true;}
 function startActivity(kind){if(action||seat||activity||!['carry','cast',...Object.keys(EMOTES)].includes(kind))return false;activity={kind,time:0,from:current};return true;}
 function bite(){if(activity?.kind!=='wait')return false;activity={kind:'bite',time:0,from:current};return true;}
 function reel(){if(!['wait','bite'].includes(activity?.kind))return false;activity={kind:activity.kind==='bite'?'catch':'reel',time:0,from:current};return true;}
 function stopActivity(){if(!activity)return false;activity=null;from=current;elapsed=0;return true;}
 function update(dt){
  dt=Number.isFinite(dt)?clamp(dt,0,.1):0;time+=dt;
  if(activity){
   activity.time+=dt;
   if(activity.kind==='carry'&&(mode==='walk'||mode==='run'))gaitPhase=(gaitPhase+dt*gaitRate/(mode==='walk'?WALK.cycle:RUN.cycle))%1;
   const p=activity.kind==='carry'?carryLocomotionPose(sample(),time):EMOTES[activity.kind]?emotePose(activity.time,activity.kind):fishingPose(activity.time,activity.kind);
   current=mixPose(activity.from,p,activity.time/.25);
   if((activity.kind==='cast'&&activity.time>=FISH.cast)||(['reel','bite','catch'].includes(activity.kind)&&activity.time>=FISH[activity.kind]))activity={kind:'wait',time:0,from:current};
   if(activity&&EMOTES[activity.kind]&&activity.time>=EMOTES[activity.kind])stopActivity();
   return current;
  }
  if(seat){
   seat.time+=dt;
   if(seat.phase==='standing'){
    current=mixPose(seat.from,sample(),seat.time/SEAT.duration);
    if(seat.time>=SEAT.duration){seat=null;from=current;elapsed=duration;}
   }else{
    current=mixPose(seat.from,seatedPose(time),seat.time/SEAT.duration);
    if(seat.time>=SEAT.duration)seat.phase='seated';
   }
   return current;
  }
  if(action){
   action.time=Math.min(JUMP.duration,action.time+dt);
   const p=jumpPose(action.time,action.variant);
   current=action.time<JUMP.prepare?mixPose(action.from,p,action.time/JUMP.prepare):p;
   if(action.time>=JUMP.duration){action=null;from=current;elapsed=0;}
   return current;
  }
  if(mode==='walk'||mode==='run')gaitPhase=(gaitPhase+dt*gaitRate/(mode==='walk'?WALK.cycle:RUN.cycle))%1;
  elapsed+=dt;current=mixPose(from,sample(),elapsed/duration);return current;
 }
 return Object.freeze({setMode,setGaitRate,jump,sit,stand,startActivity,bite,reel,stopActivity,cancelAction,update,get activity(){return activity?.kind??null;},get seated(){return !!seat;},get mode(){return mode;},get action(){return activity?activity.kind:seat?seat.phase:action?'jump':null;},get pose(){return current;},get time(){return time;},get gaitPhase(){return gaitPhase;},get actionTime(){return activity?.time??seat?.time??action?.time??0;},get jumpVariant(){return action?.variant??null;}});
}

export const DIRECTIONS=Object.freeze(['front','front-right','right','back-right','back','back-left','left','front-left']);
export const MOVE_SPEED=Object.freeze({walk:2.45,run:4.2});
// Model metres per second implied by the planted foot trajectory.
// World integration must convert these units using its avatar scale.
export function plantedFootSpeed(mode,rate=1){
 const gait=mode==='walk'?WALK:mode==='run'?RUN:null;
 return gait?gait.stride/(gait.stance*gait.cycle)*clamp(Number.isFinite(rate)?rate:0,0,1):0;
}
export function movementInput(x,z,run=false,previousYaw=0){
 x=Number.isFinite(x)?x:0;z=Number.isFinite(z)?z:0;
 const length=Math.hypot(x,z),active=length>.12;
 if(!active)return {x:0,z:0,yaw:previousYaw,mode:'idle',speed:0};
 const yaw=Math.round(Math.atan2(x,z)/(Math.PI/4))*Math.PI/4;
 const speed=MOVE_SPEED[run?'run':'walk']*Math.min(1,length);
 return {x:Math.sin(yaw)*speed,z:Math.cos(yaw)*speed,yaw,mode:run?'run':'walk',speed};
}
// Frame-rate independent acceleration with bounded vector change, including reversals.
export function advanceVelocity(current,target,dt,{acceleration=12,deceleration=18}={}){
 const x=Number.isFinite(current?.x)?current.x:0,z=Number.isFinite(current?.z)?current.z:0;
 const tx=Number.isFinite(target?.x)?target.x:0,tz=Number.isFinite(target?.z)?target.z:0;
 const dx=tx-x,dz=tz-z,distance=Math.hypot(dx,dz);
 const braking=tx*x+tz*z<x*x+z*z;
 const rate=braking?deceleration:acceleration;
 const step=(Number.isFinite(rate)?Math.max(0,rate):0)*clamp(Number.isFinite(dt)?dt:0,0,.1);
 if(distance<=step||distance===0)return {x:tx,z:tz};
 return {x:x+dx*step/distance,z:z+dz*step/distance};
}
export function advanceYaw(current,target,dt,maxRate=10){
 const delta=Math.atan2(Math.sin(target-current),Math.cos(target-current));
 const step=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0))*maxRate;
 return current+clamp(delta,-step,step);
}
// Input adapter is independent from the scene, camera and transport.
// The game owns collision and authoritative position; this module supplies velocity and pose.
// Acceleration in avatar-local coordinates; bounded torso lean with head compensation.
export function bodyBalance(previous,velocity,yaw,dt){
 if(!Number.isFinite(dt)||dt<=0||!Number.isFinite(yaw))return {pitch:0,roll:0};
 const ax=(velocity.x-previous.x)/dt,az=(velocity.z-previous.z)/dt;
 const forward=ax*Math.sin(yaw)+az*Math.cos(yaw),side=ax*Math.cos(yaw)-az*Math.sin(yaw);
 return {pitch:clamp(forward*.009,-.12,.12),roll:clamp(-side*.008,-.10,.10)||0};
}
export function applyBodyBalance(pose,balance){
 const {pitch,roll}=balance,joints={...pose.joints};
 for(const [name,factor] of [['spine',.65],['chest',.35],['neck',-.35],['head',-.45]]){
  const a=joints[name];joints[name]=[a[0]+pitch*factor,a[1],a[2]+roll*factor];
 }
 return {...pose,joints};
}
// Anticipatory upper-body twist during a bounded heading transition.
export function applyTurnBalance(pose,headingError,speed=0){
 if(!Number.isFinite(headingError)||!Number.isFinite(speed))return pose;
 const twist=clamp(headingError*.16,-.24,.24),moving=clamp(speed/MOVE_SPEED.run,0,1);
 const joints={...pose.joints};
 for(const [name,factor] of [['pelvis',.15],['spine',.25],['chest',.40],['neck',.20],['head',.40]]){
  const a=joints[name];joints[name]=[a[0],a[1]+twist*factor,a[2]];
 }
 const chest=joints.chest;joints.chest=[chest[0],chest[1],chest[2]-twist*.18*moving];
 return {...pose,joints};
}
// Alternating short steps for stationary turns, fading at turn boundaries.
export function applyPivotSteps(pose,phase,weight){
 if(!Number.isFinite(phase)||!Number.isFinite(weight)||weight<=0)return pose;
 const w=clamp(weight,0,1),joints={...pose.joints};
 const height=.68-.015*w;
 for(const side of ['left','right']){
  const q=((phase+(side==='left'?0:.5))%1+1)%1;
  const lift=.045*w*Math.max(0,Math.sin(q*tau))**2;
  const leg=solveLeg(height-lift,WALK.ankleZ);
  const mix=(name,value)=>{const a=joints[name];joints[name]=[a[0]+(value-a[0])*w,a[1],a[2]];};
  mix(side+'_hip',leg.hip);mix(side+'_knee',leg.knee);mix(side+'_foot',leg.ankle);
 }
 return {...pose,joints,root:[pose.root[0],pose.root[1]+(height-WALK.upper-WALK.lower)*w,pose.root[2]]};
}
export function createAvatarController(options){
 const motion=createMotionController(options);let yaw=0,target=0,input=movementInput(0,0),velocity={x:0,z:0},balance={pitch:0,roll:0},pivotPhase=0,pivotWeight=0;
 function move(x,z,run=false){input=movementInput(x,z,run,target);if(motion.seated&&input.speed)motion.stand();if(motion.activity&&motion.activity!=='carry'&&input.speed)motion.stopActivity();target=input.yaw;return input;}
 function face(angle){if(Number.isFinite(angle))target=angle;}
 function resetMovement(angle=yaw){yaw=target=Number.isFinite(angle)?angle:0;input=movementInput(0,0,false,yaw);velocity={x:0,z:0};balance={pitch:0,roll:0};pivotPhase=pivotWeight=0;motion.cancelAction();motion.setGaitRate(0);motion.setMode('neutral');}
 function update(dt){
 const blocked=motion.seated||(motion.activity&&motion.activity!=='carry');
 const previous=velocity;
 const oldSpeed=Math.hypot(previous.x,previous.z);
 const reversing=input.speed>0&&oldSpeed>.035&&(previous.x*input.x+previous.z*input.z)<-.5*oldSpeed*input.speed;
 // Brake to a stop before accelerating in the opposite direction.
 const goal=reversing?{x:0,z:0}:input;
 velocity=blocked?{x:0,z:0}:advanceVelocity(velocity,goal,dt,options);
 const speed=Math.hypot(velocity.x,velocity.z);
 const gaitMode=blocked?input.mode:speed<.035?'idle':input.mode==='run'||speed>MOVE_SPEED.walk+.15?'run':'walk';
 const gaitRate=gaitMode==='idle'?0:clamp(speed/MOVE_SPEED[gaitMode],0,1);
 motion.setMode(gaitMode);motion.setGaitRate(gaitRate);
 const rawPose=motion.update(dt);const oldYaw=yaw;if(!motion.seated)yaw=advanceYaw(yaw,target,dt);
 const desired=blocked||motion.action&&motion.action!=='carry'?{pitch:0,roll:0}:bodyBalance(previous,velocity,yaw,dt);
 const blend=1-Math.exp(-10*clamp(Number.isFinite(dt)?dt:0,0,.1));
 balance={pitch:balance.pitch+(desired.pitch-balance.pitch)*blend,roll:balance.roll+(desired.roll-balance.roll)*blend};
 const headingError=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));
 const pivotAllowed=!blocked&&!motion.action&&speed<.035;
 const pivotTarget=pivotAllowed?clamp(Math.abs(headingError)/.35,0,1):0;
 pivotWeight=pivotAllowed?pivotWeight+(pivotTarget-pivotWeight)*blend:0;
 pivotPhase=(pivotPhase+Math.abs(yaw-oldYaw)/Math.PI)%1;
 let pose=blocked||motion.action&&motion.action!=='carry'?rawPose:applyTurnBalance(applyBodyBalance(rawPose,balance),headingError,speed);
 if(pivotWeight>.001)pose=applyPivotSteps(pose,pivotPhase,pivotWeight);
 return {yaw,velocity:{...velocity},mode:motion.mode,action:motion.action,pose,modelGroundSpeed:!motion.action||motion.action==='carry'?plantedFootSpeed(gaitMode,gaitRate):0,animation:{mode:motion.mode,action:motion.action,time:motion.time,actionTime:motion.actionTime,gaitPhase:motion.gaitPhase,jumpVariant:motion.jumpVariant}};
 }
 return Object.freeze({motion,move,face,resetMovement,update,jump:motion.jump,sit:motion.sit,stand:motion.stand,startActivity:motion.startActivity,bite:motion.bite,reel:motion.reel,stopActivity:motion.stopActivity,get yaw(){return yaw;},get target(){return target;}});
}

// World-space contact anchors; consume actual collision-resolved root position.
// Targets are advisory for a future world-space IK solver, not a pose correction.
export function createFootAnchors(){
 const anchors={left:null,right:null};
 function reset(){anchors.left=anchors.right=null;}
 function update(pose,root,yaw,scale=1,halfHip=.10){
  if(!root||![root.x,root.z,yaw,scale,halfHip].every(Number.isFinite)||scale<=0){reset();return {left:null,right:null};}
  const result={},sin=Math.sin(yaw),cos=Math.cos(yaw);
  for(const side of ['left','right']){
   const contact=pose?.contacts?.[side];
   if(!contact?.planted||!Number.isFinite(contact.z)){anchors[side]=null;result[side]=null;continue;}
   const x=(side==='left'?-halfHip:halfHip)*scale,z=(contact.z+WALK.ankleZ)*scale;
   const world={x:root.x+x*cos+z*sin,z:root.z-x*sin+z*cos};
   if(!anchors[side])anchors[side]=world;
   const dx=anchors[side].x-root.x,dz=anchors[side].z-root.z;
   result[side]={world:{...anchors[side]},local:{x:(dx*cos-dz*sin)/scale,z:(dx*sin+dz*cos)/scale},error:Math.hypot(world.x-anchors[side].x,world.z-anchors[side].z)};
  }
  return result;
 }
 return Object.freeze({update,reset});
}

// Bounded sagittal and lateral IK correction using XYZ hip Euler order.
// Apply only to planted locomotion feet; world collision and floor height stay external.
export function applyFootAnchorIK(pose,anchors,{weight=1,maxCorrection=.08,halfHip=.125}={}){
 if(!pose?.contacts||!anchors||!Number.isFinite(weight)||!Number.isFinite(maxCorrection))return pose;
 const joints={...pose.joints},contacts={...pose.contacts};
 const w=clamp(weight,0,1),limit=clamp(maxCorrection,0,.12);
 if(!w||!limit)return pose;
 for(const side of ['left','right']){
  const f=pose.contacts[side],target=anchors[side]?.local;
  if(!f?.planted||!Number.isFinite(target?.z)||!Number.isFinite(f.z)||!Number.isFinite(f.lift))continue;
  const y=WALK.upper+WALK.lower+pose.root[1]-f.lift;
  if(!Number.isFinite(y)||y<=0)continue;
  const contactWeight=w*(Number.isFinite(f.lockWeight)?clamp(f.lockWeight,0,1):1);
  if(!contactWeight)continue;
  const original=f.z+WALK.ankleZ,desired=original+clamp(target.z-original,-limit,limit)*contactWeight;
  const hipX=(side==='left'?-1:1)*halfHip;
  const lateral=Number.isFinite(target.x)&&Number.isFinite(hipX)?clamp(target.x-hipX,-limit,limit)*contactWeight:0;
  // Rotate the entire sagittal chain about Z in world-aligned hip coordinates.
  const reach=Math.sqrt(Math.max(0,(WALK.upper+Math.hypot(WALK.lower,WALK.ankleZ)-.0001)**2-y*y));
  if(Math.abs(original)>reach+1e-6)continue;
  const z=clamp(desired,-reach,reach);
  // XYZ Euler applies Z before X; use a quaternion-equivalent Euler decomposition.
  const maxX=Math.sqrt(Math.max(0,reach*reach-z*z));
  const x=clamp(lateral,-maxX,maxX),roll=Math.atan2(x,y),leg3=solveLeg(Math.hypot(y,x),z);
  // Rz(roll) Rx(hip) in XYZ order.
  const h=leg3.hip,c=Math.cos(roll),r=Math.sin(roll);
  joints[side+'_hip']=[Math.atan2(c*Math.sin(h),Math.cos(h)),Math.asin(clamp(r*Math.sin(h),-1,1)),Math.atan2(r*Math.cos(h),c)];
  joints[side+'_knee']=[leg3.knee,0,0];
  // Cancel both sagittal rotation and lateral roll at the ankle.
  const a=leg3.ankle;
  joints[side+'_foot']=[a,0,-roll];
  contacts[side]={...f,z:z-WALK.ankleZ,x:hipX+x};
 }
 return {...pose,joints,contacts};
}

// Deterministic fishing round; game supplies random wait duration and rewards.
export function createFishingRound(motion,{waitSeconds=2.5}={}){
 const delay=Number.isFinite(waitSeconds)?clamp(waitSeconds,.25,30):2.5;
 let state='idle',elapsed=0,result=null;
 function start(){if(state!=='idle'||!motion.startActivity('cast'))return false;state='casting';elapsed=0;result=null;return true;}
 function update(dt){
  if(state==='idle'||state==='done')return state;
  if(!motion.activity){state='done';result='cancelled';return state;}
  dt=Number.isFinite(dt)?clamp(dt,0,.1):0;
  if(state==='casting'&&motion.activity==='wait'){state='waiting';elapsed=0;}
  else if(state==='waiting'){elapsed+=dt;if(elapsed>=delay&&motion.bite()){state='bite';elapsed=0;}}
  else if(state==='bite'&&motion.activity!=='bite'){state='done';result='missed';motion.stopActivity();}
  else if(state==='retrieving'&&motion.activity==='wait'){state='done';result='caught';motion.stopActivity();}
  return state;
 }
 function strike(){if(state!=='bite'||motion.activity!=='bite'||!motion.reel())return false;state='retrieving';return true;}
 function reset(){if(state!=='idle'&&state!=='done')motion.stopActivity();state='idle';result=null;elapsed=0;}
 return Object.freeze({start,update,strike,reset,get state(){return state;},get result(){return result;}});
}

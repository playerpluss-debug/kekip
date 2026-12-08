/* KEKIP shared avatar geometry — independent of character artwork. */
(function(root){
'use strict';
const directions=Object.freeze(['front','front-left','left','back-left','back','back-right','right','front-right']);
const slots=Object.freeze({head:[0,-0.76],hair:[0,-0.82],hat:[0,-0.97],eyes:[0,-0.72],neck:[0,-0.58],top:[0,-0.46],bottom:[0,-0.25],shoes:[0,-0.04]});
function direction(x,y,previous='front'){
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<0.001)return directions.includes(previous)?previous:'front';
 return directions[(Math.round(Math.atan2(-x,y)/(Math.PI/4))+8)%8];
}
function movement(x,y,speed=1){
 const n=Math.hypot(x,y);if(!Number.isFinite(n)||!Number.isFinite(speed)||n<0.001)return {x:0,y:0};
 const f=Math.min(n,1)*Math.max(0,speed)/n;return {x:x*f,y:y*f};
}
function pose(dir,action,phase,height){
 if(!directions.includes(dir)||!['idle','walk','run'].includes(action)||!Number.isFinite(phase)||!Number.isFinite(height)||height<=0)throw new RangeError('Invalid avatar pose');
 const p=((phase%1)+1)%1,frame=action==='idle'?0:Math.floor(p*8);
 const bob=action==='idle'?0:Math.sin(p*Math.PI*4)*height*(action==='run'?.025:.012);
 const anchors={};for(const [key,[x,y]] of Object.entries(slots))anchors[key]=Object.freeze({x:x*height,y:y*height+bob});
 return Object.freeze({direction:dir,action,frame,headScale:1,footX:0,footY:0,bob,anchors:Object.freeze(anchors)});
}
// The same state contract is used for both characters. Legacy renderers receive
// an explicit cardinal fallback until genuine diagonal artwork is installed.
function legacyDirection(dir){
 const map={'front-left':'front','front-right':'front','back-left':'back','back-right':'back'};
 return map[dir]||(directions.includes(dir)?dir:'front');
}
function state(input,previous='front'){
 const dir=directions.includes(input.dir)?input.dir:direction(input.x,input.y,previous);
 const mode=['idle','walk','run'].includes(input.mode)?input.mode:'idle';
 const phase=Number.isFinite(input.phase)?((input.phase%1)+1)%1:0;
 return {...input,dir,mode,phase};
}
function renderState(input,available=directions){
 const st=state(input);
 return available.includes(st.dir)?st:{...st,dir:legacyDirection(st.dir)};
}

// Shared orthographic joint rig. Coordinates are relative to the planted foot.
// Both character skins consume identical joints, angles and layer order.
function advanceMotion(previous,target,dt){
 const speeds={idle:0,walk:.945,run:1.47};
 const mode=Object.prototype.hasOwnProperty.call(speeds,target)?target:'idle';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const delta=Number.isFinite(dt)?clamp(dt,0,.1):0;
 const old=previous||{};
 const walk=Number.isFinite(old.walk)?clamp(old.walk,0,1):0;
 const run=Number.isFinite(old.run)?clamp(old.run,0,1-walk):0;
 const mix=1-Math.exp(-delta/0.085);
 let w=walk+((mode==='walk'?1:0)-walk)*mix;
 let u=run+((mode==='run'?1:0)-run)*mix;
 if(w<.0001)w=0;if(u<.0001)u=0;
 if(w+u>1){const n=w+u;w/=n;u/=n;}
 const speed=w*speeds.walk+u*speeds.run;
 const phase=Number.isFinite(old.phase)?(old.phase>=0&&old.phase<1?old.phase:((old.phase%1)+1)%1):0;
 return Object.freeze({mode,walk:w,run:u,phase:(phase+speed*delta)%1,speed});
}
function advanceFacing(previous,dir,dt){
 const tau=Math.PI*2;
 const target=Math.max(0,directions.indexOf(dir))*Math.PI/4;
 if(!Number.isFinite(previous))return target;
 const old=((previous%tau)+tau)%tau;
 const delta=((target-old+Math.PI+tau)%tau)-Math.PI;
 const elapsed=Number.isFinite(dt)?Math.max(0,Math.min(dt,.1)):0;
 const maxStep=Math.PI*3*elapsed;
 const step=Math.sign(delta)*Math.min(Math.abs(delta),maxStep);
 return ((old+step)%tau+tau)%tau;
}
function stanceFraction(walk,run){return .5+.045*walk-.065*run;}
function footCycle(q,stride,lift,stance=.5){
 q=((q%1)+1)%1;
 const edge=2*stride*stance;
 if(q<=stance)return {z:edge-4*stride*q,up:0,planted:true};
 const t=(q-stance)/(1-stance),m=-4*stride*(1-stance);
 const z=(2*t*t*t-3*t*t+1)*(-edge)+(t*t*t-2*t*t+t)*m+(-2*t*t*t+3*t*t)*edge+(t*t*t-t*t)*m;
 return {z,up:lift*Math.sin(Math.PI*t)**2,planted:false};
}
function gaitBob(cycle,walk,run){
 const q=(cycle% .5+.5)% .5,stance=stanceFraction(walk,run);
 const flight=stance<.5&&q>stance?Math.sin(Math.PI*(q-stance)/(.5-stance))**2:0;
 return (1-Math.cos(cycle*Math.PI*4))*(.003*walk+.007*run)-.010*run*flight;
}
function solveKnee(hip,ankle,upper=.18,lower=.19){
 const dx=ankle.x-hip.x,dy=ankle.y-hip.y,dz=ankle.z-hip.z;
 const raw=Math.hypot(dx,dy,dz);
 const d=Math.max(1e-8,raw),ux=dx/d,uy=dy/d,uz=dz/d;
 const reach=Math.min(upper+lower-1e-9,Math.max(Math.abs(upper-lower)+1e-9,d));
 const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
 const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
 // Project a slightly outward knee guide onto the plane perpendicular to the leg.
 const gx=Math.sign(hip.x)*.09,gz=1,dot=ux*gx+uz*gz;
 const bx=gx-ux*dot,by=-uy*dot,bz=gz-uz*dot,norm=Math.hypot(bx,by,bz)||1;
 return {x:hip.x+ux*along+bx/norm*bend,y:hip.y+uy*along+by/norm*bend,z:hip.z+uz*along+bz/norm*bend};
}
function bodyDynamics(cycle,walk,run){
 const a=cycle*Math.PI*2,weight=walk+run;
 return {sway:Math.sin(a)*(.008*walk+.012*run),lean:.010*walk+.055*run,
  shoulderTwist:Math.cos(a)*(.014*walk+.027*run),
  hipTwist:-Math.cos(a)*(.007*walk+.012*run),
  hipTilt:Math.sin(a)*(.004*walk+.006*run),
  drop:.004*walk+.010*run,weight};
}
function armChain(shoulder,strideZ,walk,run,phase=null){
 const swing=Number.isFinite(phase)?-Math.cos(phase*Math.PI*2)*(.27*walk+.56*run):-strideZ*(2.8+.9*run);
 const bend=.075+(.12+.045*Math.sin((phase||0)*Math.PI*2))*walk+(.72+.12*Math.sin((phase||0)*Math.PI*2))*run;
 const upper=.142,lower=.128;
 const side=Math.sign(shoulder.x),spread=.11-.05*run;
 const elbow={x:shoulder.x+side*Math.sin(spread)*upper,y:shoulder.y+Math.cos(spread)*Math.cos(swing)*upper,z:shoulder.z+Math.cos(spread)*Math.sin(swing)*upper};
 return {elbow,hand:{x:elbow.x-side*Math.sin(.06)*lower,y:elbow.y+Math.cos(.06)*Math.cos(swing+bend)*lower,z:elbow.z+Math.cos(.06)*Math.sin(swing+bend)*lower}};
}
function reachableFoot(hip,foot,limit=.369){
 const dy=foot.y-hip.y,range=Math.sqrt(Math.max(0,limit*limit-dy*dy));
 const dx=foot.x-hip.x,dz=foot.z-hip.z,d=Math.hypot(dx,dz);
 if(d<=range||d<1e-9)return {...foot};
 const k=range/d;return {x:hip.x+dx*k,y:foot.y,z:hip.z+dz*k};
}
// Ground-contact solver only needs nominal hip and foot coordinates, not a full rendered skeleton.
function contactGeometry(phase,walk,run,height=1){
 const moving=walk+run>0,cycle=moving?((phase%1)+1)%1:0;
 const stride=.095*walk+.155*run,lift=.033*walk+.070*run,stance=stanceFraction(walk,run);
 const bob=moving?gaitBob(cycle,walk,run):0;
 const body=bodyDynamics(cycle,walk,run),out={};
 for(const [side,sign] of [['left',-1],['right',1]]){
  const q=(cycle+(sign===1?.5:0))%1,f=footCycle(q,stride,lift,stance);
  const hip={x:sign*.073+body.sway,y:-.345+body.drop+bob+sign*body.hipTilt,z:sign*body.hipTwist};
  out[side]={foot:reachableFoot(hip,{x:sign*.085,y:-f.up,z:f.z}),hip,planted:!moving||f.planted};
 }
 return out;
}
function rig(dir,mode,phase,height=1,motion=null){
 const p=pose(dir,mode,phase,height),angle=Number.isFinite(motion?.angle)?motion.angle:directions.indexOf(dir)*Math.PI/4;
 const sin=Math.sin(angle),cos=Math.cos(angle);
 const walk=motion?Math.max(0,Math.min(1,Number(motion.walk)||0)):(mode==='walk'?1:0);
 const run=motion?Math.max(0,Math.min(1-walk,Number(motion.run)||0)):(mode==='run'?1:0);
 const moving=walk+run>0;
 const cycle=moving?((phase%1)+1)%1:0;
 const stride=.095*walk+.155*run,lift=.033*walk+.070*run,stance=stanceFraction(walk,run);
 const bob=moving?height*gaitBob(cycle,walk,run):0;
 const seatMix=Number.isFinite(motion?.seatMix)?Math.max(0,Math.min(1,motion.seatMix)):(motion?.seated===true&&!moving?1:0);
 const b=bob/height,body=bodyDynamics(cycle,walk,run);
 body.drop+=(.18-body.drop)*seatMix;body.lean+=(.015-body.lean)*seatMix;
 // Orthographic yaw, fixed geometry. The ground plane is independent of body bob.
 const point=(x,y,z=0,body=true)=>Object.freeze({
  x:(cos*x-sin*z)*height,
  y:(y+(body?b:0)+(sin*x+cos*z)*.28)*height,
  depth:sin*x+cos*z
 });
 const joints={head:point(body.sway*.45,-.733+body.drop,body.lean*.85),neck:point(body.sway*.65,-.57+body.drop,body.lean),pelvis:point(body.sway,-.345+body.drop)};
 const worldJoints={};
 const project=p=>point(p.x,p.y,p.z,false);
 const feet={};
 for(const [name,sign] of [['left',-1],['right',1]]){
  const q=(cycle+(sign===1?.5:0))%1;
  // Walk has overlapping support; run has a short aerial phase.
  const foot=footCycle(q,stride,lift,stance),z=foot.z,up=foot.up;
  const swingPhase=Math.max(0,(q-stance)/(1-stance)),pitch=moving?(q<=stance?(.15*(1-q/stance)**5-.22*Math.pow(q/stance,5)):(-.22*(1-swingPhase)+.15*swingPhase)*Math.cos(Math.PI*swingPhase)**2)*(walk+.65*run):0;
  feet[name]=Object.freeze({lift:up*height,planted:!moving||foot.planted,z:z*height,pitch});
  const shoulder={x:sign*.128+body.sway*.65,y:-.548+body.drop+b,z:body.lean+sign*body.shoulderTwist};
  const hip={x:sign*.073+body.sway,y:-.345+body.drop+b+sign*body.hipTilt*(1-seatMix),z:sign*body.hipTwist};
  const nominal={x:sign*.085,y:-up*(1-seatMix),z:z+(.16-z)*seatMix},override=seatMix>0?null:motion?.footOverrides?.[name];
  const ankle=reachableFoot(hip,override&&Number.isFinite(override.x)&&Number.isFinite(override.z)?{x:override.x,y:nominal.y,z:override.z}:nominal);
  feet[name]=Object.freeze({...feet[name],z:ankle.z*height});
  const knee=solveKnee(hip,ankle),arm=armChain(shoulder,z,walk,run,q);
  if(motion?.fishing&&name==='right'){
   const sway=Math.sin((Number(motion.fishTime)||0)*2)*.035;
   const a=.85+sway,b=1.55+sway;
   arm.elbow={x:shoulder.x,y:shoulder.y+Math.cos(a)*.142,z:shoulder.z+Math.sin(a)*.142};
   arm.hand={x:arm.elbow.x,y:arm.elbow.y+Math.cos(b)*.128,z:arm.elbow.z+Math.sin(b)*.128};
  }
  for(const [part,v] of Object.entries({Shoulder:shoulder,Elbow:arm.elbow,Hand:arm.hand,Hip:hip,Knee:knee,Foot:ankle})){
   worldJoints[name+part]=Object.freeze(v);joints[name+part]=project(v);
  }
 }
 const anchors=Object.freeze({
  head:joints.head,hair:point(body.sway*.45,-.776+body.drop,body.lean*.85),hat:point(body.sway*.45,-.880+body.drop,body.lean*.85),
  eyes:point(body.sway*.45,-.718+body.drop,.131+body.lean*.85),neck:joints.neck,top:point(body.sway*.8,-.465+body.drop,body.lean*.6),
  bottom:point(body.sway,-.25+body.drop),shoes:point(0,-.025,0,false),
  leftHand:joints.leftHand,rightHand:joints.rightHand,
  leftFoot:joints.leftFoot,rightFoot:joints.rightFoot
 });
 return Object.freeze({...p,frame:moving?Math.floor(cycle*8):0,phase:cycle,bob,anchors,joints:Object.freeze(joints),feet:Object.freeze(feet),
  worldJoints:Object.freeze(worldJoints),body:Object.freeze(body),strideDistance:4*stride*height,headRadius:height*.145,headScale:1,angle});
}
const api=Object.freeze({directions,direction,movement,pose,rig,advanceMotion,advanceFacing,footCycle,stanceFraction,gaitBob,solveKnee,bodyDynamics,armChain,reachableFoot,contactGeometry,state,legacyDirection,renderState,framesPerCycle:8});
if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPAvatarCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

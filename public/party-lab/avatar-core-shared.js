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
 const speeds={idle:0,walk:1.35,run:2.1};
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
 const phase=Number.isFinite(old.phase)?((old.phase%1)+1)%1:0;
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
function footCycle(q,stride,lift){
 q=((q%1)+1)%1;
 if(q<=.5)return {z:stride*(1-4*q),up:0,planted:true};
 const t=(q-.5)*2;
 return {z:stride*(-1-2*t+12*t*t-8*t*t*t),up:lift*Math.sin(Math.PI*t)**2,planted:false};
}
function rig(dir,mode,phase,height=1,motion=null){
 const p=pose(dir,mode,phase,height),angle=Number.isFinite(motion?.angle)?motion.angle:directions.indexOf(dir)*Math.PI/4;
 const sin=Math.sin(angle),cos=Math.cos(angle);
 const walk=motion?Math.max(0,Math.min(1,Number(motion.walk)||0)):(mode==='walk'?1:0);
 const run=motion?Math.max(0,Math.min(1-walk,Number(motion.run)||0)):(mode==='run'?1:0);
 const moving=walk+run>0;
 const cycle=moving?((phase%1)+1)%1:0;
 const stride=.095*walk+.155*run,lift=.045*walk+.085*run;
 const bob=moving?(1-Math.cos(cycle*Math.PI*4))*height*(.0045*walk+.009*run):0;
 const b=bob/height;
 // Orthographic yaw, fixed geometry. The ground plane is independent of body bob.
 const point=(x,y,z=0,body=true)=>Object.freeze({
  x:(cos*x-sin*z)*height,
  y:(y+(body?b:0)+(sin*x+cos*z)*.28)*height,
  depth:sin*x+cos*z
 });
 const joints={head:point(0,-.76),neck:point(0,-.57),pelvis:point(0,-.30)};
 const feet={};
 for(const [name,sign] of [['left',-1],['right',1]]){
  const q=(cycle+(sign===1?.5:0))%1;
  // Each foot spends half the cycle on the ground, then swings forward.
  const foot=footCycle(q,stride,lift),z=foot.z,up=foot.up;
  feet[name]=Object.freeze({lift:up*height,planted:!moving||foot.planted,z:z*height});
  joints[name+'Shoulder']=point(sign*.135,-.51);
  joints[name+'Elbow']=point(sign*.17,-.405,-z*.65);
  joints[name+'Hand']=point(sign*.16,-.32,-z*.95);
  joints[name+'Hip']=point(sign*.073,-.30);
  joints[name+'Knee']=point(sign*.076,-.16-up*.48,z*.52);
  joints[name+'Foot']=point(sign*.085,-up,z,false);
 }
 const anchors=Object.freeze({
  head:joints.head,hair:point(0,-.82),hat:point(0,-.965),
  eyes:point(0,-.737,.185),neck:joints.neck,top:point(0,-.465),
  bottom:point(0,-.25),shoes:point(0,-.025,0,false),
  leftHand:joints.leftHand,rightHand:joints.rightHand,
  leftFoot:joints.leftFoot,rightFoot:joints.rightFoot
 });
 return Object.freeze({...p,frame:moving?Math.floor(cycle*8):0,phase:cycle,bob,anchors,joints:Object.freeze(joints),feet:Object.freeze(feet),
  headRadius:height*.205,headScale:1,angle});
}
const api=Object.freeze({directions,direction,movement,pose,rig,advanceMotion,advanceFacing,footCycle,state,legacyDirection,renderState,framesPerCycle:8});
if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPAvatarCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

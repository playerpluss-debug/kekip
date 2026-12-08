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
function rig(dir,mode,phase,height=1){
 const p=pose(dir,mode,phase,height),angle=directions.indexOf(dir)*Math.PI/4;
 const sin=Math.sin(angle),cos=Math.cos(angle),moving=mode!=='idle';
 const cycle=moving?((phase%1)+1)%1:0;
 const stride=mode==='run'?.155:.095,lift=mode==='run'?.085:.045;
 const bob=moving?(1-Math.cos(cycle*Math.PI*4))*height*(mode==='run'?.009:.0045):0;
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
  const z=moving?Math.cos(q*2*Math.PI)*stride:0;
  const up=moving&&q>.5?Math.sin((q-.5)*2*Math.PI)*lift:0;
  feet[name]=Object.freeze({lift:up*height,planted:up<1e-8,z:z*height});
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
 return Object.freeze({...p,phase:cycle,bob,anchors,joints:Object.freeze(joints),feet:Object.freeze(feet),
  headRadius:height*.205,headScale:1,angle});
}
const api=Object.freeze({directions,direction,movement,pose,rig,state,legacyDirection,renderState,framesPerCycle:8});
if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPAvatarCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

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
 const forward={x:-Math.sin(angle),z:Math.cos(angle)};
 const right={x:Math.cos(angle),z:Math.sin(angle)};
 const moving=mode!=='idle',t=phase*2*Math.PI,step=moving?Math.sin(t)*(mode==='run'?.15:.085):0;
 const lift=moving?(mode==='run'?.075:.035):0;
 const b=p.bob/height;
 const point=(x,y,z=0)=>Object.freeze({x:(right.x*x+forward.x*z)*height,y:(y+b+(right.z*x+forward.z*z)*.28)*height,depth:right.z*x+forward.z*z});
 const joints={head:point(0,-.76),neck:point(0,-.57),pelvis:point(0,-.30)};
 for(const [name,sign] of [['left',-1],['right',1]]){
  const stride=step*sign,up=Math.max(0,Math.cos(t)*sign)*lift;
  joints[name+'Shoulder']=point(sign*.14,-.51);
  joints[name+'Elbow']=point(sign*.17,-.40,-stride*.65);
  joints[name+'Hand']=point(sign*.16,-.30,-stride);
  joints[name+'Hip']=point(sign*.075,-.30);
  joints[name+'Knee']=point(sign*.078,-.16-up*.45,stride*.55);
  joints[name+'Foot']=point(sign*.085,-b-up,stride);
 }
 return Object.freeze({...p,joints:Object.freeze(joints),headRadius:height*.205,angle});
}
const api=Object.freeze({directions,direction,movement,pose,rig,state,legacyDirection,renderState,framesPerCycle:8});
if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPAvatarCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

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
const api=Object.freeze({directions,direction,movement,pose,state,legacyDirection,renderState,framesPerCycle:8});
if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPAvatarCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

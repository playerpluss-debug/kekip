// Engine-independent motion state and deterministic poses; usable by city and future games.
export const MOTION_VERSION=1;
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
export function neutralPose(){return {joints:empty(),root:[0,0,0]};}
export function mixPose(a,b,weight){
 const t=smooth(weight),joints=empty();for(const k of JOINTS)for(let i=0;i<3;i++)joints[k][i]=a.joints[k][i]+(b.joints[k][i]-a.joints[k][i])*t;
 return {joints,root:a.root.map((v,i)=>v+(b.root[i]-v)*t)};
}
export function createMotionController({blendTime=.25}={}){
 let time=0,mode='neutral',elapsed=0,from=neutralPose(),current=neutralPose(),duration=Math.max(.001,Number(blendTime)||.25);
 function setMode(next){if(!['neutral','idle'].includes(next))throw new RangeError('Unknown motion '+next);if(next===mode)return;from=current;mode=next;elapsed=0;}
 function update(dt){dt=Number.isFinite(dt)?clamp(dt,0,.1):0;time+=dt;elapsed+=dt;const target=mode==='idle'?idlePose(time):neutralPose();current=mixPose(from,target,elapsed/duration);return current;}
 return Object.freeze({setMode,update,get mode(){return mode;},get pose(){return current;},get time(){return time;}});
}

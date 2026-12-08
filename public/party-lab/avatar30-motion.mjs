// Engine-independent motion state and deterministic poses; usable by city and future games.
export const MOTION_VERSION=3;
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
export function walkFoot(phase){
 const q=((phase%1)+1)%1,d=WALK.stance,L=WALK.stride;
 if(q<d)return {z:L*(.5-q/d),lift:0,planted:true};
 const t=(q-d)/(1-d),k=t*t*(3-2*t);
 return {z:L*(k-.5),lift:WALK.lift*Math.sin(Math.PI*t)**2,planted:false};
}
export function solveLeg(y,z){
 const {upper:a,lower:b,ankleZ:offset}=WALK;
 // Foot bone has a fixed forward offset. Fold it into the second segment.
 const B=Math.hypot(b,offset),phi=Math.atan2(offset,b),r=clamp(Math.hypot(y,z),.08,a+B-.0001);
 const knee=Math.acos(clamp((r*r-a*a-B*B)/(2*a*B),-1,1));
 const hip=Math.atan2(z,y)+Math.atan2(B*Math.sin(knee),a+B*Math.cos(knee));
 return {hip,knee:phi-knee,ankle:-(hip+phi-knee)};
}
export function walkPose(time=0){
 const phase=(Number.isFinite(time)?time:0)/WALK.cycle,a=phase*tau;
 const joints=empty(),height=.659+.008*Math.cos(2*a);
 const contacts={};
 for(const side of ['left','right']){
  const sign=side==='left'?1:-1,q=phase+(sign===1?0:.5),f=walkFoot(q),leg=solveLeg(height-f.lift,f.z+WALK.ankleZ);
  joints[side+'_hip']=[leg.hip,0,0];joints[side+'_knee']=[leg.knee,0,0];joints[side+'_foot']=[leg.ankle,0,0];
  joints[side+'_shoulder']=[sign*.27*Math.cos(a),0,sign*.018];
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
 if(q<d)return {z:L*(.5-q/d),lift:0,planted:true};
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
  joints[side+'_shoulder']=[sign*.52*Math.cos(a),0,sign*.035];
  joints[side+'_elbow']=[-.95-.20*(1-sign*Math.cos(a)),0,0];
  joints[side+'_hand']=[sign*.04*Math.sin(a),0,0];contacts[side]={...f,lift:f.lift+rise};
 }
 joints.spine=[-.10,0,0];joints.chest=[-.055,.085*Math.cos(a),.025*Math.sin(a)];
 joints.neck=[.08,-.035*Math.cos(a),-.015*Math.sin(a)];joints.head=[.04,-.025*Math.cos(a),0];
 return {joints,root:[0,base+rise-WALK.upper-WALK.lower,0],contacts};
}
export function neutralPose(){return {joints:empty(),root:[0,0,0]};}
export function mixPose(a,b,weight){
 const t=smooth(weight),joints=empty();for(const k of JOINTS)for(let i=0;i<3;i++)joints[k][i]=a.joints[k][i]+(b.joints[k][i]-a.joints[k][i])*t;
 if(t===1)return b;if(t===0)return a;return {joints,root:a.root.map((v,i)=>v+(b.root[i]-v)*t)};
}
export function createMotionController({blendTime=.25}={}){
 let time=0,mode='neutral',elapsed=0,from=neutralPose(),current=neutralPose(),duration=Math.max(.001,Number(blendTime)||.25);
 function setMode(next){if(!['neutral','idle','walk','run'].includes(next))throw new RangeError('Unknown motion '+next);if(next===mode)return;from=current;mode=next;elapsed=0;}
 function update(dt){dt=Number.isFinite(dt)?clamp(dt,0,.1):0;time+=dt;elapsed+=dt;const target=mode==='idle'?idlePose(time):mode==='walk'?walkPose(time):mode==='run'?runPose(time):neutralPose();current=mixPose(from,target,elapsed/duration);return current;}
 return Object.freeze({setMode,update,get mode(){return mode;},get pose(){return current;},get time(){return time;}});
}

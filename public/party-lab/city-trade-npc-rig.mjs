/* Shared, bounded NPC pose rig. Frames are baked once; no per-frame WebGL. */
export const NPC_POSE_COUNTS=Object.freeze({idle:4,greet:8,work:12});
export function attachTradeNpcRig(T,p,{kind,arms,prop,blink}){
 const right=arms[1],left=arms[0];
 if(!left||!right)throw Error('Missing NPC shoulder joints');
 const set=(arm,x,z)=>{arm.rotation.x=x;arm.rotation.z=z;};
 const reset=()=>{set(left,0,0);set(right,0,0);if(prop)prop.visible=false;blink?.(false);};
 p.userData.pose=(type,index=0)=>{
  reset();
  const n=NPC_POSE_COUNTS[type];if(!n)return;
  const t=Math.max(0,Math.min(n-1,index))/(n-1),ease=Math.sin(Math.PI*t);
  if(type==='idle'){const b=.035*Math.sin(t*Math.PI*2);set(left,b,-b);set(right,-b,b);return;}
  if(type==='greet'){set(right,-.65*ease,1.9*ease+.23*ease*Math.sin(t*6*Math.PI));set(left,-.12*ease,-.10*ease);return;}
  if(prop)prop.visible=ease>.18;
  if(kind==='butcher'){
   const stroke=(1-Math.cos(t*Math.PI*6))/2;
   set(right,-(.42+.83*stroke)*ease,.30*ease);set(left,-.73*ease,-.22*ease);
  }else if(kind==='grocery'){
   set(left,-1.05*ease,-.48*ease);set(right,-(.65+.36*Math.sin(t*2*Math.PI))*ease,.48*ease);
  }else{
   set(left,-1.22*ease,-.37*ease);set(right,-1.22*ease,.37*ease);
  }
 };
 p.userData.pose('idle',0);
 return p;
}

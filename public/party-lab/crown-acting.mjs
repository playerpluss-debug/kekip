// Additive accents on the common avatar skeleton. Restore in reverse layer
// order before sampling the mixer, including when a hall borrows a pawn.
export function acting(T,model){
 const joints=new Map(),changed=[];
 for(const name of ['neck','chest','spine','hip_R','knee_R','ankle_R','shoulder_L','shoulder_R','elbow_L','elbow_R']){
  const bone=model.getObjectByName(name);
  if(bone?.isBone)joints.set(name,{bone,base:new T.Quaternion()});
 }
 let weight=0;
 function pose(name,x,y=0,z=0){
  const joint=joints.get(name);if(!joint)return;
  const {base,bone}=joint;
  base.copy(bone.quaternion);changed.push(joint);
  if(x)bone.rotateX(weight*x);
  if(y)bone.rotateY(weight*y);
  if(z)bone.rotateZ(weight*z);
 }
 function restore(){
  while(changed.length){const {bone,base}=changed.pop();bone.quaternion.copy(base)}
 }
 function apply(c){
  if(!c?.action||!(c.force>0))return;
  weight=Math.min(1,c.force);
  switch(c.action){
   case 'kick':{
    const snap=c.snap??1;
    pose('hip_R',-1.28-.25*snap,.13,.11);pose('knee_R',1.32-1.19*snap);pose('ankle_R',-.2);
    pose('chest',-.22,-.48,.13);pose('shoulder_L',-.56,0,.62);pose('elbow_L',-.53);break;
   }
   case 'punch':case 'throw':
    pose('chest',.14,c.action==='throw'?-.54:.5);pose('shoulder_L',-.53,0,.22);pose('elbow_L',-1);pose('neck',-.1,.2);break;
   case 'push':
    pose('chest',.23);pose('shoulder_L',-1.18,0,.22);pose('elbow_L',-.25);break;
   case 'tumble':case 'shock':
    pose('neck',-.3,0,.23);pose('spine',-.22);pose('hip_R',-.61);pose('knee_R',.84);
    pose('shoulder_L',-.53,0,.88);pose('shoulder_R',-.26,0,-.84);break;
   case 'stun':
    pose('neck',.37,0,.3*Math.sin(c.spin));pose('chest',.35,.23*Math.cos(c.spin));break;
   case 'sad':
    pose('neck',.46);pose('spine',.26);pose('shoulder_L',.12);pose('shoulder_R',.12);break;
   case 'salute':
    pose('neck',-.19);pose('chest',-.14);pose('shoulder_L',-.45,0,.56);pose('shoulder_R',-.45,0,-.56);break;
  }
 }
 return {apply,restore};
}
export function cardAction(id,u,recipient,blocked){
 if(!(u>0&&u<1))return null;
 if(recipient){
  if(blocked)return null;
  if(u<.62)return {action:'shock',force:.55*Math.max(0,Math.sin(Math.PI*(u-.39)/.23))*(u>.39)};
  const v=(u-.62)/.38;
  return v<.55?{action:'tumble',force:Math.sin(Math.PI*v/.55)}:
   {action:'stun',spin:v*12,force:.76*Math.sin(Math.PI*(v-.55)/.45)};
 }
 const force=Math.sin(Math.PI*Math.min(1,u/.83))**2;
 if(id===16)return {action:'kick',force,snap:Math.max(0,Math.min(1,(u-.22)/.17))};
 if(id===13||id===14)return {action:'punch',force};
 if([2,5,8,10,11].includes(id))return {action:'throw',force};
 return {action:'salute',force:force*.65};
}

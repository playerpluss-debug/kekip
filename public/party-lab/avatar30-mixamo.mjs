// Experimental Mixamo FBX walking retargeter. Files remain local to the browser.
// Uses animated segment directions rather than copying Euler angles across rigs.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {FBXLoader} from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/FBXLoader.js';
const pairs=[['pelvis','Hips','Spine'],['spine','Spine','Spine1'],['chest','Spine2','Neck'],['neck','Neck','Head'],['head','Head','HeadTop_End']];
for(const [side,prefix] of [['left','Left'],['right','Right']]){
 pairs.push([side+'_shoulder',prefix+'Arm',prefix+'ForeArm'],[side+'_elbow',prefix+'ForeArm',prefix+'Hand'],[side+'_hand',prefix+'Hand',prefix+'HandMiddle1'],[side+'_hip',prefix+'UpLeg',prefix+'Leg'],[side+'_knee',prefix+'Leg',prefix+'Foot'],[side+'_foot',prefix+'Foot',prefix+'ToeBase']);
}
const norm=n=>n.replace(/^.*[:|]/,'').replace(/^mixamorig\d*/i,'');
const dir=(a,b)=>b.getWorldPosition(new T.Vector3()).sub(a.getWorldPosition(new T.Vector3())).normalize();
const qWorld=o=>o.getWorldQuaternion(new T.Quaternion());
export function createMixamoWalking(buffer,rigs){
 return createMixamoSource(new FBXLoader().parse(buffer,''),rigs);
}
// Separate parsed-source entry point for deterministic browser QA.
export function createMixamoSource(source,rigs){
 const clip=source.animations[0];if(!clip||!Number.isFinite(clip.duration)||clip.duration<=0)throw Error('FBX animasyon klibi bulunamadı.');
 const map=new Map();source.traverse(o=>{if(o.isBone)map.set(norm(o.name),o);});
 const hips=map.get('Hips'),l=map.get('LeftUpLeg'),r=map.get('RightUpLeg'),sp=map.get('Spine');
 if(!hips||!l||!r||!sp)throw Error('Mixamo kalça iskeleti eksik.');
 source.updateMatrixWorld(true);
 // Source left/right and up establish a canonical anatomical frame; target
 // rig defines its own handed frame. No hard-coded FBX Euler axis assumption.
 function basis(left,right,up,forward){
  const x=right.clone().sub(left).normalize(),y=up.clone().addScaledVector(x,-up.dot(x)).normalize();
  const z=new T.Vector3().crossVectors(x,y).normalize();
  if(z.lengthSq()<.9||Math.abs(z.dot(forward))<.1)throw Error('Geçersiz iskelet eksenleri.');
  if(z.dot(forward)<0)z.negate();
  return {x,y,z};
 }
 // Mixamo and KEKIP can disagree on the handedness of anatomical side
 // labels. Determine forward from the actual toes, allowing a reflection.
 const leftFoot=map.get('LeftFoot'),rightFoot=map.get('RightFoot'),leftToe=map.get('LeftToeBase'),rightToe=map.get('RightToeBase');
 if(!leftFoot||!rightFoot||!leftToe||!rightToe)throw Error('Mixamo ayak kemikleri eksik.');
 const srcForward=dir(leftFoot,leftToe).add(dir(rightFoot,rightToe)).normalize();
 const srcBasis=basis(l.getWorldPosition(new T.Vector3()),r.getWorldPosition(new T.Vector3()),dir(hips,sp),srcForward);
 const missing=pairs.filter(([,a,b])=>!map.has(a)||!map.has(b)).map(([,a])=>a);
 const required=pairs.filter(([n])=>!n.endsWith('_hand')&&n!=='head');if(required.some(([,a,b])=>!map.has(a)||!map.has(b)))throw Error('Gerekli Mixamo kemikleri eksik: '+missing.join(', '));
 const mixer=new T.AnimationMixer(source);mixer.clipAction(clip).play();
 const targets=rigs.map(rig=>{
  const bones=new Map(rig.bones.map(b=>[b.name,b]));rig.avatar.updateMatrixWorld(true);
  const p=bones.get('pelvis'),s=bones.get('spine');
  const targetBasis=basis(bones.get('left_hip').getWorldPosition(new T.Vector3()),bones.get('right_hip').getWorldPosition(new T.Vector3()),dir(p,s),new T.Vector3(0,0,1).applyQuaternion(qWorld(rig.avatar)));
  const transform=v=>new T.Vector3().addScaledVector(targetBasis.x,v.dot(srcBasis.x)).addScaledVector(targetBasis.y,v.dot(srcBasis.y)).addScaledVector(targetBasis.z,v.dot(srcBasis.z)).normalize();
  const feet=[bones.get('left_foot'),bones.get('right_foot')];
  const ground=()=>Math.min(...feet.map(b=>b.getWorldPosition(new T.Vector3()).y));
  const floor=ground();
  const rest=rig.bones.map(b=>({b,q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone()}));
  const links=pairs.flatMap(([name,a,b])=>{
   const bone=bones.get(name),sa=map.get(a),sb=map.get(b);if(!bone||!sa||!sb)return [];
   // Target bone segment follows its actual child. Feet and hands use their
   // local forward and down axes, as they lack equivalent toe/middle bones.
   const next=name==='pelvis'?'spine':name==='spine'?'chest':name==='chest'?'neck':name==='neck'?'head':name.endsWith('_shoulder')?name.replace('_shoulder','_elbow'):name.endsWith('_elbow')?name.replace('_elbow','_hand'):name.endsWith('_hip')?name.replace('_hip','_knee'):name.endsWith('_knee')?name.replace('_knee','_foot'):null;
   const child=next&&bones.get(next);
   const axis=child?dir(bone,child).applyQuaternion(qWorld(bone).invert()):new T.Vector3(0,name.endsWith('_hand')?-1:name==='head'?1:0,name.endsWith('_foot')?1:0);
   return [{bone,sa,sb,axis,sourceRest:transform(dir(sa,sb)),restWorld:qWorld(bone),restQ:bone.quaternion.clone()}];
  });
  return {rig,transform,rest,links,ground,floor};
 });
 function sample(seconds){
  const t=((seconds%clip.duration)+clip.duration)%clip.duration;mixer.setTime(t);source.updateMatrixWorld(true);
  for(const {rig,transform,rest,links,ground,floor} of targets){
   for(const {b,q,p,s} of rest){b.quaternion.copy(q);b.position.copy(p);b.scale.copy(s);}
   rig.avatar.updateMatrixWorld(true);
   for(const {bone,sa,sb,axis,sourceRest,restWorld} of links){
    let goal=transform(dir(sa,sb));
    // Preserve the chibi head's neutral axis rather than forcing the
    // elongated source skull geometry onto our approved head.
    if(bone.name==='head'||bone.name.endsWith('_foot')){
     // Source ankle-to-toe vectors slope downward in the FBX bind pose.
     // Transfer their angular change, not that inherent toe slope.
     goal=axis.clone().applyQuaternion(restWorld).applyQuaternion(new T.Quaternion().setFromUnitVectors(sourceRest,goal));
    }
    const current=axis.clone().applyQuaternion(qWorld(bone));
    if(current.lengthSq()<.9||goal.lengthSq()<.9)continue;
    const desired=new T.Quaternion().setFromUnitVectors(current.normalize(),goal.normalize()).multiply(qWorld(bone));
    const parent=qWorld(bone.parent).invert();bone.quaternion.copy(parent.multiply(desired)).normalize();
    bone.updateWorldMatrix(false,true);
   }
   // In-place walking: use the lowest ankle as a vertical reference.
   // Sole contact and horizontal locking require subsequent visual QA.
   const root=rig.root,world=root.getWorldPosition(new T.Vector3());world.y+=floor-ground();root.position.copy(root.parent.worldToLocal(world));rig.avatar.updateMatrixWorld(true);
  }
 }
 return {duration:clip.duration,bones:map.size,tracks:clip.tracks.length,missing,sample,dispose(){mixer.stopAllAction();mixer.uncacheRoot(source);source.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of [].concat(o.material))m.dispose();});}};
}

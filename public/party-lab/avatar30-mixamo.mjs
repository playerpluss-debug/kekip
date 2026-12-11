// Experimental Mixamo FBX walking retargeter. Files remain local to the browser.
// Uses animated segment directions rather than copying Euler angles across rigs.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const pairs=[['pelvis','Hips','Spine'],['spine','Spine','Spine1'],['chest','Spine2','Neck'],['neck','Neck','Head'],['head','Head','HeadTop_End']];
for(const [side,prefix] of [['left','Left'],['right','Right']]){
 pairs.push([side+'_shoulder',prefix+'Arm',prefix+'ForeArm'],[side+'_elbow',prefix+'ForeArm',prefix+'Hand'],[side+'_hand',prefix+'Hand',prefix+'HandMiddle1'],[side+'_hip',prefix+'UpLeg',prefix+'Leg'],[side+'_knee',prefix+'Leg',prefix+'Foot'],[side+'_foot',prefix+'Foot',prefix+'ToeBase']);
}
const norm=n=>n.replace(/^.*[:|]/,'').replace(/^mixamorig\d*/i,'');
const dir=(a,b)=>b.getWorldPosition(new T.Vector3()).sub(a.getWorldPosition(new T.Vector3())).normalize();
const qWorld=o=>o.getWorldQuaternion(new T.Quaternion());
 function basis(left,right,up,forward){
  const x=right.clone().sub(left).normalize(),y=up.clone().addScaledVector(x,-up.dot(x)).normalize();
  const z=new T.Vector3().crossVectors(x,y).normalize();
  if(z.lengthSq()<.9||Math.abs(z.dot(forward))<.1)throw Error('Geçersiz iskelet eksenleri.');
  if(z.dot(forward)<0)z.negate();
  return {x,y,z};
 }

export async function createMixamoWalking(buffer,rigs){
 const {FBXLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/FBXLoader.js');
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
 // Mixamo and KEKIP can disagree on the handedness of anatomical side
 // labels. Determine forward from the actual toes, allowing a reflection.
 const leftFoot=map.get('LeftFoot'),rightFoot=map.get('RightFoot'),leftToe=map.get('LeftToeBase'),rightToe=map.get('RightToeBase');
 if(!leftFoot||!rightFoot||!leftToe||!rightToe)throw Error('Mixamo ayak kemikleri eksik.');
 const srcForward=dir(leftFoot,leftToe).add(dir(rightFoot,rightToe)).normalize();
 const srcBasis=basis(l.getWorldPosition(new T.Vector3()),r.getWorldPosition(new T.Vector3()),dir(hips,sp),srcForward);
 const missing=pairs.filter(([,a,b])=>!map.has(a)||!map.has(b)).map(([,a])=>a);
 const required=pairs.filter(([n])=>!n.endsWith('_hand')&&n!=='head');if(required.some(([,a,b])=>!map.has(a)||!map.has(b)))throw Error('Gerekli Mixamo kemikleri eksik: '+missing.join(', '));
 const mixer=new T.AnimationMixer(source);mixer.clipAction(clip).play();
 const available=pairs.filter(([,a,b])=>map.has(a)&&map.has(b));
 const canonical=(a,b)=>{const v=dir(map.get(a),map.get(b));return new T.Vector3(v.dot(srcBasis.x),v.dot(srcBasis.y),v.dot(srcBasis.z));};
 const restDirections=new Map(available.map(([name,a,b])=>[name,canonical(a,b)]));
 return createDirectionRetargeter(rigs,{
  duration:clip.duration,bones:map.size,tracks:clip.tracks.length,missing,
  restDirections,frame(t){mixer.setTime(t);source.updateMatrixWorld(true);return new Map(available.map(([name,a,b])=>[name,canonical(a,b)]));},
  dispose(){mixer.stopAllAction();mixer.uncacheRoot(source);source.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of [].concat(o.material))m.dispose();});}
 });
}
export function createDirectionRetargeter(rigs,source){
 const targets=rigs.map(rig=>{
  const bones=new Map(rig.bones.map(b=>[b.name,b]));rig.avatar.updateMatrixWorld(true);
  const p=bones.get('pelvis'),s=bones.get('spine');
  const targetBasis=basis(bones.get('left_hip').getWorldPosition(new T.Vector3()),bones.get('right_hip').getWorldPosition(new T.Vector3()),dir(p,s),new T.Vector3(0,0,1).applyQuaternion(qWorld(rig.avatar)));
  // Keep the target basis in avatar-local orientation so changing city yaw
  // does not turn the limbs back toward the initial inspection camera.
  const initialInverse=qWorld(rig.avatar).invert();
  const localBasis={x:targetBasis.x.clone().applyQuaternion(initialInverse),y:targetBasis.y.clone().applyQuaternion(initialInverse),z:targetBasis.z.clone().applyQuaternion(initialInverse)};
  const transform=v=>new T.Vector3().addScaledVector(localBasis.x,v.x).addScaledVector(localBasis.y,v.y).addScaledVector(localBasis.z,v.z).normalize();
  const feet=[bones.get('left_foot'),bones.get('right_foot')];
  const ground=()=>source.soleContact&&rig.soleGroundY?rig.soleGroundY():Math.min(...feet.map(b=>b.getWorldPosition(new T.Vector3()).y));
  const floor=ground()-rig.avatar.getWorldPosition(new T.Vector3()).y;
  const rest=rig.bones.map(b=>({b,q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone()}));
  const links=pairs.flatMap(([name,a,b])=>{
   const bone=bones.get(name),sourceRest=source.restDirections.get(name);if(!bone||!sourceRest)return [];
   // Target bone segment follows its actual child. Feet and hands use their
   // local forward and down axes, as they lack equivalent toe/middle bones.
   const next=name==='pelvis'?'spine':name==='spine'?'chest':name==='chest'?'neck':name==='neck'?'head':name.endsWith('_shoulder')?name.replace('_shoulder','_elbow'):name.endsWith('_elbow')?name.replace('_elbow','_hand'):name.endsWith('_hip')?name.replace('_hip','_knee'):name.endsWith('_knee')?name.replace('_knee','_foot'):null;
   const child=next&&bones.get(next);
   const axis=child?dir(bone,child).applyQuaternion(qWorld(bone).invert()):new T.Vector3(0,name.endsWith('_hand')?-1:name==='head'?1:0,name.endsWith('_foot')?1:0);
   return [{bone,axis,sourceRest:transform(sourceRest),restWorld:initialInverse.clone().multiply(qWorld(bone))}];
  });
  const hipHeight=p.getWorldPosition(new T.Vector3()).y-rig.avatar.getWorldPosition(new T.Vector3()).y-floor;
  return {rig,transform,rest,links,ground,floor,feet,hipHeight,forward:localBasis.z,profile:null};
 });
 function sampleRaw(seconds){
  const t=source.loop===false?T.MathUtils.clamp(seconds,0,source.duration):((seconds%source.duration)+source.duration)%source.duration,frame=source.frame(t);
  for(const {rig,transform,rest,links,ground,floor,hipHeight} of targets){
   for(const {b,q,p,s} of rest){b.quaternion.copy(q);b.position.copy(p);b.scale.copy(s);}
   rig.avatar.updateWorldMatrix(true,true);
   const orientation=qWorld(rig.avatar);
   for(const {bone,axis,sourceRest,restWorld} of links){
    const v=frame.get(bone.name);if(!v)continue;let goal=transform(v);
    // Preserve the chibi head's neutral axis rather than forcing the
    // elongated source skull geometry onto our approved head.
    if(bone.name==='head'||bone.name.endsWith('_foot')){
     // Source ankle-to-toe vectors slope downward in the FBX bind pose.
     // Transfer their angular change, not that inherent toe slope.
     goal=axis.clone().applyQuaternion(restWorld).applyQuaternion(new T.Quaternion().setFromUnitVectors(sourceRest,goal));
    }
    goal.applyQuaternion(orientation);
    const current=axis.clone().applyQuaternion(qWorld(bone));
    if(current.lengthSq()<.9||goal.lengthSq()<.9)continue;
    const desired=new T.Quaternion().setFromUnitVectors(current.normalize(),goal.normalize()).multiply(qWorld(bone));
    const parent=qWorld(bone.parent).invert();bone.quaternion.copy(parent.multiply(desired)).normalize();
    bone.updateWorldMatrix(false,true);
   }
   // Embedded walking uses the actual sole support; legacy parsed-source
   // mode retains ankle reference. Horizontal locking remains separate.
   const root=rig.root,world=root.getWorldPosition(new T.Vector3());const lift=source.flightLift?source.flightLift(t)*hipHeight:0;world.y+=floor+rig.avatar.getWorldPosition(new T.Vector3()).y-ground()+lift;root.position.copy(root.parent.worldToLocal(world));rig.avatar.updateMatrixWorld(true);
  }
 }
 // Calibrate a constant ground speed from stance-foot velocity, then use
 // a bounded periodic pelvis correction to reduce residual forward slip.
 // This is a visual gait adjustment; never change the game's world position.
 const steps=62,dt=source.duration/steps;
 if(source.soleContact&&targets.every(t=>typeof t.rig.soleSupportHeights==='function')){
  const frames=targets.map(()=>[]);
  for(let i=0;i<=steps;i++){
   sampleRaw(i*dt);
   targets.forEach((target,j)=>{
    const heights=target.rig.soleSupportHeights();
    frames[j].push({heights:[heights.left,heights.right],z:target.feet.map(b=>b.getWorldPosition(new T.Vector3()).dot(target.forward.clone().applyQuaternion(qWorld(target.rig.avatar))))});
   });
  }
  targets.forEach((target,j)=>{
   const f=frames[j],velocities=[];
   for(let i=0;i<steps;i++){
    const a=f[i],b=f[i+1],h=a.heights.map((v,k)=>(v+b.heights[k])*.5),low=Math.min(...h);
    // The original clip supplies source toe-contact confidence. Retargeted
    // chibi shoe heights alone can misidentify the swing foot as support.
    const w=source.contactWeights?source.contactWeights((i+.5)*dt):h.map(v=>Math.exp(-Math.max(0,v-low)/.012));
    const v=-a.z.reduce((sum,z,k)=>sum+w[k]*(b.z[k]-z),0)/(dt*(w[0]+w[1]));
    velocities.push(v);
   }
   // Circular smoothing limits abrupt stance changes in double support.
   const smooth=velocities.map((_,i)=>(velocities[(i+steps-1)%steps]+2*velocities[i]+velocities[(i+1)%steps])/4);
   const speed=smooth.reduce((a,b)=>a+b,0)/steps;
   if(!Number.isFinite(speed)||speed<=0||speed>3)return;
   const offsets=[0];for(const v of smooth)offsets.push(offsets.at(-1)+(v-speed)*dt);
   const mean=offsets.slice(0,steps).reduce((a,b)=>a+b,0)/steps;
   const peak=Math.max(...offsets.map(v=>Math.abs(v-mean)));
   const strength=Math.min(1,.055/Math.max(peak,1e-6));
   target.profile={speed,offsets:offsets.map(v=>(v-mean)*strength),strength};
  });
 }
 function sample(seconds){
  sampleRaw(seconds);
  const phase=((seconds%source.duration)+source.duration)%source.duration/source.duration*steps;
  const i=Math.floor(phase),u=phase-i;
  for(const target of targets){
   const p=target.profile;if(!p||source.slipCorrection===false)continue;
   const correction=T.MathUtils.lerp(p.offsets[i],p.offsets[Math.min(steps,i+1)],u);
   const root=target.rig.root,world=root.getWorldPosition(new T.Vector3()).addScaledVector(target.forward.clone().applyQuaternion(qWorld(target.rig.avatar)),correction);
   root.position.copy(root.parent.worldToLocal(world));target.rig.avatar.updateMatrixWorld(true);
  }
 }
 sample(0);
 return {duration:source.duration,bones:source.bones,tracks:source.tracks,missing:source.missing,sample,
  contactWeights(seconds){return source.contactWeights?.(seconds)??null;},gaitProfiles:targets.map(t=>({character:t.rig.character,modelSpeed:t.profile?.speed??null,correctionRange:t.profile?Math.max(...t.profile.offsets)-Math.min(...t.profile.offsets):0,strength:t.profile?.strength??0})),
  dispose:()=>source.dispose()};
}

// Walking.fbx supplied for KEKIP: bind directions + 32 actual animation frames,
// 17 segments, signed 8-bit normalized coordinates. FBX pre-rotations applied
// during extraction, root translation intentionally excluded. Game-specific
// direction samples, not a redistributable FBX skeleton or original asset.
const walkingData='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';
// Toe-base height samples (cm, rounded to 0.1) from the supplied FBX
// world-space hierarchy with animated Hips translation and pre-rotation.
// These are game-specific contact metadata, not target foot positions.
const sourceToeHeights=[
 [8.4,6.1,4.7,4.9,6.3,8.9,11.5,11.7,8.5,4.3,.3,0,0,0,0,.1,.1,0,.1,.1,0,0,.2,.7,1.9,6.1,10.2,14.3,15.6,13.8,10.9,8.4],
 [0,.1,0,0,0,.1,.3,.8,1.9,3.5,6.3,9.6,11.5,11.4,9.7,7.5,5.3,3.8,3.7,5.7,9.5,13,13.6,10.8,6.4,2.4,.2,.1,.1,0,0,0]
];
function walkingContactWeights(t){
 const f=((t*30%31)+31)%31,i=Math.floor(f),u=f-i;
 const heights=sourceToeHeights.map(h=>T.MathUtils.lerp(h[i],h[i+1],u));
 const low=Math.min(...heights);
 return heights.map(h=>Math.exp(-(h-low)/2));
}
export function createEmbeddedWalking(rigs,{slipCorrection=true}={}){
 const data=Int8Array.from(atob(walkingData),c=>c.charCodeAt(0));
 if(data.length!==33*17*3)throw Error('Invalid Walking direction data');
 const duration=31/30,vector=(f,i)=>new T.Vector3().fromArray(data,(f*17+i)*3).normalize();
 const restDirections=new Map(pairs.map(([name],i)=>[name,vector(0,i)]));
 return createDirectionRetargeter(rigs,{duration,bones:65,tracks:159,missing:[],restDirections,soleContact:true,slipCorrection,contactWeights:walkingContactWeights,
  frame(t){const f=T.MathUtils.clamp(t*30,0,31),a=Math.floor(f),b=Math.min(31,a+1);return new Map(pairs.map(([name],i)=>[name,vector(a+1,i).lerp(vector(b+1,i),f-a).normalize()]));},
  dispose(){}
 });
}

// One-shot jump overlay for the approved original GLB rigs. No world movement.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createEmbeddedJump,createJumpSource,JUMP_SOURCES} from './avatar30-mixamo-jump.mjs?v=2';
import {createLocomotionGroundProbe} from './gece-walk-sole.mjs?v=2';
import {JUMP} from './avatar30-motion.mjs?v=181';
const aliases={root:'root',pelvis:'pelvis',spine:'spine',chest:'chest',neck:'neck',head:'head'};
for(const [side,suffix] of [['left','L'],['right','R']])for(const [joint,name] of Object.entries({shoulder:'shoulder',elbow:'elbow',hand:'wrist',hip:'hip',knee:'knee',foot:'ankle'}))aliases[side+'_'+joint]=name+'_'+suffix;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Compress the long source crouch/recovery into the existing city action clock.
export function cityJumpSourceTime(kind,time){
 const t=clamp(time,0,JUMP.duration);
 const marks=kind==='runJump'?[0,.067,.60,.90]:[0,.7333333333,1.40,2.60];
 const clock=[0,JUMP.prepare,JUMP.prepare+JUMP.air,JUMP.duration];
 const i=t<clock[1]?0:t<clock[2]?1:2;
 return T.MathUtils.lerp(marks[i],marks[i+1],(t-clock[i])/(clock[i+1]-clock[i]));
}
// The standing Mixamo jump has a deep human-scale crouch. Short chibi
// limbs and large heads need shallower compression, especially on landing.
// Preserve airborne poses and leave the approved running jump untouched.
export function standingJumpCompression(kind,hipRise,lift){
 if(kind!=='jump')return 0;
 const dip=clamp((-hipRise-.025)/.38,0,1),ground=1-clamp(lift/.09,0,1);
 return .65*dip*dip*(3-2*dip)*ground;
}
export function createCityJumping(actor){
 const original=actor.model.getObjectByName('root'),expected=actor.character==='gece'?42:20;
 if(!original?.isBone)throw Error('Jump root missing');
 actor.avatar.updateWorldMatrix(true,true);
 const avatar=new T.Group(),normalization=new T.Group();avatar.add(normalization);
 actor.avatar.matrixWorld.clone().invert().multiply(original.parent.matrixWorld).decompose(normalization.position,normalization.quaternion,normalization.scale);
 const bones=[],byName=new Map(),reverse=new Map(Object.entries(aliases).map(([a,b])=>[b,a]));
 function clone(src,parent){const b=new T.Bone();b.name=reverse.get(src.name)??src.name;b.position.copy(src.position);b.quaternion.copy(src.quaternion);b.scale.copy(src.scale);parent.add(b);bones.push(b);byName.set(src.name,b);for(const child of src.children)if(child.isBone)clone(child,b);return b;}
 const root=clone(original,normalization);
 if(bones.length!==expected||Object.values(aliases).some(n=>!byName.has(n)))throw Error('Unexpected jump skeleton');
 const targets=Object.values(aliases).filter(n=>n!=='root').map(name=>({b:actor.model.getObjectByName(name),src:byName.get(name),name}));
 const bind=bones.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}));
 const originalRoot=original.position.clone(),parentScale=original.parent.getWorldScale(new T.Vector3()).y;
 if(!Number.isFinite(parentScale)||parentScale<=0||targets.some(t=>!t.b?.isBone))throw Error('Invalid jump rig');
 const restHead=byName.get('head').quaternion.clone(),restNeck=byName.get('neck').quaternion.clone();
 const torsoNames=['pelvis','spine','chest'],legNames=['hip_L','knee_L','ankle_L','hip_R','knee_R','ankle_R'];
 const bindQ=new Map([...byName].map(([name,b])=>[name,b.quaternion.clone()]));
 avatar.updateMatrixWorld(true);
 const spine=byName.get('spine'),head=byName.get('head');
 const relativeQ=(node)=>root.getWorldQuaternion(new T.Quaternion()).invert().multiply(node.getWorldQuaternion(new T.Quaternion()));
 const uprightSpine=relativeQ(spine),uprightHead=relativeQ(head);
 function limitWorldTilt(node,rest,maxAngle){
  avatar.updateMatrixWorld(true);
  const rootQ=root.getWorldQuaternion(new T.Quaternion()),neutral=rootQ.multiply(rest),current=node.getWorldQuaternion(new T.Quaternion());
  const angle=neutral.angleTo(current);
  if(angle>maxAngle){const desired=neutral.slerp(current,maxAngle/angle);node.quaternion.copy(node.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(desired)).normalize();node.updateWorldMatrix(false,true);}
 }
 const records=new Map(),errors={};let saved=null,disposed=false;
 function remember(){saved={root:original.position.clone(),q:targets.map(t=>t.b.quaternion.clone())};}
 function restore(){if(!saved)return;original.position.copy(saved.root);for(let i=0;i<targets.length;i++)targets[i].b.quaternion.copy(saved.q[i]);saved=null;actor.avatar.updateMatrixWorld(true);}
 let sole=createLocomotionGroundProbe(T,actor),base=sole.measure(),floor=Math.min(base.left,base.right);
 const hipHeight=actor.pelvis.getWorldPosition(new T.Vector3()).y-floor;
 if(!Number.isFinite(hipHeight)||hipHeight<=0)throw Error('Invalid jump hip height');
 const ankleL=actor.model.getObjectByName('ankle_L'),ankleR=actor.model.getObjectByName('ankle_R');
 const v=new T.Vector3(),ankleHeight=()=>{actor.avatar.updateWorldMatrix(true,true);return Math.min(ankleL.getWorldPosition(v).y,ankleR.getWorldPosition(v).y);};
 const ankleFloor=ankleHeight();
 try{
  for(const kind of ['jump','runJump']){
   for(const {b,p,q,s} of bind){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(s);}avatar.updateMatrixWorld(true);
   let clip;try{
    const source=createJumpSource(kind);clip=createEmbeddedJump([{avatar,root,bones,character:actor.character+'-'+kind}],kind);
    const N=Math.round(source.duration*30),poses=[],offsets=[];let peak=0,calibration=sole.method;
    remember();
    for(let i=0;i<=N;i++){
     const t=source.duration*i/N;clip.sample(t);
     // Retain authored torso and limb motion but damp extreme head/neck rotations.
     byName.get('head').quaternion.slerp(restHead,.75);byName.get('neck').quaternion.slerp(restNeck,.65);
     if(kind==='jump'){
      const compression=standingJumpCompression(kind,source.hipRise(t),source.flightLift(t));
      for(const name of [...torsoNames,...legNames])byName.get(name).quaternion.slerp(bindQ.get(name),compression);
      // Bound inherited torso/head tilt, not just the head's local rotation.
      limitWorldTilt(spine,uprightSpine,12*Math.PI/180);
      limitWorldTilt(head,uprightHead,10*Math.PI/180);
     }
     const qs=targets.map(t=>t.src.quaternion.clone().normalize());
     for(let j=0;j<targets.length;j++)targets[j].b.quaternion.copy(qs[j]);original.position.copy(originalRoot);actor.avatar.updateMatrixWorld(true);
     const lift=Math.min(JUMP.height,Math.max(0,source.flightLift(t)-.005)*hipHeight);
     let shift;try{const h=sole.measure();shift=(floor+lift-Math.min(h.left,h.right))/parentScale;if(!Number.isFinite(shift))throw Error('Invalid sole height');}catch(error){calibration='ankle-estimate';shift=(ankleFloor+lift-ankleHeight())/parentScale;}
     if(!Number.isFinite(shift)||qs.some(q=>![q.x,q.y,q.z,q.w].every(Number.isFinite)))throw Error('Non-finite jump pose');
     const bound=.65*actor.modelHeight/parentScale;
     poses.push(qs);offsets.push(clamp(shift,-bound,bound));peak=Math.max(peak,lift);
    }
    records.set(kind,{N,poses,offsets,duration:source.duration,peak,calibration});
   }catch(error){errors[kind]=String(error);}finally{restore();clip?.dispose();}
  }
 }finally{avatar.clear();}
 if(!records.size)throw Error('Jump clips unavailable: '+JSON.stringify(errors));
 const profile=Object.freeze(Object.fromEntries([...records].map(([k,r])=>[k,Object.freeze({name:JUMP_SOURCES[k].name,duration:r.duration,samples:r.N+1,peakHeight:r.peak,calibration:r.calibration})])));
 function apply(kind,time){
  if(disposed||!Number.isFinite(time)||!records.has(kind))throw Error('Invalid jump sample');
  restore();remember();
  const r=records.get(kind),f=clamp(cityJumpSourceTime(kind,time)/r.duration,0,1)*r.N,i=Math.min(r.N-1,Math.floor(f)),u=f-i;
  for(let j=0;j<targets.length;j++)targets[j].b.quaternion.slerpQuaternions(r.poses[i][j],r.poses[i+1][j],u);
  // Preserve directional root rotation and horizontal translation from the city.
  original.position.y=originalRoot.y+T.MathUtils.lerp(r.offsets[i],r.offsets[i+1],u);actor.avatar.updateMatrixWorld(true);
 }
 return Object.freeze({profile,errors:Object.freeze(errors),has(kind){return !disposed&&records.has(kind);},apply,restore,dispose(){if(disposed)return;restore();disposed=true;records.clear();}});
}

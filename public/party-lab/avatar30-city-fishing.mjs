// Shared fishing playback for original Gece/Golge GLB rigs. Not activated
// until the derived animation data and modular prop assets are present.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createDirectionRetargeter} from './avatar30-mixamo.mjs?v=8';
import {createFishingLibrary} from './avatar30-fishing-source.mjs?v=2';
import {fishDisplayTargets} from './avatar30-fishing-reward.mjs?v=5';
import {createLocomotionGroundProbe} from './gece-walk-sole.mjs?v=2';
const aliases={root:'root',pelvis:'pelvis',spine:'spine',chest:'chest',neck:'neck',head:'head'};
for(const [side,suffix] of [['left','L'],['right','R']])for(const [joint,name] of Object.entries({shoulder:'shoulder',elbow:'elbow',hand:'wrist',hip:'hip',knee:'knee',foot:'ankle'}))aliases[side+'_'+joint]=name+'_'+suffix;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));


const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
const kinds=['cast','idle','reel','failed','victory'];
// Standing idle from each approved avatar is the lower-body reference.
// Foreign fishing idle clips must not rotate the pelvis, knees or ankles.
export function fishingUsesStandingJoint(kind,name){return kind==='idle'&&(name==='pelvis'||/^(hip|knee|ankle)_[LR]$/.test(name));}
export function fishingClipTime(kind,time,duration){
 if(!kinds.includes(kind)||!Number.isFinite(time)||!Number.isFinite(duration)||duration<=0)throw Error('Invalid fishing clock');
 return kind==='idle'?((time%duration)+duration)%duration:clamp(time,0,duration);
}
// Analytic two-bone elbow target. Preserve limb lengths and bend plane;
// degenerate straight-arm cases use a stable caller-provided pole.
export function solveFishingElbow(T,a,b,c,target,pole){
 const upper=b.distanceTo(a),lower=c.distanceTo(b),axis=target.clone().sub(a);
 if(Math.min(upper,lower,axis.length())<1e-6)throw Error('Invalid fishing arm');
 const d=clamp(axis.length(),Math.abs(upper-lower)+1e-6,upper+lower-1e-6);
 axis.normalize();
 const bend=b.clone().sub(a);bend.addScaledVector(axis,-bend.dot(axis));
 if(bend.lengthSq()<1e-8){bend.copy(pole);bend.addScaledVector(axis,-bend.dot(axis));}
 if(bend.lengthSq()<1e-8){bend.set(Math.abs(axis.y)<.8?0:1,Math.abs(axis.y)<.8?1:0,0);bend.addScaledVector(axis,-bend.dot(axis));}
 bend.normalize();
 const along=(upper*upper+d*d-lower*lower)/(2*d),height=Math.sqrt(Math.max(0,upper*upper-along*along));
 return {elbow:a.clone().addScaledVector(axis,along).addScaledVector(bend,height),wrist:a.clone().addScaledVector(axis,d)};
}
export function createCityFishing(actor,dataset){
 const library=createFishingLibrary(T,dataset);
 if(!library.profiles.victory)throw Error('Victory clip is required');
 const original=actor.model.getObjectByName('root'),expected=actor.character==='gece'?42:20;
 if(!original?.isBone)throw Error('Fishing root missing');
 actor.avatar.updateWorldMatrix(true,true);
 const avatar=new T.Group(),normalization=new T.Group();avatar.add(normalization);
 actor.avatar.matrixWorld.clone().invert().multiply(original.parent.matrixWorld).decompose(normalization.position,normalization.quaternion,normalization.scale);
 const bones=[],byName=new Map(),reverse=new Map(Object.entries(aliases).map(([a,b])=>[b,a]));
 function clone(src,parent){const b=new T.Bone();b.name=reverse.get(src.name)??src.name;b.position.copy(src.position);b.quaternion.copy(src.quaternion);b.scale.copy(src.scale);parent.add(b);bones.push(b);byName.set(src.name,b);for(const child of src.children)if(child.isBone)clone(child,b);return b;}
 const root=clone(original,normalization);avatar.updateMatrixWorld(true);
 if(bones.length!==expected||Object.values(aliases).some(n=>!byName.has(n)))throw Error('Unexpected fishing skeleton');
 const targets=Object.values(aliases).filter(n=>n!=='root').map(name=>({name,b:actor.model.getObjectByName(name),src:byName.get(name)}));
 const bind=bones.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}));
 const restRoot=original.position.clone(),parentScale=original.parent.getWorldScale(new T.Vector3()).y;
 if(!Number.isFinite(parentScale)||parentScale<=0||targets.some(t=>!t.b?.isBone))throw Error('Invalid fishing rig');

 const sole=createLocomotionGroundProbe(T,actor),floor=Math.min(...Object.values(sole.measure()));
 if(!Number.isFinite(floor))throw Error('Invalid fishing floor');
 const clips=new Map();let disposed=false,saved=null,last=null,transition=null,output=null;
 function remember(){saved={p:original.position.clone(),q:targets.map(t=>t.b.quaternion.clone())};}
 function restore(){if(!saved)return;original.position.copy(saved.p);targets.forEach((t,i)=>t.b.quaternion.copy(saved.q[i]));saved=null;actor.avatar.updateMatrixWorld(true);}
 const resetClone=()=>{for(const {b,p,q,s} of bind){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(s);}avatar.updateMatrixWorld(true);};
 // Cache orientations only; no Mixamo/Quaternius root translation or scale is copied.
 try{
  for(const kind of kinds){
   resetClone();const src=library.source(kind),clip=createDirectionRetargeter([{avatar,root,bones,character:actor.character}],src);
   const N=Math.ceil(src.duration*30),poses=[];
   try{for(let i=0;i<=N;i++){
    clip.sample(Math.min(src.duration-1e-7,i*src.duration/N));
    const qs=targets.map(t=>t.src.quaternion.clone().normalize());
    if(qs.some(q=>![q.x,q.y,q.z,q.w].every(Number.isFinite)))throw Error('Invalid fishing orientation '+kind);
    poses.push(qs);
   }}finally{clip.dispose();}
   if(kind==='idle')poses[N]=poses[0].map(q=>q.clone());
   clips.set(kind,{duration:src.duration,N,poses});
  }
 }finally{avatar.clear();}
 const q=new T.Quaternion(),v=new T.Vector3(),worldQ=b=>b.getWorldQuaternion(new T.Quaternion());
 const world=b=>b.getWorldPosition(new T.Vector3());
 const bone=name=>actor.model.getObjectByName(name);
 const align=(b,child,target,weight)=>{
  const a=world(b),now=world(child).sub(a).normalize(),goal=target.clone().sub(a).normalize();
  if(now.lengthSq()<.9||goal.lengthSq()<.9)return;
  const local=worldQ(b.parent).invert().multiply(new T.Quaternion().setFromUnitVectors(now,goal).multiply(worldQ(b)));
  b.quaternion.slerp(local.normalize(),weight);b.updateWorldMatrix(false,true);
 };
 // Chibi-safe gesture: never raise an upper arm beside the head. Use the
 // actual shoulder axis, arm lengths and a downward/outward elbow plane.
 // Victory retains source torso/legs and timing but replaces both arm chains.
 function safeReaction(kind,state,forward){
  const L=world(bone('shoulder_L')),R=world(bone('shoulder_R')),sideAxis=R.clone().sub(L).normalize(),up=new T.Vector3(0,1,0);
  const f=forward?.isVector3?forward.clone():new T.Vector3(0,0,1);
  f.addScaledVector(sideAxis,-f.dot(sideAxis));f.y=0;f.normalize();
  if(f.lengthSq()<.9)f.crossVectors(sideAxis,up).normalize();
  const win=kind==='victory',t=win?state.clipTime:state.time;
  // Source rises at ~0.5 s and lowers at ~3.5 s. Replace overhead
  // reach with small outward double fist pumps, safely below the jaw.
  const intensity=win?smooth((t-.18)/.42)*(1-smooth((t-3.15)/.65)):smooth(t/.35)*(1-smooth((t-1.15)/.35));
  const pump=win?intensity*(.5+.5*Math.sin(t*7)):0;
  for(const [suffix,sign] of [['L',-1],['R',1]]){
   const shoulder=bone('shoulder_'+suffix),elbow=bone('elbow_'+suffix),wrist=bone('wrist_'+suffix);
   const a=world(shoulder),b=world(elbow),c=world(wrist),upper=a.distanceTo(b),lower=b.distanceTo(c),out=sideAxis.clone().multiplyScalar(sign);
   // Both segments have an outward component. Wrist height stays at
   // or below shoulder height; no mesh hiding, scaling, or bone removal.
   const down=win?.85-.28*intensity:.94;
   const elbowDir=out.clone().multiplyScalar(win?.38+.34*intensity:.30+.24*intensity).addScaledVector(up,-down).addScaledVector(f,.14).normalize();
   const elbowTarget=a.clone().addScaledVector(elbowDir,upper);
   align(shoulder,elbow,elbowTarget,1);
   const e=world(elbow);
   const fore=win?out.clone().multiplyScalar(.18+.2*intensity).addScaledVector(f,.28+.36*intensity).addScaledVector(up,-.78+1.28*intensity+.15*pump):out.clone().multiplyScalar(.18+.48*intensity).addScaledVector(f,.20+.30*intensity).addScaledVector(up,-.82+.68*intensity);
   fore.normalize();
   // Cap wrist height against the actual shoulder and a small clearance
   // for the hand mesh, including unusually short upper arms.
   const maxY=Math.min(.12,(a.y-e.y)/Math.max(lower,1e-6)-.08);
   if(fore.y>maxY){fore.y=0;fore.normalize().multiplyScalar(Math.sqrt(Math.max(0,1-clamp(maxY,-.98,.98)**2)));fore.y=clamp(maxY,-.98,.98);}
   align(elbow,wrist,e.clone().addScaledVector(fore,lower),1);
   // Reset wrist twist to the original avatar's idle rotation rather
   // than the source's overhead wrist orientation.
   const index=targets.findIndex(x=>x.b===wrist);if(index>=0)wrist.quaternion.copy(saved.q[index]);
  }
  if(!win){
   const head=bone('head'),axis=new T.Vector3().crossVectors(up,f).normalize();
   const tilt=new T.Quaternion().setFromAxisAngle(axis,.28*intensity);
   const local=worldQ(head.parent).invert().multiply(tilt.multiply(worldQ(head)));
   head.quaternion.copy(local.normalize());
  }
  actor.avatar.updateMatrixWorld(true);
 }
 // Distinct loss reaction: slumped chest, lowered head, dropped arms,
 // then a small disappointed head shake. No victory arm motion is reused.
 function disappointed(state,forward){
  const duration=state.phaseDuration??2.4,u=clamp(state.time/duration,0,1);
  const slump=smooth(u/.18)*(1-smooth((u-.78)/.22));
  const shake=smooth((u-.28)/.10)*(1-smooth((u-.68)/.10))*Math.sin((u-.28)*Math.PI*9);
  const up=new T.Vector3(0,1,0),f=forward?.isVector3?forward.clone().setY(0).normalize():new T.Vector3(0,0,1);
  if(f.lengthSq()<.9)f.set(0,0,1);
  const axis=new T.Vector3().crossVectors(up,f).normalize();
  const tilt=(name,dir,angle)=>{
   const b=bone(name);
   const q=new T.Quaternion().setFromAxisAngle(dir,angle);
   b.quaternion.copy(worldQ(b.parent).invert().multiply(q.multiply(worldQ(b))).normalize());
   b.updateWorldMatrix(false,true);
  };
  // Positive rotation about up × forward tilts the vertical axis forward.
  // Distribute the lean across the torso so the head does not snap.
  tilt('spine',axis,.12*slump);
  tilt('chest',axis,.18*slump);
  tilt('neck',axis,.13*slump);
  tilt('head',axis,.25*slump);
  tilt('head',up,.13*shake);
  const sideAxis=world(bone('shoulder_R')).sub(world(bone('shoulder_L'))).setY(0).normalize();
  if(sideAxis.lengthSq()<.9)sideAxis.copy(axis);
  for(const [suffix,sign] of [['L',-1],['R',1]]){
   const shoulder=bone('shoulder_'+suffix),elbow=bone('elbow_'+suffix),wrist=bone('wrist_'+suffix);
   const a=world(shoulder),b=world(elbow),c=world(wrist),upper=a.distanceTo(b),lower=b.distanceTo(c);
   const out=sideAxis.clone().multiplyScalar(sign);
   // Keep both elbows and wrists below their parent joints. The hands
   // hang alongside the thighs; no outward fist pumps or lifted arms.
   const upperDir=up.clone().negate().addScaledVector(out,.22).addScaledVector(f,.08+.12*slump).normalize();
   const foreDir=up.clone().negate().addScaledVector(out,.08).addScaledVector(f,.10+.10*slump).normalize();
   align(shoulder,elbow,a.clone().addScaledVector(upperDir,upper),slump);
   align(elbow,wrist,world(elbow).addScaledVector(foreDir,lower),slump);
   const i=targets.findIndex(x=>x.b===wrist);
   if(i>=0)wrist.quaternion.slerp(saved.q[i],slump);
  }
  actor.avatar.updateMatrixWorld(true);
 }
 function display(state,weight,forward){
  if(!state?.fish||!forward?.isVector3)throw Error('Display requires a fish and world-facing vector');
  const l=bone('shoulder_L'),r=bone('shoulder_R'),le=bone('elbow_L'),re=bone('elbow_R'),lw=bone('wrist_L'),rw=bone('wrist_R');
  const L=world(l),R=world(r),LE=world(le),RE=world(re),LW=world(lw),RW=world(rw);
  const target=fishDisplayTargets({left:L.toArray(),right:R.toArray(),forward:forward.toArray(),leftReach:L.distanceTo(LE)+LE.distanceTo(LW),rightReach:R.distanceTo(RE)+RE.distanceTo(RW),lengthCm:state.fish.lengthCm});
  for(const [shoulder,elbow,wrist,position,side] of [[l,le,lw,target.left,-1],[r,re,rw,target.right,1]]){
   const solved=solveFishingElbow(T,world(shoulder),world(elbow),world(wrist),new T.Vector3().fromArray(position),new T.Vector3(0,-1,0).addScaledVector(new T.Vector3().fromArray(target.lateral),side*.25));
   align(shoulder,elbow,solved.elbow,weight);align(elbow,wrist,solved.wrist,weight);
  }
  return target;
 }
 function apply(state,{dt=0,forward=null}={}){
  if(disposed)throw Error('Fishing overlay disposed');
  restore();
  if(!state||!kinds.includes(state.clip)&&!['display','disappointed'].includes(state.phase)){last=null;transition=null;output=null;return null;}
  remember();
  const kind=['display','disappointed'].includes(state.phase)?state.phase:state.clip;
  if(last!==kind){transition={age:0,from:output?.map(q=>q.clone())??saved.q.map(q=>q.clone())};last=kind;}
  transition.age+=clamp(Number.isFinite(dt)?dt:0,0,.1);
  const w=smooth(transition.age/.22);let grip=null;
  try{
   if(kind==='display'){
    // Blend from the previous celebration pose before solving the hands.
    for(let i=0;i<targets.length;i++)targets[i].b.quaternion.copy(transition.from[i]).slerp(saved.q[i],w);
    actor.avatar.updateMatrixWorld(true);grip=display(state,w,forward);
   }else if(kind==='disappointed'){
    for(let i=0;i<targets.length;i++)targets[i].b.quaternion.copy(transition.from[i]).slerp(saved.q[i],w);
    actor.avatar.updateMatrixWorld(true);disappointed(state,forward);
   }else{
    const r=clips.get(kind),f=fishingClipTime(kind,state.clipTime,r.duration)/r.duration*r.N,i=Math.min(r.N-1,Math.floor(f)),u=f-i;
    for(let k=0;k<targets.length;k++){
     // Cast/reel/failure retain their authored poses. Waiting blends back to
     // the character's own standing legs instead of retargeted fishing legs.
     if(fishingUsesStandingJoint(kind,targets[k].name))q.copy(saved.q[k]);
     else q.slerpQuaternions(r.poses[i][k],r.poses[i+1][k],u);
     targets[k].b.quaternion.copy(transition.from[k]).slerp(q,w);
    }
   }
   if(kind==='victory'){actor.avatar.updateMatrixWorld(true);safeReaction(kind,state,forward);}
   // Keep the original model on the ground. Preserve current facial morphs.
   actor.avatar.updateMatrixWorld(true);
   const h=sole.measure(),delta=(floor-Math.min(h.left,h.right))/parentScale;
   if(Number.isFinite(delta))original.position.y+=clamp(delta,-.3*actor.modelHeight/parentScale,.3*actor.modelHeight/parentScale);
   actor.avatar.updateMatrixWorld(true);output=targets.map(t=>t.b.quaternion.clone());
   return {kind,grip,rodVisible:!!state.rodVisible,fishVisible:!!state.fishVisible,rightWrist:world(bone('wrist_R')),leftWrist:world(bone('wrist_L'))};
  }catch(error){restore();last=null;transition=null;output=null;throw error;}
 }
 return Object.freeze({profiles:library.profiles,apply,restore,dispose(){if(disposed)return;restore();clips.clear();disposed=true;}});
}

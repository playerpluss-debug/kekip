// Shared fishing playback for original Gece/Golge GLB rigs. Not activated
// until the derived animation data and modular prop assets are present.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createDirectionRetargeter} from './avatar30-mixamo.mjs?v=8';
import {createFishingLibrary} from './avatar30-fishing-source.mjs?v=2';
import {fishDisplayTargets} from './avatar30-fishing-reward.mjs?v=1';
import {createLocomotionGroundProbe} from './gece-walk-sole.mjs?v=2';
const aliases={root:'root',pelvis:'pelvis',spine:'spine',chest:'chest',neck:'neck',head:'head'};
for(const [side,suffix] of [['left','L'],['right','R']])for(const [joint,name] of Object.entries({shoulder:'shoulder',elbow:'elbow',hand:'wrist',hip:'hip',knee:'knee',foot:'ankle'}))aliases[side+'_'+joint]=name+'_'+suffix;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));


const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
const kinds=['cast','idle','reel','failed','victory'];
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
  if(!state||!kinds.includes(state.clip)&&state.phase!=='display'){last=null;transition=null;output=null;return null;}
  remember();
  const kind=state.phase==='display'?'display':state.clip;
  if(last!==kind){transition={age:0,from:output?.map(q=>q.clone())??saved.q.map(q=>q.clone())};last=kind;}
  transition.age+=clamp(Number.isFinite(dt)?dt:0,0,.1);
  const w=smooth(transition.age/.22);let grip=null;
  try{
   if(kind==='display'){
    // Blend from the previous celebration pose before solving the hands.
    for(let i=0;i<targets.length;i++)targets[i].b.quaternion.copy(transition.from[i]).slerp(saved.q[i],w);
    actor.avatar.updateMatrixWorld(true);grip=display(state,w,forward);
   }else{
    const r=clips.get(kind),f=fishingClipTime(kind,state.clipTime,r.duration)/r.duration*r.N,i=Math.min(r.N-1,Math.floor(f)),u=f-i;
    for(let k=0;k<targets.length;k++){q.slerpQuaternions(r.poses[i][k],r.poses[i+1][k],u);targets[k].b.quaternion.copy(transition.from[k]).slerp(q,w);}
   }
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

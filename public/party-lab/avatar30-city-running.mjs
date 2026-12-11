// Shared original-GLB running overlay: the city owns direction, position and collision.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createEmbeddedRunning,createRunningSource,RUNNING_SOURCE} from './avatar30-mixamo-running.mjs';
import {createLocomotionGroundProbe} from './gece-walk-sole.mjs?v=2';
const aliases={root:'root',pelvis:'pelvis',spine:'spine',chest:'chest',neck:'neck',head:'head'};
for(const [side,suffix] of [['left','L'],['right','R']])for(const [joint,name] of Object.entries({shoulder:'shoulder',elbow:'elbow',hand:'wrist',hip:'hip',knee:'knee',foot:'ankle'}))aliases[side+'_'+joint]=name+'_'+suffix;
const wrap=x=>((x%1)+1)%1;
export function createCityRunning(actor){
 const original=actor.model.getObjectByName('root'),expected=actor.character==='gece'?42:20;
 if(!original?.isBone)throw Error('Running root missing');
 actor.avatar.updateWorldMatrix(true,true);
 const avatar=new T.Group(),normalization=new T.Group();avatar.add(normalization);
 actor.avatar.matrixWorld.clone().invert().multiply(original.parent.matrixWorld).decompose(normalization.position,normalization.quaternion,normalization.scale);
 const bones=[],byName=new Map(),reverse=new Map(Object.entries(aliases).map(([a,b])=>[b,a]));
 function clone(src,parent){
  const b=new T.Bone();b.name=reverse.get(src.name)??src.name;b.position.copy(src.position);b.quaternion.copy(src.quaternion);b.scale.copy(src.scale);parent.add(b);
  bones.push(b);byName.set(src.name,b);for(const child of src.children)if(child.isBone)clone(child,b);return b;
 }
 const root=clone(original,normalization);
 if(bones.length!==expected||Object.values(aliases).some(name=>!byName.has(name)))throw Error('Unexpected running skeleton');
 avatar.updateMatrixWorld(true);
 const targets=Object.values(aliases).filter(n=>n!=='root').map(n=>({name:n,b:actor.model.getObjectByName(n),src:byName.get(n)}));
 if(targets.some(t=>!t.b?.isBone))throw Error('Running target missing');
 const spine=byName.get('spine'),chest=byName.get('chest'),neck=byName.get('neck'),head=byName.get('head');
 const spineRest=root.getWorldQuaternion(new T.Quaternion()).invert().multiply(spine.getWorldQuaternion(new T.Quaternion()));
 const upper=[chest,neck,head].map(b=>[b,b.quaternion.clone()]);
 const pitch=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),8*Math.PI/180),q1=new T.Quaternion(),q2=new T.Quaternion();
 const restRoot=original.position.clone(),parentScale=original.parent.getWorldScale(new T.Vector3()).y;
 if(!Number.isFinite(parentScale)||parentScale<=0)throw Error('Invalid running scale');
 const clip=createEmbeddedRunning([{avatar,root,bones,character:actor.character+'-run'}]),source=createRunningSource();
 const snapshots=[],offsets=[],feet=[];let saved=null,disposed=false;
 function restore(){if(!saved)return;original.position.copy(saved.root);for(let i=0;i<targets.length;i++)targets[i].b.quaternion.copy(saved.q[i]);saved=null;actor.avatar.updateMatrixWorld(true);}
 function sample(phase){
  clip.sample(wrap(phase)*clip.duration);
  // Stable actor-relative torso, with a fixed forward running lean.
  root.getWorldQuaternion(q1);q1.multiply(pitch).multiply(spineRest);
  spine.parent.getWorldQuaternion(q2);spine.quaternion.copy(q2.invert()).multiply(q1);
  for(const [b,q] of upper)b.quaternion.copy(q);
  return targets.map(t=>t.src.quaternion.clone().normalize());
 }
 const N=42,world=new T.Vector3();
 let profile;
 try{
  const sole=createLocomotionGroundProbe(T,actor),base=sole.measure(),floor=Math.min(base.left,base.right);let warning=sole.warning;
  const hipHeight=actor.model.getObjectByName('pelvis').getWorldPosition(world).y-floor;
  if(!Number.isFinite(hipHeight)||hipHeight<=0)throw Error('Invalid running hip height');
  saved={root:original.position.clone(),q:targets.map(t=>t.b.quaternion.clone())};
  for(let i=0;i<=N;i++){
   const phase=i/N,qs=sample(phase);
   for(let j=0;j<targets.length;j++)targets[j].b.quaternion.copy(qs[j]);
   original.position.copy(restRoot);actor.avatar.updateMatrixWorld(true);
   const h=sole.measure(),lift=source.flightLift(phase*clip.duration)*hipHeight;
   const shift=(floor+lift-Math.min(h.left,h.right))/parentScale;
   if(!Number.isFinite(shift))throw Error('Non-finite running correction');
   const limit=.32*actor.modelHeight/parentScale;if(Math.abs(shift)>limit)warning=warning??'Running sole correction capped';snapshots.push(qs);offsets.push(T.MathUtils.clamp(shift,-limit,limit));
   feet.push(['ankle_L','ankle_R'].map(name=>actor.avatar.worldToLocal(actor.model.getObjectByName(name).getWorldPosition(world)).z));
  }
  const velocities=[];for(let i=0;i<N;i++){const t=(i+.5)*clip.duration/N;if(source.flightLift(t)>.005)continue;const w=source.contactWeights(t);const v=-feet[i].reduce((sum,z,k)=>sum+w[k]*(feet[i+1][k]-z),0)/(clip.duration/N*(w[0]+w[1]));if(Number.isFinite(v)&&v>.05)velocities.push(v);}
  velocities.sort((x,y)=>x-y);const estimate=velocities.length>=4?velocities[Math.floor(velocities.length/2)]:null;
  const modelSpeed=estimate!==null&&estimate>=.1&&estimate<=6?estimate:null;
  profile=Object.freeze({modelSpeed,duration:RUNNING_SOURCE.duration,samples:N+1,stanceSamples:velocities.length,soleVertices:sole.counts.L+sole.counts.R,source:RUNNING_SOURCE.sha256,calibration:sole.method,warning:warning??(modelSpeed===null?'Stride speed uncalibrated':null)});
 }catch(e){clip.dispose();avatar.clear();throw e;}finally{restore();}
 function apply(phase){
  if(disposed||!Number.isFinite(phase))throw Error('Invalid running phase');
  restore();saved={root:original.position.clone(),q:targets.map(t=>t.b.quaternion.clone())};
  const f=wrap(phase)*N,i=Math.floor(f),u=f-i;
  for(let j=0;j<targets.length;j++)targets[j].b.quaternion.slerpQuaternions(snapshots[i][j],snapshots[i+1][j],u);
  original.position.copy(restRoot);original.position.y+=T.MathUtils.lerp(offsets[i],offsets[i+1],u);
  actor.avatar.updateMatrixWorld(true);
 }
 return Object.freeze({profile,apply,restore,dispose(){if(disposed)return;restore();disposed=true;clip.dispose();avatar.clear();}});
}

// Local opt-in city walking; the city remains authoritative for collision and position.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createGeceWalkingPreview,GECE_WALK_BINDINGS} from './avatar30-gece-mixamo-preview.mjs';
import {createLocomotionGroundProbe} from './gece-walk-sole.mjs?v=2';
export function createGeceCityWalking(actor){
 const root=actor.model.getObjectByName('root');
 const targets=new Map(Object.entries(GECE_WALK_BINDINGS).filter(([k])=>!['root','head','neck'].includes(k)).map(([,name])=>[name,actor.model.getObjectByName(name)]));
 if(!root?.isBone||[...targets.values()].some(b=>!b?.isBone))throw Error('Invalid Gece walking targets');
 const preview=createGeceWalkingPreview(actor);
 let saved=[],disposed=false;
 const v=new T.Vector3();
 const spine=targets.get('spine'),chest=targets.get('chest');
 if(!spine?.parent||!chest)throw Error('Missing Gece torso');
 // Preserve the neutral torso orientation in the directional root frame.
 // Root yaw remains the city's responsibility; pelvis rotation stays on the legs.
 actor.avatar.updateMatrixWorld(true);
 const rootQ=new T.Quaternion(),parentQ=new T.Quaternion(),desiredQ=new T.Quaternion();
 const spineRest=root.getWorldQuaternion(new T.Quaternion()).invert().multiply(spine.getWorldQuaternion(new T.Quaternion()));
 const chestRest=chest.quaternion.clone();
 const pitch=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-1.5*Math.PI/180);
 function stabilizeTorso(){root.getWorldQuaternion(rootQ);spine.parent.getWorldQuaternion(parentQ);desiredQ.copy(rootQ).multiply(pitch).multiply(spineRest);spine.quaternion.copy(parentQ.invert()).multiply(desiredQ);chest.quaternion.copy(chestRest);}
 function restore(){for(const {b,q,p} of saved){b.quaternion.copy(q);b.position.copy(p);}saved=[];}
 function remember(b){saved.push({b,q:b.quaternion.clone(),p:b.position.clone()});}
 function raw(phase){
  restore();
  const pose=preview.sample(phase);
  if(Object.keys(pose.joints).length!==targets.size||!pose.rootOffset.every(Number.isFinite))throw Error('Invalid retargeted pose');
  for(const [name,q] of Object.entries(pose.joints))if(!targets.has(name)||q.length!==4||!q.every(Number.isFinite)||Math.abs(Math.hypot(...q)-1)>.001)throw Error('Invalid retargeted joint');
  for(const [name,q] of Object.entries(pose.joints)){const b=targets.get(name);remember(b);b.quaternion.fromArray(q);}
  remember(root);root.position.y+=pose.rootOffset[1];actor.avatar.updateMatrixWorld(true);stabilizeTorso();actor.avatar.updateMatrixWorld(true);
 }
 function shiftY(delta){root.getWorldPosition(v);v.y+=delta;root.position.copy(root.parent.worldToLocal(v));actor.avatar.updateMatrixWorld(true);}
 const n=64,corrections=[],positions=[];
 let modelSpeed,soleVertexCount=0,groundMethod,warning=null;
 try{
  actor.update({action:'idle',yaw:0,phase:0,faceTime:0,dt:.16});
  const sole=createLocomotionGroundProbe(T,actor),baseline=sole.measure(),floor=Math.min(baseline.left,baseline.right);soleVertexCount=sole.counts.L+sole.counts.R;groundMethod=sole.method;warning=sole.warning;
  for(let i=0;i<=n;i++){
   raw(i/n);
   const height=sole.measure(),offset=floor-Math.min(height.left,height.right);
   if(!Number.isFinite(offset))throw Error('Non-finite sole calibration');
   if(Math.abs(offset)>.12*actor.modelHeight)warning=warning??'Sole correction capped';corrections.push(T.MathUtils.clamp(offset,-.12*actor.modelHeight,.12*actor.modelHeight));
   positions.push(['ankle_L','ankle_R'].map(name=>actor.model.getObjectByName(name).getWorldPosition(v).z));
  }
  const dt=preview.duration/n,velocities=[];
  for(let i=0;i<n;i++){
   const w=preview.contactWeights((i+.5)/n),dz=positions[i+1].map((z,k)=>(z-positions[i][k])/dt);
   velocities.push(-(w[0]*dz[0]+w[1]*dz[1])/(w[0]+w[1]));
  }
  modelSpeed=velocities.reduce((a,b)=>a+b,0)/n;
  if(!Number.isFinite(modelSpeed)||modelSpeed<.1||modelSpeed>3){modelSpeed=null;warning=warning??'Stride speed uncalibrated';}
 }catch(e){preview.dispose();throw e;}finally{restore();actor.avatar.updateMatrixWorld(true);}
 const profile=Object.freeze({modelSpeed,duration:preview.duration,soleSamples:n+1,soleVertices:soleVertexCount,maxSoleCorrection:Math.max(...corrections.map(Math.abs)),calibration:groundMethod,warning});
 function apply(phase){
  if(disposed||!Number.isFinite(phase))throw Error('Invalid Gece walking phase');
  try{raw(phase);const f=((phase%1+1)%1)*n,i=Math.floor(f);shiftY(T.MathUtils.lerp(corrections[i],corrections[Math.min(n,i+1)],f-i));}
  catch(e){restore();actor.avatar.updateMatrixWorld(true);throw e;}
 }
 return Object.freeze({profile,apply,restore,dispose(){if(disposed)return;disposed=true;restore();preview.dispose();}});
}

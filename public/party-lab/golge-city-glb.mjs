// Original 11 December Gölge GLB adapter. Independent of the legacy procedural rig.
export const GOLGE_MODEL_URL=new URL('./Golge_GUNCEL_ORTAK_CORE.glb?asset=3f02a7fcb9024341d09e7138395e0063e21885c9b34103c16607006378a103a8',import.meta.url).href;
export const GOLGE_ASSET=Object.freeze({bytes:19260448,sha256:'3f02a7fcb9024341d09e7138395e0063e21885c9b34103c16607006378a103a8'});
const aliases={root:'root',pelvis:'pelvis',spine:'spine',chest:'chest',neck:'neck',head:'head'};
for(const [side,suffix] of [['left','L'],['right','R']])for(const [joint,target] of Object.entries({shoulder:'shoulder',elbow:'elbow',hand:'wrist',hip:'hip',knee:'knee',foot:'ankle'}))aliases[side+'_'+joint]=target+'_'+suffix;
export async function loadGolgeCityActor({THREE,loader,url=GOLGE_MODEL_URL,signal,fetchImpl=globalThis.fetch,cryptoImpl=globalThis.crypto}={}){
 if(!loader?.parseAsync||!cryptoImpl?.subtle)throw Error('Golge requires GLTFLoader and SHA-256');
 const started=performance.now();const res=await fetchImpl(url,{signal});if(!res.ok)throw Error('Golge HTTP '+res.status);
 const bytes=await res.arrayBuffer(),bytesReady=performance.now(),view=new DataView(bytes);
 if(bytes.byteLength!==GOLGE_ASSET.bytes||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength)throw Error('Unexpected Golge GLB');
 const hash=Array.from(new Uint8Array(await cryptoImpl.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 if(hash!==GOLGE_ASSET.sha256||signal?.aborted)throw Error('Golge asset integrity or cancellation');
 const verified=performance.now(),gltf=await loader.parseAsync(bytes,new URL('.',url).href),parsed=performance.now();const actor=createGolgeCityActor({THREE,gltf});
 if(signal?.aborted){actor.dispose();throw Error('Golge load cancelled');}return Object.freeze({...actor,loadTiming:Object.freeze({fetchMs:bytesReady-started,verifyMs:verified-bytesReady,parseMs:parsed-verified,geometryMs:performance.now()-parsed})});
}
export function createGolgeCityActor({THREE:T,gltf,modelHeight=1.75}){
 const model=gltf.scene,avatar=new T.Group(),normalization=new T.Group(),bones=new Map();
 model.traverse(o=>{if(o.isBone)bones.set(o.name,o);});
 if(bones.size!==20||Object.values(aliases).some(n=>!bones.has(n)))throw Error('Unexpected Golge skeleton');
 const blink=gltf.animations.find(c=>c.name==='Golge_Blink'),walk=gltf.animations.find(c=>c.name==='Mixamo_Walking_Retarget_V1');
 if(!blink||!walk||blink.tracks.length!==6||walk.tracks.length!==16)throw Error('Golge clips missing');
 model.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(model,true),height=bounds.max.y-bounds.min.y;
 if(!Number.isFinite(height)||height<=0||!Number.isFinite(modelHeight)||modelHeight<=0)throw Error('Invalid Golge dimensions');
 const scale=modelHeight/height;
 // Exact asset: CPU skinning of both shoe meshes (194 vertices each), 65 poses.
 // Median backward velocity of 97 rest-sole vertices per lower shoe is robust
 // against brief contact-switch outliers. Corrections are in GLB model units.
 const soleOffsets=[0,-.000029,.000001,.000232,.000052,.000277,.000096,.000263,.000123,.000324,.000186,.000343,.000236,.000432,.000355,.000714,.00069,.001093,.001271,.001344,.001781,.000748,.001173,-.001439,-.000458,.000144,.000358,.00011,.000378,-.000109,.002084,.000174,.002809,.000174,-.000904,-.00005,.000326,.00009,.000253,.000108,.000225,.00013,.000413,.000293,.000275,-.000004,.000445,.000397,.000304,.000314,.002202,.002697,.000826,.001159,-.001876,-.002793,.000142,.000309,.000125,.000361,.000085,.000361,.000044,.000369,0];
 const walkingProfile=Object.freeze({modelSpeed:1.0825496334542564*scale,duration:walk.duration,soleSamples:65,soleVertices:388,maxSoleCorrection:.002809*scale,calibration:'skinned-shoe-median'});
 normalization.scale.setScalar(scale);normalization.position.y=-bounds.min.y*scale;normalization.add(model);avatar.add(normalization);
 const rest=[...bones.values()].map(b=>({b,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}));
 const mixer=new T.AnimationMixer(model),blinkAction=mixer.clipAction(blink),walkAction=mixer.clipAction(walk);
 for(const a of [blinkAction,walkAction]){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;a.play();a.paused=true;}
 const wrap=(t,d)=>((t%d)+d)%d,euler=new T.Euler(),q=new T.Quaternion();
 // Keep the upper-body frame stable in actor space, cancelling inherited pelvis sway.
 // Preserve the original pelvis/leg tracks, root bob and facial morphs.
 const spine=bones.get('spine'),chest=bones.get('chest'),neck=bones.get('neck'),head=bones.get('head');
 avatar.updateMatrixWorld(true);
 const avatarQ=new T.Quaternion(),parentQ=new T.Quaternion(),desiredQ=new T.Quaternion(),pitchQ=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-1.5*Math.PI/180);
 const spineRest=avatar.getWorldQuaternion(new T.Quaternion()).invert().multiply(spine.getWorldQuaternion(new T.Quaternion()));
 const upperRest=new Map(rest.filter(r=>[chest,neck,head].includes(r.b)).map(r=>[r.b,r.q]));
 const previous=rest.map(({b})=>({p:b.position.clone(),q:b.quaternion.clone()}));
 let disposed=false,lastWalking=null,lastTime=null,transition=null;
 function stabilizeTorso(){avatar.updateMatrixWorld(true);avatar.getWorldQuaternion(avatarQ);spine.parent.getWorldQuaternion(parentQ);desiredQ.copy(avatarQ).multiply(pitchQ).multiply(spineRest);spine.quaternion.copy(parentQ.invert()).multiply(desiredQ);for(const [bone,rotation] of upperRest)bone.quaternion.copy(rotation);}
 function update({pose,yaw=0,faceTime=0,walkPhase=null,standingIdle=false,idlePose=null,calibratedWalk=false,skipWalkEntryBlend=false}={}){
  if(disposed||!pose||![yaw,faceTime].every(Number.isFinite))throw Error('Invalid Golge frame');
  avatar.rotation.y=yaw;
  const walking=Number.isFinite(walkPhase);
  const dt=lastTime===null?0:Math.max(0,Math.min(.1,faceTime-lastTime));lastTime=faceTime;
  if(lastWalking!==null&&walking!==lastWalking)transition=walking?{elapsed:0,from:previous.map(v=>({p:v.p.clone(),q:v.q.clone()}))}:null;
  if(standingIdle||skipWalkEntryBlend)transition=null;
  lastWalking=walking;
  // Reset mixer bindings before applying procedural joints to avoid stale gait rotations.
  walkAction.enabled=true;walkAction.setEffectiveWeight(walking?1:0);
  for(const {b,p,q,s} of rest){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(s);}
  blinkAction.time=wrap(faceTime,blink.duration);walkAction.time=walking?wrap(walkPhase,1)*walk.duration:0;mixer.update(0);
  if(walking){stabilizeTorso();if(calibratedWalk){const f=wrap(walkPhase,1)*64,i=Math.floor(f);bones.get('root').position.y+=soleOffsets[i]+(soleOffsets[i+1]-soleOffsets[i])*(f-i);}}
  if(!walking){
   // The shared motion controller already blends for 250ms; for a stationary
   // Gölge use its unblended idle target so legs do not finish a ghost step.
   if(standingIdle&&idlePose)pose=idlePose;
   for(const [source,target] of Object.entries(aliases)){const b=bones.get(target),r=rest.find(x=>x.b===b),a=pose.joints?.[source];b.quaternion.copy(r.q);if(Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))b.quaternion.multiply(q.setFromEuler(euler.set(...a,'XYZ')));}
   const root=bones.get('root'),r=rest.find(x=>x.b===root),p=pose.root??[0,0,0];root.position.copy(r.p);if(p.length===3&&p.every(Number.isFinite))root.position.add(new T.Vector3(...p).multiplyScalar(1/scale));
  }
  // Blend only entering the walking clip; standing idle is immediate.
  // Face morphs are intentionally outside this blend; no bone scaling is introduced.
  if(transition){transition.elapsed+=dt;const t=Math.min(1,transition.elapsed/.10),w=t*t*(3-2*t);for(let i=0;i<rest.length;i++){const b=rest[i].b,from=transition.from[i];b.position.lerpVectors(from.p,b.position,w);b.quaternion.slerpQuaternions(from.q,b.quaternion,w);}if(t>=1)transition=null;}
  for(let i=0;i<rest.length;i++){previous[i].p.copy(rest[i].b.position);previous[i].q.copy(rest[i].b.quaternion);}
  avatar.updateMatrixWorld(true);
 }
 function dispose(){if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(model);avatar.removeFromParent();const gs=new Set(),ms=new Set(),ss=new Set(),ts=new Set();model.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.skeleton)ss.add(o.skeleton);for(const m of [].concat(o.material??[])){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});gs.forEach(x=>x.dispose());ms.forEach(x=>x.dispose());ss.forEach(x=>x.dispose());ts.forEach(x=>x.dispose());}
 return Object.freeze({character:'golge',avatar,model,pelvis:bones.get('pelvis'),update,dispose,modelHeight,walkDuration:walk.duration,walkingProfile});
}

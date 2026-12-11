// Original 11 December Gölge GLB adapter. Independent of the legacy procedural rig.
export const GOLGE_MODEL_URL=new URL('./Golge_GUNCEL_ORTAK_CORE.glb',import.meta.url).href;
export const GOLGE_ASSET=Object.freeze({bytes:19260448,sha256:'3f02a7fcb9024341d09e7138395e0063e21885c9b34103c16607006378a103a8'});
const aliases={root:'root',pelvis:'pelvis',spine:'spine',chest:'chest',neck:'neck',head:'head'};
for(const [side,suffix] of [['left','L'],['right','R']])for(const [joint,target] of Object.entries({shoulder:'shoulder',elbow:'elbow',hand:'wrist',hip:'hip',knee:'knee',foot:'ankle'}))aliases[side+'_'+joint]=target+'_'+suffix;
export async function loadGolgeCityActor({THREE,loader,url=GOLGE_MODEL_URL,signal,fetchImpl=globalThis.fetch,cryptoImpl=globalThis.crypto}={}){
 if(!loader?.parseAsync||!cryptoImpl?.subtle)throw Error('Golge requires GLTFLoader and SHA-256');
 const res=await fetchImpl(url,{signal});if(!res.ok)throw Error('Golge HTTP '+res.status);
 const bytes=await res.arrayBuffer(),view=new DataView(bytes);
 if(bytes.byteLength!==GOLGE_ASSET.bytes||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength)throw Error('Unexpected Golge GLB');
 const hash=Array.from(new Uint8Array(await cryptoImpl.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 if(hash!==GOLGE_ASSET.sha256||signal?.aborted)throw Error('Golge asset integrity or cancellation');
 const actor=createGolgeCityActor({THREE,gltf:await loader.parseAsync(bytes,new URL('.',url).href)});
 if(signal?.aborted){actor.dispose();throw Error('Golge load cancelled');}return actor;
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
 normalization.scale.setScalar(scale);normalization.position.y=-bounds.min.y*scale;normalization.add(model);avatar.add(normalization);
 const rest=[...bones.values()].map(b=>({b,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}));
 const mixer=new T.AnimationMixer(model),blinkAction=mixer.clipAction(blink),walkAction=mixer.clipAction(walk);
 for(const a of [blinkAction,walkAction]){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;a.play();a.paused=true;}
 const wrap=(t,d)=>((t%d)+d)%d,euler=new T.Euler(),q=new T.Quaternion();
 // Only walking upper-body pitch is limited; all leg tracks and blink morphs remain intact.
 const torsoLimits={spine:2.5,chest:2};const invRest=new T.Quaternion(),rel=new T.Quaternion(),angles=new T.Euler(0,0,0,'XYZ');
 const previous=rest.map(({b})=>({p:b.position.clone(),q:b.quaternion.clone()}));
 let disposed=false,lastWalking=null,lastTime=null,transition=null;
 function stabilizeTorso(){for(const [name,limit] of Object.entries(torsoLimits)){const r=rest.find(x=>x.b===bones.get(name));rel.copy(invRest.copy(r.q).invert()).multiply(r.b.quaternion);angles.setFromQuaternion(rel,'XYZ');const max=limit*Math.PI/180;angles.x=Math.max(-max,Math.min(max,angles.x));r.b.quaternion.copy(r.q).multiply(rel.setFromEuler(angles));}}
 function update({pose,yaw=0,faceTime=0,walkPhase=null}={}){
  if(disposed||!pose||![yaw,faceTime].every(Number.isFinite))throw Error('Invalid Golge frame');
  avatar.rotation.y=yaw;
  const walking=Number.isFinite(walkPhase);
  const dt=lastTime===null?0:Math.max(0,Math.min(.1,faceTime-lastTime));lastTime=faceTime;
  if(lastWalking!==null&&walking!==lastWalking)transition={elapsed:0,from:previous.map(v=>({p:v.p.clone(),q:v.q.clone()}))};
  lastWalking=walking;
  // Reset mixer bindings before applying procedural joints to avoid stale gait rotations.
  walkAction.enabled=true;walkAction.setEffectiveWeight(walking?1:0);
  for(const {b,p,q,s} of rest){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(s);}
  blinkAction.time=wrap(faceTime,blink.duration);walkAction.time=walking?wrap(walkPhase,1)*walk.duration:0;mixer.update(0);
  if(walking)stabilizeTorso();
  if(!walking){
   for(const [source,target] of Object.entries(aliases)){const b=bones.get(target),r=rest.find(x=>x.b===b),a=pose.joints?.[source];b.quaternion.copy(r.q);if(Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))b.quaternion.multiply(q.setFromEuler(euler.set(...a,'XYZ')));}
   const root=bones.get('root'),r=rest.find(x=>x.b===root),p=pose.root??[0,0,0];root.position.copy(r.p);if(p.length===3&&p.every(Number.isFinite))root.position.add(new T.Vector3(...p).multiplyScalar(1/scale));
  }
  // Crossfade the actual last displayed skeletal pose across walk/stop boundaries.
  // Face morphs are intentionally outside this blend; no bone scaling is introduced.
  if(transition){transition.elapsed+=dt;const t=Math.min(1,transition.elapsed/.18),w=t*t*(3-2*t);for(let i=0;i<rest.length;i++){const b=rest[i].b,from=transition.from[i];b.position.lerpVectors(from.p,b.position,w);b.quaternion.slerpQuaternions(from.q,b.quaternion,w);}if(t>=1)transition=null;}
  for(let i=0;i<rest.length;i++){previous[i].p.copy(rest[i].b.position);previous[i].q.copy(rest[i].b.quaternion);}
  avatar.updateMatrixWorld(true);
 }
 function dispose(){if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(model);avatar.removeFromParent();const gs=new Set(),ms=new Set(),ss=new Set(),ts=new Set();model.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.skeleton)ss.add(o.skeleton);for(const m of [].concat(o.material??[])){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});gs.forEach(x=>x.dispose());ms.forEach(x=>x.dispose());ss.forEach(x=>x.dispose());ts.forEach(x=>x.dispose());}
 return Object.freeze({character:'golge',avatar,model,pelvis:bones.get('pelvis'),update,dispose,modelHeight,walkDuration:walk.duration});
}

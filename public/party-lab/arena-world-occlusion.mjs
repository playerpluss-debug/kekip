// Batch known immutable opaque siblings inside a single occludable building.
// On fade, fall back to its original meshes so transparency sorting is unchanged.
export function batchOpaqueBuilding(T,root){
 const groups=new Map(),batches=[];let original=0,closed=false;
 for(const o of root.children){
  if(!o.isMesh||o.isInstancedMesh||!o.userData.kingdomStatic||!o.visible||Array.isArray(o.material)||o.material.transparent)continue;
  o.updateMatrix();if(o.matrix.determinant()<=0)continue;
  const key=[o.geometry.uuid,o.material.uuid,o.castShadow,o.receiveShadow,o.renderOrder,o.layers.mask].join(':');
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
 }
 for(const list of groups.values()){
  if(list.length<3)continue;
  const first=list[0],batch=new T.InstancedMesh(first.geometry,first.material,list.length);
  batch.name='Building opaque batch';batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.renderOrder=first.renderOrder;batch.layers.mask=first.layers.mask;
  list.forEach((o,i)=>{batch.setMatrixAt(i,o.matrix);o.visible=false;});
  batch.computeBoundingBox();batch.computeBoundingSphere();root.add(batch);
  original+=list.length;batches.push({batch,list});
 }
 function setFaded(faded){if(closed)return;for(const {batch,list} of batches){batch.visible=!faded;for(const o of list)o.visible=faded;}}
 return {stats:{original,batches:batches.length,saved:original-batches.length},setFaded,dispose(){
  if(closed)return;setFaded(true);closed=true;for(const {batch} of batches){batch.removeFromParent();batch.dispose();}
 }};
}
// Fade buildings intersecting the camera-to-subject segments, not entire shared batches.
export function meshOccluder(T,root,{batching=null}={}){
 const bounds=new T.Box3().setFromObject(root);const original=new Map(),clones=new Map();let value=1;
 function restore(){for(const [o,v] of original){o.material=v.material;o.castShadow=v.castShadow;}for(const m of clones.values())m.dispose();original.clear();clones.clear();batching?.setFaded(false);}
 return {bounds,enabled:()=>!!root.parent&&root.visible,refresh:()=>bounds.setFromObject(root),setOpacity(alpha){if(Math.abs(alpha-value)<.003&&alpha<.995)return;value=alpha;if(alpha>=.995){restore();value=1;return;}
  if(!original.size){batching?.setFaded(true);root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const old=o.material;original.set(o,{material:old,castShadow:o.castShadow});let m=clones.get(old);if(!m){m=old.clone();m.transparent=true;m.depthWrite=false;clones.set(old,m);}o.material=m;o.castShadow=false;});}
  for(const [old,m] of clones)m.opacity=alpha*old.opacity;
 },dispose(){restore();batching?.dispose();value=1;}};
}
// Keep the local player visible while watching another turn or a shared hit.
import {CARD_MS} from './crown-stunts.mjs';
export function boardSubjects(network,t){
 const s=network.stats,cue=s.cardCue;
 const slots=new Set([s.you,s.visual?.presented,s.visual?.followSlot]);
 if(s.phase==='moving'||s.phase==='property-action')slots.add(s.activeSlot);
 if(cue&&t>=cue.start&&t-cue.start<CARD_MS*1.23){
  slots.add(cue.slot);slots.add(cue.target);
  for(const slot of cue.victims??[])slots.add(slot);
 }
 return [...slots].filter(Number.isInteger).map(slot=>network.getPawn(slot)).filter(Boolean);
}
export function createBoardOcclusion(T){
 const fixed=[],values=new Map(),origin=new T.Vector3(),target=new T.Vector3(),hit=new T.Vector3();
 const probes=[];
 let dynamic=[],age=0;
 const reset=e=>{e.setOpacity(1);values.delete(e);};
 function update(camera,subjects,dt){
  age+=dt;camera.getWorldPosition(origin);
  let count=0;
  for(const pawn of Array.isArray(subjects)?subjects:[subjects]){
   if(!pawn)continue;
   pawn.getWorldPosition(target);
   const height=pawn.userData.label?.position.y||1.95;
   for(const fraction of [.30,.88]){
    const probe=probes[count]??={ray:new T.Ray()};
    const {ray}=probe;
    ray.origin.copy(origin);ray.direction.subVectors(target,origin);ray.direction.y+=height*fraction;
    const distance=ray.direction.length();if(distance<.1)continue;
    ray.direction.multiplyScalar(1/distance);probe.limit=(distance-.1)**2;count++;
   }
  }
  if(!count){for(const e of values.keys())reset(e);return;}
  for(const e of [...fixed,...dynamic]){
   if(!e.enabled()){if(values.has(e))reset(e);continue;}
   if(dynamic.includes(e)&&age>.12)e.refresh?.();
   let intersects=false;
   for(let i=0;i<count;i++){
    const {ray,limit}=probes[i];
    if(ray.intersectBox(e.bounds,hit)&&hit.distanceToSquared(origin)<limit){intersects=true;break}
   }
   const before=values.get(e)??1,goal=intersects?.24:1;
   const next=goal+(before-goal)*Math.exp(-Math.max(dt,.016)*12);
   if(!intersects&&next>.99){if(values.has(e))reset(e);}
   else{values.set(e,next);e.setOpacity(next);}
  }
  if(age>.12)age=0;
 }
 return {add(e){fixed.push(e)},setDynamic(next){for(const e of dynamic)if(!next.includes(e))reset(e);dynamic=next},update,
  dispose(){for(const e of [...fixed,...dynamic]){e.setOpacity(1);e.dispose?.()}values.clear()}};
}

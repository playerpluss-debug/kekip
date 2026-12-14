// Fade buildings intersecting the camera-to-local-character segment, not entire shared batches.
export function meshOccluder(T,root){
 const bounds=new T.Box3().setFromObject(root);const original=new Map(),clones=new Map();let value=1;
 function restore(){for(const [o,v] of original){o.material=v.material;o.castShadow=v.castShadow;}for(const m of clones.values())m.dispose();original.clear();clones.clear();}
 return {bounds,enabled:()=>!!root.parent&&root.visible,refresh:()=>bounds.setFromObject(root),setOpacity(alpha){if(Math.abs(alpha-value)<.003&&alpha<.995)return;value=alpha;if(alpha>=.995){restore();value=1;return;}
  if(!original.size)root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const old=o.material;original.set(o,{material:old,castShadow:o.castShadow});let m=clones.get(old);if(!m){m=old.clone();m.transparent=true;m.depthWrite=false;clones.set(old,m);}o.material=m;o.castShadow=false;});
  for(const [old,m] of clones)m.opacity=alpha*old.opacity;
 },dispose(){restore();value=1;}};
}
export function createBoardOcclusion(T){
 const fixed=[],values=new Map(),ray=new T.Ray(),origin=new T.Vector3(),target=new T.Vector3(),delta=new T.Vector3(),hit=new T.Vector3();let dynamic=[],age=0;
 const reset=e=>{e.setOpacity(1);values.delete(e);};
 return {add(e){fixed.push(e);},setDynamic(next){for(const e of dynamic)if(!next.includes(e))reset(e);dynamic=next;},update(camera,pawn,dt){
  if(!pawn){for(const e of values.keys())reset(e);return;}
  age+=dt;camera.getWorldPosition(origin);pawn.getWorldPosition(target);target.y+=Math.max(.9,(pawn.userData.label?.position.y||1.95)*.6);
  delta.subVectors(target,origin);const distance=delta.length();if(distance<.01)return;ray.set(origin,delta.multiplyScalar(1/distance));
  for(const e of [...fixed,...dynamic]){if(!e.enabled()){if(values.has(e))reset(e);continue;}
   if(dynamic.includes(e)&&age>.12)e.refresh?.();const intersects=ray.intersectBox(e.bounds,hit)&&hit.distanceTo(origin)<distance-.1;
   const before=values.get(e)??1,goal=intersects ? .24 : 1,next=goal+(before-goal)*Math.exp(-Math.max(dt,.016)*12);
   if(!intersects&&next>.99){if(values.has(e))reset(e);}else{values.set(e,next);e.setOpacity(next);}
  }if(age>.12)age=0;
 },dispose(){for(const e of [...fixed,...dynamic]){e.setOpacity(1);e.dispose?.();}values.clear();}};
}

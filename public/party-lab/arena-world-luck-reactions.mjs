// Hall-only reactions, applied after the normal actor pose. No permanent model changes.
export function createLuckReactions(T){
 const saved=new Map(),rigs=new WeakMap(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),target=new T.Vector3(),q=new T.Quaternion(),parent=new T.Quaternion();
 function restore(slot){const entry=saved.get(slot);if(!entry)return;for(const [bone,rotation] of entry)bone.quaternion.copy(rotation);saved.delete(slot);}
 function clear(){for(const slot of saved.keys())restore(slot);}
 function rig(actor){if(!rigs.has(actor)){const arms=['R','L'].map(side=>['shoulder_','elbow_','wrist_'].map(name=>actor.root.getObjectByName(name+side)));rigs.set(actor,arms);}return rigs.get(actor)}
 function apply(slot,actor,kind,weight,heading){
  restore(slot);if(!actor?.root||weight<=0)return false;const arms=rig(actor);if(arms.some(arm=>arm.some(j=>!j?.isBone)))return false;
  const originals=arms.flatMap(arm=>arm.slice(0,2).map(j=>[j,j.quaternion.clone()]));saved.set(slot,originals);actor.root.updateWorldMatrix(true,true);
  const lift=kind==='winner'?1.0:kind==='safe'?.85:.28,spread=kind==='red'||kind==='timeout'?.20:.52,forward=kind==='red'||kind==='timeout'?.38:.12;
  for(const [i,arm] of arms.entries()){
   arm[0].getWorldPosition(target);const side=i===0?-1:1;
   target.x+=Math.cos(heading)*side*spread+Math.sin(heading)*forward;target.z+=-Math.sin(heading)*side*spread+Math.cos(heading)*forward;target.y+=lift;
   for(let pass=0;pass<3;pass++)for(const joint of [arm[1],arm[0]]){joint.getWorldPosition(a);arm[2].getWorldPosition(b);b.sub(a);c.copy(target).sub(a);if(b.lengthSq()<1e-8||c.lengthSq()<1e-8)continue;q.setFromUnitVectors(b.normalize(),c.normalize());joint.parent.getWorldQuaternion(parent);q.premultiply(parent.clone().invert()).multiply(parent);joint.quaternion.premultiply(q).normalize();actor.root.updateWorldMatrix(true,true);}
  }
  for(const [joint,original] of originals){const solved=joint.quaternion.clone();joint.quaternion.copy(original).slerp(solved,Math.min(1,weight))}
  actor.root.updateWorldMatrix(true,true);return true;
 }
 return {apply,restore,clear};
}

// Start the local pose clock on the first rendered frame, not on socket receipt.
// Preserve a visible sample of the reaction when software rendering skips its
// entire time window. Authoritative phases and deadlines remain server-owned.
export function createLuckVisualClock(){
 let origin=null,last=null;
 return {reset(){origin=null;last=null},sample(t,phase){
  if(origin===null){origin=t;last=16;return last}
  let elapsed=Math.max(last,t-origin+16);
  if(phase==='reveal'&&last<=680&&elapsed>=1580)elapsed=1130;
  else if(phase==='reveal'&&elapsed===680)elapsed=696;
  last=elapsed;return elapsed;
 }};
}

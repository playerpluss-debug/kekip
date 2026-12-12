// Measure the actual deformed foot geometry rather than ankle height.
// Foot topology stays fixed for an actor. Cache only the vertex membership,
// never the animated sole heights; all motion calibrations share this scan.
const soleProbes=new WeakMap();
export function createGeceSoleProbe(T,actor){
 const cached=soleProbes.get(actor);if(cached)return cached;
 const sides=['L','R'],groups={L:[],R:[]},v=new T.Vector3();
 const ankles=Object.fromEntries(sides.map(side=>[side,actor.model.getObjectByName('ankle_'+side)]));
 if(sides.some(side=>!ankles[side]?.isBone))throw Error('Missing Gece ankle bones');
 function descends(node,ancestor){for(let n=node;n;n=n.parent)if(n===ancestor)return true;return false;}
 actor.model.traverse(mesh=>{
  const pos=mesh.geometry?.getAttribute('position');if(!mesh.isMesh||!pos||!mesh.visible)return;
  const si=mesh.geometry.getAttribute('skinIndex'),sw=mesh.geometry.getAttribute('skinWeight');
  for(const side of sides){
   const indices=[];
   if(mesh.isSkinnedMesh&&si&&sw){
    const footBones=new Set(mesh.skeleton.bones.map((bone,i)=>descends(bone,ankles[side])?i:-1).filter(i=>i>=0));
    if(!footBones.size)continue;
    for(let i=0;i<pos.count;i++){
     let weight=0;
     for(let j=0;j<4;j++){if(footBones.has(si.getComponent(i,j)))weight+=sw.getComponent(i,j);}
     if(weight>=.5)indices.push(i);
    }
   }else if(!mesh.isSkinnedMesh&&descends(mesh,ankles[side])){
    for(let i=0;i<pos.count;i++)indices.push(i);
   }
   if(indices.length)groups[side].push({mesh,indices});
  }
 });
 const counts=Object.freeze(Object.fromEntries(sides.map(side=>[side,groups[side].reduce((n,x)=>n+x.indices.length,0)])));
 if(!counts.L||!counts.R)throw Error('No weighted sole geometry: '+JSON.stringify(counts));
 function measure(){
  actor.avatar.updateWorldMatrix(true,true);
  const result={};
  for(const side of sides){
   let min=Infinity;
   for(const {mesh,indices} of groups[side]){
    for(const i of indices){mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);min=Math.min(min,v.y);}
   }
   if(!Number.isFinite(min))throw Error('Invalid sole geometry '+side);
   result[side==='L'?'left':'right']=min;
  }
  return result;
 }
 const probe=Object.freeze({counts,measure});soleProbes.set(actor,probe);return probe;
}

// A failed sole measurement must not prevent playback of the selected clip.
export function createLocomotionGroundProbe(T,actor){
 try{const probe=createGeceSoleProbe(T,actor);probe.measure();return {...probe,method:'skinned-sole',warning:null};}
 catch(error){const left=actor.model.getObjectByName('ankle_L'),right=actor.model.getObjectByName('ankle_R'),v=new T.Vector3();if(!left?.isBone||!right?.isBone)throw error;return {counts:{L:0,R:0},method:'ankle-estimate',warning:String(error),measure(){actor.avatar.updateWorldMatrix(true,true);return {left:left.getWorldPosition(v).y,right:right.getWorldPosition(v).y};}};}
}

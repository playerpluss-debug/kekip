// Isolated retargeting bridge for the approved Gece V73 GLB.
// Uses its actual 42-bone bind hierarchy, never mutates the loaded model,
// its materials, facial morphs or existing directional animation clips.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createEmbeddedWalking} from './avatar30-mixamo.mjs';

const aliases={root:'root',pelvis:'pelvis',spine:'spine',chest:'chest',neck:'neck',head:'head'};
for(const [side,suffix] of [['left','L'],['right','R']]){
 for(const [target,source] of [['shoulder','shoulder'],['elbow','elbow'],['hand','wrist'],['hip','hip'],['knee','knee'],['foot','ankle']])aliases[side+'_'+target]=source+'_'+suffix;
}
export const GECE_WALK_BINDINGS=Object.freeze(aliases);
const controlled=Object.keys(aliases).filter(n=>n!=='root'&&n!=='head'&&n!=='neck');

export function createGeceWalkingPreview(actor){
 if(!actor?.avatar||!actor?.model)throw new TypeError('Gece GLB actor required');
 const original=actor.model.getObjectByName('root');
 if(!original?.isBone)throw Error('Gece root bone missing');
 actor.avatar.updateWorldMatrix(true,true);
 const avatar=new T.Group(),normalization=new T.Group();avatar.add(normalization);
 const relative=actor.avatar.matrixWorld.clone().invert().multiply(original.parent.matrixWorld);
 relative.decompose(normalization.position,normalization.quaternion,normalization.scale);
 const bones=[],byOriginal=new Map(),reverse=new Map(Object.entries(aliases).map(([a,b])=>[b,a]));
 function cloneBone(src,parent){
  const dst=new T.Bone();dst.name=reverse.get(src.name)??src.name;
  // Gece V73 bind nodes contain translation only. Do not capture a live
  // directional action's quaternion as the rest pose.
  dst.position.copy(src.position);dst.quaternion.identity();dst.scale.set(1,1,1);
  if(src.name==='root')dst.position.set(0,0,0);
  parent.add(dst);bones.push(dst);byOriginal.set(src.name,dst);
  for(const child of src.children)if(child.isBone)cloneBone(child,dst);
  return dst;
 }
 const root=cloneBone(original,normalization);
 if(bones.length!==42||Object.values(aliases).some(n=>!byOriginal.has(n)))throw Error('Unexpected Gece bind skeleton');
 avatar.updateMatrixWorld(true);
 const bind=new Map(bones.map(b=>[b.name,b.quaternion.clone()]));
 const clip=createEmbeddedWalking([{avatar,root,bones,character:'gece-glb-preview'}],{slipCorrection:false});
 let disposed=false;
 function sample(phase){
  if(disposed||!Number.isFinite(phase))throw Error('Invalid Gece preview sample');
  clip.sample(phase*clip.duration);
  const joints={};
  for(const name of controlled){
   const b=byOriginal.get(aliases[name]);
   joints[aliases[name]]=bind.get(name).clone().invert().multiply(b.quaternion).normalize().toArray();
  }
  // Root offset is provided separately; original baked direction and city
  // position remain authoritative. Head and neck rotations are not exported.
  return {joints,rootOffset:root.position.toArray()};
 }
 return Object.freeze({duration:clip.duration,boneCount:bones.length,bindings:GECE_WALK_BINDINGS,sample,contactWeights(phase){if(disposed||!Number.isFinite(phase))throw Error('Invalid contact phase');return clip.contactWeights(phase*clip.duration);},dispose(){if(disposed)return;disposed=true;clip.dispose();avatar.clear();}});
}

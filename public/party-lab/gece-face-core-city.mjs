// Opt-in bridge: does not replace the default city factory.
import {prepareGeceFaceCandidate,mountGeceFaceCore} from './gece-face-core-mount.mjs';
export const FACE_CORE_CITY_VERSION='3.9-preview';
export function commonBlinkAt(time){
 if(!Number.isFinite(time))throw new RangeError('Invalid face time');
 const p=((time%4.6)+4.6)%4.6;
 if(p<3.7||p>4.04)return 0;
 const t=p-3.7;
 return Math.max(0,Math.min(1,t<=.14?t/.14:1-(t-.14)/.20));
}
function disposeCandidate(candidate){
 const gs=new Set(),ms=new Set(),ts=new Set();
 candidate.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});
 for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const t of ts)t.dispose();
}
export function attachGeceFaceCoreActor(THREE,actor,candidate){
 if(!actor?.model||!actor.avatar||typeof actor.update!=='function'||typeof actor.dispose!=='function')throw Error('Invalid existing Gece actor');
 prepareGeceFaceCandidate(THREE,candidate);
 candidate.traverse(o=>{
  if(!o.isMesh||/^eye_/.test(o.name)||!o.material?.isMeshStandardMaterial)return;
  o.material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight = mix(outgoingLight, diffuseColor.rgb * 0.98, 0.70);\n#include <opaque_fragment>');};
  o.material.customProgramCacheKey=()=> 'gece-facecore-soft-skin-v37';o.material.needsUpdate=true;
 });
 const mounted=mountGeceFaceCore(THREE,actor.model,candidate);
 let disposed=false,active=true;
 return Object.freeze({...actor,faceCoreVersion:FACE_CORE_CITY_VERSION,faceCoreCosmeticsReady:false,
 update(frame={}){if(disposed)throw Error('Actor disposed');const result=actor.update(frame);if(active)mounted.setBlink(commonBlinkAt(frame.faceTime??0));return result;},
 detachFaceCore(){if(!active)return;mounted.detach();active=false;},
 get faceCoreActive(){return active;},
 dispose(){if(disposed)return;disposed=true;try{if(active)mounted.detach();active=false;disposeCandidate(candidate);}finally{actor.dispose();}}
 });
}

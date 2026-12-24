// Opt-in bridge: does not replace the default city factory.
import {prepareGeceFaceCandidate,mountGeceFaceCore} from './gece-face-core-mount.mjs?v=505';
import {unifyGeceSkin} from './gece-face-core-skin.mjs?v=50';
export const FACE_CORE_CITY_VERSION='4.6.1-preview';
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
 const skin=unifyGeceSkin(THREE,actor.model,candidate);
 let mounted;
 try{mounted=mountGeceFaceCore(THREE,actor.model,candidate);}catch(error){skin.restore();throw error;}
 const legacyMeshes=mounted.hidden.map(name=>actor.model.getObjectByName(name)).filter(Boolean);
 actor.setLegacyFaceActive?.(false);
 const suppressLegacy=()=>{for(const mesh of legacyMeshes)mesh.visible=false;};suppressLegacy();
 let disposed=false,active=true;
 return Object.freeze({...actor,faceCoreVersion:candidate.userData.naturalContinuousNeck?'5.0.5-preview':FACE_CORE_CITY_VERSION,faceCoreCosmeticsReady:false,faceCoreSkinReport:skin.report,
 update(frame={}){if(disposed)throw Error('Actor disposed');const result=actor.update(frame);if(active){suppressLegacy();mounted.setBlink(commonBlinkAt(frame.faceTime??0));}return result;},
 detachFaceCore(){if(!active)return;mounted.detach();skin.restore();actor.setLegacyFaceActive?.(true);active=false;},
 get faceCoreActive(){return active;},
 dispose(){if(disposed)return;disposed=true;try{if(active){mounted.detach();skin.restore();actor.setLegacyFaceActive?.(true);}active=false;disposeCandidate(candidate);}finally{actor.dispose();}}
 });
}

export const FACE_CORE_PREVIEW_ASSET=Object.freeze({url:new URL('./gece/Gece_FaceCore_332.glb?asset=ba8512dd7c80637fd016e0f841c93044cc4d880554e6a73b27d90b4e4ec43dcf',import.meta.url).href,bytes:13509736,sha256:'ba8512dd7c80637fd016e0f841c93044cc4d880554e6a73b27d90b4e4ec43dcf'});
export const NATURAL_FACE_ASSET=Object.freeze({url:new URL('./gece/Gece_Natural_50.glb?asset=3a8548757934ce78955b34e9c7530d06914476ebd8a755bec3f4c713b6863b47',import.meta.url).href,bytes:13509692,sha256:'3a8548757934ce78955b34e9c7530d06914476ebd8a755bec3f4c713b6863b47'});
// Validate and parse the independent face asset. Mounting still requires a
// fully prepared body. Dispose a decoded face on failure/cancellation.
async function loadFaceCandidate({loader,signal,natural=false,fetchImpl=globalThis.fetch,cryptoImpl=globalThis.crypto}={}){
 const asset=natural?NATURAL_FACE_ASSET:FACE_CORE_PREVIEW_ASSET;
 let candidate;
 try{
  if(signal?.aborted)throw Error('Face preview cancelled');
  const res=await fetchImpl(asset.url,{signal});if(!res.ok)throw Error('Optional face asset HTTP '+res.status);
  const bytes=await res.arrayBuffer();if(bytes.byteLength!==asset.bytes)throw Error('Unexpected face asset size');
  const digest=Array.from(new Uint8Array(await cryptoImpl.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  if(digest!==asset.sha256)throw Error('Unexpected face asset hash');
  if(signal?.aborted)throw Error('Face preview cancelled');
  candidate=(await loader.parseAsync(bytes,new URL('.',asset.url).href)).scene;
  if(signal?.aborted)throw Error('Face preview cancelled');
  return candidate;
 }catch(error){if(candidate&&!candidate.parent)disposeCandidate(candidate);throw error;}
}
// Single-consumer preparation handle. No unhandled rejection while the other
// model loads; dispose also aborts a still-pending decode and frees late output.
export function prepareGeceFaceAsset(options={}){
 const controller=new AbortController(),parent=options.signal;
 const abort=()=>controller.abort();parent?.addEventListener('abort',abort,{once:true});if(parent?.aborted)abort();
 let closed=false,claimed=false,candidate=null;
 const task=loadFaceCandidate({...options,signal:controller.signal}).then(scene=>{
  if(closed||controller.signal.aborted){disposeCandidate(scene);return {error:Error('Face preview cancelled')};}
  candidate=scene;return {scene};
 },error=>({error}));
 return Object.freeze({
  async take(){const result=await task;if(closed||claimed||controller.signal.aborted)throw Error('Face preview cancelled');if(result.error)throw result.error;claimed=true;candidate=null;return result.scene;},
  dispose(){if(closed)return;closed=true;parent?.removeEventListener('abort',abort);controller.abort();if(candidate){disposeCandidate(candidate);candidate=null;}}
 });
}
// Existing callers without a preparation handle retain the sequential behavior.
export async function loadGeceFaceCorePreview({THREE,loader,actor,signal,natural=false,fetchImpl=globalThis.fetch,cryptoImpl=globalThis.crypto,preparedFace=null}={}){
 let candidate;
 try{
  if(signal?.aborted)throw Error('Face preview cancelled');
  candidate=preparedFace?await preparedFace.take():await loadFaceCandidate({loader,signal,natural,fetchImpl,cryptoImpl});
  if(signal?.aborted)throw Error('Face preview cancelled');
  return attachGeceFaceCoreActor(THREE,actor,candidate);
 }catch(error){
  if(candidate&&!candidate.parent)disposeCandidate(candidate);
  if(signal?.aborted){actor.dispose();throw error;}
  console.warn('Face Core preview fallback',error);
  return actor;
 }
}

// Shared one-shot social animation overlay for Gece and Golge.
// The city action clock is authoritative; the overlay never changes world position.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createDirectionRetargeter} from './avatar30-mixamo.mjs?v=8';
const names=['pelvis','spine','chest','neck','head','left_shoulder','left_elbow','left_hand','left_hip','left_knee','left_foot','right_shoulder','right_elbow','right_hand','right_hip','right_knee','right_foot'];
const aliases={root:'root',pelvis:'pelvis',spine:'spine',chest:'chest',neck:'neck',head:'head'};
for(const [side,suffix] of [['left','L'],['right','R']])for(const [joint,name] of Object.entries({shoulder:'shoulder',elbow:'elbow',hand:'wrist',hip:'hip',knee:'knee',foot:'ankle'}))aliases[side+'_'+joint]=name+'_'+suffix;
export const EMOTE_CLOCKS=Object.freeze({wave:2.4,clap:2.4,cheer:1.8,dance:4.8});
// Add extracted Mixamo direction records here ONLY after reviewing the FBX.
// Record: {name,sha256,duration,frames:[seconds...],encoded:base64 signed int8
// [bind + sampled frames][17 joints][xyz],lift:[normalized hip heights...] (optional)}.
// Keeping this registry empty prevents failed requests and startup calibration.
export const EMOTE_CLIPS=Object.freeze({});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export function createEmoteSource(record){
 if(!record||!Number.isFinite(record.duration)||record.duration<=0||record.duration>30||!Array.isArray(record.frames)||record.frames.length<2||record.frames.length>1801||record.frames[0]!==0||Math.abs(record.frames.at(-1)-record.duration)>1e-5||record.frames.some((v,i)=>!Number.isFinite(v)||i>0&&v<=record.frames[i-1]))throw Error('Invalid emote timing');
 const n=record.frames.length;
 const bytes=Int8Array.from(atob(record.encoded),c=>c.charCodeAt(0));
 if(bytes.length!==(n+1)*names.length*3)throw Error('Invalid emote direction data');
 for(let i=0;i<bytes.length;i+=3)if(bytes[i]===0&&bytes[i+1]===0&&bytes[i+2]===0)throw Error('Empty emote direction');
 if(record.lift&&(!Array.isArray(record.lift)||record.lift.length!==n||record.lift.some(v=>!Number.isFinite(v)||v<0||v>1)))throw Error('Invalid emote lift');
 const vector=(f,i)=>new T.Vector3().fromArray(bytes,(f*names.length+i)*3).normalize();
 function indices(t){const f=clamp(t,0,record.duration);let a=0,b=n-1;while(b-a>1){const m=(a+b)>>1;if(record.frames[m]<=f)a=m;else b=m;}return [a,b,(f-record.frames[a])/(record.frames[b]-record.frames[a])];}
 return {duration:record.duration,bones:65,tracks:0,missing:[],loop:false,soleContact:false,slipCorrection:false,restDirections:new Map(names.map((name,i)=>[name,vector(0,i)])),
 frame(t){const [a,b,u]=indices(t);return new Map(names.map((name,i)=>[name,vector(a+1,i).lerp(vector(b+1,i),u).normalize()]));},
 flightLift(t){if(!record.lift)return 0;const [a,b,u]=indices(t);return T.MathUtils.lerp(record.lift[a],record.lift[b],u);},dispose(){}};
}
export function createCityEmotes(actor,records=EMOTE_CLIPS){
 const original=actor.model?.getObjectByName('root');
 if(!original?.isBone)throw Error('Emote rig root missing');
 actor.avatar.updateWorldMatrix(true,true);
 const normalizationMatrix=actor.avatar.matrixWorld.clone().invert().multiply(original.parent.matrixWorld);
 const reverse=new Map(Object.entries(aliases).map(([a,b])=>[b,a]));
 const targets=Object.values(aliases).filter(n=>n!=='root').map(name=>({name,b:actor.model.getObjectByName(name)}));
 if(targets.some(t=>!t.b?.isBone))throw Error('Emote target bone missing');
 // Snapshot the approved bind skeleton before any live animation changes it.
 function snapshot(b){return {name:b.name,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone(),children:b.children.filter(c=>c.isBone).map(snapshot)};}
 const bind=snapshot(original),clips=new Map(),failed=new Set();let saved=null,disposed=false;
 function restore(){if(!saved)return;original.position.copy(saved.root);for(let i=0;i<targets.length;i++)targets[i].b.quaternion.copy(saved.q[i]);saved=null;actor.avatar.updateMatrixWorld(true);}
 function prepare(kind){
  if(clips.has(kind))return clips.get(kind);
  const record=records[kind],source=createEmoteSource(record),avatar=new T.Group(),normalization=new T.Group(),bones=[],byName=new Map();avatar.add(normalization);normalizationMatrix.decompose(normalization.position,normalization.quaternion,normalization.scale);
  function clone(src,parent){const b=new T.Bone();b.name=reverse.get(src.name)??src.name;b.position.copy(src.p);b.quaternion.copy(src.q);b.scale.copy(src.s);parent.add(b);bones.push(b);byName.set(src.name,b);src.children.forEach(c=>clone(c,b));return b;}
  const root=clone(bind,normalization);avatar.updateMatrixWorld(true);
  const clip=createDirectionRetargeter([{avatar,root,bones,character:actor.character+'-emote-'+kind}],source);
  const result={clip,root,avatar,byName,record};clips.set(kind,result);return result;
 }
 function has(kind){return !disposed&&Object.hasOwn(EMOTE_CLOCKS,kind)&&Object.hasOwn(records,kind)&&!!records[kind]&&!failed.has(kind);}
 function apply(kind,age){
  if(!has(kind)||!Number.isFinite(age))return false;
  restore();const duration=EMOTE_CLOCKS[kind],t=clamp(age,0,duration);
  try{
   const {clip,root,byName,record}=prepare(kind);
   const w=smooth(t/.16)*smooth((duration-t)/.22);
   if(w<=0)return false;
   saved={root:original.position.clone(),q:targets.map(t=>t.b.quaternion.clone())};
   clip.sample(t/duration*record.duration);
   for(const target of targets){const q=byName.get(target.name).quaternion;if(![q.x,q.y,q.z,q.w].every(Number.isFinite))throw Error('Invalid emote pose');target.b.quaternion.slerp(q,w);}
   const height=root.position.y-bind.p.y;if(!Number.isFinite(height))throw Error('Invalid emote root');
   const parentScale=original.parent.getWorldScale(new T.Vector3()).y;
   const bound=.30*(actor.modelHeight||1)/Math.max(.0001,parentScale);
   original.position.y=saved.root.y+clamp(height,-bound,bound)*w;
   actor.avatar.updateMatrixWorld(true);return true;
  }catch(error){restore();failed.add(kind);const c=clips.get(kind);c?.clip.dispose();c?.avatar.clear();clips.delete(kind);console.warn('Optional Mixamo emote fallback',kind,error);return false;}
 }
 return Object.freeze({has,apply,restore,dispose(){if(disposed)return;restore();disposed=true;for(const c of clips.values()){c.clip.dispose();c.avatar.clear();}clips.clear();}});
}

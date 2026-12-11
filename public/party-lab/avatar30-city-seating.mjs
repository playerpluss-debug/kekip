// Shared seat overlay. Original character meshes and face animation stay intact.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createEmbeddedSeat,createSeatSource,SEAT_SOURCES} from './avatar30-mixamo-seat.mjs?v=1';
import {createLocomotionGroundProbe} from './gece-walk-sole.mjs?v=2';
import {SEAT} from './avatar30-motion.mjs?v=181';
const aliases={root:'root',pelvis:'pelvis',spine:'spine',chest:'chest',neck:'neck',head:'head'};
for(const [side,suffix] of [['left','L'],['right','R']])for(const [joint,name] of Object.entries({shoulder:'shoulder',elbow:'elbow',hand:'wrist',hip:'hip',knee:'knee',foot:'ankle'}))aliases[side+'_'+joint]=name+'_'+suffix;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export function seatPhase(action,time){if(!Number.isFinite(time))return null;const u=clamp(time/SEAT.duration,0,1);if(action==='sitting')return {kind:'sit',phase:u,anchor:smooth(u)};if(action==='standing')return {kind:'stand',phase:u,anchor:1-smooth(u)};if(action==='seated')return {kind:'seated',phase:Math.max(0,time-SEAT.duration)/SEAT_SOURCES.seated.duration,anchor:1};return null;}
export function createCitySeating(actor){
 const original=actor.model.getObjectByName('root'),expected=actor.character==='gece'?42:20;
 if(!original?.isBone)throw Error('Seat root missing');
 actor.avatar.updateWorldMatrix(true,true);
 const avatar=new T.Group(),normalization=new T.Group();avatar.add(normalization);
 actor.avatar.matrixWorld.clone().invert().multiply(original.parent.matrixWorld).decompose(normalization.position,normalization.quaternion,normalization.scale);
 const bones=[],byName=new Map(),reverse=new Map(Object.entries(aliases).map(([a,b])=>[b,a]));
 function clone(src,parent){const b=new T.Bone();b.name=reverse.get(src.name)??src.name;b.position.copy(src.position);b.quaternion.copy(src.quaternion);b.scale.copy(src.scale);parent.add(b);bones.push(b);byName.set(src.name,b);for(const child of src.children)if(child.isBone)clone(child,b);return b;}
 const root=clone(original,normalization);avatar.updateMatrixWorld(true);
 if(bones.length!==expected||Object.values(aliases).some(n=>!byName.has(n)))throw Error('Unexpected seat skeleton');
 const targets=Object.values(aliases).filter(n=>n!=='root').map(name=>({name,b:actor.model.getObjectByName(name),src:byName.get(name)}));
 const bind=bones.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}));
 const restRoot=original.position.clone(),parentScale=original.parent.getWorldScale(new T.Vector3()).y;
 if(!Number.isFinite(parentScale)||parentScale<=0||targets.some(t=>!t.b?.isBone))throw Error('Invalid seat rig');
 const head=byName.get('head'),neck=byName.get('neck'),restHead=head.quaternion.clone(),restNeck=neck.quaternion.clone();
 const records=new Map(),errors={};let saved=null,disposed=false;
 function remember(){saved={root:original.position.clone(),q:targets.map(t=>t.b.quaternion.clone())};}
 function restore(){if(!saved)return;original.position.copy(saved.root);for(let i=0;i<targets.length;i++)targets[i].b.quaternion.copy(saved.q[i]);saved=null;actor.avatar.updateMatrixWorld(true);}
 const sole=createLocomotionGroundProbe(T,actor),base=sole.measure(),floor=Math.min(base.left,base.right);

 const ankleL=actor.model.getObjectByName('ankle_L'),ankleR=actor.model.getObjectByName('ankle_R'),v=new T.Vector3();
 const ankleHeight=()=>{actor.avatar.updateMatrixWorld(true);return Math.min(ankleL.getWorldPosition(v).y,ankleR.getWorldPosition(v).y);},ankleFloor=ankleHeight();
 try{
  for(const kind of ['seated','sit','stand']){
   for(const {b,p,q,s} of bind){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(s);}avatar.updateMatrixWorld(true);
   let clip;try{
    const source=createSeatSource(kind);clip=createEmbeddedSeat([{avatar,root,bones,character:actor.character+'-'+kind}],kind);
    const N=kind==='seated'?36:32,poses=[],offsets=[];
    remember();
    for(let i=0;i<=N;i++){
     const u=i/N,t=kind==='sit'?T.MathUtils.lerp(1.55,3.25,u):kind==='stand'?T.MathUtils.lerp(.65,2.25,u):source.duration*u;
     clip.sample(t);head.quaternion.slerp(restHead,.85);neck.quaternion.slerp(restNeck,.7);
     const qs=targets.map(t=>t.src.quaternion.clone().normalize());
     if(qs.some(q=>![q.x,q.y,q.z,q.w].every(Number.isFinite)))throw Error('Non-finite seating pose');
     // Match both one-shot boundaries to the same seated pose; the other
     // boundary fades into the existing standing idle base at playback.
     if(kind!=='seated'){
      const seated=records.get('seated');if(!seated)throw Error('Missing seated reference');
      const w=kind==='sit'?smooth((u-.72)/.28):1-smooth(u/.28);
      for(let k=0;k<qs.length;k++)qs[k].slerp(seated.poses[0][k],w);
     }
     for(let k=0;k<targets.length;k++)targets[k].b.quaternion.copy(qs[k]);original.position.copy(restRoot);actor.avatar.updateMatrixWorld(true);
     let shift;try{const h=sole.measure();shift=(floor-Math.min(h.left,h.right))/parentScale;}catch{shift=(ankleFloor-ankleHeight())/parentScale;}
     if(!Number.isFinite(shift))throw Error('Invalid seating sole');
     poses.push(qs);offsets.push(clamp(shift,-.55*actor.modelHeight/parentScale,.55*actor.modelHeight/parentScale));
    }
    if(kind==='seated'){poses[N]=poses[0].map(q=>q.clone());offsets[N]=offsets[0];}
    records.set(kind,{N,poses,offsets,duration:source.duration});
   }catch(error){errors[kind]=String(error);}finally{restore();clip?.dispose();}
  }
 }finally{avatar.clear();}
 if(records.size!==3)throw Error('Incomplete seating clips '+JSON.stringify(errors));
 const profile=Object.freeze(Object.fromEntries([...records].map(([k,r])=>[k,{name:SEAT_SOURCES[k].name,duration:r.duration,samples:r.N+1}])));
 const q=new T.Quaternion();
 function apply(action,time){
  const state=seatPhase(action,time);if(disposed||!state)throw Error('Invalid seating sample');
  restore();remember();
  const {kind,phase}=state,r=records.get(kind),u=kind==='seated'?phase%1:phase,f=u*r.N,i=Math.min(r.N-1,Math.floor(f)),a=f-i;
  const strength=kind==='sit'?smooth(u/.18):kind==='stand'?1-smooth((u-.8)/.2):1;
  for(let k=0;k<targets.length;k++){q.slerpQuaternions(r.poses[i][k],r.poses[i+1][k],a);targets[k].b.quaternion.slerp(q,strength);}
  original.position.y=T.MathUtils.lerp(original.position.y,restRoot.y+T.MathUtils.lerp(r.offsets[i],r.offsets[i+1],a),strength);
  actor.avatar.updateMatrixWorld(true);return state;
 }
 return Object.freeze({profile,errors:Object.freeze(errors),apply,restore,dispose(){if(disposed)return;restore();disposed=true;records.clear();}});
}

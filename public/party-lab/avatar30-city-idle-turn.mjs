// Original GLB idle / stationary-turn overlay. City owns all yaw and movement.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createEmbeddedIdleTurn,createIdleTurnSource,IDLE_TURN_SOURCES} from './avatar30-mixamo-idle-turn.mjs?v=1';
import {createLocomotionGroundProbe} from './gece-walk-sole.mjs?v=2';
const aliases={root:'root',pelvis:'pelvis',spine:'spine',chest:'chest',neck:'neck',head:'head'};
for(const [side,suffix] of [['left','L'],['right','R']])for(const [joint,name] of Object.entries({shoulder:'shoulder',elbow:'elbow',hand:'wrist',hip:'hip',knee:'knee',foot:'ankle'}))aliases[side+'_'+joint]=name+'_'+suffix;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=v=>((v%1)+1)%1;
export function idleTurnWeight(progress){const x=clamp(progress,0,1);return Math.min(1,x/.18,(1-x)/.22);}
export function createCityIdleTurn(actor){
 const original=actor.model.getObjectByName('root'),expected=actor.character==='gece'?42:20;
 if(!original?.isBone)throw Error('Idle/turn root missing');
 actor.avatar.updateWorldMatrix(true,true);
 const avatar=new T.Group(),normalization=new T.Group();avatar.add(normalization);
 actor.avatar.matrixWorld.clone().invert().multiply(original.parent.matrixWorld).decompose(normalization.position,normalization.quaternion,normalization.scale);
 const bones=[],byName=new Map(),reverse=new Map(Object.entries(aliases).map(([a,b])=>[b,a]));
 function clone(src,parent){const b=new T.Bone();b.name=reverse.get(src.name)??src.name;b.position.copy(src.position);b.quaternion.copy(src.quaternion);b.scale.copy(src.scale);parent.add(b);bones.push(b);byName.set(src.name,b);for(const child of src.children)if(child.isBone)clone(child,b);return b;}
 const root=clone(original,normalization);avatar.updateMatrixWorld(true);
 if(bones.length!==expected||Object.values(aliases).some(n=>!byName.has(n)))throw Error('Unexpected idle/turn skeleton');
 const targets=Object.values(aliases).filter(n=>n!=='root').map(name=>({name,b:actor.model.getObjectByName(name),src:byName.get(name)}));
 const bind=bones.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}));
 const restRoot=original.position.clone(),parentScale=original.parent.getWorldScale(new T.Vector3()).y;
 if(!Number.isFinite(parentScale)||parentScale<=0||targets.some(t=>!t.b?.isBone))throw Error('Invalid idle/turn rig');
 const head=byName.get('head'),neck=byName.get('neck'),restHead=head.quaternion.clone(),restNeck=neck.quaternion.clone();
 const records=new Map(),errors={};let saved=null,disposed=false;
 function remember(){saved={root:original.position.clone(),q:targets.map(t=>t.b.quaternion.clone())};}
 function restore(){if(!saved)return;original.position.copy(saved.root);for(let i=0;i<targets.length;i++)targets[i].b.quaternion.copy(saved.q[i]);saved=null;actor.avatar.updateMatrixWorld(true);}
 const sole=createLocomotionGroundProbe(T,actor),base=sole.measure(),floor=Math.min(base.left,base.right);
 try{
  for(const kind of ['idle','left','right']){
   for(const {b,p,q,s} of bind){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(s);}avatar.updateMatrixWorld(true);
   let clip;try{
    const source=createIdleTurnSource(kind);clip=createEmbeddedIdleTurn([{avatar,root,bones,character:actor.character+'-'+kind}],kind);
    const N=kind==='idle'?36:28,poses=[],offsets=[];
    remember();
    for(let i=0;i<=N;i++){
     clip.sample(i/N*source.duration);head.quaternion.slerp(restHead,.88);neck.quaternion.slerp(restNeck,.8);
     const qs=targets.map(t=>t.src.quaternion.clone().normalize());
     if(qs.some(q=>![q.x,q.y,q.z,q.w].every(Number.isFinite)))throw Error('Non-finite idle/turn pose');
     let shift=0;
     if(kind!=='idle'){
      for(let k=0;k<targets.length;k++)targets[k].b.quaternion.copy(qs[k]);original.position.copy(restRoot);actor.avatar.updateMatrixWorld(true);
      try{const h=sole.measure();shift=(floor-Math.min(h.left,h.right))/parentScale;}catch{shift=0;}
      if(!Number.isFinite(shift))shift=0;
     }
     poses.push(qs);offsets.push(clamp(shift,-.08*actor.modelHeight/parentScale,.08*actor.modelHeight/parentScale));
    }
    if(kind==='idle'){
     // Add source motion relative to its first pose, not its human rest
     // stance. Keep approved feet, head, scale and facial animation intact.
     const start=poses[0].map(q=>q.clone().invert());
     for(let i=0;i<=N;i++)for(let k=0;k<targets.length;k++)poses[i][k].premultiply(start[k]).normalize();
     poses[N]=poses[0].map(q=>q.clone());
    }
    records.set(kind,{N,poses,offsets,duration:source.duration});
   }catch(error){errors[kind]=String(error);}finally{restore();clip?.dispose();}
  }
 }finally{avatar.clear();}
 if(!records.size)throw Error('Idle/turn clips unavailable '+JSON.stringify(errors));
 const profile=Object.freeze(Object.fromEntries([...records].map(([k,r])=>[k,{name:IDLE_TURN_SOURCES[k].name,duration:r.duration,samples:r.N+1}])));
 const temp=new T.Quaternion(),identity=new T.Quaternion();
 function apply(kind,phase,weight=1){
  if(disposed||!records.has(kind)||![phase,weight].every(Number.isFinite))throw Error('Invalid idle/turn sample');
  restore();remember();
  const r=records.get(kind),f=(kind==='idle'?wrap(phase):clamp(phase,0,1))*r.N,i=Math.min(r.N-1,Math.floor(f)),u=f-i;
  const strength=clamp(weight,0,1)*(kind==='idle'?1:idleTurnWeight(phase));
  for(let k=0;k<targets.length;k++){
   const {name,b}=targets[k];temp.slerpQuaternions(r.poses[i][k],r.poses[i+1][k],u);
   if(kind==='idle'){
    const gain=name==='spine'||name==='chest'?.75:/^(shoulder|elbow|wrist)_/.test(name)?.35:0;
    if(gain)b.quaternion.multiply(temp.slerp(identity,1-gain*strength)).normalize();
   }else b.quaternion.slerp(temp,strength);
  }
  if(kind!=='idle')original.position.y+=T.MathUtils.lerp(r.offsets[i],r.offsets[i+1],u)*strength;
  actor.avatar.updateMatrixWorld(true);
 }
 return Object.freeze({profile,errors:Object.freeze(errors),has:kind=>!disposed&&records.has(kind),apply,restore,dispose(){if(disposed)return;restore();disposed=true;records.clear();}});
}

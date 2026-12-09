// V79: opt-in GLB bridge. The city retains ownership of world position and collisions.
// The GLB clips encode direction on the root; do not apply an additional yaw.
export const GECE_MODEL_URL='./gece/Gece_V73_Uzak.glb';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=(x,n)=>((x%n)+n)%n;
const actions=Object.freeze({idle:'IdleBreath',walk:'Walk',run:'Run',jump:'Jump',runJump:'RunJump_Straight',sit:'SitDown',seated:'SeatedIdle',stand:'StandUp',carry:'CarryHold',pickup:'PickUp',putdown:'PutDown',cast:'FishCast',wait:'FishWait',reel:'FishReel',fishEnd:'FishEnd',wave:'Wave',clap:'Clap',cheer:'Cheer',dance:'Dance'});
const loops=new Set(['idle','walk','run','seated','carry','wait']);
export function clipName(action,yaw){
 if(!Object.hasOwn(actions,action)||!Number.isFinite(yaw))throw new RangeError('Invalid Gece action or yaw');
 const d=wrap(Math.round(yaw*4/Math.PI),8)*45;
 return 'Body_'+actions[action]+'_'+String(d).padStart(3,'0');
}
export function createGeceCityActor({THREE,gltf,modelHeight=1.75,transition=.16}){
 if(!THREE?.AnimationMixer||!gltf?.scene||!Array.isArray(gltf.animations)||!Number.isFinite(modelHeight)||modelHeight<=0)throw new TypeError('Invalid Gece GLB adapter');
 const model=gltf.scene,avatar=new THREE.Group(),clips=new Map(gltf.animations.map(c=>[c.name,c]));
 if(clips.size!==288)throw Error('Expected 288 distinct Gece clips');
 for(const name of Object.keys(actions))for(let d=0;d<8;d++)if(!clips.has(clipName(name,d*Math.PI/4)))throw Error('Missing Gece clip '+name);
 const facial=clips.get('Gece_Idle_Gaze_Blink');if(!facial)throw Error('Missing facial clip');
 const boneNames=new Set();model.traverse(o=>{if(o.isBone)boneNames.add(o.name);});
 if(boneNames.size!==42)throw Error('Expected 42 Gece bones');
 model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model,true),height=bounds.max.y-bounds.min.y;
 if(!Number.isFinite(height)||height<=0)throw Error('Invalid model height');
 const scale=modelHeight/height;
 model.scale.setScalar(scale);model.position.y=-bounds.min.y*scale;avatar.add(model);
 const mixer=new THREE.AnimationMixer(model),active=new Map();
 let current=null,previous=null,elapsed=transition,previousTime=0,lastPhase=0,disposed=false;
 const smooth=t=>t*t*(3-2*t);
 function setLayer(name,phase,weight){
  let a=active.get(name);if(!a){a=mixer.clipAction(clips.get(name));a.reset().setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.play();active.set(name,a);}
  a.enabled=true;a.paused=true;a.time=clamp(phase,0,1)*a.getClip().duration;a.setEffectiveWeight(weight);
 }
 function update({action='idle',yaw=0,phase=0,faceTime=0,dt=0}={}){
  if(disposed)throw Error('Gece actor disposed');
  if(![yaw,phase,faceTime,dt].every(Number.isFinite)||dt<0)throw RangeError('Invalid Gece frame');
  const name=clipName(action,yaw),p=loops.has(action)?wrap(phase,1):clamp(phase,0,1);
  if(name!==current){previous=current;previousTime=lastPhase;current=name;elapsed=0;}
  lastPhase=p;elapsed=Math.min(transition,elapsed+Math.min(.1,dt));
  const w=previous&&transition>0?smooth(elapsed/transition):1;
  const keep=new Set([current,facial.name]);
  if(previous&&w<1){keep.add(previous);setLayer(previous,previousTime,1-w);}else previous=null;
  setLayer(current,p,w);setLayer(facial.name,wrap(faceTime/facial.duration,1),1);
  for(const [n,a] of active)if(!keep.has(n)){a.stop();active.delete(n);}
  mixer.update(0);avatar.updateMatrixWorld(true);
  return {clip:current,phase:p,blend:w};
 }
 function dispose(){if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(model);avatar.removeFromParent();const gs=new Set(),ms=new Set(),ts=new Set();model.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const t of ts)t.dispose();active.clear();}
 return Object.freeze({avatar,model,update,dispose,character:'gece',modelHeight});
}

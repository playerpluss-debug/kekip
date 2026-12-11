// CC0 Quaternius fish display. Independent of avatar skeleton and approved motions.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
export const PREVIEW_FISH=Object.freeze({
 koi:Object.freeze({id:'koi',name:'Koi',file:'Koi.glb',lengthCm:42}),
 goldfish:Object.freeze({id:'goldfish',name:'Japon balığı',file:'Goldfish.glb',lengthCm:24}),
 clownfish:Object.freeze({id:'clownfish',name:'Palyaço balığı',file:'Clownfish.glb',lengthCm:18})
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function displayScale(visualLength,sourceLength,elapsed){
 if(![visualLength,sourceLength,elapsed].every(Number.isFinite)||visualLength<=0||sourceLength<=0)throw Error('Invalid fish scale');
 const u=clamp(elapsed/.28,0,1);return visualLength/sourceLength*(.7+.3*u*u*(3-2*u));
}
export function createFishDisplay(gltf){
 if(!gltf?.scene)throw Error('Missing fish GLB');
 const model=gltf.scene,group=new T.Group(),pivot=new T.Group();group.add(pivot);pivot.add(model);
 group.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(model,true),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(![size.x,size.y,size.z].every(x=>Number.isFinite(x)&&x>0)||size.z<size.x*.85)throw Error('Invalid fish geometry');
 // The converted source models use +Y up and longitudinal Z.
 model.position.sub(center);group.visible=false;
 const clip=gltf.animations.find(a=>/Out_Of_Water/i.test(a.name));
 if(!clip)throw Error('Missing out-of-water animation');
 const mixer=new T.AnimationMixer(model),action=mixer.clipAction(clip);
 action.setLoop(T.LoopRepeat,Infinity);action.play();
 // A restrained version of the original flop keeps the catch in the hands.
 action.setEffectiveWeight(.30);action.setEffectiveTimeScale(.65);
 let visible=false;
 function hide(){group.visible=false;visible=false;}
 function update({state,pose,forward,dt=0}){
  if(state?.phase!=='display'||!state.fishVisible||!pose?.grip||!pose.leftWrist?.isVector3||!pose.rightWrist?.isVector3){hide();return false;}
  const left=pose.leftWrist,right=pose.rightWrist,z=right.clone().sub(left);
  // Use shoulder direction if hands temporarily overlap during the blend.
  if(z.lengthSq()<1e-5)z.fromArray(pose.grip.lateral);
  z.setY(0).normalize();
  const y=new T.Vector3(0,1,0),x=new T.Vector3().crossVectors(y,z).normalize();
  group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
  const s=displayScale(pose.grip.visualLength,size.z,state.time);
  group.scale.setScalar(s);
  group.position.copy(left).add(right).multiplyScalar(.5);
  // Keep the catch above both palms and slightly in front of the fingers.
  group.position.y+=size.y*s*.26;
  const front=forward.clone().setY(0).normalize();
  group.position.addScaledVector(front,size.x*s*.14+.012);
  if(!visible){action.reset().setEffectiveWeight(.30).setEffectiveTimeScale(.65).play();visible=true;}
  mixer.update(clamp(dt,0,.05));group.visible=true;group.updateMatrixWorld(true);return true;
 }
 return Object.freeze({group,update,hide,clipName:clip.name,dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);group.removeFromParent();model.traverse(n=>{n.geometry?.dispose();for(const m of [].concat(n.material||[])){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});}});
}

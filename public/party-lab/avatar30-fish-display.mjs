// CC0 Quaternius fish display. Independent of avatar skeleton and approved motions.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
export const PREVIEW_FISH=Object.freeze({
 koi:Object.freeze({id:'koi',name:'Koi',file:'Koi.glb',lengthCm:42,weightKg:1.2}),
 goldfish:Object.freeze({id:'goldfish',name:'Japon balığı',file:'Goldfish.glb',lengthCm:24,weightKg:.32}),
 clownfish:Object.freeze({id:'clownfish',name:'Palyaço balığı',file:'Clownfish.glb',lengthCm:18,weightKg:.12})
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
 // Render the actual GLB once for its reward card, using the existing
 // renderer. No second WebGL context or external thumbnail is needed.
 function portrait(renderer){
  const oldParent=group.parent,oldVisible=group.visible,oldPosition=group.position.clone(),oldQuaternion=group.quaternion.clone(),oldScale=group.scale.clone();
  const oldSize=renderer.getSize(new T.Vector2()),oldRatio=renderer.getPixelRatio(),oldColor=renderer.getClearColor(new T.Color()).clone(),oldAlpha=renderer.getClearAlpha();
  const shot=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);
  shot.add(new T.HemisphereLight(0xfff3ff,0x817090,1.7));
  const key=new T.DirectionalLight(0xffebdd,2.6);key.position.set(4,5,3);shot.add(key);
  const fill=new T.DirectionalLight(0xe8dfff,.9);fill.position.set(-3,2,-4);shot.add(fill);
  try{
   shot.add(group);group.position.set(0,0,0);group.quaternion.identity();group.scale.setScalar(1);group.visible=true;group.updateMatrixWorld(true);
   const span=Math.max(size.z,size.y,size.x),half=Math.max(size.y*.7,size.z*.48,span*.48);
   camera.left=-half*1.45;camera.right=half*1.45;camera.top=half;camera.bottom=-half;camera.position.set(span*2.5,span*.45,span*.35);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
   renderer.setPixelRatio(1);renderer.setSize(320,220,false);renderer.setClearColor(0x000000,0);renderer.render(shot,camera);
   return renderer.domElement.toDataURL('image/png');
  }finally{
   group.removeFromParent();if(oldParent)oldParent.add(group);group.position.copy(oldPosition);group.quaternion.copy(oldQuaternion);group.scale.copy(oldScale);group.visible=oldVisible;group.updateMatrixWorld(true);
   renderer.setClearColor(oldColor,oldAlpha);renderer.setPixelRatio(oldRatio);renderer.setSize(oldSize.x,oldSize.y,false);
  }
 }
 return Object.freeze({group,update,hide,portrait,clipName:clip.name,dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);group.removeFromParent();model.traverse(n=>{n.geometry?.dispose();for(const m of [].concat(n.material||[])){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});}});
}

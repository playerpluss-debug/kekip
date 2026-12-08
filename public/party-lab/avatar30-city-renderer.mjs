// One transparent offscreen WebGL surface, reused for sequential city canvas draws.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createAvatar30Rig} from './avatar30-rig.mjs';
export function createAvatar30CityRenderer({resolution=256,maxActors=24}={}){
 if(!Number.isInteger(resolution)||resolution<64||resolution>512||!Number.isInteger(maxActors)||maxActors<1)throw new RangeError('Invalid renderer limits');
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.5,1.5,1.5,-1.5,.01,100);
 camera.position.set(0,3.1,6);camera.lookAt(0,1.05,0);camera.updateProjectionMatrix();
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:false});
 renderer.setPixelRatio(1);renderer.setSize(resolution,resolution,false);renderer.setClearColor(0,0);
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 scene.add(new T.HemisphereLight(0xfff1ee,0x6c537d,2));
 const key=new T.DirectionalLight(0xffe1c7,3.3);key.position.set(3,5,4);scene.add(key);
 const rim=new T.DirectionalLight(0xbca5ff,2.1);rim.position.set(-3,3,-3);scene.add(rim);
 const actors=new Map();let disposed=false,active=null;
 function remove(id){const rig=actors.get(id);if(!rig)return;if(active===rig)active=null;rig.dispose();actors.delete(id);}
 function draw(ctx,{id='local',character='golge',pose,yaw=0,x,y,height=108}={}){
  if(disposed||renderer.getContext().isContextLost()||!ctx||!pose||![yaw,x,y,height].every(Number.isFinite)||height<=0)return false;
  character=character==='gece'?'gece':'golge';
  let rig=actors.get(id);if(rig&&rig.character!==character){remove(id);rig=null;}
  if(!rig){if(actors.size>=maxActors)return false;rig=createAvatar30Rig(character);actors.set(id,rig);scene.add(rig.avatar);rig.avatar.visible=false;}
  if(active!==rig){if(active)active.avatar.visible=false;active=rig;rig.avatar.visible=true;}
  rig.avatar.rotation.y=yaw;rig.applyPose(pose);renderer.render(scene,camera);
  // Project the root ground point to anchor the sprite to the city's existing foot position.
  const ground=new T.Vector3(0,0,0).project(camera),top=new T.Vector3(0,1.75,0).project(camera);
  const size=height/Math.abs(top.y-ground.y)*2,footY=(1-ground.y)*size/2;
  ctx.drawImage(renderer.domElement,x-size/2,y-footY,size,size);return true;
 }
 function dispose(){if(disposed)return;disposed=true;for(const id of actors.keys())remove(id);renderer.dispose();renderer.forceContextLoss();}
 return Object.freeze({draw,remove,dispose,get actorCount(){return actors.size;}});
}

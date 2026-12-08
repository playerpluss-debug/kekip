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
 const actors=new Map(),rasters=new Map();let disposed=false,active=null;
 const stats={renders:0,hits:0};
 const ground=new T.Vector3(0,0,0).project(camera),top=new T.Vector3(0,1.75,0).project(camera);
 const sizeFactor=2/Math.abs(top.y-ground.y),footFactor=(1-ground.y)/2;
 function remove(id){const rig=actors.get(id);if(!rig)return;if(active===rig)active=null;rig.dispose();actors.delete(id);rasters.delete(id);}
 function draw(ctx,{id='local',character='golge',pose,yaw=0,x,y,height=108,cacheKey=null}={}){
  if(disposed||renderer.getContext().isContextLost()||!ctx||!pose||![yaw,x,y,height].every(Number.isFinite)||height<=0)return false;
  character=character==='gece'?'gece':'golge';
  let rig=actors.get(id);if(rig&&rig.character!==character){remove(id);rig=null;}
  if(!rig){if(actors.size>=maxActors)return false;rig=createAvatar30Rig(character);actors.set(id,rig);scene.add(rig.avatar);rig.avatar.visible=false;}
  let raster=rasters.get(id);
  const key=cacheKey==null?null:character+':'+yaw+':'+cacheKey;
  if(key!==null&&raster?.key===key){stats.hits++;}
  else{
   if(active!==rig){if(active)active.avatar.visible=false;active=rig;rig.avatar.visible=true;}
   rig.avatar.rotation.y=yaw;rig.applyPose(pose);renderer.render(scene,camera);stats.renders++;
   if(key!==null){
    if(!raster){const canvas=document.createElement('canvas');canvas.width=canvas.height=resolution;raster={canvas,ctx:canvas.getContext('2d'),key:null};rasters.set(id,raster);}
    raster.ctx.clearRect(0,0,resolution,resolution);raster.ctx.drawImage(renderer.domElement,0,0);raster.key=key;
   }else if(raster)raster.key=null;
  }
  const size=height*sizeFactor,footY=footFactor*size;
  ctx.drawImage(key!==null?raster.canvas:renderer.domElement,x-size/2,y-footY,size,size);return true;
 }
 function dispose(){if(disposed)return;disposed=true;for(const id of actors.keys())remove(id);renderer.dispose();renderer.forceContextLoss();}
 return Object.freeze({draw,remove,dispose,get actorCount(){return actors.size;},get stats(){return {...stats};}});
}

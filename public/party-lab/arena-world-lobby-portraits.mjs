import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadBoardActor} from './arena-world-actor.mjs?v=6-portrait';
// One temporary renderer, one actor at a time. Portraits use the actual saved model.
export function createLobbyPortraits(){
 let renderer=null,closed=false,queue=Promise.resolve();const cache=new Map(),abort=new AbortController();
 async function render(p){
  if(closed)throw Error('closed');renderer??=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(256,300,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,256/300,.01,100);scene.add(new T.HemisphereLight(0xf8e5ff,0x655478,2.1));const key=new T.DirectionalLight(0xffedd5,3);key.position.set(-3,5,4);scene.add(key);const fill=new T.DirectionalLight(0xc9b0ff,1.3);fill.position.set(3,2,-3);scene.add(fill);
  let actor;
  try{actor=await loadBoardActor({THREE:T,loader:new GLTFLoader(),character:p.character,appearance:p.appearance||{character:p.character,saved:false},useAccount:false,previewOnly:true,signal:abort.signal});if(closed)throw Error('closed');scene.add(actor.root);actor.update({dt:.03,mode:'idle',heading:0});actor.root.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(actor.root),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3()),h=Math.max(.1,size.y),distance=h/(2*Math.tan(camera.fov*Math.PI/360))*1.19;camera.position.set(center.x+h*.13,center.y+h*.06,center.z+distance);camera.lookAt(center);renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');
  }finally{actor?.dispose();}
 }
 return {get(p){const key=JSON.stringify([p.character,p.appearance||null]);if(cache.has(key))return cache.get(key);const result=queue.then(()=>render(p));queue=result.catch(()=>{});cache.set(key,result);result.catch(()=>cache.delete(key));while(cache.size>24)cache.delete(cache.keys().next().value);return result;},dispose(){closed=true;abort.abort();cache.clear();renderer?.dispose();renderer?.forceContextLoss();renderer=null;}};
}

import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadBoardActor} from './arena-world-actor.mjs?v=6-portrait';
// A shared renderer animates only visible outfits. Loading is serialized.
export function createLobbyPortraits(){
 let renderer=null,closed=false,queue=Promise.resolve();const cache=new Map(),abort=new AbortController();
 async function render(p){
  if(closed)throw Error('closed');renderer??=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(192,225,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,256/300,.01,100);scene.add(new T.HemisphereLight(0xf8e5ff,0x655478,2.1));const key=new T.DirectionalLight(0xffedd5,3);key.position.set(-3,5,4);scene.add(key);const fill=new T.DirectionalLight(0xc9b0ff,1.3);fill.position.set(3,2,-3);scene.add(fill);
  let actor;
  try{actor=await loadBoardActor({THREE:T,loader:new GLTFLoader(),character:p.character,appearance:p.appearance||{character:p.character,saved:false},useAccount:false,previewOnly:true,signal:abort.signal});if(closed)throw Error('closed');scene.add(actor.root);actor.update({dt:.03,mode:'idle',heading:0});actor.root.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(actor.root),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3()),h=Math.max(.1,size.y),distance=h/(2*Math.tan(camera.fov*Math.PI/360))*1.19;camera.position.set(center.x+h*.13,center.y+h*.06,center.z+distance);camera.lookAt(center);
   return {actor,scene,camera,views:new Set(),last:-Infinity};
  }catch(error){actor?.dispose();throw error}
 }
 const live=new Set(),still=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0;
 function paint(entry,t){
  const {actor,camera,scene,views}=entry;
  actor.update({mode:'idle',dt:Math.min(.1,(t-entry.last)/1000),heading:still.matches?0:.10*Math.sin(t*.001)});
  entry.last=t;renderer.render(scene,camera);
  for(const canvas of views){
   const g=canvas.getContext('2d');g.clearRect(0,0,192,225);g.drawImage(renderer.domElement,0,0);
  }
 }
 function loop(t){
  if(closed)return;
  for(const e of live){
   for(const view of e.views)if(!view.isConnected)e.views.delete(view);
   if(!e.views.size){live.delete(e);cache.delete(e.key);e.actor.dispose();continue}
   if(!document.hidden&&!still.matches&&t-e.last>=100&&[...e.views].some(v=>v.getClientRects().length))paint(e,t);
  }
  frame=live.size?requestAnimationFrame(loop):0;
 }
 return {async get(p,canvas){
  const key=JSON.stringify([p.character,p.appearance||null]);
  if(!cache.has(key)){
   const result=queue.then(()=>render(p));queue=result.catch(()=>{});cache.set(key,result);result.catch(()=>cache.delete(key));
  }
  const entry=await cache.get(key);if(closed)return;
  entry.key=key;live.add(entry);canvas.width=192;canvas.height=225;entry.views.add(canvas);
  paint(entry,performance.now());if(!frame)frame=requestAnimationFrame(loop);
 },dispose(){
  closed=true;cancelAnimationFrame(frame);abort.abort();
  for(const entry of live)entry.actor.dispose();
  live.clear();cache.clear();renderer?.dispose();renderer?.forceContextLoss();renderer=null
 }};
}

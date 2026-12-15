import {NPC_POSE_COUNTS} from './city-trade-npc-rig.mjs?v=1';
import {tradeLighting} from './city-trade-interior-finish.mjs?v=city-market-01';
/* Cache original butcher geometry as separate room/fixture sprites, once per visit lifecycle. */
import {createButcherInterior} from './city-butcher-interior-model.mjs?v=city-market-01';
const sprites=new Map();let task=null,phase='idle',error=null;
export function status(){return {phase,error,ready:sprites.size};}
export function prepare(){if(!task){phase='loading';task=build().then(()=>{phase='ready';}).catch(e=>{phase='failed';error=String(e.message||e);sprites.clear();console.warn('Kasap 3D',e);});}return task;}
async function build(){
 const T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
 const layout=globalThis.CityButcherLayout;if(!layout)throw Error('Kasap yerleşimi bulunamadı.');
 const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});let model;
 try{
 r.setPixelRatio(1);r.setClearColor(0,0);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;const light=tradeLighting('butcher');r.toneMappingExposure=light.exposure;
 const scene=new T.Scene();scene.add(new T.HemisphereLight(light.sky,light.ground,light.ambient));const sun=new T.DirectionalLight(light.key,light.power);sun.position.set(7,12,8);scene.add(sun);const fill=new T.DirectionalLight(light.fill,light.fillPower);fill.position.set(-6,5,-4);scene.add(fill);
 model=createButcherInterior(T,layout);
 function bake(id,group,anchor,ppu){
  scene.add(group);scene.updateMatrixWorld(true);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,150);
  camera.position.copy(anchor).add(new T.Vector3(5,4.0824829,5).normalize().multiplyScalar(60));camera.lookAt(anchor);camera.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(group).applyMatrix4(camera.matrixWorldInverse),pad=.12;
  camera.left=b.min.x-pad;camera.bottom=b.min.y-pad;
  const w=Math.ceil((b.max.x-b.min.x+2*pad)*ppu),h=Math.ceil((b.max.y-b.min.y+2*pad)*ppu);
  if(w<1||h<1||w>3072||h>3072)throw Error('Kasap görsel boyutu geçersiz.');
  camera.right=camera.left+w/ppu;camera.top=camera.bottom+h/ppu;camera.updateProjectionMatrix();r.setSize(w,h,false);r.render(scene,camera);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas yok');ctx.drawImage(r.domElement,0,0);const q=anchor.clone().project(camera);
  sprites.set(id,{canvas,ax:(q.x+1)*w/2,ay:(1-q.y)*h/2,ppu});
  group.removeFromParent();model.root.add(group);
 }
 bake('room',model.room,new T.Vector3(0,0,0),48);
 for(const o of layout.objects){const fixture=model.fixtures.get(o.id),anchor=new T.Vector3(o.x,0,o.y);bake(o.id,fixture,anchor,64);if(o.kind==='butcher-npc'&&fixture.userData.blink){fixture.userData.blink(true);bake(o.id+'-blink',fixture,anchor,64);fixture.userData.blink(false);}
 if(fixture.userData.pose){
  try{for(const [name,count] of Object.entries(NPC_POSE_COUNTS)){for(let i=0;i<count;i++){fixture.userData.pose(name,i);bake(o.id+'-'+name+'-'+i,fixture,anchor,64);}await new Promise(resolve=>setTimeout(resolve,0));}}
  finally{fixture.userData.pose('idle',0);}
 }await new Promise(resolve=>setTimeout(resolve,0));}
 }finally{
 const gs=new Set(),ms=new Set();model?.root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);});for(const g of gs)g.dispose();const textures=new Set();for(const m of ms){if(m.map)textures.add(m.map);m.dispose();}for(const texture of textures)texture.dispose();r.dispose();r.forceContextLoss();
 }
}
export function drawSprite(g,id,x,y,zoom,tile){const s=sprites.get(id);if(!s)return false;const k=zoom*tile*Math.SQRT2/s.ppu;g.drawImage(s.canvas,x-s.ax*k,y-s.ay*k,s.canvas.width*k,s.canvas.height*k);return true;}

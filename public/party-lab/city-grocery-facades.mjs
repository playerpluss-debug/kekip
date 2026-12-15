/* Grocery exterior: prepare four transparent 3D-derived facades once.
   The city projection is (x-y)*48, (x+y)*24. +Z corresponds to world +Y.
   No world registration, collision mutation or continuous renderer. */
import {createGroceryExterior} from './city-grocery-model.mjs?v=city-market-01';
export const FACINGS=Object.freeze({south:0,east:Math.PI/2,north:Math.PI,west:-Math.PI/2});
const SIZE=768, HALF=7.5, ELEV=Math.PI/6;
let task=null;
export function prepareGroceryFacades(){
 if(task)return task;
 task=build().catch(e=>{task=null;throw e;});
 return task;
}
async function build(){
 const T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 let model,scene;
 try{
 renderer.setSize(SIZE,SIZE,false);renderer.setPixelRatio(1);
 renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene=new T.Scene();model=createGroceryExterior(T);scene.add(model);
 const ambient=new T.HemisphereLight(0xf7e4ff,0x5c466b,1.12);scene.add(ambient);
 const sun=new T.DirectionalLight(0xffead0,2.65);sun.position.set(-6,11,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:30});sun.shadow.bias=-.00018;sun.shadow.normalBias=.018;scene.add(sun);
 const fill=new T.DirectionalLight(0xbca8ff,.64);fill.position.set(5,4,-4);scene.add(fill);
 const camera=new T.OrthographicCamera(-HALF,HALF,HALF,-HALF,.1,100);
 const target=new T.Vector3(0,2.0,0),d=22,a=Math.PI/4;
 camera.position.set(d*Math.cos(ELEV)*Math.sin(a),target.y+d*Math.sin(ELEV),d*Math.cos(ELEV)*Math.cos(a));
 camera.lookAt(target);camera.updateMatrixWorld();
 const projected=new T.Vector3(0,0,0).project(camera);
 const anchorX=(projected.x+1)*.5,anchorY=(1-projected.y)*.5;
 const entries={};
 for(const [facing,rotation] of Object.entries(FACINGS)){
 model.rotation.y=rotation;model.updateMatrixWorld(true);
 renderer.render(scene,camera);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=SIZE;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas açılamadı.');
 ctx.drawImage(renderer.domElement,0,0);
 const bounds=new T.Box3().setFromObject(model);
 const door=new T.Vector3(model.userData.entry.x,0,model.userData.entry.z).applyMatrix4(model.matrixWorld);
 entries[facing]=Object.freeze({canvas,anchorX,anchorY,pixelsPerWorldUnit:SIZE/(2*HALF),door:{x:door.x,y:door.z},bounds:{minX:bounds.min.x,maxX:bounds.max.x,minY:bounds.min.z,maxY:bounds.max.z}});
 }
 return Object.freeze(entries);
 }finally{
 const geometries=new Set(),materials=new Set();
 model?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});
 for(const g of geometries)g.dispose();const textures=new Set();for(const m of materials){if(m.map)textures.add(m.map);m.dispose();}for(const t of textures)t.dispose();
 renderer.dispose();renderer.forceContextLoss();
 }
}
// The scale parameter is the number of city world tiles per model unit.
// The renderer uses the same 2:1 ground projection; a point at the base origin
// is anchored exactly, including asymmetric side-display and entry geometry.
export function drawGroceryFacade(ctx,facade,x,y,scale=1,zoom=1){
 if(!facade?.canvas||!Number.isFinite(scale)||scale<=0||!Number.isFinite(zoom)||zoom<=0)return false;
 const size=SIZE*(48*Math.SQRT2)*scale*zoom/facade.pixelsPerWorldUnit;
 ctx.drawImage(facade.canvas,x-size*facade.anchorX,y-size*facade.anchorY,size,size);
 return true;
}

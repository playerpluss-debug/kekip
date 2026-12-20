import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {RoundedBoxGeometry} from 'https://esm.sh/three@0.170.0/examples/jsm/geometries/RoundedBoxGeometry.js?deps=three@0.170.0';
import {buildDistrict} from './districts.mjs';
import './atelier-home.js';

export function createRoomCards(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(256,256,false);
  const scene=new T.Scene(),light=new T.DirectionalLight(0xffe3c2,2.6);
  light.position.set(3,5,4);
  scene.add(light,new T.HemisphereLight(0xffedff,0x78627e,2));
  function draw(id){
    const g=new T.Group(), materials=new Map();
    scene.add(g);
    function mat(color,emissive=0){
      const key=color+'-'+emissive;
      if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,emissive,roughness:.82,emissiveIntensity:.48}));
      return materials.get(key);
    }
    function add(geo,x,y,z,color,em){
      const obj=new T.Mesh(geo,mat(color,em));
      obj.position.set(x,y,z);g.add(obj);return obj;
    }
    const model=globalThis.AtelierHome.models[id];
    const [,frame,cloth,gilt,accent]=globalThis.AtelierHome.themes[id.split('-')[0]];
    const B=(w,h,d,x,y,z,color=frame,r=.075,em=0)=>add(r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2,h/2,d/2)):new T.BoxGeometry(w,h,d),x,y,z,color,em);
    const C=(rt,rb,h,x,y,z,color=frame,em=0)=>add(new T.CylinderGeometry(rt,rb,h,20),x,y,z,color,em);
    const S=(r,x,y,z,color=cloth,sx=1,sy=1,sz=1,em=0)=>{
      const o=add(new T.SphereGeometry(r,16,12),x,y,z,color,em);
      o.scale.set(sx,sy,sz);return o;
    };
    try{
      buildDistrict({T,g,B,C,S,mat,...model,frame,cloth,gilt,accent});
      const bounds=new T.Box3().setFromObject(g),center=bounds.getCenter(new T.Vector3());
      const r=bounds.getSize(new T.Vector3()).length()*.54;
      const camera=new T.OrthographicCamera(-r,r,r,-r,.01,30);
      camera.position.copy(center).add(new T.Vector3(4,3.2,5));
      camera.lookAt(center);renderer.render(scene,camera);
      return renderer.domElement.toDataURL('image/webp',.86);
    }finally{
      scene.remove(g);
      g.traverse(o=>o.geometry?.dispose());
      for(const m of materials.values())m.dispose();
    }
  }
  return {draw,dispose(){renderer.dispose();renderer.forceContextLoss()}};
}

/* Quiet Lake Fishing — 3D Assets, CC0 1.0.
   https://3dassets.dev/packs/quiet-lake-fishing
   Optional decorative GLBs only. No economy, collisions or player model changes.
   Bake once into transparent 2D sprites; never create a renderer per frame. */
const sources=Object.freeze({net:22400,tackle:22412,bucket:22410,floats:22411,cooler:22407,rod:22406});
// User-selected local models take precedence. Original assets remain fallbacks.
const folder='./city-art/fish-shop-selected/';
const selected={
 merchant:['cozy-villager-fisherman.glb'],
 counter:['tackle-shop-counter.glb','counter'],
 trophyBass:['fish-trophy-mounts.glb','Trophy_Bass'],
 trophyMarlin:['fish-trophy-mounts.glb','Trophy_Marlin'],
 trophyGold:['fish-trophy-mounts.glb','Trophy_GoldenFish'],
 tackle:['low-poly-fishing-gear.glb','TackleBox'],
 bucket:['low-poly-fishing-gear.glb','Bucket'],
 cooler:['low-poly-fishing-gear.glb','Cooler'],
 net:['low-poly-fishing-gear.glb','LandingNet'],
 rod:['dock-fishingrod.glb'],floats:['dock-glassfloat.glb'],
 barrel:['dock-barrel.glb'],fishcrate:['dock-fishcrate.glb'],
 rope:['dock-ropecoil.glb'],storage:['crates_stacked.gltf']
};
const sprites=new Map();
export function portrait(){return sprites.get('merchant')?.canvas.toDataURL('image/png')||null;}

let loading=null,revision=0;
export function getRevision(){return revision;}
function disposeModel(model){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 model.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)materials.add(m);});
 for(const g of geometries)g.dispose();
 for(const m of materials){for(const v of Object.values(m))if(v?.isTexture)textures.add(v);m.dispose();}for(const texture of textures)texture.dispose();
}
async function load(){
 const [T,{GLTFLoader}]=await Promise.all([
  import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'),
  import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0')
 ]);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(320,320,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 const loader=new GLTFLoader(),buffers=new Map();
 function fetchBuffer(url,timeout){
  const key=String(url);
  if(!buffers.has(key))buffers.set(key,fetch(url,{signal:AbortSignal.timeout(timeout)}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer();}));
  return buffers.get(key);
 }
 // Fetch the local packs concurrently; render models one at a time on one WebGL context.
 for(const [file] of Object.values(selected)){const url=new URL(folder+file,location.href);fetchBuffer(url,6000).catch(()=>{});}

 try{
  for(const key of Object.keys(selected)){
   const id=sources[key];
   let model,full,detached=[];
   try{

    const [file,part]=selected[key];
    try{
     const url=new URL(folder+file,location.href);
     full=(await loader.parseAsync(await fetchBuffer(url,6000),new URL('.',url).href)).scene;
    }catch(error){
     if(!id)continue;
     full=(await loader.parseAsync(await fetchBuffer('https://cdn.3dassets.dev/assets/'+id+'/v1/model.glb',12000),'')).scene;
     model=full;
    }
    if(!model){
     model=full;
     if(part==='counter'){
      const group=full.getObjectByName('TackleShopCounter');
      if(!group)throw Error('Missing counter group');
      for(const child of [...group.children]){
       if(!/^(Counter_|CashBox|Bell_|Coin_)/.test(child.name)){
        group.remove(child);detached.push(child);
       }
      }
     }else if(part){
      const chosen=full.getObjectByName(part);
      if(!chosen)throw Error('Missing selected prop '+part);
      chosen.removeFromParent();chosen.position.set(0,0,0);
      model=chosen;
     }
    }
    model.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
    if(!Number.isFinite(size.length())||size.length()<=0)throw Error('Invalid prop geometry');
    model.position.sub(new T.Vector3(center.x,box.min.y,center.z));model.updateMatrixWorld(true);
    const scene=new T.Scene();scene.add(model);
    scene.add(new T.HemisphereLight(0xffeedb,0x776486,2.0));
    const keyLight=new T.DirectionalLight(0xffe2b5,3.2);keyLight.position.set(-3,6,4);scene.add(keyLight);
    const fill=new T.DirectionalLight(0xc9bcff,1.3);fill.position.set(4,3,-4);scene.add(fill);
    // Fit the complete projected model instead of assuming all source packs share one scale.
    const extent=Math.max(size.x,size.y,size.z),distance=Math.max(6,extent*3);
    const camera=new T.OrthographicCamera(-extent,extent,extent,-extent,.001,distance+extent*4);
    const target=new T.Vector3(0,size.y*.5,0),direction=(key==='merchant'?new T.Vector3(3.3,2.0,6):key.startsWith('trophy')?new T.Vector3(1.6,.7,6):new T.Vector3(5,4.0825,5)).normalize();
    camera.position.copy(target).addScaledVector(direction,distance);camera.lookAt(target);camera.updateMatrixWorld(true);
    const fitted=new T.Box3().setFromObject(model),view=fitted.clone().applyMatrix4(camera.matrixWorldInverse);
    const half=Math.max(view.max.x-view.min.x,view.max.y-view.min.y)*.56;
    const midX=(view.min.x+view.max.x)/2,midY=(view.min.y+view.max.y)/2;
    camera.left=midX-half;camera.right=midX+half;camera.bottom=midY-half;camera.top=midY+half;camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=320;const ctx=canvas.getContext('2d');ctx.drawImage(renderer.domElement,0,0);
    const pixels=ctx.getImageData(0,0,320,320).data;let l=320,r=-1,t=320,b=-1;
    for(let y=0;y<320;y++)for(let x=0;x<320;x++)if(pixels[(y*320+x)*4+3]>12){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
    if(r<l||b<t)throw Error('Empty prop image');
    l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(319,r+2);b=Math.min(319,b+2);
    const anchor=new T.Vector3(0,0,0).project(camera),cropped=document.createElement('canvas');cropped.width=r-l+1;cropped.height=b-t+1;
    cropped.getContext('2d').drawImage(canvas,l,t,cropped.width,cropped.height,0,0,cropped.width,cropped.height);
    sprites.set(key,{canvas:cropped,ax:(anchor.x+1)*160-l,ay:(1-anchor.y)*160-t});revision++;
   }catch(e){console.warn('Fish shop optional prop unavailable:',key,e);}
   finally{if(full&&full!==model)disposeModel(full);if(model)disposeModel(model);for(const child of detached)disposeModel(child);}
  }
 }finally{buffers.clear();renderer.dispose();renderer.forceContextLoss();}
}
export function prepare(){if(!loading)loading=load().catch(e=>console.warn('Fish shop asset preparation unavailable',e));return loading;}
export function draw(g,key,x,y,zoom,maxWidth,maxHeight,anchor='ground'){
 const sprite=sprites.get(key);if(!sprite)return false;
 const s=Math.min(maxWidth/sprite.canvas.width,maxHeight/sprite.canvas.height)*zoom;
 if(!Number.isFinite(s)||s<=0)return false;
 const ax=anchor==='center'?sprite.canvas.width/2:sprite.ax,ay=anchor==='center'?sprite.canvas.height/2:sprite.ay;
 g.drawImage(sprite.canvas,x-ax*s,y-ay*s,sprite.canvas.width*s,sprite.canvas.height*s);return true;
}

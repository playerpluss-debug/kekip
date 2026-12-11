/* Quiet Lake Fishing — 3D Assets, CC0 1.0.
   https://3dassets.dev/packs/quiet-lake-fishing
   Optional decorative GLBs only. No economy, collisions or player model changes.
   Bake once into transparent 2D sprites; never create a renderer per frame. */
const sources=Object.freeze({net:22400,tackle:22412,bucket:22410,floats:22411,cooler:22407,rod:22406});
// User-selected local models take precedence. Original assets remain fallbacks.
const folder='./city-art/fish-shop-selected/';
const selected={
 floor:['floor_wood_large.gltf'],floorDark:['floor_wood_large_dark.gltf'],
 rug:['quaternius-rug.gltf'],
 wallShelfSmall:['shelf_small.gltf'],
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
// 3D retail fixtures: the dimensions are the shared city collision footprints.
// Every shelf, item and cabinet in a fixture is rendered together with a depth buffer.
const retail=Object.freeze({
 'fish-rods':[1.65,5], 'fish-wall-stock':[3.1,1.55], 'fish-bait':[4.65,1.65],
 'fish-crates':[2.1,2.75], 'fish-counter':[3.85,1.30],
 'fish-tackle-display':[2.1,3], 'fish-storage':[2.25,3.35],
 'fish-front-cabinet-left':[3.1,1.65], 'fish-front-cabinet-right':[3.2,1.65],
 'fish-barrel':[1.45,1.45], 'fish-net':[1.55,1.7], 'fish-planter':[.85,.85]
});
const sprites=new Map(),fitAudit=new Map();
const merchantAngles=[-36,-24,-12,0,12,24,36];
export function merchantViewKey(yaw){
 const i=Math.max(0,Math.min(6,Math.round((Number.isFinite(yaw)?yaw:0)/12)+3));
 return i===3?'merchant':'merchantYaw'+merchantAngles[i];
}
// Source asset dimensions are X, Y (up), Z. Preserve proportions and never exceed a slot.
export function uniformModelFit(size,slot){
 if(!Array.isArray(size)||!Array.isArray(slot)||size.length!==3||slot.length!==3||![...size,...slot].every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid model dimensions');
 return Math.min(...slot.map((v,i)=>v/size[i]));
}
export function getAssetAudit(){return [...fitAudit.values()].map(x=>({...x,parts:x.parts.map(p=>({...p}))}));}
export function portrait(){return sprites.get('merchant')?.canvas.toDataURL('image/png')||null;}

let loading=null,revision=0,phase='idle',loadError=null;
const essential=['merchant','floor','rug',...Object.keys(retail)];
export function getStatus(){return {phase,error:loadError,ready:essential.filter(k=>sprites.has(k)),missing:essential.filter(k=>!sprites.has(k)),parts:getAssetAudit().flatMap(a=>a.parts.filter(p=>!p.ok).map(p=>({fixture:a.key,...p})))};}
export function getRevision(){return revision;}
export function has(key){return sprites.has(key);}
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
 const BAKE=512;renderer.setSize(BAKE,BAKE,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 const loader=new GLTFLoader(),buffers=new Map(),parsedSources=new Map(),composites=[];
 async function fetchWithRetry(url,timeout){
  let last;
  for(let attempt=0;attempt<3;attempt++){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),Math.max(12000,timeout)*(attempt+1));
   try{
    const r=await fetch(url,{signal:controller.signal,cache:attempt?'reload':'default'});
    if(!r.ok)throw Error('HTTP '+r.status+' '+url);
    return await r.arrayBuffer();
   }catch(e){last=e;}finally{clearTimeout(timer);}
  }
  throw last;
 }
 function fetchBuffer(url,timeout){
  const key=String(url);
  if(!buffers.has(key)){
   const task=fetchWithRetry(url,timeout).catch(e=>{buffers.delete(key);throw e;});
   buffers.set(key,task);
  }
  return buffers.get(key);
 }
 // Fetch the local packs concurrently; render models one at a time on one WebGL context.
 for(const file of [...Object.values(selected).map(a=>a[0]),'wall_shelves.gltf','shelf_large.gltf','table_long.gltf','table_medium.gltf','chair.gltf']){
  const url=new URL(folder+file,location.href);fetchBuffer(url,6000).catch(()=>{});
 }

 // A model is fitted to tile units; asset orientation is preserved unless a rack needs a quarter turn.
 async function loadPart(file,selector){
  const url=new URL(folder+file,location.href);
  const urlKey=String(url);
  if(!parsedSources.has(urlKey)){
   const task=fetchBuffer(url,15000).then(buf=>loader.parseAsync(buf,new URL('.',url).href)).then(gltf=>gltf.scene).catch(e=>{parsedSources.delete(urlKey);buffers.delete(urlKey);throw e;});
   parsedSources.set(urlKey,task);
  }
  // Clone transforms for every placement. Mesh buffers/materials are shared and freed only after all sprites are baked.
  const scene=(await parsedSources.get(urlKey)).clone(true);
  if(!selector)return scene;
  scene.updateMatrixWorld(true);
  const result=new T.Group();
  const parent=scene.getObjectByName('TackleShopCounter');
  if(selector instanceof RegExp&&parent){
   for(const child of [...parent.children])if(selector.test(child.name)){
    const matrix=child.matrixWorld.clone();result.add(child);matrix.decompose(child.position,child.quaternion,child.scale);
   }
  }else{
   const child=scene.getObjectByName(selector);
   if(child){const matrix=child.matrixWorld.clone();result.add(child);matrix.decompose(child.position,child.quaternion,child.scale);}
  }
  // The detached objects may share materials with the remainder. Defer cleanup until the composite is baked.
  result.userData.remainder=scene;
  if(!result.children.length)throw Error('No matching model parts: '+selector);
  return result;
 }
 async function buildRetail(key){
  const [w,d]=retail[key],root=new T.Group(),garbage=[],audit={key,width:w,depth:d,parts:[]};fitAudit.set(key,audit);
  const wood=0x976744,edge=0xc9965b,dark=0x573b37,purple=0x765589,brass=0xe3bb78;
  const mat=color=>new T.MeshStandardMaterial({color,roughness:.82});
  const box=(x,y,z,a,h,b,color)=>{const m=new T.Mesh(new T.BoxGeometry(a,h,b),mat(color));m.position.set(x,y+h/2,z);root.add(m);return m;};
  const cyl=(x,y,z,r,h,color)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,h,12),mat(color));m.position.set(x,y+h/2,z);root.add(m);return m;};
  async function place(file,selector,x,z,y,mw,md,mh,turn=0,tilt=0){
   try{
    const src=await loadPart(file,selector),wrap=new T.Group();if(src.userData.remainder)garbage.push(src.userData.remainder);
    wrap.add(src);src.rotation.y+=turn;src.rotation.z+=tilt;wrap.updateMatrixWorld(true);
    let b=new T.Box3().setFromObject(wrap),v=b.getSize(new T.Vector3());
    if(v.x<=0||v.y<=0||v.z<=0)throw Error('Empty asset');
    const f=uniformModelFit([v.x,v.y,v.z],[mw,mh,md]);
    if(!Number.isFinite(f)||f<=0)throw Error('Invalid model scale');wrap.scale.setScalar(f);
    wrap.updateMatrixWorld(true);b=new T.Box3().setFromObject(wrap);const center=b.getCenter(new T.Vector3());
    wrap.position.set(x-center.x,y-b.min.y,z-center.z);wrap.updateMatrixWorld(true);const fitted=new T.Box3().setFromObject(wrap),eps=.001;if(Math.abs(fitted.min.y-y)>eps||fitted.max.x>x+mw/2+eps||fitted.min.x<x-mw/2-eps||fitted.max.z>z+md/2+eps||fitted.min.z<z-md/2-eps||fitted.max.y>y+mh+eps)throw Error('Asset fit exceeds requested bounds');root.add(wrap);audit.parts.push({file,selector:String(selector),ok:true,scale:f,width:fitted.max.x-fitted.min.x,height:fitted.max.y-fitted.min.y,depth:fitted.max.z-fitted.min.z,support:y,bottom:fitted.min.y,top:fitted.max.y,minX:fitted.min.x,maxX:fitted.max.x,minZ:fitted.min.z,maxZ:fitted.max.z});return fitted.max.y;
   }catch(e){audit.parts.push({file,selector:String(selector),ok:false,error:String(e.message||e)});console.warn('Retail asset part',key,file,String(selector),e);return false;}
  }
  const shop='tackle-shop-counter.glb',gear='low-poly-fishing-gear.glb';
  const g=(part,x,z,y,mw,md,mh,turn=0,tilt=0)=>place(gear,part,x,z,y,mw,md,mh,turn,tilt);
  const dock=(name,x,z,y,mw,md,mh)=>place('dock-'+name+'.glb',null,x,z,y,mw,md,mh);
  const crate=(x,z,y,mw,md,mh)=>place('crates_stacked.gltf',null,x,z,y,mw,md,mh);
  // KayKit meshes contain real legs, bevelled planks and wood atlas details.
  const furniture=(name,x,z,y,mw,md,mh,turn=0)=>place(name+'.gltf',null,x,z,y,mw,md,mh,turn);
  async function table(name,x,z,mw,md,turn=0){
   const top=await furniture(name,x,z,0,mw,md,1.45,turn);
   if(top===false)return {x,z,w:mw,d:md,top:base(.62)};
   const p=audit.parts.at(-1);
   // KayKit tabletop edge is inset 0.025 source units; leave additional safety clearance.
   return {x,z,w:p.width*.90,d:p.depth*.90,top};
  }
  async function onTable(t,fn,fx,fz,fw,fd,mh){
   return fn(t.x+t.w*fx,t.z+t.d*fz,t.top,t.w*fw,t.d*fd,mh);
  }
  function base(height=.58){
   box(0,0,0,w-.1,.1,d-.1,dark);
   box(0,.1,0,w-.14,height-.14,d-.14,wood);
   box(0,height-.09,0,w,.09,d,edge);
   const n=Math.max(2,Math.round(w));
   for(let j=0;j<n;j++){
    const x=-w/2+(j+.5)*w/n;
    box(x,.16,d/2-.055,w/n-.1,Math.max(.1,height-.26),.06,purple);
    box(x,height*.56,d/2-.015,.12,.045,.045,brass);
   }return height;
  }
  if(key==='fish-counter'){
   // The source aquarium belongs on the counter: preserve its native relation to the worktop.
   const ok=await place(shop,/^(Counter_|CashBox|Bell_|Coin_|Tank_|TankFish_)/,0,0,0,w,d,2.70);
   if(ok===false){
    const t=await table('table_long',0,0,w,d,Math.PI/2);
    await onTable(t,(...a)=>place(shop,/^(CashBox|Bell_|Coin_)/,...a),-.22,0,.42,.80,.65);
    await onTable(t,(...a)=>place(shop,/^(Tank_|TankFish_)/,...a),.25,0,.43,.80,1.05);
   }
  }else if(key==='fish-rods'){
   // Keep original trough, bar and five complete rods in their authored relative positions.
   const ok=await place(shop,/^(Rod_[0-4]_|RodRack_)/,0,0,0,w*.92,d*.94,2.65,Math.PI/2);
   if(ok===false){
    for(let j=0;j<5;j++){
     const zz=d*(-.38+j*.19);
     if(await place(shop,new RegExp('^Rod_'+j+'_'),.05,zz,0,w*.62,d*.15,2.40,Math.PI/2)===false)await dock('fishingrod',.05,zz,0,w*.62,d*.15,2.40);
    }
   }
  }else if(key==='fish-wall-stock'){
   const shelf=await furniture('wall_shelves',0,-d*.08,0,w-.12,d*.76,2.95);
   if(shelf===false)base(.62);
  }else if(key==='fish-bait'){
   const t=await table('table_long',0,d*.08,w-.16,d*.84,Math.PI/2);
   // Products fit within the *actual* uniform-scaled tabletop, not the collision slot.
   await onTable(t,(...a)=>g('TackleBox',...a),-.29,0,.38,.76,.49);
   await onTable(t,(...a)=>place(shop,/^BaitTin/, ...a),.11,-.18,.22,.35,.39);
   await onTable(t,(...a)=>place(shop,'LineSpool', ...a),.28,.17,.23,.36,.36);
   for(let row=0;row<2;row++)for(let col=0;col<2;col++){
    const x=(col?1:-1)*w*.235,baseY=Math.max(1.12,t.top+.35)+row*.79;
    // The rear wall is at world y=0 and this fixture's center is y=1.15.
    const shelfScale=uniformModelFit([2,.45,.5],[w*.45,.55,d*.45]);
    const z=-1.15+.045+.5*shelfScale/2;
    const top=await furniture('shelf_large',x,z,baseY,w*.45,d*.45,.55);
    if(top===false)continue;
    const p=audit.parts.at(-1),sx=p.width*.90,sd=p.depth*.78;
    for(let i=0;i<2;i++){
     const n=col*2+i,px=x+(i?1:-1)*sx*.24;
     if(row===0)await place(shop,new RegExp('^Lure_'+n+'(?:_|$)'),px,z,top,sx*.40,sd,.35);
     else if(n<3)await place(shop,new RegExp('^Bobber_'+n+'_'),px,z,top,sx*.36,sd,.40);
     else await dock('glassfloat',px,z,top,sx*.36,sd,.40);
    }
   }
  }else if(key==='fish-tackle-display'){
   const t=await table('table_long',0,0,w*.94,d*.96);
   await onTable(t,(...a)=>g('TackleBox',...a),-.22,-.25,.43,.40,.48);
   await onTable(t,(...a)=>g('Cooler',...a),.22,-.25,.40,.40,.48);
   await onTable(t,(...a)=>g('Bucket',...a),-.22,.22,.40,.40,.48);
   await onTable(t,(...a)=>place(shop,/^TackleBox_Red/, ...a),.22,.22,.40,.40,.42);
  }else if(key==='fish-front-cabinet-left'){
   const t=await table('table_long',0,0,w*.96,d*.93,Math.PI/2);
   await onTable(t,crate,-.24,0,.42,.76,.65);
   await onTable(t,(...a)=>dock('fishcrate',...a),.24,0,.42,.76,.48);
  }else if(key==='fish-front-cabinet-right'){
   // Workbench with net gear; use the medium table and a separate floor barrel.
   const t=await table('table_medium',-w*.22,0,w*.49,d*.93);
   await onTable(t,(...a)=>g('TackleBox',...a),0,0,.76,.76,.50);
   await dock('barrel',w*.26,-d*.14,0,w*.38,d*.52,.87);
   await dock('ropecoil',w*.26,d*.32,0,w*.24,d*.24,.18);
  }else if(key==='fish-storage'){
   await crate(-w*.23,-d*.24,0,w*.46,d*.44,1.10);
   await crate(w*.23,d*.20,0,w*.45,d*.46,1.10);
   await dock('barrel',-w*.25,d*.30,0,w*.38,d*.30,.67);
  }else if(key==='fish-crates'){
   // Cooler has its own floor contact instead of being balanced on fish.
   await dock('fishcrate',0,-d*.28,0,w*.84,d*.39,.70);
   await dock('fishcrate',-w*.20,d*.15,0,w*.48,d*.37,.64);
   await g('Cooler',w*.24,d*.19,0,w*.44,d*.37,.64);
  }else if(key==='fish-barrel'){
   await dock('barrel',-w*.13,-d*.20,0,w*.68,d*.55,.86);
   await g('Bucket',w*.24,d*.29,0,w*.39,d*.36,.40);
  }else if(key==='fish-net'){
   const chair=await furniture('chair',-w*.21,d*.20,0,w*.47,d*.45,1.32,Math.PI/2);
   if(chair===false)await g('CampStool',-w*.21,d*.20,0,w*.47,d*.45,.62);
   // Source landing net is horizontal (long axis X). Stand it upright about Z.
   await g('LandingNet',w*.24,-d*.16,0,w*.42,d*.64,2.05,0,Math.PI/2);
   await dock('ropecoil',-w*.22,-d*.30,0,w*.39,d*.26,.20);
  }else if(key==='fish-planter'){
   cyl(0,0,0,.30,.33,purple);cyl(0,.30,0,.34,.06,edge);cyl(0,.34,0,.27,.035,dark);
   for(let i=0;i<7;i++){
    const a=i*2.4,xx=Math.cos(a)*.19,zz=Math.sin(a)*.19,yy=.60+(i%3)*.08;
    const stem=new T.Mesh(new T.CylinderGeometry(.018,.022,yy-.33,6),mat(0x5a9268));stem.position.set(xx,(yy+.33)/2,zz);root.add(stem);
    const flower=new T.Mesh(new T.IcosahedronGeometry(.105,1),mat([0xc694e3,0xe7b6ed,0x9c71c4][i%3]));flower.position.set(xx,yy,zz);root.add(flower);
   }
  }
  root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(root);audit.bounds={min:bounds.min.toArray(),max:bounds.max.toArray()};audit.missing=audit.parts.filter(p=>!p.ok).length;root.userData.remainders=garbage;return root;
 }
 try{
  for(const key of ['merchant','floor','fish-counter','fish-rods','fish-bait',...Object.keys(retail).filter(k=>!['fish-counter','fish-rods','fish-bait'].includes(k)),...Object.keys(selected).filter(k=>k!=='floor'&&k!=='merchant'),...merchantAngles.filter(a=>a!==0).map(a=>'merchantYaw'+a)]){
   const id=sources[key];
   let model,full,detached=[];
   try{

    if(retail[key]){model=await buildRetail(key);full=model;composites.push(model);}
    else{
    const [file,part]=selected[key.startsWith('merchantYaw')?'merchant':key];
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
    }
    model.updateMatrixWorld(true);
    const isMerchant=key.startsWith('merchant');
    if(key==='rug'){
     // Quaternius original geometry: keep both materials and fit uniformly into the central aisle.
     const v=new T.Box3().setFromObject(model).getSize(new T.Vector3());
     model.scale.multiplyScalar(uniformModelFit([v.x,v.y,v.z],[2.75,.12,3.95]));
     model.updateMatrixWorld(true);
    }
    const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
    if(!Number.isFinite(size.length())||size.length()<=0)throw Error('Invalid prop geometry');
    if(!retail[key])model.position.sub(new T.Vector3(center.x,key.startsWith('floor')?box.max.y:box.min.y,center.z));
    model.updateMatrixWorld(true);
    const scene=new T.Scene();
    if(isMerchant){
     const pivot=new T.Group();pivot.add(model);
     pivot.rotation.y=(key==='merchant'?0:Number(key.slice('merchantYaw'.length)))*Math.PI/180;
     scene.add(pivot);
    }else scene.add(model);
    scene.updateMatrixWorld(true);
    // Warm neutral shop light, with restrained cool bounce. Bake self-shadowing once.
    scene.add(new T.HemisphereLight(0xfff2dd,0x8b7992,1.65));
    const keyLight=new T.DirectionalLight(0xffe1b6,2.45);
    const lightSpan=Math.max(size.x,size.y,size.z,.5),focus=box.getCenter(new T.Vector3());
    if(!retail[key])focus.set(0,key.startsWith('floor')?-size.y*.5:size.y*.5,0);
    keyLight.target.position.copy(focus);
    keyLight.position.copy(focus).addScaledVector(new T.Vector3(-.65,1.6,-.9),lightSpan*2);
    scene.add(keyLight,keyLight.target);
    if(retail[key]){
     keyLight.castShadow=true;const sh=keyLight.shadow;
     sh.mapSize.set(1024,1024);sh.camera.left=-lightSpan;sh.camera.right=lightSpan;
     sh.camera.top=lightSpan;sh.camera.bottom=-lightSpan;sh.camera.near=.01;sh.camera.far=lightSpan*8;
     sh.camera.updateProjectionMatrix();sh.bias=-.00025;sh.normalBias=lightSpan*.003;
     model.traverse(o=>{if(o.isMesh){const materials=Array.isArray(o.material)?o.material:[o.material];o.castShadow=materials.every(m=>m&&!m.transparent&&m.opacity>=.95);o.receiveShadow=true;}});
    }
    const fill=new T.DirectionalLight(0xc4d2ff,.85);fill.position.set(4,3,5);scene.add(fill);
    // Fit the complete projected model instead of assuming all source packs share one scale.
    const extent=Math.max(size.x,size.y,size.z),distance=Math.max(6,extent*3);
    const camera=new T.OrthographicCamera(-extent,extent,extent,-extent,.001,distance+extent*4);
    const target=new T.Vector3(0,key.startsWith('floor')?-size.y*.5:size.y*.5,0),direction=(isMerchant?new T.Vector3(3.3,2.0,6):key.startsWith('trophy')?new T.Vector3(1.6,.7,6):new T.Vector3(5,4.0825,5)).normalize();
    camera.position.copy(target).addScaledVector(direction,distance);camera.lookAt(target);camera.updateMatrixWorld(true);
    const fitted=new T.Box3().setFromObject(model),view=fitted.clone().applyMatrix4(camera.matrixWorldInverse);
    // A fixed square around the grounded NPC prevents size changes when yaw changes.
    const half=isMerchant?Math.hypot(size.x,size.y,size.z)*.66:Math.max(view.max.x-view.min.x,view.max.y-view.min.y)*.56;
    const midX=isMerchant?0:(view.min.x+view.max.x)/2,midY=isMerchant?0:(view.min.y+view.max.y)/2;
    camera.left=midX-half;camera.right=midX+half;camera.bottom=midY-half;camera.top=midY+half;camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=BAKE;const ctx=canvas.getContext('2d');ctx.drawImage(renderer.domElement,0,0);
    const pixels=ctx.getImageData(0,0,BAKE,BAKE).data;let l=BAKE,r=-1,t=BAKE,b=-1;
    for(let y=0;y<BAKE;y++)for(let x=0;x<BAKE;x++)if(pixels[(y*BAKE+x)*4+3]>12){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
    if(r<l||b<t)throw Error('Empty prop image');
    l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(BAKE-1,r+2);b=Math.min(BAKE-1,b+2);
    const anchor=new T.Vector3(0,0,0).project(camera),cropped=document.createElement('canvas');cropped.width=r-l+1;cropped.height=b-t+1;
    cropped.getContext('2d').drawImage(canvas,l,t,cropped.width,cropped.height,0,0,cropped.width,cropped.height);
    keyLight.shadow.map?.dispose();
    sprites.set(key,{canvas:cropped,ax:(anchor.x+1)*BAKE/2-l,ay:(1-anchor.y)*BAKE/2-t,pixelsPerUnit:BAKE/(half*2),sourceHeight:size.y});revision++;
   }catch(e){console.warn('Fish shop optional prop unavailable:',key,e);}
   finally{
    // Composite sprites can reference a shared parsed GLB. Releasing its material/texture before other composites finish causes inconsistent rendering.
    if(retail[key]){/* shared resources stay alive until the entire bake ends */}
    else{if(full&&full!==model)disposeModel(full);if(model)disposeModel(model);for(const child of detached)disposeModel(child);}
   }
  }
 }finally{
  // Dispose each shared geometry/material/texture exactly once across source and generated fixture trees.
  const resources=new T.Group();for(const composite of composites)resources.add(composite);
  for(const source of await Promise.allSettled(parsedSources.values()))if(source.status==='fulfilled')resources.add(source.value);
  disposeModel(resources);parsedSources.clear();buffers.clear();renderer.dispose();renderer.forceContextLoss();
 }
}
export function prepare(){
 if(!loading){phase='loading';loading=load().then(()=>{phase=essential.every(k=>sprites.has(k))&&!getAssetAudit().some(a=>a.missing>0)?'ready':'partial';}).catch(e=>{phase='failed';loadError=String(e.message||e);console.warn('Fish shop asset preparation unavailable',e);});}
 return loading;
}
export function drawMerchant(g,x,y,zoom,yaw=0){
 const sprite=sprites.get(merchantViewKey(yaw))||sprites.get('merchant');
 if(!sprite)return false;
 // Source height is held constant across all views; both feet remain on the same world anchor.
 const scale=zoom*90/(sprite.pixelsPerUnit*sprite.sourceHeight);
 g.drawImage(sprite.canvas,x-sprite.ax*scale,y-sprite.ay*scale,sprite.canvas.width*scale,sprite.canvas.height*scale);return true;
}
export function draw(g,key,x,y,zoom,maxWidth,maxHeight,anchor='ground'){
 const sprite=sprites.get(key);if(!sprite)return false;
 const s=(anchor==='world'?Math.SQRT2*48/sprite.pixelsPerUnit:Math.min(maxWidth/sprite.canvas.width,maxHeight/sprite.canvas.height))*zoom;
 if(!Number.isFinite(s)||s<=0)return false;
 const ax=anchor==='center'?sprite.canvas.width/2:sprite.ax,ay=anchor==='center'?sprite.canvas.height/2:sprite.ay;
 g.drawImage(sprite.canvas,x-ax*s,y-ay*s,sprite.canvas.width*s,sprite.canvas.height*s);return true;
}

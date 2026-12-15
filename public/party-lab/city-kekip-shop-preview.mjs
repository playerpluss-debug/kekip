/* Boutique-only 3D turntable: no references to gameplay scene, renderer or rig. */
async function deps(character,faceCore=false){
 const [T,L,B,M]=await Promise.all([import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'),import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0'),character==='golge'?import('./golge-city-glb.mjs?v=7'):import('./gece-city-v79.mjs?v=168'),character==='golge'?import('./avatar30-motion.mjs'):Promise.resolve(null)]);
 const base=character==='golge'?B.loadGolgeCityActor:B.loadGeceCityActor;
 const loadActor=character==='gece'&&faceCore?async options=>{
  const actor=await base({...options,commonFaceBody:true});
  try{
   const {loadGeceFaceCorePreview}=await import('./gece-face-core-city.mjs?v=42');
   const result=await loadGeceFaceCorePreview({...options,actor,natural:true});
   if(!result.faceCoreActive)throw Error('New Gece preview unavailable');
   return result;
  }catch(error){actor.dispose();throw error;}
 }:base;
 return {T,loader:new L.GLTFLoader(),loadActor,idlePose:M?.idlePose};
}
export async function createShopTurntable({character='gece',signal,faceCore=false,dependencies=deps}={}){
 character=character==='golge'?'golge':'gece';
 const templates=new Map();
 let actor=null,renderer=null,closed=false,lost=false,lastAngle=NaN,lossHandler=null,productControl=null,faceClose=false;
 function dispose(){if(closed)return;closed=true;for(const source of templates.values())source.dispose();templates.clear();try{productControl?.dispose();}catch{}productControl=null;try{actor?.dispose();}catch{}if(renderer){try{renderer.domElement.removeEventListener('webglcontextlost',lossHandler);renderer.dispose();renderer.forceContextLoss();}catch{}}actor=null;renderer=null;}
 const check=()=>{if(signal?.aborted||closed)throw Error('Shop preview cancelled');};
 try{
  check();const {T,loader,loadActor,idlePose}=await dependencies(character,faceCore);check();actor=await loadActor({THREE:T,loader,signal});check();if(character==='gece'&&faceCore&&!actor.faceCoreActive)throw Error('Face Core preview mismatch');
  if(character==='golge'){const pose=idlePose(0);actor.update({pose,yaw:0,faceTime:0,standingIdle:true,idlePose:pose});}
  else actor.update({action:'idle',yaw:0,phase:0,faceTime:0,dt:0,immediate:true});
  const scene=new T.Scene();scene.add(actor.avatar);scene.add(new T.HemisphereLight(0xeee3ff,0x64516f,1.12));
  for(const [color,intensity,x,y,z] of [[0xffe8d8,2.45,-3.4,4.5,5],[0xdad4ff,.72,4,1.9,3.8],[0xc7afff,1.10,1.8,3.5,-4]]){const light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);}
  renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});renderer.setPixelRatio(1);renderer.setSize(320,320,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
  lossHandler=e=>{e.preventDefault();lost=true;};renderer.domElement.addEventListener('webglcontextlost',lossHandler);
  const camera=new T.OrthographicCamera(-1.15,1.15,1.15,-1.15,.01,50),targetY=(Number(actor.modelHeight)||1.75)*.52;
  // Frame the actual two eyes in world space, not a character-independent Y constant.
  function faceFrame(){
   actor.avatar.updateWorldMatrix(true,true);
   const root=character==='gece'?actor.model.getObjectByName('Gece_Natural_50'):actor.model;
   const eyes=['eye_L','eye_R'].map(name=>root?.getObjectByName(name));
   if(eyes.some(eye=>!eye))throw Error('Face preview eye anchors missing');
   const boxes=eyes.map(eye=>new T.Box3().setFromObject(eye));if(boxes.some(b=>b.isEmpty()))throw Error('Empty eye bounds');
   const a=boxes[0].getCenter(new T.Vector3()),b=boxes[1].getCenter(new T.Vector3()),center=a.clone().add(b).multiplyScalar(.5);
   const span=a.distanceTo(b),half=Math.max(.16,span*1.32);center.y+=span*.13;
   return {center,half};
  }
  let frame=null;
  function draw(ctx,angle=0){
   if(closed||lost||signal?.aborted||!ctx||!Number.isFinite(angle)||renderer.getContext().isContextLost())return false;
   try{
    if(angle!==lastAngle){const center=faceClose?frame.center:new T.Vector3(0,targetY,0),half=faceClose?frame.half:1.15;camera.left=-half;camera.right=half;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();camera.position.set(center.x+Math.sin(angle)*6,center.y+(faceClose?0:1.05),center.z+Math.cos(angle)*6);camera.lookAt(center);camera.updateMatrixWorld(true);renderer.clear(true,true,true);renderer.render(scene,camera);lastAngle=angle;}
    const size=Math.min(ctx.canvas.width,ctx.canvas.height);ctx.save();try{ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(renderer.domElement,(ctx.canvas.width-size)/2,(ctx.canvas.height-size)/2,size,size);}finally{ctx.restore();}return true;
   }catch{return false;}
  }
  async function selectProduct(id,variant='hat'){
   check();productControl?.dispose();productControl=null;lastAngle=NaN;faceClose=false;
   if(!id)return;
   if(id.startsWith('draft.part.')){const {newCollectionProduct}=await import('./avatar-new-collection-catalog.mjs?v=1');check();const p=newCollectionProduct(id);if(p?.character!==character)throw Error('Taslak parça bu karaktere uygun değil.');id='draft.set.'+p.collection;variant=p.slot;}
   if(id.startsWith('draft.set.')){
    const [{DRAFTS,mountCollectionDraft},{mountCityHair}]=await Promise.all([import('./avatar-new-collection-drafts.mjs?v=5'),import('./city-hair-selection.mjs?v=9')]);check();
    const key=id.slice('draft.set.'.length),spec=DRAFTS[key];if(spec?.character!==character)throw Error('Taslak bu karaktere ait değil.');
    const hair=await mountCityHair({THREE:T,loader,actor,character,signal,look:{style:spec.hair,color:'original',fit:[1,1,1,0,0]}});if(!hair)throw Error('Taslak saçı yüklenemedi.');
    let outfit;try{check();outfit=mountCollectionDraft(T,actor.model,character,key,variant==='hat'?spec.slots:[variant]);check();productControl={dispose(){try{outfit.dispose();}finally{hair.dispose();}}};return;}catch(e){outfit?.dispose();hair.dispose();throw e;}
   }
   if(id.startsWith('preview.set.')){
    const [{collectionPreviewLook},{mountCityHair},{mountWardrobeLook}]=await Promise.all([import('./avatar-collection-preview.mjs?v=atelier2'),import('./city-hair-selection.mjs?v=9'),import('./avatar-premium-wardrobe.mjs?v=atelier2')]);check();
    const look=collectionPreviewLook(id,variant);if(look.character!==character)throw Error('Set bu karaktere uygun değil.');
    const hair=await mountCityHair({THREE:T,loader,actor,character,signal,look:{style:look.hair,color:'original',fit:[1,1,1,0,0]}});if(!hair)throw Error('Set saçı yüklenemedi.');
    let outfit=null;try{check();outfit=mountWardrobeLook(T,actor.model,character,look.items);check();productControl={dispose(){try{outfit.dispose();}finally{hair.dispose();}}};lastAngle=NaN;return;}catch(e){outfit?.dispose();hair.dispose();throw e;}
   }
   if(id.startsWith('avatar.')&&id.includes('.face.')){
    const [{FACE_PRODUCTS,defaultFace},{mountCityFace}]=await Promise.all([import('./avatar-face-catalog.mjs?v=1'),import('./city-face-selection.mjs?v=1')]);check();
    const p=FACE_PRODUCTS.find(p=>p.id===id&&p.character===character);if(!p)throw Error('Yüz kozmetiği bu karaktere uygun değil.');
    const next=p.starter?null:await mountCityFace({THREE:T,actor,character,signal,look:{...defaultFace(),[p.slot]:p.style}});
    if(closed||signal?.aborted){next?.dispose();throw Error('Önizleme iptal edildi.');}
    if(!p.starter&&!next)throw Error('Yüz önizlemesi açılamadı.');productControl=next;frame=faceFrame();faceClose=true;lastAngle=NaN;return;
   }
   const {getProduct}=await import('./avatar-premium-catalog.mjs?v=atelier2');check();
   const p=getProduct(id);if(!p||p.character!==character)throw Error('Ürün bu karaktere uygun değil.');
   let next;
   if(p.slot==='hair'){
    const {mountCityHair}=await import('./city-hair-selection.mjs?v=8');check();
    next=await mountCityHair({THREE:T,loader,actor,character,signal,look:{style:p.style,color:'original',fit:[1,1,1,0,0]}});
    if(!next)throw Error('Saç önizlemesi açılamadı.');
   }else{
    const {emptyLook,mountWardrobeLook}=await import('./avatar-premium-wardrobe.mjs?v=atelier2');check();
    if(p.slot==='clip'){
     // Show the accessory on an actual hairstyle, not a bald head.
     const {COLLECTION_PREVIEWS}=await import('./avatar-collection-preview.mjs?v=atelier2');
     const style=COLLECTION_PREVIEWS.find(set=>set.collection===p.collection)?.hair;
     const {mountCityHair}=await import('./city-hair-selection.mjs?v=9');check();
     const hair=await mountCityHair({THREE:T,loader,actor,character,signal,look:{style,color:'original',fit:[1,1,1,0,0]}});
     if(!hair)throw Error('Toka saç önizlemesi açılamadı.');
     let clip=null;
     try{check();clip=mountWardrobeLook(T,actor.model,character,{...emptyLook(),[p.slot]:p.collection});next={dispose(){clip.dispose();hair.dispose();}};}
     catch(e){clip?.dispose();hair.dispose();throw e;}
    }else next=mountWardrobeLook(T,actor.model,character,{...emptyLook(),[p.slot]:p.collection});
   }
   if(closed||signal?.aborted){next.dispose();throw Error('Önizleme iptal edildi.');}
   productControl=next;lastAngle=NaN;
  }
  async function selectFitting(items,hairStyle){
   check();const [{mountFitting,prepareFitting},{mountCityHair}]=await Promise.all([import('./avatar-new-collection-fitting.mjs?v=city-market-01'),import('./city-hair-selection.mjs?v=9')]);check();const plan=prepareFitting(character,items,hairStyle);
   productControl?.dispose();productControl=null;faceClose=false;lastAngle=NaN;
   const hair=await mountCityHair({THREE:T,loader,actor,character,signal,look:{style:hairStyle,color:'original',fit:[1,1,1,0,0]}});if(!hair)throw Error('Kombin saçı yüklenemedi.');
   let outfit;try{check();outfit=mountFitting(T,actor.model,character,plan.look,hairStyle);check();productControl={dispose(){try{outfit.dispose();}finally{hair.dispose();}}};return outfit.look;}catch(e){outfit?.dispose();hair.dispose();throw e;}
  }
  let fittedKey;
  async function dress(look,detail=false){
   check();
   const {createHomeLook}=await import('./home-wardrobe.mjs?v=atelier2');
   check();
   if(!productControl?.apply){
    productControl?.dispose();productControl=null;
    const {fittingLayers}=await import('./fitting-layers.mjs');
    check();
    const control=await createHomeLook(T,actor,{look,layers:fittingLayers(T,actor),templates});
    if(closed||signal?.aborted){control.dispose();check()}
    productControl=control;
   }else if(fittedKey!==JSON.stringify(look))await productControl.apply(look);
   fittedKey=JSON.stringify(look);
   check();faceClose=detail;if(detail)frame=faceFrame();lastAngle=NaN;
  }
  check();return Object.freeze({draw,dress,selectProduct,selectFitting,dispose,faceCoreActive:actor.faceCoreActive===true});
 }catch(error){dispose();throw error;}
}

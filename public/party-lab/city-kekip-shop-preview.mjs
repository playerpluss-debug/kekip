/* Boutique-only 3D turntable: no references to gameplay scene, renderer or rig. */
async function deps(character){
 const [T,L,B,M]=await Promise.all([import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'),import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0'),character==='golge'?import('./golge-city-glb.mjs?v=7'):import('./gece-city-v79.mjs?v=168'),character==='golge'?import('./avatar30-motion.mjs'):Promise.resolve(null)]);
 return {T,loader:new L.GLTFLoader(),loadActor:character==='golge'?B.loadGolgeCityActor:B.loadGeceCityActor,idlePose:M?.idlePose};
}
export async function createShopTurntable({character='gece',signal,dependencies=deps}={}){
 character=character==='golge'?'golge':'gece';
 let actor=null,renderer=null,closed=false,lost=false,lastAngle=NaN,lossHandler=null;
 function dispose(){if(closed)return;closed=true;try{actor?.dispose();}catch{}if(renderer){try{renderer.domElement.removeEventListener('webglcontextlost',lossHandler);renderer.dispose();renderer.forceContextLoss();}catch{}}actor=null;renderer=null;}
 const check=()=>{if(signal?.aborted||closed)throw Error('Shop preview cancelled');};
 try{
  check();const {T,loader,loadActor,idlePose}=await dependencies(character);check();actor=await loadActor({THREE:T,loader,signal});check();
  if(character==='golge'){const pose=idlePose(0);actor.update({pose,yaw:0,faceTime:0,standingIdle:true,idlePose:pose});}
  else actor.update({action:'idle',yaw:0,phase:0,faceTime:0,dt:0,immediate:true});
  const scene=new T.Scene();scene.add(actor.avatar);scene.add(new T.HemisphereLight(0xeee3ff,0x64516f,1.12));
  for(const [color,intensity,x,y,z] of [[0xffe8d8,2.45,-3.4,4.5,5],[0xdad4ff,.72,4,1.9,3.8],[0xc7afff,1.10,1.8,3.5,-4]]){const light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);}
  renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});renderer.setPixelRatio(1);renderer.setSize(320,320,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
  lossHandler=e=>{e.preventDefault();lost=true;};renderer.domElement.addEventListener('webglcontextlost',lossHandler);
  const camera=new T.OrthographicCamera(-1.15,1.15,1.15,-1.15,.01,50),targetY=(Number(actor.modelHeight)||1.75)*.52;
  function draw(ctx,angle=0){
   if(closed||lost||signal?.aborted||!ctx||!Number.isFinite(angle)||renderer.getContext().isContextLost())return false;
   try{
    if(angle!==lastAngle){camera.position.set(Math.sin(angle)*6,targetY+1.05,Math.cos(angle)*6);camera.lookAt(0,targetY,0);camera.updateMatrixWorld(true);renderer.clear(true,true,true);renderer.render(scene,camera);lastAngle=angle;}
    const size=Math.min(ctx.canvas.width,ctx.canvas.height);ctx.save();try{ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(renderer.domElement,(ctx.canvas.width-size)/2,(ctx.canvas.height-size)/2,size,size);}finally{ctx.restore();}return true;
   }catch{return false;}
  }
  check();return Object.freeze({draw,dispose});
 }catch(error){dispose();throw error;}
}

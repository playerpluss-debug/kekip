/* Real, shared City models, rendered sequentially to transparent lobby portraits. */
let jobs=Promise.resolve(),deps=null,renderer=null;const cache=new Map(),pending=new Map();
async function libraries(){return deps??=Promise.all([import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'),import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0'),import('./gece-city-v79.mjs?v=172-perf23'),import('./golge-city-glb.mjs?v=8'),import('./avatar30-motion.mjs?v=181'),import('./home-wardrobe.mjs?v=2')]);}
async function portrait(data){
 const [T,{GLTFLoader},gece,golge,motion,wardrobe]=await libraries(),loader=new GLTFLoader(),character=data.character==='golge'?'golge':'gece';
 let actor=await (character==='gece'?gece.loadGeceCityActor:golge.loadGolgeCityActor)({THREE:T,loader});let clothes=null,hair=null,face=null;const preview=data.preview||{};
 try{
  if(character==='gece'&&preview.faceCore){try{const m=await import('./gece-face-core-city.mjs?v=505');actor=await m.loadGeceFaceCorePreview({THREE:T,loader,actor,natural:true});}catch(error){console.warn('Arena face core',error);}}
  if(data.saved&&data.look){try{clothes=await wardrobe.createHomeLook(T,actor,data);}catch(error){console.warn('Arena wardrobe fallback',error);}}
  if(preview.hair){try{const m=await import('./city-hair-selection.mjs?v=3');hair=await m.mountCityHair({THREE:T,loader,actor,character,look:preview.hair});}catch(error){console.warn('Arena hair fallback',error);}}
  if(preview.face){try{const m=await import('./city-face-selection.mjs?v=1');face=await m.mountCityFace({THREE:T,actor,character,look:preview.face});}catch(error){console.warn('Arena face fallback',error);}}
  if(character==='gece')actor.update({action:'idle',yaw:0,phase:0,faceTime:0,dt:0,immediate:true});
  else{const pose=motion.idlePose(0);actor.update({pose,yaw:0,faceTime:0,standingIdle:true,idlePose:pose});}
  const scene=new T.Scene();scene.add(actor.avatar,new T.HemisphereLight(0xffefff,0x6d418d,2.2));const light=new T.DirectionalLight(0xffeadc,2.4);light.position.set(-3,4,5);scene.add(light);const rim=new T.DirectionalLight(0xc599ff,1.25);rim.position.set(3,3,-2);scene.add(rim);
  actor.avatar.updateMatrixWorld(true);const box=new T.Box3().setFromObject(actor.avatar),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());const h=Math.max(size.y,size.x*1.22,1.75)*1.10;
  const camera=new T.OrthographicCamera(-h*.42,h*.42,h/2,-h/2,.01,20);camera.position.set(center.x,center.y+.05,center.z+5);camera.lookAt(center.x,center.y,center.z);
  renderer??=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(336,400,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.render(scene,camera);
  // Trim transparent padding so every character's feet meet the podium at the same baseline.
  const source=renderer.domElement,tmp=document.createElement('canvas');tmp.width=source.width;tmp.height=source.height;const ctx=tmp.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0);
  const pixels=ctx.getImageData(0,0,tmp.width,tmp.height).data;let x0=tmp.width,y0=tmp.height,x1=-1,y1=-1;
  for(let y=0;y<tmp.height;y++)for(let x=0;x<tmp.width;x++)if(pixels[(y*tmp.width+x)*4+3]>18){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  if(x1<x0||y1<y0)throw Error('Empty character render');
  const pad=3,crop=document.createElement('canvas');crop.width=x1-x0+1+pad*2;crop.height=y1-y0+1+pad;crop.getContext('2d').drawImage(tmp,x0,y0,x1-x0+1,y1-y0+1,pad,pad,x1-x0+1,y1-y0+1);return crop.toDataURL('image/png');
 }finally{face?.dispose();hair?.dispose();clothes?.dispose();actor.dispose();}
}
export function cityArenaPortrait(data){
 if(!data)return Promise.resolve(null);const key=JSON.stringify(data);if(cache.has(key))return Promise.resolve(cache.get(key));if(pending.has(key))return pending.get(key);
 const p=jobs.then(()=>portrait(data)).then(src=>{if(cache.size>=24)cache.delete(cache.keys().next().value);cache.set(key,src);return src;}).catch(error=>{console.warn('Arena City portrait unavailable',error);return null;}).finally(()=>{pending.delete(key);if(!pending.size&&renderer){renderer.dispose();renderer.forceContextLoss();renderer=null;}});pending.set(key,p);jobs=p.then(()=>{},()=>{});return p;
}

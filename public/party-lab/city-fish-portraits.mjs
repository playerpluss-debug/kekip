// One visual source for caught fish: the exact GLB and portrait renderer used by the catch card.
import {FISH_CATALOG} from './avatar30-fish-catalog.mjs?v=1';
const byId=new Map(FISH_CATALOG.map(f=>[f.id,f])),cache=new Map(),pending=new Map();
let queue=Promise.resolve(),renderer=null,dependencies=null,active=0;
async function deps(){
 if(!dependencies)dependencies=Promise.all([
  import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'),
  import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0'),
  import('./avatar30-fish-display.mjs?v=2')
 ]).catch(e=>{dependencies=null;throw e;});
 return dependencies;
}
function knownPortrait(id,getPortrait){
 try{const src=getPortrait?.(id);if(typeof src==='string'&&src){cache.set(id,src);return src;}}catch{}
 return cache.get(id)||null;
}
async function generate(id,getPortrait){
 const existing=knownPortrait(id,getPortrait);if(existing)return existing;
 const [T,{GLTFLoader},{createFishDisplay}]=await deps();
 const f=byId.get(id),url=new URL('./city-art/fishing/fish/'+f.file,import.meta.url);
 const r=await fetch(url);if(!r.ok)throw Error('Fish model HTTP '+r.status);
 const data=await r.arrayBuffer(),again=knownPortrait(id,getPortrait);if(again)return again;
 const gltf=await new GLTFLoader().parseAsync(data,'');
 let display=null;
 try{
  display=createFishDisplay(gltf);
  if(!renderer){renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;}
  const src=display.portrait(renderer);cache.set(id,src);return src;
 }finally{display?.dispose();}
}
export function fishPortrait(id,getPortrait){
 if(!byId.has(id))return Promise.resolve(null);
 const src=knownPortrait(id,getPortrait);if(src)return Promise.resolve(src);
 if(pending.has(id))return pending.get(id);
 active++;
 const job=queue.then(()=>generate(id,getPortrait)).catch(e=>{console.warn('Fish model portrait unavailable',id,e);return null;}).finally(()=>{
  pending.delete(id);active--;
  if(!active&&renderer){renderer.dispose();renderer.forceContextLoss();renderer=null;}
 });
 pending.set(id,job);queue=job.then(()=>{},()=>{});return job;
}
export function mountFishPortrait(container,id,getPortrait){
 const img=document.createElement('img');img.alt='';img.draggable=false;img.decoding='async';img.className='ki-real-fish';
 const show=src=>{if(!src){container.textContent='—';container.title='Balık görseli yüklenemedi';return;}img.src=src;img.onerror=()=>{container.textContent='—';container.title='Balık görseli yüklenemedi';};container.replaceChildren(img);};
 const src=knownPortrait(id,getPortrait);
 if(src)show(src);
 else{container.textContent='…';fishPortrait(id,getPortrait).then(show);}
}

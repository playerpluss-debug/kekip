import {HAIR_CATALOG,HAIR_DYES,bindQuaterniusHair,disposeHairAsset,hairAssetUrl} from './avatar-quaternius-hair.mjs?v=collection8';
import {attachCityHairMotion} from './city-hair-motion.mjs?v=2';
import {foundation,sculpt,tone} from './runway-hair.mjs';
// Only immutable source bytes are shared. Each rig owns its own mesh and materials.
const buffers=new Map(),warming=new Map();
async function hairBytes(style,fetchImpl,signal){
 const url=hairAssetUrl(foundation(style),import.meta.url);
 const key=url.href;
 if(fetchImpl===globalThis.fetch&&buffers.has(key))return buffers.get(key);
 if(fetchImpl===globalThis.fetch&&!signal&&warming.has(key))return warming.get(key);
 const res=await fetchImpl(url,{signal});
 if(!res.ok||res.headers.get('content-type')?.includes('text/html'))throw Error('Saç dosyası bulunamadı.');
 const bytes=await res.arrayBuffer();
 if(bytes.byteLength<12||bytes.byteLength>8*1024*1024||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('Geçersiz saç GLB.');
 if(fetchImpl===globalThis.fetch&&!signal?.aborted){
  buffers.set(key,bytes);if(buffers.size>2)buffers.delete(buffers.keys().next().value);
 }
 return bytes;
}
export function warmHair(style){
 const item=HAIR_CATALOG[foundation(style)];
 if(!item?.fitTag||item.procedural||warming.size>=2)return;
 const key=hairAssetUrl(foundation(style),import.meta.url).href;
 if(buffers.has(key)||warming.has(key))return;
 const job=hairBytes(style,globalThis.fetch).finally(()=>warming.delete(key));
 warming.set(key,job);job.catch(()=>{});
}
import {attachHairDye} from './avatar-hair-dyes.mjs?v=1';
// Shared mounting for both original Gölge hair-card styles.
export async function mountApprovedHair(THREE,model,style,color='original',templates){
 const cut=style;style=foundation(style);
 if(!Object.hasOwn(HAIR_CATALOG,style)||!HAIR_CATALOG[style].procedural||HAIR_CATALOG[style].character!=='golge')throw Error('Geçersiz saç.');
 return mountGolgeHairStyle(THREE,model,style,color,cut,templates);
}
export async function mountGolgeHairStyle(THREE,model,style,color='original',cut=style,templates){
 let builder;
 if(style==='naturalLayers')({buildGolgeHairCards:builder}=await import('./avatar-golge-hair-cards-01.mjs?v=9'));
 else if(style==='sideSweep')({buildGolgeSideSweep:builder}=await import('./avatar-golge-hair-cards-02.mjs?v=8-v3-restored'));
 else if(style==='shortCurls')({buildGolgeCurls:builder}=await import('./avatar-golge-hair-curls.mjs?v=2'));
 else throw Error('Geçersiz Gölge saç modeli.');
 const control=templates?fromTemplate(THREE,model,style,builder,templates):builder(THREE,model);
 try{
  sculpt(THREE,model,control.group,cut);
  const dye=attachHairDye(THREE,control.group,{authored:true});
  if(!dye.materialCount)throw Error('Saç materyali bulunamadı.');
  dye.set(tone(cut,color));control.setColor=id=>dye.set(tone(cut,id));return control;
 }catch(error){control.dispose();throw error;}
}
// Cache only two unstyled foundations in the active turntable. A clone owns
// its attributes and shader hooks; never mutate the shared source.
function fromTemplate(T,model,key,build,cache){
 let source=cache.get(key);
 if(!source){
  source=build(T,model);
  source.group.removeFromParent();
  cache.set(key,source);
  if(cache.size>2){const oldest=cache.keys().next().value;cache.get(oldest).dispose();cache.delete(oldest)}
 }
 const group=source.group.clone(),maps=new Map();
 group.traverse(o=>{
  if(!o.isMesh)return;
  o.geometry=o.geometry.clone();
  const material=o.material=o.material.clone();
  const map=material.map;
  if(map){if(!maps.has(map))maps.set(map,map.clone());material.map=maps.get(map)}
 });
 model.getObjectByName('head').add(group);
 return {group,dispose(){
  group.removeFromParent();
  group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
  for(const map of maps.values())map.dispose();
 }};
}
export const CITY_HAIR_KEY='kekip.city.hair.v1';
export function validateHairLook(ch,look){
 if(!['gece','golge'].includes(ch)||!look||typeof look!=='object')return null;
 if(look.style==='none')return {style:'none',color:'original'};
 const item=HAIR_CATALOG[foundation(look.style)];
 if(!Object.hasOwn(HAIR_CATALOG,foundation(look.style))||!item?.fitTag||item.character!==ch||!Object.hasOwn(HAIR_DYES,look.color))return null;
 const fit=look.fit;
 if(!Array.isArray(fit)||fit.length!==5||!fit.every((n,i)=>typeof n==='number'&&Number.isFinite(n)&&(i<3?n>=.75&&n<=1.35:Math.abs(n)<=.35)))return null;
 return {style:look.style,color:look.color,fit:item.procedural?[1,1,1,0,0]:[...fit]};
}
export function readCityHair(ch,storage){
 try{return validateHairLook(ch,JSON.parse((storage??globalThis.localStorage).getItem(CITY_HAIR_KEY)||'{}')?.[ch]);}catch{return null;}
}
export function saveCityHair(ch,look,storage){
 const clean=validateHairLook(ch,look);if(!clean)throw Error('Geçersiz saç seçimi.');
 const target=storage??globalThis.localStorage;
 let saved={};try{const previous=JSON.parse(target.getItem(CITY_HAIR_KEY)||'{}');for(const name of ['gece','golge']){const value=validateHairLook(name,previous?.[name]);if(value)saved[name]=value;}}catch{}
 saved[ch]=clean;target.setItem(CITY_HAIR_KEY,JSON.stringify(saved));return clean;
}
export async function mountCityHair({THREE,loader,actor,character,signal,look=readCityHair(character),fetchImpl=globalThis.fetch}){
 if(!look||look.style==='none')return null;
 look=validateHairLook(character,look);if(!look||!actor?.model||(character==='gece'&&!actor.faceCoreActive))return null;
 const check=()=>{if(signal?.aborted)throw Error('Saç yükleme iptal edildi.');};
 let candidate=null,control=null;
 try{
  check();const item=HAIR_CATALOG[foundation(look.style)];
  if(item.procedural){control=await mountApprovedHair(THREE,actor.model,look.style,look.color);check();}
  else{
  const bytes=await hairBytes(look.style,fetchImpl,signal);check();
  candidate=(await loader.parseAsync(bytes,'')).scene;check();
  control=bindQuaterniusHair(THREE,actor.model,character);
  control.mount(foundation(look.style),candidate);candidate=null;
  sculpt(THREE,actor.model,control.group,look.style);
  control.setColor(tone(look.style,look.color));const [width,height,depth,lift,forward]=look.fit;control.fit({width,height,depth,lift,forward});check();
  }
  const motion=attachCityHairMotion(control.group,foundation(look.style));
  return Object.freeze({group:control.group,setColor:id=>control.setColor(tone(look.style,id)),updateMotion:motion.update,resetMotion:motion.reset,dispose(){motion.reset();control.dispose();}});
 }catch(error){disposeHairAsset(candidate);control?.dispose();throw error;}
}

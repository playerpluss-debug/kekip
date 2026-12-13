import {HAIR_CATALOG,HAIR_DYES,bindQuaterniusHair,disposeHairAsset,hairAssetUrl} from './avatar-quaternius-hair.mjs?v=collection8';
import {attachCityHairMotion} from './city-hair-motion.mjs?v=1';
import {attachHairDye} from './avatar-hair-dyes.mjs?v=1';
// Shared mounting for both original Gölge hair-card styles.
export async function mountApprovedHair(THREE,model,style,color='original'){
 if(!Object.hasOwn(HAIR_CATALOG,style)||!HAIR_CATALOG[style].procedural||HAIR_CATALOG[style].character!=='golge')throw Error('Geçersiz saç.');
 return mountGolgeHairStyle(THREE,model,style,color);
}
export async function mountGolgeHairStyle(THREE,model,style,color='original'){
 let builder;
 if(style==='naturalLayers')({buildGolgeHairCards:builder}=await import('./avatar-golge-hair-cards-01.mjs?v=9'));
 else if(style==='sideSweep')({buildGolgeSideSweep:builder}=await import('./avatar-golge-hair-cards-02.mjs?v=8-v3-restored'));
 else if(style==='shortCurls')({buildGolgeCurls:builder}=await import('./avatar-golge-hair-curls.mjs?v=2'));
 else throw Error('Geçersiz Gölge saç modeli.');
 const control=builder(THREE,model);
 try{
  const dye=attachHairDye(THREE,control.group,{authored:true});
  if(!dye.materialCount)throw Error('Saç materyali bulunamadı.');
  dye.set(color);control.setColor=id=>dye.set(id);return control;
 }catch(error){control.dispose();throw error;}
}
export const CITY_HAIR_KEY='kekip.city.hair.v1';
export function validateHairLook(ch,look){
 if(!['gece','golge'].includes(ch)||!look||typeof look!=='object')return null;
 if(look.style==='none')return {style:'none',color:'original'};
 const item=HAIR_CATALOG[look.style];
 if(!Object.hasOwn(HAIR_CATALOG,look.style)||!item?.fitTag||item.character!==ch||!Object.hasOwn(HAIR_DYES,look.color))return null;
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
  check();const item=HAIR_CATALOG[look.style];
  if(item.procedural){control=await mountApprovedHair(THREE,actor.model,look.style,look.color);check();}
  else{
  const res=await fetchImpl(hairAssetUrl(look.style,import.meta.url),{signal});
  if(!res.ok||res.headers.get('content-type')?.includes('text/html'))throw Error('Saç dosyası bulunamadı.');
  const bytes=await res.arrayBuffer();check();
  if(bytes.byteLength<12||bytes.byteLength>8*1024*1024||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('Geçersiz saç GLB.');
  candidate=(await loader.parseAsync(bytes,'')).scene;check();
  control=bindQuaterniusHair(THREE,actor.model,character);
  control.mount(look.style,candidate);candidate=null;
  control.setColor(look.color);const [width,height,depth,lift,forward]=look.fit;control.fit({width,height,depth,lift,forward});check();
  }
  const motion=attachCityHairMotion(control.group,look.style);
  return Object.freeze({group:control.group,setColor:id=>control.setColor(id),updateMotion:motion.update,resetMotion:motion.reset,dispose(){motion.reset();control.dispose();}});
 }catch(error){disposeHairAsset(candidate);control?.dispose();throw error;}
}

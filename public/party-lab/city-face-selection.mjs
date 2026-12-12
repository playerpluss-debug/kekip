// Explicit local city equipment; preview changes do not change equipped cosmetics.
import {bindIrisCosmetic,IRIS_PRESETS} from './avatar-iris-cosmetics.mjs?v=7';
import {bindEyeShape,EYE_SHAPES} from './avatar-eye-shapes.mjs?v=6';
import {bindBrowStyle,BROW_STYLES} from './avatar-brow-styles.mjs?v=2';
export const CITY_FACE_KEY='kekip.city.face.v1';
const catalogs=Object.freeze({iris:IRIS_PRESETS,shape:EYE_SHAPES,brow:BROW_STYLES});
const characters=['gece','golge'];
export function validateCityFace(ch,look){
 if(!characters.includes(ch)||!look||typeof look!=='object')return null;
 const result={};
 for(const [key,catalog] of Object.entries(catalogs)){
  const id=look[key];if(typeof id!=='string'||!Object.hasOwn(catalog,id))return null;
  result[key]=id;
 }
 return result;
}
export function readCityFace(ch,storage){
 try{return validateCityFace(ch,JSON.parse((storage??globalThis.localStorage).getItem(CITY_FACE_KEY)||'{}')?.[ch]);}catch{return null;}
}
export function saveCityFace(ch,look,storage){
 const clean=validateCityFace(ch,look);if(!clean)throw Error('Geçersiz yüz seçimi.');
 const target=storage??globalThis.localStorage,all={};
 let saved;try{saved=JSON.parse(target.getItem(CITY_FACE_KEY)||'{}');}catch{}
 for(const name of characters){const v=validateCityFace(name,saved?.[name]);if(v)all[name]=v;}
 all[ch]=clean;target.setItem(CITY_FACE_KEY,JSON.stringify(all));return clean;
}
export async function mountCityFace({THREE,actor,character,signal,look=readCityFace(character),irisOverride=null,binders={iris:bindIrisCosmetic,shape:bindEyeShape,brow:bindBrowStyle}}){
 look=validateCityFace(character,look);
 if(!look||!actor?.model||(character==='gece'&&!actor.faceCoreActive))return null;
 // The older explicit iris URL remains authoritative if present.
 if(irisOverride&&Object.hasOwn(IRIS_PRESETS,irisOverride))look.iris='default';
 if(Object.values(look).every(id=>id==='default'))return null;
 const check=()=>{if(signal?.aborted)throw Error('Yüz yükleme iptal edildi.');};
 const controls=[];
 let disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;for(let i=controls.length-1;i>=0;i--){try{controls[i].dispose();}catch(error){console.warn('City face cleanup',error);}}};
 try{
  check();
  // All controllers capture the rest surface before applying eye deformation.
  const iris=look.iris==='default'?null:binders.iris(actor.model,character);
  if(iris)controls.push(iris);
  const shape=look.shape==='default'?null:binders.shape(THREE,actor.model,character);
  if(shape)controls.push(shape);
  const brow=look.brow==='default'?null:binders.brow(actor.model,character);
  if(brow)controls.push(brow);
  check();iris?.set(look.iris);brow?.set(look.brow);shape?.set(look.shape);check();
  return Object.freeze({look:Object.freeze({...look}),dispose});
 }catch(error){dispose();throw error;}
}

// Local, preview-only saved combinations. These are not purchases or entitlements.
import {validLook,emptyLook,WARDROBE_SLOTS,optionsFor} from './avatar-premium-wardrobe.mjs?v=city-market-01';
export const PRESET_KEY='kekip.cosmetic.preview.presets.v1';
export const PRESET_COUNT=3;
const chars=['gece','golge'];
const indexOk=i=>Number.isInteger(i)&&i>=0&&i<PRESET_COUNT;
function blank(){return {version:1,gece:Array(PRESET_COUNT).fill(null),golge:Array(PRESET_COUNT).fill(null)};}
export function normalizePresetLook(ch,input){
 const look=emptyLook();
 if(!chars.includes(ch)||!input||typeof input!=='object')return look;
 for(const slot of Object.keys(WARDROBE_SLOTS)){const value=input[slot];if(value==='none'||optionsFor(ch,slot).includes(value))look[slot]=value;}
 return look;
}
export function decodePresets(raw){
 const result=blank();
 try{
  const data=JSON.parse(raw||'null');
  if(data?.version!==1)return result;
  for(const ch of chars)for(let i=0;i<PRESET_COUNT;i++){
   const p=data[ch]?.[i];
   if(p&&typeof p==='object'&&p.look&&typeof p.look==='object'){
    const look=normalizePresetLook(ch,p.look);
    if(Object.values(look).some(v=>v!=='none'))result[ch][i]={look};
   }
  }
 }catch{}
 return result;
}
export function createPresetStore(storage){
 function read(){return decodePresets(storage.getItem(PRESET_KEY));}
 function save(ch,i,look){
  if(!chars.includes(ch)||!indexOk(i)||!validLook(ch,look)||!Object.values(look).some(v=>v!=='none'))throw Error('Kaydedilebilir bir kombin seç.');
  const state=read();state[ch][i]={look:{...look}};storage.setItem(PRESET_KEY,JSON.stringify(state));return state[ch][i];
 }
 function remove(ch,i){
  if(!chars.includes(ch)||!indexOk(i))throw Error('Geçersiz kombin yuvası.');
  const state=read();state[ch][i]=null;storage.setItem(PRESET_KEY,JSON.stringify(state));
 }
 return {read,save,remove};
}

// Character-scoped, independently selectable collection slots.
import {mountMoonlightClothing} from './avatar-moonlight-clothing.mjs?v=2';
import {mountMoonlightJewelry} from './avatar-moonlight-jewelry.mjs?v=1';
import {mountMoonlightExtras} from './avatar-moonlight-extras.mjs?v=1';
import {PREMIUM_PROTOTYPES,mountPremiumPrototype} from './avatar-premium-prototypes.mjs?v=2';
import {mountPremiumTrim} from './avatar-premium-trim.mjs?v=2';
export const COLLECTIONS=Object.freeze({moonlight:{character:'gece',label:'Ay Işığı'},...PREMIUM_PROTOTYPES});
export const WARDROBE_SLOTS=Object.freeze({top:'Üst giyim',bottom:'Alt giyim',shoes:'Ayakkabı',head:'Baş aksesuarları',skirt:'Etek',neck:'Kolye'});
export function optionsFor(ch,slot){
 if(!Object.hasOwn(WARDROBE_SLOTS,slot))return [];
 return Object.keys(COLLECTIONS).filter(id=>COLLECTIONS[id].character===ch&&(!['skirt','neck'].includes(slot)||id==='moonlight'));
}
export const emptyLook=()=>Object.fromEntries(Object.keys(WARDROBE_SLOTS).map(slot=>[slot,'none']));
export function validLook(ch,look){
 return ['gece','golge'].includes(ch)&&!!look&&Object.keys(WARDROBE_SLOTS).every(slot=>look[slot]==='none'||optionsFor(ch,slot).includes(look[slot]))&&Object.keys(look).every(slot=>Object.hasOwn(WARDROBE_SLOTS,slot));
}
export function collectionLook(ch,id){
 if(COLLECTIONS[id]?.character!==ch)throw Error('Koleksiyon bu karaktere ait değil.');
 return Object.fromEntries(Object.keys(WARDROBE_SLOTS).map(slot=>[slot,optionsFor(ch,slot).includes(id)?id:'none']));
}
export function mountWardrobeLook(T,model,ch,look){
 if(!validLook(ch,look))throw Error('Geçersiz kombin.');
 const controls=[];let disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;for(const c of controls.reverse())c.dispose();};
 try{
  for(const id of Object.keys(COLLECTIONS)){
   const slots=['top','bottom','shoes'].filter(slot=>look[slot]===id);
   if(id==='moonlight'){
    if(slots.length)controls.push(mountMoonlightClothing(T,model,{slots}));
    if(look.head===id)controls.push(mountMoonlightJewelry(T,model));
   }else{
    const selected=look.head===id?[...slots,'head']:slots;
    if(selected.length)controls.push(mountPremiumPrototype(T,model,ch,id,{slots:selected}));
   }
   if(slots.length)controls.push(mountPremiumTrim(T,model,ch,id,{slots}));
  }
  if(look.skirt==='moonlight'||look.neck==='moonlight'){
   const extra=mountMoonlightExtras(T,model);controls.push(extra);
   extra.skirt.visible=look.skirt==='moonlight';extra.chain.visible=look.neck==='moonlight';
  }
 }catch(error){dispose();throw error;}
 return Object.freeze({dispose,look:Object.freeze({...look})});
}

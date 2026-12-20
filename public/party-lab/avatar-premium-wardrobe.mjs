// Character-scoped, independently selectable collection slots.
import {mountMoonlightClothing} from './avatar-moonlight-clothing.mjs?v=6';
import {mountMoonlightJewelry} from './avatar-moonlight-jewelry.mjs?v=3';
import {mountMoonlightExtras} from './avatar-moonlight-extras.mjs?v=5';
import {PREMIUM_PROTOTYPES,mountPremiumPrototype} from './avatar-premium-prototypes.mjs?v=11';
import {mountPremiumTrim} from './avatar-premium-trim.mjs?v=6';
import {mountPremiumGlasses} from './avatar-premium-glasses.mjs?v=5';
import {mountExtraAccessory} from './avatar-premium-extra-accessories.mjs?v=13';
import {mountPremiumPanels} from './avatar-premium-panels.mjs?v=7';
import {mountPremiumFootwear} from './avatar-premium-footwear.mjs?v=1';
import {mountPremiumJacket} from './avatar-premium-jackets.mjs?v=3';
import {mountPremiumArmor} from './avatar-premium-armor.mjs?v=2';
import {mountOriginalHeadwear} from './avatar-original-headwear.mjs?v=6';
import {mountPremiumClip} from './avatar-premium-clips.mjs?v=1';
import {DRAFTS,mountCollectionDraft} from './avatar-new-collection-drafts.mjs?v=6';
import {WEEKEND,mountEveryday} from './avatar-weekend.mjs?v=2';
export const COLLECTIONS=Object.freeze({...WEEKEND,moonlight:{character:'gece',label:'Ay Işığı'},...PREMIUM_PROTOTYPES,rose:DRAFTS.rose,aviator:DRAFTS.aviator});
export const WARDROBE_SLOTS=Object.freeze({top:'Üst giyim',bottom:'Alt giyim',shoes:'Ayakkabı',earrings:'Küpe',clip:'Saç aksesuarı',hat:'Şapka',glasses:'Gözlük',skirt:'Etek',neck:'Kolye / atkı',gloves:'Eldiven'});
export function optionsFor(ch,slot){
 if(!Object.hasOwn(WARDROBE_SLOTS,slot))return [];
 const limits={earrings:['moonlight','neon','guardian'],clip:['moonlight','neon','guardian'],skirt:['moonlight']};
 return Object.keys(COLLECTIONS).filter(id=>COLLECTIONS[id].character===ch&&(COLLECTIONS[id].slots?COLLECTIONS[id].slots.includes(slot):slot!=='gloves'&&(!limits[slot]||limits[slot].includes(id))));
}
export const emptyLook=()=>Object.fromEntries(Object.keys(WARDROBE_SLOTS).filter(s=>s!=='gloves').map(slot=>[slot,'none']));
export function validLook(ch,look){
 return ['gece','golge'].includes(ch)&&!!look&&Object.keys(WARDROBE_SLOTS).every(slot=>(slot==='gloves'&&!Object.hasOwn(look,slot))||look[slot]==='none'||optionsFor(ch,slot).includes(look[slot]))&&Object.keys(look).every(slot=>Object.hasOwn(WARDROBE_SLOTS,slot));
}
export function collectionLook(ch,id){
 if(COLLECTIONS[id]?.character!==ch)throw Error('Koleksiyon bu karaktere ait değil.');
 return Object.fromEntries(Object.keys(WARDROBE_SLOTS).filter(slot=>slot!=='gloves'||optionsFor(ch,slot).includes(id)).map(slot=>[slot,optionsFor(ch,slot).includes(id)?id:'none']));
}
export function mountWardrobeLook(T,model,ch,look,{headwear=null}={}){
 if(!validLook(ch,look))throw Error('Geçersiz kombin.');
 const controls=[];let disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;for(const c of controls.reverse())c.dispose();};
 try{
  for(const id of Object.keys(COLLECTIONS)){
   if(DRAFTS[id]||WEEKEND[id])continue;
   const slots=['top','bottom','shoes'].filter(slot=>look[slot]===id);
   if(id==='moonlight'){
    if(slots.length)controls.push(mountMoonlightClothing(T,model,{slots}));
    if(look.earrings===id){
     const jewelry=mountMoonlightJewelry(T,model);controls.push(jewelry);
     jewelry.setVisible('moon-ear-left',look.earrings===id);jewelry.setVisible('moon-ear-right',look.earrings===id);jewelry.setVisible('moon-hairpin',false);
    }
   }else{
    const accessories=['earrings'].filter(slot=>look[slot]===id);
    const selected=accessories.length?[...slots,'head']:slots;
    if(selected.length)controls.push(mountPremiumPrototype(T,model,ch,id,{slots:selected,accessories}));
   }
   if(look.clip===id)controls.push(mountPremiumClip(T,model,ch,id));
   if(slots.includes('shoes'))controls.push(mountPremiumFootwear(T,model,ch,id));
   let topSource=null;
   if(slots.includes('top')&&['moonlight','neon','street'].includes(id)){const jacket=mountPremiumJacket(T,model,ch,id);controls.push(jacket);topSource=jacket.mesh;}
   if(slots.length){const detailSlots=id==='guardian'?slots.filter(s=>s!=='top'):slots;if(detailSlots.length){controls.push(mountPremiumPanels(T,model,ch,id,detailSlots,{topSource}));controls.push(mountPremiumTrim(T,model,ch,id,{slots:detailSlots,topSource}));}}
   if(id==='guardian'&&slots.includes('top'))controls.push(mountPremiumArmor(T,model));
   if(look.glasses===id)controls.push(mountPremiumGlasses(T,model,id));
   if(look.hat===id)controls.push(headwear?headwear.mount(model,ch,id):mountOriginalHeadwear(T,model,ch,id));
   if(look.neck===id&&id!=='moonlight')controls.push(mountExtraAccessory(T,model,ch,id,'neck'));
  }
  if(look.skirt==='moonlight'||look.neck==='moonlight'){
   const extra=mountMoonlightExtras(T,model,{skirt:look.skirt==='moonlight',neck:look.neck==='moonlight'});controls.push(extra);
  }
  for(const [id,spec] of Object.entries(DRAFTS)){const slots=spec.slots.filter(slot=>look[slot]===id);if(slots.length)controls.push(mountCollectionDraft(T,model,ch,id,slots,{keepUnderlayer:look.bottom!=='none'&&look.bottom!==undefined}));}
  if(WEEKEND[look.glasses])controls.push(mountPremiumGlasses(T,model,look.glasses));
  if(WEEKEND[look.clip])controls.push(mountPremiumClip(T,model,ch,look.clip));
  controls.push(mountEveryday(T,model,ch,look));
 }catch(error){dispose();throw error;}
 return Object.freeze({dispose,look:Object.freeze({...look})});
}

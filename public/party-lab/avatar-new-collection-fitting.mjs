// Review-only mixed fitting; never grants ownership or writes local/account looks.
import {COLLECTIONS,WARDROBE_SLOTS,emptyLook,optionsFor,mountWardrobeLook} from './avatar-premium-wardrobe.mjs?v=41-optional-gloves';
import {DRAFTS,mountCollectionDraft} from './avatar-new-collection-drafts.mjs?v=6';
import {reconcileHeadwear} from './avatar-headwear-compatibility.mjs?v=9';
export const FITTING_SLOTS=Object.freeze({...WARDROBE_SLOTS,gloves:'Eldiven'});
export const fittingOptions=(ch,slot)=>Object.hasOwn(FITTING_SLOTS,slot)?[...new Set([...optionsFor(ch,slot),...Object.keys(DRAFTS).filter(k=>DRAFTS[k].character===ch&&DRAFTS[k].slots.includes(slot))])]:[];
export const fittingLabel=id=>DRAFTS[id]?.label||COLLECTIONS[id]?.label||'Orijinal / yok';
export function fittingPreset(ch,id){if(DRAFTS[id]?.character!==ch)throw Error('Koleksiyon karaktere uygun değil.');return Object.fromEntries(Object.keys(FITTING_SLOTS).map(s=>[s,DRAFTS[id].slots.includes(s)?id:'none']));}
export function prepareFitting(ch,items,hair){
 if(!['gece','golge'].includes(ch)||!items||typeof items!=='object'||Array.isArray(items)||Object.keys(items).some(s=>!Object.hasOwn(FITTING_SLOTS,s)))throw Error('Geçersiz taslak kombin.');
 const look={...emptyLook(),gloves:'none',...items};for(const [slot,id] of Object.entries(look))if(id!=='none'&&!fittingOptions(ch,slot).includes(id))throw Error('Parça karaktere uygun değil: '+slot);
 const resolved=reconcileHeadwear(look,hair),legacy=emptyLook();for(const [slot,id] of Object.entries(resolved.look))if(Object.hasOwn(legacy,slot)&&!Object.hasOwn(DRAFTS,id))legacy[slot]=id;
 const drafts=Object.keys(DRAFTS).map(id=>({id,slots:Object.keys(resolved.look).filter(s=>resolved.look[s]===id)})).filter(p=>p.slots.length);
 return {look:resolved.look,legacy,drafts,removed:resolved.removed};
}
export function mountFitting(T,model,ch,items,hair){
 const plan=prepareFitting(ch,items,hair),controls=[];let disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;for(const c of controls.reverse())c.dispose();};
 try{if(Object.values(plan.legacy).some(v=>v!=='none'))controls.push(mountWardrobeLook(T,model,ch,plan.legacy));
 for(const p of plan.drafts)controls.push(mountCollectionDraft(T,model,ch,p.id,p.slots,{keepUnderlayer:plan.legacy.bottom!=='none'}));
 return {look:plan.look,dispose};}catch(e){dispose();throw e;}
}

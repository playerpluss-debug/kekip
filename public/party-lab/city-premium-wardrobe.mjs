// Isolated integration adapter. Not imported by the live city yet.
// The caller must supply account-verified entitlements; local presets are never authorization.
import {validLook,mountWardrobeLook} from './avatar-premium-wardrobe.mjs?v=27';
import {checkOwnership,getProduct,lookToProductIds} from './avatar-premium-catalog.mjs?v=10';
import {reconcileHeadwear} from './avatar-headwear-compatibility.mjs?v=4';
export function prepareCityWardrobe(character,look,{ownedIds=[],hairId='none',preview=false}={}){
 if(!validLook(character,look))return {ok:false,reason:'invalid-look'};
 const required=lookToProductIds(character,look);
 if(!preview){
  const ownership=checkOwnership(character,look,ownedIds);
  if(!ownership.allowed)return {ok:false,reason:'missing-ownership',missing:ownership.missing};
  if(required.some(id=>!getProduct(id)?.visualApproved))return {ok:false,reason:'unapproved-product'};
 }
 const resolved=reconcileHeadwear(look,hairId);
 if(resolved.removed.length)return {ok:false,reason:'incompatible-headwear',removed:resolved.removed};
 return {ok:true,look:{...resolved.look}};
}
export function mountCityPremiumWardrobe({THREE,actor,character,look,ownedIds,hairId,signal,preview=false}){
 if(signal?.aborted||!actor?.model||actor.character!==character||(character==='gece'&&!actor.faceCoreActive))return null;
 const plan=prepareCityWardrobe(character,look,{ownedIds,hairId,preview});
 if(!plan.ok||Object.values(plan.look).every(id=>id==='none'))return null;
 const control=mountWardrobeLook(THREE,actor.model,character,plan.look);
 if(signal?.aborted){control.dispose();return null;}
 let disposed=false;
 return Object.freeze({look:control.look,dispose(){if(disposed)return;disposed=true;control.dispose();}});
}

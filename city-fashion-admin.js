'use strict';
// Read-only catalog review; report the same offers and eligibility as the shop.
const shop=require('./city-fashion-shop');
async function snapshot(){
 const [offers,{proposedFacePrice},{COLLECTION_PREVIEWS}]=await Promise.all([shop.saleCatalog(),import('./public/party-lab/avatar-face-price-proposal.mjs'),import('./public/party-lab/avatar-collection-preview.mjs')]);
 const gate=shop.enabled();
 const items=offers.map(p=>{
  const face=p.id.includes('.face.');
  return {id:p.id,label:p.label,character:p.character,slot:p.slot,group:face?'face':'fashion',priceKC:p.priceKC,proposedPriceKC:face?proposedFacePrice(p.id):null,starter:p.starter===true,visualApproved:p.visualApproved===true,saleFlag:p.saleEnabled===true,sellable:shop.canSell(p,gate)};
 });
 return {gateEnabled:gate,items,collections:COLLECTION_PREVIEWS.map(p=>({id:p.id,label:p.name,character:p.character,pieces:p.pieceCount})),summary:{fashion:items.filter(p=>p.group==='fashion').length,face:items.filter(p=>p.group==='face').length,free:items.filter(p=>p.starter).length,visualPendingFashion:items.filter(p=>p.group==='fashion'&&!p.visualApproved).length,sellable:items.filter(p=>p.sellable).length},mode:'review-only'};
}
module.exports={snapshot};

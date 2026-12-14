'use strict';
// Read-only catalog review; never enable sales, grant inventory or mutate prices.
const shop=require('./city-fashion-shop');
async function snapshot(){
 const [fashion,{FACE_PRODUCTS},{proposedFacePrice},{COLLECTION_PREVIEWS}]=await Promise.all([shop.catalog(),import('./public/party-lab/avatar-face-catalog.mjs'),import('./public/party-lab/avatar-face-price-proposal.mjs'),import('./public/party-lab/avatar-collection-preview.mjs')]);
 const gate=shop.enabled();
 const items=[...fashion.map(p=>({id:p.id,label:p.label,character:p.character,slot:p.slot,group:'fashion',priceKC:p.priceKC,proposedPriceKC:null,starter:false,visualApproved:p.visualApproved===true,saleFlag:p.saleEnabled===true,sellable:shop.canSell(p,gate)})),...FACE_PRODUCTS.map(p=>({id:p.id,label:p.label,character:p.character,slot:p.slot,group:'face',priceKC:null,proposedPriceKC:proposedFacePrice(p.id),starter:p.starter,visualApproved:p.visualApproved===true,saleFlag:false,sellable:false}))];
 return {gateEnabled:gate,items,collections:COLLECTION_PREVIEWS.map(p=>({id:p.id,label:p.name,character:p.character,pieces:p.pieceCount})),summary:{fashion:fashion.length,face:FACE_PRODUCTS.length,free:FACE_PRODUCTS.filter(p=>p.starter).length,visualPendingFashion:fashion.filter(p=>!p.visualApproved).length,sellable:items.filter(p=>p.sellable).length},mode:'review-only'};
}
module.exports={snapshot};

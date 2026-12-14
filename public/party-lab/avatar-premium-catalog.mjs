// Stable product IDs. Preview availability is NOT ownership or purchase eligibility.
import {COLLECTIONS,WARDROBE_SLOTS,optionsFor,emptyLook,validLook} from './avatar-premium-wardrobe.mjs?v=40-clips';
import {HAIR_CATALOG} from './avatar-quaternius-hair.mjs?v=collection8';
const names={
 moonlight:{top:'Ay Işığı Tuniği',bottom:'Gece Moru Tayt',shoes:'Gümüş İşlemeli Bot',earrings:'Ay Kristali Küpe',clip:'Hilal Toka',hat:'Astral Hilal',glasses:'Lavanta Gözlük',skirt:'Ay Işığı Eteği',neck:'Kristal Kolye'},
 neon:{top:'Neon Bomber',bottom:'Arcade Pantolon',shoes:'Neon Spor Ayakkabı',earrings:'Neon Küpe',clip:'Turkuaz Toka',hat:'Neon Pulse',glasses:'Neon Çerçeve',neck:'Neon Plaka Kolye'},
 guardian:{top:'Muhafız Zırhı',bottom:'Muhafız Şortu',shoes:'Muhafız Botu',earrings:'Muhafız Kulak Aksesuarı',clip:'Muhafız Rozeti',hat:'Kuzey Muhafızı',glasses:'Füme Gözlük',neck:'Muhafız Madalyonu'},
 street:{top:'Oversize Sokak Ceketi',bottom:'Kargo Şort',shoes:'Sokak Sneaker',hat:'Sokak Orbit',glasses:'Bronz Gözlük',neck:'Bronz Plaka Kolye'}
};
export const productId=(ch,collection,slot)=>'avatar.'+ch+'.'+collection+'.'+slot;
const products=[];
for(const [collection,config] of Object.entries(COLLECTIONS)){
 for(const slot of Object.keys(WARDROBE_SLOTS)){
  if(!optionsFor(config.character,slot).includes(collection))continue;
  if(!names[collection]?.[slot])throw Error('Missing product name '+collection+'/'+slot);
  products.push(Object.freeze({id:productId(config.character,collection,slot),character:config.character,collection,slot,label:names[collection][slot],category:WARDROBE_SLOTS[slot],priceKC:null,saleEnabled:false,visualApproved:false}));
 }
}
for(const [id,h] of Object.entries(HAIR_CATALOG)){
 if(h.archived||!h.fitTag)continue;
 products.push(Object.freeze({id:'avatar.'+h.character+'.hair.'+id,character:h.character,collection:null,slot:'hair',style:id,label:h.label,category:'Saç',priceKC:null,saleEnabled:false,visualApproved:h.visualApproved===true}));
}
export const COSMETIC_PRODUCTS=Object.freeze(products);
const byId=new Map(products.map(p=>[p.id,p]));
if(byId.size!==products.length)throw Error('Duplicate cosmetic product IDs');
export const getProduct=id=>byId.get(id)??null;
export const listProducts=(ch,slot)=>products.filter(p=>p.character===ch&&(!slot||p.slot===slot));
export function lookToProductIds(ch,look){
 if(!validLook(ch,look))throw Error('Invalid look');
 return Object.entries(look).filter(([,id])=>id!=='none').map(([slot,id])=>productId(ch,id,slot));
}
export function productIdsToLook(ch,ids){
 if(!['gece','golge'].includes(ch)||!Array.isArray(ids)||ids.length>Object.keys(WARDROBE_SLOTS).length)throw Error('Invalid product list');
 const look=emptyLook();
 for(const id of ids){
  const p=getProduct(id);
  if(!p||p.character!==ch||!p.collection||look[p.slot]!=='none')throw Error('Incompatible or duplicate product '+id);
  look[p.slot]=p.collection;
 }
 return look;
}
export function checkOwnership(ch,look,ownedIds){
 const owned=new Set(ownedIds??[]),required=lookToProductIds(ch,look),missing=required.filter(id=>!owned.has(id));
 return {allowed:missing.length===0,missing};
}

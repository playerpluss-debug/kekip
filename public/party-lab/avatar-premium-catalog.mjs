// Stable product IDs. Preview availability is NOT ownership or purchase eligibility.
import {COLLECTIONS,WARDROBE_SLOTS,optionsFor,emptyLook,validLook} from './avatar-premium-wardrobe.mjs?v=atelier2';
import {NEW_COLLECTION_PRODUCTS} from './avatar-new-collection-catalog.mjs?v=1';
import {HAIR_CATALOG} from './avatar-quaternius-hair.mjs?v=collection8';
import {season,mantles} from './atelier-cuts.mjs';
import {runway,priceList} from './runway.mjs';
import {runwayCuts} from './runway-cuts.mjs';
const names={...Object.fromEntries(Object.entries({...season,...mantles}).map(([id,s])=>[id,s.names])),
 meadow:{clip:runway.meadow.pin,top:'Adaçayı Reglan Sweatshirt',bottom:'Kıvrık Paça Denim Şort',shoes:'Nane Spor Ayakkabı'},
 harbor:{clip:runway.harbor.pin,top:'Kıyı Bloklu Oversize Tişört',bottom:'Rahat Kesim İndigo Kot',shoes:'Kiremit Süet Sneaker'},
 moonlight:{top:'Ay Işığı Tuniği',bottom:'Gece Moru Tayt',shoes:'Gümüş İşlemeli Bot',earrings:'Ay Kristali Küpe',clip:'Hilal Toka',hat:'Astral Hilal',glasses:'Lavanta Gözlük',skirt:'Ay Işığı Eteği',neck:'Kristal Kolye'},
 neon:{top:'Neon Bomber',bottom:'Arcade Pantolon',shoes:'Neon Spor Ayakkabı',earrings:'Neon Küpe',clip:'Turkuaz Toka',hat:'Neon Pulse',glasses:'Neon Çerçeve',neck:'Neon Plaka Kolye'},
 guardian:{top:'Muhafız Zırhı',bottom:'Muhafız Şortu',shoes:'Muhafız Botu',earrings:'Muhafız Kulak Aksesuarı',clip:'Muhafız Rozeti',hat:'Kuzey Muhafızı',glasses:'Füme Gözlük',neck:'Muhafız Madalyonu'},
 street:{top:'Oversize Sokak Ceketi',bottom:'Kargo Şort',shoes:'Sokak Sneaker',hat:'Sokak Orbit',glasses:'Bronz Gözlük',neck:'Bronz Plaka Kolye'}
};
export const productId=(ch,collection,slot)=>'avatar.'+ch+'.'+collection+'.'+slot;
// User authorized balanced prices and all four collection visuals, not sales.
export const FASHION_PRICES=Object.freeze({
  ...priceList,
  ...Object.fromEntries(runwayCuts.flatMap(([id],i)=>['top','bottom','shoes'].map((slot,j)=>[productId(season[id].character,id,slot),[230,185,160][j]+i%5*5]))),
  "avatar.gece.poppy.top": 220,
  "avatar.gece.poppy.bottom": 175,
  "avatar.gece.poppy.shoes": 155,
  "avatar.gece.slalom.top": 235,
  "avatar.gece.slalom.bottom": 190,
  "avatar.gece.slalom.shoes": 170,
  "avatar.gece.opera.top": 260,
  "avatar.gece.opera.bottom": 215,
  "avatar.gece.opera.shoes": 195,
  "avatar.gece.match.top": 210,
  "avatar.gece.match.bottom": 165,
  "avatar.gece.match.shoes": 145,
  "avatar.gece.orchid.top": 245,
  "avatar.gece.orchid.bottom": 200,
  "avatar.gece.orchid.shoes": 180,
  "avatar.golge.rally.top": 220,
  "avatar.golge.rally.bottom": 175,
  "avatar.golge.rally.shoes": 155,
  "avatar.golge.tundra.top": 235,
  "avatar.golge.tundra.bottom": 190,
  "avatar.golge.tundra.shoes": 170,
  "avatar.golge.pulse.top": 260,
  "avatar.golge.pulse.bottom": 215,
  "avatar.golge.pulse.shoes": 195,
  "avatar.golge.riviera.top": 210,
  "avatar.golge.riviera.bottom": 165,
  "avatar.golge.riviera.shoes": 145,
  "avatar.golge.eclipse.top": 245,
  "avatar.golge.eclipse.bottom": 200,
  "avatar.golge.eclipse.shoes": 180,
  "avatar.gece.meadow.top": 220,
  "avatar.gece.meadow.bottom": 150,
  "avatar.gece.meadow.shoes": 160,
  "avatar.golge.harbor.top": 190,
  "avatar.golge.harbor.bottom": 180,
  "avatar.golge.harbor.shoes": 160,
  "avatar.gece.hair.bunsNatural": 120,
  "avatar.gece.hair.longNatural": 180,
  "avatar.gece.hair.ponyNatural": 150,
  "avatar.gece.hair.bobNatural": 120,
  "avatar.golge.hair.naturalLayers": 150,
  "avatar.golge.hair.sideSweep": 180,
  "avatar.golge.hair.shortCurls": 180,
  "avatar.gece.moonlight.top": 240,
  "avatar.gece.moonlight.bottom": 160,
  "avatar.gece.moonlight.shoes": 180,
  "avatar.gece.moonlight.earrings": 90,
  "avatar.gece.moonlight.clip": 90,
  "avatar.gece.moonlight.hat": 300,
  "avatar.gece.moonlight.glasses": 110,
  "avatar.gece.moonlight.skirt": 180,
  "avatar.gece.moonlight.neck": 140,
  "avatar.gece.neon.top": 220,
  "avatar.gece.neon.bottom": 180,
  "avatar.gece.neon.shoes": 160,
  "avatar.gece.neon.earrings": 80,
  "avatar.gece.neon.clip": 90,
  "avatar.gece.neon.hat": 240,
  "avatar.gece.neon.glasses": 120,
  "avatar.gece.neon.neck": 110,
  "avatar.golge.guardian.top": 300,
  "avatar.golge.guardian.bottom": 180,
  "avatar.golge.guardian.shoes": 200,
  "avatar.golge.guardian.earrings": 90,
  "avatar.golge.guardian.clip": 100,
  "avatar.golge.guardian.hat": 300,
  "avatar.golge.guardian.glasses": 110,
  "avatar.golge.guardian.neck": 140,
  "avatar.golge.street.top": 240,
  "avatar.golge.street.bottom": 160,
  "avatar.golge.street.shoes": 160,
  "avatar.golge.street.hat": 220,
  "avatar.golge.street.glasses": 110,
  "avatar.golge.street.neck": 110,
  ...Object.fromEntries(NEW_COLLECTION_PRODUCTS.map(p=>[p.reservedProductId,p.proposedPriceKC]))
});
const priceFor=id=>{const v=FASHION_PRICES[id];if(!Number.isSafeInteger(v)||v<=0)throw Error('Missing fashion price '+id);return v;};
const products=[];
for(const [collection,config] of Object.entries(COLLECTIONS)){
 for(const slot of Object.keys(WARDROBE_SLOTS)){
  if(!optionsFor(config.character,slot).includes(collection))continue;
  const label=names[collection]?.[slot]??NEW_COLLECTION_PRODUCTS.find(p=>p.collection===collection&&p.slot===slot)?.label;if(!label)throw Error('Missing product name '+collection+'/'+slot);
  products.push(Object.freeze({id:productId(config.character,collection,slot),character:config.character,collection,slot,label,category:WARDROBE_SLOTS[slot],priceKC:priceFor(productId(config.character,collection,slot)),saleEnabled:false,visualApproved:true}));
 }
}
for(const [id,h] of Object.entries(HAIR_CATALOG)){
 if(h.archived||!h.fitTag)continue;
 products.push(Object.freeze({id:'avatar.'+h.character+'.hair.'+id,character:h.character,collection:null,slot:'hair',style:id,label:h.label,category:'Saç',priceKC:priceFor('avatar.'+h.character+'.hair.'+id),saleEnabled:false,visualApproved:h.visualApproved===true}));
}
for(const h of Object.values(runway)){
 const id='avatar.'+h.character+'.hair.'+h.style;
 products.push(Object.freeze({id,character:h.character,collection:h.collection,slot:'hair',style:h.style,label:h.label,category:'Saç',priceKC:priceFor(id),saleEnabled:false,visualApproved:true}));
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
  if(!p||p.character!==ch||!p.collection||p.slot==='hair'||(look[p.slot]??'none')!=='none')throw Error('Incompatible or duplicate product '+id);
  look[p.slot]=p.collection;
 }
 return look;
}
export function checkOwnership(ch,look,ownedIds){
 const owned=new Set(ownedIds??[]),required=lookToProductIds(ch,look),missing=required.filter(id=>!owned.has(id));
 return {allowed:missing.length===0,missing};
}

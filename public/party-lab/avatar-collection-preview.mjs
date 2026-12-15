// Presentation-only collection presets: not products, inventory grants or offers.
import {COSMETIC_PRODUCTS} from './avatar-premium-catalog.mjs?v=atelier2';
import {collectionLook} from './avatar-premium-wardrobe.mjs?v=atelier2';
import {reconcileHeadwear} from './avatar-headwear-compatibility.mjs?v=9';
import {season} from './atelier-cuts.mjs';
import {runway} from './runway.mjs';
const presets=[
 ...Object.entries(season).map(([id,s],i)=>[s.character,id,s.label,['bobNatural','ponyNatural','longNatural','bunsNatural','longNatural','shortCurls','naturalLayers','sideSweep','shortCurls','naturalLayers'][i]]),
 ['gece','meadow','Pazar Sabahı','bunsNatural'],
 ['golge','harbor','Sahil Molası','sideSweep'],
 ['gece','moonlight','Ay Işığı','longNatural'],
 ['gece','neon','Neon Diva','ponyNatural'],
 ['golge','guardian','Gece Muhafızı','naturalLayers'],
 ['golge','street','Sokak Efsanesi','shortCurls'],
 ['gece','rose','Gül Bahçesi','longNatural'],
 ['golge','aviator','Kuzey Pilotu','naturalLayers']
];
export const COLLECTION_PREVIEWS=Object.freeze(presets.map(([character,collection,name,hair])=>{
 hair=runway[collection]?.style||hair;
 const pieces=COSMETIC_PRODUCTS.filter(p=>p.character===character&&(p.collection===collection||p.style===hair));
 return Object.freeze({id:'preview.set.'+collection,character,collection,name,hair,set:true,category:'sets',saleEnabled:false,priceKC:null,price:null,pieceCount:pieces.length,hasClip:pieces.some(p=>p.slot==='clip')&&pieces.some(p=>p.slot==='hat'),pieces:Object.freeze(pieces.map(p=>p.id))});
}));
export function getCollectionPreview(id){return COLLECTION_PREVIEWS.find(p=>p.id===id)||null;}
export function collectionPreviewLook(id,variant='hat'){
 const p=getCollectionPreview(id);if(!p||!['hat','clip'].includes(variant)||(variant==='clip'&&!p.hasClip))throw Error('Geçersiz set önizlemesi.');
 const look=collectionLook(p.character,p.collection);
 if(variant==='clip')look.hat='none';else if(look.hat!=='none')look.clip='none';
 return Object.freeze({character:p.character,hair:p.hair,items:Object.freeze(reconcileHeadwear(look,p.hair).look)});
}

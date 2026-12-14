// Existing reversible face cosmetics; independent of the 38 priced fashion products.
import {IRIS_PRESETS} from './avatar-iris-cosmetics.mjs?v=7';
import {EYE_SHAPES} from './avatar-eye-shapes.mjs?v=6';
import {BROW_STYLES} from './avatar-brow-styles.mjs?v=2';
export const FACE_CATEGORIES=Object.freeze({iris:'Göz rengi',shape:'Göz şekli',brow:'Kaş'});
export const FACE_STYLES=Object.freeze({iris:IRIS_PRESETS,shape:EYE_SHAPES,brow:BROW_STYLES});
export const defaultFace=()=>({iris:'default',shape:'default',brow:'default'});
export const faceId=(ch,slot,style)=>'avatar.'+ch+'.face.'+slot+'.'+style;
// Owner provisional visual approval, 2026-12-14. Fixed list only; future styles are not automatically approved.
const approvedStyles=Object.freeze({iris:Object.freeze(['default','sapphire','emerald','amber','amethyst','moonlight','hazel','chestnut','turquoise','graphite','rose']),shape:Object.freeze(['default','almond','round','lifted','softAlmond','open','gentleLift']),brow:Object.freeze(['default','soft','straight','arch','bold','natural','feather','softarch'])});
export const FACE_PRODUCTS=Object.freeze(['gece','golge'].flatMap(character=>Object.entries(FACE_STYLES).flatMap(([slot,styles])=>Object.entries(styles).map(([style,s])=>Object.freeze({id:faceId(character,slot,style),character,slot,style,label:FACE_CATEGORIES[slot]+' · '+s.label,category:FACE_CATEGORIES[slot],starter:style==='default',priceKC:null,saleEnabled:false,visualApproved:approvedStyles[slot]?.includes(style)===true})))));
export function faceProducts(ch,owned=[]){const set=new Set(owned);return FACE_PRODUCTS.filter(p=>p.character===ch&&(p.starter||set.has(p.id)));}
export function cleanOwnedFace(ch,value,owned=[]){
 if(!['gece','golge'].includes(ch)||!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==3)throw Error('Yüz seçimi geçersiz.');
 const result=defaultFace(),available=new Set(faceProducts(ch,owned).map(p=>p.id));
 for(const slot of Object.keys(result)){const style=value[slot];if(typeof style!=='string'||!Object.hasOwn(FACE_STYLES[slot],style))throw Error('Yüz seçimi geçersiz.');if(!available.has(faceId(ch,slot,style)))throw Error('Bu yüz kozmetiği envanterinde yok.');result[slot]=style;}
 return result;
}

// Review-only planning, not live balances, purchase prices, rewards or an economy mutation.
import {COSMETIC_PRODUCTS} from './avatar-premium-catalog.mjs?v=25-six-collections';
import {FACE_PRODUCTS} from './avatar-face-catalog.mjs?v=1';
import {proposedFacePrice} from './avatar-face-price-proposal.mjs?v=1';
export const BASELINE=Object.freeze({dailyLoginKC:10,matchDailyCapKC:100,matchRewardMinKC:5,matchRewardMaxKC:15});
export const SCENARIOS=Object.freeze([10,30,50,110]);
export function savingDays(price,netDaily){if(!Number.isSafeInteger(price)||price<0||!Number.isSafeInteger(netDaily)||netDaily<=0)throw Error('Invalid saving scenario');return Math.ceil(price/netDaily);}
export function economyReview(){
 const characters=['gece','golge'].map(character=>{
  const fashion=COSMETIC_PRODUCTS.filter(p=>p.character===character),face=FACE_PRODUCTS.filter(p=>p.character===character);
  const fashionKC=fashion.reduce((n,p)=>n+p.priceKC,0),faceKC=face.reduce((n,p)=>n+proposedFacePrice(p.id),0);
  return {character,fashionCount:fashion.length,faceCount:face.length,fashionKC,faceKC,totalKC:fashionKC+faceKC};
 });
 const collections=[...new Set(COSMETIC_PRODUCTS.map(p=>p.collection).filter(Boolean))].map(id=>{const pieces=COSMETIC_PRODUCTS.filter(p=>p.collection===id);return {id,character:pieces[0].character,pieces:pieces.length,totalKC:pieces.reduce((n,p)=>n+p.priceKC,0)};});
 return {characters,collections,totalKC:characters.reduce((n,p)=>n+p.totalKC,0),salesEnabled:false};
}

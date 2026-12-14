// Review-only KC proposal. Never import into the purchase or entitlement path.
import {FACE_PRODUCTS} from './avatar-face-catalog.mjs?v=1';
export const FACE_PRICE_STATUS='proposal-awaiting-owner-approval';
export const FACE_CATEGORY_PRICES=Object.freeze({iris:40,shape:70,brow:50});
export const FACE_PRICE_PROPOSAL=Object.freeze(Object.fromEntries(FACE_PRODUCTS.map(p=>[p.id,p.starter?0:FACE_CATEGORY_PRICES[p.slot]])));
export function proposedFacePrice(id){return Object.hasOwn(FACE_PRICE_PROPOSAL,id)?FACE_PRICE_PROPOSAL[id]:null;}

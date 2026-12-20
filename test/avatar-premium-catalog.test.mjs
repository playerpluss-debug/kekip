import test from 'node:test';
import assert from 'node:assert/strict';
import {COSMETIC_PRODUCTS,getProduct,listProducts,lookToProductIds,productIdsToLook,checkOwnership} from '../public/party-lab/avatar-premium-catalog.mjs';
import {collectionLook} from '../public/party-lab/avatar-premium-wardrobe.mjs';
test('352 distinct approved preview products; server alone authorizes purchases',()=>{
 assert.equal(COSMETIC_PRODUCTS.length,352);
 assert.equal(listProducts('gece').length,182);
 assert.equal(listProducts('golge').length,170);
 assert.equal(new Set(COSMETIC_PRODUCTS.map(p=>p.id)).size,352);
 assert.ok(COSMETIC_PRODUCTS.every(p=>!p.saleEnabled&&p.visualApproved&&Number.isSafeInteger(p.priceKC)&&p.priceKC>0));
 assert.equal(listProducts('gece','hair').length,31);
 assert.equal(listProducts('golge','hair').length,30);
});
test('stable IDs round trip and reject cross character/duplicate slots',()=>{
 const look=collectionLook('gece','moonlight'),ids=lookToProductIds('gece',look);
 assert.deepEqual(productIdsToLook('gece',ids),look);
 assert.throws(()=>productIdsToLook('golge',ids));
 assert.throws(()=>productIdsToLook('gece',[ids[0],ids[0]]));
 assert.equal(getProduct('not-a-product'),null);
 assert.deepEqual(checkOwnership('gece',look,ids.slice(1)),{allowed:false,missing:[ids[0]]});
 assert.equal(checkOwnership('gece',look,ids).allowed,true);
});

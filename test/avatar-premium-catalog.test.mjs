import test from 'node:test';
import assert from 'node:assert/strict';
import {COSMETIC_PRODUCTS,getProduct,listProducts,lookToProductIds,productIdsToLook,checkOwnership} from '../public/party-lab/avatar-premium-catalog.mjs';
import {collectionLook} from '../public/party-lab/avatar-premium-wardrobe.mjs';
test('35 distinct current cosmetic preview products, no live prices or purchases',()=>{
 assert.equal(COSMETIC_PRODUCTS.length,35);
 assert.equal(listProducts('gece').length,21);
 assert.equal(listProducts('golge').length,14);
 assert.equal(new Set(COSMETIC_PRODUCTS.map(p=>p.id)).size,35);
 assert.ok(COSMETIC_PRODUCTS.every(p=>!p.saleEnabled&&!p.visualApproved&&p.priceKC===null));
 assert.equal(listProducts('gece','hair').length,4);
 assert.equal(listProducts('golge','hair').length,0);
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

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {priceFish,priceFillet,PRICE_RANGES}=require('../city-fish-sales');
const {RECIPES,RARITIES,slicePricing,recipeQuote}=require('../city-production-catalog');
test('each real species, every valid millimetre and every eligible recipe improves net proceeds',async()=>{
 const {FISH_CATALOG}=await import('../public/party-lab/avatar30-fish-catalog.mjs');
 for(const fish of FISH_CATALOG){
  let last=0;
  for(let mm=Math.ceil(fish.minLength*10);mm<=Math.floor(fish.maxLength*10);mm++){
   const raw=priceFish(fish,mm),slice=slicePricing(raw);
   assert.ok(raw>=last);last=raw;
   assert.ok(raw>=PRICE_RANGES[fish.rarity][0]&&raw<=PRICE_RANGES[fish.rarity][1]);
   assert.equal(slice.salePrice,priceFillet(raw));
   assert.equal(slice.salePrice-slice.fee,slice.net);
   assert.ok(slice.net>raw);
   for(const r of Object.values(RECIPES)){
    if(RARITIES.indexOf(fish.rarity)<RARITIES.indexOf(r.minRarity))continue;
    const q=recipeQuote(r.key,raw,fish.rarity);
    assert.equal(q.salePrice-q.ingredientsCost-q.fee,q.net);
    assert.ok(q.net>slice.net);
   }
  }
 }
});

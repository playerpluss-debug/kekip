'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {MATERIALS,RECIPES,RARITIES,slicePricing,groceryQuote,recipeQuote,sliceProduct}=require('../city-production-catalog');
test('all six recipes use available grocery ingredients',()=>{
 assert.equal(Object.keys(MATERIALS).length,8);
 assert.equal(Object.keys(RECIPES).length,6);
 for(const recipe of Object.values(RECIPES)){
  assert.ok(RARITIES.includes(recipe.minRarity));
  for(const [key,n] of Object.entries(recipe.ingredients))assert.ok(MATERIALS[key]&&Number.isSafeInteger(n)&&n>0);
 }
});
test('each permitted production step increases net proceeds',()=>{
 for(let raw=1;raw<=50;raw++){
  const sliced=slicePricing(raw);
  assert.ok(sliced.net>raw);
  assert.equal(sliced.net,sliced.salePrice-sliced.fee);
  for(const recipe of Object.values(RECIPES)){
   const meal=recipeQuote(recipe.key,raw,'mythic');
   assert.ok(meal.net>sliced.net);
   assert.equal(meal.net,meal.salePrice-meal.fee-meal.ingredientsCost);
  }
 }
});
test('invalid quantities, keys and chef recipe rarity rejected',()=>{
 for(const n of [0,-1,101,1.5,'2'])assert.throws(()=>groceryQuote('grocery_lemon',n));
 assert.throws(()=>groceryQuote('__proto__',1));
 assert.throws(()=>recipeQuote('meal_chef_fish',4,'common'));
 assert.equal(groceryQuote('grocery_lemon',3).total,6);
});
test('fillet retains trusted catch identity, length, weight and rarity',()=>{
 const species={id:'testfish',name:'Test',rarity:'rare',minLength:10,maxLength:30};
 const fish={catchId:'catch-1',species:'testfish',rarity:'rare',lengthMm:200,weightG:400};
 const product=sliceProduct(fish,species);
 assert.equal(product.definition.category,'processed_fish');
 assert.equal(product.metadata.originCatchId,fish.catchId);
 assert.equal(product.metadata.lengthMm,200);
 assert.equal(product.metadata.weightG,400);
 assert.equal(product.metadata.rarity,'rare');
 assert.throws(()=>sliceProduct({...fish,rarity:'mythic'},species));
});

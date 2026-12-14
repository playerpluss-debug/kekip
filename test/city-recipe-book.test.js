'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {buildRecipeBook}=require('../city-production');
const {RECIPES,recipeQuote}=require('../city-production-catalog');
test('all recipes remain discoverable with no rented house or owned ingredients',()=>{
 const book=buildRecipeBook({materials:{},fish:[]});
 assert.equal(book.recipes.length,Object.keys(RECIPES).length);
 assert.equal(book.materialsCatalog.length,8);
 assert.ok(book.recipes.every(r=>r.ownedFish.length===0&&r.range.length>0));
});
test('book ranges and owned-fillet estimates match authoritative production pricing',()=>{
 const fish=[{id:'common',rawValue:2,rarity:'common'},{id:'rare',rawValue:6,rarity:'rare'},{id:'mythic',rawValue:50,rarity:'mythic'}];
 const book=buildRecipeBook({materials:{grocery_lemon:1},fish});
 for(const r of book.recipes){
  for(const q of r.range)for(let i=0;i<2;i++){
   const actual=recipeQuote(r.key,q.raw[i],q.rarity);
   assert.equal(q.sale[i],actual.salePrice);
   assert.equal(q.net[i],actual.net);
   assert.equal(q.fee[i],actual.fee);
   assert.equal(q.extra[i],actual.net-q.raw[i]);
  }
  for(const f of r.ownedFish){
   const origin=fish.find(x=>x.id===f.id),actual=recipeQuote(r.key,origin.rawValue,origin.rarity);
   assert.equal(f.sale,actual.salePrice);
   assert.equal(f.net,actual.net);
  }
 }
 assert.equal(book.recipes.find(r=>r.key==='meal_chef_fish').ownedFish.some(f=>f.id==='common'),false);
});

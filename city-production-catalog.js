'use strict';
// KEKIP City production v0.1. Internal server catalog; prices are initial proposals.
// Nothing is exposed to players until the dedicated production routes are attached.
const {priceFish,priceFillet}=require('./city-fish-sales');
const material=(key,name,price)=>Object.freeze({key,name,price,category:'material',stackable:true});
const MATERIALS=Object.freeze(Object.fromEntries([
 material('grocery_salt','Tuz',1),material('grocery_lemon','Limon',2),
 material('grocery_flour','Un',2),material('grocery_oil','Yağ',3),
 material('grocery_vegetables','Sebze',3),material('grocery_spice','Baharat',4),
 material('grocery_sauce','Özel sos',6),material('grocery_bread','Ekmek',2)
].map(x=>[x.key,x])));
const RARITIES=Object.freeze(['common','uncommon','rare','epic','legendary','mythic']);
const recipe=(key,name,ingredients,minRarity='common')=>Object.freeze({
 key,name,category:'meal',stackable:false,ingredients:Object.freeze(ingredients),minRarity
});
const RECIPES=Object.freeze(Object.fromEntries([
 recipe('meal_grilled_fish','Izgara balık',{grocery_lemon:1,grocery_salt:1}),
 recipe('meal_crispy_fish','Çıtır balık',{grocery_flour:1,grocery_oil:1}),
 recipe('meal_fish_soup','Balık çorbası',{grocery_vegetables:1,grocery_salt:1}),
 recipe('meal_fish_sandwich','Balık sandviç',{grocery_bread:1,grocery_sauce:1}),
 recipe('meal_baked_fish','Fırında balık',{grocery_vegetables:1,grocery_spice:1}),
 recipe('meal_chef_fish','Şefin özel tabağı',{grocery_sauce:1,grocery_spice:1},'rare')
].map(x=>[x.key,x])));
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const get=(catalog,key)=>typeof key==='string'&&Object.hasOwn(catalog,key)?catalog[key]:null;
function requireKC(value){if(!Number.isSafeInteger(value)||value<1)fail('Geçersiz ürün değeri.');return value;}
function slicePricing(rawValue){
 const raw=requireKC(rawValue),fee=Math.max(1,Math.ceil(raw*.1)),bonus=Math.max(1,Math.ceil(raw*.15));
 return {rawValue:raw,fee,salePrice:priceFillet(raw),net:raw+bonus};
}
function groceryQuote(key,quantity){
 const item=get(MATERIALS,key);
 if(!item||!Number.isSafeInteger(quantity)||quantity<1||quantity>100)fail('Geçersiz bakkal ürünü veya miktarı.');
 return {item,quantity,total:item.price*quantity};
}
function recipeQuote(key,rawValue,rarity){
 const item=get(RECIPES,key),rank=RARITIES.indexOf(rarity);
 if(!item||rank<0)fail('Geçersiz tarif veya balık nadirliği.');
 if(rank<RARITIES.indexOf(item.minRarity))fail('Bu tarif için daha nadir bir balık gerekli.');
 const sliced=slicePricing(rawValue);
 const ingredientsCost=Object.entries(item.ingredients).reduce((n,[k,q])=>n+MATERIALS[k].price*q,0);
 const bonus=Math.max(2,Math.ceil(sliced.net*.25));
 const salePrice=sliced.salePrice+ingredientsCost+bonus;
 return {item,ingredientsCost,fee:sliced.fee,salePrice,net:salePrice-ingredientsCost-sliced.fee};
}
// Use only a server-loaded catch and catalog species, never client-provided values.
function sliceProduct(catchRow,species){
 if(!catchRow||!species||catchRow.species!==species.id||catchRow.rarity!==species.rarity||
 !RARITIES.includes(species.rarity)||!Number.isSafeInteger(catchRow.lengthMm)||catchRow.lengthMm<1||
 !Number.isSafeInteger(catchRow.weightG)||catchRow.weightG<1||
 typeof catchRow.catchId!=='string'||!catchRow.catchId)fail('Balık kaydı doğrulanamadı.');
 const price=slicePricing(priceFish(species,catchRow.lengthMm));
 return {definition:{key:'fillet_'+species.id,category:'processed_fish',stackable:false},
 metadata:{name:species.name+' dilimi',species:species.id,rarity:species.rarity,
 lengthMm:catchRow.lengthMm,weightG:catchRow.weightG,originCatchId:catchRow.catchId,
 rawValue:price.rawValue},price};
}
module.exports={MATERIALS,RECIPES,RARITIES,slicePricing,groceryQuote,recipeQuote,sliceProduct};

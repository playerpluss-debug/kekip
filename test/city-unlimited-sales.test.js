'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const species={id:'testfish',name:'Test',rarity:'mythic',minLength:10,maxLength:30};
const schemas={ensureFishingSchema:async()=>{},ensureInventorySchema:async()=>{}};
function load(file,dependencies){
 const source=fs.readFileSync(path.join(root,file),'utf8').replaceAll("import('./public/party-lab/avatar30-fish-catalog.mjs')","Promise.resolve(fishCatalog)");
 const m={exports:{}};
 new Function('module','exports','require','fishCatalog',source)(m,m.exports,dependencies,{FISH_CATALOG:[species]});
 return m.exports;
}
test('raw fish, fillet and meal sales stay available beyond the former 100 KC limit; retries do not pay twice',async()=>{
 const sales=load('city-fish-sales.js',()=>schemas);
 const catalog=load('city-production-catalog.js',()=>sales);
 const prod=load('city-production.js',n=>n.includes('catalog')?catalog:n.includes('fish-sales')?sales:schemas);
 let total=175,balance=400,active,quantity=1,sold=false;
 const paid=new Map(),receipt=new Map();
 const query=async(sql,args=[])=>{
  const ret=(rows=[])=>({rows,rowCount:rows.length});
  if(/^(BEGIN|COMMIT|ROLLBACK|CREATE TABLE)/.test(sql.trim()))return ret();
  if(sql.includes('SELECT id FROM kekip_football_accounts'))return ret([{id:'a'}]);
  if(sql.includes('SELECT amount FROM kekip_coin_ledger'))return ret(paid.has(args[1])?[{amount:paid.get(args[1])}]:[]);
  if(sql.includes('SELECT operation,payload='))return ret(receipt.has(args[1])?[receipt.get(args[1])]:[]);
  if(sql.includes('SELECT coalesce(sum(amount)'))return ret([{balance,earnedToday:total}]);
  if(sql.includes('FOR UPDATE OF i,'))return ret(!sold&&quantity===1?[{recipeKey:'meal_chef_fish',catchId:'catch',species:species.id,rarity:species.rarity,lengthMm:300}]:[]);
  if(sql.startsWith('UPDATE kekip_city_inventory')){quantity=0;return ret([{id:active}]);}
  if(sql.startsWith('UPDATE kekip_city_fish_catches')){sold=true;return ret([{id:'catch'}]);}
  if(sql.includes('INSERT INTO kekip_coin_ledger')){const amount=args[3];balance+=amount;total+=amount;paid.set(args[1],amount);return ret();}
  if(sql.includes('INSERT INTO kekip_city_production_receipts')){receipt.set(args[1],{operation:args[2],matches:true,result:JSON.parse(args[4])});return ret();}
  throw Error('Unexpected SQL: '+sql);
 };
 const db={query,connect:async()=>({query,release(){}})};
 for(const kind of ['fish','fillet','meal']){
  quantity=1;sold=false;active=kind+':11111111-1111-4111-8111-111111111111';
  const amount=kind==='fish'?50:kind==='fillet'?sales.priceFillet(50):catalog.recipeQuote('meal_chef_fish',50,'mythic').salePrice;
  const before=total,sell=()=>kind==='meal'?prod.sellMeal(db,'a',{requestId:'22222222-2222-4222-8222-222222222222',mealId:active,expectedPrice:amount}):sales.sellFish(db,'a',active,amount);
  assert.equal((await sell()).ok,true);
  assert.equal((await sell()).ok,true);
  assert.equal(total,before+amount);
  assert.equal(quantity,0);assert.equal(sold,true);
 }
 assert.equal(total,376);
 assert.equal((await sales.totals(db,'a')).dailyCap,null);
});
test('cafe and fisherman interfaces do not gate sales by daily earnings',()=>{
 const cafe=fs.readFileSync(path.join(root,'public/party-lab/city-cafe-ui.mjs'),'utf8');
 const fish=fs.readFileSync(path.join(root,'public/party-lab/city-fishing-shop-ui.mjs'),'utf8');
 assert.doesNotMatch(cafe,/data\.remaining|dailyCap|Günlük limit/);
 assert.doesNotMatch(fish,/\bq\.remaining\b|\bq\.dailyCap\b/);
});

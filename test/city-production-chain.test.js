'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
async function verifyChain(read,assert){
 const species={id:'testfish',name:'Test fish',rarity:'mythic',minLength:10,maxLength:30};
 const load=(file,req)=>{const m={exports:{}};new Function('module','exports','require','fishCatalog',read(file).replaceAll("import('./public/party-lab/avatar30-fish-catalog.mjs')","Promise.resolve(fishCatalog)"))(m,m.exports,req,{FISH_CATALOG:[species]});return m.exports};
 const rawId='fish:11111111-1111-4111-8111-111111111111',catchId=rawId.slice(5),leaseId='a'.repeat(32),home={houseId:'house1',leaseId};
 const uuid=n=>'22222222-2222-4222-8222-'+String(n).padStart(12,'0');
 let state={balance:100,earned:0,sold:false,items:{[rawId]:{id:rawId,category:'fish',quantity:1}},receipts:{}},saved=null,seq=0,activeLease=true,placed=true;
 const clone=x=>JSON.parse(JSON.stringify(x));
 const rows=x=>({rows:x,rowCount:x.length});
 const query=async(sql,a=[])=>{
  if(sql==='BEGIN'){saved=clone(state);return rows([])}
  if(sql==='COMMIT'){saved=null;return rows([])}
  if(sql==='ROLLBACK'){if(saved)state=saved;saved=null;return rows([])}
  if(sql.startsWith('CREATE TABLE'))return rows([]);
  if(sql.includes('SELECT id FROM kekip_football_accounts'))return rows([{id:'a'}]);
  if(sql.includes('SELECT operation,payload=')){const prior=state.receipts[a[1]];return rows(prior?[{operation:prior.operation,matches:prior.payload===a[2],result:prior.result}]:[])}
  if(sql.includes('INSERT INTO kekip_city_production_receipts')){state.receipts[a[1]]={operation:a[2],payload:a[3],result:JSON.parse(a[4])};return rows([])}
  if(sql.includes('SELECT coalesce(sum(amount)'))return rows([{balance:state.balance,earnedToday:state.earned}]);
  if(sql.includes('FROM kekip_city_house_leases'))return rows(activeLease&&a[2]===leaseId?[{lease_id:leaseId,layout:[{id:'kitchen',x:0,z:0,stored:!placed}]}]:[]);
  if(sql.includes('FOR UPDATE OF i,f')){const item=state.items[a[1]];if(!item||item.quantity!==1||state.sold)return rows([]);return rows([{id:item.id,recipeKey:item.key,catchId,species:species.id,rarity:species.rarity,lengthMm:300,weightG:500}]);}
  if(sql.includes("category='material' AND item_key=$2"))return rows(Object.values(state.items).filter(x=>x.category==='material'&&x.key===a[1]&&x.quantity>0));
  if(sql.startsWith('UPDATE kekip_city_inventory')){const item=state.items[a[1]];const n=sql.includes('quantity=quantity-$3')?a[2]:1;if(!item||item.quantity<n)return rows([]);item.quantity-=n;return rows([{id:item.id}])}
  if(sql.startsWith('UPDATE kekip_city_fish_catches')){if(state.sold)return rows([]);state.sold=true;return rows([{id:catchId}])}
  if(sql.includes('INSERT INTO kekip_coin_ledger')){const amount=sql.includes("'city_meal_sale'")?a[3]:a[4];state.balance+=amount;if(amount>0)state.earned+=amount;return rows([])}
  throw Error('Unexpected SQL '+sql);
 };
 const schemas={ensureInventorySchema:async()=>{},ensureFishingSchema:async()=>{},requireInventorySpace:async()=>{},grantInventoryItem:async(c,g)=>{state.items[g.id]={id:g.id,category:g.definition.category,key:g.definition.key,quantity:g.quantity??1,metadata:g.metadata}}};
 const sales=load('city-fish-sales.js',()=>schemas),catalog=load('city-production-catalog.js',()=>sales);
 const prod=load('city-production.js',n=>n==='node:crypto'?{randomUUID:()=>uuid(++seq+100)}:n.includes('catalog')?catalog:n.includes('fish-sales')?sales:n.includes('house-leases')?{validHouseId:x=>x==='house1'}:schemas);
 const db={query,connect:async()=>({query,release(){}})};
 const deny=()=>{throw Object.assign(Error('Outside station'),{status:403})};
 const buy=(key,price,n)=>prod.buyGrocery(db,'a',{requestId:uuid(n),key,quantity:1,expectedTotal:price});
 await assert.rejects(()=>prod.buyGrocery(db,'a',{requestId:uuid(1),key:'grocery_lemon',quantity:1,expectedTotal:2},{guard:deny}),{status:403});
 assert.equal(state.balance,100);
 const lemon=await buy('grocery_lemon',2,1);assert.equal(state.balance,98);
 await buy('grocery_lemon',2,1);assert.equal(state.balance,98);
 const sliced=await prod.sliceFish(db,'a',{requestId:uuid(2),fishId:rawId,expectedFee:5});assert.equal(state.balance,93);assert.equal(state.items[rawId].quantity,0);
 const cook=()=>prod.cookMeal(db,'a',{...home,requestId:uuid(3),fishId:sliced.outputId,recipeKey:'meal_grilled_fish'});
 await assert.rejects(cook,{status:409});assert.equal(state.items[lemon.outputId].quantity,1);assert.equal(state.items[sliced.outputId].quantity,1);
 const salt=await buy('grocery_salt',1,4);assert.equal(state.balance,92);
 activeLease=false;await assert.rejects(cook,{status:403});activeLease=true;
 placed=false;await assert.rejects(cook,{status:409});placed=true;
 const meal=await cook();assert.equal(state.items[lemon.outputId].quantity,0);assert.equal(state.items[salt.outputId].quantity,0);assert.equal(state.items[sliced.outputId].quantity,0);
 assert.equal((await cook()).outputId,meal.outputId);
 const sell=()=>prod.sellMeal(db,'a',{requestId:uuid(5),mealId:meal.outputId,expectedPrice:meal.salePrice});
 await sell();assert.equal(state.balance,173);assert.equal(state.items[meal.outputId].quantity,0);assert.equal(state.sold,true);
 await sell();assert.equal(state.balance,173);
 await assert.rejects(()=>prod.sellMeal(db,'a',{requestId:uuid(6),mealId:meal.outputId,expectedPrice:meal.salePrice}),{status:404});
 assert.equal(state.balance,173);
 return {balance:state.balance,earned:state.earned,missingIngredientRollback:true,leaseExpiry:true,storedKitchen:true,duplicatePaymentPrevented:true,stationGuard:true};
}
test('trade chain consumes inputs atomically, verifies lease and prevents duplicate payout',()=>verifyChain(file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8'),assert));

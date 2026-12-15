'use strict';
// Internal transaction service. No public routes; building access and home ownership
// must be verified by the calling server before enabling any production endpoint.
const {randomUUID}=require('node:crypto');
const {ensureFishingSchema}=require('./city-fishing-book');
const {ensureInventorySchema,grantInventoryItem,requireInventorySpace}=require('./city-inventory');
const {MATERIALS,RECIPES,recipeQuote,groceryQuote,sliceProduct,slicePricing}=require('./city-production-catalog');
const schemas=new WeakMap();
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const validRequest=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id);
async function ensureProductionSchema(db){
 await ensureInventorySchema(db);await ensureFishingSchema(db);
 let p=schemas.get(db);
 if(!p){
 p=db.query(`CREATE TABLE IF NOT EXISTS kekip_city_production_receipts(
 account_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 request_id text NOT NULL, operation text NOT NULL, payload jsonb NOT NULL,
 result jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(account_id,request_id))`).catch(e=>{schemas.delete(db);throw e;});
 schemas.set(db,p);
 }
 await p;
}
async function runOperation(db,accountId,requestId,operation,payload,execute){
 if(!validRequest(requestId))fail('Geçersiz işlem kimliği.');
 requestId=requestId.toLowerCase();
 await ensureProductionSchema(db);
 const c=await db.connect();
 try{
 await c.query('BEGIN');
 const lock=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[accountId]);
 if(!lock.rowCount)fail('Hesap erişimi kapalı.',403);
 const prior=await c.query('SELECT operation,payload=$3::jsonb AS matches,result FROM kekip_city_production_receipts WHERE account_id=$1 AND request_id=$2',[accountId,requestId,JSON.stringify(payload)]);
 if(prior.rowCount){
 const r=prior.rows[0];if(r.operation!==operation||!r.matches)fail('İşlem kimliği başka bir istekte kullanılmış.',409);
 await c.query('COMMIT');return {...r.result,replayed:true};
 }
 const result=await execute(c,requestId);
 await c.query('INSERT INTO kekip_city_production_receipts(account_id,request_id,operation,payload,result) VALUES($1,$2,$3,$4::jsonb,$5::jsonb)',[accountId,requestId,operation,JSON.stringify(payload),JSON.stringify(result)]);
 await c.query('COMMIT');return result;
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
}
async function balance(c,accountId){
 const q=await c.query('SELECT coalesce(sum(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1',[accountId]);
 return Number(q.rows[0].balance);
}
async function debit(c,accountId,requestId,kind,label,amount){
 if(!Number.isSafeInteger(amount)||amount<1)fail('Geçersiz ödeme.');
 if(await balance(c,accountId)<amount)fail('Yeterli KC yok.',409);
 await c.query('INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,$2,$3,$4,$5)',[accountId,kind,requestId,label,-amount]);
}
async function buyGrocery(db,accountId,{requestId,key,quantity,expectedTotal}={}, {reauthorize=async()=>{},guard=()=>{}}={}){
 const quote=groceryQuote(key,quantity);
 if(quote.total!==expectedTotal)fail('Ürün fiyatı değişti. Listeyi yenile.',409);
 return runOperation(db,accountId,requestId,'grocery_buy',{key,quantity,expectedTotal},async(c,id)=>{
 await reauthorize(c);guard();
 const {item,total}=quote,metadata={name:item.name};
 await requireInventorySpace(c,accountId,item,metadata);
 await debit(c,accountId,id,'city_grocery_buy','Bakkal · '+item.name,total);
 const outputId='grocery:'+randomUUID();
 await grantInventoryItem(c,{id:outputId,accountId,definition:item,quantity,metadata,source:'grocery'});
 return {ok:true,outputId,quantity,paid:total,balance:await balance(c,accountId)};
 });
}
async function sliceFish(db,accountId,{requestId,fishId,expectedFee}={}, {reauthorize=async()=>{},guard=()=>{}}={}){
 if(typeof fishId!=='string'||!fishId.startsWith('fish:')||!validRequest(fishId.slice(5))||!Number.isSafeInteger(expectedFee)||expectedFee<1)fail('Geçersiz dilimleme isteği.');
 const {FISH_CATALOG}=await import('./public/party-lab/avatar30-fish-catalog.mjs');
 return runOperation(db,accountId,requestId,'fish_slice',{fishId,expectedFee},async(c,id)=>{
 await reauthorize(c);guard();
 const q=await c.query(`SELECT f.id AS "catchId",f.species,f.rarity,f.length_mm AS "lengthMm",f.weight_g AS "weightG"
 FROM kekip_city_inventory i JOIN kekip_city_fish_catches f ON i.id='fish:'||f.id AND i.account_id=f.account_id
 WHERE i.account_id=$1 AND i.id=$2 AND i.category='fish' AND i.quantity=1 AND f.sold_at IS NULL
 FOR UPDATE OF i,f`,[accountId,fishId]);
 if(!q.rowCount)fail('Bu balık envanterinde bulunamadı.',404);
 const fish=q.rows[0],product=sliceProduct(fish,FISH_CATALOG.find(x=>x.id===fish.species));
 if(product.price.fee!==expectedFee)fail('İşlem ücreti değişti. Listeyi yenile.',409);
 // Consume first so a full bag can exchange one unique fish for one unique fillet.
 // A failed fee or capacity check rolls back the consumption.
 const consumed=await c.query('UPDATE kekip_city_inventory SET quantity=0 WHERE account_id=$1 AND id=$2 AND quantity=1 RETURNING id',[accountId,fishId]);
 if(!consumed.rowCount)fail('Balık artık mevcut değil.',409);
 await requireInventorySpace(c,accountId,product.definition,product.metadata);
 await debit(c,accountId,id,'city_fish_slice','Kasap · '+product.metadata.name,product.price.fee);
 const outputId='fillet:'+randomUUID();
 await grantInventoryItem(c,{id:outputId,accountId,definition:product.definition,metadata:product.metadata,source:'butcher'});
 // Leave the catch record intact for collection and size records.
 return {ok:true,outputId,paid:product.price.fee,salePrice:product.price.salePrice,balance:await balance(c,accountId)};
 });
}
// Raw quotes intentionally exclude previously sliced catches.
async function quoteButcher(db,id,{limit=24,offset=0,enabled=false}={}){
 const q=await require('./city-fish-sales').quoteFishSales(db,id,{limit,offset,enabled});
 return {...q,items:q.items.map(f=>({...f,...slicePricing(f.price)}))};
}
async function quoteGrocery(db,id,enabled=false){
 await ensureInventorySchema(db);
 const [wallet,owned]=await Promise.all([balance(db,id),db.query("SELECT item_key AS key,coalesce(sum(quantity),0) AS quantity FROM kekip_city_inventory WHERE account_id=$1 AND category='material' AND quantity>0 GROUP BY item_key",[id])]);
 const counts=new Map(owned.rows.map(r=>[r.key,Number(r.quantity)]));
 return {enabled,balance:wallet,items:Object.values(MATERIALS).map(item=>({...item,owned:counts.get(item.key)||0}))};
}
// Cooking is restricted to the active rented house and its saved, placed starter kitchen.
async function kitchenAccess(c,id,b,lock=false){
 if(!require('./city-house-leases').validHouseId(b?.houseId)||typeof b.leaseId!=='string'||!/^[a-f0-9]{32}$/.test(b.leaseId))fail('Geçerli ev kiralaması gerekli.',403);
 const q=await c.query("SELECT l.lease_id,a.layout FROM kekip_city_house_leases l JOIN kekip_city_house_archive a ON a.house_id=l.house_id AND a.account_id=l.tenant_id WHERE l.house_id=$1 AND l.tenant_id=$2 AND l.lease_id=$3 AND l.ends_at>clock_timestamp()"+(lock?' FOR UPDATE OF l,a':''),[b.houseId,id,b.leaseId]);
 if(!q.rowCount)fail('Kiralama süren veya ev yetkin sona erdi.',403);
 const key=b.kitchenId??'kitchen';
 if(key!=='kitchen'&&!require('./home-furniture').CATALOG.some(i=>i.id===key&&i.category==='Mutfak'&&i.id.endsWith('-kitchen')))fail('Geçersiz tezgâh.',409);
 const kitchen=q.rows[0].layout?.find?.(r=>r.id===key&&r.stored===false);
 if(!kitchen)fail('Mutfak tezgâhını evine yerleştir.',409);
 return kitchen;
}
async function kitchenStock(c,id){
 const [fish,materials]=await Promise.all([
 c.query(`SELECT i.id,i.metadata AS meta,f.species,f.rarity,f.length_mm AS "lengthMm" FROM kekip_city_inventory i JOIN kekip_city_fish_catches f ON f.id=i.metadata->>'originCatchId' AND f.account_id=i.account_id WHERE i.account_id=$1 AND i.category='processed_fish' AND i.source='butcher' AND i.id LIKE 'fillet:%' AND i.quantity=1 AND f.sold_at IS NULL ORDER BY i.acquired_at DESC,i.id`,[id]),
 c.query("SELECT item_key AS key,sum(quantity)::bigint AS quantity FROM kekip_city_inventory WHERE account_id=$1 AND category='material' AND quantity>0 GROUP BY item_key",[id])]);
 const {FISH_CATALOG}=await import('./public/party-lab/avatar30-fish-catalog.mjs');
 const {priceFish}=require('./city-fish-sales');
 return {fish:fish.rows.filter(r=>FISH_CATALOG.some(s=>s.id===r.species)).map(r=>{const species=FISH_CATALOG.find(s=>s.id===r.species);return {id:r.id,name:species.name+' dilimi',species:r.species,rarity:r.rarity,rawValue:priceFish(species,r.lengthMm)};}),materials:Object.fromEntries(materials.rows.map(r=>[r.key,Number(r.quantity)]))};
}
// Read-only recipe book: available even without a house; shares production pricing.
function buildRecipeBook(stock){
 const {PRICE_RANGES}=require('./city-fish-sales'),{RARITIES}=require('./city-production-catalog');
 return {materials:stock.materials,materialsCatalog:Object.values(MATERIALS),fish:stock.fish,recipes:Object.values(RECIPES).map(item=>{
  const eligible=RARITIES.slice(RARITIES.indexOf(item.minRarity));
  const range=eligible.map(rarity=>{const [lo,hi]=PRICE_RANGES[rarity];const a=recipeQuote(item.key,lo,rarity),b=recipeQuote(item.key,hi,rarity);return {rarity,raw:[lo,hi],fee:[a.fee,b.fee],sale:[a.salePrice,b.salePrice],net:[a.net,b.net],extra:[a.net-lo,b.net-hi]};});
  const ownedFish=stock.fish.filter(f=>eligible.includes(f.rarity)).map(f=>{const q=recipeQuote(item.key,f.rawValue,f.rarity);return {id:f.id,fee:q.fee,sale:q.salePrice,net:q.net,extra:q.net-f.rawValue};});
  return {...item,ingredientsCost:recipeQuote(item.key,PRICE_RANGES[eligible[0]][0],eligible[0]).ingredientsCost,range,ownedFish};
 })};
}
async function quoteRecipeBook(db,id){
 await ensureProductionSchema(db);
 return buildRecipeBook(await kitchenStock(db,id));
}
async function quoteKitchen(db,id,b,enabled=false){
 await ensureProductionSchema(db);await kitchenAccess(db,id,b);
 return {...await kitchenStock(db,id),recipes:Object.values(RECIPES),materialsCatalog:Object.values(MATERIALS),enabled};
}
async function cookMeal(db,id,b,{reauthorize=async()=>{},guard=()=>{}}={}){
 if(!b||typeof b.fishId!=='string'||!/^fillet:[a-f0-9-]{36}$/i.test(b.fishId)||!Object.hasOwn(RECIPES,b.recipeKey))fail('Geçersiz yemek tarifi veya balık.');
 const payload={houseId:b.houseId,leaseId:b.leaseId,fishId:b.fishId,recipeKey:b.recipeKey};
 return runOperation(db,id,b.requestId,'meal_cook',payload,async(c)=>{
 await reauthorize(c);const kitchen=await kitchenAccess(c,id,b,true);guard(kitchen);
 const q=await c.query(`SELECT i.id,i.metadata AS meta,f.id AS "catchId",f.species,f.rarity,f.length_mm AS "lengthMm",f.weight_g AS "weightG" FROM kekip_city_inventory i JOIN kekip_city_fish_catches f ON f.id=i.metadata->>'originCatchId' AND f.account_id=i.account_id WHERE i.account_id=$1 AND i.id=$2 AND i.category='processed_fish' AND i.source='butcher' AND i.id LIKE 'fillet:%' AND i.quantity=1 AND f.sold_at IS NULL FOR UPDATE OF i,f`,[id,b.fishId]);
 if(!q.rowCount)fail('Balık dilimi envanterinde yok.',409);
 const fish=q.rows[0],{FISH_CATALOG}=await import('./public/party-lab/avatar30-fish-catalog.mjs'),species=FISH_CATALOG.find(s=>s.id===fish.species);
 if(!species||species.rarity!==fish.rarity)fail('Balık türü doğrulanamadı.',409);
 const raw=require('./city-fish-sales').priceFish(species,fish.lengthMm),quote=recipeQuote(b.recipeKey,raw,fish.rarity);
 for(const [key,quantity] of Object.entries(quote.item.ingredients)){
  const rows=await c.query("SELECT id,quantity FROM kekip_city_inventory WHERE account_id=$1 AND category='material' AND item_key=$2 AND quantity>0 ORDER BY acquired_at,id FOR UPDATE",[id,key]);
  if(rows.rows.reduce((sum,r)=>sum+Number(r.quantity),0)<quantity)fail(MATERIALS[key].name+' eksik.',409);
  let left=quantity;for(const r of rows.rows){if(!left)break;const n=Math.min(left,Number(r.quantity));const used=await c.query('UPDATE kekip_city_inventory SET quantity=quantity-$3 WHERE account_id=$1 AND id=$2 AND quantity>=$3 RETURNING id',[id,r.id,n]);if(!used.rowCount)fail('Malzeme değişti.',409);left-=n;}
 }
 const used=await c.query('UPDATE kekip_city_inventory SET quantity=0 WHERE account_id=$1 AND id=$2 AND quantity=1 RETURNING id',[id,b.fishId]);if(!used.rowCount)fail('Balık dilimi artık mevcut değil.',409);
 const metadata={name:quote.item.name,recipeKey:b.recipeKey,originCatchId:fish.catchId,species:fish.species,rarity:fish.rarity,lengthMm:fish.lengthMm,weightG:fish.weightG,rawValue:raw};
 await requireInventorySpace(c,id,quote.item,metadata);
 // Recheck clock after consumption and before grant, still holding the lease lock.
 guard(await kitchenAccess(c,id,b,true));
 const outputId='meal:'+randomUUID();await grantInventoryItem(c,{id:outputId,accountId:id,definition:quote.item,metadata,source:'kitchen'});
 return {ok:true,outputId,name:quote.item.name,salePrice:quote.salePrice};
 });
}
// Meal value is derived from the original server catch, never from client metadata prices.
const mealJoin="i.category='meal' AND i.source='kitchen' AND i.id LIKE 'meal:%' AND f.id=i.metadata->>'originCatchId' AND f.account_id=i.account_id";
function mealPrice(row,species){
 if(!species||species.rarity!==row.rarity||!Object.hasOwn(RECIPES,row.recipeKey))fail('Yemek kaydı doğrulanamadı.',409);
 return recipeQuote(row.recipeKey,require('./city-fish-sales').priceFish(species,row.lengthMm),row.rarity).salePrice;
}
async function quoteMeals(db,id,enabled=false){
 await ensureProductionSchema(db);const {FISH_CATALOG}=await import('./public/party-lab/avatar30-fish-catalog.mjs');
 const [q,wallet]=await Promise.all([db.query(`SELECT i.id,i.item_key AS "recipeKey",f.species,f.rarity,f.length_mm AS "lengthMm" FROM kekip_city_inventory i JOIN kekip_city_fish_catches f ON ${mealJoin} WHERE i.account_id=$1 AND i.quantity=1 AND f.sold_at IS NULL ORDER BY i.acquired_at DESC,i.id DESC LIMIT 100`,[id]),require('./city-fish-sales').totals(db,id)]);
 return {...wallet,enabled,items:q.rows.map(r=>({...r,name:RECIPES[r.recipeKey]?.name,price:mealPrice(r,FISH_CATALOG.find(x=>x.id===r.species))}))};
}
async function sellMeal(db,id,b,{guard=()=>{},reauthorize=async()=>{}}={}){
 if(typeof b?.mealId!=='string'||!b.mealId.startsWith('meal:')||!validRequest(b.mealId.slice(5))||!Number.isSafeInteger(b.expectedPrice)||b.expectedPrice<1)fail('Geçersiz yemek satışı.');
 return runOperation(db,id,b.requestId,'meal_sale',{mealId:b.mealId,expectedPrice:b.expectedPrice},async(c)=>{
 await reauthorize(c);guard();const {FISH_CATALOG}=await import('./public/party-lab/avatar30-fish-catalog.mjs');
 const q=await c.query(`SELECT i.item_key AS "recipeKey",f.id AS "catchId",f.species,f.rarity,f.length_mm AS "lengthMm" FROM kekip_city_inventory i JOIN kekip_city_fish_catches f ON ${mealJoin} WHERE i.account_id=$1 AND i.id=$2 AND i.quantity=1 AND f.sold_at IS NULL FOR UPDATE OF i,f`,[id,b.mealId]);
 if(!q.rowCount)fail('Bu yemek envanterinde bulunamadı.',404);
 const row=q.rows[0],amount=mealPrice(row,FISH_CATALOG.find(x=>x.id===row.species));if(amount!==b.expectedPrice)fail('Satış fiyatı değişti. Listeyi yenile.',409);
 const {totals}=require('./city-fish-sales'); // Daily earnings are informational only; no sale cap.
 const used=await c.query('UPDATE kekip_city_inventory SET quantity=0 WHERE account_id=$1 AND id=$2 AND quantity=1 RETURNING id',[id,b.mealId]);if(!used.rowCount)fail('Yemek artık mevcut değil.',409);
 const catchSale=await c.query('UPDATE kekip_city_fish_catches SET sold_at=now() WHERE account_id=$1 AND id=$2 AND sold_at IS NULL RETURNING id',[id,row.catchId]);if(!catchSale.rowCount)fail('Bu balık daha önce satıldı.',409);
 await c.query("INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,'city_meal_sale',$2,$3,$4)",[id,b.mealId,'Kafeterya · '+RECIPES[row.recipeKey].name,amount]);
 return {ok:true,amount,...await totals(c,id)};
 });
}
function attachCityProduction(app,accounts,{city,homeLive}={}){
 const enabled=()=>process.env.KEKIP_FISHING_REWARDS_ENABLED==='true'&&process.env.KEKIP_FISHING_SALES_ENABLED==='true';
 function guard(id,req,shop){
  const pos=city?.fishingPosition(id,accounts.sessionToken(req));
  const station=shop==='cafe'?{scene:'cafe-interior',x:8,y:5.4,label:'Kafeterya kasasına'}:shop==='grocery'?{scene:'grocery-interior',x:8,y:5.4,label:'Bakkal kasasına'}:{scene:'butcher-interior',x:8,y:6.55,label:'Kasap tezgâhına'};
  if(!pos||pos.denied||pos.scene!==station.scene||!Number.isFinite(pos.x)||!Number.isFinite(pos.y)||Math.hypot(pos.x-station.x,pos.y-station.y)>1.25)fail(station.label+' yaklaş ve şehir bağlantını açık tut.',403);
 }
 const handle=(fn,shop='butcher')=>async(req,res)=>{try{res.set('Cache-Control','no-store');if(req.method==='POST')accounts.safeRequest(req);const db=await accounts.database(),a=await accounts.requireAccount(db,req);guard(a.id,req,shop);res.json(await fn(db,a.id,req));}catch(e){if(!e.status)console.warn('City production',e.message);res.status(e.status||503).json({error:e.status?e.message:'Üretim işlemi şu anda yapılamıyor.'});}};
 app.get('/api/city/production/recipes',async(req,res)=>{try{res.set('Cache-Control','no-store');const db=await accounts.database(),a=await accounts.requireAccount(db,req);res.json(await quoteRecipeBook(db,a.id));}catch(e){if(!e.status)console.warn('City recipe book',e.message);res.status(e.status||503).json({error:e.status?e.message:'Tarif kitabı şu anda açılamıyor.'});}});
 app.get('/api/city/production/butcher',handle((db,id,req)=>quoteButcher(db,id,{enabled:enabled(),limit:Math.max(1,Math.min(90,parseInt(req.query.limit,10)||24)),offset:Math.max(0,Math.min(100000,parseInt(req.query.offset,10)||0))})));
 app.post('/api/city/production/butcher',require('express').json({limit:'4kb'}),handle((db,id,req)=>{if(!enabled())fail('Balık işleme henüz etkin değil.',503);return sliceFish(db,id,req.body,{guard:()=>guard(id,req,'butcher'),reauthorize:async c=>{if((await accounts.requireAccount(c,req)).id!==id)fail('Oturum değişti.',403);}});}));
 const kitchenHandler=mutate=>async(req,res)=>{try{
  res.set('Cache-Control','no-store');accounts.safeRequest(req);const db=await accounts.database(),a=await accounts.requireAccount(db,req),b=req.body||{},token=accounts.sessionToken(req);
  const guard=k=>{const p=homeLive?.kitchenPosition(a.id,token,b.houseId,b.leaseId);if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||p.action==='edit'||Math.hypot(p.x-k.x,p.z-k.z)>1.8)fail('Kendi evindeki mutfak tezgâhına yaklaş ve bağlantını açık tut.',403);};
  guard(await kitchenAccess(db,a.id,b));if(mutate&&!enabled())fail('Yemek üretimi henüz etkin değil.',503);
  res.json(mutate?await cookMeal(db,a.id,b,{reauthorize:async c=>{if((await accounts.requireAccount(c,req)).id!==a.id)fail('Oturum değişti.',403);},guard}):await quoteKitchen(db,a.id,b,enabled()));
 }catch(e){if(!e.status)console.warn('City kitchen',e.message);res.status(e.status||503).json({error:e.status?e.message:'Mutfak işlemi şu anda yapılamıyor.'});}};
 app.post('/api/city/production/kitchen/quote',require('express').json({limit:'4kb'}),kitchenHandler(false));
 app.post('/api/city/production/kitchen/cook',require('express').json({limit:'4kb'}),kitchenHandler(true));
 app.get('/api/city/production/cafe',handle((db,id)=>quoteMeals(db,id,enabled()),'cafe'));
 app.post('/api/city/production/cafe',require('express').json({limit:'4kb'}),handle((db,id,req)=>{if(!enabled())fail('Yemek satışı henüz etkin değil.',503);return sellMeal(db,id,req.body,{guard:()=>guard(id,req,'cafe'),reauthorize:async c=>{if((await accounts.requireAccount(c,req)).id!==id)fail('Oturum değişti.',403);}});},'cafe'));
 app.get('/api/city/production/grocery',handle((db,id)=>quoteGrocery(db,id,enabled()),'grocery'));
 app.post('/api/city/production/grocery',require('express').json({limit:'4kb'}),handle((db,id,req)=>{if(!enabled())fail('Bakkal alışverişi henüz etkin değil.',503);return buyGrocery(db,id,req.body,{guard:()=>guard(id,req,'grocery'),reauthorize:async c=>{if((await accounts.requireAccount(c,req)).id!==id)fail('Oturum değişti.',403);}});},'grocery'));
}
module.exports={ensureProductionSchema,buyGrocery,sliceFish,quoteButcher,quoteGrocery,kitchenAccess,quoteKitchen,buildRecipeBook,quoteRecipeBook,cookMeal,mealPrice,quoteMeals,sellMeal,attachCityProduction};

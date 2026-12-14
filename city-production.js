'use strict';
// Internal transaction service. No public routes; building access and home ownership
// must be verified by the calling server before enabling any production endpoint.
const {randomUUID}=require('node:crypto');
const {ensureFishingSchema}=require('./city-fishing-book');
const {ensureInventorySchema,grantInventoryItem,requireInventorySpace}=require('./city-inventory');
const {MATERIALS,groceryQuote,sliceProduct,slicePricing}=require('./city-production-catalog');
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
async function buyGrocery(db,accountId,{requestId,key,quantity,expectedTotal}={}){
 const quote=groceryQuote(key,quantity);
 if(quote.total!==expectedTotal)fail('Ürün fiyatı değişti. Listeyi yenile.',409);
 return runOperation(db,accountId,requestId,'grocery_buy',{key,quantity,expectedTotal},async(c,id)=>{
 const {item,total}=quote,metadata={name:item.name};
 await requireInventorySpace(c,accountId,item,metadata);
 await debit(c,accountId,id,'city_grocery_buy','Bakkal · '+item.name,total);
 const outputId='grocery:'+randomUUID();
 await grantInventoryItem(c,{id:outputId,accountId,definition:item,quantity,metadata,source:'grocery'});
 return {ok:true,outputId,quantity,paid:total,balance:await balance(c,accountId)};
 });
}
async function sliceFish(db,accountId,{requestId,fishId,expectedFee}={}){
 if(typeof fishId!=='string'||!fishId.startsWith('fish:')||!validRequest(fishId.slice(5))||!Number.isSafeInteger(expectedFee)||expectedFee<1)fail('Geçersiz dilimleme isteği.');
 const {FISH_CATALOG}=await import('./public/party-lab/avatar30-fish-catalog.mjs');
 return runOperation(db,accountId,requestId,'fish_slice',{fishId,expectedFee},async(c,id)=>{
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
function attachCityProduction(app,accounts,{city}={}){
 const enabled=()=>process.env.KEKIP_FISHING_REWARDS_ENABLED==='true'&&process.env.KEKIP_FISHING_SALES_ENABLED==='true';
 function guard(id,req,shop){
  const pos=city?.fishingPosition(id,accounts.sessionToken(req));
  const station=shop==='grocery'?{scene:'grocery-interior',x:8,y:5.4,label:'Bakkal kasasına'}:{scene:'butcher-interior',x:8,y:6.55,label:'Kasap tezgâhına'};
  if(!pos||pos.denied||pos.scene!==station.scene||!Number.isFinite(pos.x)||!Number.isFinite(pos.y)||Math.hypot(pos.x-station.x,pos.y-station.y)>1.25)fail(station.label+' yaklaş ve şehir bağlantını açık tut.',403);
 }
 const handle=(fn,shop='butcher')=>async(req,res)=>{try{res.set('Cache-Control','no-store');if(req.method==='POST')accounts.safeRequest(req);const db=await accounts.database(),a=await accounts.requireAccount(db,req);guard(a.id,req,shop);res.json(await fn(db,a.id,req));}catch(e){if(!e.status)console.warn('City production',e.message);res.status(e.status||503).json({error:e.status?e.message:'Üretim işlemi şu anda yapılamıyor.'});}};
 app.get('/api/city/production/butcher',handle((db,id,req)=>quoteButcher(db,id,{enabled:enabled(),limit:Math.max(1,Math.min(90,parseInt(req.query.limit,10)||24)),offset:Math.max(0,Math.min(100000,parseInt(req.query.offset,10)||0))})));
 app.post('/api/city/production/butcher',require('express').json({limit:'4kb'}),handle((db,id,req)=>{if(!enabled())fail('Balık işleme henüz etkin değil.',503);return sliceFish(db,id,req.body);}));
 app.get('/api/city/production/grocery',handle((db,id)=>quoteGrocery(db,id,enabled()),'grocery'));
 app.post('/api/city/production/grocery',require('express').json({limit:'4kb'}),handle((db,id,req)=>{if(!enabled())fail('Bakkal alışverişi henüz etkin değil.',503);return buyGrocery(db,id,req.body);},'grocery'));
}
module.exports={ensureProductionSchema,buyGrocery,sliceFish,quoteButcher,quoteGrocery,attachCityProduction};

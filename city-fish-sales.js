'use strict';
// Initial balance proposal. Sales remain disabled until explicitly enabled.
// Price depends on size within the species range, not raw mass across species.
const {ensureFishingSchema}=require('./city-fishing-book');
const {ensureInventorySchema}=require('./city-inventory');
const PRICE_RANGES=Object.freeze({common:[1,2],uncommon:[2,4],rare:[4,7],epic:[7,12],legendary:[15,25],mythic:[30,50]});
const DAILY_CAP=100;
const catalog=()=>import('./public/party-lab/avatar30-fish-catalog.mjs');
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
function priceFish(species,lengthMm){
 const range=PRICE_RANGES[species?.rarity];
 if(!range||!Number.isFinite(lengthMm)||!Number.isFinite(species.minLength)||!Number.isFinite(species.maxLength)||species.maxLength<=species.minLength)fail('Balık fiyatı hesaplanamadı.');
 const t=Math.max(0,Math.min(1,(lengthMm/10-species.minLength)/(species.maxLength-species.minLength)));
 return Math.round(range[0]+(range[1]-range[0])*t);
}
function priceFillet(raw){if(!Number.isSafeInteger(raw)||raw<1)fail('Geçersiz balık değeri.');return raw+Math.max(1,Math.ceil(raw*.1))+Math.max(1,Math.ceil(raw*.15));}
async function totals(db,accountId){
 const q=await db.query(`SELECT coalesce(sum(amount),0) AS balance,coalesce(sum(amount) FILTER(WHERE source_kind IN ('city_fish_sale','city_fillet_sale') AND created_at >= (date_trunc('day',now() AT TIME ZONE 'Europe/Istanbul') AT TIME ZONE 'Europe/Istanbul')),0) AS "earnedToday" FROM kekip_coin_ledger WHERE account_id=$1`,[accountId]);
 const r=q.rows[0];return {balance:Number(r.balance),earnedToday:Number(r.earnedToday),dailyCap:DAILY_CAP,remaining:Math.max(0,DAILY_CAP-Number(r.earnedToday))};
}
async function quoteFishSales(db,accountId,{limit=24,offset=0,enabled=false,processed=false}={}){
 await ensureFishingSchema(db);await ensureInventorySchema(db);
 const {FISH_CATALOG}=await catalog(),byId=new Map(FISH_CATALOG.map(x=>[x.id,x]));
 const join=processed?`i.category='processed_fish' AND i.id LIKE 'fillet:%' AND c.id=i.metadata->>'originCatchId' AND c.account_id=i.account_id`:`i.category='fish' AND i.id='fish:'||c.id AND c.account_id=i.account_id`;
 const [q,count,wallet]=await Promise.all([
 db.query(`SELECT i.id,c.species,c.habitat,c.rarity,c.length_mm AS "lengthMm",c.weight_g AS "weightG" FROM kekip_city_inventory i JOIN kekip_city_fish_catches c ON ${join} WHERE i.account_id=$1 AND i.quantity=1 AND c.sold_at IS NULL ORDER BY i.acquired_at DESC,i.id DESC LIMIT $2 OFFSET $3`,[accountId,limit,offset]),
 db.query(`SELECT count(*)::int AS total FROM kekip_city_inventory i JOIN kekip_city_fish_catches c ON ${join} WHERE i.account_id=$1 AND i.quantity=1 AND c.sold_at IS NULL`,[accountId]),
 totals(db,accountId)]);
 return {...wallet,enabled,items:q.rows.map(x=>({...x,name:(byId.get(x.species)?.name||x.species)+(processed?' dilimi':''),price:processed?priceFillet(priceFish(byId.get(x.species),x.lengthMm)):priceFish(byId.get(x.species),x.lengthMm)})),total:count.rows[0].total,limit,offset};
}
async function sellFish(db,accountId,id,expectedPrice){
 const processed=typeof id==='string'&&id.startsWith('fillet:');
 const source=processed?'city_fillet_sale':'city_fish_sale';
 if(typeof id!=='string'||!/^(fish|fillet):[a-f0-9-]{36}$/i.test(id)||!Number.isSafeInteger(expectedPrice)||expectedPrice<1)fail('Geçersiz satış isteği.');
 await ensureFishingSchema(db);await ensureInventorySchema(db);
 const {FISH_CATALOG}=await catalog(),client=await db.connect();
 const join=processed?"i.category='processed_fish' AND c.id=i.metadata->>'originCatchId' AND c.account_id=i.account_id":"i.category='fish' AND i.id='fish:'||c.id AND c.account_id=i.account_id";
 try{
  await client.query('BEGIN');
  const lock=await client.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[accountId]);if(!lock.rowCount)fail('Hesap erişimi kapalı.',403);
  // Idempotent sale receipts, including retries after a lost response.
  const prior=await client.query("SELECT amount FROM kekip_coin_ledger WHERE account_id=$1 AND source_kind=$3 AND source_id=$2",[accountId,id,source]);
  if(prior.rowCount){const wallet=await totals(client,accountId);await client.query('COMMIT');return {ok:true,alreadySold:true,amount:prior.rows[0].amount,...wallet};}
  const q=await client.query(`SELECT c.id AS "catchId",c.species,c.length_mm AS "lengthMm" FROM kekip_city_inventory i JOIN kekip_city_fish_catches c ON i.id='fish:'||c.id AND c.account_id=i.account_id WHERE i.account_id=$1 AND i.id=$2 AND i.category='fish' AND i.quantity=1 AND c.sold_at IS NULL FOR UPDATE OF i,c`,[accountId,id]);
  if(!q.rowCount)fail('Bu balık envanterinde bulunamadı.',404);
  const fish=q.rows[0],species=FISH_CATALOG.find(x=>x.id===fish.species),raw=priceFish(species,fish.lengthMm),amount=processed?priceFillet(raw):raw;
  if(amount!==expectedPrice)fail('Satış fiyatı değişti. Listeyi yenile.',409);
  const wallet=await totals(client,accountId);if(amount>wallet.remaining)fail('Bugünkü balık satış limitin bu satış için yetersiz. Balığın envanterinde kalacak.',409);
  await client.query('UPDATE kekip_city_inventory SET quantity=0 WHERE id=$1 AND account_id=$2',[id,accountId]);
  await client.query('UPDATE kekip_city_fish_catches SET sold_at=now() WHERE id=$1 AND account_id=$2',[fish.catchId,accountId]);
  await client.query("INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,$5,$2,$3,$4)",[accountId,id,'Balıkçı · '+species.name+(processed?' dilimi':''),amount,source]);
  const updated=await totals(client,accountId);await client.query('COMMIT');return {ok:true,alreadySold:false,amount,...updated};
 }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}finally{client.release();}
}
function attachCityFishSales(app,accounts){
 const enabled=()=>process.env.KEKIP_FISHING_REWARDS_ENABLED==='true'&&process.env.KEKIP_FISHING_SALES_ENABLED==='true';
 const handle=fn=>async(req,res)=>{try{res.set('Cache-Control','no-store');if(req.method==='POST')accounts.safeRequest(req);const db=await accounts.database(),a=await accounts.requireAccount(db,req);res.json(await fn(db,a.id,req));}catch(e){res.status(e.status||503).json({error:e.status?e.message:'Balık satış işlemi şu anda yapılamıyor.'});}};
 app.get('/api/city/fishing/sales',handle((db,id,req)=>quoteFishSales(db,id,{enabled:enabled(),limit:Math.max(1,Math.min(100,parseInt(req.query.limit,10)||24)),offset:Math.max(0,Math.min(100000,parseInt(req.query.offset,10)||0)),processed:req.query.processed==='1'})));
 app.post('/api/city/fishing/sales',require('express').json({limit:'4kb'}),handle((db,id,req)=>{if(!enabled())fail('Balık satışı henüz etkin değil.',503);return sellFish(db,id,req.body?.id,req.body?.expectedPrice);}));
}
module.exports={PRICE_RANGES,DAILY_CAP,priceFish,priceFillet,quoteFishSales,sellFish,attachCityFishSales};

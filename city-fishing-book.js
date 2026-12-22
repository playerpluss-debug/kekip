'use strict';
// Account-bound catch ledger. Public routes are read-only until server-side
// fishing round validation is connected. Never accept a catch from browser JSON.
const {ensureInventorySchema,grantInventoryItem}=require('./city-inventory');
const schemas=new WeakMap();
function ensureFishingSchema(db){
 let pending=schemas.get(db);if(!pending){
  pending=(async()=>{
   await db.query(`CREATE TABLE IF NOT EXISTS kekip_city_fish_catches (
    id text PRIMARY KEY,
    account_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
    species text NOT NULL, habitat text NOT NULL CHECK(habitat IN ('pond','sea')),
    rarity text NOT NULL CHECK(rarity IN ('common','uncommon','rare','epic','legendary','mythic')),
    length_mm integer NOT NULL CHECK(length_mm>0),
    weight_g integer NOT NULL CHECK(weight_g>0),
    caught_at timestamptz NOT NULL DEFAULT now(), sold_at timestamptz
   )`);
   await db.query('ALTER TABLE kekip_city_fish_catches ADD COLUMN IF NOT EXISTS angler text');
   await db.query('CREATE INDEX IF NOT EXISTS kekip_city_fish_inventory ON kekip_city_fish_catches(account_id,caught_at DESC,id DESC) WHERE sold_at IS NULL');
   await db.query('CREATE INDEX IF NOT EXISTS kekip_city_fish_collection ON kekip_city_fish_catches(account_id,species)');
  })().catch(e=>{schemas.delete(db);throw e;});schemas.set(db,pending);
 }return pending;
}
const catalog=()=>import('./public/party-lab/avatar30-fish-catalog.mjs');
const invalid=()=>Object.assign(new Error('Geçersiz balık kaydı.'),{status:400});
async function validateCatch(fish){
 const {FISH_CATALOG}=await catalog(),f=FISH_CATALOG.find(x=>x.id===fish?.id);
 if(!f||fish.waterBody!==f.waterBody||fish.rarity!==f.rarity||!Number.isFinite(fish.lengthCm)||!Number.isFinite(fish.weightKg))throw invalid();
 const lengthMm=Math.round(fish.lengthCm*10),weightG=Math.round(fish.weightKg*1000);
 if(lengthMm<Math.round(f.minLength*10)||lengthMm>Math.round(f.maxLength*10)||weightG<Math.round(f.minWeight*1000)||weightG>Math.round(f.maxWeight*1000))throw invalid();
 return {species:f.id,habitat:f.waterBody,rarity:f.rarity,lengthMm,weightG};
}
// INTERNAL ONLY. A trusted server round must call this once after a verified win.
// Stable round UUID makes retries idempotent; another account cannot claim it.
async function recordVerifiedCatch(db,accountId,roundId,fish){
 if(typeof accountId!=='string'||!accountId||typeof roundId!=='string'||!/^[a-f0-9-]{36}$/i.test(roundId))throw invalid();
 const f=await validateCatch(fish);await ensureFishingSchema(db);await ensureInventorySchema(db);
 const {FISH_CATALOG}=await catalog(),definition=FISH_CATALOG.find(x=>x.id===f.species);
 const client=await db.connect();
 try{
  await client.query('BEGIN');
  const lock=await client.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[accountId]);if(!lock.rowCount)throw Object.assign(new Error('Hesap erişimi kapalı.'),{status:403});
  const args=[roundId,accountId,f.species,f.habitat,f.rarity,f.lengthMm,f.weightG];
  const result=await client.query(`INSERT INTO kekip_city_fish_catches(id,account_id,species,habitat,rarity,length_mm,weight_g)
  VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(id) DO NOTHING RETURNING id`,args);
  if(!result.rowCount){
   const prior=await client.query('SELECT id FROM kekip_city_fish_catches WHERE id=$1 AND coalesce(angler,account_id)=$2 AND species=$3 AND habitat=$4 AND rarity=$5 AND length_mm=$6 AND weight_g=$7',args);
   if(!prior.rowCount)throw Object.assign(new Error('Balık kaydı çakıştı.'),{status:409});
   // Original transaction already granted the item. Never recreate a sold item.
  }else{
   await grantInventoryItem(client,{id:'fish:'+roundId,accountId,definition:{key:f.species,category:'fish',stackable:false},metadata:{name:definition.name,habitat:f.habitat,rarity:f.rarity,lengthMm:f.lengthMm,weightG:f.weightG},source:'fishing'});
  }
  await client.query('COMMIT');return {id:roundId,created:!!result.rowCount};
 }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}finally{client.release();}
}
async function readFishingBook(db,accountId,{limit=50,offset=0}={}){
 await ensureFishingSchema(db);await ensureInventorySchema(db);
 const {FISH_CATALOG,FISH_RARITIES}=await catalog();
 const [inventory,stats,total]=await Promise.all([
 db.query(`SELECT c.id,c.species,c.habitat,c.rarity,c.length_mm AS "lengthMm",c.weight_g AS "weightG",c.caught_at AS "caughtAt" FROM kekip_city_fish_catches c JOIN kekip_city_inventory i ON i.id='fish:'||c.id AND i.account_id=c.account_id AND i.quantity>0 WHERE c.account_id=$1 ORDER BY c.caught_at DESC,c.id DESC LIMIT $2 OFFSET $3`,[accountId,limit,offset]),
 db.query(`SELECT c.species,count(*) FILTER(WHERE coalesce(c.angler,c.account_id)=$1)::int AS "caughtCount",count(*) FILTER(WHERE i.quantity>0 AND c.account_id=$1)::int AS "ownedCount",max(c.length_mm) FILTER(WHERE coalesce(c.angler,c.account_id)=$1)::int AS "recordLengthMm",max(c.weight_g) FILTER(WHERE coalesce(c.angler,c.account_id)=$1)::int AS "recordWeightG",min(c.caught_at) FILTER(WHERE coalesce(c.angler,c.account_id)=$1) AS "firstCaughtAt" FROM kekip_city_fish_catches c LEFT JOIN kekip_city_inventory i ON i.id='fish:'||c.id AND i.account_id=c.account_id WHERE coalesce(c.angler,c.account_id)=$1 OR c.account_id=$1 GROUP BY c.species HAVING count(*) FILTER(WHERE coalesce(c.angler,c.account_id)=$1)>0`,[accountId]),
 db.query(`SELECT count(*)::int AS total FROM kekip_city_fish_catches c JOIN kekip_city_inventory i ON i.id='fish:'||c.id AND i.account_id=c.account_id AND i.quantity>0 WHERE c.account_id=$1`,[accountId])
 ]);
 const bySpecies=new Map(stats.rows.map(x=>[x.species,x]));
 return {inventory:inventory.rows,inventoryTotal:total.rows[0].total,limit,offset,collection:FISH_CATALOG.map(f=>({id:f.id,name:f.name,habitat:f.waterBody,rarity:f.rarity,rarityLabel:FISH_RARITIES[f.rarity].label,rarityColor:FISH_RARITIES[f.rarity].color,...(bySpecies.get(f.id)??{caughtCount:0,ownedCount:0,recordLengthMm:null,recordWeightG:null,firstCaughtAt:null})})),discovered:stats.rows.filter(x=>FISH_CATALOG.some(f=>f.id===x.species)).length,totalSpecies:FISH_CATALOG.length};
}
function attachCityFishingBook(app,accounts){
 app.get('/api/city/fishing/book',async(req,res)=>{
  try{res.set('Cache-Control','no-store');const db=await accounts.database(),account=await accounts.requireAccount(db,req);
   const limit=Math.max(1,Math.min(100,parseInt(req.query.limit,10)||50)),offset=Math.max(0,Math.min(100000,parseInt(req.query.offset,10)||0));
   res.json(await readFishingBook(db,account.id,{limit,offset}));
  }catch(e){res.status(e.status||503).json({error:e.status?e.message:'Balıkçılık kayıtları şu anda yüklenemiyor.'});}
 });
}
module.exports={ensureFishingSchema,validateCatch,recordVerifiedCatch,readFishingBook,attachCityFishingBook};

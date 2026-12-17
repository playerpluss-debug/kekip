'use strict';
// Furniture uses the existing KC ledger as the authoritative entitlement record.
// No client-supplied balance, price, ownership, or local trial data is accepted.
const CATALOG=Object.freeze([
 ['lav-sofa','Lavanta ikili koltuk','lavender-life','Oturma',180],
 ['lav-table','Ay Işığı sehpa','lavender-life','Oturma',85],
 ['lav-bed','Lavanta rüyası yatak','lavender-life','Yatak odası',240],
 ['lav-pouf','Çiçek puf','lavender-life','Oturma',65],
 ['lav-plant','Ortanca saksısı','lavender-life','Bitki',45],
 ['lav-light','Ay ışığı lambası','lavender-life','Aydınlatma',110],
 ['lav-bookcase','Lavanta kitaplığı','lavender-life','Depolama',145],
 ['lav-rug','Çiçekli yuvarlak halı','lavender-life','Halı',75],
 ['night-armchair','Gece Atlası berjer','midnight','Oturma',135],
 ['night-console','Gece çizgisi konsol','midnight','Depolama',145],
 ['night-bed','Yıldız uykusu yatak','midnight','Yatak odası',230],
 ['night-desk','Gece çalışma masası','midnight','Çalışma',190],
 ['night-lamp','Takımyıldızı lambası','midnight','Aydınlatma',120],
 ['night-plant','Gece zambağı','midnight','Bitki',50],
 ['night-rug','Takımyıldızı halısı','midnight','Halı',80],
 ['night-table','Yörünge yan sehpa','midnight','Oturma',70],
 ...require('./public/party-lab/atelier-home').catalog
].map(([id,name,collection,category,price])=>Object.freeze({id,name,collection,category,price})));
const STARTER_IDS=Object.freeze(['bed','lamp','kitchen','fridge','rack','desk','chair','rug','shelf']);
const BY_ID=new Map(CATALOG.map(i=>[i.id,i]));
const SOURCE='home_furniture';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
// Owner-approved release; explicit false (or an invalid override) still closes sales.
const enabled=()=> (process.env.KEKIP_HOME_SALES_ENABLED ?? 'true')==='true';
async function balance(db,id){const q=await db.query('SELECT COALESCE(sum(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1',[id]);return Number(q.rows[0].balance)}
async function owned(db,id){const q=await db.query("SELECT source_id FROM kekip_coin_ledger WHERE account_id=$1 AND source_kind=$2 AND amount<0 UNION SELECT substring(item_id from 10) AS source_id FROM kekip_cosmetic_inventory WHERE account_id=$1 AND item_id LIKE 'homegift.%'",[id,SOURCE]);return [...new Set(q.rows.map(r=>r.source_id).filter(v=>BY_ID.has(v)))]}
async function list(db,a,saleEnabled=enabled()){return {username:a.username,saleEnabled,catalog:CATALOG,starter:STARTER_IDS,owned:await owned(db,a.id),balance:await balance(db,a.id)}}
async function buy(db,a,body,{saleEnabled=enabled(),reauthorize}={}){
 if(!saleEnabled)fail('Mobilya satışları henüz açılmadı.',409);
 if(!body||body.username!==a.username)fail('Hesap değişti. Sayfayı yenile.',409);
 const item=BY_ID.get(body.id);if(!item)fail('Mobilya bulunamadı.',404);
 if(body.expectedPrice!==item.price)fail('Fiyat değişti. Mağazayı yenile.',409);
 if(typeof reauthorize!=='function')fail('Oturum doğrulaması gerekli.',403);
 const c=await db.connect();try{
  await c.query('BEGIN');
  // Same account row lock as cosmetic purchases, rewards and chest spending.
  const lock=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[a.id]);if(!lock.rows.length)fail('Hesap erişimi kapalı.',403);
  const current=await reauthorize(c);if(current.id!==a.id||current.username!==a.username)fail('Oturum değişti.',409);
  const currentOwned=await owned(c,a.id);
  if(currentOwned.includes(item.id)){const result=await list(c,a,saleEnabled);await c.query('COMMIT');return {...result,alreadyOwned:true};}
  if(await balance(c,a.id)<item.price)fail('Yeterli KC yok.',409);
  // Unique(account_id,source_kind,source_id) makes entitlement and debit one atomic record.
  await c.query('INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,$2,$3,$4,$5)',[a.id,SOURCE,item.id,'Mobilya · '+item.name,-item.price]);
  const result=await list(c,a,saleEnabled);await c.query('COMMIT');return {...result,alreadyOwned:false};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}
}
module.exports={CATALOG,STARTER_IDS,SOURCE,enabled,list,buy,owned};

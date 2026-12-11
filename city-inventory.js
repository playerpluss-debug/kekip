'use strict';
// Shared city inventory: unique items and stackable lots use the same ledger.
// All grants are internal server calls; clients have read-only access.
const schemas=new WeakMap();
const CATEGORY_LABELS=Object.freeze({fish:'Balıklar',equipment:'Ekipman',consumable:'Tüketilebilir',material:'Malzemeler',collectible:'Koleksiyon',quest:'Görev eşyaları',reward:'Ödüller'});
const token=/^[a-z][a-z0-9_-]{0,63}$/;
function ensureInventorySchema(db){
 let pending=schemas.get(db);if(!pending){
  pending=(async()=>{
   await db.query(`CREATE TABLE IF NOT EXISTS kekip_city_inventory (
    id text PRIMARY KEY, account_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
    item_key text NOT NULL, category text NOT NULL, stackable boolean NOT NULL,
    granted_quantity integer NOT NULL CHECK(granted_quantity>0),
    quantity integer NOT NULL CHECK(quantity>=0 AND quantity<=granted_quantity),
    metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(metadata)='object'),
    source text NOT NULL, acquired_at timestamptz NOT NULL DEFAULT now(),
    CHECK(stackable OR granted_quantity=1)
   )`);
   await db.query('CREATE INDEX IF NOT EXISTS kekip_city_inventory_account ON kekip_city_inventory(account_id,acquired_at DESC,id DESC) WHERE quantity>0');
   await db.query('CREATE INDEX IF NOT EXISTS kekip_city_inventory_category ON kekip_city_inventory(account_id,category,item_key) WHERE quantity>0');
  })().catch(e=>{schemas.delete(db);throw e;});schemas.set(db,pending);
 }return pending;
}
// Definitions are supplied by trusted gameplay modules, not a request body.
// Fish definitions come from the existing catalog; future modules can supply
// their own category and definitions without a database migration.
function normalizeGrant({id,accountId,definition,quantity=1,metadata={},source}){
 if(typeof id!=='string'||!id||id.length>128||typeof accountId!=='string'||!accountId||accountId.length>128||
 !token.test(definition?.category??'')||!token.test(definition?.key??'')||typeof definition.stackable!=='boolean'||
 !Number.isSafeInteger(quantity)||quantity<1||quantity>100000||(!definition.stackable&&quantity!==1)||
 !token.test(source??'')||!metadata||typeof metadata!=='object'||Array.isArray(metadata))throw Object.assign(new Error('Geçersiz eşya kaydı.'),{status:400});
 const json=JSON.stringify(metadata);if(!json||json.length>8192)throw Object.assign(new Error('Eşya verisi çok büyük.'),{status:400});
 return [id,accountId,definition.key,definition.category,definition.stackable,quantity,json,source];
}
// Caller must ensure schema first. Pass a transaction client when combining
// an award with a collection record or future currency mutation.
async function grantInventoryItem(client,grant){
 const args=normalizeGrant(grant);
 const q=await client.query(`INSERT INTO kekip_city_inventory(id,account_id,item_key,category,stackable,granted_quantity,quantity,metadata,source)
 VALUES($1,$2,$3,$4,$5,$6,$6,$7::jsonb,$8) ON CONFLICT(id) DO NOTHING RETURNING id`,args);
 if(q.rowCount)return {id:args[0],created:true};
 const prior=await client.query(`SELECT id FROM kekip_city_inventory WHERE id=$1 AND account_id=$2 AND item_key=$3 AND category=$4 AND stackable=$5 AND granted_quantity=$6 AND metadata=$7::jsonb AND source=$8`,args);
 if(!prior.rowCount)throw Object.assign(new Error('Eşya kaydı çakıştı.'),{status:409});
 return {id:args[0],created:false};
}
async function readInventory(db,accountId,{category=null,limit=50,offset=0}={}){
 await ensureInventorySchema(db);
 const [items,counts,total]=await Promise.all([
 db.query(`SELECT id,item_key AS "itemKey",category,stackable,quantity,metadata,source,acquired_at AS "acquiredAt" FROM kekip_city_inventory WHERE account_id=$1 AND quantity>0 AND ($2::text IS NULL OR category=$2) ORDER BY acquired_at DESC,id DESC LIMIT $3 OFFSET $4`,[accountId,category,limit,offset]),
 db.query(`SELECT category,count(*)::int AS lots,coalesce(sum(quantity),0)::bigint AS units FROM kekip_city_inventory WHERE account_id=$1 AND quantity>0 GROUP BY category ORDER BY category`,[accountId]),
 db.query('SELECT count(*)::int AS total FROM kekip_city_inventory WHERE account_id=$1 AND quantity>0 AND ($2::text IS NULL OR category=$2)',[accountId,category])
 ]);
 return {items:items.rows,categories:counts.rows.map(x=>({...x,label:CATEGORY_LABELS[x.category]||x.category,units:Number(x.units)})),total:total.rows[0].total,limit,offset};
}
// UI slots aggregate only identical stackable items; unique fish retain their own records.
const SLOT_ROWS=`WITH slots AS (
 SELECT CASE WHEN stackable THEN 'stack:'||category||':'||item_key||':'||md5(metadata::text) ELSE 'item:'||id END AS slot_key,
 item_key,category,stackable,metadata,sum(quantity)::bigint AS quantity,max(acquired_at) AS acquired_at
 FROM kekip_city_inventory WHERE account_id=$1 AND quantity>0
 GROUP BY 1,item_key,category,stackable,metadata
)`;
const SLOT_FIELDS='slot_key AS id,item_key AS "itemKey",category,stackable,metadata,quantity,acquired_at AS "acquiredAt"';
const asSlot=r=>({...r,quantity:Number(r.quantity)});
const hotbarSchemas=new WeakMap();
async function ensureHotbar(db){
 await ensureInventorySchema(db);let p=hotbarSchemas.get(db);
 if(!p){p=db.query(`CREATE TABLE IF NOT EXISTS kekip_city_inventory_hotbar (
 account_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 slot_index integer NOT NULL CHECK(slot_index BETWEEN 0 AND 9),slot_key text NOT NULL,
 PRIMARY KEY(account_id,slot_index),UNIQUE(account_id,slot_key))`).catch(e=>{hotbarSchemas.delete(db);throw e;});hotbarSchemas.set(db,p);}await p;
}
async function readInventorySlots(db,accountId,{category=null,limit=30,offset=0}={}){
 await ensureHotbar(db);
 const [items,counts,hotbar,wallet]=await Promise.all([
 db.query(SLOT_ROWS+` SELECT ${SLOT_FIELDS} FROM slots WHERE ($2::text IS NULL OR category=$2) ORDER BY acquired_at DESC,slot_key LIMIT $3 OFFSET $4`,[accountId,category,limit,offset]),
 db.query(SLOT_ROWS+' SELECT category,count(*)::int AS slots,sum(quantity)::bigint AS units FROM slots GROUP BY category ORDER BY category',[accountId]),
 db.query(SLOT_ROWS+` SELECT h.slot_index AS index,${SLOT_FIELDS} FROM kekip_city_inventory_hotbar h JOIN slots s ON h.slot_key=s.slot_key WHERE h.account_id=$1 ORDER BY h.slot_index`.replace('slot_key AS id','s.slot_key AS id'),[accountId]),
 db.query('SELECT coalesce(sum(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1',[accountId])
 ]);
 const categories=counts.rows.map(x=>({...x,label:CATEGORY_LABELS[x.category]||x.category,units:Number(x.units)}));
 return {items:items.rows.map(asSlot),categories,total:categories.filter(x=>!category||x.category===category).reduce((n,x)=>n+Number(x.slots),0),usedSlots:categories.reduce((n,x)=>n+Number(x.slots),0),balance:Number(wallet.rows[0].balance),hotbar:hotbar.rows.map(asSlot),limit,offset};
}
async function setInventoryHotbar(db,accountId,index,key){
 if(!Number.isInteger(index)||index<0||index>9||!(key===null||typeof key==='string'&&key.length<=300&&/^(item:|stack:)/.test(key)))throw Object.assign(Error('Geçersiz hızlı erişim yuvası.'),{status:400});
 await ensureHotbar(db);const c=await db.connect();
 try{await c.query('BEGIN');const lock=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[accountId]);if(!lock.rowCount)throw Object.assign(Error('Hesap erişimi kapalı.'),{status:403});
 if(key===null)await c.query('DELETE FROM kekip_city_inventory_hotbar WHERE account_id=$1 AND slot_index=$2',[accountId,index]);
 else{
 const owned=await c.query(SLOT_ROWS+' SELECT slot_key FROM slots WHERE slot_key=$2',[accountId,key]);if(!owned.rowCount)throw Object.assign(Error('Bu eşya artık envanterinde yok.'),{status:409});
 await c.query('DELETE FROM kekip_city_inventory_hotbar WHERE account_id=$1 AND (slot_key=$2 OR slot_index=$3)',[accountId,key,index]);
 await c.query('INSERT INTO kekip_city_inventory_hotbar(account_id,slot_index,slot_key) VALUES($1,$2,$3)',[accountId,index,key]);
 }
 await c.query('COMMIT');return {ok:true};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
}
function attachCityInventory(app,accounts){
 app.get('/api/city/inventory',async(req,res)=>{
  try{res.set('Cache-Control','no-store');const db=await accounts.database(),a=await accounts.requireAccount(db,req),category=req.query.category??null;
   if(category!==null&&(typeof category!=='string'||!token.test(category)))return res.status(400).json({error:'Geçersiz kategori.'});
   const limit=Math.max(1,Math.min(100,parseInt(req.query.limit,10)||50)),offset=Math.max(0,Math.min(100000,parseInt(req.query.offset,10)||0));
   res.json(await (req.query.view==='slots'?readInventorySlots:readInventory)(db,a.id,{category,limit,offset}));
  }catch(e){res.status(e.status||503).json({error:e.status?e.message:'Envanter şu anda yüklenemiyor.'});}
 });
 app.post('/api/city/inventory/hotbar',require('express').json({limit:'4kb'}),async(req,res)=>{
  try{res.set('Cache-Control','no-store');accounts.safeRequest(req);const db=await accounts.database(),a=await accounts.requireAccount(db,req);res.json(await setInventoryHotbar(db,a.id,req.body?.index,req.body?.key));}
  catch(e){res.status(e.status||503).json({error:e.status?e.message:'Hızlı erişim kaydedilemedi.'});}
 });
}
module.exports={CATEGORY_LABELS,ensureInventorySchema,normalizeGrant,grantInventoryItem,readInventory,readInventorySlots,setInventoryHotbar,attachCityInventory};

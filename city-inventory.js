'use strict';
// Shared city inventory: unique items and stackable lots use the same ledger.
// Grants remain internal; client layout mutations never change ownership or quantities.
const {randomUUID}=require('node:crypto');
const schemas=new WeakMap();
const BAG_TIERS=Object.freeze([{level:0,capacity:30,name:'Başlangıç çantası',price:0},{level:1,capacity:60,name:'Gezgin çantası',price:150},{level:2,capacity:90,name:'Usta çantası',price:300}].map(Object.freeze));
const CATEGORY_LABELS=Object.freeze({fish:'Balıklar',processed_fish:'Balık dilimleri',meal:'Hazır yemekler',equipment:'Ekipman',consumable:'Tüketilebilir',material:'Malzemeler',collectible:'Koleksiyon',quest:'Görev eşyaları',reward:'Ödüller'});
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
   await db.query('ALTER TABLE kekip_city_inventory ADD COLUMN IF NOT EXISTS stack_group text');
   await db.query(`CREATE TABLE IF NOT EXISTS kekip_city_inventory_bags(account_id text PRIMARY KEY REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,level integer NOT NULL DEFAULT 0 CHECK(level BETWEEN 0 AND 2))`);
   await db.query('CREATE INDEX IF NOT EXISTS kekip_city_inventory_account ON kekip_city_inventory(account_id,acquired_at DESC,id DESC) WHERE quantity>0');
   await db.query('CREATE INDEX IF NOT EXISTS kekip_city_inventory_category ON kekip_city_inventory(account_id,category,item_key) WHERE quantity>0');
   // Refund actual historical debits, once per original receipt (including retries/restarts).
   await db.query(`INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount)
     SELECT account_id,'city_bag_refund',source_id,'Sınırsız envanter · Çanta iadesi',-amount
     FROM kekip_coin_ledger WHERE source_kind='city_bag_upgrade' AND amount<0
     ON CONFLICT(account_id,source_kind,source_id) DO NOTHING`);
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
// Fish are grouped for display ONLY. Their exact inventory and catch IDs remain intact.
const BASE_STACK_SQL="'stack:'||category||':'||item_key||':'||md5(metadata::text)";
const SLOT_KEY_SQL="CASE WHEN category='fish' THEN 'item:fish-group:'||item_key WHEN stackable THEN ("+BASE_STACK_SQL+")||coalesce(':'||stack_group,'') ELSE 'item:'||id END";
const SLOT_ROWS=`WITH slots AS (
 SELECT ${SLOT_KEY_SQL} AS slot_key,
 item_key,category,stackable,metadata,sum(quantity)::bigint AS quantity,max(acquired_at) AS acquired_at
 FROM kekip_city_inventory WHERE account_id=$1 AND quantity>0 AND category<>'fish'
 GROUP BY 1,item_key,category,stackable,metadata
 UNION ALL
 SELECT 'item:fish-group:'||item_key,item_key,'fish',false,
 jsonb_build_object('name',max(metadata->>'name'),'rarity',max(metadata->>'rarity'),'habitat',max(metadata->>'habitat')),
 sum(quantity)::bigint,max(acquired_at)
 FROM kekip_city_inventory WHERE account_id=$1 AND quantity>0 AND category='fish'
 GROUP BY item_key
)`;
const DISPLAY_CATEGORIES=Object.freeze({equipment:'Ekipman',fish:'Balıklar',ingredients:'Yemek Malzemeleri',meal:'Yemekler',furniture:'Mobilya ve Dekorasyon',other:'Diğer'});
function displayCategory(category){
 if(['equipment','consumable'].includes(category))return 'equipment';
 if(['material','processed_fish'].includes(category))return 'ingredients';
 if(['furniture','decoration','decor'].includes(category))return 'furniture';
 return ['fish','meal'].includes(category)?category:'other';
}
async function readFishMembers(db,accountId,species,{limit=30,offset=0}={}){
 await ensureInventorySchema(db);
 if(typeof species!=='string'||!token.test(species))throw layoutError('Geçersiz balık türü.');
 const q=await db.query(`SELECT id,metadata,acquired_at AS "acquiredAt",count(*) OVER()::int AS total
 FROM kekip_city_inventory WHERE account_id=$1 AND category='fish' AND item_key=$2 AND quantity=1
 ORDER BY acquired_at DESC,id DESC LIMIT $3 OFFSET $4`,[accountId,species,limit,offset]);
 return {items:q.rows.map(({total,...row})=>row),total:q.rows[0]?.total||0,limit,offset};
}
const SLOT_FIELDS='slot_key AS id,item_key AS "itemKey",category,stackable,metadata,quantity,acquired_at AS "acquiredAt"';
const asSlot=r=>({...r,quantity:Number(r.quantity)});
const hotbarSchemas=new WeakMap();
async function ensureHotbar(db){
 await ensureInventorySchema(db);let p=hotbarSchemas.get(db);
 if(!p){p=(async()=>{await db.query(`CREATE TABLE IF NOT EXISTS kekip_city_inventory_hotbar (
 account_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 slot_index integer NOT NULL CHECK(slot_index BETWEEN 0 AND 9),slot_key text NOT NULL,
 PRIMARY KEY(account_id,slot_index),UNIQUE(account_id,slot_key))`);
 await db.query(`CREATE TABLE IF NOT EXISTS kekip_city_inventory_layout(account_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,slot_key text NOT NULL,position integer NOT NULL CHECK(position>=0),PRIMARY KEY(account_id,slot_key),UNIQUE(account_id,position))`);
 // Existing fish shortcuts and layout positions become species shortcuts. Keep the earliest slot for duplicates.
 const c=await db.connect();
 try{
  await c.query('BEGIN');
  await c.query('LOCK TABLE kekip_city_inventory_hotbar,kekip_city_inventory_layout IN SHARE ROW EXCLUSIVE MODE');
  await c.query(`DO $$ BEGIN
   IF EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='kekip_city_inventory_layout'::regclass AND conname='kekip_city_inventory_layout_position_check' AND pg_get_constraintdef(oid) LIKE '%100029%') THEN
    ALTER TABLE kekip_city_inventory_layout DROP CONSTRAINT kekip_city_inventory_layout_position_check;
    ALTER TABLE kekip_city_inventory_layout ADD CONSTRAINT kekip_city_inventory_layout_position_check CHECK(position>=0);
   END IF;
  END $$`);
  for(const [table,col] of [['kekip_city_inventory_hotbar','slot_index'],['kekip_city_inventory_layout','position']]){
   await c.query(`WITH candidates AS (
    SELECT h.account_id,h.slot_key,h.${col},'item:fish-group:'||i.item_key AS new_key,
     row_number() OVER(PARTITION BY h.account_id,i.item_key ORDER BY h.${col}) AS rn
    FROM ${table} h JOIN kekip_city_inventory i ON h.account_id=i.account_id AND h.slot_key='item:'||i.id
    WHERE i.category='fish' AND i.quantity>0
   ) DELETE FROM ${table} h USING candidates v WHERE h.account_id=v.account_id AND h.slot_key=v.slot_key
    AND (v.rn>1 OR EXISTS(SELECT 1 FROM ${table} a WHERE a.account_id=v.account_id AND a.slot_key=v.new_key))`);
   await c.query(`UPDATE ${table} h SET slot_key='item:fish-group:'||i.item_key
    FROM kekip_city_inventory i WHERE h.account_id=i.account_id AND h.slot_key='item:'||i.id AND i.category='fish' AND i.quantity>0`);
  }
  await c.query('COMMIT');
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
 })().catch(e=>{hotbarSchemas.delete(db);throw e;});hotbarSchemas.set(db,p);}await p;
}
// Layout is separate from the item ledger. Only currently owned slot keys are placed.
const layoutError=(message,status=400)=>Object.assign(Error(message),{status});
const slotKeyValid=k=>typeof k==='string'&&k.length<=300&&/^(item:|stack:)/.test(k);
const MAX_POSITION=2147483619; // PostgreSQL integer representation, not a gameplay capacity
function buildInventoryLayout(rows,saved=[]){
 const owned=new Map(rows.map(x=>[x.id,asSlot(x)])),placed=new Map(),seen=new Set();
 for(const p of saved){const n=Number(p.position);if(p.position!==null&&p.position!==undefined&&owned.has(p.slot_key)&&Number.isInteger(n)&&n>=0&&n<=MAX_POSITION&&!placed.has(n)&&!seen.has(p.slot_key)){placed.set(n,owned.get(p.slot_key));seen.add(p.slot_key);}}
 let free=0;for(const [key,item] of owned){if(seen.has(key))continue;while(placed.has(free))free++;if(free>MAX_POSITION)throw layoutError('Envanter düzeni çok büyük.',409);placed.set(free,item);}
 return [...placed].sort((a,b)=>a[0]-b[0]).map(([position,item])=>({...item,position}));
}
function moveInventoryLayout(layout,{key,from,to,target},capacity=30){
 if(!slotKeyValid(key)||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>MAX_POSITION||to>MAX_POSITION||!(target===null||slotKeyValid(target)))throw layoutError('Geçersiz eşya yuvası.');
 const max=layout.reduce((n,x)=>Math.max(n,x.position),0);if(to>=Math.min(MAX_POSITION+1,Math.max(capacity,(Math.floor(max/30)+1)*30)))throw layoutError('Bu sayfa henüz açık değil.',409);
 const src=layout.find(x=>x.position===from),dst=layout.find(x=>x.position===to);
 if(src?.id!==key||(dst?.id??null)!==target)throw layoutError('Envanter değişti. Listeyi yenile ve tekrar dene.',409);
 return layout.map(x=>x.id===key?{...x,position:to}:dst&&x.id===dst.id?{...x,position:from}:x).sort((a,b)=>a.position-b.position);
}
function sortInventoryLayout(layout,mode){
 const rarity=['common','uncommon','rare','epic','legendary','mythic'];
 if(!['category','name','rarity','newest'].includes(mode))throw layoutError('Geçersiz sıralama.');
 const name=x=>String(x.metadata?.name||x.itemKey),cmp=(a,b)=>name(a).localeCompare(name(b),'tr'),category=(a,b)=>String(a.category).localeCompare(String(b.category),'tr'),newest=(a,b)=>new Date(b.acquiredAt||0)-new Date(a.acquiredAt||0),rank=x=>rarity.indexOf(x.metadata?.rarity);
 return [...layout].sort((a,b)=>(mode==='category'?category(a,b)||cmp(a,b):mode==='name'?cmp(a,b):mode==='rarity'?rank(b)-rank(a)||cmp(a,b):newest(a,b))||a.id.localeCompare(b.id)).map((x,position)=>({...x,position}));
}
async function readLayout(db,id){
 const q=await db.query(SLOT_ROWS+` SELECT ${SLOT_FIELDS.replace('slot_key AS id','s.slot_key AS id')},l.position FROM slots s LEFT JOIN kekip_city_inventory_layout l ON l.account_id=$1 AND l.slot_key=s.slot_key ORDER BY acquired_at ASC,s.slot_key`,[id]);
 return buildInventoryLayout(q.rows.map(({position,...item})=>item),q.rows.filter(x=>x.position!==null&&x.position!==undefined).map(x=>({slot_key:x.id,position:x.position})));
}
function bagSummary(_tier,used){return {name:'Sınırsız çanta',unlimited:true,used,capacity:null,free:null,overflow:0,next:null};}
async function readBagState(db,account){const q=await db.query(SLOT_ROWS+' SELECT count(*)::int AS used FROM slots',[account]);return bagSummary(null,Number(q.rows[0].used));}
// Preserve the existing interface for production and equipment callers; no capacity gate.
async function requireInventorySpace(){return {unlimited:true};}
async function upgradeInventoryBag(db){await ensureInventorySchema(db);return {ok:true,unlimited:true};}
async function readInventorySlots(db,accountId,{category=null,limit=30,offset=0}={}){
 await ensureHotbar(db);
 const [layout,hotbar,wallet]=await Promise.all([
 readLayout(db,accountId),
 db.query(SLOT_ROWS+` SELECT h.slot_index AS index,${SLOT_FIELDS} FROM kekip_city_inventory_hotbar h JOIN slots s ON h.slot_key=s.slot_key WHERE h.account_id=$1 ORDER BY h.slot_index`.replace('slot_key AS id','s.slot_key AS id'),[accountId]),
 db.query('SELECT coalesce(sum(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1',[accountId])
 ]);
 const counts=new Map();for(const x of layout){const key=displayCategory(x.category),c=counts.get(key)||{category:key,label:DISPLAY_CATEGORIES[key],slots:0,units:0};c.slots++;c.units+=x.quantity;counts.set(key,c);}
 const filtered=category?layout.filter(x=>displayCategory(x.category)===category):layout;
 const layoutSize=category?filtered.length:Math.max(30,layout.length?layout[layout.length-1].position+1:0);
 const items=category?filtered.slice(offset,offset+limit):filtered.filter(x=>x.position>=offset&&x.position<offset+limit);
 return {items,categories:[...counts.values()],total:filtered.length,usedSlots:layout.length,layoutSize,bag:bagSummary(null,layout.length),balance:Number(wallet.rows[0].balance),hotbar:hotbar.rows.map(asSlot),limit,offset};
}
async function readHotbar(db,accountId){
 await ensureHotbar(db);
 const q=await db.query(SLOT_ROWS+` SELECT h.slot_index AS index,${SLOT_FIELDS} FROM kekip_city_inventory_hotbar h JOIN slots s ON h.slot_key=s.slot_key WHERE h.account_id=$1 ORDER BY h.slot_index`.replace('slot_key AS id','s.slot_key AS id'),[accountId]);
 return {hotbar:q.rows.map(asSlot)};
}
async function changeInventoryLayout(db,accountId,body){
 await ensureHotbar(db);const c=await db.connect();
 try{await c.query('BEGIN');const lock=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[accountId]);if(!lock.rowCount)throw layoutError('Hesap erişimi kapalı.',403);
 const current=await readLayout(c,accountId),next=body?.action==='move'?moveInventoryLayout(current,body):body?.action==='sort'?sortInventoryLayout(current,body.mode):null;if(!next)throw layoutError('Geçersiz düzenleme.');
 await c.query('DELETE FROM kekip_city_inventory_layout WHERE account_id=$1',[accountId]);
 if(next.length)await c.query(`INSERT INTO kekip_city_inventory_layout(account_id,slot_key,position) SELECT $1,x.slot_key,x.position FROM jsonb_to_recordset($2::jsonb) AS x(slot_key text,position integer)`,[accountId,JSON.stringify(next.map(x=>({slot_key:x.id,position:x.position})))]);
 await c.query('COMMIT');return {ok:true};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
}
async function setInventoryHotbar(db,accountId,index,key,{fromIndex=null,expectedTarget=undefined}={}){
 if(!Number.isInteger(index)||index<0||index>9||!(key===null||typeof key==='string'&&key.length<=300&&/^(item:|stack:)/.test(key)))throw Object.assign(Error('Geçersiz hızlı erişim yuvası.'),{status:400});
 if(fromIndex!==null&&(!Number.isInteger(fromIndex)||fromIndex<0||fromIndex>9||key===null||!(expectedTarget===null||slotKeyValid(expectedTarget))))throw layoutError('Geçersiz hızlı erişim taşıması.');
 await ensureHotbar(db);const c=await db.connect();
 try{await c.query('BEGIN');const lock=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[accountId]);if(!lock.rowCount)throw Object.assign(Error('Hesap erişimi kapalı.'),{status:403});
 if(key===null)await c.query('DELETE FROM kekip_city_inventory_hotbar WHERE account_id=$1 AND slot_index=$2',[accountId,index]);
 else{
 const owned=await c.query(SLOT_ROWS+' SELECT slot_key FROM slots WHERE slot_key=$2',[accountId,key]);if(!owned.rowCount)throw Object.assign(Error('Bu eşya artık envanterinde yok.'),{status:409});
 let displaced=null;if(fromIndex!==null){const q=await c.query(SLOT_ROWS+' SELECT h.slot_index,h.slot_key FROM kekip_city_inventory_hotbar h JOIN slots s ON h.slot_key=s.slot_key WHERE h.account_id=$1 AND h.slot_index IN ($2,$3)',[accountId,fromIndex,index]);const src=q.rows.find(x=>x.slot_index===fromIndex),dst=q.rows.find(x=>x.slot_index===index);if(src?.slot_key!==key||(dst?.slot_key??null)!==expectedTarget)throw layoutError('Hızlı erişim değişti. Listeyi yenile.',409);if(fromIndex===index){await c.query('COMMIT');return {ok:true};}displaced=dst?.slot_key||null;}
 await c.query('DELETE FROM kekip_city_inventory_hotbar WHERE account_id=$1 AND (slot_key=$2 OR slot_index=$3)',[accountId,key,index]);
 await c.query('INSERT INTO kekip_city_inventory_hotbar(account_id,slot_index,slot_key) VALUES($1,$2,$3)',[accountId,index,key]);
 if(displaced)await c.query('INSERT INTO kekip_city_inventory_hotbar(account_id,slot_index,slot_key) VALUES($1,$2,$3)',[accountId,fromIndex,displaced]);
 }
 await c.query('COMMIT');return {ok:true};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
}
// Splitting changes only the distribution of owned units. Grant IDs and their
// original granted_quantity remain immutable, so retrying a purchase cannot restore spent units.
function planStackSplit(lots,amount){
 const total=lots.reduce((n,x)=>n+Number(x.quantity),0);
 if(!Number.isSafeInteger(amount)||amount<1||amount>=total)throw layoutError('Bölünecek miktar 1 ile '+Math.max(0,total-1)+' arasında olmalı.');
 let remaining=amount;const moves=[];
 for(const lot of lots){if(!remaining)break;const take=Math.min(remaining,Number(lot.quantity));moves.push({id:lot.id,take,whole:take===Number(lot.quantity)});remaining-=take;}
 return moves;
}
async function stackLots(c,account,key){
 const q=await c.query(`SELECT id,quantity,stack_group,(${BASE_STACK_SQL}) AS base FROM kekip_city_inventory WHERE account_id=$1 AND category<>'fish' AND stackable AND quantity>0 AND (${SLOT_KEY_SQL})=$2 ORDER BY acquired_at,id FOR UPDATE`,[account,key]);return q.rows;
}
async function changeInventoryStack(db,account,body,{uuid=randomUUID}={}){
 const {action,key,target,amount,expectedQuantity,expectedTargetQuantity}=body||{};
 if(!['split','merge'].includes(action)||!slotKeyValid(key)||!key.startsWith('stack:')||!Number.isSafeInteger(expectedQuantity)||expectedQuantity<1||
 (action==='merge'&&(!slotKeyValid(target)||!target.startsWith('stack:')||target===key||!Number.isSafeInteger(expectedTargetQuantity)||expectedTargetQuantity<1)))throw layoutError('Geçersiz yığın işlemi.');
 await ensureHotbar(db);const c=await db.connect();
 try{await c.query('BEGIN');const lock=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[account]);if(!lock.rowCount)throw layoutError('Hesap erişimi kapalı.',403);
 const layout=await readLayout(c,account),source=await stackLots(c,account,key);
 const sum=rows=>rows.reduce((n,x)=>n+Number(x.quantity),0);
 if(!source.length||sum(source)!==expectedQuantity)throw layoutError('Yığın değişti. Envanteri yenile.',409);
 let resultKey=key,next=layout;
 if(action==='split'){
  await requireInventorySpace(c,account);
  const moves=planStackSplit(source,amount),group=uuid();resultKey=source[0].base+':'+group;
  for(const m of moves){
   if(m.whole)await c.query('UPDATE kekip_city_inventory SET stack_group=$3 WHERE account_id=$1 AND id=$2',[account,m.id,group]);
   else{
    await c.query('UPDATE kekip_city_inventory SET quantity=quantity-$3 WHERE account_id=$1 AND id=$2',[account,m.id,m.take]);
    await c.query(`INSERT INTO kekip_city_inventory(id,account_id,item_key,category,stackable,granted_quantity,quantity,metadata,source,acquired_at,stack_group)
     SELECT $3,account_id,item_key,category,true,$4,$4,metadata,'inventory_split',acquired_at,$5 FROM kekip_city_inventory WHERE account_id=$1 AND id=$2`,[account,m.id,'split:'+uuid(),m.take,group]);
   }
  }
 }else{
  const dest=await stackLots(c,account,target);
  if(!dest.length||sum(dest)!==expectedTargetQuantity)throw layoutError('Hedef yığın değişti. Envanteri yenile.',409);
  if(source[0].base!==dest[0].base)throw layoutError('Yalnızca aynı tür ve özellikteki eşyalar birleşebilir.',409);
  await c.query(`UPDATE kekip_city_inventory SET stack_group=$3 WHERE account_id=$1 AND category<>'fish' AND stackable AND quantity>0 AND (${SLOT_KEY_SQL})=$2`,[account,key,dest[0].stack_group]);
  // Keep the destination's shortcut; otherwise transfer the source shortcut.
  await c.query('DELETE FROM kekip_city_inventory_hotbar WHERE account_id=$1 AND slot_key=$2 AND EXISTS(SELECT 1 FROM kekip_city_inventory_hotbar WHERE account_id=$1 AND slot_key=$3)',[account,key,target]);
  await c.query('UPDATE kekip_city_inventory_hotbar SET slot_key=$3 WHERE account_id=$1 AND slot_key=$2',[account,key,target]);
  resultKey=target;next=layout.filter(x=>x.id!==key);
 }
 // Save existing positions, then fill a free slot for any new stack.
 const rows=await c.query(SLOT_ROWS+` SELECT ${SLOT_FIELDS} FROM slots ORDER BY acquired_at ASC,slot_key`,[account]);
 next=buildInventoryLayout(rows.rows,next.map(x=>({slot_key:x.id,position:x.position})));
 await c.query('DELETE FROM kekip_city_inventory_layout WHERE account_id=$1',[account]);
 if(next.length)await c.query(`INSERT INTO kekip_city_inventory_layout(account_id,slot_key,position) SELECT $1,x.slot_key,x.position FROM jsonb_to_recordset($2::jsonb) AS x(slot_key text,position integer)`,[account,JSON.stringify(next.map(x=>({slot_key:x.id,position:x.position})))]);
 await c.query('COMMIT');return {ok:true,key:resultKey,position:next.find(x=>x.id===resultKey)?.position??null};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
}
function attachCityInventory(app,accounts){
 app.get('/api/city/inventory',async(req,res)=>{
  try{res.set('Cache-Control','no-store');const db=await accounts.database(),a=await accounts.requireAccount(db,req),category=req.query.category??null;
   if(category!==null&&(typeof category!=='string'||!token.test(category)))return res.status(400).json({error:'Geçersiz kategori.'});
   const limit=Math.max(1,Math.min(100,parseInt(req.query.limit,10)||50)),offset=Math.max(0,Math.min(MAX_POSITION,parseInt(req.query.offset,10)||0));
   if(req.query.view==='fish-members')return res.json(await readFishMembers(db,a.id,req.query.species,{limit,offset}));
   res.json(await (req.query.view==='hotbar'?readHotbar(db,a.id):(req.query.view==='slots'?readInventorySlots:readInventory)(db,a.id,{category,limit,offset})));
  }catch(e){res.status(e.status||503).json({error:e.status?e.message:'Envanter şu anda yüklenemiyor.'});}
 });
 app.post('/api/city/inventory/hotbar',require('express').json({limit:'4kb'}),async(req,res)=>{
  try{res.set('Cache-Control','no-store');accounts.safeRequest(req);const db=await accounts.database(),a=await accounts.requireAccount(db,req);res.json(await setInventoryHotbar(db,a.id,req.body?.index,req.body?.key,{fromIndex:req.body?.fromIndex??null,expectedTarget:req.body?.expectedTarget}));}
  catch(e){res.status(e.status||503).json({error:e.status?e.message:'Hızlı erişim kaydedilemedi.'});}
 });
 app.post('/api/city/inventory/layout',require('express').json({limit:'4kb'}),async(req,res)=>{
  try{res.set('Cache-Control','no-store');accounts.safeRequest(req);const db=await accounts.database(),a=await accounts.requireAccount(db,req);res.json(await changeInventoryLayout(db,a.id,req.body));}
  catch(e){res.status(e.status||503).json({error:e.status?e.message:'Envanter düzeni kaydedilemedi.'});}
 });
 app.post('/api/city/inventory/stack',require('express').json({limit:'4kb'}),async(req,res)=>{
  try{res.set('Cache-Control','no-store');accounts.safeRequest(req);const db=await accounts.database(),a=await accounts.requireAccount(db,req);res.json(await changeInventoryStack(db,a.id,req.body));}
  catch(e){res.status(e.status||503).json({error:e.status?e.message:'Yığın işlemi yapılamadı.'});}
 });
 app.post('/api/city/inventory/bag/upgrade',require('express').json({limit:'4kb'}),async(req,res)=>{
  try{res.set('Cache-Control','no-store');accounts.safeRequest(req);const db=await accounts.database(),a=await accounts.requireAccount(db,req);res.json(await upgradeInventoryBag(db,a.id,req.body));}
  catch(e){res.status(e.status||503).json({error:e.status?e.message:'Çanta yükseltilemedi.'});}
 });
}
module.exports={DISPLAY_CATEGORIES,displayCategory,readFishMembers,CATEGORY_LABELS,ensureInventorySchema,normalizeGrant,grantInventoryItem,readInventory,readInventorySlots,setInventoryHotbar,buildInventoryLayout,moveInventoryLayout,sortInventoryLayout,changeInventoryLayout,planStackSplit,changeInventoryStack,BAG_TIERS,bagSummary,readBagState,requireInventorySpace,upgradeInventoryBag,attachCityInventory};

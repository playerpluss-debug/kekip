'use strict';
const {ensureInventorySchema,grantInventoryItem,requireInventorySpace}=require('./city-inventory');
const PRODUCTS=Object.freeze([
 {key:'bamboo_rod',name:'Bambu olta',category:'equipment',price:0,quantity:1,zoneBonus:0,description:'Ücretsiz başlangıç oltası.'},
 {key:'river_rod',name:'Akarsu oltası',category:'equipment',price:80,quantity:1,zoneBonus:.035,description:'Yakalama alanı 3,5 yüzde puan genişler.'},
 {key:'ocean_rod',name:'Okyanus oltası',category:'equipment',price:180,quantity:1,zoneBonus:.065,description:'Yakalama alanı 6,5 yüzde puan genişler.'},
 {key:'worm_bait',name:'Solucan yemi',category:'consumable',price:3,quantity:5,biteFactor:.8,description:'5 adet · Bekleme süresi %20 azalır.'},
 {key:'glow_bait',name:'Işıltılı yem',category:'consumable',price:5,quantity:5,biteFactor:.65,description:'5 adet · Bekleme süresi %35 azalır.'}
].map(Object.freeze));
const byKey=new Map(PRODUCTS.map(p=>[p.key,p])),schemas=new WeakMap();
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const enabled=()=>process.env.KEKIP_FISHING_REWARDS_ENABLED==='true'&&process.env.KEKIP_FISHING_EQUIPMENT_ENABLED==='true';
async function schema(db){await ensureInventorySchema(db);let p=schemas.get(db);if(!p){p=db.query(`CREATE TABLE IF NOT EXISTS kekip_city_fishing_loadouts(account_id text PRIMARY KEY REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,rod_key text NOT NULL DEFAULT 'bamboo_rod',bait_key text)`).catch(e=>{schemas.delete(db);throw e;});schemas.set(db,p);}await p;}
async function transaction(db,id,work){await schema(db);const c=await db.connect();try{await c.query('BEGIN');const q=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[id]);if(!q.rowCount)fail('Hesap erişimi kapalı.',403);const result=await work(c);await c.query('COMMIT');return result;}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}}
async function readEquipment(db,id){await schema(db);const [stock,loadout,balance]=await Promise.all([
 db.query("SELECT item_key AS key,sum(quantity)::int AS quantity FROM kekip_city_inventory WHERE account_id=$1 AND item_key=ANY($2::text[]) AND quantity>0 GROUP BY item_key",[id,[...byKey.keys()]]),
 db.query('SELECT rod_key AS rod,bait_key AS bait FROM kekip_city_fishing_loadouts WHERE account_id=$1',[id]),
 db.query('SELECT coalesce(sum(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1',[id])
 ]);const counts=new Map(stock.rows.map(r=>[r.key,r.quantity])),stored=loadout.rows[0]||{};const rod=byKey.get(stored.rod),bait=byKey.get(stored.bait);const effective={rod:rod?.category==='equipment'&&(rod.price===0||counts.get(rod.key)>0)?rod.key:'bamboo_rod',bait:bait?.category==='consumable'&&counts.get(bait.key)>0?bait.key:null};return {enabled:enabled(),balance:Number(balance.rows[0].balance),loadout:effective,products:PRODUCTS.map(p=>({...p,owned:p.price===0?1:counts.get(p.key)||0}))};}
async function buyEquipment(db,id,key,requestId,expectedPrice){
 const p=byKey.get(key);if(!p||p.price===0||p.price!==expectedPrice||typeof requestId!=='string'||!/^[a-f0-9-]{36}$/i.test(requestId))fail('Geçersiz satın alma isteği.');
 return transaction(db,id,async c=>{
  const source='fishing_shop',ledgerId=requestId+':'+key;
  const prior=await c.query("SELECT amount FROM kekip_coin_ledger WHERE account_id=$1 AND source_kind='city_fish_purchase' AND source_id=$2",[id,ledgerId]);
  if(prior.rowCount)return {ok:true,alreadyPurchased:true};
  if(p.category==='equipment'){const q=await c.query('SELECT 1 FROM kekip_city_inventory WHERE account_id=$1 AND item_key=$2 AND category=$3 AND quantity>0',[id,key,p.category]);if(q.rowCount)fail('Bu oltaya zaten sahipsin.',409);}
  const balance=await c.query('SELECT coalesce(sum(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1',[id]);if(Number(balance.rows[0].balance)<p.price)fail('Yeterli KC yok.',409);
  const definition={key,category:p.category,stackable:p.category==='consumable'},metadata={name:p.name,description:p.description};await requireInventorySpace(c,id,definition,metadata);
  await grantInventoryItem(c,{id:'gear:'+id+':'+ledgerId,accountId:id,definition,quantity:p.quantity,metadata,source});
  await c.query("INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,'city_fish_purchase',$2,$3,$4)",[id,ledgerId,'Balıkçı · '+p.name,-p.price]);return {ok:true};
 });
}
async function selectEquipment(db,id,slot,key){if(slot!=='rod'&&slot!=='bait')fail('Geçersiz ekipman yuvası.');const p=byKey.get(key);if(!(slot==='bait'&&key===null)&&(!p||p.category!==(slot==='rod'?'equipment':'consumable')))fail('Geçersiz ekipman.');
 return transaction(db,id,async c=>{if(p&&p.price>0){const q=await c.query('SELECT 1 FROM kekip_city_inventory WHERE account_id=$1 AND item_key=$2 AND category=$3 AND quantity>0',[id,key,p.category]);if(!q.rowCount)fail('Bu eşyaya sahip değilsin.',409);}
 await c.query('INSERT INTO kekip_city_fishing_loadouts(account_id) VALUES($1) ON CONFLICT DO NOTHING',[id]);
 await c.query(slot==='rod'?'UPDATE kekip_city_fishing_loadouts SET rod_key=$2 WHERE account_id=$1':'UPDATE kekip_city_fishing_loadouts SET bait_key=$2 WHERE account_id=$1',[id,key]);return {ok:true};});
}
// Snapshot trusted loadout and consume exactly one bait when a server cast starts.
async function prepareCast(db,id){return transaction(db,id,async c=>{
 await requireInventorySpace(c,id);if(!enabled())return {zoneBonus:0,biteFactor:1,rod:'bamboo_rod',bait:null};
 const q=await c.query('SELECT rod_key AS rod,bait_key AS bait FROM kekip_city_fishing_loadouts WHERE account_id=$1',[id]),l=q.rows[0]||{},rod=byKey.get(l.rod)||PRODUCTS[0],bait=byKey.get(l.bait);let activeRod=PRODUCTS[0],activeBait=null;
 if(rod.category==='equipment'&&(rod.price===0||(await c.query("SELECT 1 FROM kekip_city_inventory WHERE account_id=$1 AND item_key=$2 AND category='equipment' AND quantity>0",[id,rod.key])).rowCount))activeRod=rod;
 if(bait?.category==='consumable'){const lot=await c.query("SELECT id FROM kekip_city_inventory WHERE account_id=$1 AND item_key=$2 AND category='consumable' AND quantity>0 ORDER BY acquired_at,id LIMIT 1 FOR UPDATE",[id,bait.key]);if(lot.rowCount){await c.query('UPDATE kekip_city_inventory SET quantity=quantity-1 WHERE account_id=$1 AND id=$2',[id,lot.rows[0].id]);activeBait=bait;}await c.query(`UPDATE kekip_city_fishing_loadouts SET bait_key=NULL WHERE account_id=$1 AND bait_key=$2 AND NOT EXISTS(SELECT 1 FROM kekip_city_inventory WHERE account_id=$1 AND item_key=$2 AND category='consumable' AND quantity>0)`,[id,bait.key]);}
 return {rod:activeRod.key,bait:activeBait?.key||null,zoneBonus:activeRod.zoneBonus,biteFactor:activeBait?.biteFactor||1};
 });}
function attachFishingEquipment(app,accounts){const json=require('express').json({limit:'4kb'}),handle=fn=>async(req,res)=>{try{res.set('Cache-Control','no-store');if(req.method==='POST')accounts.safeRequest(req);const db=await accounts.database(),a=await accounts.requireAccount(db,req);res.json(await fn(db,a.id,req));}catch(e){res.status(e.status||503).json({error:e.status?e.message:'Ekipman işlemi şu anda yapılamıyor.'});}};
 app.get('/api/city/fishing/equipment',handle(readEquipment));
 app.post('/api/city/fishing/equipment/buy',json,handle((db,id,req)=>{if(!enabled())fail('Ekipman satışı henüz etkin değil.',503);return buyEquipment(db,id,req.body?.key,req.body?.requestId,req.body?.expectedPrice);}));
 app.post('/api/city/fishing/equipment/select',json,handle((db,id,req)=>{if(!enabled())fail('Ekipman seçimi henüz etkin değil.',503);return selectEquipment(db,id,req.body?.slot,req.body?.key);}));
}
module.exports={PRODUCTS,readEquipment,buyEquipment,selectEquipment,prepareCast,attachFishingEquipment};

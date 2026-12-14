'use strict';
const furniture=require('./home-furniture');
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const STARTER=Object.freeze([
 ['bed',-3.42,-1.45,1],['lamp',-3.84,.28,0],['kitchen',2.66,-3.27,0],['fridge',4.34,-3.23,0],['rack',4.2,-.85,-1],['desk',-3.62,2.65,1],['chair',-2.55,2.65,1],['rug',.35,.65,0],['shelf',-4.61,-1.55,0]
].map(([id,x,z,turn])=>Object.freeze({id,x,z,turn,stored:false})));
const FINISHES=Object.freeze({wall:['lavender','cream','sage','midnight','botanical','stripe'],trim:['rose','ivory','oak','plum'],floor:['honey','ash','walnut','grey','white-stone','lilac-stone']});
const DEFAULT_FINISHES=Object.freeze({wall:'lavender',trim:'rose',floor:'honey'});
const baseIds=new Set(STARTER.map(r=>r.id)),premiumIds=new Set(furniture.CATALOG.map(r=>r.id)),allIds=new Set([...baseIds,...premiumIds]);
const SCHEMA=`CREATE TABLE IF NOT EXISTS kekip_personal_homes (account_id text PRIMARY KEY REFERENCES kekip_football_accounts(id) ON DELETE CASCADE, revision integer NOT NULL DEFAULT 1 CHECK(revision>0), layout jsonb NOT NULL, finishes jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS kekip_city_houses (house_id text PRIMARY KEY CHECK(house_id ~ '^house[1-8]
function defaults(owned){const set=new Set(owned);return [...STARTER.map(r=>({...r})),...furniture.CATALOG.filter(r=>set.has(r.id)).map(r=>({id:r.id,x:0,z:0,turn:0,stored:true}))]}
function cleanLayout(rows,owned){
 if(!Array.isArray(rows)||rows.length>allIds.size)fail('Ev düzeni geçersiz.');
 const permitted=new Set([...baseIds,...owned.filter(id=>premiumIds.has(id))]),seen=new Set(),clean=[];
 for(const r of rows){if(!r||typeof r!=='object'||!allIds.has(r.id)||seen.has(r.id))fail('Mobilya kimliği geçersiz.');
  if(!permitted.has(r.id))fail('Bu mobilya hesabına ait değil.',403);
  if(Object.keys(r).some(k=>!['id','x','z','turn','stored'].includes(k)))fail('Mobilya alanı geçersiz.');
  if(!Number.isFinite(r.x)||!Number.isFinite(r.z)||r.x< -4.76||r.x>4.90||r.z< -3.76||r.z>3.92||!Number.isInteger(r.turn)||Math.abs(r.turn)>4||typeof r.stored!=='boolean')fail('Mobilya konumu geçersiz.');
  if(r.id==='shelf'&&(r.stored||r.x!==-4.61||r.z!==-1.55||r.turn!==0))fail('Duvar rafı sabit.');
  seen.add(r.id);clean.push({id:r.id,x:r.x,z:r.z,turn:((r.turn%4)+4)%4,stored:r.stored});
 }
 if(STARTER.some(r=>!seen.has(r.id)))fail('Başlangıç eşyaları eksik.');
 return [...clean,...defaults(owned).filter(r=>!seen.has(r.id))];
}
function cleanFinishes(value){if(!value||typeof value!=='object'||Object.keys(value).length!==3||Object.keys(FINISHES).some(k=>!FINISHES[k].includes(value[k])))fail('Ev kaplaması geçersiz.');return Object.fromEntries(Object.keys(FINISHES).map(k=>[k,value[k]]))}
function reconcile(rows,owned){const allowed=new Set([...baseIds,...owned]);const valid=Array.isArray(rows)?rows.filter(r=>allowed.has(r?.id)):[];try{return cleanLayout(valid,owned)}catch{return defaults(owned)}}
function validHouseId(id){return typeof id==='string'&&/^house[1-8]$/.test(id)}
function checkHouseId(id){if(!validHouseId(id))fail('Ev kimliği geçersiz.',400);return id}
async function read(db,a,b={}){if(b?.houseId!=null){const id=checkHouseId(b.houseId);const q=await db.query('SELECT owner_id,revision,layout,finishes FROM kekip_city_houses WHERE house_id=$1',[id]);const row=q.rows[0];if(!row)return {houseId:id,unclaimed:true};if(row.owner_id!==a.id)fail('Bu ev başka bir oyuncuya ait. Yalnızca davetle ziyaret edebilirsin.',403);const shop=await furniture.list(db,a);return {...shop,houseId:id,canEdit:true,revision:row.revision,layout:reconcile(row.layout,shop.owned),finishes:row.finishes||DEFAULT_FINISHES}}const shop=await furniture.list(db,a);const q=await db.query('SELECT revision,layout,finishes FROM kekip_personal_homes WHERE account_id=$1',[a.id]);const row=q.rows[0];return {...shop,revision:row?.revision||0,layout:row?reconcile(row.layout,shop.owned):defaults(shop.owned),finishes:row?.finishes||DEFAULT_FINISHES}}
async function claim(db,a,b,{reauthorize}={}){
 const id=checkHouseId(b?.houseId);if(typeof reauthorize!=='function')fail('Oturum doğrulaması gerekli.',403);
 const c=await db.connect();try{await c.query('BEGIN');
 const lock=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[a.id]);if(!lock.rows.length)fail('Hesap erişimi kapalı.',403);
 const current=await reauthorize(c);if(current.id!==a.id)fail('Oturum değişti.',409);
 const existing=await c.query('SELECT owner_id FROM kekip_city_houses WHERE house_id=$1',[id]);if(existing.rows.length){if(existing.rows[0].owner_id!==a.id)fail('Bu ev başka bir oyuncuya ait.',403);await c.query('COMMIT');return {houseId:id,ok:true}}
 const count=await c.query('SELECT 1 FROM kekip_city_houses WHERE owner_id=$1 LIMIT 1',[a.id]);const old=count.rows.length?null:(await c.query('SELECT layout,finishes FROM kekip_personal_homes WHERE account_id=$1',[a.id])).rows[0];
 const owned=await furniture.owned(c,a.id),layout=old?reconcile(old.layout,owned):defaults(owned),finishes=old?cleanFinishes(old.finishes):DEFAULT_FINISHES;
 const added=await c.query('INSERT INTO kekip_city_houses(house_id,owner_id,layout,finishes) VALUES($1,$2,$3::jsonb,$4::jsonb) ON CONFLICT(house_id) DO NOTHING RETURNING house_id',[id,a.id,JSON.stringify(layout),JSON.stringify(finishes)]);if(!added.rows.length)fail('Bu ev başka bir oyuncu tarafından sahiplenildi.',409);
 await c.query('COMMIT');return {houseId:id,ok:true};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}
}
async function save(db,a,b,{reauthorize}={}){
 if(!b||b.username!==a.username||!Number.isSafeInteger(b.revision)||b.revision<0||b.revision>=2147483647)fail('Hesap veya kayıt sürümü geçersiz.',409);
 if(typeof reauthorize!=='function')fail('Oturum doğrulaması gerekli.',403);
 const c=await db.connect();try{await c.query('BEGIN');
 const lock=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[a.id]);if(!lock.rows.length)fail('Hesap erişimi kapalı.',403);
 const current=await reauthorize(c);if(current.id!==a.id||current.username!==a.username)fail('Oturum değişti.',409);
 const houseId=b.houseId==null?null:checkHouseId(b.houseId);
 const owned=await furniture.owned(c,a.id),layout=cleanLayout(b.layout,owned),finishes=cleanFinishes(b.finishes);
 if(houseId!==null){const q=await c.query('SELECT owner_id,revision FROM kekip_city_houses WHERE house_id=$1 FOR UPDATE',[houseId]);const row=q.rows[0];if(!row||row.owner_id!==a.id)fail('Yalnızca ev sahibi düzenleme yapabilir.',403);if(row.revision!==b.revision)fail('Ev başka bir oturumda değişti. Sayfayı yenile.',409);const next=row.revision+1;await c.query('UPDATE kekip_city_houses SET revision=$3,layout=$4::jsonb,finishes=$5::jsonb,updated_at=now() WHERE house_id=$1 AND owner_id=$2',[houseId,a.id,next,JSON.stringify(layout),JSON.stringify(finishes)]);await c.query('COMMIT');return {houseId,revision:next,layout,finishes}}
 const q=await c.query('SELECT revision FROM kekip_personal_homes WHERE account_id=$1',[a.id]);const revision=q.rows[0]?.revision||0;if(revision!==b.revision)fail('Ev başka bir oturumda değişti. Sayfayı yenile.',409);
 const next=revision+1;await c.query(`INSERT INTO kekip_personal_homes(account_id,revision,layout,finishes) VALUES($1,$2,$3::jsonb,$4::jsonb) ON CONFLICT(account_id) DO UPDATE SET revision=EXCLUDED.revision,layout=EXCLUDED.layout,finishes=EXCLUDED.finishes,updated_at=now()`,[a.id,next,JSON.stringify(layout),JSON.stringify(finishes)]);await c.query('COMMIT');return {revision:next,layout,finishes};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}
}
module.exports={SCHEMA,STARTER,FINISHES,DEFAULT_FINISHES,defaults,cleanLayout,cleanFinishes,reconcile,read,save,claim,validHouseId};
), owner_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE, revision integer NOT NULL DEFAULT 1 CHECK(revision>0), layout jsonb NOT NULL, finishes jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS kekip_city_houses_owner ON kekip_city_houses(owner_id)`;
function defaults(owned){const set=new Set(owned);return [...STARTER.map(r=>({...r})),...furniture.CATALOG.filter(r=>set.has(r.id)).map(r=>({id:r.id,x:0,z:0,turn:0,stored:true}))]}
function cleanLayout(rows,owned){
 if(!Array.isArray(rows)||rows.length>allIds.size)fail('Ev düzeni geçersiz.');
 const permitted=new Set([...baseIds,...owned.filter(id=>premiumIds.has(id))]),seen=new Set(),clean=[];
 for(const r of rows){if(!r||typeof r!=='object'||!allIds.has(r.id)||seen.has(r.id))fail('Mobilya kimliği geçersiz.');
  if(!permitted.has(r.id))fail('Bu mobilya hesabına ait değil.',403);
  if(Object.keys(r).some(k=>!['id','x','z','turn','stored'].includes(k)))fail('Mobilya alanı geçersiz.');
  if(!Number.isFinite(r.x)||!Number.isFinite(r.z)||r.x< -4.76||r.x>4.90||r.z< -3.76||r.z>3.92||!Number.isInteger(r.turn)||Math.abs(r.turn)>4||typeof r.stored!=='boolean')fail('Mobilya konumu geçersiz.');
  if(r.id==='shelf'&&(r.stored||r.x!==-4.61||r.z!==-1.55||r.turn!==0))fail('Duvar rafı sabit.');
  seen.add(r.id);clean.push({id:r.id,x:r.x,z:r.z,turn:((r.turn%4)+4)%4,stored:r.stored});
 }
 if(STARTER.some(r=>!seen.has(r.id)))fail('Başlangıç eşyaları eksik.');
 return [...clean,...defaults(owned).filter(r=>!seen.has(r.id))];
}
function cleanFinishes(value){if(!value||typeof value!=='object'||Object.keys(value).length!==3||Object.keys(FINISHES).some(k=>!FINISHES[k].includes(value[k])))fail('Ev kaplaması geçersiz.');return Object.fromEntries(Object.keys(FINISHES).map(k=>[k,value[k]]))}
function reconcile(rows,owned){const allowed=new Set([...baseIds,...owned]);const valid=Array.isArray(rows)?rows.filter(r=>allowed.has(r?.id)):[];try{return cleanLayout(valid,owned)}catch{return defaults(owned)}}
async function read(db,a){const shop=await furniture.list(db,a);const q=await db.query('SELECT revision,layout,finishes FROM kekip_personal_homes WHERE account_id=$1',[a.id]);const row=q.rows[0];return {...shop,revision:row?.revision||0,layout:row?reconcile(row.layout,shop.owned):defaults(shop.owned),finishes:row?.finishes||DEFAULT_FINISHES}}
async function save(db,a,b,{reauthorize}={}){
 if(!b||b.username!==a.username||!Number.isSafeInteger(b.revision)||b.revision<0||b.revision>=2147483647)fail('Hesap veya kayıt sürümü geçersiz.',409);
 if(typeof reauthorize!=='function')fail('Oturum doğrulaması gerekli.',403);
 const c=await db.connect();try{await c.query('BEGIN');
 const lock=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[a.id]);if(!lock.rows.length)fail('Hesap erişimi kapalı.',403);
 const current=await reauthorize(c);if(current.id!==a.id||current.username!==a.username)fail('Oturum değişti.',409);
 const owned=await furniture.owned(c,a.id),layout=cleanLayout(b.layout,owned),finishes=cleanFinishes(b.finishes);
 const q=await c.query('SELECT revision FROM kekip_personal_homes WHERE account_id=$1',[a.id]);const revision=q.rows[0]?.revision||0;if(revision!==b.revision)fail('Ev başka bir oturumda değişti. Sayfayı yenile.',409);
 const next=revision+1;await c.query(`INSERT INTO kekip_personal_homes(account_id,revision,layout,finishes) VALUES($1,$2,$3::jsonb,$4::jsonb) ON CONFLICT(account_id) DO UPDATE SET revision=EXCLUDED.revision,layout=EXCLUDED.layout,finishes=EXCLUDED.finishes,updated_at=now()`,[a.id,next,JSON.stringify(layout),JSON.stringify(finishes)]);await c.query('COMMIT');return {revision:next,layout,finishes};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}
}
module.exports={SCHEMA,STARTER,FINISHES,DEFAULT_FINISHES,defaults,cleanLayout,cleanFinishes,reconcile,read,save};

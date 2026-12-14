'use strict';
const {createHash}=require('node:crypto');
const {IDS,WEEK_HOURS,price,validHouseId}=require('./city-house-leases');
const {houseName}=require('./public/party-lab/city-personal-home');
const schemaPromises=new WeakMap();
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
function schema(db){let p=schemaPromises.get(db);if(!p){p=db.query(`CREATE TABLE IF NOT EXISTS kekip_city_house_admin_log (
 id bigserial PRIMARY KEY, house_id text NOT NULL, actor_name text NOT NULL, tenant_name text NOT NULL,
 operation text NOT NULL CHECK(operation IN ('extend','end')), reason text NOT NULL,
 previous_end timestamptz NOT NULL, new_end timestamptz, created_at timestamptz NOT NULL DEFAULT now())`).catch(e=>{schemaPromises.delete(db);throw e;});schemaPromises.set(db,p);}return p;}
const stateKey=r=>createHash('sha256').update(JSON.stringify([r.house_id,r.tenant_id,r.lease_id,r.end_version])).digest('hex');
const fields="l.house_id,l.tenant_id,l.lease_id,l.starts_at,l.ends_at,l.ends_at::text AS end_version,u.username,(l.tenant_id IS NOT NULL AND l.ends_at>clock_timestamp()) AS active";
async function snapshot(db){
 await schema(db);const c=await db.connect();
 try{await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 const clock=(await c.query('SELECT clock_timestamp() AS server_now')).rows[0].server_now;
 const rows=(await c.query(`SELECT ${fields}, (SELECT count(*)::int FROM kekip_city_house_archive a WHERE a.house_id=l.house_id) AS archive_count, EXISTS(SELECT 1 FROM kekip_city_house_archive a WHERE a.house_id=l.house_id AND a.account_id=l.tenant_id) AS tenant_archived FROM kekip_city_house_leases l LEFT JOIN kekip_football_accounts u ON u.id=l.tenant_id WHERE l.house_id=ANY($1::text[])`,[IDS])).rows;
 const income=(await c.query("SELECT count(*)::int AS payments,COALESCE(-sum(amount),0)::text AS kc FROM kekip_coin_ledger WHERE source_kind='home_rent' AND amount<0 AND created_at>=now()-interval '7 days'")).rows[0];
 const recent=(await c.query("SELECT u.username,split_part(k.source_id,':',2) AS house_id,split_part(k.source_id,':',1) AS operation,-k.amount AS kc,k.created_at FROM kekip_coin_ledger k JOIN kekip_football_accounts u ON u.id=k.account_id WHERE k.source_kind='home_rent' AND k.amount<0 ORDER BY k.created_at DESC,k.id DESC LIMIT 40")).rows;
 const log=(await c.query('SELECT house_id,actor_name,tenant_name,operation,reason,previous_end,new_end,created_at FROM kekip_city_house_admin_log ORDER BY id DESC LIMIT 40')).rows;
 await c.query('COMMIT');
 const houses=rows.sort((a,b)=>IDS.indexOf(a.house_id)-IDS.indexOf(b.house_id)).map(r=>({houseId:r.house_id,name:houseName(r.house_id),active:!!r.active,tenant:r.active?r.username:null,startsAt:r.active?r.starts_at:null,endsAt:r.active?r.ends_at:null,archiveCount:r.archive_count,tenantArchived:!!r.active&&r.tenant_archived,version:r.active?stateKey(r):null}));
 return {serverNow:clock,weeklyPrice:price(),durationHours:WEEK_HOURS,houses,income,recent,log};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
}
async function admin(db,actor,action,b,{reauthorize,onLeaseEnded}={}){
 if(action==='admin-city-house-list')return snapshot(db);
 if(!['admin-city-house-extend','admin-city-house-end'].includes(action))fail('İşlem bulunamadı.',404);
 if(!validHouseId(b.houseId)||typeof b.version!=='string'||!/^[a-f0-9]{64}$/.test(b.version))fail('Tapu bilgisi geçersiz.');
 const reason=typeof b.reason==='string'?b.reason.trim().replace(/\s+/g,' '):'';
 if(reason.length<5||reason.length>200||/[\u0000-\u001f\u007f-\u009f]/.test(reason))fail('5–200 karakterlik gerekçe gerekli.');
 const extend=action==='admin-city-house-extend';
 if(extend&&![24,168].includes(b.hours))fail('Geçersiz uzatma süresi.');
 if(typeof reauthorize!=='function')fail('Yönetici doğrulaması gerekli.',403);
 await schema(db);const c=await db.connect();
 try{await c.query('BEGIN');
 const current=await reauthorize(c);if(current.id!==actor.id)fail('Yönetici oturumu değişti.',403);
 const q=await c.query(`SELECT ${fields} FROM kekip_city_house_leases l LEFT JOIN kekip_football_accounts u ON u.id=l.tenant_id WHERE l.house_id=$1 FOR UPDATE OF l`,[b.houseId]);const row=q.rows[0];
 if(!row?.active||stateKey(row)!==b.version)fail('Kiralama değişti veya bitti. Listeyi yenile.',409);
 const updated=extend?await c.query("UPDATE kekip_city_house_leases SET ends_at=ends_at+$2::int*interval '1 hour' WHERE house_id=$1 AND tenant_id IS NOT NULL AND ends_at>clock_timestamp() RETURNING ends_at",[b.houseId,b.hours]):await c.query("UPDATE kekip_city_house_leases SET tenant_id=NULL,lease_id=NULL,starts_at=NULL,ends_at=NULL WHERE house_id=$1 AND tenant_id IS NOT NULL AND ends_at>clock_timestamp() RETURNING ends_at",[b.houseId]);
 if(!updated.rows.length)fail('Kiralama sona erdi. Listeyi yenile.',409);
 const newEnd=updated.rows[0].ends_at;
 await c.query('INSERT INTO kekip_city_house_admin_log(house_id,actor_name,tenant_name,operation,reason,previous_end,new_end) VALUES($1,$2,$3,$4,$5,$6,$7)',[b.houseId,actor.username,row.username,extend?'extend':'end',reason,row.ends_at,newEnd]);
 await c.query('INSERT INTO kekip_admin_audit(username,action) VALUES($1,$2)',[row.username,action]);
 await c.query('COMMIT');
 // Live delivery is best effort; a committed lease change must never be retried as a failed write.
 if(!extend){try{onLeaseEnded?.(b.houseId,row.lease_id);}catch(e){console.warn('City lease live revoke:',e.message);}}
 return {ok:true,houseId:b.houseId,endsAt:newEnd};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
}
module.exports={admin,snapshot};

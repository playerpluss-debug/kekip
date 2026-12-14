'use strict';
const {randomUUID}=require('node:crypto');
const schemas=new WeakMap(),DURATIONS=new Set([15,30,60,120]),DELAYS=new Set([0,15,30,60]);
const LOCATIONS=new Set(['KEKIP Meydanı','Gölet','Sahil','Oyun Merkezi','Kafe']);
function fail(message,status=400){throw Object.assign(Error(message),{status});}
function ensure(db){let p=schemas.get(db);if(!p){p=db.query(`CREATE TABLE IF NOT EXISTS kekip_city_event_current (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), id text NOT NULL, title text NOT NULL,
 description text NOT NULL, location text NOT NULL, duration_minutes int NOT NULL,
 starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL, cancelled_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now())`).catch(e=>{schemas.delete(db);throw e;});schemas.set(db,p);}return p;}
const columns="id,title,description,location,duration_minutes,starts_at,ends_at,CASE WHEN cancelled_at IS NOT NULL THEN 'cancelled' WHEN ends_at<=now() THEN 'ended' WHEN starts_at>now() THEN 'scheduled' ELSE 'active' END AS status";
async function read(db,{admin=false}={}){
 await ensure(db);
 const q=await db.query('SELECT '+columns+' FROM kekip_city_event_current WHERE singleton=true');
 const clock=await db.query('SELECT now() AS server_time');
 const event=q.rows[0]||null;
 return {event:admin||['scheduled','active'].includes(event?.status)?event:null,serverTime:clock.rows[0].server_time};
}
function clean(value,max){if(typeof value!=='string'||value.length>max*4)fail('Etkinlik metni geçersiz.');const s=value.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').replace(/\s+/g,' ').trim();if(!s||Array.from(s).length>max)fail('Etkinlik metni geçersiz.');return s;}
async function admin(db,actor,action,b){
 if(action==='admin-city-event-list')return read(db,{admin:true});
 await ensure(db);
 if(action==='admin-city-event-create'){
  const title=clean(b.title,64),description=clean(b.description,240);
  if(!LOCATIONS.has(b.location)||!DURATIONS.has(b.duration)||!DELAYS.has(b.delay))fail('Etkinlik yeri veya süre geçersiz.');
  const id=randomUUID();
  const q=await db.query(`WITH changed AS (
   INSERT INTO kekip_city_event_current(singleton,id,title,description,location,duration_minutes,starts_at,ends_at,cancelled_at)
   VALUES(true,$1,$2,$3,$4,$5,now()+$6::int*interval '1 minute',now()+($5::int+$6::int)*interval '1 minute',NULL)
   ON CONFLICT(singleton) DO UPDATE SET id=EXCLUDED.id,title=EXCLUDED.title,description=EXCLUDED.description,location=EXCLUDED.location,duration_minutes=EXCLUDED.duration_minutes,starts_at=EXCLUDED.starts_at,ends_at=EXCLUDED.ends_at,cancelled_at=NULL,created_at=now()
   WHERE kekip_city_event_current.cancelled_at IS NOT NULL OR kekip_city_event_current.ends_at<=now() RETURNING id
  ) INSERT INTO kekip_admin_audit(username,action) SELECT $7,'admin-city-event-create' FROM changed RETURNING id`,[id,title,description,b.location,b.duration,b.delay,actor.username]);
  if(!q.rows.length)fail('Önce mevcut etkinliği bitir veya iptal et.',409);
 }else if(['admin-city-event-start','admin-city-event-end'].includes(action)){
  if(typeof b.id!=='string'||!/^[a-f0-9-]{36}$/i.test(b.id))fail('Etkinlik kimliği geçersiz.');
  const start=action==='admin-city-event-start';
  const sql=start?`UPDATE kekip_city_event_current SET starts_at=now(),ends_at=now()+duration_minutes*interval '1 minute' WHERE singleton=true AND id=$1 AND cancelled_at IS NULL AND starts_at>now() RETURNING id`:
    `UPDATE kekip_city_event_current SET cancelled_at=CASE WHEN starts_at>now() THEN now() ELSE NULL END,ends_at=CASE WHEN starts_at<=now() THEN now() ELSE ends_at END WHERE singleton=true AND id=$1 AND cancelled_at IS NULL AND ends_at>now() RETURNING id`;
  const q=await db.query('WITH changed AS ('+sql+') INSERT INTO kekip_admin_audit(username,action) SELECT $2,$3 FROM changed RETURNING id',[b.id,actor.username,action]);
  if(!q.rows.length)fail('Etkinlik değişti veya sona erdi. Listeyi yenile.',409);
 }else fail('İşlem bulunamadı.',404);
 return read(db,{admin:true});
}
module.exports={read,admin};

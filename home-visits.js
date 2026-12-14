'use strict';
const crypto=require('node:crypto'),homes=require('./personal-homes'),furniture=require('./home-furniture');
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const SCHEMA=`CREATE TABLE IF NOT EXISTS kekip_home_invites (
 id text PRIMARY KEY, host_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 guest_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 status text NOT NULL CHECK(status IN ('pending','accepted','declined','revoked')),
 created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL,
 CHECK(host_id<>guest_id), UNIQUE(host_id,guest_id));
 ALTER TABLE kekip_home_invites ADD COLUMN IF NOT EXISTS house_id text;
 ALTER TABLE kekip_home_invites DROP CONSTRAINT IF EXISTS kekip_home_invites_house_id_fkey;
 ALTER TABLE kekip_home_invites ADD COLUMN IF NOT EXISTS lease_id text;
 CREATE INDEX IF NOT EXISTS kekip_home_invites_guest ON kekip_home_invites(guest_id,expires_at);
 CREATE INDEX IF NOT EXISTS kekip_home_invites_host ON kekip_home_invites(host_id,expires_at)`;
const LEASE_JOIN="LEFT JOIN kekip_city_house_leases hl ON hl.house_id=i.house_id AND hl.tenant_id=i.host_id AND hl.lease_id=i.lease_id AND hl.ends_at>clock_timestamp()";
const LEASE_OK="(i.house_id IS NULL OR hl.house_id IS NOT NULL)";
const FRIEND_JOIN="JOIN kekip_friendships f ON f.low_id=LEAST(i.host_id,i.guest_id) AND f.high_id=GREATEST(i.host_id,i.guest_id) AND f.status='accepted'";
const LIVE_JOIN="JOIN kekip_football_accounts h ON h.id=i.host_id AND h.blocked_at IS NULL JOIN kekip_football_accounts g ON g.id=i.guest_id AND g.blocked_at IS NULL";
function validId(id){return typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)}
function publicSnapshot(row,owned){return {host:row.username,revision:row.revision||0,layout:homes.reconcile(row.layout||homes.defaults(owned),owned).filter(r=>!r.stored).map(({id,x,z,turn})=>({id,x,z,turn})),finishes:homes.cleanFinishes(row.finishes||homes.DEFAULT_FINISHES),expiresAt:row.expires_at}}
async function list(db,a){const q=await db.query(`SELECT i.id,i.house_id AS "houseId",h.username AS host,g.username AS guest,i.status,i.expires_at AS "expiresAt",CASE WHEN i.host_id=$1 THEN 'outgoing' ELSE 'incoming' END AS direction FROM kekip_home_invites i ${FRIEND_JOIN} ${LIVE_JOIN} ${LEASE_JOIN} WHERE ${LEASE_OK} AND (i.host_id=$1 OR i.guest_id=$1) AND i.expires_at>now() AND i.status IN ('pending','accepted') ORDER BY i.created_at DESC LIMIT 50`,[a.id]);const f=await db.query(`SELECT u.username FROM kekip_friendships f JOIN kekip_football_accounts u ON u.id=CASE WHEN f.low_id=$1 THEN f.high_id ELSE f.low_id END WHERE (f.low_id=$1 OR f.high_id=$1) AND f.status='accepted' AND u.blocked_at IS NULL ORDER BY u.username LIMIT 100`,[a.id]);return {username:a.username,invites:q.rows,friends:f.rows.map(r=>r.username)}}
async function send(db,a,b,{reauthorize}={}){
 if(b?.username!==a.username||typeof b.friend!=='string'||!/^[a-z0-9_]{3,24}$/.test(b.friend)||b.friend===a.username)fail('Arkadaş seçimi geçersiz.');
 if(typeof reauthorize!=='function')fail('Oturum doğrulaması gerekli.',403);
 const c=await db.connect();try{await c.query('BEGIN');
 const lock=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[a.id]);if(!lock.rows.length)fail('Hesap erişimi kapalı.',403);
 const current=await reauthorize(c);if(current.id!==a.id||current.username!==a.username)fail('Oturum değişti.',409);
 const q=await c.query(`SELECT u.id FROM kekip_football_accounts u JOIN kekip_friendships f ON f.low_id=LEAST(u.id,$1) AND f.high_id=GREATEST(u.id,$1) AND f.status='accepted' WHERE u.username=$2 AND u.blocked_at IS NULL`,[a.id,b.friend]);if(!q.rows.length)fail('Yalnızca arkadaşlarını davet edebilirsin.',403);
 const guest=q.rows[0].id;
 const houseId=b.houseId??null;let leaseId=null;if(houseId!==null){if(!homes.validHouseId(houseId))fail('Ev kimliği geçersiz.');const h=await require('./city-house-leases').activeLease(c,a,houseId,b.leaseId);leaseId=h.lease_id}
 const count=await c.query("SELECT count(*) AS n FROM kekip_home_invites WHERE host_id=$1 AND status IN ('pending','accepted') AND expires_at>now()",[a.id]);if(Number(count.rows[0].n)>=10)fail('En fazla 10 etkin ev daveti olabilir.',429);
 const recent=await c.query("SELECT count(*) AS n FROM kekip_home_invites WHERE host_id=$1 AND created_at>now()-interval '1 minute'",[a.id]);if(Number(recent.rows[0].n)>=5)fail('Çok fazla davet. Biraz sonra tekrar dene.',429);
 const id=crypto.randomBytes(16).toString('hex');const result=await c.query(`INSERT INTO kekip_home_invites(id,host_id,guest_id,status,expires_at,house_id,lease_id) VALUES($1,$2,$3,'pending',now()+interval '15 minutes',$4,$5) ON CONFLICT(host_id,guest_id) DO UPDATE SET id=EXCLUDED.id,status='pending',created_at=now(),expires_at=EXCLUDED.expires_at,house_id=EXCLUDED.house_id,lease_id=EXCLUDED.lease_id WHERE kekip_home_invites.lease_id IS DISTINCT FROM EXCLUDED.lease_id OR kekip_home_invites.expires_at<=now() OR (kekip_home_invites.status IN ('declined','revoked') AND kekip_home_invites.created_at<now()-interval '1 minute') RETURNING id`,[id,a.id,guest,houseId,leaseId]);if(!result.rows.length)fail('Bu arkadaş için etkin veya yakın zamanda gönderilmiş davet var.',409);
 await c.query('COMMIT');return {ok:true,id};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}
}
async function respond(db,a,b,action){if(b?.username!==a.username||!validId(b.id)||!['accept','decline','revoke'].includes(action))fail('Davet geçersiz.');
 const host=action==='revoke',status=action==='accept'?'accepted':action==='decline'?'declined':'revoked';
 const q=await db.query(`UPDATE kekip_home_invites i SET status=$3,expires_at=CASE WHEN $3='accepted' THEN now()+interval '1 hour' ELSE i.expires_at END FROM kekip_friendships f,kekip_football_accounts h,kekip_football_accounts g WHERE i.id=$1 AND i.${host?'host_id':'guest_id'}=$2 AND i.expires_at>now() AND i.status ${host?"IN ('pending','accepted')":"='pending'"} AND f.low_id=LEAST(i.host_id,i.guest_id) AND f.high_id=GREATEST(i.host_id,i.guest_id) AND f.status='accepted' AND h.id=i.host_id AND h.blocked_at IS NULL AND g.id=i.guest_id AND g.blocked_at IS NULL AND (i.house_id IS NULL OR EXISTS(SELECT 1 FROM kekip_city_house_leases l WHERE l.house_id=i.house_id AND l.tenant_id=i.host_id AND l.lease_id=i.lease_id AND l.ends_at>clock_timestamp())) RETURNING i.id`,[b.id,a.id,status]);if(!q.rows.length)fail('Davet artık geçerli değil.',409);return {ok:true}}
async function visit(db,a,b){if(!validId(b?.id))fail('Davet geçersiz.');const q=await db.query(`SELECT h.username,i.host_id,i.house_id,i.expires_at,CASE WHEN i.house_id IS NULL THEN p.revision ELSE ch.revision END AS revision,CASE WHEN i.house_id IS NULL THEN p.layout ELSE ch.layout END AS layout,CASE WHEN i.house_id IS NULL THEN p.finishes ELSE ch.finishes END AS finishes FROM kekip_home_invites i ${FRIEND_JOIN} ${LIVE_JOIN} LEFT JOIN kekip_personal_homes p ON p.account_id=i.host_id ${LEASE_JOIN} LEFT JOIN kekip_city_house_archive ch ON ch.house_id=hl.house_id AND ch.account_id=hl.tenant_id WHERE ${LEASE_OK} AND i.id=$1 AND i.guest_id=$2 AND i.status='accepted' AND i.expires_at>now()`,[b.id,a.id]);const row=q.rows[0];if(!row)fail('Ziyaret izni sona erdi veya geçersiz.',403);
 const owned=await furniture.owned(db,row.host_id);return {...publicSnapshot(row,owned),houseId:row.house_id??null}}
module.exports={SCHEMA,validId,publicSnapshot,list,send,respond,visit};

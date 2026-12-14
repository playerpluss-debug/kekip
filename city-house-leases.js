'use strict';
const crypto=require('node:crypto'),furniture=require('./home-furniture');
const {HOUSE_IDS:IDS,houseName,validHouseId}=require('./public/party-lab/city-personal-home');
const WEEK_HOURS=168,DEFAULT_WEEKLY_PRICE_KC=250;
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
function checkId(id){if(!validHouseId(id))fail('Ev kimliği geçersiz.');return id}
function price(){const configured=process.env.KEKIP_HOME_WEEKLY_PRICE_KC;if(configured===undefined||configured.trim()==='')return DEFAULT_WEEKLY_PRICE_KC;const n=Number(configured);return Number.isSafeInteger(n)&&n>0&&n<=1000000?n:null}
const SCHEMA=`
CREATE TABLE IF NOT EXISTS kekip_city_house_leases (
 house_id text PRIMARY KEY, tenant_id text REFERENCES kekip_football_accounts(id) ON DELETE SET NULL,
 lease_id text, starts_at timestamptz, ends_at timestamptz
);
INSERT INTO kekip_city_house_leases(house_id) VALUES ${IDS.map(id=>"('"+id+"')").join(',')} ON CONFLICT DO NOTHING;
CREATE INDEX IF NOT EXISTS kekip_city_house_leases_tenant ON kekip_city_house_leases(tenant_id,ends_at);
CREATE TABLE IF NOT EXISTS kekip_city_house_archive (
 house_id text NOT NULL REFERENCES kekip_city_house_leases(house_id),
 account_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 revision integer NOT NULL DEFAULT 0 CHECK(revision>=0),
 layout jsonb NOT NULL, finishes jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(house_id,account_id)
);
INSERT INTO kekip_city_house_archive(house_id,account_id,revision,layout,finishes,updated_at)
 SELECT house_id,owner_id,revision,layout,finishes,updated_at FROM kekip_city_houses
 WHERE house_id IN ('house1','house2','house3','house4','house5','house6','house7','house8')
 ON CONFLICT DO NOTHING;
`;
const paidDuringLease=`COALESCE((SELECT -sum(k.amount) FROM kekip_coin_ledger k WHERE k.account_id=l.tenant_id AND k.source_kind='home_rent' AND k.amount<0 AND split_part(k.source_id,':',2)=l.house_id AND k.id>=(SELECT max(initial_charge.id) FROM kekip_coin_ledger initial_charge WHERE initial_charge.account_id=l.tenant_id AND initial_charge.source_kind='home_rent' AND initial_charge.amount<0 AND split_part(initial_charge.source_id,':',1)='rent' AND split_part(initial_charge.source_id,':',2)=l.house_id)),0)`;
const description='Şehirde kendine ait yaşam alanını dekore et, arkadaşlarını davet et. Süren bittiğinde düzenin arşivde saklanır.';
async function list(db,a){const q=await db.query(`SELECT l.house_id,l.tenant_id,l.lease_id,l.ends_at,clock_timestamp() AS server_now,u.username,CASE WHEN l.tenant_id=$1 AND l.ends_at>clock_timestamp() THEN floor((${paidDuringLease})/2) ELSE 0 END AS refund_kc, (l.tenant_id IS NOT NULL AND l.ends_at>clock_timestamp()) AS active, EXISTS(SELECT 1 FROM kekip_city_house_archive r WHERE r.house_id=l.house_id AND r.account_id=$1) AS archived FROM kekip_city_house_leases l LEFT JOIN kekip_football_accounts u ON u.id=l.tenant_id ORDER BY l.house_id`,[a.id]);
 const bal=await db.query('SELECT COALESCE(sum(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1',[a.id]);
 return {serverNow:q.rows[0]?.server_now||new Date(),price:price(),durationHours:WEEK_HOURS,balance:Number(bal.rows[0].balance),houses:q.rows.filter(r=>validHouseId(r.house_id)).sort((x,y)=>IDS.indexOf(x.house_id)-IDS.indexOf(y.house_id)).map(r=>({houseId:r.house_id,name:houseName(r.house_id),description,available:!r.active,isMine:!!r.active&&r.tenant_id===a.id,owner:r.active?r.username:null,endsAt:r.active?r.ends_at:null,leaseId:r.active&&r.tenant_id===a.id?r.lease_id:null,refundKC:r.active&&r.tenant_id===a.id?Number(r.refund_kc)||0:null,archived:r.archived}))}}
async function read(db,a,id){checkId(id);const q=await db.query(`SELECT l.tenant_id,l.lease_id,l.ends_at,clock_timestamp() AS server_now,(l.tenant_id IS NOT NULL AND l.ends_at>clock_timestamp()) AS active,r.revision,r.layout,r.finishes FROM kekip_city_house_leases l LEFT JOIN kekip_city_house_archive r ON r.house_id=l.house_id AND r.account_id=l.tenant_id WHERE l.house_id=$1`,[id]);const row=q.rows[0];if(!row?.active)return {houseId:id,unclaimed:true};if(row.tenant_id!==a.id)fail('Bu ev başka bir oyuncuya kiralanmış.',403);
 const homes=require('./personal-homes'),shop=await furniture.list(db,a);
 return {...shop,houseId:id,leaseId:row.lease_id,endsAt:row.ends_at,serverNow:row.server_now,canEdit:true,revision:row.revision??0,layout:row.layout?homes.reconcile(row.layout,shop.owned):homes.defaults(shop.owned),finishes:row.finishes||homes.DEFAULT_FINISHES}}
async function transaction(db,a,reauthorize,fn){if(typeof reauthorize!=='function')fail('Oturum doğrulaması gerekli.',403);const c=await db.connect();try{await c.query('BEGIN');const l=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[a.id]);if(!l.rows.length)fail('Hesap erişimi kapalı.',403);const current=await reauthorize(c);if(current.id!==a.id)fail('Oturum değişti.',409);const result=await fn(c);await c.query('COMMIT');return result}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}}
async function lockedLease(c,id){const q=await c.query('SELECT house_id,tenant_id,lease_id,starts_at,ends_at,(tenant_id IS NOT NULL AND ends_at>clock_timestamp()) AS active FROM kekip_city_house_leases WHERE house_id=$1 FOR UPDATE',[id]);if(!q.rows.length)fail('Ev bulunamadı.',404);return q.rows[0]}
async function activeLease(c,a,id,token){const r=await lockedLease(c,id);if(!r.active||r.tenant_id!==a.id||r.lease_id!==token)fail('Kiralama süren veya ev yetkin sona erdi.',403);return r}
async function rent(db,a,b,{reauthorize,extend=false}={}){const id=checkId(b?.houseId),cost=price();if(cost===null)fail('Haftalık kiralama henüz açılmadı.',409);if(b.expectedPrice!==cost)fail('Kiralama fiyatı değişti.',409);
 if(typeof b.requestId!=='string'||!/^[a-f0-9]{32}$/.test(b.requestId))fail('İşlem kimliği geçersiz.');
 return transaction(db,a,reauthorize,async c=>{
 const source= (extend?'extend:':'rent:')+id+':'+b.requestId;
 const prior=await c.query('SELECT 1 FROM kekip_coin_ledger WHERE account_id=$1 AND source_kind=$2 AND source_id=$3',[a.id,'home_rent',source]);
 if(prior.rows.length)return {ok:true,alreadyPaid:true};
 const row=await lockedLease(c,id);
 if(extend){if(!row.active||row.tenant_id!==a.id||row.lease_id!==b.leaseId)fail('Aktif kiralama bulunamadı.',403)}
 else{if(row.active)fail('Bu ev şu anda kiralanmış.',409);const other=await c.query('SELECT 1 FROM kekip_city_house_leases WHERE tenant_id=$1 AND ends_at>clock_timestamp() LIMIT 1',[a.id]);if(other.rows.length)fail('Aynı anda yalnızca bir ev kiralayabilirsin.',409)}
 const bal=await c.query('SELECT COALESCE(sum(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1',[a.id]);if(Number(bal.rows[0].balance)<cost)fail('Yeterli KC yok.',409);
 let result;
 if(extend){result=await c.query("UPDATE kekip_city_house_leases SET ends_at=ends_at+interval '168 hours' WHERE house_id=$1 AND lease_id=$2 AND ends_at>clock_timestamp() RETURNING lease_id,ends_at",[id,row.lease_id]);if(!result.rows.length)fail('Kiralama süren sona erdi.',409)}
 else{const token=crypto.randomBytes(16).toString('hex');result=await c.query("UPDATE kekip_city_house_leases SET tenant_id=$2,lease_id=$3,starts_at=clock_timestamp(),ends_at=clock_timestamp()+interval '168 hours' WHERE house_id=$1 RETURNING lease_id,ends_at",[id,a.id,token]);
 const homes=require('./personal-homes'),owned=await furniture.owned(c,a.id);await c.query('INSERT INTO kekip_city_house_archive(house_id,account_id,layout,finishes) VALUES($1,$2,$3::jsonb,$4::jsonb) ON CONFLICT DO NOTHING',[id,a.id,JSON.stringify(homes.defaults(owned)),JSON.stringify(homes.DEFAULT_FINISHES)]);}
 await c.query('INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,$2,$3,$4,$5)',[a.id,'home_rent',source,houseName(id)+(extend?' · Kira uzatma':' · 7 günlük kira'),-cost]);
 return {ok:true,houseId:id,leaseId:result.rows[0].lease_id,endsAt:result.rows[0].ends_at,balance:Number(bal.rows[0].balance)-cost};
 })}
async function release(db,a,b,{reauthorize}={}){
 const id=checkId(b?.houseId),token=b?.leaseId;
 if(typeof token!=='string'||!/^[a-f0-9]{32}$/.test(token))fail('Kiralama kimliği geçersiz.');
 return transaction(db,a,reauthorize,async c=>{
  const source='release:'+id+':'+token;
  const prior=await c.query("SELECT amount FROM kekip_coin_ledger WHERE account_id=$1 AND source_kind='home_rent_refund' AND source_id=$2",[a.id,source]);
  if(prior.rows.length)return {ok:true,alreadyReleased:true,houseId:id,leaseId:token,refundKC:Number(prior.rows[0].amount)};
  const row=await activeLease(c,a,id,token);
  const paid=await c.query("SELECT COALESCE(-sum(amount),0) AS paid FROM kekip_coin_ledger WHERE account_id=$1 AND source_kind='home_rent' AND amount<0 AND split_part(source_id,':',2)=$2 AND id>=(SELECT max(initial_charge.id) FROM kekip_coin_ledger initial_charge WHERE initial_charge.account_id=$1 AND initial_charge.source_kind='home_rent' AND initial_charge.amount<0 AND split_part(initial_charge.source_id,':',1)='rent' AND split_part(initial_charge.source_id,':',2)=$2)",[a.id,id]);
  const refundKC=Math.floor(Number(paid.rows[0].paid)/2);
  if(!Number.isSafeInteger(refundKC)||refundKC<0)fail('İade tutarı doğrulanamadı.',409);
  if(b.expectedRefund!==undefined&&b.expectedRefund!==refundKC)fail('İade tutarı değişti. Tekrar kontrol et.',409);
  await c.query('UPDATE kekip_city_house_leases SET tenant_id=NULL,lease_id=NULL,starts_at=NULL,ends_at=NULL WHERE house_id=$1',[id]);
  if(refundKC>0)await c.query('INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,$2,$3,$4,$5)',[a.id,'home_rent_refund',source,houseName(id)+' · Kira iptali iadesi',refundKC]);
  const balance=await c.query('SELECT COALESCE(sum(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1',[a.id]);
  return {ok:true,houseId:id,leaseId:token,refundKC,balance:Number(balance.rows[0].balance)};
 });
}
async function save(db,a,b,{reauthorize}={}){const id=checkId(b?.houseId);if(b.username!==a.username||!Number.isSafeInteger(b.revision)||b.revision<0||b.revision>=2147483647)fail('Kayıt sürümü geçersiz.',409);
 return transaction(db,a,reauthorize,async c=>{await activeLease(c,a,id,b.leaseId);const homes=require('./personal-homes'),owned=await furniture.owned(c,a.id),layout=homes.cleanLayout(b.layout,owned),finishes=homes.cleanFinishes(b.finishes);
 const q=await c.query('SELECT revision FROM kekip_city_house_archive WHERE house_id=$1 AND account_id=$2 FOR UPDATE',[id,a.id]);if((q.rows[0]?.revision??0)!==b.revision)fail('Ev başka bir oturumda değişti.',409);
 const next=b.revision+1;await c.query('INSERT INTO kekip_city_house_archive(house_id,account_id,revision,layout,finishes) VALUES($1,$2,$3,$4::jsonb,$5::jsonb) ON CONFLICT(house_id,account_id) DO UPDATE SET revision=EXCLUDED.revision,layout=EXCLUDED.layout,finishes=EXCLUDED.finishes,updated_at=now()',[id,a.id,next,JSON.stringify(layout),JSON.stringify(finishes)]);return {houseId:id,revision:next,layout,finishes};
 })}
module.exports={SCHEMA,IDS,WEEK_HOURS,DEFAULT_WEEKLY_PRICE_KC,validHouseId,price,list,read,rent,release,save,activeLease};

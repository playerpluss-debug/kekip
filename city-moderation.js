'use strict';
const {randomUUID}=require('node:crypto');
const schemaPromises=new WeakMap();
const DURATIONS=new Set([10,60,1440]);
const HISTORY_TTL=10*60*1000,HISTORY_LIMIT=100;
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
function ensureSchema(db){
 let p=schemaPromises.get(db);if(!p){p=db.query(`CREATE TABLE IF NOT EXISTS kekip_city_chat_mutes (
 account_id text PRIMARY KEY REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 until_at timestamptz NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`).catch(e=>{schemaPromises.delete(db);throw e;});schemaPromises.set(db,p);}return p;
}
function createCityModeration(accounts,{now=Date.now,id=randomUUID}={}){
 const records=new Map();let lastAnnouncement=-Infinity;const warningCooldown=new Map();
 function prune(){const t=now();for(const [key,v] of records)if(t-v.createdAt>=HISTORY_TTL)records.delete(key);while(records.size>HISTORY_LIMIT)records.delete(records.keys().next().value);}
 async function muted(account){
  const db=await accounts.database();await ensureSchema(db);
  const q=await db.query('SELECT 1 FROM kekip_city_chat_mutes WHERE account_id=$1 AND until_at>now()',[account]);return q.rows.length>0;
 }
 function record(event,session,recipients){
  if(session.scope!=='public'||event.kind!=='message'||!['nearby','general'].includes(event.channel))return null;
  const key=id();records.set(key,{id:key,username:session.name,channel:event.channel,scene:event.scene,text:event.text,createdAt:now(),recipients:[...recipients]});prune();return key;
 }
 async function target(db,username,actor){
  if(typeof username!=='string'||!/^[a-z0-9_]{3,24}$/.test(username))fail('Kullanıcı adı geçersiz.');
  const q=await db.query('SELECT id,username FROM kekip_football_accounts WHERE username=$1',[username]);const user=q.rows[0];if(!user)fail('Üye bulunamadı.',404);
  if(user.id===actor.id||accounts.adminAccessStatus(user).isAdmin)fail('Yönetici hesaplarına bu işlem uygulanamaz.',403);return user;
 }
 async function admin(db,actor,action,b,city){
  if(!city)fail('City sunucusu devre dışı.',503);
  if(action==='admin-city-list'){
   await ensureSchema(db);prune();
   const q=await db.query('SELECT a.username,m.until_at FROM kekip_city_chat_mutes m JOIN kekip_football_accounts a ON a.id=m.account_id WHERE m.until_at>now() ORDER BY m.until_at LIMIT 500');
   return {players:city.moderationPlayers(),messages:[...records.values()].reverse().map(({recipients,...v})=>v),mutes:q.rows,retentionMinutes:10,instanceOnly:true};
  }
  if(action==='admin-city-delete'){
   prune();const key=typeof b.id==='string'?b.id:'';const msg=records.get(key);if(!msg)fail('Mesaj bulunamadı veya süresi doldu.',404);
   await db.query("INSERT INTO kekip_admin_audit(username,action) VALUES($1,'admin-city-delete')",[msg.username]);
   records.delete(key);city.moderationRemove(key,msg.recipients);return {ok:true};
  }
  if(action==='admin-city-announce'||action==='admin-city-warn'){
   const text=typeof b.text==='string'?b.text.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').replace(/\s+/g,' ').trim():'';
   if(!text||Array.from(text).length>240||typeof b.text!=='string'||b.text.length>960)fail('Bildirim 1–240 karakter olmalı.');
   const t=now(),announcement=action==='admin-city-announce';
   if(announcement){
    if(t-lastAnnouncement<15000)fail('Yeni duyuru için 15 saniye bekle.',429);
    if(!city.moderationPlayers().length)fail('Açık şehirde çevrimiçi oyuncu yok.',409);
    lastAnnouncement=t;
    await db.query("INSERT INTO kekip_admin_audit(username,action) VALUES($1,'admin-city-announce')",[actor.username]);
    const delivered=city.moderationNotice({kind:'announcement',text});if(!delivered)fail('Duyuru gönderilecek oyuncu kalmadı.',409);return {ok:true,delivered};
   }
   const user=await target(db,b.username,actor);
   if(!city.moderationPlayers().some(p=>p.username===user.username))fail('Oyuncu açık şehirde çevrimiçi değil.',404);
   for(const [key,until] of warningCooldown)if(until<=t)warningCooldown.delete(key);
   if((warningCooldown.get(user.id)||0)>t)fail('Bu oyuncuya yeni uyarı için 15 saniye bekle.',429);
   warningCooldown.set(user.id,t+15000);
   await db.query("INSERT INTO kekip_admin_audit(username,action) VALUES($1,'admin-city-warn')",[user.username]);
   const delivered=city.moderationNotice({kind:'warning',text},user.id);if(!delivered)fail('Oyuncu artık çevrimiçi değil.',404);return {ok:true,delivered};
  }
  if(!['admin-city-mute','admin-city-unmute','admin-city-kick'].includes(action))fail('İşlem bulunamadı.',404);
  const user=await target(db,b.username,actor);
  if(action==='admin-city-kick'){
   if(!city.moderationPlayers().some(p=>p.username===user.username))fail('Oyuncu açık şehirde çevrimiçi değil.',404);
   await db.query("INSERT INTO kekip_admin_audit(username,action) VALUES($1,'admin-city-kick')",[user.username]);city.moderationKick(user.id);return {ok:true};
  }
  await ensureSchema(db);
  if(action==='admin-city-mute'){
   if(!DURATIONS.has(b.minutes))fail('Susturma süresi geçersiz.');
   await db.query(`WITH changed AS (INSERT INTO kekip_city_chat_mutes(account_id,until_at) VALUES($1,now()+$3::int*interval '1 minute') ON CONFLICT(account_id) DO UPDATE SET until_at=EXCLUDED.until_at,updated_at=now() RETURNING account_id) INSERT INTO kekip_admin_audit(username,action) SELECT $2,'admin-city-mute' FROM changed`,[user.id,user.username,b.minutes]);
  }else await db.query(`WITH changed AS (DELETE FROM kekip_city_chat_mutes WHERE account_id=$1 RETURNING account_id) INSERT INTO kekip_admin_audit(username,action) SELECT $2,'admin-city-unmute' FROM changed`,[user.id,user.username]);
  return {ok:true};
 }
 return {muted,record,admin};
}
module.exports={createCityModeration};

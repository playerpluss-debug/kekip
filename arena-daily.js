'use strict';
const {gameOptions}=require('./arena-games');
const rewards=[{difficulty:'Kolay',target:1,xp:10,coins:5},{difficulty:'Orta',target:2,xp:15,coins:8},{difficulty:'Zor',target:3,xp:20,coins:12}];
function definitions(day){
 const n=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
 return rewards.map((r,i)=>{
  const game=gameOptions[((n+i*3)%gameOptions.length+gameOptions.length)%gameOptions.length];
  return {...r,id:'arena_daily_'+i,game:game.id,title:game.title,description:game.title+' oyununda '+r.target+' başarılı tur tamamla.'};
 });
}
function progress(day,rows,claimed){
 const counts=new Map();
 for(const {result:r} of rows){
  if(r.forfeit===true||!(r.complete===true||r.finished===true)||!Array.isArray(r.modeRounds))continue;
  for(const round of r.modeRounds)if(round.kind==='hit')counts.set(round.game,(counts.get(round.game)||0)+1);
 }
 return definitions(day).map(def=>{const current=Math.min(def.target,counts.get(def.game)||0);return {...def,current,complete:current===def.target,claimed:claimed.includes(def.id)};});
}
async function list(db,a){
 const clock=(await db.query("SELECT now() AS server_time, to_char(now() AT TIME ZONE 'Europe/Istanbul','YYYY-MM-DD') AS day, date_trunc('day',now() AT TIME ZONE 'Europe/Istanbul') AT TIME ZONE 'Europe/Istanbul' AS starts_at, (date_trunc('day',now() AT TIME ZONE 'Europe/Istanbul')+interval '1 day') AT TIME ZONE 'Europe/Istanbul' AS ends_at")).rows[0];
 const rows=(await db.query("SELECT result FROM kekip_game_results WHERE account_id=$1 AND game='arena' AND created_at >= $2 AND created_at < $3 AND created_at<=now()",[a.id,clock.starts_at,clock.ends_at])).rows;
 const claims=(await db.query("SELECT mission_id FROM kekip_mission_claims WHERE account_id=$1 AND period_start=$2::date AND mission_id IN ('arena_daily_0','arena_daily_1','arena_daily_2')",[a.id,clock.day])).rows;
 return {username:a.username,periodStart:clock.day,endsAt:clock.ends_at,serverTime:clock.server_time,missions:progress(clock.day,rows,claims.map(c=>c.mission_id))};
}
async function claim(db,a,b,fail){
 if(b.username!==a.username||typeof b.periodStart!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(b.periodStart)||!['arena_daily_0','arena_daily_1','arena_daily_2'].includes(b.id))fail('Görev geçersiz veya hesap değişti.',409);
 const c=await db.connect();
 try{
  await c.query('BEGIN');
  const data=await list(c,a),m=data.missions.find(x=>x.id===b.id);
  if(data.periodStart!==b.periodStart||!m.complete||m.claimed)fail('Görev tamamlanmadı, ödül alındı veya gün değişti.',409);
  const inserted=await c.query("INSERT INTO kekip_mission_claims(account_id,mission_id,period_start,xp) VALUES($1,$2,$3::date,$4) ON CONFLICT DO NOTHING RETURNING xp",[a.id,m.id,data.periodStart,m.xp]);
  if(!inserted.rows.length)fail('Ödül zaten alındı.',409);
  await c.query("INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,'mission',$2,$3,$4) ON CONFLICT(account_id,source_kind,source_id) DO NOTHING",[a.id,JSON.stringify([m.id,data.periodStart]),'Arena · '+m.title,m.coins]);
  await c.query('COMMIT');return {ok:true,xp:m.xp,coins:m.coins};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
}
module.exports={definitions,progress,list,claim};

'use strict';
const {ensureFishingSchema}=require('./city-fishing-book');
const {ensureInventorySchema}=require('./city-inventory');
const {ensureProductionSchema}=require('./city-production');
const {DAILY_CAP}=require('./city-fish-sales');
const kinds=Object.freeze(['city_fish_sale','city_fillet_sale','city_fish_purchase','city_fish_slice','city_grocery_buy']);
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
async function snapshot(db,body={}){
 const days=body.days??7,username=body.username??'';
 if(![1,7,30].includes(days)||typeof username!=='string'||(username!==''&&!/^[a-z0-9_]{3,24}$/.test(username)))fail('Geçersiz denetim filtresi.');
 await ensureFishingSchema(db);await ensureInventorySchema(db);await ensureProductionSchema(db);
 const client=await db.connect();
 try{
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  let account=null;
  if(username){const q=await client.query('SELECT id FROM kekip_football_accounts WHERE username=$1',[username]);if(!q.rows.length)fail('Üye bulunamadı.',404);account=q.rows[0].id;}
  const clock=(await client.query("SELECT now() AS until_at, ((date_trunc('day',now() AT TIME ZONE 'Europe/Istanbul')-($1::int-1)*interval '1 day') AT TIME ZONE 'Europe/Istanbul') AS since_at",[days])).rows[0];
  const args=[clock.since_at,clock.until_at,account],filter="created_at >= $1 AND created_at <= $2 AND ($3::text IS NULL OR account_id=$3)";
  const catches=(await client.query(`SELECT count(*)::int AS caught,count(DISTINCT account_id)::int AS anglers,count(*) FILTER (WHERE habitat='pond')::int AS pond,count(*) FILTER (WHERE habitat='sea')::int AS sea FROM kekip_city_fish_catches WHERE caught_at >= $1 AND caught_at <= $2 AND ($3::text IS NULL OR account_id=$3)`,args)).rows[0];
  const rarity=(await client.query(`SELECT rarity,count(*)::int AS count FROM kekip_city_fish_catches WHERE caught_at >= $1 AND caught_at <= $2 AND ($3::text IS NULL OR account_id=$3) GROUP BY rarity ORDER BY rarity`,args)).rows;
  const flows=(await client.query(`SELECT source_kind,count(*)::int AS count,coalesce(sum(amount),0)::text AS kc FROM kekip_coin_ledger WHERE ${filter} AND source_kind=ANY($4::text[]) GROUP BY source_kind`,[...args,kinds])).rows;
  const production=(await client.query(`SELECT operation,count(*)::int AS count FROM kekip_city_production_receipts WHERE ${filter} AND operation IN ('fish_slice','meal_cook','grocery_buy') GROUP BY operation`,args)).rows;
  const inventory=(await client.query("SELECT category,coalesce(sum(quantity),0)::text AS quantity FROM kekip_city_inventory WHERE quantity>0 AND category IN ('fish','processed_fish','meal') AND ($1::text IS NULL OR account_id=$1) GROUP BY category",[account])).rows;
  const recent=(await client.query(`SELECT a.username,l.source_kind,l.label,l.amount,l.created_at FROM kekip_coin_ledger l JOIN kekip_football_accounts a ON a.id=l.account_id WHERE l.created_at >= $1 AND l.created_at <= $2 AND ($3::text IS NULL OR l.account_id=$3) AND l.source_kind=ANY($4::text[]) ORDER BY l.created_at DESC,l.id DESC LIMIT 50`,[...args,kinds])).rows;
  const leaders=(await client.query(`SELECT a.username,count(*)::int AS sales,sum(l.amount)::text AS kc FROM kekip_coin_ledger l JOIN kekip_football_accounts a ON a.id=l.account_id WHERE l.created_at >= $1 AND l.created_at <= $2 AND ($3::text IS NULL OR l.account_id=$3) AND l.source_kind IN ('city_fish_sale','city_fillet_sale') GROUP BY a.username ORDER BY sum(l.amount) DESC,a.username LIMIT 20`,args)).rows;
  const review=(await client.query(`SELECT a.username,(l.created_at AT TIME ZONE 'Europe/Istanbul')::date::text AS day,sum(l.amount)::text AS kc FROM kekip_coin_ledger l JOIN kekip_football_accounts a ON a.id=l.account_id WHERE l.created_at >= $1 AND l.created_at <= $2 AND ($3::text IS NULL OR l.account_id=$3) AND l.source_kind IN ('city_fish_sale','city_fillet_sale') GROUP BY a.username,(l.created_at AT TIME ZONE 'Europe/Istanbul')::date HAVING sum(l.amount)>$4 ORDER BY sum(l.amount) DESC LIMIT 30`,[...args,DAILY_CAP])).rows;
  await client.query('COMMIT');
  return {days,username,since:clock.since_at,until:clock.until_at,dailyCap:DAILY_CAP,catches,rarity,flows,production,inventory,recent,leaders,review};
 }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}finally{client.release();}
}
module.exports={snapshot,kinds};

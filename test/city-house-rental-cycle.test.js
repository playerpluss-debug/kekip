'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),leases=require('../city-house-leases'),homes=require('../personal-homes');
function database(){
 const rows=new Map(leases.IDS.map(id=>[id,{house_id:id,tenant_id:null,lease_id:null,ends_at:0}])),archive=new Map(),ledger=new Map(),balances=new Map([['a',1000],['b',1000]]);let now=1700000000000;
 const key=(h,a)=>h+'|'+a;
 async function query(sql,args=[]){
 const [a,b,c,d,e]=args;
 if(['BEGIN','COMMIT','ROLLBACK'].includes(sql))return {rows:[]};
 if(sql.includes('FROM kekip_football_accounts'))return {rows:[{id:a}]};
 if(sql.includes('source_id FROM kekip_coin_ledger'))return {rows:[]};
 if(sql.includes('SELECT amount FROM kekip_coin_ledger'))return {rows:ledger.has(a+'|'+b)?[{amount:ledger.get(a+'|'+b)}]:[]};
 if(sql.includes('AS paid FROM kekip_coin_ledger')){const items=[...ledger].filter(([k,v])=>k.startsWith(a+'|')&&k.split(':')[1]===b&&v<0);const start=items.findLastIndex(([k])=>k.startsWith(a+'|rent:'));return {rows:[{paid:start<0?0:items.slice(start).reduce((sum,[,v])=>sum-v,0)}]};}
 if(sql.includes('SELECT 1 FROM kekip_coin_ledger'))return {rows:ledger.has(a+'|'+c)?[{}]:[]};
 if(sql.includes('SELECT COALESCE(sum(amount)'))return {rows:[{balance:balances.get(a)}]};
 if(sql.includes('FROM kekip_city_house_leases WHERE house_id=$1 FOR UPDATE')){const row=rows.get(a);return {rows:[{...row,active:!!row.tenant_id&&row.ends_at>now}]}};
 if(sql.includes('WHERE tenant_id=$1 AND ends_at>clock_timestamp() LIMIT 1'))return {rows:[...rows.values()].filter(r=>r.tenant_id===a&&r.ends_at>now).slice(0,1)};
 if(sql.startsWith('UPDATE kekip_city_house_leases SET tenant_id=$2')){const row=rows.get(a);Object.assign(row,{tenant_id:b,lease_id:c,starts_at:now,ends_at:now+604800000});return {rows:[{...row}]}};
 if(sql.startsWith('UPDATE kekip_city_house_leases SET ends_at=')){const row=rows.get(a);if(row.lease_id!==b||row.ends_at<=now)return {rows:[]};row.ends_at+=604800000;return {rows:[{...row}]}};
 if(sql.startsWith('UPDATE kekip_city_house_leases SET tenant_id=NULL')){Object.assign(rows.get(a),{tenant_id:null,lease_id:null,ends_at:0});return {rows:[]}};
 if(sql.startsWith('INSERT INTO kekip_city_house_archive(house_id,account_id,layout,finishes)')){if(!archive.has(key(a,b)))archive.set(key(a,b),{revision:0,layout:JSON.parse(c),finishes:JSON.parse(d)});return {rows:[]}};
 if(sql.startsWith('INSERT INTO kekip_city_house_archive(house_id,account_id,revision')){archive.set(key(a,b),{revision:c,layout:JSON.parse(d),finishes:JSON.parse(e)});return {rows:[]}};
 if(sql.startsWith('SELECT revision FROM kekip_city_house_archive'))return {rows:archive.has(key(a,b))?[archive.get(key(a,b))]:[]};
 if(sql.startsWith('INSERT INTO kekip_coin_ledger')){ledger.set(a+'|'+c,e);balances.set(a,balances.get(a)+e);return {rows:[]}};
 if(sql.includes('LEFT JOIN kekip_city_house_archive')){const row=rows.get(a);return {rows:[{...row,...archive.get(key(a,row.tenant_id)),active:!!row.tenant_id&&row.ends_at>now,server_now:new Date(now)}]}};
 throw Error('Unhandled SQL: '+sql);
 }
 return {query,connect:async()=>({query,release(){}}),advance:ms=>{now+=ms},archive,balances};
}
test('rental cycle keeps each tenant archive and rejects duplicate or stale actions',async()=>{
 const old=process.env.KEKIP_HOME_WEEKLY_PRICE_KC;delete process.env.KEKIP_HOME_WEEKLY_PRICE_KC;
 try{
 const db=database(),a={id:'a',username:'alice'},b={id:'b',username:'bob'},auth=x=>({reauthorize:async()=>x}),id='neighborhood-east-4';
 const rent=(x,n,h=id)=>leases.rent(db,x,{houseId:h,expectedPrice:250,requestId:String(n).padStart(32,'0')},auth(x));
 assert.equal(leases.price(),250);await assert.rejects(leases.rent(db,a,{houseId:id,expectedPrice:100,requestId:'0'.repeat(32)},auth(a)),{status:409});assert.equal(db.balances.get('a'),1000);
 const first=await rent(a,1);assert.equal(db.balances.get('a'),750);await rent(a,1);assert.equal(db.balances.get('a'),750);
 await assert.rejects(rent(b,2),{status:409});assert.equal(db.balances.get('b'),1000);await assert.rejects(rent(a,3,'house2'),{status:409});
 await homes.save(db,a,{houseId:id,username:a.username,leaseId:first.leaseId,revision:0,layout:homes.defaults([]),finishes:{...homes.DEFAULT_FINISHES,wall:'sage'}},auth(a));
 db.advance(604800001);assert.deepEqual(await homes.read(db,a,{houseId:id}),{houseId:id,unclaimed:true});
 const second=await rent(b,4);assert.equal((await homes.read(db,b,{houseId:id})).finishes.wall,'lavender');
 await assert.rejects(homes.save(db,a,{houseId:id,username:a.username,leaseId:first.leaseId,revision:1,layout:homes.defaults([]),finishes:homes.DEFAULT_FINISHES},auth(a)),{status:403});
 const cancelled=await leases.release(db,b,{houseId:id,leaseId:second.leaseId,expectedRefund:125},auth(b));assert.equal(cancelled.refundKC,125);assert.equal(db.balances.get('b'),875);const duplicate=await leases.release(db,b,{houseId:id,leaseId:second.leaseId},auth(b));assert.equal(duplicate.alreadyReleased,true);assert.equal(db.balances.get('b'),875);
 const again=await rent(a,5);assert.equal((await homes.read(db,a,{houseId:id})).finishes.wall,'sage');assert.notEqual(again.leaseId,first.leaseId);
 const extended=await leases.rent(db,a,{houseId:id,leaseId:again.leaseId,expectedPrice:250,requestId:'6'.padStart(32,'0')},{...auth(a),extend:true});assert.equal(extended.endsAt-again.endsAt,604800000);assert.equal(db.balances.get('a'),250);
 db.balances.set('a',249);await assert.rejects(leases.rent(db,a,{houseId:id,leaseId:again.leaseId,expectedPrice:250,requestId:'7'.padStart(32,'0')},{...auth(a),extend:true}),{status:409});assert.equal(db.balances.get('a'),249);const final=await leases.release(db,a,{houseId:id,leaseId:again.leaseId,expectedRefund:250},auth(a));assert.equal(final.refundKC,250);assert.equal(db.balances.get('a'),499);
 }finally{if(old===undefined)delete process.env.KEKIP_HOME_WEEKLY_PRICE_KC;else process.env.KEKIP_HOME_WEEKLY_PRICE_KC=old}
});
test('weekly price defaults to 250 KC; explicit zero or invalid settings fail closed',()=>{const old=process.env.KEKIP_HOME_WEEKLY_PRICE_KC;try{delete process.env.KEKIP_HOME_WEEKLY_PRICE_KC;assert.equal(leases.price(),250);for(const value of ['0','-1','abc','12.5']){process.env.KEKIP_HOME_WEEKLY_PRICE_KC=value;assert.equal(leases.price(),null)}process.env.KEKIP_HOME_WEEKLY_PRICE_KC='250';assert.equal(leases.price(),250)}finally{if(old===undefined)delete process.env.KEKIP_HOME_WEEKLY_PRICE_KC;else process.env.KEKIP_HOME_WEEKLY_PRICE_KC=old}});

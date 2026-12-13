'use strict';
// Only runs against a disposable CI database, never a production DATABASE_URL.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),express=require('express');
const url=new URL(process.env.DATABASE_URL||'postgres://invalid');
if(process.env.KEKIP_HOME_DB_QA!=='1'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/kekip_home_qa')throw Error('Disposable home QA database required');
process.env.KEKIP_HOME_SALES_ENABLED='true';
const accounts=require('../accounts'),homes=require('../personal-homes');
(async()=>{
 const db=await accounts.database();let server;
 try{
  const ids=['qa-host','qa-guest','qa-stranger'],tokens=new Map();
  for(const id of ids){const username=id.replace('-','_'),token=crypto.randomBytes(24).toString('hex');tokens.set(id,token);
   await db.query('INSERT INTO kekip_football_accounts(id,username,password_hash) VALUES($1,$2,$3)',[id,username,'qa-not-a-real-password']);
   await db.query("INSERT INTO kekip_modular_avatars(account_id,character,appearance) VALUES($1,'gece','{}')",[id]);
   await db.query("INSERT INTO kekip_football_sessions(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[crypto.createHash('sha256').update(token).digest('hex'),id]);
  }
  await db.query("INSERT INTO kekip_friendships(low_id,high_id,requested_by,status) VALUES('qa-guest','qa-host','qa-host','accepted')");
  await db.query("INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES('qa-host','qa','seed','QA seed',300)");
  const app=express();accounts.attachAccounts(app);server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))});
  async function api(action,id,body={},status=200){const headers={'Content-Type':'application/json'};if(id)headers.Cookie='kekip_session='+tokens.get(id);const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/account/'+action,{method:'POST',headers,body:JSON.stringify(body)});const data=await res.json();assert.equal(res.status,status,action+': '+JSON.stringify(data));return data}
  const host='qa-host',guest='qa-guest',stranger='qa-stranger',username='qa_host';
  await api('home-read',null,{},401);const initial=await api('home-read',host);assert.equal(initial.balance,300);assert.equal(initial.layout.length,9);assert.equal(initial.revision,0);
  const purchase={username,id:'lav-sofa',expectedPrice:180};const results=await Promise.all([api('home-furniture-buy',host,purchase),api('home-furniture-buy',host,purchase)]);assert.equal(results.filter(x=>x.alreadyOwned).length,1);assert.ok(results.every(x=>x.balance===120));
  await api('home-furniture-buy',host,{username,id:'lav-bed',expectedPrice:240},409);
  await api('home-furniture-buy',host,{username,id:'night-plant',expectedPrice:1},409);
  const bought=await api('home-read',host);assert.deepEqual(bought.owned,['lav-sofa']);assert.equal(bought.layout.length,10);
  const layout=bought.layout.map(r=>r.id==='lav-sofa'?{...r,x:0,z:0,stored:false}:r);
  const payload={username,revision:0,layout,finishes:{...homes.DEFAULT_FINISHES,wall:'sage'}};
  await api('home-save',host,{...payload,layout:[...layout,{id:'night-bed',x:0,z:0,turn:0,stored:true}]},403);
  const saved=await api('home-save',host,payload);assert.equal(saved.revision,1);await api('home-save',host,payload,409);
  const read=await api('home-read',host);assert.equal(read.finishes.wall,'sage');assert.ok(read.layout.some(r=>r.id==='lav-sofa'&&!r.stored));
  await api('home-invite-send',host,{username,friend:'qa_stranger'},403);
  const invitation=await api('home-invite-send',host,{username,friend:'qa_guest'});
  await api('home-visit',guest,{id:invitation.id},403);await api('home-invite-accept',stranger,{username:'qa_stranger',id:invitation.id},409);
  await api('home-invite-accept',guest,{username:'qa_guest',id:invitation.id});const view=await api('home-visit',guest,{id:invitation.id});assert.equal(view.host,username);assert.equal(view.finishes.wall,'sage');assert.ok(view.layout.some(r=>r.id==='lav-sofa'));assert.equal(Object.hasOwn(view,'balance'),false);
  await api('home-save',guest,payload,409);await api('home-visit',stranger,{id:invitation.id},403);
  await api('home-invite-revoke',host,{username,id:invitation.id});await api('home-visit',guest,{id:invitation.id},403);
  const ledger=await db.query("SELECT count(*)::int AS n,sum(amount)::int AS balance FROM kekip_coin_ledger WHERE account_id='qa-host'");assert.deepEqual(ledger.rows[0],{n:2,balance:120});
  console.log('HOME POSTGRESQL QA PASS: production schema initialization, authenticated API, atomic concurrent purchase, save revisions, ownership and invitation privacy/revocation');
 }finally{if(server)await new Promise(resolve=>server.close(resolve));await db.end()}
})().catch(e=>{console.error(e);process.exitCode=1});

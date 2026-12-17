'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');

test('admin fashion snapshot is read-only, separates proposals and reports actual sale gates',async()=>{
 const admin=require('../city-fashion-admin'),key='KEKIP_CITY_FASHION_SALES_ENABLED',old=process.env[key];
 try{
  delete process.env[key];
  const d=await admin.snapshot();assert.equal(d.mode,'review-only');assert.equal(d.items.length,214);assert.equal(d.summary.fashion,162);assert.equal(d.summary.face,52);assert.equal(d.summary.free,6);assert.equal(d.summary.sellable,208);assert.equal(d.collections.length,28);assert.ok(d.items.filter(p=>p.starter).every(p=>p.priceKC===null&&!p.sellable));assert.ok(d.items.filter(p=>p.group==='fashion').every(p=>p.proposedPriceKC===null));
  const offers=await require('../city-fashion-shop').saleCatalog();for(const p of d.items){const o=offers.find(x=>x.id===p.id);assert.equal(p.priceKC,o.priceKC);assert.equal(p.sellable,require('../city-fashion-shop').canSell(o,true));}
  process.env[key]='false';const closed=await admin.snapshot();assert.equal(closed.gateEnabled,false);assert.equal(closed.summary.sellable,0);
 }finally{if(old===undefined)delete process.env[key];else process.env[key]=old;}
 const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../accounts.js'),'utf8');const handler=src.slice(src.indexOf('async function adminAction('));const auth=handler.indexOf('const actor=await requireAdmin(req,b,db);'),route=handler.indexOf("if(action==='admin-fashion-catalog')");assert.ok(auth>=0&&route>auth,'catalog handler must follow administrator authentication');
});


test('existing administrator authentication rejects missing session, non-admin and wrong key',async()=>{
 const {requireAdmin}=require('../accounts');const names=process.env.KEKIP_ADMIN_USERNAMES,key=process.env.KEKIP_ADMIN_KEY;
 const secret='qa-only-not-a-real-admin-secret-12345';process.env.KEKIP_ADMIN_USERNAMES='qa_admin';process.env.KEKIP_ADMIN_KEY=secret;
 const req=withSession=>({get:name=>name.toLowerCase()==='cookie'&&withSession?'kekip_session='+'a'.repeat(48):'',ip:'127.0.0.8'});
 const db=username=>({query:async()=>({rows:username?[{id:'qa',username}]:[]})});
 try{await assert.rejects(requireAdmin(req(false),{adminKey:secret},db('qa_admin')),e=>e.status===401);await assert.rejects(requireAdmin(req(true),{adminKey:secret},db('qa_other')),e=>e.status===403);await assert.rejects(requireAdmin(req(true),{adminKey:'wrong'},db('qa_admin')),e=>e.status===403);assert.equal((await requireAdmin(req(true),{adminKey:secret},db('qa_admin'))).username,'qa_admin');}
 finally{if(names===undefined)delete process.env.KEKIP_ADMIN_USERNAMES;else process.env.KEKIP_ADMIN_USERNAMES=names;if(key===undefined)delete process.env.KEKIP_ADMIN_KEY;else process.env.KEKIP_ADMIN_KEY=key;}
});



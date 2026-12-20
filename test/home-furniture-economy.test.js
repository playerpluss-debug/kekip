'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {buy,CATALOG,STARTER_IDS}=require('../home-furniture');
const account={id:'a',username:'test'},body={username:'test',id:'lav-sofa',expectedPrice:180},opts={saleEnabled:true,reauthorize:async()=>account};
function fake(start=300){let records=[],pending=[],locked=false;const q=async(sql,p)=>{if(sql==='BEGIN'){pending=records.slice();return {rows:[]}}if(sql==='COMMIT'){records=pending.slice();locked=false;return {rows:[]}}if(sql==='ROLLBACK'){pending=records.slice();locked=false;return {rows:[]}}if(sql.includes('FOR UPDATE')){locked=true;return {rows:[{id:'a'}]}}if(sql.includes('SELECT source_id'))return {rows:(locked?pending:records).map(x=>({source_id:x.id}))};if(sql.includes('sum(amount)'))return {rows:[{balance:start-(locked?pending:records).reduce((s,x)=>s+x.price,0)}]};if(sql.includes('INSERT INTO')){assert.ok(locked);pending.push({id:p[2],price:-p[4]});return {rows:[]}}throw Error(sql)};return {query:q,connect:async()=>({query:q,release(){}}),records:()=>records}}
test('all 306 furniture prices are positive, unique IDs; starter catalog separate',()=>{assert.equal(CATALOG.length,306);assert.equal(new Set(CATALOG.map(x=>x.id)).size,306);assert.ok(CATALOG.every(x=>Number.isSafeInteger(x.price)&&x.price>0&&!STARTER_IDS.includes(x.id)))});
test('same item retries debit only once',async()=>{const db=fake();const first=await buy(db,account,body,opts),second=await buy(db,account,body,opts);assert.equal(first.balance,120);assert.deepEqual(first.owned,['lav-sofa']);assert.equal(second.alreadyOwned,true);assert.equal(db.records().length,1)});
test('insufficient funds and forged prices never debit',async()=>{const db=fake(100);await assert.rejects(buy(db,account,body,opts),{status:409});await assert.rejects(buy(db,account,{...body,expectedPrice:1},opts),{status:409});assert.equal(db.records().length,0)});
test('closed sales and changed session never debit',async()=>{const db=fake();await assert.rejects(buy(db,account,body,{...opts,saleEnabled:false}),{status:409});await assert.rejects(buy(db,account,body,{...opts,reauthorize:async()=>({id:'b',username:'test'})}),{status:409});assert.equal(db.records().length,0)});

test('approved furniture sales default to open, while explicit overrides can close them',async()=>{
 const furniture=require('../home-furniture'),key='KEKIP_HOME_SALES_ENABLED',old=process.env[key];
 try{
  delete process.env[key];assert.equal(furniture.enabled(),true);
  const db=fake();const result=await buy(db,account,body,{reauthorize:async()=>account});assert.equal(result.balance,120);
  process.env[key]='false';assert.equal(furniture.enabled(),false);await assert.rejects(buy(db,account,body,{reauthorize:async()=>account}),{status:409});
  process.env[key]='invalid';assert.equal(furniture.enabled(),false);process.env[key]='true';assert.equal(furniture.enabled(),true);
 }finally{if(old===undefined)delete process.env[key];else process.env[key]=old;}
});

test('district furniture: buy once, rotate, move, store and reload',async()=>{
 const {models}=require('../public/party-lab/atelier-home');
 const {defaults,cleanLayout,reconcile}=require('../personal-homes');
 assert.equal(Object.keys(models).length,171);
 for(const {id,price} of CATALOG.filter(p=>models[p.id])){
   const db=fake(500),order={username:account.username,id,expectedPrice:price};
   await assert.rejects(buy(db,account,{...order,expectedPrice:1},opts),{status:409});
   const result=await buy(db,account,order,opts);
   assert.deepEqual(result.owned,[id]);
   assert.equal((await buy(db,account,order,opts)).balance,500-price);
   const rows=defaults(result.owned);
   assert.throws(()=>cleanLayout(rows,[]),{status:403});
   for(const turn of [0,1,2,3,4]){
     Object.assign(rows.at(-1),{turn,stored:turn===4,x:turn*.3,z:turn? -turn*.2:0});
     const saved=cleanLayout(rows,result.owned);
     assert.deepEqual(reconcile(JSON.parse(JSON.stringify(saved)),result.owned).at(-1),{...rows.at(-1),turn:turn%4});
   }
 }
});

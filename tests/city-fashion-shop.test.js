'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const shop=require('../city-fashion-shop');
const account={id:'qa-1',username:'qa'};
const item={id:'avatar.golge.hair.shortCurls',character:'golge',label:'Kısa Kıvırcık',slot:'hair',style:'shortCurls',collection:null,priceKC:100,visualApproved:true,saleEnabled:true};
const product=[item];
const input={username:'qa',character:'golge',id:item.id,expectedPrice:100};
function fake({coins=200,owned=[],ledgerFails=false,blocked=false}={}){
 let state={coins,owned:[...owned]},snapshot=null,queries=[],released=0;
 async function query(sql,args=[]){
  queries.push(sql);
  if(sql==='BEGIN'){snapshot={coins:state.coins,owned:[...state.owned]};return {rows:[]};}
  if(sql==='COMMIT'){snapshot=null;return {rows:[]};}
  if(sql==='ROLLBACK'){if(snapshot)state=snapshot;snapshot=null;return {rows:[]};}
  if(sql.startsWith('SELECT id FROM kekip_football_accounts'))return {rows:blocked?[]:[{id:account.id}]};
  if(sql.startsWith('SELECT COALESCE'))return {rows:[{balance:state.coins}]};
  if(sql.startsWith('SELECT 1 FROM kekip_cosmetic_inventory'))return {rows:state.owned.includes(args[1])?[{}]:[]};
  if(sql.startsWith('SELECT item_id FROM kekip_cosmetic_inventory'))return {rows:state.owned.map(item_id=>({item_id}))};
  if(sql.startsWith('INSERT INTO kekip_cosmetic_inventory')){state.owned.push(args[1]);return {rows:[]};}
  if(sql.startsWith('INSERT INTO kekip_coin_ledger')){if(ledgerFails)throw Error('ledger failure');state.coins+=args[4];return {rows:[]};}
  throw Error('unexpected query '+sql);
 }
 const db={query,async connect(){return {query,release(){released++}}}};
 return {db,queries,get state(){return state},get released(){return released}};
}
const opts={saleEnabled:true,products:product,reauthorize:async()=>account};
test('production catalog contains all 38 products and no purchasable entries',async()=>{
 const products=await shop.catalog();
 assert.equal(products.length,38);assert.equal(new Set(products.map(p=>p.id)).size,38);
 assert.equal(products.filter(p=>p.character==='gece').length,21);
 assert.equal(products.filter(p=>p.character==='golge').length,17);
 assert.ok(products.every(p=>!shop.canSell(p,true)));
 const db=fake({owned:[item.id,'avatar.gece.hair.longNatural','legacy']}),result=await shop.list(db.db,account,'golge',{saleEnabled:true});
 assert.ok(result.catalog.every(p=>Number.isSafeInteger(p.priceKC)&&p.priceKC>0&&!p.saleEnabled));
 await assert.rejects(shop.buy(db.db,account,{...input,expectedPrice:180},{saleEnabled:true,reauthorize:async()=>account}),e=>e.status===409);
 assert.equal(result.saleEnabled,false);assert.deepEqual(result.owned,[item.id]);assert.equal(result.catalog.length,17);
});
test('even with gate enabled, unapproved, unpriced or unsupported hair cannot be sold',()=>{
 for(const p of [{...item,priceKC:null},{...item,priceKC:0},{...item,visualApproved:false},{...item,saleEnabled:false},{...item,character:'gece'},{...item,style:'unknown'},{...item,id:'avatar.golge.hair.unknown',style:'unknown'}])assert.equal(shop.canSell(p,true),false);
 assert.equal(shop.canSell(item,false),false);
});
test('rejects closed sales, changed account, price, character, unknown item and missing reauthorization before transaction',async()=>{
 const f=fake();
 for(const [body,options,status] of [[input,{...opts,saleEnabled:false},409],[{...input,username:'other'},opts,409],[{...input,expectedPrice:1},opts,409],[{...input,character:'gece'},opts,404],[{...input,id:'unknown'},opts,404],[input,{...opts,reauthorize:undefined},403]])await assert.rejects(shop.buy(f.db,account,body,options),e=>e.status===status);
 assert.equal(f.queries.length,0);
});
test('future eligible item debits KC and grants one entitlement; retry never debits twice',async()=>{
 const f=fake();const first=await shop.buy(f.db,account,input,opts);assert.equal(first.alreadyOwned,false);assert.equal(first.balance,100);assert.deepEqual(first.owned,[item.id]);
 const again=await shop.buy(f.db,account,input,opts);assert.equal(again.alreadyOwned,true);assert.equal(again.balance,100);assert.equal(f.state.owned.length,1);assert.equal(f.queries.filter(s=>s.startsWith('INSERT INTO kekip_coin_ledger')).length,1);assert.equal(f.released,2);
});
test('insufficient balance, blocked account, changed session or ledger failure rolls back',async()=>{
 for(const [fixture,options,check] of [[{coins:99},opts,e=>e.status===409],[{blocked:true},opts,e=>e.status===403],[{}, {...opts,reauthorize:async()=>({id:'different',username:'qa'})},e=>e.status===409],[{ledgerFails:true},opts,/ledger failure/]]){
  const f=fake(fixture),before=JSON.parse(JSON.stringify(f.state));await assert.rejects(shop.buy(f.db,account,input,options),check);assert.deepEqual(f.state,before);assert.ok(f.queries.includes('ROLLBACK'));assert.equal(f.released,1);
 }
});

test('balanced configured prices and visual approvals do not activate any sale',async()=>{
 const draft=require('../city-fashion-price-proposal.json'),products=await shop.catalog();
 assert.equal(draft.status,'prices-set-sales-closed');assert.equal(draft.salesEnabled,false);
 assert.deepEqual(Object.keys(draft.prices).sort(),products.map(p=>p.id).sort());
 for(const p of products){assert.ok(Number.isSafeInteger(draft.prices[p.id])&&draft.prices[p.id]>0);assert.equal(p.priceKC,draft.prices[p.id]);assert.equal(p.saleEnabled,false);assert.equal(p.visualApproved,!!p.collection||['avatar.golge.hair.shortCurls','avatar.golge.hair.naturalLayers'].includes(p.id));}
});

test('a purchased 3D item is immediately available in account wardrobe and saved look is restored',async()=>{
 const wardrobe=require('../home-wardrobe'),f=fake(),stored=new Map();
 const db={...f.db,async query(sql,args=[]){
  if(sql.startsWith('INSERT INTO kekip_home_wardrobe')){
   stored.set(args[0]+':'+args[1],JSON.parse(args[2]));return {rows:[]};
  }
  if(sql.startsWith('SELECT look FROM kekip_home_wardrobe')){
   const look=stored.get(args[0]+':'+args[1]);return {rows:look?[{look}]:[]};
  }
  return f.db.query(sql,args);
 }};
 const look={...wardrobe.defaults(),hair:{style:'shortCurls',color:'silver'}};
 const body={username:account.username,character:'golge',look};
 await assert.rejects(wardrobe.save(db,account,body),e=>e.status===403);
 await shop.buy(db,account,input,opts);
 const available=await wardrobe.read(db,account,'golge');
 assert.ok(available.owned.includes(item.id));assert.equal(available.saved,false);
 await wardrobe.save(db,account,body);
 const restored=await wardrobe.read(db,account,'golge');
 assert.equal(restored.saved,true);assert.deepEqual(restored.look,look);
 assert.equal(f.state.coins,100);
 assert.equal((await wardrobe.read(db,account,'gece')).saved,false);
});

test('account wardrobe headwear normalization agrees with preview for every supported hairstyle',async()=>{
 const wardrobe=require('../home-wardrobe');
 const {reconcileHeadwear}=await import('../public/party-lab/avatar-headwear-compatibility.mjs');
 for(const [ch,hats,hairs] of [['gece',['moonlight','neon'],['none','bunsNatural','longNatural','ponyNatural','bobNatural']],['golge',['guardian','street'],['none','naturalLayers','sideSweep','shortCurls']]]){
  for(const hat of ['none',...hats])for(const style of hairs)for(const clip of ['none',hats[0]]){
   const look=wardrobe.defaults();look.items.hat=hat;look.items.clip=clip;look.hair={style,color:'original'};
   const owned=[...(hat==='none'?[]:[`avatar.${ch}.${hat}.hat`]),...(clip==='none'?[]:[`avatar.${ch}.${clip}.clip`]),...(style==='none'?[]:[`avatar.${ch}.hair.${style}`])];
   const clean=wardrobe.cleanLook(ch,look,owned);
   assert.deepEqual(clean.items,reconcileHeadwear(look.items,style).look);
   assert.deepEqual(clean.hair,look.hair);
  }
 }
});

// Only synthetic offers: production catalog remains locked for every product.
test('each supported hairstyle can be purchased and saved only after a future explicit sale approval',async()=>{
 const wardrobe=require('../home-wardrobe');const hair=(await shop.catalog()).filter(p=>p.slot==='hair');assert.equal(hair.length,7);
 for(const p of hair){
  assert.equal(shop.canSell(p,true),false);assert.equal(wardrobe.supportsHair(p.character,p.style),true);
  const offer={...p,visualApproved:true,saleEnabled:true},fixture=fake({coins:500}),saved=new Map();
  const db={...fixture.db,async query(sql,args=[]){if(sql.startsWith('INSERT INTO kekip_home_wardrobe')){saved.set(args[0]+':'+args[1],JSON.parse(args[2]));return {rows:[]};}if(sql.startsWith('SELECT look FROM kekip_home_wardrobe')){const look=saved.get(args[0]+':'+args[1]);return {rows:look?[{look}]:[]};}return fixture.db.query(sql,args);}};
  const look={...wardrobe.defaults(),hair:{style:p.style,color:'silver'}},body={username:account.username,character:p.character,look},order={username:account.username,character:p.character,id:p.id,expectedPrice:p.priceKC};
  const options={saleEnabled:true,products:[offer],reauthorize:async()=>account};
  await assert.rejects(wardrobe.save(db,account,body),e=>e.status===403);
  await assert.rejects(shop.buy(db,account,order,{...options,saleEnabled:false}),e=>e.status===409);
  const purchase=await shop.buy(db,account,order,options);assert.equal(purchase.balance,500-p.priceKC);assert.deepEqual(purchase.owned,[p.id]);
  await wardrobe.save(db,account,body);assert.deepEqual((await wardrobe.read(db,account,p.character)).look,look);
  const other=p.character==='gece'?'golge':'gece';assert.equal((await wardrobe.read(db,account,other)).saved,false);
  const retry=await shop.buy(db,account,order,options);assert.equal(retry.alreadyOwned,true);assert.equal(retry.balance,500-p.priceKC);
 }
});

test('separate face catalog matches renderer styles and enforces character ownership without pricing or granting items',async()=>{
 const wardrobe=require('../home-wardrobe');
 const {FACE_PRODUCTS,FACE_STYLES,defaultFace,faceProducts,cleanOwnedFace}=await import('../public/party-lab/avatar-face-catalog.mjs');
 assert.equal(FACE_PRODUCTS.length,52);assert.equal(new Set(FACE_PRODUCTS.map(p=>p.id)).size,52);
 assert.equal(FACE_PRODUCTS.filter(p=>p.starter).length,6);
 assert.ok(FACE_PRODUCTS.every(p=>p.saleEnabled===false&&p.priceKC===null));
 for(const [slot,styles] of Object.entries(FACE_STYLES))assert.deepEqual([...wardrobe.faceStyles[slot]].sort(),Object.keys(styles).sort());
 for(const ch of ['gece','golge']){
  assert.equal(faceProducts(ch,[]).length,3);
  assert.equal(faceProducts(ch,FACE_PRODUCTS.map(p=>p.id)).length,26);
  assert.deepEqual(wardrobe.cleanLook(ch,{...wardrobe.defaults(),face:defaultFace()},[]).face,defaultFace());
  for(const p of FACE_PRODUCTS.filter(p=>p.character===ch&&!p.starter)){
   const look={...defaultFace(),[p.slot]:p.style};
   assert.throws(()=>wardrobe.cleanFace(ch,look,[]),e=>e.status===403);
   assert.throws(()=>cleanOwnedFace(ch,look,[]));
   assert.deepEqual(wardrobe.cleanFace(ch,look,[p.id]),cleanOwnedFace(ch,look,[p.id]));
   const other=ch==='gece'?'golge':'gece';assert.throws(()=>wardrobe.cleanFace(other,look,[p.id]),e=>e.status===403);
  }
  assert.equal(Object.hasOwn(wardrobe.cleanLook(ch,wardrobe.defaults(),[]),'face'),false);
  assert.throws(()=>wardrobe.cleanFace(ch,{...defaultFace(),brow:'invalid'},[]));
 }
 assert.equal((await shop.catalog()).length,38);
});


test('face shop is a separate preview catalog with no sale or price, and account ownership is isolated',async()=>{
 const {shopProducts}=await import('../public/party-lab/city-kekip-shop-ui.mjs');
 const {FACE_PRODUCTS}=await import('../public/party-lab/avatar-face-catalog.mjs');
 for(const ch of ['gece','golge']){
  const face=shopProducts('face',ch),fashion=shopProducts('all',ch);
  assert.equal(face.length,26);assert.equal(face.filter(p=>p.starter).length,3);
  assert.ok(face.every(p=>p.character===ch&&p.face&&p.priceKC===null&&p.saleEnabled===false));
  assert.ok(fashion.every(p=>!p.face));
  assert.deepEqual(face.map(p=>p.id),FACE_PRODUCTS.filter(p=>p.character===ch).map(p=>p.id));
  assert.ok(face.every(p=>!shop.canSell(p,true)));
 }
 assert.equal(shopProducts('all','gece').length+shopProducts('all','golge').length,38);
});


test('face price proposal covers 52 options without altering production prices, ownership or sales',async()=>{
 const {FACE_PRODUCTS}=await import('../public/party-lab/avatar-face-catalog.mjs');
 const {FACE_PRICE_PROPOSAL,FACE_CATEGORY_PRICES,proposedFacePrice,FACE_PRICE_STATUS}=await import('../public/party-lab/avatar-face-price-proposal.mjs');
 assert.equal(FACE_PRICE_STATUS,'proposal-awaiting-owner-approval');
 assert.deepEqual(FACE_CATEGORY_PRICES,{iris:40,shape:70,brow:50});
 assert.equal(Object.keys(FACE_PRICE_PROPOSAL).length,52);
 assert.equal(Object.values(FACE_PRICE_PROPOSAL).filter(v=>v===0).length,6);
 assert.equal(Object.values(FACE_PRICE_PROPOSAL).filter(v=>v>0).length,46);
 for(const p of FACE_PRODUCTS){assert.equal(proposedFacePrice(p.id),p.starter?0:FACE_CATEGORY_PRICES[p.slot]);assert.equal(p.priceKC,null);assert.equal(p.saleEnabled,false);assert.equal(shop.canSell(p,true),false);}
 for(const ch of ['gece','golge'])assert.equal(FACE_PRODUCTS.filter(p=>p.character===ch).reduce((sum,p)=>sum+proposedFacePrice(p.id),0),1170);
 assert.equal(proposedFacePrice('unknown'),null);assert.equal((await shop.catalog()).length,38);
});


test('four collection previews are character scoped, compatible and never purchasable',async()=>{
 const {COLLECTION_PREVIEWS,collectionPreviewLook}=await import('../public/party-lab/avatar-collection-preview.mjs');
 const {shopProducts}=await import('../public/party-lab/city-kekip-shop-ui.mjs');
 assert.equal(COLLECTION_PREVIEWS.length,4);assert.equal(shopProducts('sets','gece').length,2);assert.equal(shopProducts('sets','golge').length,2);
 assert.equal(shopProducts('all','gece').length+shopProducts('all','golge').length,38);
 for(const p of COLLECTION_PREVIEWS){assert.equal(p.saleEnabled,false);assert.equal(p.priceKC,null);assert.equal(shop.canSell(p,true),false);const a=collectionPreviewLook(p.id);assert.equal(a.character,p.character);assert.equal(a.items.hat,p.collection);assert.equal(a.items.clip,'none');if(p.hasClip){const b=collectionPreviewLook(p.id,'clip');assert.equal(b.items.hat,'none');assert.equal(b.items.clip,p.collection);}else assert.throws(()=>collectionPreviewLook(p.id,'clip'));}
 assert.throws(()=>collectionPreviewLook('unknown'));assert.equal((await shop.catalog()).length,38);
});


test('economy planning reconciles every fashion and face price without changing live sales',async()=>{
 const {BASELINE,SCENARIOS,savingDays,economyReview}=await import('../public/party-lab/avatar-fashion-economy-review.mjs');
 assert.deepEqual(SCENARIOS,[10,30,50,110]);assert.equal(BASELINE.dailyLoginKC,10);assert.equal(BASELINE.matchDailyCapKC,100);
 const e=economyReview();assert.deepEqual(e.characters.map(p=>[p.character,p.fashionKC,p.faceKC,p.totalKC]),[['gece',3260,1170,4430],['golge',2930,1170,4100]]);assert.equal(e.totalKC,8530);assert.equal(e.salesEnabled,false);
 assert.deepEqual(e.collections.map(p=>p.totalKC),[1490,1200,1420,1000]);assert.equal(savingDays(160,50),4);assert.equal(savingDays(0,10),0);assert.throws(()=>savingDays(50,0));
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../accounts.js'),'utf8');assert.match(source,/const DAILY_LOGIN_KC=10;/);assert.match(source,/const MATCH_DAILY_CAP=100;/);
});


test('admin fashion snapshot is read-only, separates proposals and reports actual sale gates',async()=>{
 const d=await require('../city-fashion-admin').snapshot();assert.equal(d.mode,'review-only');assert.equal(d.items.length,90);assert.equal(d.summary.fashion,38);assert.equal(d.summary.face,52);assert.equal(d.summary.free,6);assert.equal(d.summary.sellable,0);assert.equal(d.collections.length,4);assert.ok(d.items.filter(p=>p.group==='face').every(p=>p.priceKC===null&&!p.sellable));assert.ok(d.items.filter(p=>p.group==='fashion').every(p=>p.proposedPriceKC===null));
 const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../accounts.js'),'utf8');assert.match(src,/const actor=await requireAdmin\(req,b,db\);\s*if\(action==='admin-fashion-catalog'\)/);
});


test('normal Gece City entry uses Face Core; explicit legacy fallback remains',()=>{
 const fs=require('node:fs'),path=require('node:path'),city=fs.readFileSync(path.join(__dirname,'../public/party-lab/city.html'),'utf8');
 assert.match(city,/if\(cityAvatarParams\.get\('facecore'\)==='0'\)return bridge\.loadGeceCityActor/);
 assert.match(city,/commonFaceBody:true/);assert.match(city,/faceCorePreview='legacy-fallback'/);
});

test('existing administrator authentication rejects missing session, non-admin and wrong key',async()=>{
 const {requireAdmin}=require('../accounts');const names=process.env.KEKIP_ADMIN_USERNAMES,key=process.env.KEKIP_ADMIN_KEY;
 const secret='qa-only-not-a-real-admin-secret-12345';process.env.KEKIP_ADMIN_USERNAMES='qa_admin';process.env.KEKIP_ADMIN_KEY=secret;
 const req=withSession=>({get:name=>name.toLowerCase()==='cookie'&&withSession?'kekip_session='+'a'.repeat(48):'',ip:'127.0.0.8'});
 const db=username=>({query:async()=>({rows:username?[{id:'qa',username}]:[]})});
 try{await assert.rejects(requireAdmin(req(false),{adminKey:secret},db('qa_admin')),e=>e.status===401);await assert.rejects(requireAdmin(req(true),{adminKey:secret},db('qa_other')),e=>e.status===403);await assert.rejects(requireAdmin(req(true),{adminKey:'wrong'},db('qa_admin')),e=>e.status===403);assert.equal((await requireAdmin(req(true),{adminKey:secret},db('qa_admin'))).username,'qa_admin');}
 finally{if(names===undefined)delete process.env.KEKIP_ADMIN_USERNAMES;else process.env.KEKIP_ADMIN_USERNAMES=names;if(key===undefined)delete process.env.KEKIP_ADMIN_KEY;else process.env.KEKIP_ADMIN_KEY=key;}
});


test('future face offers use the same atomic KC purchase and character entitlement path; production locked',async()=>{
 const {FACE_PRODUCTS}=await import('../public/party-lab/avatar-face-catalog.mjs');const wardrobe=require('../home-wardrobe');
 const fixture=fake({coins:200}),p=FACE_PRODUCTS.find(p=>p.id==='avatar.golge.face.iris.sapphire'),offer={...p,priceKC:40,saleEnabled:true,visualApproved:true};
 const order={username:account.username,character:'golge',id:p.id,expectedPrice:40},options={saleEnabled:true,products:[offer],reauthorize:async()=>account};
 const live=await shop.list(fixture.db,account,'golge',{saleEnabled:true});assert.equal(live.catalog.length,17);assert.equal(live.faceCatalog.length,26);assert.ok(live.faceCatalog.every(p=>!p.saleEnabled&&p.priceKC===null));
 await assert.rejects(shop.buy(fixture.db,account,order,{saleEnabled:true,reauthorize:async()=>account}),e=>e.status===409);
 for(const bad of [{...offer,style:'default'},{...offer,starter:true},{...offer,slot:'unknown'},{...offer,id:'avatar.gece.face.iris.sapphire'},{...offer,visualApproved:false},{...offer,priceKC:null}])assert.equal(shop.canSell(bad,true),false);
 await assert.rejects(shop.buy(fixture.db,account,{...order,expectedPrice:1},options),e=>e.status===409);
 const bought=await shop.buy(fixture.db,account,order,options);assert.equal(bought.balance,160);assert.deepEqual(bought.faceOwned,[p.id]);assert.deepEqual(bought.owned,[]);assert.equal(bought.faceCatalog[0].saleEnabled,true);
 assert.deepEqual(wardrobe.cleanFace('golge',{iris:'sapphire',shape:'default',brow:'default'},bought.faceOwned),{iris:'sapphire',shape:'default',brow:'default'});assert.throws(()=>wardrobe.cleanFace('gece',{iris:'sapphire',shape:'default',brow:'default'},bought.faceOwned));
 const retry=await shop.buy(fixture.db,account,order,options);assert.equal(retry.alreadyOwned,true);assert.equal(retry.balance,160);assert.equal(fixture.queries.filter(s=>s.startsWith('INSERT INTO kekip_coin_ledger')).length,1);
 const failed=fake({ledgerFails:true});await assert.rejects(shop.buy(failed.db,account,order,options),/ledger failure/);assert.deepEqual(failed.state,{coins:200,owned:[]});
});

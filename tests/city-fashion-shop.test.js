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
test('production catalog preserves 352 products; explicit server gate protects release offers',async()=>{
 const products=await shop.catalog();
 assert.equal(products.length,352);assert.equal(new Set(products.map(p=>p.id)).size,352);
 assert.equal(products.filter(p=>p.character==='gece').length,182);
 assert.equal(products.filter(p=>p.character==='golge').length,170);
 assert.ok(products.every(p=>!shop.canSell(p,true)));
 const db=fake({owned:[item.id,'avatar.gece.hair.longNatural','legacy']}),result=await shop.list(db.db,account,'golge',{saleEnabled:false});
 assert.ok(result.catalog.every(p=>Number.isSafeInteger(p.priceKC)&&p.priceKC>0&&!p.saleEnabled));
 await assert.rejects(shop.buy(db.db,account,{...input,expectedPrice:180},{saleEnabled:false,reauthorize:async()=>account}),e=>e.status===409);
 assert.equal(result.saleEnabled,false);assert.deepEqual(result.owned,[item.id]);assert.equal(result.catalog.length,170);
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

test('initial prices and approval metadata remain separate from the global sale gate',async()=>{
 const draft=require('../city-fashion-price-proposal.json'),products=await shop.catalog();
 assert.equal(draft.status,'initial-prices-approved-manual-release');assert.equal(draft.salesEnabled,true);
 assert.deepEqual(Object.keys(draft.prices).sort(),products.map(p=>p.id).sort());
 for(const p of products){assert.ok(Number.isSafeInteger(draft.prices[p.id])&&draft.prices[p.id]>0);assert.equal(p.priceKC,draft.prices[p.id]);assert.equal(p.saleEnabled,false);assert.equal(p.visualApproved,true);}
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
 const wardrobe=require('../home-wardrobe');const hair=(await shop.catalog()).filter(p=>p.slot==='hair');assert.equal(hair.length,61);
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
 assert.ok(FACE_PRODUCTS.every(p=>p.saleEnabled===false&&p.priceKC===null&&p.visualApproved===true));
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
 assert.equal((await shop.catalog()).length,352);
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
 assert.equal(shopProducts('all','gece').length+shopProducts('all','golge').length,352);
});


test('face price proposal covers 52 options without altering production prices, ownership or sales',async()=>{
 const {FACE_PRODUCTS}=await import('../public/party-lab/avatar-face-catalog.mjs');
 const {FACE_PRICE_PROPOSAL,FACE_CATEGORY_PRICES,proposedFacePrice,FACE_PRICE_STATUS}=await import('../public/party-lab/avatar-face-price-proposal.mjs');
 assert.equal(FACE_PRICE_STATUS,'initial-prices-approved');
 assert.deepEqual(FACE_CATEGORY_PRICES,{iris:40,shape:70,brow:50});
 assert.equal(Object.keys(FACE_PRICE_PROPOSAL).length,52);
 assert.equal(Object.values(FACE_PRICE_PROPOSAL).filter(v=>v===0).length,6);
 assert.equal(Object.values(FACE_PRICE_PROPOSAL).filter(v=>v>0).length,46);
 for(const p of FACE_PRODUCTS){assert.equal(proposedFacePrice(p.id),p.starter?0:FACE_CATEGORY_PRICES[p.slot]);assert.equal(p.priceKC,null);assert.equal(p.saleEnabled,false);assert.equal(shop.canSell(p,true),false);}
 for(const ch of ['gece','golge'])assert.equal(FACE_PRODUCTS.filter(p=>p.character===ch).reduce((sum,p)=>sum+proposedFacePrice(p.id),0),1170);
 assert.equal(proposedFacePrice('unknown'),null);assert.equal((await shop.catalog()).length,352);
});


test('58 collection previews are character scoped, compatible and never purchasable',async()=>{
 const {COLLECTION_PREVIEWS,collectionPreviewLook}=await import('../public/party-lab/avatar-collection-preview.mjs');
 const {shopProducts}=await import('../public/party-lab/city-kekip-shop-ui.mjs');
 assert.equal(COLLECTION_PREVIEWS.length,58);assert.equal(shopProducts('sets','gece').length,29);assert.equal(shopProducts('sets','golge').length,29);
 assert.equal(shopProducts('all','gece').length+shopProducts('all','golge').length,352);
 for(const p of COLLECTION_PREVIEWS){assert.equal(p.saleEnabled,false);assert.equal(p.priceKC,null);assert.equal(shop.canSell(p,true),false);const a=collectionPreviewLook(p.id);assert.equal(a.character,p.character);assert.equal(a.items.hat,p.pieces.some(id=>id.endsWith('.hat'))?p.collection:'none');assert.equal(a.items.clip,p.pieces.some(id=>id.endsWith('.clip'))&&a.items.hat==='none'?p.collection:'none');if(p.hasClip){const b=collectionPreviewLook(p.id,'clip');assert.equal(b.items.hat,'none');assert.equal(b.items.clip,p.collection);}else assert.throws(()=>collectionPreviewLook(p.id,'clip'));}
 assert.throws(()=>collectionPreviewLook('unknown'));assert.equal((await shop.catalog()).length,352);
});


test('economy planning reconciles every fashion and face price without changing live sales',async()=>{
 const {BASELINE,SCENARIOS,savingDays,economyReview}=await import('../public/party-lab/avatar-fashion-economy-review.mjs');
 assert.deepEqual(SCENARIOS,[10,30,50,110]);assert.equal(BASELINE.dailyLoginKC,10);assert.equal(BASELINE.matchDailyCapKC,100);
 const e=economyReview();assert.deepEqual(e.characters.map(p=>[p.character,p.fashionKC,p.faceKC,p.totalKC]),[['gece',30430,1170,31600],['golge',28465,1170,29635]]);assert.equal(e.totalKC,61235);assert.equal(e.salesEnabled,false);
 assert.deepEqual(e.collections.map(p=>p.totalKC),[...Array(3).fill([790,725,910,815,1030,680,850,770,970,860]).flat(),835,850,865,880,895,835,850,865,880,895,810,855,930,780,885,810,855,930,780,885,...Array(15).fill(245),...Array(10).fill(270),790,790,1490,1200,1420,1000,1185,1195]);assert.equal(savingDays(160,50),4);assert.equal(savingDays(0,10),0);assert.throws(()=>savingDays(50,0));
 // Historic planning scenarios are not assertions about the current reward economy.
});


test('normal Gece City entry uses Face Core; explicit legacy fallback remains',()=>{
 const fs=require('node:fs'),path=require('node:path'),city=fs.readFileSync(path.join(__dirname,'../public/party-lab/city.html'),'utf8');
 assert.match(city,/if\(cityAvatarParams\.get\('facecore'\)==='0'\)return bridge\.loadGeceCityActor/);
 assert.match(city,/commonFaceBody:true/);assert.match(city,/faceCorePreview='legacy-fallback'/);
});

test('future face offers use the same atomic KC purchase and character entitlement path; production locked',async()=>{
 const {FACE_PRODUCTS}=await import('../public/party-lab/avatar-face-catalog.mjs');const wardrobe=require('../home-wardrobe');
 const fixture=fake({coins:200}),p=FACE_PRODUCTS.find(p=>p.id==='avatar.golge.face.iris.sapphire'),offer={...p,priceKC:40,saleEnabled:true,visualApproved:true};
 const order={username:account.username,character:'golge',id:p.id,expectedPrice:40},options={saleEnabled:true,products:[offer],reauthorize:async()=>account};
 const live=await shop.list(fixture.db,account,'golge',{saleEnabled:false});assert.equal(live.catalog.length,170);assert.equal(live.faceCatalog.length,26);assert.ok(live.faceCatalog.every(p=>!p.saleEnabled&&(p.starter?p.priceKC===null:Number.isSafeInteger(p.priceKC)&&p.priceKC>0)));
 await assert.rejects(shop.buy(fixture.db,account,order,{saleEnabled:false,reauthorize:async()=>account}),e=>e.status===409);
 for(const bad of [{...offer,style:'default'},{...offer,starter:true},{...offer,slot:'unknown'},{...offer,id:'avatar.gece.face.iris.sapphire'},{...offer,visualApproved:false},{...offer,priceKC:null}])assert.equal(shop.canSell(bad,true),false);
 await assert.rejects(shop.buy(fixture.db,account,{...order,expectedPrice:1},options),e=>e.status===409);
 const bought=await shop.buy(fixture.db,account,order,options);assert.equal(bought.balance,160);assert.deepEqual(bought.faceOwned,[p.id]);assert.deepEqual(bought.owned,[]);assert.equal(bought.faceCatalog[0].saleEnabled,true);
 assert.deepEqual(wardrobe.cleanFace('golge',{iris:'sapphire',shape:'default',brow:'default'},bought.faceOwned),{iris:'sapphire',shape:'default',brow:'default'});assert.throws(()=>wardrobe.cleanFace('gece',{iris:'sapphire',shape:'default',brow:'default'},bought.faceOwned));
 const retry=await shop.buy(fixture.db,account,order,options);assert.equal(retry.alreadyOwned,true);assert.equal(retry.balance,160);assert.equal(fixture.queries.filter(s=>s.startsWith('INSERT INTO kekip_coin_ledger')).length,1);
 const failed=fake({ledgerFails:true});await assert.rejects(shop.buy(failed.db,account,order,options),/ledger failure/);assert.deepEqual(failed.state,{coins:200,owned:[]});
});


test('configured release has exactly 398 paid offers, six free originals and an enabled-by-default deployment gate with explicit shutoff',async()=>{
 const release=require('../city-fashion-price-proposal.json'),offers=await shop.saleCatalog();
 assert.equal(offers.length,404);assert.equal(Object.keys(release.facePrices).length,46);assert.equal(offers.filter(p=>shop.canSell(p,true)).length,398);assert.ok(offers.every(p=>!shop.canSell(p,false)));assert.ok(offers.filter(p=>p.starter).every(p=>p.priceKC===null&&!p.saleEnabled));
 const {proposedFacePrice}=await import('../public/party-lab/avatar-face-price-proposal.mjs');
 for(const p of offers.filter(p=>!p.starter)){assert.equal(p.priceKC,p.id.includes('.face.')?proposedFacePrice(p.id):release.prices[p.id]);assert.equal(p.visualApproved,true);}
 const f=fake({coins:500}),id='avatar.golge.face.iris.sapphire',order={username:account.username,character:'golge',id,expectedPrice:40};
 const closed=await shop.list(f.db,account,'golge',{saleEnabled:false});assert.equal(closed.saleEnabled,false);assert.ok([...closed.catalog,...closed.faceCatalog].every(p=>!p.saleEnabled));
 const open=await shop.list(f.db,account,'golge',{saleEnabled:true});assert.equal(open.saleEnabled,true);assert.equal([...open.catalog,...open.faceCatalog].filter(p=>p.saleEnabled).length,193);
 const got=await shop.buy(f.db,account,order,{saleEnabled:true,reauthorize:async()=>account});assert.equal(got.balance,460);assert.deepEqual(got.faceOwned,[id]);
 await assert.rejects(shop.buy(f.db,account,{...order,id:'avatar.golge.face.iris.default',expectedPrice:0},{saleEnabled:true,reauthorize:async()=>account}),e=>e.status===409);
 const old=process.env.KEKIP_CITY_FASHION_SALES_ENABLED;try{delete process.env.KEKIP_CITY_FASHION_SALES_ENABLED;assert.equal(shop.enabled(),true);process.env.KEKIP_CITY_FASHION_SALES_ENABLED='false';assert.equal(shop.enabled(),false);process.env.KEKIP_CITY_FASHION_SALES_ENABLED='invalid';assert.equal(shop.enabled(),false);process.env.KEKIP_CITY_FASHION_SALES_ENABLED='true';assert.equal(shop.enabled(),true);}finally{if(old===undefined)delete process.env.KEKIP_CITY_FASHION_SALES_ENABLED;else process.env.KEKIP_CITY_FASHION_SALES_ENABLED=old;}
});


test('all twelve approved products purchase atomically and can be saved only by their owner',async()=>{
 const {NEW_COLLECTION_PRODUCTS}=await import('../public/party-lab/avatar-new-collection-catalog.mjs');const {shopProducts}=await import('../public/party-lab/city-kekip-shop-ui.mjs');const wardrobe=require('../home-wardrobe');
 const offers=await shop.saleCatalog();assert.equal(offers.length,404);
 for(const ch of ['gece','golge']){const items=shopProducts('new-collections',ch);assert.equal(items.length,ch==='gece'?180:172);assert.equal(items.filter(p=>p.set).length,26);assert.ok(items.every(p=>p.character===ch));}
 for(const d of NEW_COLLECTION_PRODUCTS){const p=offers.find(p=>p.id===d.reservedProductId);assert.ok(p&&shop.canSell(p,true));assert.equal(p.priceKC,d.proposedPriceKC);const f=fake({coins:500}),order={username:account.username,character:p.character,id:p.id,expectedPrice:p.priceKC},opt={saleEnabled:true,reauthorize:async()=>account};const look=wardrobe.defaults();look.items[p.slot]=p.collection;
 assert.throws(()=>wardrobe.cleanLook(p.character,look,[]),e=>e.status===403);
 await assert.rejects(shop.buy(f.db,account,{...order,id:d.id},opt),e=>e.status===404);await assert.rejects(shop.buy(f.db,account,order,{...opt,saleEnabled:false}),e=>e.status===409);
 const purchase=await shop.buy(f.db,account,order,opt);assert.equal(purchase.balance,500-p.priceKC);assert.ok(purchase.owned.includes(p.id));assert.deepEqual(wardrobe.cleanLook(p.character,look,purchase.owned),look);
 const repeat=await shop.buy(f.db,account,order,opt);assert.equal(repeat.balance,purchase.balance);assert.equal(repeat.alreadyOwned,true);
 assert.throws(()=>wardrobe.cleanLook(p.character==='gece'?'golge':'gece',look,purchase.owned));}
});

test('atelier checkout verifies whole order, rolls back and never double spends',async()=>{
 const opt={saleEnabled:true,reauthorize:async()=>account};
 const products=(await shop.saleCatalog()).filter(p=>p.collection==='pulse');
 const items=products.map(({id,priceKC})=>({id,expectedPrice:priceKC}));
 const order={username:account.username,character:'golge',items};
 const f=fake({coins:1000}),buy=b=>shop.buy(f.db,account,b,opt);
 assert.equal(items.length,5);
 for(const invalid of [[],[items[0],items[0]],[items[0],{...items[1],expectedPrice:1}],[...items,{id:'avatar.gece.opera.top',expectedPrice:260}]]){
  await assert.rejects(buy({...order,items:invalid}));
  assert.deepEqual(f.state,{coins:1000,owned:[]});
 }
 for(const config of [{coins:2},{coins:1000,ledgerFails:true}]){
  const broken=fake(config);await assert.rejects(shop.buy(broken.db,account,order,opt));
  assert.deepEqual(broken.state,{coins:config.coins,owned:[]});
 }
 const result=await buy(order);
 assert.equal(result.balance,70);
 assert.deepEqual(result.owned,items.map(p=>p.id));
 await assert.rejects(buy(order));
 assert.equal(f.state.coins,70);
});

test('each nocturne offer debits once and survives wardrobe validation and removal',async()=>{
 const {liveCard}=await import('../public/party-lab/nocturne-cards.mjs');
 const wardrobe=require('../home-wardrobe');
 const offers=(await shop.saleCatalog()).filter(liveCard);
 assert.equal(offers.length,190);
 for(const p of offers){
  const f=fake({coins:500}), opt={saleEnabled:true,reauthorize:async()=>account};
  const order={username:account.username,id:p.id,character:p.character,expectedPrice:p.priceKC};
  const look=wardrobe.defaults();
  if(p.slot==='hair')look.hair={style:p.style,color:'original'};
  else look.items[p.slot]=p.collection;
  assert.throws(()=>wardrobe.cleanLook(p.character,look,[]),{status:403});
  const result=await shop.buy(f.db,account,order,opt);
  assert.deepEqual(result.owned,[p.id]);
  assert.equal(result.balance,500-p.priceKC);
  assert.equal((await shop.buy(f.db,account,order,opt)).balance,result.balance);
  assert.deepEqual(wardrobe.cleanLook(p.character,JSON.parse(JSON.stringify(look)),result.owned),look);
  assert.deepEqual(wardrobe.cleanLook(p.character,wardrobe.defaults(),result.owned),wardrobe.defaults());
 }
});

test('nocturne carts, persisted looks and alternate layers survive a fresh wardrobe read',async()=>{
 const {COLLECTION_PREVIEWS}=await import('../public/party-lab/avatar-collection-preview.mjs');
 const {liveCard}=await import('../public/party-lab/nocturne-cards.mjs');
 const {trial,neutral}=await import('../public/party-lab/market-look.mjs');
 const wardrobe=require('../home-wardrobe'),offers=await shop.saleCatalog();
 for(const set of COLLECTION_PREVIEWS.filter(liveCard)){
  const f=fake({coins:2000}),options={saleEnabled:true,reauthorize:async()=>account};
  let stored;
  const db={...f.db,async query(sql,args){
   if(sql.startsWith('INSERT INTO kekip_home_wardrobe')){stored=args[2];return {rows:[]}}
   if(sql.startsWith('SELECT look FROM kekip_home_wardrobe'))return {rows:stored?[{look:JSON.parse(stored)}]:[]};
   return f.db.query(sql,args);
  }};
  const character=set.character,username=account.username;
  const pieces=set.pieces.map(id=>offers.find(p=>p.id===id));
  const coat=offers.find(p=>p.collection===set.collection+'Mantle');
  for(const products of [pieces,...(coat?[[coat]]:[])]){
   const items=products.map(p=>({id:p.id,expectedPrice:p.priceKC}));
   await shop.buy(db,account,{username,character,items},options);
   const look=trial(trial(neutral(),pieces),products);
   await wardrobe.save(db,account,{username,character,look});
   assert.deepEqual((await wardrobe.read(db,account,character)).look,look);
  }
 }
});

'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('public'),three=path.resolve('node_modules/three'),out=path.resolve('premium-cosmetic-review');
fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const vendor=pathname.startsWith('/__three/'),base=vendor?three:root;
 const file=path.resolve(base,'.'+(vendor?pathname.slice(8):pathname));
 if(!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Access-Control-Allow-Origin','*');
 res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':/\.m?js$/.test(file)?'text/javascript':file.endsWith('.glb')?'model/gltf-binary':'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 let browser;const errors=[],shaderErrors=[],frames=[],failures=[];
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1150,height:900},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(/shader error|VALIDATE_STATUS|GL_INVALID/i.test(m.text()))shaderErrors.push(m.text());});
  await page.route('https://esm.sh/three@0.170.0**',async route=>{
   const target=new URL(route.request().url()).pathname.replace('/three@0.170.0','')||'/build/three.module.js';
   const file=path.resolve(three,'.'+target);
   if(!file.startsWith(three+path.sep)||!fs.existsSync(file))return route.abort();
   await route.fulfill({status:302,headers:{location:origin+'/__three'+target,'access-control-allow-origin':'*'}});
  });
  await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',route=>route.fulfill({status:302,headers:{location:origin+'/__three/build/three.module.js','access-control-allow-origin':'*'}}));
  await page.route(origin+'/party-lab/shop-review.html',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script type="importmap">{"imports":{"three":"https://esm.sh/three@0.170.0"}}</script></head><body></body></html>'}));
  await page.goto(origin+'/party-lab/shop-review.html');
  const totals=await page.evaluate(async()=>{
   const m=await import('./city-kekip-shop-ui.mjs?v=24-face-purchase');
   window.qa={character:'golge',requests:[],shop:null,buyRequests:[],mockSales:false,balance:500,owned:['avatar.golge.hair.shortCurls']};
   window.qa.shop=m.createKekipShopUI({getCharacter:()=>window.qa.character,request:async()=>({balance:500}),requestOwnership:async ch=>window.qa.list(ch),requestFashionBuy:async b=>{
    window.qa.buyRequests.push(b);
    const cost=b.id==='avatar.golge.hair.sideSweep'?180:b.id==='avatar.golge.face.iris.sapphire'?40:0;if(!window.qa.mockSales||!cost||b.expectedPrice!==cost||b.username!=='qa'||b.character!=='golge')throw Error('Unexpected purchase');
    if(window.qa.failNext){window.qa.failNext=false;throw Error('Fiyat değişti. Mağazayı yenile.');}
    if(window.qa.holdPurchase)await new Promise(resolve=>{window.qa.releasePurchase=resolve});
    window.qa.balance-=cost;window.qa.owned.push(b.id);return window.qa.list(b.character);
   },requestFurniture:async(action)=>{window.qa.requests.push(action);if(action!=='home-furniture-list')throw Error('Unexpected purchase');return {username:'qa',catalog:[{id:'test-sofa',name:'Test koltuk',category:'Oturma',price:50}],owned:[],balance:500,saleEnabled:false}}});
   window.qa.list=ch=>({username:'qa',character:ch,owned:ch==='golge'?[...window.qa.owned,'avatar.gece.hair.longNatural']:[],balance:window.qa.balance,saleEnabled:window.qa.mockSales,faceOwned:window.qa.owned.filter(id=>id.includes('.face.')),faceCatalog:m.shopProducts('face',ch).map(p=>({...p,priceKC:window.qa.mockSales&&p.id==='avatar.golge.face.iris.sapphire'?40:null,saleEnabled:window.qa.mockSales&&p.id==='avatar.golge.face.iris.sapphire',visualApproved:window.qa.mockSales&&p.id==='avatar.golge.face.iris.sapphire'})),catalog:m.shopProducts('all',ch).map(p=>({...p,priceKC:window.qa.mockSales&&p.id==='avatar.golge.hair.sideSweep'?180:window.qa.mockSales&&p.id==='avatar.golge.hair.naturalLayers'?600:p.priceKC,saleEnabled:window.qa.mockSales&&['avatar.golge.hair.sideSweep','avatar.golge.hair.naturalLayers'].includes(p.id),visualApproved:true}))});
   const golge=m.shopProducts('all','golge'),gece=m.shopProducts('all','gece');
   if([...golge,...gece].some(p=>p.saleEnabled||p.price!==null))throw Error('Sale unexpectedly enabled');
   window.qa.shop.open('hair');
   return {golge:golge.length,gece:gece.length,golgeHair:m.shopProducts('hair','golge').length,geceHair:m.shopProducts('hair','gece').length};
  });
  assert.equal(totals.golgeHair,3);assert.equal(totals.geceHair,4);
  const {COSMETIC_PRODUCTS}=await import('../public/party-lab/avatar-premium-catalog.mjs');
  const art=path.join(root,'party-lab/city-art/fashion-thumbnails');
  const expected=COSMETIC_PRODUCTS.filter(p=>!['rose','aviator'].includes(p.collection)).map(p=>p.id+'.png').sort();
  assert.deepEqual(fs.readdirSync(art).filter(n=>n.endsWith('.png')).sort(),expected);
  for(const name of expected){const bytes=fs.readFileSync(path.join(art,name));assert.equal(bytes.readUInt32BE(16),256);assert.equal(bytes.readUInt32BE(20),256);}
  async function readyCatalogArt(count){
   await page.waitForFunction(count=>{const cards=[...document.querySelectorAll('#kekipFashionShop .kf-card')];return cards.length===count&&cards.every(c=>{const img=c.querySelector('img.kf-real-thumb');return img?.dataset.source==='catalog'&&img.complete&&img.naturalWidth===256&&img.naturalHeight===256;});},count,{timeout:15000});
  }
  const dialog=page.locator('#kekipFashionShop'),buy=dialog.getByRole('button',{name:'Satın Al',exact:true});
  async function select(name){
   const card=dialog.getByRole('button',{name,exact:true});
   const id=await card.getAttribute('data-product-id');await card.click();
   await page.waitForFunction(id=>document.querySelector('#kekipFashionShop canvas')?.dataset.productReady===id,id,{timeout:90000});
   await card.locator('img.kf-real-thumb').waitFor();
   assert.equal(await buy.isDisabled(),true);
  }
  async function capture(name){await page.waitForTimeout(250);const overflow=await dialog.evaluate(el=>el.scrollWidth-el.clientWidth);assert.ok(overflow<=2,'horizontal dialog overflow: '+overflow);await dialog.screenshot({path:path.join(out,name+'.png')});frames.push(name);}
  assert.equal(await dialog.locator('.kf-card').count(),3);await readyCatalogArt(3);await capture('shop-golge-before-selection');
  await dialog.locator('[data-product-id="avatar.golge.hair.shortCurls"] .kf-owned').waitFor();assert.equal(await dialog.locator('.kf-card .kf-owned').count(),1);
  await dialog.locator('[data-product-id="avatar.golge.hair.naturalLayers"] .kf-price').filter({hasText:'150 KC'}).waitFor();
  await select('Kısa Kıvırcık');await capture('shop-golge-curls');
  await dialog.getByRole('button',{name:'Üst giyim',exact:true}).click();await select('Oversize Sokak Ceketi');await capture('shop-golge-jacket');
  await page.setViewportSize({width:390,height:844});await capture('shop-mobile');
  await dialog.getByRole('button',{name:'Ev ve bina',exact:true}).click();
  await dialog.getByRole('button',{name:'Test koltuk',exact:true}).waitFor();assert.equal(await buy.isDisabled(),true);
  await dialog.getByRole('button',{name:'Moda',exact:true}).click();assert.equal(await dialog.locator('.kf-card').count(),6);
  await dialog.getByRole('button',{name:'Sonraki sayfa',exact:true}).click();
  assert.equal(await dialog.locator('.kf-pager span').innerText(),'2 / '+Math.ceil(totals.golge/6));
  await dialog.getByRole('button',{name:'Kapat',exact:true}).click();
  await page.setViewportSize({width:1150,height:900});
  await page.evaluate(()=>{window.qa.character='gece';window.qa.shop.open('hair')});
  assert.equal(await dialog.locator('.kf-card').count(),4);await readyCatalogArt(4);
  assert.equal(await dialog.getByRole('button',{name:'Göz ve kaş',exact:true}).count(),1);
  assert.equal(await dialog.locator('canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)),false,'old character remained on unselected preview');
  await capture('shop-gece-before-selection');await select('Uzun dalgalı');await capture('shop-gece-hair');
  await dialog.getByRole('button',{name:'Göz ve kaş',exact:true}).click();
  await page.waitForFunction(()=>{const cards=[...document.querySelectorAll('#kekipFashionShop .kf-card')];return cards.length===6&&cards.every(c=>{const img=c.querySelector('img.kf-real-thumb');return img?.dataset.source==='live'&&img.complete&&img.naturalWidth>0;});},null,{timeout:90000});
  assert.match(await dialog.locator('.kf-card').first().innerText(),/Ücretsiz/);assert.equal(await buy.isDisabled(),true);await capture('shop-gece-face-cards');
  const distinct=await dialog.locator('.kf-card img').evaluateAll(imgs=>new Set(imgs.map(i=>i.src)).size);assert.ok(distinct>=2,'Face cards must not all render identically');
  await dialog.locator('.kf-card').nth(1).click();await page.waitForFunction(()=>document.querySelector('#kekipFashionShop canvas')?.dataset.productReady?.includes('.face.'),null,{timeout:90000});assert.equal(await buy.isDisabled(),true);await capture('shop-gece-face-preview');
  await dialog.getByRole('button',{name:'Kapat',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>window.qa.requests),['home-furniture-list']);
  assert.equal(await page.evaluate(()=>window.qa.buyRequests.length),0);
  // Synthetic offers only: never enable the production catalog or call a live account.
  await page.evaluate(()=>{window.qa.character='golge';window.qa.mockSales=true;window.qa.shop.open('hair')});
  await dialog.locator('[data-product-id="avatar.golge.hair.sideSweep"] .kf-price').filter({hasText:'180 KC'}).waitFor();
  const expensive=dialog.locator('[data-product-id="avatar.golge.hair.naturalLayers"]');
  await expensive.locator('.kf-price').filter({hasText:'600 KC'}).waitFor();await expensive.click();
  await page.waitForFunction(()=>document.querySelector('[data-product-id="avatar.golge.hair.naturalLayers"]')?.getAttribute('aria-pressed')==='true');
  assert.equal(await buy.getAttribute('data-state'),'insufficient');assert.equal(await buy.isDisabled(),true);assert.match(await buy.innerText(),/Yetersiz KC/);
  await dialog.locator('[data-product-id="avatar.golge.hair.sideSweep"]').click();
  await page.waitForFunction(()=>document.querySelector('#kekipFashionShop .kf-buy')?.dataset.state==='ready');assert.equal(await buy.isEnabled(),true);
  page.once('dialog',d=>d.dismiss());await buy.click();
  assert.equal(await page.evaluate(()=>window.qa.buyRequests.length),0);
  await page.evaluate(()=>{window.qa.failNext=true});
  page.once('dialog',d=>d.accept());await buy.click();
  await dialog.locator('.kf-merchant [role="status"]').filter({hasText:'Fiyat değişti'}).waitFor();
  await page.waitForFunction(()=>!document.querySelector('#kekipFashionShop .kf-buy').disabled);
  assert.equal(await page.evaluate(()=>window.qa.balance),500);
  await page.evaluate(()=>{window.qa.holdPurchase=true});
  page.once('dialog',d=>d.accept());await buy.click();
  await page.waitForFunction(()=>typeof window.qa.releasePurchase==='function');
  assert.equal(await buy.getAttribute('data-state'),'busy');assert.equal(await dialog.getByRole('button',{name:'Kapat',exact:true}).isDisabled(),true);
  await page.keyboard.press('Escape');assert.equal(await dialog.evaluate(d=>d.open),true);
  await page.evaluate(()=>window.qa.releasePurchase());
  await dialog.locator('[data-product-id="avatar.golge.hair.sideSweep"] .kf-owned').waitFor();
  assert.equal(await buy.isDisabled(),true);
  assert.equal(await page.evaluate(()=>window.qa.balance),320);
  assert.equal(await page.evaluate(()=>window.qa.buyRequests.length),2);
  assert.match(await dialog.locator('.kf-wallet').innerText(),/320 KC/);
  const account=require('../home-wardrobe.js'),look={...account.defaults(),hair:{style:'sideSweep',color:'original'}};
  assert.deepEqual(account.cleanLook('golge',look,await page.evaluate(()=>window.qa.owned)).hair,look.hair);
  await capture('shop-simulated-purchase');
  await page.evaluate(()=>{window.qa.holdPurchase=false});await dialog.getByRole('button',{name:'Göz ve kaş',exact:true}).click();
  await dialog.locator('[data-product-id="avatar.golge.face.iris.default"]').click();assert.equal(await buy.isDisabled(),true);
  await dialog.locator('[data-product-id="avatar.golge.face.iris.sapphire"]').click();await page.waitForFunction(()=>document.querySelector('#kekipFashionShop .kf-buy')?.dataset.state==='ready');
  page.once('dialog',d=>d.accept());await buy.click();await dialog.locator('[data-product-id="avatar.golge.face.iris.sapphire"] .kf-owned').waitFor();assert.equal(await buy.isDisabled(),true);assert.equal(await page.evaluate(()=>window.qa.balance),280);assert.equal(await page.evaluate(()=>window.qa.buyRequests.length),3);await capture('shop-simulated-face-purchase');
  await dialog.getByRole('button',{name:'Kapat',exact:true}).click();
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'fashion-shop-preview',totals,saleDisabled:true,furniturePreserved:true,ownershipVerified:true,staticCatalogImagesVerified:38,unselectedCardsVerified:true,faceCategoryAndVisibleCardsVerified:true,stalePreviewCleared:true,actualViewedThumbnails:true,simulatedPurchaseVerified:true,cancelVerified:true,insufficientBalanceVerified:true,priceErrorVerified:true,wardrobeEntitlementVerified:true,busyCloseBlocked:true,frames,errors,shaderErrors},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),visualApproval:false,frames,errors,shaderErrors,failures},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();

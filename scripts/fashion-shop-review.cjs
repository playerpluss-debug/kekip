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
   const m=await import('./city-kekip-shop-ui.mjs?v=9-ownership');
   window.qa={character:'golge',requests:[],shop:null};
   window.qa.shop=m.createKekipShopUI({getCharacter:()=>window.qa.character,request:async()=>({balance:500}),requestOwnership:async ch=>({character:ch,owned:ch==='golge'?['avatar.golge.hair.shortCurls','avatar.gece.hair.longNatural']:[]}),requestFurniture:async(action)=>{window.qa.requests.push(action);if(action!=='home-furniture-list')throw Error('Unexpected purchase');return {username:'qa',catalog:[{id:'test-sofa',name:'Test koltuk',category:'Oturma',price:50}],owned:[],balance:500,saleEnabled:false}}});
   const golge=m.shopProducts('all','golge'),gece=m.shopProducts('all','gece');
   if([...golge,...gece].some(p=>p.saleEnabled||p.price!==null))throw Error('Sale unexpectedly enabled');
   window.qa.shop.open('hair');
   return {golge:golge.length,gece:gece.length,golgeHair:m.shopProducts('hair','golge').length,geceHair:m.shopProducts('hair','gece').length};
  });
  assert.equal(totals.golgeHair,3);assert.equal(totals.geceHair,4);
  const dialog=page.locator('#kekipFashionShop'),buy=dialog.getByRole('button',{name:'Satın Al',exact:true});
  async function select(name){
   const card=dialog.getByRole('button',{name,exact:true});
   const id=await card.getAttribute('data-product-id');await card.click();
   await page.waitForFunction(id=>document.querySelector('#kekipFashionShop canvas')?.dataset.productReady===id,id,{timeout:90000});
   await card.locator('img.kf-real-thumb').waitFor();
   assert.equal(await buy.isDisabled(),true);
  }
  async function capture(name){await page.waitForTimeout(250);const overflow=await dialog.evaluate(el=>el.scrollWidth-el.clientWidth);assert.ok(overflow<=2,'horizontal dialog overflow: '+overflow);await dialog.screenshot({path:path.join(out,name+'.png')});frames.push(name);}
  assert.equal(await dialog.locator('.kf-card').count(),3);
  await dialog.locator('[data-product-id="avatar.golge.hair.shortCurls"] .kf-owned').waitFor();assert.equal(await dialog.locator('.kf-card .kf-owned').count(),1);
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
  assert.equal(await dialog.locator('.kf-card').count(),4);await select('Uzun dalgalı');await capture('shop-gece-hair');
  await dialog.getByRole('button',{name:'Kapat',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>window.qa.requests),['home-furniture-list']);
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'fashion-shop-preview',totals,saleDisabled:true,furniturePreserved:true,ownershipVerified:true,actualViewedThumbnails:true,frames,errors,shaderErrors},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),visualApproval:false,frames,errors,shaderErrors,failures},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();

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
  await page.evaluate(async()=>{const m=await import('./city-kekip-shop-ui.mjs?v=26-new-collection-preview');window.qa={ch:'gece',buys:0};window.qa.shop=m.createKekipShopUI({getCharacter:()=>window.qa.ch,request:async()=>({balance:99999}),requestOwnership:async ch=>({character:ch,username:'qa',catalog:m.shopProducts('new-collections',ch).filter(p=>!p.set).map(p=>({...p,saleEnabled:false,visualApproved:true,priceKC:p.priceKC})),owned:[],balance:99999,saleEnabled:false}),requestFashionBuy:async()=>{window.qa.buys++;throw Error('Draft must not purchase');}});window.qa.shop.open('new-collections');});
  const dialog=page.locator('#kekipFashionShop'),buy=dialog.locator('.kf-buy');
  for(const [ch,key,slot] of [['gece','rose','clip'],['golge','aviator','gloves']]){
   if(ch==='golge')await page.evaluate(()=>{window.qa.shop.close();window.qa.ch='golge';window.qa.shop.open('new-collections');});
   assert.equal(await dialog.locator('.kf-card').count(),6);
   const ids=['preview.set.'+key,'avatar.'+ch+'.'+key+'.top'];if(ch==='gece')ids.push('avatar.gece.rose.clip');
   for(const id of ids){await dialog.locator('[data-product-id="'+id+'"]').click();await page.waitForFunction(id=>document.querySelector('#kekipFashionShop canvas')?.dataset.productReady===id,id,{timeout:90000});assert.equal(await buy.isDisabled(),true);await dialog.screenshot({path:path.join(out,id+'.png')});frames.push(id);}
   if(ch==='golge'){const next=dialog.locator('.kf-next');if(await next.count())await next.click();else await dialog.getByRole('button',{name:/Sonraki/}).click();const id='avatar.golge.aviator.gloves';await dialog.locator('[data-product-id="'+id+'"]').click();await page.waitForFunction(id=>document.querySelector('#kekipFashionShop canvas')?.dataset.productReady===id,id,{timeout:90000});assert.equal(await buy.isDisabled(),true);frames.push(id);await dialog.screenshot({path:path.join(out,id+'.png')});}
  }
  assert.equal(await page.evaluate(()=>window.qa.buys),0);assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'new-collection-shop-preview',frames,salesEnabled:false},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),frames,errors,shaderErrors},null,2));console.error(e);process.exitCode=1;}finally{await browser?.close();server.close();}
})();

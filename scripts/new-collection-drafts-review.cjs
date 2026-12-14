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
  const page=await browser.newPage({viewport:{width:1150,height:900},deviceScaleFactor:1,acceptDownloads:true});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(/shader error|VALIDATE_STATUS|GL_INVALID/i.test(m.text()))shaderErrors.push(m.text());});
  await page.route('https://esm.sh/three@0.170.0**',async route=>{
   const target=new URL(route.request().url()).pathname.replace('/three@0.170.0','')||'/build/three.module.js';
   const file=path.resolve(three,'.'+target);
   if(!file.startsWith(three+path.sep)||!fs.existsSync(file))return route.abort();
   await route.fulfill({status:302,headers:{location:origin+'/__three'+target,'access-control-allow-origin':'*'}});
  });
  await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',route=>route.fulfill({status:302,headers:{location:origin+'/__three/build/three.module.js','access-control-allow-origin':'*'}}));

  await page.goto(origin+'/party-lab/new-collection-review.html');
  for(const id of ['rose','aviator']){
   await page.locator('#'+id).click();await page.waitForFunction(()=>document.querySelector('#status').textContent==='3D taslak hazır',null,{timeout:90000});
   for(const angle of [45,90,180]){await page.locator('#angle').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'));},angle);
    const pixels=await page.evaluate(()=>['front','side'].map(id=>{const c=document.getElementById(id),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let visible=0,hash=2166136261;for(let i=0;i<d.length;i+=4){if(d[i+3])visible++;for(let k=0;k<4;k++)hash=Math.imul(hash^d[i+k],16777619);}return {visible,hash:hash>>>0};}));assert.ok(pixels.every(p=>p.visible>1000));assert.notEqual(pixels[0].hash,pixels[1].hash);await page.screenshot({path:path.join(out,id+'-'+angle+'.png')});}
   for(const slot of id==='rose'?['clip','skirt','top']:['glasses','bottom','shoes','gloves']){await page.locator('#slot').selectOption(slot);await page.waitForFunction(()=>document.querySelector('#status').textContent==='3D taslak hazır',null,{timeout:90000});await page.screenshot({path:path.join(out,id+'-'+slot+'.png')});}
  }
  for(const [id,slot,old] of [['rose','top','neon'],['aviator','top','street']]){
   await page.locator('#'+id).click();await page.waitForFunction(()=>document.querySelector('#status').textContent==='3D taslak hazır',null,{timeout:90000});
   await page.locator('#mix').click();await page.waitForFunction(()=>document.querySelector('#status').textContent==='3D taslak hazır',null,{timeout:90000});
   await page.locator('[data-slot="'+slot+'"]').selectOption(old);
   if(id==='aviator')await page.locator('[data-slot="gloves"]').selectOption('none');
   await page.locator('#applyMix').click();await page.waitForFunction(()=>document.querySelector('#status').textContent==='3D taslak hazır',null,{timeout:90000});
   assert.equal(await page.locator('[data-slot="'+slot+'"]').inputValue(),old);
   if(id==='aviator'){assert.equal(await page.locator('[data-slot="gloves"]').inputValue(),'none');await page.locator('[data-slot="gloves"]').selectOption('aviator');await page.locator('#applyMix').click();await page.waitForFunction(()=>document.querySelector('#status').textContent==='3D taslak hazır',null,{timeout:90000});}
   const pixels=await page.evaluate(()=>{const c=document.querySelector('#front'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n;});assert.ok(pixels>1000,'mixed model pixels');await page.locator('.grid').screenshot({path:path.join(out,id+'-mixed.png')});
  }
  for(const id of ['rose','aviator']){await page.locator('#'+id).click();await page.waitForFunction(()=>document.querySelector('#status').textContent==='3D taslak hazır',null,{timeout:90000});assert.equal(await page.locator('#priceList div').count(),6);await page.locator('#approveSet').click();}
  const dl=page.waitForEvent('download');await page.locator('#exportReview').click();const download=await dl;await download.saveAs(path.join(out,'synthetic-review.json'));const exported=JSON.parse(fs.readFileSync(path.join(out,'synthetic-review.json'),'utf8'));assert.equal(exported.scope,'new-collections-visual-only');assert.equal(exported.salesEnabled,false);assert.equal(exported.decisions.length,2);assert.ok(exported.decisions.every(d=>d.products.length===6));
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'passed',scope:'isolated drafts',salesEnabled:false},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),errors,shaderErrors},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();

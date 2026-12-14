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

  await page.goto(origin+'/party-lab/cosmetic-approval.html');
  const {COSMETIC_PRODUCTS}=await import('../public/party-lab/avatar-premium-catalog.mjs');
  const {FACE_PRODUCTS}=await import('../public/party-lab/avatar-face-catalog.mjs');
  const pending=COSMETIC_PRODUCTS.filter(p=>p.slot==='hair');
  assert.equal(pending.length,7);assert.equal(FACE_PRODUCTS.length,52);assert.ok(pending.every(p=>p.visualApproved));assert.ok(FACE_PRODUCTS.every(p=>p.visualApproved&&!p.saleEnabled&&p.priceKC===null));
  const decisions=[];
  async function inspect(p,decision){
   const card=page.locator('#cards [data-id="'+p.id+'"]');await card.click();
   await page.waitForFunction(()=>!document.querySelector('#approve').disabled&&document.querySelector('#status').textContent.includes('İki açıyı'),null,{timeout:90000});
   const rendered=await page.evaluate(()=>['front','side'].map(id=>{const c=document.getElementById(id),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let visible=0,h=2166136261;for(let i=0;i<d.length;i+=4){if(d[i+3])visible++;h=Math.imul(h^d[i],16777619);h=Math.imul(h^d[i+1],16777619);h=Math.imul(h^d[i+2],16777619);h=Math.imul(h^d[i+3],16777619);}return {visible,hash:h>>>0};}));
   assert.ok(rendered.every(v=>v.visible>1000),p.id+' empty render');assert.notEqual(rendered[0].hash,rendered[1].hash,p.id+' identical angles');
   await page.locator(decision==='approved'?'#approve':'#revise').click();decisions.push({id:p.id,label:p.label,character:p.character,decision});
   await page.screenshot({path:path.join(out,p.id+'.png')});
  }
  for(const ch of ['gece','golge']){
   await page.locator('#character').selectOption(ch);assert.equal(await page.locator('#cards .card').count(),pending.filter(p=>p.character===ch).length);
   for(const p of pending.filter(p=>p.character===ch))await inspect(p,'revise');
  }
  await page.locator('#face').click();
  for(const ch of ['gece','golge']){
   await page.locator('#character').selectOption(ch);await page.locator('#slot').selectOption('iris');
   assert.match(await page.locator('#page').innerText(),/11 ürün/);
   await page.waitForFunction(()=>{const cards=[...document.querySelectorAll('#cards .card')];return cards.length===6&&cards.every(c=>{const i=c.querySelector('img');return i?.complete&&i.naturalWidth>0;});},null,{timeout:90000});
   await inspect(FACE_PRODUCTS.find(p=>p.character===ch&&p.slot==='iris'&&p.style==='sapphire'),'approved');
   await page.locator('#next').click();assert.equal(await page.locator('#approve').isDisabled(),true);assert.equal(await page.locator('#cards .card').count(),5);
  }
  const dp=page.waitForEvent('download');await page.locator('#export').click();const download=await dp;
  const exported=JSON.parse(fs.readFileSync(await download.path(),'utf8'));assert.deepEqual(exported,{scope:'visual-only',salesEnabled:false,decisions});
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'cosmetic-approval',syntheticDecisions:true,hairChecks:7,faceChecks:2,exportVerified:true,salesEnabled:false},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),errors,shaderErrors},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();

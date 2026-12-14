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
  await page.goto(origin+'/party-lab/cosmetic-studio.html');
  const stage=page.locator('#stage canvas');
  async function capture(name){await stage.screenshot({path:path.join(out,name+'.png')});frames.push(name);}
  async function selectCharacter(ch){await page.locator('#'+ch).click();await page.waitForFunction(ch=>document.querySelector('#'+ch).getAttribute('aria-pressed')==='true'&&!document.querySelector('#previewMotion').disabled,ch,{timeout:90000});}
  async function angle(value){await page.locator('#angle').evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));},value);}
  const crypto=require('node:crypto');
  function blob(name){const bytes=fs.readFileSync(path.join(root,'party-lab',name));return crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');}
  assert.equal(blob('avatar-golge-hair-cards-01.mjs'),'96d16a15bfc3eff3714b8f58a8e1131cc89aee44');
  assert.equal(blob('avatar-golge-hair-cards-02.mjs'),'e5679e3a18703efc526385d5caa1c5af3c0d22c3');
  assert.equal(blob('avatar-golge-hair-curls.mjs'),'235a9bf4653610c0bf949e2aebcfcfed5a114a81');
  // Review the actual four existing collections, not new recolors.
  const catalog=await page.evaluate(async()=> (await import('/party-lab/avatar-premium-catalog.mjs?v=23')).COSMETIC_PRODUCTS);
  const checked=[],clipVariants=[],pairs=[['gece','moonlight','Uzun dalgalı'],['gece','neon','At kuyruğu'],['golge','guardian','Doğal Katmanlı'],['golge','street','Kısa Kıvırcık']];
  const savedBefore=await page.evaluate(()=>({hair:localStorage.getItem('kekip.city.hair.v1'),clothes:localStorage.getItem('kekip.city.clothing.v1')}));
  async function chooseHair(label){
   await page.locator('#hairStyles').getByRole('button',{name:label,exact:true}).click();
   await page.waitForFunction(label=>[...document.querySelectorAll('#hairStyles button')].some(b=>b.textContent===label&&b.getAttribute('aria-pressed')==='true'&&b.getAttribute('aria-busy')==='false'),label,{timeout:45000});
  }
  for(const [ch,id,hair] of pairs){
   await selectCharacter(ch);
   for(const slot of await page.locator('#premiumSlots select').all())if(await slot.inputValue()!=='none')await slot.selectOption('none');
   await chooseHair(hair);
   await page.locator('#'+id).click();
   assert.doesNotMatch(await page.locator('#collectionStatus').innerText(),/uygulanamadı|yüklenemedi/i);
   const products=catalog.filter(p=>p.character===ch&&p.collection===id);
   for(const p of products){
    const select=page.locator('#premiumSlots select[aria-label="'+p.category+'"]');
    assert.equal(await select.inputValue(),p.slot==='clip'?'none':id,p.id);
    assert.equal(p.saleEnabled,false);
   }
   await page.waitForFunction(()=>document.querySelector('#headwearAssetStatus')?.dataset.state==='original',null,{timeout:45000});
   await page.locator('#body').click();
   for(const a of [0,45,90,180]){await angle(a);await page.waitForTimeout(120);await capture(ch+'-'+id+'-'+a);}
   await angle(35);
   for(const motion of ['walk','run','jump','seated']){
    await page.locator('#previewMotion').selectOption(motion);
    await page.waitForTimeout(350);await capture(ch+'-'+id+'-'+motion);
   }
   await page.locator('#previewMotion').selectOption('idle');
   // The hair clip is an alternative to a hat, not an extra simultaneous slot.
   if(products.some(p=>p.slot==='clip')){
    const hat=page.locator('#premiumSlots select[aria-label="Şapka"]'),clip=page.locator('#premiumSlots select[aria-label="Saç aksesuarı"]');
    await hat.selectOption('none');await clip.selectOption(id);assert.equal(await clip.inputValue(),id);
    assert.doesNotMatch(await page.locator('#collectionStatus').innerText(),/uygulanamadı|yüklenemedi/i);
    await page.locator('#body').click();await angle(45);await page.waitForTimeout(150);await capture(ch+'-'+id+'-clip-full');
    await page.locator('#closeup').click();for(const a of [0,45,-45]){await angle(a);await page.waitForTimeout(150);await capture(ch+'-'+id+'-clip-'+a);}
    await page.locator('#body').click();await hat.selectOption(id);assert.equal(await clip.inputValue(),'none');clipVariants.push(id);
   }
   // Each separate product must be removable and re-applicable.
   for(const p of products){
    const slot=page.locator('#premiumSlots select[aria-label="'+p.category+'"]');
    const hat=page.locator('#premiumSlots select[aria-label="Şapka"]');
    // Hair clip and hat are intentionally mutually exclusive.
    if(p.slot==='clip')await hat.selectOption('none');
    await slot.selectOption('none');assert.equal(await slot.inputValue(),'none',p.id);
    await slot.selectOption(id);assert.equal(await slot.inputValue(),id,p.id);
    assert.doesNotMatch(await page.locator('#collectionStatus').innerText(),/uygulanamadı|yüklenemedi/i);
    if(p.slot==='clip'){await hat.selectOption(id);assert.equal(await slot.inputValue(),'none',p.id+' mutually exclusive');}
    checked.push(p.id);
   }
   await page.locator('#'+id).click();
   assert.ok(await page.locator('#premiumSlots select').evaluateAll(a=>a.every(e=>e.value==='none')));
  }
  assert.equal(new Set(checked).size,catalog.filter(p=>p.collection).length);
  assert.deepEqual(await page.evaluate(()=>({hair:localStorage.getItem('kekip.city.hair.v1'),clothes:localStorage.getItem('kekip.city.clothing.v1')})),savedBefore);
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'collection-final-quality',collections:pairs.map(p=>p[1]),productsTested:checked,clipVariants,visualApproval:false,priorModelsUnchanged:true,previewSaveUnchanged:true,frames,errors,shaderErrors},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),visualApproval:false,frames,errors,shaderErrors,failures},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();

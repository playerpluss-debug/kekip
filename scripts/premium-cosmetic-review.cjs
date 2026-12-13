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
  await page.goto(origin+'/party-lab/cosmetic-studio.html');
  const stage=page.locator('#stage canvas');
  async function capture(name){await stage.screenshot({path:path.join(out,name+'.png')});frames.push(name);}
  async function selectCharacter(ch){await page.locator('#'+ch).click();await page.waitForFunction(ch=>document.querySelector('#'+ch).getAttribute('aria-pressed')==='true'&&!document.querySelector('#previewMotion').disabled,ch,{timeout:90000});}
  async function angle(value){await page.locator('#angle').evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));},value);}
  if(JSON.parse(fs.readFileSync(path.join(root,'party-lab/premium-review-ready.json'),'utf8')).revision==='original-golge-hair-01'){
   const T=await import('three');
   const {buildScalpRayIndex}=await import('../public/party-lab/avatar-original-golge-hair.mjs');
   const geo=new T.SphereGeometry(1,24,16),mat=new T.MeshBasicMaterial({side:T.DoubleSide}),sample=new T.Mesh(geo,mat);
   sample.updateMatrixWorld(true);const index=buildScalpRayIndex(T,sample),ray=new T.Raycaster();
   for(let i=0;i<32;i++){
    const a=i*Math.PI/16,origin=new T.Vector3(3*Math.cos(a),.7,3*Math.sin(a)),direction=origin.clone().normalize().negate();
    ray.set(origin,direction);const expected=ray.intersectObject(sample,false)[0]?.point,actual=index.cast(origin,direction,new T.Vector3());
    assert.ok(expected&&actual&&expected.distanceTo(actual)<1e-6,'Scalp BVH intersection mismatch');
   }
   geo.dispose();mat.dispose();
   const timings=[];
   await selectCharacter('golge');
   for(const [id,label,hat] of [['shortNatural','Modern kesim (Fade)','guardian'],['curtainNatural','Orta ayrım (Curtain)','street']]){
    const started=Date.now();
    await page.locator('#hairStyles').getByRole('button',{name:label,exact:true}).click();
    await page.waitForFunction(label=>{const b=[...document.querySelectorAll('#hairStyles button')].find(e=>e.textContent===label);return b?.getAttribute('aria-pressed')==='true'&&b.getAttribute('aria-busy')==='false';},label,{timeout:45000});
    assert.match(await page.locator('#hairStatus').innerText(),/KEKIP özgün saç/);
    timings.push({id,selectionMs:Date.now()-started});
    assert.ok(timings.at(-1).selectionMs<10000,'Hair selection exceeded ten seconds');
    await page.locator('#closeup').click();
    for(const a of [0,45,90,180]){await angle(a);await page.waitForTimeout(120);await capture(id+'-original-'+a);}
    const slot=page.locator('#premiumSlots select[aria-label="Şapka"]');
    await slot.selectOption(hat);assert.equal(await slot.inputValue(),hat);
    await page.waitForFunction(()=>document.querySelector('#headwearAssetStatus')?.dataset.state==='original',null,{timeout:45000});
    await page.locator('#closeup').click();
    for(const a of [0,90,180]){await angle(a);await page.waitForTimeout(120);await capture(id+'-hat-'+a);}
    await slot.selectOption('none');await page.locator('#closeup').click();await angle(90);await page.waitForTimeout(120);await capture(id+'-restored');
   }
   assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
   fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'original-golge-hair',visualApproval:false,frames,errors,shaderErrors,timings,scalpIndexVerified:true},null,2));return;
  }
  const focused=process.argv.includes('--headwear-only')||process.env.KEKIP_HEADWEAR_ONLY==='1'||JSON.parse(fs.readFileSync(path.join(root,'party-lab/premium-review-ready.json'),'utf8')).revision==='asset-seating-and-hair-tuck-07'||JSON.parse(fs.readFileSync(path.join(root,'party-lab/premium-review-ready.json'),'utf8')).revision==='original-headwear-01';
  if(focused){
   for(const [ch,ids] of [['gece',['moonlight','neon']],['golge',['guardian','street']]]){
    await selectCharacter(ch);
    for(const id of ids){
     const hairLabel={moonlight:'Uzun dalgalı',neon:'At kuyruğu',guardian:'Modern kesim (Fade)',street:'Orta ayrım (Curtain)'}[id];
     const slot=page.locator('#premiumSlots select[aria-label="Şapka"]');
     await page.locator('#hairStyles').getByRole('button',{name:'Saçsız',exact:true}).click();
     await slot.selectOption(id);
     const loaded=()=>page.waitForFunction(()=>document.querySelector('#headwearAssetStatus')?.dataset.state==='original',null,{timeout:45000});
     await loaded();await page.locator('#closeup').click();
     for(const a of [0,90,180]){await angle(a);await page.waitForTimeout(120);await capture(ch+'-'+id+'-bare-'+a);}
     await page.locator('#hairStyles').getByRole('button',{name:hairLabel,exact:true}).click();
     await page.waitForFunction(label=>{const b=[...document.querySelectorAll('#hairStyles button')].find(e=>e.textContent===label);return b?.getAttribute('aria-pressed')==='true'&&b.getAttribute('aria-busy')==='false';},hairLabel,{timeout:45000});
     await loaded();assert.equal(await slot.inputValue(),id);await page.locator('#closeup').click();
     for(const a of [0,45,90,180]){await angle(a);await page.waitForTimeout(120);await capture(ch+'-'+id+'-styled-'+a);}
     await slot.selectOption('none');await page.locator('#closeup').click();await angle(90);await page.waitForTimeout(120);await capture(ch+'-'+id+'-hair-restored');
     assert.equal(await page.locator('#headwearAssetStatus').getAttribute('data-state'),'none');
    }
   }
   assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
   fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'headwear-only',originalHeadwearVerified:true,visualApproval:false,frames,errors,shaderErrors},null,2));
   return;
  }
  for(const [ch,ids] of [['gece',['moonlight','neon']],['golge',['guardian','street']]]){
   await selectCharacter(ch);await page.locator('#body').click();await capture(ch+'-base');
   // Verify real product selection and persisted preview slots before renders.
   await page.locator('#catalogPreview summary').click();
   await page.locator('#catalogCategory').selectOption('top');
   assert.equal(await page.locator('#catalogGrid button').count(),2);
   const product=page.locator('#catalogGrid button[data-product-id="avatar.'+ch+'.'+ids[0]+'.top"]');
   await product.click();
   assert.equal(await page.locator('#premiumSlots select[aria-label="Üst giyim"]').inputValue(),ids[0]);
   const first=page.locator('#presetSlots .row').first();
   await first.getByRole('button',{name:'Kaydet',exact:true}).click();
   await product.click();
   assert.equal(await page.locator('#premiumSlots select[aria-label="Üst giyim"]').inputValue(),'none');
   await first.getByRole('button',{name:/1\. Kombin.*Dolu/}).click();
   assert.equal(await page.locator('#premiumSlots select[aria-label="Üst giyim"]').inputValue(),ids[0]);
   await first.getByRole('button',{name:'Sil',exact:true}).click();
   await product.click();
   await page.locator('#catalogSearch').fill('no-such-cosmetic-qa');
   assert.equal(await page.locator('#catalogGrid button').count(),0);
   await page.locator('#catalogSearch').fill('');
   await page.locator('#catalogCategory').selectOption('all');
   await page.locator('#catalogPreview summary').click();
   for(const id of ids){
    try{
     await page.locator('#'+id).click();
     const message=await page.locator('#collectionStatus').innerText();
     assert.doesNotMatch(message,/uygulanamadı|yüklenemedi/i);
     assert.ok(await page.locator('#premiumSlots select').evaluateAll(a=>a.some(e=>e.value!=='none')));
     await page.waitForFunction(()=>document.querySelector('#headwearAssetStatus')?.dataset.state==='original',null,{timeout:45000});
     for(const a of [0,45,90,180]){await angle(a);await page.waitForTimeout(100);await capture(ch+'-'+id+'-'+a);}
     await angle(35);
     for(const motion of ['walk','run','jump','seated']){
      await page.locator('#previewMotion').selectOption(motion);await page.waitForTimeout(350);await capture(ch+'-'+id+'-'+motion);
     }
     await page.locator('#previewMotion').selectOption('idle');
     // Bald renders are useful for fit but are not representative product previews.
     const hairLabel={moonlight:'Uzun dalgalı',neon:'At kuyruğu',guardian:'Modern kesim (Fade)',street:'Orta ayrım (Curtain)'}[id];
     const hair=page.locator('#hairStyles').getByRole('button',{name:hairLabel,exact:true});
     await hair.click();
     await page.waitForFunction(label=>{
      const b=[...document.querySelectorAll('#hairStyles button')].find(e=>e.textContent===label);
      return b?.getAttribute('aria-pressed')==='true'&&b.getAttribute('aria-busy')==='false';
     },hairLabel,{timeout:45000});
     assert.equal(await page.locator('#premiumSlots select[aria-label="Şapka"]').inputValue(),id);
     await page.waitForFunction(()=>document.querySelector('#headwearAssetStatus')?.dataset.state==='original',null,{timeout:45000});
     await angle(0);await page.waitForTimeout(100);await capture(ch+'-'+id+'-styled-front');
     await angle(45);await page.waitForTimeout(100);await capture(ch+'-'+id+'-styled-45');
     await page.locator('#closeup').click();await page.waitForTimeout(100);await capture(ch+'-'+id+'-styled-face');
     await angle(90);await page.waitForTimeout(100);await capture(ch+'-'+id+'-styled-side');
     await angle(180);await page.waitForTimeout(100);await capture(ch+'-'+id+'-styled-back');
     await page.locator('#body').click();
    }catch(e){failures.push({ch,id,error:String(e)});await capture(ch+'-'+id+'-failed').catch(()=>{});}
    await page.locator('#previewMotion').selectOption('idle');
    await page.locator('#hairStyles').getByRole('button',{name:'Saçsız',exact:true}).click();
    await page.locator('#body').click();await angle(0);
    for(const slot of await page.locator('#premiumSlots select').all())if(await slot.inputValue()!=='none')await slot.selectOption('none');
   }
  }
  assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',originalHeadwearVerified:true,visualApproval:false,frames,errors,shaderErrors,failures},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),visualApproval:false,frames,errors,shaderErrors,failures},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();

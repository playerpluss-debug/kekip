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
  // Verify all three isolated Gölge prototypes without enabling catalog or city saving.
  const prototype=process.argv.includes('--golge-crop')||['golge-crop-01','golge-collection-02','golge-collection-03'].includes(JSON.parse(fs.readFileSync(path.join(root,'party-lab/premium-review-ready.json'),'utf8')).revision);
  if(prototype){
   await page.goto(origin+'/party-lab/cosmetic-studio.html');
   assert.equal(new URL(page.url()).search,'');
   await selectCharacter('golge');
   const bald=page.locator('#hairStyles').getByRole('button',{name:'Saçsız',exact:true});
   const models=[['01','golge-crop-01'],['02','golge-parted-02'],['03','golge-curly-03']];
   const labels={'01':'Modern Fade','02':'Yandan ayrılmış','03':'Kıvırcık'};
   const selectionMs={};
   async function choose(id){
    const label=labels[id];
    const t=Date.now();
    await page.locator('#hairStyles').getByRole('button',{name:label,exact:true}).click();
    await page.waitForFunction(label=>[...document.querySelectorAll('#hairStyles button')].some(b=>b.textContent===label&&b.getAttribute('aria-pressed')==='true'&&b.getAttribute('aria-busy')==='false'),label,{timeout:30000});
    assert.match(await page.locator('#hairStatus').innerText(),/Özgün 3D prototip/);
    assert.equal(await page.locator('#equipHair').isDisabled(),true);
    return Date.now()-t;
   }
   for(const [id,name] of models){
    selectionMs[id]=await choose(id);
    await page.locator('#closeup').click();
    for(const a of [0,45,90,180,-90]){await angle(a);await page.waitForTimeout(150);await capture(name+'-'+a);}
    await angle(0);await page.waitForTimeout(150);await page.screenshot({path:path.join(out,name+'-studio.png'),fullPage:false});
   }
   // Preview each prototype with the shared dye shader, then restore its authored color.
   for(const [id,name] of models){
    await choose(id);
    const palette=page.locator('#hairColors');
    for(const color of ['silver','original']){
     const dye=palette.locator('button[data-id="'+color+'"]');
     await dye.click();assert.equal(await dye.getAttribute('aria-pressed'),'true');
     await angle(45);await page.waitForTimeout(150);
     if(color==='silver')await capture(name+'-silver');
    }
   }
   await choose('01');
   await bald.click();assert.equal(await bald.getAttribute('aria-pressed'),'true');
   await capture('golge-collection-cleared');
   await choose('03');
   await selectCharacter('gece');
   for(const [id] of models)assert.equal(await page.locator('#hairStyles').getByRole('button',{name:labels[id],exact:true}).count(),0);
   await selectCharacter('golge');assert.equal(await bald.getAttribute('aria-pressed'),'true');
   assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
   fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'golge-collection-03',pageRoute:'/party-lab/cosmetic-studio.html',selectionMs,visualApproval:false,frames,errors,shaderErrors},null,2));return;
  }
  const focused=process.argv.includes('--headwear-only')||process.env.KEKIP_HEADWEAR_ONLY==='1'||JSON.parse(fs.readFileSync(path.join(root,'party-lab/premium-review-ready.json'),'utf8')).revision==='asset-seating-and-hair-tuck-07'||JSON.parse(fs.readFileSync(path.join(root,'party-lab/premium-review-ready.json'),'utf8')).revision==='original-headwear-01'||JSON.parse(fs.readFileSync(path.join(root,'party-lab/premium-review-ready.json'),'utf8')).revision==='golge-hair-reset';
  if(focused){
   for(const [ch,ids] of [['gece',['moonlight','neon']],['golge',['guardian','street']]]){
    await selectCharacter(ch);
    if(ch==='golge')assert.equal(await page.locator('#hairStyles button').count(),1);
    for(const id of ids){
     const hairLabel={moonlight:'Uzun dalgalı',neon:'At kuyruğu',guardian:'Saçsız',street:'Saçsız'}[id];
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
     const hairLabel={moonlight:'Uzun dalgalı',neon:'At kuyruğu',guardian:'Saçsız',street:'Saçsız'}[id];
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

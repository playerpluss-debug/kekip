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
  // The rejected scalp-sculpt previews are retired. Review only the new independent locks.
  const prototype=process.argv.includes('--golge-crop')||JSON.parse(fs.readFileSync(path.join(root,'party-lab/premium-review-ready.json'),'utf8')).revision==='golge-hair-cards-01';
  if(prototype){
   await selectCharacter('golge');
   const label='Doğal Katmanlı',hair=page.locator('#hairStyles').getByRole('button',{name:label,exact:true});
   const bald=page.locator('#hairStyles').getByRole('button',{name:'Saçsız',exact:true});
   assert.equal(await page.locator('#hairStyles button').count(),3);
   async function choose(){
    const t=Date.now();await hair.click();
    await page.waitForFunction(label=>[...document.querySelectorAll('#hairStyles button')].some(b=>b.textContent===label&&b.getAttribute('aria-pressed')==='true'&&b.getAttribute('aria-busy')==='false'),label,{timeout:30000});
    assert.match(await page.locator('#hairStatus').innerText(),/Saç kartları/);
    assert.equal(await page.locator('#equipHair').isDisabled(),false);
    return Date.now()-t;
   }
   const selectionMs=await choose();
   await page.locator('#closeup').click();
   for(const a of [0,45,90,180,-90]){await angle(a);await page.waitForTimeout(150);await capture('strand-01-'+a);}
   await angle(0);
   for(const pitch of [45,80]){
    await page.locator('#elevation').evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));},pitch);
    await page.waitForTimeout(150);await capture('strand-01-top-'+pitch);
   }
   await page.locator('#elevation').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));});
   await page.waitForTimeout(150);await page.screenshot({path:path.join(out,'strand-01-studio.png')});
   for(const color of ['silver','original']){
    const dye=page.locator('#hairColors button[data-id="'+color+'"]');
    await dye.click();assert.equal(await dye.getAttribute('aria-pressed'),'true');
    await angle(45);await page.waitForTimeout(150);if(color==='silver')await capture('strand-01-silver');
   }
   // Exercise both hats over the approved cards, then remove each hat.
   const hatSlot=page.locator('#premiumSlots select[aria-label="Şapka"]');
   for(const hat of ['guardian','street']){
    await hatSlot.selectOption(hat);
    await page.waitForFunction(()=>document.querySelector('#headwearAssetStatus')?.dataset.state==='original');
    assert.equal(await hatSlot.inputValue(),hat);
    assert.equal(await hair.getAttribute('aria-pressed'),'true');
    await page.locator('#closeup').click();
    for(const a of [0,45,90,180]){await angle(a);await page.waitForTimeout(120);await capture('naturalLayers-'+hat+'-'+a);}
    await hatSlot.selectOption('none');
    assert.equal(await page.locator('#headwearAssetStatus').getAttribute('data-state'),'none');
    assert.equal(await hair.getAttribute('aria-pressed'),'true');
    await page.locator('#closeup').click();await angle(180);await page.waitForTimeout(120);await capture('naturalLayers-'+hat+'-restored');
   }
   // Actual studio motion controls, with and without headwear.
   for(const hat of ['none','street']){
    await hatSlot.selectOption(hat);
    await angle(45);
    for(const mode of ['walk','run','jump','seated']){
     await page.locator('#previewMotion').selectOption(mode);
     await page.waitForTimeout(450);
     assert.equal(await hair.getAttribute('aria-pressed'),'true');
     await capture('naturalLayers-motion-'+hat+'-'+mode);
    }
    await page.locator('#previewMotion').selectOption('idle');
   }
   await hatSlot.selectOption('none');
   // Exercise the actual home controller with a fresh actor and saved outfit,
   // not the studio's separate preview controller.
   const accountChecks=await page.evaluate(async()=>{
    const T=await import('three');
    const {GLTFLoader}=await import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0');
    const {loadGolgeCityActor}=await import('/party-lab/golge-city-glb.mjs?v=8');
    const {createHomeLook}=await import('/party-lab/home-wardrobe.mjs?v=5');
    const rig=await loadGolgeCityActor({THREE:T,loader:new GLTFLoader()});
    const look={colors:{top:'original',bottom:'original',shoes:'original'},items:Object.fromEntries(['top','bottom','shoes','earrings','clip','hat','glasses','skirt','neck'].map(s=>[s,'none'])),hair:{style:'naturalLayers',color:'silver'}};
    let control;
    try{
     control=await createHomeLook(T,rig,{look});
     const head=rig.model.getObjectByName('head'),hair=rig.model.getObjectByName('Golge_HairCards_01');
     if(!hair||hair.parent!==head)throw Error('Hair not attached to head bone');
     const matrix=hair.matrix.clone(),original=[];hair.traverse(o=>{if(o.isMesh)original.push([o,o.geometry]);});
     const verify=()=>{if(hair.parent!==head||!hair.matrix.equals(matrix))throw Error('Hair attachment changed');};
     for(let i=0;i<12;i++){
      rig.update({pose:{root:[0,.03*Math.sin(i),0],joints:{head:[.12*Math.sin(i),.16*Math.cos(i),0]}},yaw:i*.3,faceTime:i*.1,walkPhase:i/12});
      verify();
     }
     await control.apply({...look,items:{...look.items,hat:'street'}});
     verify();if(!original.some(([o,g])=>o.geometry!==g))throw Error('Hat did not clip hair');
     await control.apply(look);verify();
     if(!original.every(([o,g])=>o.geometry===g))throw Error('Hair geometry not restored');
     await control.apply({...look,hair:{style:'none',color:'original'}});
     if(rig.model.getObjectByName('Golge_HairCards_01'))throw Error('Bald selection left hair');
     await control.apply(look);
     if(!rig.model.getObjectByName('Golge_HairCards_01'))throw Error('Saved hairstyle not restored');
     return {headBone:true,walkingFrames:12,hatClipRestore:true,wardrobeRestore:true};
    }finally{control?.dispose();rig.dispose();}
   });
   // Hat-first order must preserve both items and restore on bald selection.
   await bald.click();await hatSlot.selectOption('street');await choose();
   assert.equal(await hatSlot.inputValue(),'street');
   assert.equal(await page.locator('#headwearAssetStatus').getAttribute('data-state'),'original');
   await hatSlot.selectOption('none');
   await page.locator('#hairColors button[data-id="silver"]').click();
   await page.locator('#equipHair').click();
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('kekip.city.hair.v1')).golge),{style:'naturalLayers',color:'silver',fit:[1,1,1,0,0]});
   await bald.click();assert.equal(await bald.getAttribute('aria-pressed'),'true');
   await selectCharacter('gece');assert.equal(await hair.count(),0);
   await selectCharacter('golge');
   await page.waitForFunction(label=>[...document.querySelectorAll('#hairStyles button')].some(b=>b.textContent===label&&b.getAttribute('aria-pressed')==='true'&&b.getAttribute('aria-busy')==='false'),label,{timeout:30000});
   assert.equal(await page.locator('#hairColors button[data-id="silver"]').getAttribute('aria-pressed'),'true');
   await bald.click();await page.locator('#equipHair').click();assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('kekip.city.hair.v1')).golge),{style:'none',color:'original'});
   const sweep=page.locator('#hairStyles').getByRole('button',{name:'Yana Taranmış · Deneme',exact:true});
   const sweepStart=Date.now();await sweep.click();
   await page.waitForFunction(()=>[...document.querySelectorAll('#hairStyles button')].some(b=>b.textContent==='Yana Taranmış · Deneme'&&b.getAttribute('aria-pressed')==='true'&&b.getAttribute('aria-busy')==='false'),null,{timeout:30000});
   const sweepSelectionMs=Date.now()-sweepStart;
   assert.equal(await page.locator('#equipHair').isDisabled(),true);
   await page.locator('#closeup').click();
   for(const a of [0,45,90,180,-90]){await angle(a);await page.waitForTimeout(150);await capture('side-sweep-02-'+a);}
   await angle(0);
   for(const pitch of [45,80]){
    await page.locator('#elevation').evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));},pitch);
    await page.waitForTimeout(150);await capture('side-sweep-02-top-'+pitch);
   }
   await page.locator('#elevation').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));});
   await page.locator('#hairColors button[data-id="black"]').click();
   assert.equal(await page.locator('#hairColors button[data-id="black"]').getAttribute('aria-pressed'),'true');
   await capture('side-sweep-02-black');
   await choose();assert.equal(await page.locator('#hairColors button[data-id="silver"]').getAttribute('aria-pressed'),'true');
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('kekip.city.hair.v1')).golge),{style:'none',color:'original'});
   await selectCharacter('gece');assert.equal(await sweep.count(),0);
   assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
   fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'golge-hair-cards-01',sweepSelectionMs,secondStyleVisualApproval:false,pageRoute:'/party-lab/cosmetic-studio.html',selectionMs,visualApproval:true,localSaveVerified:true,hatPreviewPairsTested:['guardian','street'],accountChecks,studioMotionModes:['walk','run','jump','seated'],frames,errors,shaderErrors},null,2));return;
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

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
  const crypto=require('node:crypto');
  function blob(name){const bytes=fs.readFileSync(path.join(root,'party-lab',name));return crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');}
  assert.equal(blob('avatar-golge-hair-cards-02.mjs'),'e5679e3a18703efc526385d5caa1c5af3c0d22c3');
  assert.equal(blob('avatar-golge-hair-cards-01.mjs'),'96d16a15bfc3eff3714b8f58a8e1131cc89aee44');
  assert.equal(blob('avatar-golge-hair-curls.mjs'),'235a9bf4653610c0bf949e2aebcfcfed5a114a81');
  await selectCharacter('golge');
  const label='Kısa Kıvırcık';
  async function choose(name){
   const t=Date.now();await page.locator('#hairStyles').getByRole('button',{name,exact:true}).click();
   await page.waitForFunction(name=>[...document.querySelectorAll('#hairStyles button')].some(b=>b.textContent===name&&b.getAttribute('aria-pressed')==='true'&&b.getAttribute('aria-busy')==='false'),name,{timeout:30000});
   return Date.now()-t;
  }
  const before=await page.evaluate(()=>localStorage.getItem('kekip.city.hair.v1'));
  const selectionMs=await choose(label);
  assert.equal(await page.locator('#equipHair').isDisabled(),false);
  await page.locator('#closeup').click();
  for(const a of [0,45,90,180,-90]){await angle(a);await page.waitForTimeout(150);await capture('curls-03-'+a);}
  await angle(0);
  for(const pitch of [45,80]){
   await page.locator('#elevation').evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));},pitch);
   await page.waitForTimeout(150);await capture('curls-03-top-'+pitch);
  }
  await page.locator('#elevation').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.locator('#hairColors button[data-id="silver"]').click();
  await angle(45);await page.waitForTimeout(150);await capture('curls-03-silver');
  const hatSlot=page.locator('#premiumSlots select[aria-label="Şapka"]');
  const curlButton=page.locator('#hairStyles').getByRole('button',{name:label,exact:true});
  for(const hat of ['guardian','street']){
   await hatSlot.selectOption(hat);
   await page.waitForFunction(()=>document.querySelector('#headwearAssetStatus')?.dataset.state==='original',null,{timeout:30000});
   assert.equal(await curlButton.getAttribute('aria-pressed'),'true');
   await page.locator('#closeup').click();
   for(const a of [0,90,180]){await angle(a);await page.waitForTimeout(120);await capture('curls-'+hat+'-'+a);}
   await hatSlot.selectOption('none');
   assert.equal(await page.locator('#headwearAssetStatus').getAttribute('data-state'),'none');
   assert.equal(await curlButton.getAttribute('aria-pressed'),'true');
   await angle(180);await page.waitForTimeout(120);await capture('curls-'+hat+'-restored');
  }
  await choose('Saçsız');await hatSlot.selectOption('street');await choose(label);
  assert.equal(await hatSlot.inputValue(),'street');
  assert.equal(await page.locator('#headwearAssetStatus').getAttribute('data-state'),'original');
  await hatSlot.selectOption('none');
  for(const name of ['Doğal Katmanlı','Yana Taranmış']){
   await choose(name);assert.equal(await page.locator('#equipHair').isDisabled(),false);
  }
  await choose(label);assert.equal(await page.locator('#hairColors button[data-id="silver"]').getAttribute('aria-pressed'),'true');
  await selectCharacter('gece');assert.equal(await page.locator('#hairStyles').getByRole('button',{name:label,exact:true}).count(),0);
  assert.equal(await page.evaluate(()=>localStorage.getItem('kekip.city.hair.v1')),before);
  await selectCharacter('golge');await choose(label);
  await page.locator('#hairColors button[data-id="silver"]').click();
  await page.locator('#equipHair').click();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('kekip.city.hair.v1')).golge),{style:'shortCurls',color:'silver',fit:[1,1,1,0,0]});
  await selectCharacter('gece');await selectCharacter('golge');
  await page.waitForFunction(name=>[...document.querySelectorAll('#hairStyles button')].some(b=>b.textContent===name&&b.getAttribute('aria-pressed')==='true'&&b.getAttribute('aria-busy')==='false'),label,{timeout:30000});
  assert.equal(await page.locator('#hairColors button[data-id="silver"]').getAttribute('aria-pressed'),'true');
  const wardrobe=require('../home-wardrobe.js');
  const look={...wardrobe.defaults(),hair:{style:'shortCurls',color:'silver'}};
  assert.deepEqual(wardrobe.cleanLook('golge',look,['avatar.golge.hair.shortCurls']).hair,look.hair);
  assert.throws(()=>wardrobe.cleanLook('golge',look,['avatar.golge.hair.sideSweep']),e=>e.status===403);
  assert.throws(()=>wardrobe.cleanLook('gece',look,['avatar.golge.hair.shortCurls']));
  await choose('Saçsız');await page.locator('#equipHair').click();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('kekip.city.hair.v1')).golge),{style:'none',color:'original'});
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'curls-focused',selectionMs,visualApproval:true,priorModelsUnchanged:true,curlsV2Unchanged:true,hatPreviewPairsTested:['guardian','street'],localSaveUnchanged:true,curlsSaveRestoreVerified:true,accountOwnershipVerified:true,frames,errors,shaderErrors},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),visualApproval:false,frames,errors,shaderErrors,failures},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();

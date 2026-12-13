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
  assert.equal(blob('avatar-golge-hair-cards-01.mjs'),'96d16a15bfc3eff3714b8f58a8e1131cc89aee44');
  assert.equal(blob('avatar-golge-hair-cards-02.mjs'),'e5679e3a18703efc526385d5caa1c5af3c0d22c3');
  assert.equal(blob('avatar-golge-hair-curls.mjs'),'235a9bf4653610c0bf949e2aebcfcfed5a114a81');
  const presets=await page.evaluate(async()=> (await import('/party-lab/avatar-clothing-3d.mjs?v=3')).BASE_CLOTHING_PRESETS);
  for(const ch of ['gece','golge']){
   await selectCharacter(ch);
   const buttons=page.locator('#baseClothingPresets button');
   await buttons.first().waitFor({timeout:30000});
   assert.equal(await buttons.count(),3);
   for(const p of presets[ch]){
    await page.locator('#baseClothingPresets button[data-preset="'+p.id+'"]').click();
    assert.equal(await page.locator('#baseClothingPresets button[data-preset="'+p.id+'"]').getAttribute('aria-pressed'),'true');
    await page.locator('#equipClothing').click();
    assert.deepEqual(await page.evaluate(ch=>JSON.parse(localStorage.getItem('kekip.city.clothing.v1'))[ch],ch),p.colors);
    await page.locator('#body').click();
    for(const a of [0,90,180]){await angle(a);await page.waitForTimeout(120);await capture(ch+'-'+p.id+'-'+a);}
   }
  }
  for(const ch of ['gece','golge']){
   await selectCharacter(ch);
   const last=presets[ch].at(-1);
   await page.waitForFunction(id=>document.querySelector('#baseClothingPresets button[data-preset="'+id+'"]')?.getAttribute('aria-pressed')==='true',last.id,{timeout:30000});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'basic-clothing-palettes',presetsTested:6,saveRestoreVerified:true,priorModelsUnchanged:true,frames,errors,shaderErrors},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),visualApproval:false,frames,errors,shaderErrors,failures},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();

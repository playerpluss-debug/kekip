'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('public'),three=path.resolve('node_modules/three'),out=path.resolve('face-collection-review');
fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const isVendor=pathname.startsWith('/__three/');
 const base=isVendor?three:root;
 const file=path.resolve(base,'.'+(isVendor?pathname.slice(8):pathname));
 if(!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Access-Control-Allow-Origin','*');
 res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':/\.m?js$/.test(file)?'text/javascript':file.endsWith('.glb')?'model/gltf-binary':'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 let browser;const errors=[],shaderErrors=[],frames=[];
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1150,height:900},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(/shader error|VALIDATE_STATUS|GL_INVALID|THREE.WebGLProgram: Shader Error/i.test(m.text()))shaderErrors.push(m.text());});
  // Use installed Three.js modules, leaving game scripts and loader unchanged.
  await page.route('https://esm.sh/three@0.170.0**',async route=>{
   const p=new URL(route.request().url()).pathname.replace('/three@0.170.0','');
   const target=p||'/build/three.module.js';
   const file=path.resolve(three,'.'+target);
   if(!file.startsWith(three+path.sep)||!fs.existsSync(file))return route.abort();
   // Redirect so relative ES module imports resolve from local vendor paths.
   await route.fulfill({status:302,headers:{location:origin+'/__three'+target,'access-control-allow-origin':'*'}});
  });
  await page.goto(origin+'/party-lab/cosmetic-studio.html');
  const stage=page.locator('#stage canvas');
  for(const ch of ['gece','golge']){
   await page.locator('#'+ch).click();
   await page.waitForFunction(()=>['colors','shapes','brows'].every(id=>[...document.querySelectorAll('#'+id+' button')].length>1&&[...document.querySelectorAll('#'+id+' button')].every(b=>!b.disabled)),{},{timeout:90000});
   const before=await page.evaluate(()=>localStorage.getItem('kekip.city.face.v1'));
   for(const group of ['colors','shapes','brows']){
    const entries=await page.locator('#'+group+' button').evaluateAll(a=>a.map(b=>b.dataset.id));
    for(const id of entries){
     const b=page.locator('#'+group+' button[data-id="'+id+'"]');
     await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true');
     await page.waitForTimeout(150);const name=ch+'-'+group+'-'+id;
     await stage.screenshot({path:path.join(out,name+'.png')});frames.push(name);
    }
    await page.locator('#'+group+' button[data-id="default"]').click();
   }
   for(const [g,id] of [['colors','amethyst'],['shapes','almond'],['brows','arch']])await page.locator('#'+g+' button[data-id="'+id+'"]').click();
   await page.locator('#angle').evaluate(el=>{el.value='35';el.dispatchEvent(new Event('input',{bubbles:true}));});
   await page.waitForTimeout(200);await stage.screenshot({path:path.join(out,ch+'-combined-35.png')});
   await page.locator('#resetFace').click();
   for(const g of ['colors','shapes','brows'])assert.equal(await page.locator('#'+g+' button[data-id="default"]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('#resetFace').isDisabled(),true);
   assert.equal(await page.evaluate(()=>localStorage.getItem('kekip.city.face.v1')),before);
   await page.locator('#angle').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));});
  }
  assert.equal(frames.length,52);
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',frames,localOnly:true,visualApproval:false,errors,shaderErrors},null,2));
 }catch(e){
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),frames,errors,shaderErrors},null,2));
  console.error(e);process.exitCode=1;
 }finally{await browser?.close();server.close();}
})();

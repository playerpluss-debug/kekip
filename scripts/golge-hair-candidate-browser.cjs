// Isolated browser validation of a generated Gölge Curtain asset.
// Usage after installing playwright and three@0.170.0:
// node scripts/golge-hair-candidate-browser.cjs path/to/candidate.glb
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('public'),three=path.resolve('node_modules/three'),out=path.resolve('blender-hair-browser-review');
const candidate=path.resolve(process.argv[2]||'blender-hair-review/Golge_Curtain_Groom_Cards.glb');
assert.ok(fs.existsSync(candidate),'Candidate GLB missing');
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
  await page.locator('#golge').click();
  const styles=page.locator('#hairStyles button');
  await page.waitForFunction(()=>[...document.querySelectorAll('#hairStyles button')].some(b=>!b.disabled&&/orta ayrım|curtain/i.test(b.textContent)),{},{timeout:90000});
  const style=styles.filter({hasText:/orta ayrım|curtain/i});
  assert.equal(await style.count(),1);
  await page.locator('#hairFiles').setInputFiles({name:'Golge_Orta_Ayrim.glb',mimeType:'model/gltf-binary',buffer:fs.readFileSync(candidate)});
  await page.waitForFunction(()=>document.querySelector('#hairStatus').textContent.includes('1 uygun'));
  await style.click();
  await page.waitForFunction(()=>document.querySelector('#hairStatus').textContent.includes('Kafa kemiğine doğrudan bağlı'),{},{timeout:90000});
  assert.equal(await style.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#equipHair').isDisabled(),true,'Local review should not be equipable');
  for(const [name,angle] of [['front',0],['threequarter',35],['side',90],['back',180]]){
   await page.locator('#angle').evaluate((el,value)=>{el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},angle);
   await page.waitForTimeout(350);
   await page.locator('#stage canvas').screenshot({path:path.join(out,name+'.png')});
   frames.push(name);
  }
  for(const dye of ['black','chestnut','silver']){
   await page.locator('#hairColors button[data-id="'+dye+'"]').click();
   assert.equal(await page.locator('#hairColors button[data-id="'+dye+'"]').getAttribute('aria-pressed'),'true');
   await page.waitForTimeout(350);
   await page.locator('#stage canvas').screenshot({path:path.join(out,'dye-'+dye+'.png')});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',frames,localOnly:true,visualApproval:false,errors,shaderErrors},null,2));
 }catch(e){
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),frames,errors,shaderErrors},null,2));
  console.error(e);process.exitCode=1;
 }finally{await browser?.close();server.close();}
})();

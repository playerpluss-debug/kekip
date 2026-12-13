'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('public'),three=path.resolve('node_modules/three'),out=path.resolve('premium-product-review');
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
  const products=[];
  // Keep the product-level review separate from automatic technical approval.
  for(const ch of ['gece','golge']){
   await selectCharacter(ch);
   await page.locator('#catalogPreview summary').click();
   await page.waitForFunction(ch=>{
    const nodes=[...document.querySelectorAll('#catalogGrid button')];
    return document.querySelector('#catalogPreview').open&&nodes.length===(ch==='gece'?21:19)&&nodes.every(n=>n.dataset.productId?.startsWith('avatar.'+ch+'.'));
   },ch,{timeout:45000});
   const ids=await page.locator('#catalogGrid button').evaluateAll(nodes=>nodes.map(n=>n.dataset.productId));
   assert.equal(ids.length,ch==='gece'?21:19);
   for(const id of ids){
    const btn=page.locator('#catalogGrid button[data-product-id="'+id+'"]');
    const slot=id.split('.')[3],isHair=id.split('.')[2]==='hair',face=isHair||['earrings','clip','hat','glasses'].includes(slot);
    try{
     assert.equal(await btn.isEnabled(),true);
     await btn.click();
     await page.waitForFunction(id=>document.querySelector('#catalogGrid button[data-product-id="'+id+'"]')?.getAttribute('aria-pressed')==='true',id,{timeout:45000});
     if(isHair)await page.waitForFunction(()=>![...document.querySelectorAll('#hairStyles button')].some(b=>b.getAttribute('aria-busy')==='true'),null,{timeout:45000});
     await page.locator(face?'#closeup':'#body').click();
     await angle(face?25:15);await page.waitForTimeout(150);
     const name=id.replaceAll('.','-');
     await capture(name);
     const images=[name+'.png'];
     await angle(90);await page.waitForTimeout(100);await capture(name+'-side');images.push(name+'-side.png');
     await angle(180);await page.waitForTimeout(100);await capture(name+'-back');images.push(name+'-back.png');
     products.push({id,image:images[0],images,visualApproved:false});
     fs.writeFileSync(path.join(out,'products.json'),JSON.stringify(products,null,2));
     await btn.click();
     await page.waitForFunction(id=>document.querySelector('#catalogGrid button[data-product-id="'+id+'"]')?.getAttribute('aria-pressed')==='false',id,{timeout:45000});
    }catch(e){failures.push({id,error:String(e)});break;}
   }
   await page.locator('#catalogPreview summary').click();
  }
  assert.equal(products.length,40);
  assert.equal(frames.length,120);
  fs.writeFileSync(path.join(out,'products.json'),JSON.stringify(products,null,2));
  assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',visualApproval:false,frames,errors,shaderErrors,failures},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),visualApproval:false,frames,errors,shaderErrors,failures},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();

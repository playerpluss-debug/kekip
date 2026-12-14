'use strict';
// Guide integration on the actual City page with simulated account and local vendor modules.
const {chromium}=require('playwright'),express=require('express'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve('public'),vendor=path.resolve('node_modules/three'),out=path.resolve('city-guide-full-qa');
fs.mkdirSync(out,{recursive:true});
const app=express();app.use(express.json());
app.get('/api/city-motion/features',(_q,r)=>r.json({enabled:false}));
app.post('/api/account/avatar',(q,r)=>r.json({appearance:{character:q.get('x-city-qa-character')==='golge'?'golge':'gece',items:{}}}));
app.post('/api/account/avatar22-wardrobe',(q,r)=>r.json({character:q.body.character,active:{},slots:[]}));
app.use('/__three',express.static(vendor,{setHeaders:r=>r.setHeader('Access-Control-Allow-Origin','*')}));
// Resolve browser-native ES modules from one same-origin Three installation in this QA server.
app.use((q,r,next)=>{
 if(!q.path.endsWith('.mjs')&&q.path!=='/party-lab/city-guide-model.js')return next();
 const file=path.resolve(root,'.'+q.path);if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return next();
 const source=fs.readFileSync(file,'utf8')
 .replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/')
 .replace(/https:\/\/esm\.sh\/three@0\.170\.0\/([^'"\s?]+)(?:\?[^'"\s]*)?/g,'/__three/$1')
 .replaceAll('https://esm.sh/three@0.170.0','/__three/build/three.module.js');
 r.type('text/javascript').send(source);
});
app.use(express.static(root));

const assert=require('node:assert/strict');
(async()=>{
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 let browser;const report=[];
 try{
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const cfg of [{name:'desktop-gece',width:1280,height:800,character:'gece'},{name:'mobile-golge',width:390,height:844,character:'golge',isMobile:true,hasTouch:true}]){
  const page=await browser.newPage({viewport:{width:cfg.width,height:cfg.height},isMobile:!!cfg.isMobile,hasTouch:!!cfg.hasTouch,extraHTTPHeaders:{'x-city-qa-character':cfg.character}});
  const errors=[],warnings=[],failed=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(['warning','error'].includes(m.type())&&warnings.length<35)warnings.push(m.text());});page.on('requestfailed',r=>{if(failed.length<25)failed.push({url:r.url(),reason:r.failure()?.errorText});});
  await page.route(origin+'/party-lab/city.html?*',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(root,'party-lab/city.html'),'utf8').replace('<title>','<script type="importmap">{"imports":{"three":"/__three/build/three.module.js"}}</script><title>')}));
  await page.route('https://esm.sh/three@0.170.0**',async r=>{const p=new URL(r.request().url()).pathname.replace('/three@0.170.0','')||'/build/three.module.js';const f=path.resolve(vendor,'.'+p);if(!f.startsWith(vendor+path.sep)||!fs.existsSync(f))return r.abort();return r.fulfill({status:302,headers:{location:origin+'/__three'+p,'access-control-allow-origin':'*'}});});
  await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/**',async r=>{const p=new URL(r.request().url()).pathname.split('/build/').pop();return r.fulfill({status:302,headers:{location:origin+'/__three/build/'+p,'access-control-allow-origin':'*'}});});
  try{
   await page.goto(origin+'/party-lab/city.html?solo=1',{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>window.CityOnline&&window.CityNPCs&&window.CityGuideModel,{},{timeout:60000});
   const guide=await page.evaluate(()=>{const a=CityNPCs.list(W)[0];if(!a||!W.free(a.x,a.y))throw Error('guide inaccessible');const pos=[{x:a.x+.85,y:a.y},{x:a.x,y:a.y+.85},{x:a.x-.85,y:a.y},{x:a.x,y:a.y-.85}].find(v=>W.free(v.x,v.y)&&!W.nearby(v));if(!pos)throw Error('No accessible guide approach');Object.assign(p,pos);return {id:a.id,character:a.state.character,position:{x:a.x,y:a.y}}});
   assert.equal(guide.character,'city-guide');
   await page.waitForFunction(()=>CityGuideModel.status().status==='ready'||CityGuideModel.status().status==='error',{},{timeout:90000});
   const model=await page.evaluate(()=>CityGuideModel.status());assert.equal(model.status,'ready',model.error);assert.equal(model.frames,9);
   await page.waitForFunction(()=>cityInteractionTarget()?.action==='npcTalk',{},{timeout:30000});
   await page.screenshot({path:path.join(out,cfg.name+'-city-guide.png')});
   if(cfg.hasTouch)await page.locator('#act').tap();else await page.keyboard.press('e');
   await page.waitForFunction(()=>document.querySelector('#cityNpcDialog')?.open,{},{timeout:15000});
   await page.locator('.guide-tab').filter({hasText:'Ev ve tarz'}).click();assert.match(await page.locator('.guide-content').innerText(),/tapusu|tapusuna/i);
   await page.screenshot({path:path.join(out,cfg.name+'-guide-panel.png')});await page.locator('#cityNpcClose').click();
   assert.equal(await page.locator('#cityNpcDialog').isVisible(),false);assert.equal(await page.evaluate(()=>city30RemoteBudget.has('@npc:welcome')),false);
   assert.deepEqual(errors,[]);report.push({device:cfg.name,guide,model,result:'passed',warnings,failed});
  }catch(e){const state=await page.evaluate(()=>({position:{...p},scene:W.sceneId,near:W.nearby(p),keys:[...keys],dialog:document.querySelector('dialog[open]')?.id,avatar:window.KEKIPCity30Pilot?.stats})).catch(()=>null);report.push({device:cfg.name,error:String(e),state,errors,warnings,failed,result:'failed'});await page.screenshot({path:path.join(out,cfg.name+'-failure.png')}).catch(()=>{});}finally{await page.close();}
 }
 }finally{await browser?.close();server.close();fs.writeFileSync(path.join(out,'actual-city-report.json'),JSON.stringify(report,null,2));}
 console.log(JSON.stringify(report,null,2));if(report.some(x=>x.result!=='passed'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});

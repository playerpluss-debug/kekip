'use strict';
// Real City entry, local assets and Three. No production account or database.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const express=require('express');
const path=require('node:path');
(async()=>{
 const root=path.resolve(__dirname,'..'),app=express();
 app.use(express.json());
 app.post('/api/account/avatar',(_req,res)=>res.json(null));
 app.post('/api/account/avatar22-wardrobe',(req,res)=>res.json({character:req.body.character,active:{},slots:[]}));
 app.get('/api/city-motion/features',(_req,res)=>res.json({enabled:false,publicCity:false}));
 app.use('/api',(_req,res)=>res.status(401).json({error:'QA fixture, no account'}));
 app.use('/vendor/three/0.170.0',express.static(path.join(root,'node_modules/three')));
 app.use(express.static(path.join(root,'public')));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
 browser=await chromium.launch({headless:true,...(process.env.CITY_CHROMIUM?{executablePath:process.env.CITY_CHROMIUM}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1000,height:700}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\//,r=>r.request().url().startsWith(base)?r.continue():r.abort());
  let modelRequests=0;
  await page.route('**/Gece_V73_Uzak.glb?*',r=>++modelRequests===1?r.abort('failed'):r.continue());
  await page.goto(base+'/party-lab/city.html?solo=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>performance.getEntriesByName('kekip-city:avatar-placeholder-visible').length>0,null,{timeout:45000});
  await page.waitForFunction(()=>window.KEKIPCity30Pilot?.stats.retries>=1,null,{timeout:45000});
  await page.waitForFunction(()=>window.KEKIPCity30Pilot?.stats.draws>0&&performance.getEntriesByName('kekip-city:avatar-visible').length>0,null,{timeout:120000});
  const result=await page.evaluate(()=>({stats:window.KEKIPCity30Pilot.stats,character:selected,old:performance.getEntriesByName('kekip-city:avatar-fallback-visible').length,retryHidden:document.getElementById('avatarRetry').hidden,avatar22:city22State}));
  assert.equal(result.character,'gece');
  assert.equal(result.stats.failed,false);assert.equal(result.stats.error,null);assert.ok(result.stats.retries>=1);
  assert.equal(result.old,0);assert.equal(result.avatar22,null);assert.equal(result.retryHidden,true);assert.ok(modelRequests>=2);
  console.log('PASS: actual Gece model recovered following a failed GLB request',JSON.stringify({modelRequests,retries:result.stats.retries,draws:result.stats.draws}));
  const before=await page.evaluate(()=>({x:p.x,y:p.y}));
  await page.keyboard.down('d');await page.waitForFunction(b=>Math.hypot(p.x-b.x,p.y-b.y)>.03,before,{timeout:20000});await page.keyboard.up('d');
  console.log('PASS: movement remains available after recovery');
  let golgeRequests=0;
  await page.route('**/Golge_GUNCEL_ORTAK_CORE.glb?*',r=>++golgeRequests===1?r.abort('failed'):r.continue());
  // Activate the actual existing character-switch handler, without mutating an account.
  await page.evaluate(()=>document.getElementById('character').click());
  await page.waitForFunction(()=>selected==='golge'&&window.KEKIPCity30Pilot?.stats.retries>=2,null,{timeout:45000});
  await page.waitForFunction(()=>selected==='golge'&&avatarStatus.textContent==='Gölge hazır'&&window.KEKIPCity30Pilot?.stats.failed===false,null,{timeout:120000});
  const switched=await page.evaluate(()=>({stats:window.KEKIPCity30Pilot.stats,old:performance.getEntriesByName('kekip-city:avatar-fallback-visible').length,avatar22:city22State,button:document.getElementById('character').disabled}));
  assert.ok(golgeRequests>=2);assert.ok(switched.stats.renderer.golgeLoads>=1);assert.equal(switched.old,0);assert.equal(switched.avatar22,null);assert.equal(switched.button,false);assert.deepEqual(errors,[]);
  console.log('PASS: actual Gölge switch recovered after first GLB failed',JSON.stringify({golgeRequests,retries:switched.stats.retries}));
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

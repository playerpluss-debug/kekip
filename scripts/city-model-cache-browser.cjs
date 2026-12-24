'use strict';
// Actual City startup; only local fixture assets and simulated public appearance. No production account/data.
const assert=require('node:assert/strict');
const {chromium}=require('playwright'),express=require('express'),path=require('node:path');
const {MODEL_ASSETS}=require('../public/party-lab/city-boot-assets');
(async()=>{
 const root=path.resolve(__dirname,'..'),app=express();app.use(express.json());
 app.post('/api/account/avatar',(req,res)=>res.json({appearance:{character:req.get('x-model-cache-character')==='golge'?'golge':'gece',items:{}}}));
 app.post('/api/account/avatar22-wardrobe',(q,r)=>r.json({character:q.body.character,active:{},slots:[]}));
 const wardrobeReads={gece:0,golge:0};
 const fixtureLook={colors:{top:'lavender',bottom:'navy',shoes:'original'},items:Object.fromEntries(['top','bottom','shoes','earrings','clip','hat','glasses','skirt','neck'].map(slot=>[slot,'none'])),hair:{style:'none',color:'original'}};
 app.post('/api/account/home-wardrobe-read',(req,res)=>{wardrobeReads[req.body.character]++;res.json({character:req.body.character,saved:true,look:fixtureLook,owned:[]});});
 app.get('/api/city-motion/features',(_q,r)=>r.json({enabled:false,publicCity:false}));
 app.use('/api',(_req,res)=>res.status(401).json({error:'QA fixture, no account'}));
 app.use('/vendor/three/0.170.0',express.static(path.join(root,'node_modules/three')));
 app.use(express.static(path.join(root,'public')));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CITY_CHROMIUM?{executablePath:process.env.CITY_CHROMIUM}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:1000,height:700}});
  const page=await context.newPage();const errors=[],requests={body:0,face:0,golge:0};
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\//,r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  let faceStarted=false,faceBeforeBodyRelease=false,releaseFace,releaseLook,releaseBody,motionOverlap=false,lookStarted=false,bodyStarted=false;
  const faceRequest=new Promise(resolve=>releaseFace=resolve);
  const lookRequest=new Promise(resolve=>releaseLook=resolve),bodyRequest=new Promise(resolve=>releaseBody=resolve);
  let heldMotion=false;
  await page.route('**/api/account/home-wardrobe-read',r=>{lookStarted=true;releaseLook();return r.continue();});
  await page.route('**/avatar30-city-seating.mjs?*',async r=>{
   if(!heldMotion){heldMotion=true;let timer;await Promise.race([Promise.all([bodyRequest,faceRequest,lookRequest]),new Promise(resolve=>timer=setTimeout(resolve,30000))]);clearTimeout(timer);motionOverlap=bodyStarted&&faceStarted&&lookStarted;}
   return r.continue();
  });
  await page.route('**/Gece_Natural_50.glb?*',r=>{requests.face++;faceStarted=true;releaseFace();return r.continue();});
  await page.route('**/Gece_V73_Uzak.glb?*',async r=>{
   requests.body++;bodyStarted=true;releaseBody();
   if(requests.body===1){let timer;await Promise.race([faceRequest,new Promise(resolve=>timer=setTimeout(resolve,25000))]);clearTimeout(timer);faceBeforeBodyRelease=faceStarted;}
   await r.continue();
  });
  await page.route('**/Golge_GUNCEL_ORTAK_CORE.glb?*',r=>{requests.golge++;return r.continue();});
  async function load(character){
   await page.setExtraHTTPHeaders({'x-model-cache-character':character});
   await page.goto(origin+'/party-lab/city.html?solo=1',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(ch=>selected===ch&&window.KEKIPCity30Pilot?.stats?.renderer?.[ch+'Loads']>0&&window.KEKIPCity30Pilot.stats.draws>0&&performance.getEntriesByName('kekip-city:avatar-visible').length>0,character,{timeout:150000});
   await page.evaluate(()=>cityVerifiedModels.whenIdle());
   const audit=await page.evaluate(()=>({stats:window.KEKIPCity30Pilot.stats,selected,avatar22:city22State,old:performance.getEntriesByName('kekip-city:avatar-fallback-visible').length,ms:Math.round(performance.getEntriesByName('kekip-city:avatar-visible')[0].startTime)}));
   assert.equal(audit.selected,character);assert.equal(audit.old,0);assert.equal(audit.avatar22,null);assert.equal(audit.stats.failed,false);const rig=audit.stats.renderer;assert.equal(rig.localLookMounted,true,'Saved wardrobe must mount before first frame');assert.equal(rig.runningReady,1);assert.equal(rig.jumpingReady,1);assert.equal(rig.idleTurnReady,1);assert.equal(rig.seatingReady,1);assert.ok(Number.isFinite(rig.localPreparationMs));assert.ok(Number.isFinite(rig.localFactoryMs));
   if(character==='gece')assert.equal(audit.stats.faceCorePreview,'active');
   console.log(JSON.stringify({character,requests:{...requests},cache:audit.stats.modelCache,firstAvatarMs:audit.ms,renderer:audit.stats.renderer,bodyPrepareMs:audit.stats.geceBodyPrepareMs}));
   return audit.stats.modelCache;
  }
  const coldGece=await load('gece');assert.ok(faceBeforeBodyRelease,'Face request must start while body is still in flight');assert.ok(motionOverlap,'Body, face and saved wardrobe must start while seating module is pending');
  assert.deepEqual(requests,{body:1,face:1,golge:0});assert.equal(coldGece.writes,2);assert.equal(coldGece.networkBytes,MODEL_ASSETS[0].bytes+MODEL_ASSETS[1].bytes);
  const warmGece=await load('gece');assert.deepEqual(requests,{body:1,face:1,golge:0});assert.equal(warmGece.hits,2);assert.equal(warmGece.hitBytes,coldGece.networkBytes);assert.equal(warmGece.networkBytes,0);
  const coldGolge=await load('golge');assert.equal(requests.golge,1);assert.equal(coldGolge.networkBytes,MODEL_ASSETS[2].bytes);assert.equal(coldGolge.writes,1);
  const warmGolge=await load('golge');assert.equal(requests.golge,1);assert.equal(warmGolge.hits,1);assert.equal(warmGolge.hitBytes,coldGolge.networkBytes);assert.equal(warmGolge.networkBytes,0);
  assert.deepEqual(wardrobeReads,{gece:2,golge:2});assert.deepEqual(errors,[]);console.log('PASS: exact Gece and Golge native models, parallel model/face/wardrobe work before motion imports complete, fully saved looks and zero warm model network bytes');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

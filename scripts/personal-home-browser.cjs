'use strict';
// Real Chromium + Three.js WebGL. Local package copies replace CDN URLs only.
// Account requests use deterministic fixtures; this does NOT test real PostgreSQL.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const express=require('express'),http=require('node:http'),path=require('node:path'),fs=require('node:fs/promises');
const {Server}=require('socket.io'),homes=require('../personal-homes'),furniture=require('../home-furniture');
(async()=>{
 const out=path.resolve('home-qa');await fs.mkdir(out,{recursive:true});
 const root=path.resolve(__dirname,'../public'),app=express(),server=http.createServer(app),io=new Server(server);
 let latestFrame=null;const ns=io.of('/personal-home');ns.on('connection',s=>{s.on('home:join',(_body,ack)=>ack({ok:true,players:[],capacity:4}));s.on('home:frame',frame=>{latestFrame=frame})});
 app.use(express.json());let stored={revision:0,layout:homes.defaults([]),finishes:homes.DEFAULT_FINISHES},saveCount=0;
 app.post('/api/account/home-read',(_req,res)=>res.json({...stored,username:'qa',balance:500,owned:[],saleEnabled:false,catalog:furniture.CATALOG}));
 app.post('/api/account/home-save',(req,res)=>{try{assert.equal(req.body.revision,stored.revision);stored={revision:stored.revision+1,layout:homes.cleanLayout(req.body.layout,[]),finishes:homes.cleanFinishes(req.body.finishes)};saveCount++;res.json(stored)}catch(e){res.status(400).json({error:e.message})}});
 app.post('/api/account/home-visit',(_req,res)=>res.json({host:'qa-host',revision:stored.revision,layout:stored.layout.filter(r=>!r.stored).map(({stored,...r})=>r),finishes:stored.finishes}));
 app.use('/vendor/three',express.static(path.resolve('node_modules/three')));
 app.get('/party-lab/home-studio.html',async(_req,res)=>{const html=await fs.readFile(path.join(root,'party-lab/home-studio.html'),'utf8');res.type('html').send(html.replace('https://esm.sh/three@0.170.0/examples/jsm/geometries/RoundedBoxGeometry.js?deps=three@0.170.0','/vendor/three/examples/jsm/geometries/RoundedBoxGeometry.js').replaceAll('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0','/vendor/three/examples/jsm/loaders/GLTFLoader.js').replace('https://esm.sh/three@0.170.0','/vendor/three/build/three.module.js'))});
 app.use(express.static(root));await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const url='http://127.0.0.1:'+server.address().port+'/party-lab/home-studio.html';
 const errors=[];let page;
 async function open(options={}){const p=await browser.newPage(options);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&m.text().includes('KEKIP home preview'))errors.push(m.text())});return p}
 async function frameUntil(predicate,label,timeout=75000){const end=Date.now()+timeout;while(Date.now()<end){if(latestFrame&&predicate(latestFrame))return latestFrame;await new Promise(r=>setTimeout(r,100))}throw Error(label+' timed out; last frame '+JSON.stringify(latestFrame))}
 async function hold(p,key,predicate,label){await p.keyboard.down(key);try{return await frameUntil(predicate,label)}finally{await p.keyboard.up(key)}}
 async function actorReady(p,kind){const button=kind==='gece'?'#loadGece':'#loadGolge';latestFrame=null;await p.locator(button).click();await p.waitForFunction(id=>document.querySelector(id).getAttribute('aria-pressed')==='true'||document.querySelector('#avatarStatus').textContent.includes('yüklenemedi'),button,{timeout:90000});assert.equal(await p.locator(button).getAttribute('aria-pressed'),'true',await p.locator('#avatarStatus').textContent());await frameUntil(f=>f.kind===kind,kind+' first frame');assert.equal(await p.locator('#stage canvas').evaluate(e=>e===document.activeElement),true)}
 async function ready(p,query=''){await p.goto(url+query,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.querySelectorAll('#itemSelect option').length===26&&document.querySelector('#stage canvas')?.width>100&&document.querySelector('#error').hidden,{},{timeout:30000});assert.equal(await p.locator('#error').isVisible(),false)}
 try{
  page=await open({viewport:{width:1280,height:800}});await ready(page);await page.screenshot({path:path.join(out,'starter-desktop.png')});
  await page.locator('#toggleEdit').click();await page.locator('#itemSelect').selectOption('chair');await page.locator('#store').click();assert.equal(await page.locator('#count').textContent(),'1');await page.locator('#undo').click();assert.equal(await page.locator('#count').textContent(),'0');
  await page.locator('#finishes summary').click();await page.locator('#wallChoices [data-finish="sage"]').click();assert.equal(await page.locator('#wallChoices [data-finish="sage"]').getAttribute('aria-pressed'),'true');
  await page.locator('#openShop').click();assert.equal(await page.locator('.shopCard').count(),16);await page.locator('#collectionFilter').selectOption('midnight');assert.equal(await page.locator('.shopCard').count(),8);
  const card=page.locator('.shopCard').filter({has:page.locator('img[data-id="night-plant"]')});await card.locator('.shopThumb').click();await page.waitForFunction(()=>document.querySelector('#previewImage')?.naturalWidth===320);await page.screenshot({path:path.join(out,'furniture-shop.png')});
  await page.locator('#previewAction').click();assert.equal(await page.locator('#previewAction').textContent(),'Evime yerleştir');await page.locator('#previewAction').click();await page.waitForFunction(()=>!document.querySelector('#shop').open);await page.locator('#toggleEdit').click();await page.screenshot({path:path.join(out,'decorated-desktop.png')});
  await ready(page);await page.locator('#toggleEdit').click();assert.equal(await page.locator('#wallChoices [data-finish="sage"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#itemSelect option[value="night-plant"]').isDisabled(),false);
  await ready(page,'?account=1');await page.waitForFunction(()=>document.querySelector('#homeSync').textContent.includes('Kaydedildi.'));assert.equal(await page.locator('#itemSelect option[value="night-plant"]').isDisabled(),true);await page.locator('#toggleEdit').click();await page.locator('#finishes summary').click();await page.locator('#floorChoices [data-finish="walnut"]').click();await page.locator('#saveAccountHome').click();await page.waitForFunction(()=>document.querySelector('#homeSync').textContent.includes('Ev hesabına kaydedildi.'));assert.equal(saveCount,1);assert.equal(stored.finishes.floor,'walnut');assert.equal(stored.layout.length,9);
  // A compact valid fixture keeps software-rendered QA bounded, without mocking actors or collisions.
  stored.layout=homes.cleanLayout(stored.layout.map(r=>r.id==='chair'?{...r,x:1.4,z:2.5,turn:0}:r.id==='bed'?{...r,x:-.2,z:-1.4,turn:0}:r),[]);
  stored.revision++;
  await ready(page,'?account=1');await page.waitForFunction(()=>document.querySelector('#homeSync').textContent.includes('Kaydedildi.'));
  await page.setViewportSize({width:800,height:600});
  // Exercise the actual character GLBs through public UI, not simulated actors.
  await actorReady(page,'gece');
  await hold(page,'a',f=>f.kind==='gece'&&f.action==='walk'&&f.x<1.75,'Gece walk toward chair');
  await page.waitForFunction(()=>document.querySelector('#interact').textContent==='Otur'&&!document.querySelector('#interact').disabled);
  await page.locator('#interact').click();await frameUntil(f=>f.kind==='gece'&&f.action==='sit'&&f.item==='chair','Gece seated');await page.screenshot({path:path.join(out,'gece-seated.png')});
  await page.locator('#interact').click();await frameUntil(f=>f.action==='idle','Gece stand');
  await actorReady(page,'golge');await page.locator('#interact').click();await frameUntil(f=>f.kind==='golge'&&f.action==='sit'&&f.item==='chair','Golge seated');await page.screenshot({path:path.join(out,'golge-seated.png')});
  await page.locator('#interact').click();await frameUntil(f=>f.action==='idle','Golge stand');
  // Walk up the clear aisle to the bed's right-hand side.
  await hold(page,'w',f=>f.kind==='golge'&&f.action==='walk'&&f.z< -.55,'Golge walk toward bed');
  await page.waitForFunction(()=>document.querySelector('#interact').textContent==='Uzan'&&!document.querySelector('#interact').disabled);
  await page.locator('#interact').click();await frameUntil(f=>f.kind==='golge'&&f.action==='lie'&&f.item==='bed','Golge lie');await page.screenshot({path:path.join(out,'golge-resting.png')});
  await page.locator('#interact').click();await frameUntil(f=>f.action==='idle','Golge rise');
  console.log('HOME AVATAR PASS: actual Gece and Golge assets, keyboard movement, sitting and resting state frames');
  await ready(page,'?visit=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');await page.waitForFunction(()=>document.querySelector('#homeTitle').textContent.includes('qa-host'));assert.equal(await page.locator('#toggleEdit').isVisible(),false);assert.equal(await page.locator('#saveAccountHome').isVisible(),false);assert.equal(await page.locator('#openVisits').isVisible(),false);await page.screenshot({path:path.join(out,'guest-desktop.png')});await page.close();
  page=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});await ready(page);await page.screenshot({path:path.join(out,'starter-mobile.png')});await page.locator('#toggleEdit').click();await page.locator('#openShop').click();await page.waitForFunction(()=>document.querySelectorAll('.shopCard').length===16);await page.screenshot({path:path.join(out,'shop-mobile.png')});assert.ok(await page.locator('#shop').evaluate(e=>e.getBoundingClientRect().width<=innerWidth));assert.deepEqual(errors,[]);
  console.log('HOME BROWSER PASS: WebGL starter, storage/undo, finish persistence, 16 products, 3D thumbnail, local/account isolation, mocked save and guest restrictions, mobile');
 }catch(e){console.error('HOME BROWSER FAIL',e,errors);if(page&&!page.isClosed())await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw e}finally{await browser.close();await new Promise(resolve=>io.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
// Game Center integration on the actual City page with simulated account and local vendor modules.
const {chromium}=require('playwright'),express=require('express'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve('public'),vendor=path.resolve('node_modules/three'),out=path.resolve('game-center-qa');
fs.mkdirSync(out,{recursive:true});
const app=express();app.use(express.json());
app.get('/api/city-motion/features',(_q,r)=>r.json({enabled:false}));
app.post('/api/account/avatar',(q,r)=>r.json({appearance:{character:q.get('x-city-qa-character')==='golge'?'golge':'gece',items:{}}}));
app.post('/api/account/avatar22-wardrobe',(q,r)=>r.json({character:q.body.character,active:{},slots:[]}));
app.use('/__three',express.static(vendor));
// Resolve browser-native ES modules from one same-origin Three installation in this QA server.
app.use((q,r,next)=>{
 if(!q.path.endsWith('.mjs'))return next();
 const file=path.resolve(root,'.'+q.path);if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return next();
 const source=fs.readFileSync(file,'utf8')
 .replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/')
 .replace(/https:\/\/esm\.sh\/three@0\.170\.0\/([^'"\s?]+)(?:\?[^'"\s]*)?/g,'/__three/$1');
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
  await page.route(origin+'/socket.io/socket.io.js',r=>r.fulfill({contentType:'application/javascript',body:`
   window.io=()=>{const handlers={};let state=null;const api={connected:false,on(e,fn){handlers[e]=fn;return this;},timeout(){return this;},connect(){this.connected=true;queueMicrotask(()=>handlers.connect?.());},disconnect(){this.connected=false;handlers.disconnect?.();},emit(e,d,ack){
    if(e==='arena:resume'){ack(null,{ok:false,error:'Kayıtlı lobi yok.'});return;}
    if(e==='arena:city-rooms'){ack(null,{ok:true,rooms:[]});return;}
    if(e==='arena:create'){state={code:'ABC23',cityLobby:true,phase:'lobby',settings:{games:['reflex'],rounds:6},availableGames:[{id:'reflex',title:'Refleks Testi'}],host:'qa',you:'qa',players:[{username:'qa',slot:0,online:true,ready:false}],serverTime:Date.now()};}
    if(e==='arena:ready'&&state)state.players[0].ready=d.ready;
    if(e==='arena:leave'){state=null;ack(null,{ok:true});return;}
    ack(null,{ok:true});if(state)handlers['arena:state']?.(JSON.parse(JSON.stringify(state)));
   }};return api;};
  `}));
  await page.route(origin+'/party-lab/city.html?*',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(root,'party-lab/city.html'),'utf8').replace('<title>','<script type="importmap">{"imports":{"three":"/__three/build/three.module.js"}}</script><title>')}));
  await page.route('https://esm.sh/three@0.170.0**',async r=>{const p=new URL(r.request().url()).pathname.replace('/three@0.170.0','')||'/build/three.module.js';const f=path.resolve(vendor,'.'+p);if(!f.startsWith(vendor+path.sep)||!fs.existsSync(f))return r.abort();return r.fulfill({status:302,headers:{location:origin+'/__three'+p,'access-control-allow-origin':'*'}});});
  await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/**',async r=>{const p=new URL(r.request().url()).pathname.split('/build/').pop();return r.fulfill({status:302,headers:{location:origin+'/__three/build/'+p,'access-control-allow-origin':'*'}});});
  try{
   await page.goto(origin+'/party-lab/city.html?solo=1',{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>window.KEKIPCity30Pilot?.stats?.draws>0||window.KEKIPCity30Pilot?.stats?.failed,{},{timeout:90000});
   assert.ok(await page.evaluate(()=>window.KEKIPCity30Pilot.stats.draws>0),'Native avatar not rendered: '+JSON.stringify(await page.evaluate(()=>window.KEKIPCity30Pilot.stats)));
   assert.equal(await page.evaluate(()=>selected),cfg.character);
   // Put the player at the real exterior doorway, not inside the destination.
   const door=await page.evaluate(()=>{const target=W.objects.find(o=>o.action==='games');if(!target||!W.free(target.entry.x,target.entry.y))throw Error('Missing exterior doorway');Object.assign(p,target.entry);return {...p};});
   await page.waitForFunction(()=>W.nearby(p)?.action==='games');
   await page.keyboard.press('e');
   await page.waitForFunction(()=>W.sceneId==='game-center-interior');
   await page.waitForFunction(()=>['ready','partial','failed'].includes(window.CityGameCenterInterior.status().phase),{},{timeout:90000});
   const assetStatus=await page.evaluate(()=>CityGameCenterInterior.status());assert.equal(assetStatus.phase,'ready');assert.equal(assetStatus.ready,16);
   assert.equal(await page.evaluate(()=>document.querySelector('dialog[open]')===null),true);
   await page.keyboard.down('ArrowRight');await page.keyboard.down('ArrowUp');
   try{await page.waitForFunction(()=>W.nearby(p)?.kind==='game-terminal',{},{timeout:25000});}finally{await page.keyboard.up('ArrowRight');await page.keyboard.up('ArrowUp');}
   const hudAudit=await page.evaluate(()=>{const bag=document.getElementById('cityInventoryOpen'),chat=[...document.querySelectorAll('button')].find(el=>el.textContent.trim().replace(/^\s*[^\p{L}]+/u,'')==='Sohbet'&&el.getBoundingClientRect().width>0);if(!bag||!chat)return {checked:false};const a=bag.getBoundingClientRect(),b=chat.getBoundingClientRect();if(!a.width||!a.height)return {checked:false};return {checked:true,overlap:a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top};});assert.ok(!hudAudit.overlap,'Inventory overlaps chat');
   await page.screenshot({path:path.join(out,cfg.name+'-actual-room.png')});
   if(cfg.hasTouch)await page.locator('#act').tap();else await page.keyboard.press('e');
   await page.waitForFunction(()=>document.querySelector('#game-terminal')?.open);
   assert.equal(await page.locator('#game-list .gc-card').count(),14);assert.equal(await page.locator('#game-list [aria-disabled=true]').count(),13);assert.equal(await page.locator('#game-list a[href]').count(),0);assert.equal(await page.locator('#game-list button[data-game-id=arena]').count(),1);assert.equal(await page.locator('.gc-filter').count(),0);const beforeGame=page.url();await page.locator('#game-list .gc-card').first().click({force:true});assert.equal(page.url(),beforeGame);
   await page.waitForFunction(()=>[...document.querySelectorAll('#game-list img')].every(i=>i.complete&&i.naturalWidth>0));
   await page.screenshot({path:path.join(out,cfg.name+'-actual-panel.png')});
   const beforeLobby=await page.evaluate(()=>({x:p.x,y:p.y,scene:W.sceneId}));
   await page.locator('#game-list button[data-game-id=arena]').click();
   await page.waitForFunction(()=>document.querySelector('.gca-entry')&&!document.querySelector('.gca-entry').hidden);
   await page.locator('.gca-entry form').first().locator('button[type=submit]').click();
   await page.waitForFunction(()=>document.querySelector('#game-terminal .cal-embedded')&&!document.querySelector('#game-terminal .cal-embedded').hidden);
   assert.equal(await page.locator('#game-terminal .cal-slot').count(),8);
   assert.equal(page.url(),beforeGame);
   await page.locator('#game-terminal .cal-ready').click();
   await page.waitForFunction(()=>document.querySelector('#game-terminal .cal-ready')?.dataset.ready==='true');
   await page.locator('#game-terminal .cal-back').click();
   await page.waitForFunction(()=>document.querySelector('#game-terminal').open&&!document.querySelector('#game-terminal').classList.contains('gc-arena-open'));
   assert.equal(page.url(),beforeGame);
   assert.deepEqual(await page.evaluate(()=>({x:p.x,y:p.y,scene:W.sceneId})),beforeLobby);
   await page.locator('#game-close').click();
   await page.waitForFunction(()=>!document.querySelector('#game-terminal').open);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const beforeExit=await page.evaluate(()=>({...p}));
   await page.keyboard.down('ArrowLeft');await page.keyboard.down('ArrowDown');
   try{await page.waitForFunction(before=>W.sceneId==='city'||Math.hypot(p.x-before.x,p.y-before.y)>.15,beforeExit,{timeout:12000});await page.waitForFunction(()=>W.sceneId==='city'||W.nearby(p)?.kind==='exit',{},{timeout:25000});}finally{await page.keyboard.up('ArrowLeft');await page.keyboard.up('ArrowDown');}
   if(await page.evaluate(()=>W.sceneId)!=='city'){if(cfg.hasTouch)await page.locator('#act').tap();else await page.keyboard.press('e');}
   await page.waitForFunction(()=>W.sceneId==='city');
   const returned=await page.evaluate(()=>({...p}));assert.ok(Math.hypot(returned.x-door.x,returned.y-door.y)<.1);
   assert.deepEqual(errors,[]);report.push({device:cfg.name,assetStatus,door,returned,result:'passed'});
  }catch(e){const state=await page.evaluate(()=>({position:{...p},scene:W.sceneId,near:W.nearby(p),keys:[...keys],dialog:document.querySelector('dialog[open]')?.id,avatar:window.KEKIPCity30Pilot?.stats})).catch(()=>null);report.push({device:cfg.name,error:String(e),state,errors,warnings,failed,result:'failed'});await page.screenshot({path:path.join(out,cfg.name+'-failure.png')}).catch(()=>{});}finally{await page.close();}
 }
 }finally{await browser?.close();server.close();fs.writeFileSync(path.join(out,'actual-city-report.json'),JSON.stringify(report,null,2));}
 console.log(JSON.stringify(report,null,2));if(report.some(x=>x.result!=='passed'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});

'use strict';
// Game Center integration on the actual City page with simulated account and local vendor modules.
const {chromium}=require('playwright'),express=require('express'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve('public'),vendor=path.resolve('node_modules/three'),out=path.resolve('game-center-qa');
fs.mkdirSync(out,{recursive:true});
const app=express();app.use(express.json());
app.get('/api/city-motion/features',(_q,r)=>r.json({enabled:false}));
app.post('/api/account/avatar',(q,r)=>r.json({appearance:{character:q.get('x-city-qa-character')==='golge'?'golge':'gece',items:{}}}));
app.post('/api/account/avatar22-wardrobe',(q,r)=>r.json({character:q.body.character,active:{},slots:[]}));
app.use('/api',(_q,r)=>r.status(401).json({error:'QA fixture, no account'}));
app.use('/vendor/three/0.170.0',express.static(vendor));
app.use(express.static(root));

const assert=require('node:assert/strict');
(async()=>{
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 let browser;const report=[];
 try{
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({...(process.env.CITY_CHROMIUM?{executablePath:process.env.CITY_CHROMIUM}:{}),args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const cfg of [{name:'desktop-gece',width:1280,height:800,character:'gece'},{name:'mobile-golge',width:390,height:844,character:'golge',isMobile:true,hasTouch:true}]){
  const page=await browser.newPage({viewport:{width:cfg.width,height:cfg.height},isMobile:!!cfg.isMobile,hasTouch:!!cfg.hasTouch,extraHTTPHeaders:{'x-city-qa-character':cfg.character}});
  const errors=[],warnings=[],failed=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(['warning','error'].includes(m.type())&&warnings.length<35)warnings.push(m.text());});page.on('requestfailed',r=>{if(failed.length<25)failed.push({url:r.url(),reason:r.failure()?.errorText});});
  await page.route(/^https?:\/\//,r=>r.request().url().startsWith(origin)?r.continue():r.abort());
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
  try{
   await page.goto(origin+'/party-lab/city.html?solo=1',{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(character=>selected===character&&window.KEKIPCity30Pilot?.stats?.draws>0&&window.KEKIPCity30Pilot.stats.renderer?.[character+'Loads']>0&&performance.getEntriesByName('kekip-city:avatar-visible').length>0,cfg.character,{timeout:150000});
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
   try{await page.waitForFunction(()=>W.nearby(p)?.kind==='game-terminal',{},{timeout:75000});}finally{await page.keyboard.up('ArrowRight');await page.keyboard.up('ArrowUp');}
   await page.locator('#cityInventoryOpen').waitFor({state:'visible'});
   await page.locator('#citySpeechButton').waitFor({state:'visible'});
   const hudAudit=await page.evaluate(()=>{
    const bag=document.getElementById('cityInventoryOpen'),chat=document.getElementById('citySpeechButton');
    const measure=()=>{const a=bag.getBoundingClientRect(),b=chat.getBoundingClientRect();return {
     visible:a.width>0&&a.height>0&&b.width>0&&b.height>0,
     inViewport:a.left>=0&&a.top>=0&&a.right<=innerWidth&&a.bottom<=innerHeight,
     gap:Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom),
     bag:{left:a.left,right:a.right,top:a.top,bottom:a.bottom},chat:{left:b.left,right:b.right,top:b.top,bottom:b.bottom}
    };};
    const normal=measure(),original=chat.textContent;
    let unread;try{chat.textContent='Sohbet (99)';unread=measure();}finally{chat.textContent=original;}
    return {normal,unread};
   });
   for(const [label,audit] of Object.entries(hudAudit)){assert.ok(audit.visible&&audit.inViewport&&audit.gap>=8,'Inventory/chat clearance ('+label+'): '+JSON.stringify(audit));}
   await page.screenshot({path:path.join(out,cfg.name+'-actual-room.png')});
   if(cfg.hasTouch)await page.locator('#act').tap();else await page.keyboard.press('e');
   await page.waitForFunction(()=>document.querySelector('#game-terminal')?.open);
   assert.equal(await page.locator('#game-list .gc-card').count(),2);
   assert.equal(await page.locator('#game-list .gc-card:visible').count(),2);
   assert.equal(await page.locator('#game-list img').count(),1);
   assert.equal(await page.locator('#game-list [aria-disabled=true]').count(),0);
   assert.equal(await page.locator('#game-list button[data-game-id=kekipoly]').count(),1);
   assert.equal(await page.locator('#game-list [data-game-id=kekipoly] strong').textContent(),'Kekipoly');
   assert.equal(await page.locator('#game-list a[data-game-id=element] strong').textContent(),'Element Tapınağı');
   assert.equal(await page.locator('#game-list a[data-game-id=element]').getAttribute('href'),'/element/index.html');
   await page.waitForFunction(()=>{const img=document.querySelector('[data-game-id=element] img');return img?.complete&&img.naturalWidth>0;});
   assert.equal(await page.locator('[data-game-id=element] img').getAttribute('src'),'/element/cover.svg');
   const lobby=await page.request.get(origin+'/party-lab/arena-world-lobby.html');
   assert.ok(lobby.ok());assert.match(await lobby.text(),/<title>Kekipoly · Oda<\/title>/);
   await page.screenshot({path:path.join(out,cfg.name+'-actual-panel.png')});
   await page.locator('#game-close').click();
   await page.waitForFunction(()=>!document.querySelector('#game-terminal').open);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const beforeExit=await page.evaluate(()=>({...p}));
   await page.keyboard.down('ArrowLeft');await page.keyboard.down('ArrowDown');
   try{await page.waitForFunction(before=>W.sceneId==='city'||Math.hypot(p.x-before.x,p.y-before.y)>.15,beforeExit,{timeout:12000});await page.waitForFunction(()=>W.sceneId==='city'||W.nearby(p)?.kind==='exit',{},{timeout:75000});}finally{await page.keyboard.up('ArrowLeft');await page.keyboard.up('ArrowDown');}
   if(await page.evaluate(()=>W.sceneId)!=='city'){if(cfg.hasTouch)await page.locator('#act').tap();else await page.keyboard.press('e');}
   await page.waitForFunction(()=>W.sceneId==='city');
   const returned=await page.evaluate(()=>({...p}));assert.ok(Math.hypot(returned.x-door.x,returned.y-door.y)<.1);
   assert.deepEqual(errors,[]);report.push({device:cfg.name,assetStatus,hudAudit,door,returned,result:'passed'});
  }catch(e){const state=await page.evaluate(()=>({position:{...p},scene:W.sceneId,near:W.nearby(p),keys:[...keys],dialog:document.querySelector('dialog[open]')?.id,avatar:window.KEKIPCity30Pilot?.stats})).catch(()=>null);report.push({device:cfg.name,error:String(e),state,errors,warnings,failed,result:'failed'});await page.screenshot({path:path.join(out,cfg.name+'-failure.png')}).catch(()=>{});}finally{await page.close();}
 }
 }finally{await browser?.close();server.close();fs.writeFileSync(path.join(out,'actual-city-report.json'),JSON.stringify(report,null,2));}
 console.log(JSON.stringify(report,null,2));if(report.some(x=>x.result!=='passed'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});

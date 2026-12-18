'use strict';
const {chromium}=require('playwright'),express=require('express'),http=require('node:http'),{Server}=require('socket.io'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {attachArenaWorldLive}=require('../arena-world-live');
(async()=>{
 const root=path.resolve('public'),app=express();
 for(const page of ['arena-world-preview.html','arena-world-lobby.html'])app.get('/party-lab/'+page,(_q,r)=>r.type('html').send(fs.readFileSync(path.join(root,'party-lab',page),'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/').replace('"imports":{','"imports":{"https://cdn.jsdelivr.net/npm/three@0.170.0/":"/__three/",')));
 app.get('/merchant-qa',(_q,res)=>res.type('html').send('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+fs.readFileSync(path.join(root,'party-lab','arena-world-preview.html'),'utf8').match(/<style[\s\S]*?<\/style>/g).join('')+'<link rel="stylesheet" href="/party-lab/arena-world-modern.css"><link rel="stylesheet" href="/party-lab/kekipoly.css"><link rel="stylesheet" href="/party-lab/crown.css"><link rel="stylesheet" href="/party-lab/crown-festival.css"><body class="live-arena kp-clock-visible"><section id="economy-panel" hidden></section><section id="crown-shop" class="crown-shop" hidden></section></body>'));
 app.use('/__three',express.static(path.resolve('node_modules/three')));app.use(express.static(root));
 const server=http.createServer(app),io=new Server(server);
 const accounts={async socketAccount(s){const id=/arenaQA=([ab])(?:;|$)/.exec(s.request.headers.cookie||'')?.[1];if(!id)throw Error('unauthorized');return {id,username:id==='a'?'Uzun oyuncu ismi masaüstü':'Mobil oyuncu',onboarded:true}},sessionToken:r=>r.get('cookie')};
 // The software-rendered CI clients can take longer than a real turn. Drive only the
 // isolated test server clock after lobby setup; production timers remain unchanged.
 let clock=null;const now=()=>clock??Date.now();const advance=ms=>{assert.ok(clock!==null&&Number.isFinite(ms)&&ms>0);clock+=ms};
 const live=attachArenaWorldLive(io,accounts,{now});let browser;const errors=[],pages=[];
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  async function open(id,mobile){const ctx=await browser.newContext({hasTouch:mobile,deviceScaleFactor:mobile?3:1,viewport:mobile?{width:390,height:844}:{width:1100,height:760}});await ctx.addCookies([{name:'arenaQA',value:id,url:base}]);const p=await ctx.newPage();pages.push(p);p.setDefaultTimeout(90000);p.on('requestfailed',r=>console.error(r.url().slice(0,140),r.failure()));p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))});p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});await p.goto(base+'/party-lab/arena-world-lobby.html');await p.locator('#entry').waitFor({state:'visible'});return p;}
  // Public practice catalog, including stale bookmarks, uses the production pool.
  {
   const p=await browser.newPage({viewport:{width:390,height:844}});
   try{
    for(const suffix of ['', '=reflex','=length','=timing']){
     await p.goto(base+'/party-lab/arena-world-preview.html?practice'+suffix);
     const menu=p.locator('.kp-lessons');await menu.waitFor({state:'visible'});
     const links=await menu.locator('a[href^="?practice="]').evaluateAll(a=>a.map(n=>n.getAttribute('href').split('=')[1]));
     assert.deepEqual(links,require('../arena-world-live').ORDER);
     if(suffix)assert.match(await menu.innerText(),/artık aktif değil/);
    }
   }finally{await p.close();}
  }
  // Guaranteed shop case, independent of the random dice in the live match.
  // Use the real economy ledger and UI, including all eighteen actual catalog items.
  {
   const seats=[{slot:0,node:1},{slot:1,node:1}],race=require('../arena-world-crown').createRace(seats,5,(lo,hi)=>lo,60,{branching:true,stockRandom:lo=>lo});
   seats[0].node=5;race.arrive(seats[0],[4,5]);const economy=race.snapshot();assert.equal(economy.offer.shop,true);
   fs.mkdirSync('arena-world-live-qa',{recursive:true});
   const fixture=await browser.newPage({viewport:{width:1100,height:760}});fixture.on('pageerror',e=>errors.push(e.message));
   try{
    await fixture.goto(base+'/merchant-qa');
    await fixture.evaluate(async economy=>{
     const {crownUI}=await import('/party-lab/crown-ui.mjs'),{crownNodes}=await import('/party-lab/crown-routes.mjs');
     const now=performance.now(),state={id:'merchant-qa',matchId:'merchant-qa',connected:true,you:0,activeSlot:0,turn:1,round:1,maxRounds:5,phase:'property-action',serverTime:1000,received:now,offlineDeadline:61000,players:[{slot:0,name:'QA',node:5},{slot:1,name:'QA 2',node:1}],economy};
     window.shopRequests=[];window.merchantUI=crownUI({host:document.getElementById('economy-panel'),shopHost:document.getElementById('crown-shop'),nodes:crownNodes,focus(){},send(action,extra,done){window.shopRequests.push({action,...extra});done({ok:true});}});
     window.merchantUI.update(state);window.merchantUI.frame(now);
     const T=await import('/__three/build/three.module.js');
     const {workshop}=await import('/party-lab/crown-workshop.mjs');
     const atelier=workshop(T,new T.Group(),crownNodes,false),renderer=new T.WebGLRenderer();
     window.paintItem=()=>{
      atelier.frame(performance.now(),state,renderer);
      const c=document.querySelector('.kp-shop-feature-art canvas');
      const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return pixels.filter((v,i)=>i%4===3&&v>0).length;
     };
    },economy);
    const shop=fixture.locator('#crown-shop'),strip=shop.locator('.kp-shop-strip button');
    await shop.waitFor({state:'visible'});assert.equal(await strip.count(),5);
    for(const viewport of [{width:1100,height:760},{width:390,height:844},{width:320,height:568}]){
     await fixture.setViewportSize(viewport);
     for(let i=0;i<economy.offer.stock.items.length;i++){await strip.nth(i).click();assert.ok(await fixture.evaluate(()=>paintItem())>500,'Model '+i+' must be visible');assert.equal(await shop.locator('.kp-shop-feature strong').textContent(),economy.catalog[economy.offer.stock.items[i]].name);assert.equal(await strip.nth(i).getAttribute('aria-pressed'),'true');assert.equal(await shop.locator('.kp-shop-feature-art svg.kp-relief-art').count(),1);}
     await strip.nth(4).click();await fixture.evaluate(()=>paintItem());const box=await shop.boundingBox();assert.ok(box&&box.x>=-.5&&box.y>=-.5&&box.x+box.width<=viewport.width+.5&&box.y+box.height<=viewport.height+.5,'Merchant outside viewport');
     const layout=await shop.evaluate(el=>{const strip=el.querySelector('.kp-shop-strip'),buy=el.querySelector('.kp-shop-buy'),footer=el.querySelector('.crown-shop-footer');return {rowsBottom:Math.max(...Array.from(strip.querySelectorAll('button'),b=>b.getBoundingClientRect().bottom)),buyTop:buy.getBoundingClientRect().top,buyBottom:buy.getBoundingClientRect().bottom,footerTop:footer.getBoundingClientRect().top,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight};});
     assert.ok(layout.rowsBottom<=layout.buyTop+.5&&layout.buyBottom<=layout.footerTop+.5,'Merchant controls overlap: '+JSON.stringify(layout));
     await shop.locator('.kp-shop-buy').click({trial:true,timeout:5000});
     await shop.locator('#eco-finish').click({trial:true,timeout:5000});
     await fixture.screenshot({path:'arena-world-live-qa/merchant-fixture-'+viewport.width+'.png'});
    }
    await shop.locator('.kp-shop-buy').click();assert.deepEqual(await fixture.evaluate(()=>window.shopRequests.at(-1)),{action:'shop',item:3});
    await shop.locator('#eco-finish').click();assert.deepEqual(await fixture.evaluate(()=>window.shopRequests.at(-1)),{action:'finish'});
    console.log('Merchant guaranteed fixture: five stocked cards, 3 viewport sizes, selection, purchase and finish verified.');
    await fixture.goto(base+'/merchant-qa');
    await fixture.evaluate(async economy=>{
     const {createLiveHud}=await import('/party-lab/crown-live-hud.mjs'),{crownNodes}=await import('/party-lab/crown-routes.mjs');
     economy.offer=null;economy.duel=null;economy.used=false;economy.crowns=[1,20];economy.players[0].items=[2,9];economy.players[0].targets={2:[1]};
     const state={matchId:'plan-qa',connected:true,you:0,activeSlot:1,turn:1,round:1,maxRounds:5,phase:'await-roll',players:[{slot:0,name:'QA',node:6,online:true},{slot:1,name:'Rakip',node:3,online:true}],economy};
     window.planCommands=[];window.planFocus=[];
     const hud=createLiveHud({nodes:crownNodes,decorate(){},guide(){},focus(node){window.planFocus.push(node.id);},send(action,extra,done){window.planCommands.push({action,...extra});done({ok:true});}});
     window.planState=state;window.planHud=hud;hud.update(state);
    },economy);
    const slot=fixture.locator('[data-hud-key="slot-0"]'),itemPanel=fixture.locator('.kp-hud-item-action');
    await slot.click();await itemPanel.locator('button').filter({hasText:'Rakip'}).click();
    assert.deepEqual(await fixture.evaluate(()=>window.planCommands),[]);assert.deepEqual(await fixture.evaluate(()=>window.planFocus),[3]);
    await fixture.evaluate(()=>{window.planState={...window.planState,activeSlot:0,turn:2};window.planHud.update(window.planState);});
    assert.equal(await slot.getAttribute('aria-pressed'),'true');
    await itemPanel.locator('button').filter({hasText:'Rakip'}).click();assert.deepEqual(await fixture.evaluate(()=>window.planCommands),[{action:'use',item:2,toSlot:1}]);
    await fixture.evaluate(()=>{window.planState={...window.planState,activeSlot:1,turn:3,round:2};window.planHud.update(window.planState);});
    await fixture.locator('[data-hud-key="crown-plan"]').click();
    const plan=fixture.locator('.kp-hud-plan');assert.match(await plan.textContent(),/En kısa yürüyüş · 1 adım/);assert.match(await plan.textContent(),/9 can geçiş bedeli/);
    for(const viewport of [{width:1100,height:760},{width:390,height:844},{width:320,height:568}]){
     await fixture.setViewportSize(viewport);const box=await plan.boundingBox();assert.ok(box&&box.x>=-.5&&box.y>=-.5&&box.x+box.width<=viewport.width+.5&&box.y+box.height<=viewport.height+.5,'Planner outside viewport');
     await plan.getByRole('button',{name:'Kapat',exact:true}).click({trial:true,timeout:5000});
     await fixture.screenshot({path:'arena-world-live-qa/strategy-fixture-'+viewport.width+'.png'});
    }
    await plan.getByRole('button',{name:'Kapat',exact:true}).click();assert.equal(await plan.count(),0);
    console.log('Strategy fixture: waiting target inspection, explicit use on own turn, route cost and three viewport sizes verified.');

   }finally{await fixture.close();}
  }
  const a=await open('a',false),b=await open('b',true);
  async function fits(p,ids){
   // A viewport resize and entrance animation can take several frames. Require stable final bounds.
   try{await p.waitForFunction(ids=>{const h=innerHeight,w=innerWidth;return document.documentElement.scrollHeight<=h+1&&document.body.scrollHeight<=h+1&&ids.every(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=-1&&r.bottom<=h+1&&r.left>=-1&&r.right<=w+1})},ids,{timeout:4000});}
   catch(e){console.error('Lobby bounds',await p.evaluate(ids=>({viewport:[innerWidth,innerHeight],scroll:[document.documentElement.scrollHeight,document.body.scrollHeight],controls:ids.map(id=>{const r=document.getElementById(id).getBoundingClientRect();return [id,r.x,r.y,r.width,r.height]})}),ids));throw e}
  }
  for(const p of [a,b])await fits(p,['create','join','code','rounds']);
  await b.setViewportSize({width:320,height:568});await fits(b,['create','join','code','rounds']);await b.setViewportSize({width:390,height:844});
  await a.locator('#create').click();await a.locator('#room').waitFor({state:'visible'});const code=await a.locator('#room-code').textContent();await b.locator('#code').fill(code);await b.locator('#join').click();await b.locator('#room').waitFor({state:'visible'});
  for(const p of [a,b])await fits(p,['players','copy','ready','start','leave','character']);
  await b.setViewportSize({width:320,height:568});await fits(b,['players','copy','ready','start','leave','character']);
  await b.locator('.lobby-talk summary').click();await fits(b,['talk','players','ready']);await b.locator('.lobby-talk summary').click();
  await b.setViewportSize({width:390,height:844});
  await b.waitForTimeout(350);await b.locator('#character').selectOption('golge');await b.waitForTimeout(400);await a.evaluate(()=>window.qaPortrait=document.querySelector('#players .seat-portrait canvas'));await a.locator('#ready').click();await b.locator('#ready').click();await a.locator('#start').waitFor({state:'visible'});await a.waitForFunction(()=>!document.querySelector('#start').disabled);assert.equal(await a.evaluate(()=>window.qaPortrait===document.querySelector('#players .seat-portrait canvas')),true,'Ready snapshots must preserve existing portraits');assert.equal(await a.locator('#ready-count').textContent(),'2 / 2 hazır');await a.waitForTimeout(350);clock=Date.now();await a.locator('#start').click();
  for(const p of [a,b]){await p.locator('#enter-match').waitFor({state:'visible'});assert.equal(await p.locator('#players .seat').count(),8);assert.equal(await p.locator('#players .seat-portrait canvas').count(),2);}
  fs.mkdirSync('arena-world-live-qa',{recursive:true});await b.screenshot({path:'arena-world-live-qa/mobile-lobby.png'});await Promise.all([a,b].map(p=>p.locator('#enter-match').click()));
  for(const p of [a,b])await p.waitForFunction(()=>window.arenaWorldAudit?.network?.connected&&window.arenaWorldAudit.rendered,{},{timeout:180000,polling:200}).catch(async e=>{console.error(p.url(),await p.evaluate(()=>[document.body.innerText.slice(0,300),window.arenaWorldAudit?.network?.connected,window.arenaWorldAudit?.rendered]));throw e});
  // Allow the same server fallback as a real match when both loading acknowledgements
  // have not arrived. The opening must unlock before we exercise the first turn.
  if(await a.evaluate(()=>window.arenaWorldAudit.network.opening?.start==null))advance(33000);
  await a.waitForFunction(()=>window.arenaWorldAudit.network.opening?.start!=null,null,{timeout:30000,polling:200});
  advance(7000);
  await a.waitForFunction(()=>window.arenaWorldAudit.network.opening===null,null,{timeout:30000,polling:200});await b.waitForFunction(()=>window.arenaWorldAudit.network.opening===null,null,{timeout:30000,polling:200});
  assert.ok(await b.evaluate(()=>{const r=window.arenaWorldAudit.pixelRatio;return r>=.75&&r<=1}),'Adaptive mobile resolution must stay within budget');
  await a.waitForFunction(()=>window.arenaWorldAudit.network.visual.followMode==='active'&&window.arenaWorldAudit.network.visual.followSlot===window.arenaWorldAudit.network.activeSlot);
  for(const p of [a,b]){
   await p.waitForFunction(()=>{const c=window.arenaWorldAudit.network.visual.cameraFraming;return c?.phase==='idle'&&c.distance>=8.9&&c.distance<=26},null,{timeout:30000});
   await p.waitForFunction(()=>{const c=window.arenaWorldAudit?.instanceCull;return c?.total>0&&c.culled>0&&c.submitted+c.culled===c.total},null,{timeout:30000,polling:200});
   assert.ok(await p.evaluate(()=>window.arenaWorldAudit.buildingBatch?.saved>0),'Repeated opaque building parts must be batched');
   console.log('Close-camera decoration culling',p===a?'desktop':'mobile',JSON.stringify(await p.evaluate(()=>window.arenaWorldAudit.instanceCull)));
   await p.screenshot({path:'arena-world-live-qa/turn-camera-'+(p===a?'desktop':'mobile')+'.png'});
  }
  await a.locator('#focus-stop').click();await a.waitForFunction(()=>window.arenaWorldAudit.network.visual.followMode==='self'&&window.arenaWorldAudit.network.visual.followSlot===window.arenaWorldAudit.network.you);
  await a.locator('#overview').click();await a.waitForFunction(()=>{const v=window.arenaWorldAudit.network.visual;return v.followMode==='off'&&!v.cameraGlide;});
  await a.screenshot({path:"arena-world-live-qa/overview.png"});
  await a.locator('.kp-chat-toggle').click();await a.locator('.kp-chat-form input').fill('Kekipoly sohbet testi');await a.locator('.kp-chat-form button').click();await b.locator('.kp-chat-toggle').click();await b.locator('.kp-chat-log').getByText('Kekipoly sohbet testi',{exact:true}).waitFor({state:'visible'});await a.locator('.kp-chat-toggle').click();await b.locator('.kp-chat-toggle').click();
  // Frozen CI clock: ask the actual transport to produce a fresh per-seat
  // snapshot (including its normal stream sequence) without changing game rules.
  function publishSample(){
   for(const socket of io.of('/arena-world-match-'+code).sockets.values()){
    const request=socket.listeners('board:state-request')[0];assert.equal(typeof request,'function');
    request(snapshot=>socket.emit('board:state',snapshot));
   }
  }
  async function refreshBoard(){
   publishSample();
   await Promise.all([a,b].map(p=>p.waitForFunction(t=>window.arenaWorldAudit.network.serverTime===t,clock,{timeout:20000,polling:100})));
  }
  const first=await a.evaluate(()=>window.arenaWorldAudit.network.activeSlot);assert.ok(first===0||first===1,'First active slot must be one of the two test players');
  for(const slot of [first,1-first]){
   const page=[a,b][slot];
   await page.waitForFunction(i=>window.arenaWorldAudit.network.phase==='await-roll'&&window.arenaWorldAudit.network.activeSlot===i,slot,{timeout:30000});
   assert.equal(await [a,b][1-slot].locator('#roll-dice').isDisabled(),true);
   assert.equal(await page.evaluate(()=>window.arenaWorldAudit.network.economy.race),true);
   if(slot===1){
    await b.locator('.kp-live-hud').waitFor({state:'visible'});
    assert.equal(await b.locator('#economy-panel').isVisible(),false);
    assert.equal(await b.locator('.kp-hud-seat').count(),2);
    assert.equal(await b.locator('.kp-hud-slot').count(),3);
    for(const selector of ['.kp-hud-roster','.kp-hud-status','.kp-hud-slots','#roll-dice']){
     const bounds=await b.locator(selector).boundingBox();assert.ok(bounds&&bounds.x>=0&&bounds.x+bounds.width<=390&&bounds.y>=0&&bounds.y+bounds.height<=844,'HUD outside viewport: '+selector);
    }
    const slotBounds=await b.locator('.kp-hud-slots').boundingBox(),diceBounds=await b.locator('#roll-dice').boundingBox();
    assert.ok(slotBounds.x+slotBounds.width<=diceBounds.x,'Item slots overlap the dice');
    await b.locator('.kp-hud-guide').click();await b.locator('#economy-panel').waitFor({state:'visible'});
    const guideBounds=await b.locator('#economy-panel').boundingBox();assert.ok(guideBounds.x>=0&&guideBounds.x+guideBounds.width<=390&&guideBounds.y>=0&&guideBounds.y+guideBounds.height<=844);
    await b.locator('.kp-hud-guide').click();await b.locator('#economy-panel').waitFor({state:'hidden'});
    const usable=b.locator('.kp-hud-slot:enabled').first();if(await usable.count()){
     await usable.click();await b.locator('.kp-hud-item-action').waitFor({state:'visible'});
     await b.locator('.kp-hud-item-action').getByRole('button',{name:'İptal',exact:true}).click();
     assert.equal(await b.locator('.kp-hud-item-action').isVisible(),false);
    }
    await Promise.all([b.screenshot({path:'arena-world-live-qa/mobile-stop.png'}),a.screenshot({path:'arena-world-live-qa/desktop-board.png'})]);
   }
   const spectator=[a,b][1-slot];
   if(slot===first){
    await spectator.locator('#overview').click();
    await spectator.waitForFunction(()=>{const v=window.arenaWorldAudit.network.visual;return v.followMode==='off'&&!v.cameraGlide;},null,{timeout:15000});
    const follow=await spectator.locator('#follow-active').boundingBox(),viewport=spectator.viewportSize();
    assert.ok(follow&&follow.x>=0&&follow.y>=0&&follow.x+follow.width<=viewport.width&&follow.y+follow.height<=viewport.height,'Follow button outside viewport');
   }
   // Reproduce the real regression: inspect the map, then roll without
   // manually pressing the focus button again.
   await page.locator('#overview').click();
   await page.waitForFunction(()=>window.arenaWorldAudit.network.visual.followMode==='off');
   await page.locator('#roll-dice').click();
   await page.waitForFunction(()=>window.arenaWorldAudit.network.phase==='moving'&&window.arenaWorldAudit.network.motion,null,{timeout:30000,polling:200});
   await page.waitForFunction(()=>{const s=window.arenaWorldAudit.network;return s.visual.followMode==='active'&&s.visual.followSlot===s.activeSlot&&s.visual.cameraFraming?.visible===true;},null,{timeout:15000});
   console.log('Overview-to-roll camera reacquired slot '+slot);
   if(slot===first){
    await spectator.waitForFunction(()=>window.arenaWorldAudit.network.phase==='moving',null,{timeout:15000});
    assert.equal(await spectator.evaluate(()=>window.arenaWorldAudit.network.visual.followMode),'off','Rival roll must not interrupt spectator inspection');
   }
   const fork=await page.evaluate(()=>window.arenaWorldAudit.network.motion.fork);
   if(fork?.paths){
    advance(Math.max(1,fork.at-clock+200));
    await refreshBoard();
    await page.locator('.kp-route-world').waitFor({state:'visible',timeout:20000});
    await page.locator('.kp-game-clock').waitFor({state:'visible',timeout:10000});
    assert.equal(await page.locator('.kp-clock-label').textContent(),'Yolunu seç');
    const clockBounds=await page.locator('.kp-game-clock').boundingBox(),viewport=page.viewportSize();
    assert.ok(clockBounds.x>=0&&clockBounds.y>=0&&clockBounds.x+clockBounds.width<=viewport.width&&clockBounds.y+clockBounds.height<=viewport.height,'Game clock must fit viewport');
    assert.ok(Number(await page.locator('.kp-clock-number').textContent())>0);
    await page.screenshot({path:'arena-world-live-qa/route-'+slot+'.png'});
    await refreshBoard();

    assert.equal(await page.locator('.kp-route-marker').count(),2);
    const tracker=page.locator('.kp-route-tracker');
    assert.equal(await tracker.isVisible(),true);
    assert.match(await tracker.locator('strong').textContent(),/adım uzakta|Taç yok/);
    await tracker.getByRole('button',{name:'Karakterim',exact:true}).click();
    assert.equal(await tracker.getByRole('button',{name:'Karakterim',exact:true}).getAttribute('aria-pressed'),'true');
    await tracker.getByRole('button',{name:'Taç ve yollar',exact:true}).click();
    assert.equal(await tracker.getByRole('button',{name:'Taç ve yollar',exact:true}).getAttribute('aria-pressed'),'true');
    for(const marker of await page.locator('.kp-route-marker').all()){const box=await marker.boundingBox();assert.ok(box&&box.x>=0&&box.x+box.width<=viewport.width+.5&&box.y>=0&&box.y+box.height<=viewport.height+.5);}

    assert.equal(await page.locator('#economy-panel').isVisible(),false);
    assert.equal(await [a,b][1-slot].locator('.kp-route-world').isVisible(),false);
    await refreshBoard();
    const lane=slot===1?'side':'main',expected=fork.paths[lane];
    const target=page.locator('.kp-route-marker.'+lane),before=await target.boundingBox();
    if(page===a){await target.hover();await page.waitForTimeout(200);assert.deepEqual(await target.boundingBox(),before)}
    await target.click();
    await page.waitForFunction(i=>{const f=window.arenaWorldAudit.network.motion?.fork;return f?.chosen||f?.index>i},fork.index,{timeout:15000});
    assert.deepEqual(await page.evaluate(i=>window.arenaWorldAudit.network.motion.path.slice(i),fork.index),expected);
    await page.locator('.kp-route-world').waitFor({state:'hidden'});
   }
   const moving=await page.evaluate(()=>window.arenaWorldAudit.network.motion);
   const walkingAt=moving.moveAt+(moving.pausedMs||0)+(moving.fork?.chosen?Math.max(0,moving.fork.until-moving.fork.at):0)+100;
   const sample=Math.min(moving.endsAt-100,Math.max(clock+1,walkingAt));
   if(sample>clock){
    advance(sample-clock);
    // The test freezes the server clock. Keep the actual clients on that
    // sample until a GPU frame presents movement, otherwise extrapolation
    // can reach the next junction before the first sampled frame.
    const heartbeat=setInterval(publishSample,100);
    try{
     await refreshBoard();
     await page.waitForFunction(()=>{const s=window.arenaWorldAudit.network;return s.visual.followMode==='active'&&s.visual.followSlot===s.activeSlot&&s.visual.cameraFraming?.phase==='walk'&&s.visual.cameraFraming.visible===true;},null,{timeout:15000});
    }finally{clearInterval(heartbeat)}
   }
   const endsAt=await page.evaluate(()=>window.arenaWorldAudit.network.motion.endsAt);
   advance(Math.max(1,endsAt-clock+1));
   await page.waitForFunction(()=>window.arenaWorldAudit.network.phase==='property-action',null,{timeout:30000,polling:200});
   if(slot===first){
    await spectator.waitForFunction(()=>window.arenaWorldAudit.network.phase==='property-action',null,{timeout:15000});
    assert.equal(await spectator.evaluate(()=>window.arenaWorldAudit.network.visual.followMode),'off','Rival landing must not interrupt spectator inspection');
    await spectator.locator('#follow-active').click();
    await spectator.waitForFunction(()=>{const s=window.arenaWorldAudit.network;return s.visual.followMode==='active'&&s.visual.followSlot===s.activeSlot&&s.visual.cameraFraming?.visible===true;},null,{timeout:15000});
    assert.equal(await spectator.locator('#follow-active').isVisible(),false);
    console.log('Manual spectator camera persists across rival roll and arrival; explicit active follow works.');
   }
   if(await page.evaluate(()=>!!window.arenaWorldAudit.network.economy.duel)){
    await page.getByRole('button',{name:'Taş',exact:true}).click();
    await [a,b][1-slot].getByRole('button',{name:'Makas',exact:true}).click();
    await page.waitForFunction(()=>!window.arenaWorldAudit.network.economy.duel,null,{timeout:30000,polling:200});
   }
   if(await page.locator('#crown-shop').isVisible()){
    const shop=page.locator('#crown-shop'),strip=shop.locator('.kp-shop-strip button');
    assert.equal(await strip.count(),5);
    assert.equal(await strip.locator('svg.kp-relief-art').count(),5);
    assert.equal(await shop.locator('.kp-shop-feature-art svg.kp-relief-art').count(),1);
    assert.equal(await shop.locator('.kp-shop-strip button[aria-pressed="true"]').count(),1);

    const first=await shop.locator('.kp-shop-feature strong').textContent();
    await shop.getByRole('button',{name:'Sonraki kart',exact:true}).click();
    assert.notEqual(await shop.locator('.kp-shop-feature strong').textContent(),first);
    await shop.getByRole('button',{name:'Önceki kart',exact:true}).click();
    assert.equal(await shop.locator('.kp-shop-feature strong').textContent(),first);
    await page.screenshot({path:'arena-world-live-qa/merchant-'+slot+'.png'});
   }
   const auto=await page.evaluate(()=>{const s=window.arenaWorldAudit.network;return s.autoFinishMs?{deadline:s.offlineDeadline,span:s.autoFinishMs}:null;});
   if(auto){
    assert.ok([2200,2400,3200].includes(auto.span));
    await page.locator('.kp-game-clock .kp-clock-label').filter({hasText:'Sıra bitiyor'}).waitFor({state:'visible',timeout:10000});
    advance(Math.max(1,auto.deadline-clock+1));
    await page.waitForFunction(()=>window.arenaWorldAudit.network.phase!=='property-action',null,{timeout:30000,polling:200});
   }else await page.locator('#eco-finish').click();
  }
  await b.locator('.kp-intro').waitFor({state:'visible'});await a.locator('.kp-intro').waitFor({state:'visible'});assert.equal(await b.evaluate(()=>window.arenaWorldAudit.network.reflex),null);const mobileSocket=[...io.of('/arena-world-match-'+code).sockets.values()].find(s=>s.data.boardSeat.id==='b');
  for(const p of [a,b]){
   const v=p.viewportSize();
   const preview=p.locator('.hall-preview');await preview.waitFor({state:'visible',timeout:30000});
   const ready=p.locator('.kp-ready'),before=await ready.boundingBox();
   if(p===a){await ready.hover();await p.waitForTimeout(220);assert.deepEqual(await ready.boundingBox(),before)}
   // Wide screens place the preview beside the title. Test the actual
   // rectangle intersections in both layouts, including prize and countdown.
   const boxes=[];
   for(const selector of ['.hall-preview','.kp-intro-headline','.kp-prize','.kp-intro-roster','.kp-intro-info','.kp-ready']){
    const box=await p.locator(selector).boundingBox();
    assert.ok(box&&box.width>0&&box.height>0&&box.x>=-.5&&box.y>=-.5&&box.x+box.width<=v.width+.5&&box.y+box.height<=v.height+.5,'Intro outside viewport: '+selector);
    for(const other of boxes){
     const dx=Math.min(box.x+box.width,other.x+other.width)-Math.max(box.x,other.x);
     const dy=Math.min(box.y+box.height,other.y+other.height)-Math.max(box.y,other.y);
     assert.ok(dx<=.5||dy<=.5,selector+' overlaps '+other.selector);
    }
    boxes.push({...box,selector});
   }
   await p.screenshot({path:'arena-world-live-qa/intro-'+(p===a?'desktop':'mobile')+'.png'});
  }
  assert.ok(mobileSocket);
  const visible=b.locator('dialog.race-link').waitFor({state:'visible',timeout:10000});
  mobileSocket.conn.close();
  await visible;
  await b.locator('dialog.race-link').waitFor({state:'hidden',timeout:30000});
  await b.waitForFunction(()=>window.arenaWorldAudit.network.connected&&window.arenaWorldAudit.network.intro);
  await a.locator('.kp-ready').click();await b.waitForFunction(()=>window.arenaWorldAudit.network.intro?.ready.includes(0));assert.equal(await b.evaluate(()=>window.arenaWorldAudit.network.reflex),null);await b.locator('.kp-ready').click();
  await a.waitForFunction(()=>window.arenaWorldAudit.network.intro?.launchAt!=null,null,{timeout:30000,polling:200});
  advance(3001);
  await b.waitForFunction(()=>['color','luck','glass','balance','ice','fishing','monster'].some(k=>window.arenaWorldAudit.network[k]),{},{timeout:20000,polling:150});assert.equal(await b.locator('#economy-panel').isVisible(),false);
  const performanceSamples={};
  for(const [device,p] of [['desktop',a],['mobile',b]]){
   await p.waitForFunction(()=>{const a=window.arenaWorldAudit;return a?.performanceByScene?.board&&Object.keys(a.performanceByScene).some(k=>k!=='board')},null,{timeout:30000,polling:200});
   performanceSamples[device]=await p.evaluate(()=>({firstFrameMs:window.arenaWorldAudit.firstFrameMs,buildingBatch:window.arenaWorldAudit.buildingBatch,scenes:window.arenaWorldAudit.performanceByScene}));
  }
  fs.writeFileSync('arena-world-live-qa/performance-samples.json',JSON.stringify(performanceSamples,null,2));
  console.log('Performance samples (CI software GPU):',JSON.stringify(performanceSamples));assert.deepEqual(errors,[]);console.log('Live lobby, two device board turns, compact HUD, and first minigame entry passed.');
 }catch(error){
  fs.mkdirSync('arena-world-live-qa',{recursive:true});
  for(const [i,p] of pages.entries()){
   try{const state=await p.evaluate(()=>{const s=window.arenaWorldAudit?.network;return s?{phase:s.phase,turn:s.turn,you:s.you,activeSlot:s.activeSlot,opening:s.opening,connected:s.connected,deadline:s.offlineDeadline,intro:s.intro,serverTime:s.serverTime,received:s.received,clientNow:performance.now(),fork:s.motion?.fork,routeHidden:document.querySelector('.kp-route-world')?.hidden}:null});console.error('QA client',i,JSON.stringify(state));}catch{}
   try{await p.screenshot({path:'arena-world-live-qa/failure-'+i+'.png',timeout:5000});}catch{}
  }
  throw error;
 }finally{await browser?.close();live.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});

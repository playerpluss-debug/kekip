'use strict';
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium,webkit}=require('playwright');
const accounts=require('../accounts');
const Wardrobe=require('../wardrobe');
const Chest=require('../mystery-chest');
const Collections=require('../chest-collections.json');
const base='http://127.0.0.1:3000';
const key=process.env.KEKIP_ADMIN_KEY;
const password='QA-test-password-2026';
const check=async(action,body={},cookie='',expected=200)=>{
 const r=await fetch(base+'/api/account/'+action,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
 const data=await r.json();assert.equal(r.status,expected,action+': '+JSON.stringify(data));
 return {data,cookie:r.headers.getSetCookie().find(x=>x.startsWith('kekip_session='))?.split(';')[0]||''};
};
async function main(){
 assert.equal(new URL(process.env.DATABASE_URL).hostname,'127.0.0.1','Only isolated local database permitted');
 assert.equal(new URL(process.env.DATABASE_URL).pathname,'/kekip_qa','Only QA database permitted');
 assert.equal(process.env.KEKIP_ADMIN_USERNAMES,'qa_admin');
 const db=await accounts.database();
 await db.query('INSERT INTO kekip_football_accounts(id,username,password_hash) VALUES($1,$2,$3)',['qa-admin-id','qa_admin',await accounts.passwordHash(password)]);
 const server=spawn(process.execPath,['server.js'],{stdio:'inherit'});
 let browser;
 try{
  for(let n=0;;n++){try{const r=await fetch(base);if(r.ok)break}catch{}if(n===59)throw Error('Server did not start');await new Promise(r=>setTimeout(r,1000));}
  const admin=(await check('login',{username:'qa_admin',password})).cookie;
  assert.ok(admin);
  const registration=await check('register',{username:'qa_player',password},'',202);assert.equal(registration.data.status,'pending');assert.equal(registration.cookie,'');
  await check('login',{username:'qa_player',password},'',403);
  await check('admin-registration-list',{adminKey:key},'',401);
  const list=(await check('admin-registration-list',{adminKey:key},admin)).data;assert.ok(list.requests.some(x=>x.username==='qa_player'));assert.ok(!list.requests.some(x=>'password_hash' in x));
  await check('admin-registration-approve',{adminKey:key,username:'qa_player'},admin);
  await check('admin-registration-approve',{adminKey:key,username:'qa_player'},admin,409);
  const player=(await check('login',{username:'qa_player',password})).cookie;assert.ok(player);
  await check('admin-registration-list',{adminKey:key},player,403);
  assert.equal((await fetch(base+'/admin.html')).status,401,'Anonymous admin page denied');
  assert.equal((await fetch(base+'/admin.html',{headers:{Cookie:player}})).status,403,'Non-admin page denied');
  await check('register',{username:'qa_rejected',password},'',202);
  await check('admin-registration-reject',{adminKey:key,username:'qa_rejected'},admin);
  await check('login',{username:'qa_rejected',password},'',403);
  const row=await db.query("SELECT id FROM kekip_football_accounts WHERE username='qa_player'");assert.equal(row.rows.length,1);
  const cat=(await check('onboarding-catalog',{},player)).data.collections.gece;
  const slots=['av_hair','av_eye','av_brow','av_expression','av_top','av_bottom','av_shoes'];
  const draft={items:Object.fromEntries([...slots.map(s=>[s,cat.items.find(i=>i.slot===s).id]),['av_ear',null],['av_wrist',null]]),hairColor:'original',eyeColor:'gold',expressionBrows:true};
  await check('onboarding-complete',{username:'qa_player',character:'gece',draft},player);
  const shop=(await check('shop',{},player)).data;
  const neon=[...shop.geceCollection.items,...shop.golgeCollection.items].filter(i=>i.collection==='Neon Arcade');assert.equal(neon.length,14);assert.equal(neon.reduce((n,i)=>n+i.price,0),3870);
  assert.ok(neon.every(i=>i.status==='available'&&!i.starter&&!i.onboardingEligible));
  assert.ok(shop.geceCollection.saleEnabled&&shop.golgeCollection.saleEnabled);
  const before=(await check('shop',{},player)).data;
  await check('shop-buy',{username:'qa_player',id:neon[0].id,expectedPrice:neon[0].price+1},player,409);
  await check('shop-buy',{username:'qa_player',id:neon[0].id,expectedPrice:neon[0].price},'',401);
  const unchanged=(await check('shop',{},player)).data;assert.equal(unchanged.balance,before.balance);assert.deepEqual(unchanged.owned.slice().sort(),before.owned.slice().sort());
  await db.query("INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,'qa','neon-release','Isolated QA credit',4000)",[row.rows[0].id]);
  const funded=(await check('shop',{},player)).data;
  for(const item of neon){await check('shop-buy',{username:'qa_player',id:item.id,expectedPrice:item.price},player);await check('shop-buy',{username:'qa_player',id:item.id,expectedPrice:item.price},player,409);}
  const after=(await check('shop',{},player)).data;assert.equal(after.balance,funded.balance-3870);assert.deepEqual(after.owned.slice().sort(),[...new Set([...funded.owned,...neon.map(i=>i.id)])].sort());
  const purchases=await db.query("SELECT source_id,amount FROM kekip_coin_ledger WHERE account_id=$1 AND source_kind='cosmetic'",[row.rows[0].id]);for(const i of neon){const entry=purchases.rows.filter(p=>p.source_id===i.id);assert.equal(entry.length,1);assert.equal(entry[0].amount,-i.price);assert.ok(Wardrobe.access(i.character,after.owned).includes(i.id));}
  const audit=await db.query("SELECT action FROM kekip_admin_audit WHERE username IN ('qa_player','qa_rejected')");assert.ok(audit.rows.some(r=>r.action==='admin-registration-approve'));assert.ok(audit.rows.some(r=>r.action==='admin-registration-reject'));
  console.log('PASS: real PostgreSQL registration, authorization, onboarding, catalog and 14 purchases with exact debits and duplicate protection');
  const chestItems=Chest.eligibleItems(Collections,'gece'),grouped=Chest.groups(chestItems,[]);
  assert.deepEqual(Chest.effectiveOdds(grouped).map(t=>t.percent),[59,30,9,2]);
  assert.equal(Chest.effectiveOdds(grouped,{chestMultiplier:150}).find(t=>t.id==='mythic').percent,2);
  assert.equal(Chest.draw(grouped,()=>0,null,true).item.chestRarity,'mythic');
  const id=row.rows[0].id, rare=chestItems.filter(i=>i.chestRarity==='rare');
  for(const i of rare)await db.query('INSERT INTO kekip_cosmetic_inventory(account_id,item_id) VALUES($1,$2)',[id,i.id]);
  const testWrite=async(db,a,fn)=>{const conn=await db.connect();try{await conn.query('BEGIN');await conn.query('SELECT id FROM kekip_football_accounts WHERE id=$1 FOR UPDATE',[a.id]);const r=await fn(conn);await conn.query('COMMIT');return r;}catch(e){await conn.query('ROLLBACK');throw e;}finally{conn.release();}};
  const service=Chest.createService({collections:Collections,coinBalance:async(c,a)=>Number((await c.query('SELECT COALESCE(SUM(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1',[a.id])).rows[0].balance),write:testWrite,enabled:true,randomInt:()=>0});
  const a={id,username:'qa_player'},body={username:a.username,character:'gece'};
  await db.query("INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,'qa','chest-credit','QA only',1000)",[id]);
  const status=()=>service(db,a,'chest-status',body);
  const open=(n,price=100,character='gece')=>service(db,a,'chest-open',{...body,character,requestId:n.toString(16).padStart(32,'0'),expectedPrice:price});
  const start=await status();assert.equal(start.tickets,0);assert.equal(start.pity,0);
  await assert.rejects(()=>open(1,0),e=>e.status===409);
  for(let n=1;n<=3;n++){const r=await open(n);assert.equal(r.reward.type,'ticket');assert.equal(r.reward.tickets,1);}
  let s=await status();assert.equal(s.tickets,3);assert.equal(s.pity,3);assert.equal(s.balance,start.balance-300);
  const free=await open(4,0);assert.equal(free.price,0);assert.equal(free.reward.type,'ticket');
  assert.equal((await open(4,0)).duplicate,true);
  s=await status();assert.equal(s.tickets,1);assert.equal(s.pity,4);assert.equal(s.balance,start.balance-300);
  await db.query('UPDATE kekip_chest_progress SET pity=99,tickets=3 WHERE account_id=$1',[id]);
  s=await status();assert.equal(s.chests.find(c=>c.character==='golge').guaranteed,true);
  const mythic=await open(5,0,'golge');assert.equal(mythic.reward.rarity,'mythic');assert.equal(mythic.reward.completeSet,true);
  s=await status();assert.equal(s.pity,0);assert.equal(s.tickets,0);assert.equal(s.balance,start.balance-300);
  await db.query('UPDATE kekip_chest_progress SET pity=99 WHERE account_id=$1',[id]);
  assert.equal((await status()).chests.find(c=>c.character==='golge').guaranteed,false);
  await open(6,100,'golge');assert.equal((await status()).pity,100);
  const guaranteed=await open(7);assert.equal(guaranteed.reward.rarity,'mythic');assert.equal((await status()).pity,0);
  const receipts=(await service(db,a,'chest-history',body)).history;assert.equal(receipts.filter(x=>x.price===0).length,2);
  assert.equal(Number((await db.query("SELECT COUNT(*) FROM kekip_coin_ledger WHERE account_id=$1 AND source_kind='mystery_chest_refund'",[id])).rows[0].count),0);
  console.log('PASS chest odds, ticket awards, free openings, idempotency, shared guarantee and historical receipts');
  browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1280,height:800}});await context.addCookies([{name:'kekip_session',value:player.split('=')[1],url:base}]);const page=await context.newPage();
  // Real authenticated Socket.IO connections, independent of page onboarding redirects.
  await check('onboarding-complete',{username:'qa_admin',character:'gece',draft},admin);
  const {io}=require('socket.io-client');
  const sockets=new Set();
  async function connectLobby(ns,cookie){
    const s=io(base+ns,{forceNew:true,reconnection:false,autoConnect:false,transports:['websocket'],extraHeaders:{Cookie:cookie,Origin:base}});
    sockets.add(s);
    await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('socket connect timeout '+ns)),8000);s.once('connect',()=>{clearTimeout(timer);resolve()});s.once('connect_error',e=>{clearTimeout(timer);reject(e)});s.connect();});
    return s;
  }
  const call=(s,event,body={})=>s.timeout(5000).emitWithAck(event,body);
  const cut=async s=>{s.io.engine.close();await new Promise(r=>setTimeout(r,500));};
  try{
    for(const spec of [{ns:'/',create:'createRoom',join:'joinRoom',leave:'leaveRoom',settings:{name:'QA',visibility:'private'}},{ns:'/arena',create:'arena:create',join:'arena:join',leave:'arena:leave',settings:{visibility:'private'}},{ns:'/late-answer',create:'late:create',join:'late:join',leave:'late:leave',settings:{visibility:'private'}}]){
      let client=await connectLobby(spec.ns,player);const peer=await connectLobby(spec.ns,admin);
      const created=await call(client,spec.create,spec.settings);assert.ok(created.ok,JSON.stringify(created));const code=created.code;assert.match(code,/^[A-Z2-9]{5}$/);
      await cut(client);client=await connectLobby(spec.ns,player);
      const bad=await call(client,spec.join,{code:'11111'});assert.equal(bad.ok,false);
      const back=await call(client,spec.join,{code});assert.ok(back.ok,spec.ns+' same-room rejoin '+JSON.stringify(back));
      const other=await call(peer,spec.create,spec.settings);assert.ok(other.ok,JSON.stringify(other));const target=other.code;assert.match(target,/^[A-Z2-9]{5}$/);
      const duplicate=await connectLobby(spec.ns,player);
      assert.equal((await call(duplicate,spec.join,{code:target})).ok,false,'Live membership must not be stolen');
      duplicate.disconnect();
      await cut(client);client=await connectLobby(spec.ns,player);
      const switched=await call(client,spec.join,{code:target});assert.ok(switched.ok,spec.ns+' switch after disconnect '+JSON.stringify(switched));
      await cut(client);client=await connectLobby(spec.ns,player);
      const fresh=await call(client,spec.create,spec.settings);assert.ok(fresh.ok,spec.ns+' create after disconnect '+JSON.stringify(fresh));
      if(spec.ns==='/'){client.emit('leaveRoom');peer.emit('leaveRoom');await new Promise(r=>setTimeout(r,150));}else{await call(client,spec.leave);await call(peer,spec.leave);}
      client.disconnect();peer.disconnect();
      console.log('PASS lobby reconnect, invalid target, live tab protection, switch and create '+spec.ns);
    }
  }finally{for(const s of sockets)s.disconnect();}
  await page.goto(base+'/mystery-chest.html');await page.waitForFunction(()=>document.getElementById('ticketText')?.textContent.includes('Sandık biletleri: 1')===false&&document.getElementById('ticketText')?.textContent.includes('ücretsiz açılış'));assert.ok(await page.locator('#pityBar').count());assert.ok(await page.locator('#ticketBar').count());
  const fs=require('node:fs/promises');await fs.mkdir('qa-neon',{recursive:true});
  async function imageReady(id){await page.waitForFunction(id=>{const i=document.getElementById(id);return i&&!i.hidden&&i.complete&&i.naturalWidth>0},id,{timeout:30000});return page.locator('#'+id).evaluate(async i=>{await i.decode();return {width:i.naturalWidth,height:i.naturalHeight,src:i.src};});}
  for(const item of neon){
   await page.goto(base+item.previewPath);
   const full=await imageReady('avatar'),detail=await imageReady('detail');assert.equal(full.width,480);assert.equal(full.height,660);assert.ok(detail.width>40&&detail.height>40,item.id);
   const alpha=await page.locator('#avatar').evaluate(i=>{const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const g=c.getContext('2d');g.drawImage(i,0,0);const p=g.getImageData(0,0,c.width,c.height).data;let n=0;for(let k=3;k<p.length;k+=4)if(p[k]>16)n++;return n/(c.width*c.height)});
   assert.ok(alpha>.03&&alpha<.95,item.id+' invalid transparency');
   await page.screenshot({path:'qa-neon/'+item.id+'.png',fullPage:true});
   console.log('PASS visual preview '+item.id+' 480x660 and isolated detail '+detail.width+'x'+detail.height);
  }
  for(const character of ['gece','golge']){
   const item=neon.find(i=>i.character===character);await page.goto(base+item.previewPath);
   const single=await imageReady('avatar');await page.locator('#full').click();const full=await imageReady('avatar');assert.notEqual(full.src,single.src,character+' full collection');
   await page.screenshot({path:'qa-neon/'+character+'-full.png',fullPage:true});
   await page.locator('#base').click();const basic=await imageReady('avatar');assert.notEqual(basic.src,full.src,character+' base comparison');await page.screenshot({path:'qa-neon/'+character+'-base.png',fullPage:true});
   await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),character+' mobile overflow');await page.screenshot({path:'qa-neon/'+character+'-mobile.png',fullPage:true});await page.setViewportSize({width:1280,height:800});
   console.log('PASS collection comparison '+character);
  }
  for(const viewport of [{width:1280,height:800},{width:390,height:844}]){await page.setViewportSize(viewport);for(const route of ['/','/profile.html','/shop.html']){await page.goto(base+route);await page.waitForLoadState('domcontentloaded');await page.waitForTimeout(1000);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),route+' horizontal overflow '+viewport.width);console.log('PASS viewport '+viewport.width+' '+route);}}
  await fs.mkdir('qa-design-d',{recursive:true});
  // Observe the real browser oscillator start calls without changing sound generation or production data.
  const audioPage=await context.newPage();
  try{
    await audioPage.addInitScript(()=>{window.__qaToneCount=0;const proto=window.OscillatorNode?.prototype;if(proto){const start=proto.start;proto.start=function(...args){window.__qaToneCount++;return start.apply(this,args)}}});
    await audioPage.goto(base+'/shop.html');await audioPage.waitForFunction(()=>window.KEKIPPreferences?.status()?.ready===true);
    const originalSound=await audioPage.evaluate(()=>window.KEKIPExperience.get().sound);
    try{
      await audioPage.evaluate(()=>window.KEKIPExperience.set({sound:true}));await audioPage.waitForFunction(()=>window.KEKIPPreferences.status().ready&&window.KEKIPExperience.get().sound);
      const strategy=audioPage.locator('.header-actions details.random-workshop > summary'),all=audioPage.locator('.header-actions details.wardrobe-menu:not(.random-workshop) > summary');await strategy.waitFor({state:'visible'});await all.waitFor({state:'visible'});
      await strategy.click();await audioPage.waitForFunction(()=>window.__qaToneCount>0);
      await audioPage.mouse.move(1,1);await audioPage.waitForTimeout(150);const clickCount=await audioPage.evaluate(()=>window.__qaToneCount);
      await all.hover();await audioPage.waitForFunction(n=>window.__qaToneCount>n,clickCount);
      await audioPage.evaluate(()=>window.KEKIPExperience.set({sound:false}));await audioPage.waitForFunction(()=>window.KEKIPPreferences.status().ready&&!window.KEKIPExperience.get().sound);
      const muted=await audioPage.evaluate(()=>window.__qaToneCount);await strategy.click();await all.hover();await audioPage.waitForTimeout(250);assert.equal(await audioPage.evaluate(()=>window.__qaToneCount),muted,'Muted UI must not start oscillators');
      console.log('PASS Design D real Web Audio click, hover and mute');
    }finally{await audioPage.evaluate(v=>window.KEKIPExperience.set({sound:v}),originalSound);await audioPage.waitForFunction(()=>window.KEKIPPreferences.status().ready);}
  }finally{await audioPage.close();}

  const designRoutes=['/shop.html','/profile.html','/avatar.html','/gece-gardirop.html','/golge-gardirop.html','/daily-rewards.html','/mystery-chest.html','/stats.html','/missions.html','/achievements.html','/wallet.html','/settings.html','/friends.html','/messages.html','/favorites.html','/party.html','/late-answer.html','/arena.html','/admin.html'];
  // Studio preview and workshop must open without changing the equipped avatar.
  await page.goto(base+'/?settings=profile');await page.locator('#kpProfileEditor').waitFor({state:'visible',timeout:20000});
  assert.ok(await page.locator('#kpStudioCard').isVisible());assert.ok(await page.locator('#kpSaveProfile').isVisible());
  await page.screenshot({path:'qa-design-d/profile-studio.png',fullPage:true,animations:'disabled'});
  await page.goto(base+'/golge-gardirop.html?preview=1');await page.waitForFunction(()=>document.body.classList.contains('kd-workshop'));assert.ok(await page.locator('.workshop-header').isVisible());
  await page.screenshot({path:'qa-design-d/golge-workshop.png',fullPage:true,animations:'disabled'});
  for(const viewport of [{width:1920,height:1080},{width:390,height:844}]){
    const fresh=(await check('login',{username:'qa_player',password})).cookie;
    assert.ok(fresh,'Fresh authenticated viewport session');
    await context.clearCookies();await context.addCookies([{name:'kekip_session',value:fresh.split('=')[1],url:base}]);
    await page.setViewportSize(viewport);
    for(const route of ['/','/index.html','/football.html']){
      const response=await page.goto(base+route,{waitUntil:'domcontentloaded'});
      assert.ok(response?.ok(),route+' response');
      assert.equal(new URL(page.url()).pathname,'/party-lab/city.html',route+' City first');
      assert.ok(response.request().redirectedFrom(),route+' redirect');
      assert.equal(await page.locator('#homeGameLibrary').count(),0);
      // The old hub dialog has been replaced by the physical Game Center.
      // Require a rendered world and a usable entrance, not merely static markup.
      await page.locator('body > canvas').first().waitFor({state:'visible'});
      await page.waitForFunction(()=>performance.getEntriesByName('kekip-city:world-frame').length>0,null,{timeout:30000});
      assert.ok(await page.evaluate(()=>{
        const world=window.KekipCity,center=world?.objects.find(o=>o.id==='games'&&o.action==='games');
        return !!center?.entry&&world.free(center.entry.x,center.entry.y);
      }),route+' accessible Game Center entrance');
      assert.equal(await page.locator('#cityHubDialog').count(),0,'Retired hub stays removed');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),route+' City horizontal overflow');
    }
    await page.goto(base+'/city-tools.html?lobby=battleship',{waitUntil:'domcontentloaded'});
    await page.locator('#lobbyControls').waitFor({state:'visible',timeout:30000});
    assert.ok(await page.locator('.shell').isHidden(),'Legacy home stays hidden');
    await page.screenshot({path:'qa-design-d/'+viewport.width+'-battleship-lobby.png',fullPage:true,animations:'disabled'});
    await page.locator('#gameOverlay .game-home-brand').click();
    await page.waitForURL('**/party-lab/city.html',{waitUntil:'domcontentloaded'});
    console.log('PASS City-first redirects and legacy lobby '+viewport.width);
    for(const route of designRoutes){
      // The protected admin HTML must be tested with an eligible account.
      if(route==='/admin.html'){
        const adminSession=(await check('login',{username:'qa_admin',password})).cookie;
        assert.ok(adminSession,'Fresh authenticated admin session');
        await context.clearCookies();await context.addCookies([{name:'kekip_session',value:adminSession.split('=')[1],url:base}]);
      }
      const response=await page.goto(base+route,{waitUntil:'domcontentloaded'});assert.ok(response?.ok(),route+' response');
      await page.waitForFunction(()=>document.body.classList.contains('kd-theme')&&window.KEKIPDesignD===true);
      assert.ok(await page.evaluate(()=>!![...document.styleSheets].find(s=>s.href?.includes('/design-d.css'))),route+' theme sheet');
      await page.waitForTimeout(350);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),route+' Design D horizontal overflow '+viewport.width);
      if(route==='/shop.html'){assert.equal(await page.locator('.kd-shop-feature').count(),1);for(const character of ['gece','golge']){const target=page.locator('.kd-shop-feature a[href*="tab='+character+'&"]');await target.click();await page.locator('#grid .modular-card').first().waitFor({state:'visible',timeout:15000});assert.equal(await page.locator('#itemSearch').inputValue(),'Neon Arcade');await page.waitForFunction(()=>document.querySelectorAll('#grid .modular-card').length===7);assert.equal(await page.locator('#grid [data-kd-collection="neon"]').count(),7);assert.ok(await page.locator('#grid .modular-card').evaluateAll((cards,ch)=>cards.every(c=>c.dataset.itemId.startsWith(ch+'_')),character));await page.locator('#itemSearch').fill('bulunmayan ürün');await page.waitForFunction(()=>document.querySelectorAll('#grid .modular-card').length===0);await page.locator('#itemSearch').fill('Neon Arcade');await page.waitForFunction(()=>document.querySelectorAll('#grid .modular-card').length===7);}}
      if(route==='/profile.html'){await page.locator('#content').waitFor({state:'visible',timeout:15000});assert.ok(await page.locator('#username').textContent());assert.equal(await page.locator('#hero.kd-profile-hero').count(),1);}
      if(route==='/stats.html'){await page.locator('#podiumContent .podium-card').first().waitFor({state:'visible',timeout:15000});assert.ok(await page.locator('.kd-podium-link').count());}
      if(route==='/daily-rewards.html'){await page.waitForFunction(()=>document.querySelectorAll('#wheel path').length>0);assert.equal(await page.locator('.kd-wheel-stage #wheel').count(),1);}
      if(route==='/mystery-chest.html'){assert.equal(await page.locator('#stage #chestArt').count(),1);await page.waitForFunction(()=>document.getElementById('ticketText')?.textContent.includes('ücretsiz açılış'));assert.ok(await page.locator('#pityBar').count());}
      if(route==='/missions.html'){await page.locator('#content').waitFor({state:'visible'});await page.locator('#mission-tab-week').click();assert.equal(await page.locator('#mission-panel-week').isVisible(),true);await page.locator('#mission-tab-day').click();}
      if(route==='/achievements.html'){await page.locator('#cards').waitFor({state:'visible'});assert.ok(await page.locator('#cards .badge-card').count());}
      if(route==='/friends.html'){await page.locator('#member').waitFor({state:'visible'});assert.equal(await page.locator('.kd-social-hero').count(),1);await page.locator('#friendTab-search').click();assert.ok(await page.locator('#searchForm').isVisible());await page.locator('#friendTab-list').click();}
      if(route==='/messages.html'){await page.locator('#workspace').waitFor({state:'visible'});assert.equal(await page.locator('.kd-message-art').count(),1);}
      if(route==='/wallet.html'){await page.locator('#content').waitFor({state:'visible'});assert.ok(await page.locator('#balance').textContent());}
      if(route==='/settings.html'){assert.ok(await page.locator('#prefSound').count());assert.ok(await page.locator('#prefEffects').count());}
      if(route==='/late-answer.html'){assert.equal(await page.locator('#createForm,#joinForm').count(),2);}
      if(route==='/arena.html'){assert.equal(await page.locator('#arenaCreate,#arenaJoin').count(),2);}
      if(viewport.width===390&&['/gece-gardirop.html','/golge-gardirop.html'].includes(route)){
        await page.waitForFunction(()=>{const stage=document.querySelector('.kd-wardrobe-preview .stage'),base=stage?.querySelector('#base'),r=stage?.getBoundingClientRect();return r?.width>=140&&r.height>=190&&base?.complete&&base.naturalWidth>0&&base.getBoundingClientRect().height>=190;},null,{timeout:20000});
        assert.ok(await page.locator('.kd-wardrobe-preview .stage #base').isVisible(),route+' visible base');
      }
      if(route==='/avatar.html'){assert.equal(await page.locator('.kd-avatar-card .portrait-layers').count(),2);}
      await page.screenshot({path:'qa-design-d/'+viewport.width+'-'+(route==='/'?'home':route.slice(1,-5))+'.png',fullPage:true,animations:'disabled'});
      console.log('PASS Design D '+viewport.width+' '+route);
    }
  }
  // Two real accounts must be able to meet in City even if CDN access is blocked
  // and one browser cannot load the local WebGL engine.
  const cityContexts=[];
  try{
    const players=[];
    for(const username of ['qa_player','qa_admin']){
      const session=(await check('login',{username,password})).cookie;
      const ctx=await browser.newContext({viewport:{width:1280,height:800}});
      cityContexts.push(ctx);
      await ctx.addCookies([{name:'kekip_session',value:session.split('=')[1],url:base}]);
      const p=await ctx.newPage();
      await p.route(/https:\/\/(?:esm\.sh|cdn\.jsdelivr\.net)\/.*three/,r=>r.abort());
      if(username==='qa_player')await p.route('**/vendor/three/0.170.0/**',r=>r.abort());
      await p.goto(base+'/party-lab/city.html',{waitUntil:'domcontentloaded'});
      if(username==='qa_player'){
        await p.waitForFunction(()=>window.KEKIPCity30Pilot?.stats.failed===true);
        await p.waitForFunction(()=>performance.getEntriesByName('kekip-city:avatar-placeholder-visible').length>0);
        assert.equal(await p.evaluate(()=>performance.getEntriesByName('kekip-city:avatar-fallback-visible').length),0,'No retired avatar during recovery');
        assert.equal(await p.locator('#character').isEnabled(),true,'Character switch remains usable during recovery');
      }else{
        assert.deepEqual(await p.evaluate(async()=>{
          const three=await import('three');
          const loaders=await import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0');
          return [three.REVISION,typeof loaders.GLTFLoader];
        }),['170','function'],'Pinned same-origin Three and GLTFLoader resolve without CDNs');
      }
      await p.waitForFunction(()=>window.CityOnline?.online===true,null,{timeout:45000});
      players.push(p);
    }
    for(let n=0;n<players.length;n++){
      await players[n].waitForFunction(name=>window.CityOnline?.remotes(0).some(a=>a.state?.name===name),n===0?'qa_admin':'qa_player',{timeout:30000});
    }
    console.log('PASS two authenticated City players with blocked Three CDNs and graceful WebGL fallback');
  }finally{for(const ctx of cityContexts)await ctx.close();}
  // WebKit uses the same browser engine family as the iPhone Safari screenshot.
  const ios=await webkit.launch({headless:true});
  try{
    const mobile=await ios.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    const fresh=(await check('login',{username:'qa_player',password})).cookie;
    await mobile.addCookies([{name:'kekip_session',value:fresh.split('=')[1],url:base}]);
    const p=await mobile.newPage();
    for(const route of ['/gece-gardirop.html','/golge-gardirop.html']){
      await p.goto(base+route,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>{const stage=document.querySelector('.kd-wardrobe-preview .stage'),base=stage?.querySelector('#base'),r=stage?.getBoundingClientRect();return r?.width>=140&&r.height>=190&&base?.complete&&base.naturalWidth>0&&base.getBoundingClientRect().height>=190;},null,{timeout:30000});
      assert.ok(await p.locator('.kd-wardrobe-preview .stage #base').isVisible());
      await p.screenshot({path:'qa-design-d/webkit-390-'+route.slice(1,-5)+'.png',fullPage:true});
      console.log('PASS WebKit mobile avatar visible '+route);
    }
    await mobile.close();
  }finally{await ios.close();}
 }finally{await browser?.close();server.kill('SIGTERM');await db.end();}
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});

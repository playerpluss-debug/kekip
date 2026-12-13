'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{io}=require('socket.io-client'),accounts=require('../accounts');
const {chromium}=require('playwright');
const base='http://127.0.0.1:3000',password='QA-motion-password-2026';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const database=new URL(process.env.DATABASE_URL);
 assert.equal(database.hostname,'127.0.0.1');assert.equal(database.pathname,'/kekip_qa');assert.equal(process.env.KEKIP_PARTY_MOTION_ENABLED,'true');
 const db=await accounts.database();let server,browser;const sockets=new Set();
 const post=async(action,body,cookie)=>{const r=await fetch(base+'/api/account/'+action,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});const data=await r.json();assert.equal(r.status,200,action+': '+JSON.stringify(data));return {data,cookie:r.headers.getSetCookie().find(x=>x.startsWith('kekip_session='))?.split(';')[0]};};
 const connect=async(ns,cookie)=>{const s=io(base+ns,{forceNew:true,autoConnect:false,reconnection:false,transports:['websocket'],extraHeaders:{Cookie:cookie,Origin:base}});sockets.add(s);await new Promise((res,rej)=>{const timer=setTimeout(()=>rej(Error('connect timeout '+ns)),8000);s.once('connect',()=>{clearTimeout(timer);res()});s.once('connect_error',e=>{clearTimeout(timer);rej(e)});s.connect()});return s;};
 const call=(s,event,data={})=>s.timeout(8000).emitWithAck(event,data);
 const wait=(s,event,predicate=()=>true)=>new Promise((res,rej)=>{const timer=setTimeout(()=>{s.off(event,fn);rej(Error('event timeout '+event));},10000);function fn(d){if(!predicate(d))return;clearTimeout(timer);s.off(event,fn);res(d);}s.on(event,fn);});
 try{
  for(const name of ['qa_motion_a','qa_motion_b','qa_motion_c'])await db.query('INSERT INTO kekip_football_accounts(id,username,password_hash) VALUES($1,$2,$3)',[name,name,await accounts.passwordHash(password)]);
  server=spawn(process.execPath,['server.js'],{stdio:'inherit'});
  for(let i=0;i<60;i++){try{if((await fetch(base+'/health')).ok)break;}catch{}if(i===59)throw Error('server startup timeout');await delay(1000);}
  assert.deepEqual(await (await fetch(base+'/api/party-motion/features')).json(),{enabled:true});
  const versions=require('../motion-asset-versions-692');for(const [name,v] of Object.entries(versions)){const res=await fetch(base+'/party-lab/'+name+'?v='+v,{method:'HEAD',headers:{'Accept-Encoding':'gzip'}});assert.equal(res.status,200);assert.match(res.headers.get('cache-control'),/immutable/);assert.equal(res.headers.get('content-encoding'),'gzip');}const old=await fetch(base+'/party-lab/gece.js?v=old',{method:'HEAD'});assert.doesNotMatch(old.headers.get('cache-control')||'',/immutable/);
  const cookies=[];for(const username of ['qa_motion_a','qa_motion_b','qa_motion_c']){
   const cookie=(await post('login',{username,password})).cookie;assert.ok(cookie);
   const cat=(await post('onboarding-catalog',{},cookie)).data.collections.gece,slots=['av_hair','av_eye','av_brow','av_expression','av_top','av_bottom','av_shoes'];
   const draft={items:Object.fromEntries([...slots.map(s=>[s,cat.items.find(i=>i.slot===s).id]),['av_ear',null],['av_wrist',null]]),hairColor:'original',eyeColor:'gold',expressionBrows:true};
   await post('onboarding-complete',{username,character:'gece',draft},cookie);cookies.push(cookie);
  }
  // Anonymous and authenticated navigation must preserve the opt-in query.
  const pilotPath='/party-lab/city.html?avatar30=1';
  const anonymousPilot=await fetch(base+pilotPath,{redirect:'manual',headers:{Accept:'text/html'}});
  assert.equal(anonymousPilot.status,302);
  assert.equal(new URL(anonymousPilot.headers.get('location'),base).searchParams.get('next'),pilotPath);
  const returnPilot=await fetch(base+'/welcome.html?next='+encodeURIComponent(pilotPath),{redirect:'manual',headers:{Cookie:cookies[0],Accept:'text/html'}});
  assert.equal(returnPilot.status,302);assert.equal(returnPilot.headers.get('location'),pilotPath);
  const authenticatedPilot=await fetch(base+pilotPath,{redirect:'manual',headers:{Cookie:cookies[0],Accept:'text/html'}});
  assert.equal(authenticatedPilot.status,200);
  assert.match(await authenticatedPilot.text(),/city30Requested/);
  console.log('PASS Avatar30 pilot query survives authentication redirects');
  const only=process.env.KEKIP_QA_SCOPE||'all';
  assert.ok(['all','legacy','city'].includes(only));
  if(only!=='city'){
  for(const [ns,prefix,game] of [['/arena','arena','arena'],['/late-answer','late','late_answer'],['/mikrofon-sende','mic','microphone'],['/mahkeme','court','court']]){
   const [a,b,c]=await Promise.all(cookies.map(cookie=>connect(ns,cookie))), motion='/party-motion-'+game;
   const first=await call(a,prefix+':create',{visibility:'private'});assert.ok(first.ok,JSON.stringify(first));
   const joined=await call(b,prefix+':join',{code:first.code});assert.ok(joined.ok,JSON.stringify(joined));
   const other=await call(c,prefix+':create',{visibility:'private'});assert.ok(other.ok,JSON.stringify(other));assert.notEqual(other.code,first.code);
   const [ma,mb,mc]=await Promise.all(cookies.map(cookie=>connect(motion,cookie)));
   const av=await call(ma,'motion:join'),bv=await call(mb,'motion:join'),cv=await call(mc,'motion:join');assert.equal(av.players.length,1);assert.equal(bv.players.length,2);assert.equal(cv.players.length,1);assert.ok(av.players[0].look,'Saved character should resolve');
   const start=av.players[0].x, moved=wait(mb,'motion:state',d=>d.players.some(p=>p.id===av.self&&p.x>start));ma.emit('motion:input',{seq:0,x:1,y:0,run:false});await moved;
   const ended=wait(mb,'motion:ended');assert.ok((await call(b,prefix+':leave')).ok);await ended;assert.ok((await call(mb,'motion:join')).error);
   for(const s of [ma,mb,mc])s.disconnect();
   if(game==='arena'){
    browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const context=await browser.newContext({viewport:{width:390,height:844}});await context.addCookies([{name:'kekip_session',value:cookies[0].split('=')[1],url:base}]);const page=await context.newPage();
    const errors=[],diagnostics=[];page.on('pageerror',e=>{errors.push(e.message);diagnostics.push(e.stack||e.message);});page.on('console',m=>{if(['error','warning'].includes(m.type()))diagnostics.push(m.text());});page.on('requestfailed',req=>diagnostics.push(req.failure()?.errorText+' '+req.url().split('?')[0].slice(0,250)));await page.goto(base+'/party-lab/game.html?game=arena');await page.locator('#join').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Bağlı · 1/8'),null,{timeout:30000});
    try{await page.waitForFunction(()=>['ready','error'].includes(document.getElementById('world').dataset.avatarState),null,{timeout:120000});assert.equal(await page.locator('#world').getAttribute('data-avatar-state'),'ready',await page.locator('#avatarStatus').textContent());}catch(e){console.error('MOTION BROWSER ERRORS',diagnostics);console.error('MOTION AVATAR DIAGNOSTIC',await page.evaluate(()=>({status:document.getElementById('avatarStatus')?.textContent,connection:document.getElementById('status')?.textContent,frames:[...document.querySelectorAll('#frames iframe')].map(f=>({title:f.title,ready:!!f.contentWindow?.avatarAdapter?.ready})),docs:Object.keys(window.AVATAR_DOCS||{})})));await page.screenshot({path:'qa-motion-arena-mobile.png',fullPage:true});throw e;}
    assert.deepEqual(errors,[]);await page.screenshot({path:'qa-motion-arena-mobile.png',fullPage:true});await context.close();await browser.close();browser=null;
   }
   for(const s of [a,c])assert.ok((await call(s,prefix+':leave')).ok);
   for(const s of [a,b,c])s.disconnect();console.log('PASS authenticated real server game room '+game);
  }
  }
  if(only!=='legacy'){
  // Avatar 22: real authenticated accounts, separate parties and persisted appearance.
  const party=async(i,action,extra={})=>{
   const username=['qa_motion_a','qa_motion_b','qa_motion_c'][i];
   const response=await fetch(base+'/api/party/'+action,{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookies[i]},body:JSON.stringify({username,...extra})});
   const data=await response.json();assert.equal(response.status,200,'party '+action+': '+JSON.stringify(data));return data;
  };
  await db.query("INSERT INTO kekip_friendships(low_id,high_id,requested_by,status) VALUES($1,$2,$1,'accepted')",['qa_motion_a','qa_motion_b']);
  await party(0,'create');await party(0,'invite',{target:'qa_motion_b'});
  const invitation=(await party(1,'state')).invites[0];assert.ok(invitation);
  await party(1,'accept',{id:invitation.id});await party(2,'create');
  await post('avatar22-save',{username:'qa_motion_b',character:'gece',selection:{hair:'g22-hair-test'}},cookies[1]);
  const isolated=await connect('/city-motion',cookies[2]);const isolatedJoin=await call(isolated,'city:join',{version:1,scope:'party'});
  assert.ok(isolatedJoin.ok);assert.equal(isolatedJoin.state.players.length,1);
  browser=await chromium.launch({headless:true});
  const cityContexts=[],cityPages=[],cityErrors=[];
  try{
   for(let i=0;i<2;i++){
    const ctx=await browser.newContext({viewport:i?{width:390,height:844}:{width:1280,height:800}});
    cityContexts.push(ctx);await ctx.addCookies([{name:'kekip_session',value:cookies[i].split('=')[1],url:base}]);
    const page=await ctx.newPage();cityPages.push(page);page.on('pageerror',e=>cityErrors.push(e.message));
    await page.goto(base+'/party-lab/city.html?avatar22=1&cityScope=party',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.draw?.name==='renderFrame'&&city22State&&!city22Failed,null,{timeout:45000});
    assert.equal(await page.locator('#cityOnlineToggle').count(),1);
    await page.getByRole('button',{name:'Ayarlar',exact:true}).click();
    await page.locator('#cityOnlineToggle').click();await page.waitForFunction(()=>window.CityOnline?.online,null,{timeout:30000});
    await page.getByRole('button',{name:'Kapat',exact:true}).click();
   }
   const [a,b]=cityPages;
   await a.waitForFunction(()=>window.CityOnline.remotes(1/60).some(x=>x.state.name==='qa_motion_b'&&x.state.look22?.hair==='g22-hair-test'&&x.motion22),null,{timeout:30000});
   const ownStart=await b.evaluate(()=>({x:p.x,y:p.y}));
   await b.keyboard.down('ArrowRight');
   try{await a.waitForFunction(start=>window.CityOnline.remotes(1/60).some(x=>x.state.name==='qa_motion_b'&&Math.hypot(x.state.x-start.x,x.state.y-start.y)>.04&&x.motion22?.mode==='walk'),ownStart,{timeout:15000});}finally{await b.keyboard.up('ArrowRight');}
   await post('avatar22-save',{username:'qa_motion_b',character:'gece',selection:{hat:'22-hat-test'}},cookies[1]);
   await a.waitForFunction(()=>window.CityOnline.remotes(1/60).some(x=>x.state.name==='qa_motion_b'&&x.state.look22?.hat==='22-hat-test'&&!x.state.look22?.hair&&x.state.lookRevision>0),null,{timeout:15000});
   assert.deepEqual(cityErrors,[]);
   await a.screenshot({path:'qa-avatar22-city-desktop.png'});
   await b.screenshot({path:'qa-avatar22-city-mobile.png'});
   await b.getByRole('button',{name:'Ayarlar',exact:true}).click();await b.locator('#cityOnlineToggle').click();
   await a.waitForFunction(()=>window.CityOnline.remotes(1/60).length===0,null,{timeout:15000});
   // A public city member must not appear in a private party instance.
   isolated.disconnect();
   const publicVisitor=await connect('/city-motion',cookies[2]);
   try{const joined=await call(publicVisitor,'city:join',{version:1,scope:'public'});assert.ok(joined.ok);assert.equal(joined.state.players.length,1);assert.ok(!joined.state.players.some(p=>p.name==='qa_motion_a'));assert.equal(await a.evaluate(()=>window.CityOnline.remotes(1/60).length),0);}finally{publicVisitor.disconnect();}
   console.log('PASS Avatar22 real city: two authenticated Chromium clients, isolated party, motion, persisted live cosmetics and disconnect');
   // Exercise the actual production paintActor path, not just the standalone renderer.
   await a.goto(base+'/party-lab/city.html?avatar30=1',{waitUntil:'domcontentloaded'});
   await a.waitForFunction(()=>window.draw?.name==='renderFrame'&&window.KEKIPCity30Pilot?.ready&&window.KEKIPCity30Pilot.stats.draws>2,null,{timeout:60000});
   const pilotBefore=await a.evaluate(()=>({x:p.x,y:p.y,draws:window.KEKIPCity30Pilot.stats.draws}));
   await a.keyboard.down('ArrowRight');
   try{await a.waitForFunction(before=>Math.hypot(p.x-before.x,p.y-before.y)>.02&&window.KEKIPCity30Pilot.stats.draws>before.draws+2,pilotBefore,{timeout:20000});}finally{await a.keyboard.up('ArrowRight');}
   await a.locator('canvas').first().evaluate(el=>{el.tabIndex=0;el.focus();});
   await a.keyboard.press('Space');
   await a.waitForFunction(()=>window.KEKIPCity30Pilot.stats.phase==='air',null,{timeout:15000});
   await a.waitForFunction(()=>window.KEKIPCity30Pilot.stats.action===null,null,{timeout:15000});
   // Desktop jump is keyboard-only; check that the retired button stays removed.
   assert.equal(await a.locator('#city30Jump').count(),0);
   await a.keyboard.press('Space');
   await a.waitForFunction(()=>window.KEKIPCity30Pilot.stats.action==='jump',null,{timeout:15000});
   await a.waitForFunction(()=>window.KEKIPCity30Pilot.stats.action===null,null,{timeout:15000});
   const bench=await a.evaluate(()=>{const o=W.objects.find(o=>o.action==='sit'&&o.kind!=='cafeSeat');if(!o)return null;activity={kind:'sit',id:o.id,start:performance.now(),direction:interactionDirection(o)};return o.id;});
   assert.ok(bench,'city must have a seat');
   await a.waitForFunction(()=>window.KEKIPCity30Pilot.stats.action==='seated',null,{timeout:15000});
   const seatedDraws=await a.evaluate(()=>window.KEKIPCity30Pilot.stats.draws);
   await a.waitForFunction(n=>window.KEKIPCity30Pilot.stats.draws>n+2,seatedDraws,{timeout:15000});
   await a.screenshot({path:'qa-avatar30-seated.png'});
   await a.evaluate(()=>{activity=null;});
   await a.waitForFunction(()=>window.KEKIPCity30Pilot.stats.action===null,null,{timeout:15000});
   console.log('PASS Avatar30 city keyboard jump, retired button and seated rendering lifecycle');
   const pilot=await a.evaluate(()=>window.KEKIPCity30Pilot.stats);
   assert.equal(pilot.failed,false);assert.ok(pilot.renderer.renders>0);
   assert.deepEqual(cityErrors,[]);
   console.log('PASS Avatar30 active city actor rendering '+JSON.stringify(pilot));
   // Gece GLB network pilot: same authenticated party, two real browser clients.
   for(const page of [a,b]){
    await page.bringToFront();
    await page.goto(base+'/party-lab/city.html?cityScope=party',{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.draw?.name==='renderFrame'&&window.KEKIPCity30Pilot?.ready,null,{timeout:60000});
    await page.waitForFunction(()=>window.KEKIPCity30Pilot.stats.renderer?.geceLoads>=1,null,{timeout:90000});
    await page.getByRole('button',{name:'Ayarlar',exact:true}).click();
    await page.locator('#cityOnlineToggle').click();
    await page.waitForFunction(()=>window.CityOnline?.online,null,{timeout:30000});
    await page.getByRole('button',{name:'Kapat',exact:true}).click();
   }
   await a.bringToFront();
   let originHandle;
   try{originHandle=await a.waitForFunction(()=>{
    if(window.KEKIPCity30Pilot?.stats?.renderer?.geceLoads<2)return false;
    const x=window.CityOnline?.remotes(1/60).find(x=>x.state?.name==='qa_motion_b'&&x.motion22);
    return x&&Number.isFinite(x.state.x)&&Number.isFinite(x.state.y)?{x:x.state.x,y:x.state.y}:false;
   },null,{timeout:90000});
   }catch(error){
    const states=await Promise.all([a,b].map(page=>page.evaluate(()=>({visible:!document.hidden,online:window.CityOnline?.online,character:window.CityOnline?.character,stats:window.KEKIPCity30Pilot?.stats,remotes:window.CityOnline?.remotes(1/60).map(x=>({name:x.state?.name,character:x.state?.character,x:x.state?.x,y:x.state?.y,mode:x.state?.mode,hasMotion:!!x.motion22}))}))));
    console.error('GECE REMOTE LOAD',JSON.stringify(states));throw error;
   }
   const remoteOrigin=await originHandle.jsonValue();await originHandle.dispose();
   await b.bringToFront();
   const senderOrigin=await b.evaluate(()=>({...window.KEKIPCity30Pilot.stats.position}));
   await b.keyboard.down('ArrowRight');
   try{
    await b.waitForFunction(start=>{const s=window.KEKIPCity30Pilot.stats;return Math.hypot(s.position.x-start.x,s.position.y-start.y)>.04&&s.motionMode==='walk';},senderOrigin,{timeout:30000,polling:100});
    // The observing tab is backgrounded while the sender owns keyboard
    // focus. Timer polling does not depend on its animation-frame cadence.
    try{
     await a.waitForFunction(start=>window.CityOnline.remotes(1/60).some(x=>x.state?.name==='qa_motion_b'&&Math.hypot(x.state.x-start.x,x.state.y-start.y)>.04&&x.state.mode==='walk'&&x.motion22),remoteOrigin,{timeout:45000,polling:100});
    }catch(error){
     const diagnostic=await a.evaluate(()=>({online:window.CityOnline?.online,stats:window.KEKIPCity30Pilot?.stats,remotes:window.CityOnline?.remotes(1/60).map(x=>({name:x.state?.name,mode:x.state?.mode,x:x.state?.x,y:x.state?.y,visualMode:x.motion22?.mode}))}));
     console.error('GECE REMOTE MOVEMENT',JSON.stringify({origin:remoteOrigin,...diagnostic}));throw error;
    }
   }finally{await b.keyboard.up('ArrowRight');}
   await a.bringToFront();await a.screenshot({path:'qa-gece-network.png'});
   await b.getByRole('button',{name:'Ayarlar',exact:true}).click();await b.locator('#cityOnlineToggle').click();
   await a.waitForFunction(()=>window.CityOnline.remotes(1/60).length===0,null,{timeout:30000});
   assert.equal(await a.evaluate(()=>window.KEKIPCity30Pilot.stats.failed),false);
   assert.deepEqual(cityErrors,[]);
   console.log('PASS Gece real authenticated two-client motion and disconnect');


  }finally{for(const ctx of cityContexts)await ctx.close();await browser.close();browser=null;isolated.disconnect();}
  for(const i of [1,0,2])await party(i,'leave');
  }
 }finally{for(const s of sockets)s.disconnect();await browser?.close();server?.kill('SIGTERM');await db.end();}
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});

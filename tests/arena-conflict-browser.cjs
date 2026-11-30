'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {openRound,advanceRound,visibleRound,registerPress,settleRound,gameOptions}=require('../arena-games');
const publicDir=path.resolve(__dirname,'../public');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const viewport of [{width:1280,height:800},{width:390,height:844},{width:320,height:640},{width:844,height:390}]){
   const page=await browser.newPage({viewport});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    const listeners={};
    window.io=()=>({connected:true,on(name,fn){listeners[name]=fn;},connect(){},timeout(){return this;},emit(_name,_payload,ack){ack(null,{ok:true,press:{kind:'answer'}});}});
    window.__arenaState=data=>listeners['arena:state'](data);
   });
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.hostname!=='arena.test')return route.abort();
    const file=path.resolve(publicDir,'.'+u.pathname);
    if(!file.startsWith(publicDir+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
    const ext=path.extname(file);
    if(ext==='.html'){
     const html=fs.readFileSync(file,'utf8').replace(/<script[^>]*src="([^"]+)"[^>]*>[^<]*<[/]script>/g,(tag,src)=>src.startsWith('/arena-client.js')?tag:'');
     return route.fulfill({contentType:'text/html',body:html});
    }
    return route.fulfill({contentType:mime[ext]||'application/octet-stream',body:fs.readFileSync(file)});
   });
   await page.goto('http://arena.test/arena.html');
   await page.waitForFunction(()=>!document.documentElement.dataset.kpLobbyBoot);
   const engine=openRound(0,()=>0,'color_conflict');
   let now=2000;advanceRound(engine,now);
   const state=(challenge,serverTime)=>({code:'ABCDE',phase:'round',number:1,deadline:0,game:'color_conflict',availableGames:gameOptions,settings:{rounds:6,games:['color_conflict']},party:false,host:'p0',you:'p0',players:[{username:'p0',online:true,total:0,last:0,answered:false},{username:'p1',online:true,total:0,last:0,answered:false}],challenge:{...challenge,matchToken:'browser-fixture'},serverTime});
   for(let i=0;i<5;i++){
    const challenge=visibleRound(engine,'p0',now);
    await page.evaluate(data=>window.__arenaState(data),state(challenge,now));
    const svg=page.locator('#arenaConflictStimulus'),word=page.locator('#arenaConflictWord');
    assert.equal(await svg.isVisible(),true,'question SVG must be visible');
    assert.equal(await svg.getAttribute('hidden'),null,'SVG hidden attribute must be removed');
    assert.ok((await word.textContent()).length>0,'word text must be populated');
    assert.ok(await page.locator('#arenaConflictShape').getAttribute('d'));
    const buttons=page.locator('#arenaConflictOptions button:visible');
    assert.equal(await buttons.count(),i<2?4:6);
    const colors=await buttons.evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).backgroundColor));
    assert.equal(new Set(colors).size,colors.length,'each visible answer tile has its own computed color');
    const rule=await page.locator('#arenaConflictRule').textContent();
    const expected=challenge.mode==='word'?'KELİME NE DİYOR?':challenge.mode==='ink'?'HARFLER NE RENK?':({circle:'DAİRENİN',square:'KARENİN',triangle:'ÜÇGENİN',hexagon:'ALTIGENİN'}[challenge.shape]+' RENGİNİ SEÇ');
    assert.equal(rule,expected,'rule must clearly match question type');
    now+=engine.responseWindow;advanceRound(engine,now);
    if(i<4){
     await page.evaluate(data=>window.__arenaState(data),state(visibleRound(engine,'p0',now),now));
     assert.equal(await svg.isVisible(),false,'between questions SVG must be hidden');
     assert.equal(await word.textContent(),'','expired question must be cleared');
     now=engine.conflictNextAt;advanceRound(engine,now);
    }
   }
   let seed=829;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
   const boards=new Map();for(let i=0;i<100&&boards.size<3;i++){const r=openRound(0,random,'change_detect');boards.set(r.changeKind,r);}
   assert.equal(boards.size,3);
   let round=1;
   for(const r of boards.values()){
    round++;advanceRound(r,2000);
    const send=async(t)=>page.evaluate(data=>window.__arenaState(data),{...state(visibleRound(r,'p0',t),t),game:'change_detect',number:round,settings:{rounds:6,games:['change_detect']}});
    await send(2000);const tiles=page.locator('#arenaChangeGrid button');
    assert.equal(await page.locator('#arenaChangeGrid svg:visible').count(),6);
    assert.equal(await page.locator('#arenaChangeGrid button:disabled').count(),6);
    const before=await tiles.evaluateAll(nodes=>nodes.map(n=>n.innerHTML));
    const bounds=await tiles.evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {width:b.width,height:b.height,x:b.x,y:b.y}}));
    assert.ok(bounds.every(b=>b.width>=44&&b.height>=44&&b.x>=-1&&b.x+b.width<=viewport.width+1),'tap targets fit viewport width');
    advanceRound(r,6000);await send(6000);assert.equal(await page.locator('#arenaChangeGrid svg').count(),0);
    advanceRound(r,6500);await send(6500);
    assert.equal(await page.locator('#arenaChangeGrid svg:visible').count(),6);
    assert.equal(await page.locator('#arenaChangeGrid button:enabled').count(),6);
    const after=await tiles.evaluateAll(nodes=>nodes.map(n=>n.innerHTML));
    const nextBounds=await tiles.evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {width:b.width,height:b.height,x:b.x,y:b.y}}));
    assert.ok(nextBounds.every((b,i)=>Math.abs(b.width-bounds[i].width)<1&&Math.abs(b.height-bounds[i].height)<1),'same board geometry in preview and answer');
    assert.deepEqual(before.map((s,i)=>s===after[i]?-1:i).filter(i=>i>=0),[r.odd],r.changeKind+' should visually modify exactly one tile');
    const summary={...state(null,10500),game:'change_detect',number:round,phase:'summary',deadline:15500,challenge:null,settings:{rounds:6,games:['change_detect']},changeAnswer:{before:r.before,after:r.after,odd:r.odd,kind:r.changeKind}};
    summary.players[0].reaction={kind:'hit',choice:r.odd,ms:200,points:100};
    await page.evaluate(data=>window.__arenaState(data),summary);
    assert.equal(await page.locator('#arenaChangeReveal').isVisible(),true);
    assert.equal(await page.locator('#arenaChangeReveal svg:visible').count(),2);
    assert.equal(await page.locator('#arenaChangeGrid button[data-state=correct]').count(),1);
    assert.equal(await page.locator('#arenaChangeReveal .change-score').textContent(),'+100 PUAN');
    const ids=await page.locator('#arenaChange svg linearGradient').evaluateAll(nodes=>nodes.map(n=>n.id));
    assert.equal(new Set(ids).size,ids.length);
    assert.equal(await page.locator('#arenaChangeReveal .change-review-tile').count(),2);
   }
   const hunt=openRound(0,random,'target_hunt');let ht=2000,moves=0;round++;
   const sendHunt=async(t)=>page.evaluate(data=>window.__arenaState(data),{...state(visibleRound(hunt,'p0',t),t),game:'target_hunt',number:round,settings:{rounds:6,games:['target_hunt']}});
   for(let wave=1;wave<=5;wave++){
    advanceRound(hunt,ht);await sendHunt(ht);
    const c=visibleRound(hunt,'p0',ht),tiles=page.locator('#arenaHuntGrid button');
    assert.equal(await tiles.count(),9);
    assert.equal(await page.locator('#arenaHuntGrid [data-state=target]:visible').count(),1);
    assert.equal(await page.locator('#arenaHuntGrid [data-state=trap]:visible').count(),2);
    assert.equal(await page.locator('#arenaHuntGrid button:enabled').count(),3);
    const bounds=await tiles.evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return {width:b.width,height:b.height,x:b.x}}));
    assert.ok(bounds.every(b=>b.width>=44&&b.height>=44&&b.x>=-1&&b.x+b.width<=viewport.width+1),'hunt tap targets fit viewport width');
    const moved=advanceRound(hunt,ht+Math.floor((c.endsAt-ht)/2));
    if(moved){moves++;const d=visibleRound(hunt,'p0',ht+Math.floor((c.endsAt-ht)/2));await sendHunt(d.positionStartedAt);assert.notEqual(d.target,c.target);assert.equal(await tiles.nth(d.target).getAttribute('data-state'),'target');assert.equal(await tiles.nth(c.target).getAttribute('data-state'),'blank');}
    const d=visibleRound(hunt,'p0',ht+Math.floor((c.endsAt-ht)/2));
    const pressTime=Math.max(ht+200,d.positionStartedAt+200);
    assert.ok(registerPress(hunt,'p0',pressTime,d.target,wave));
    await sendHunt(pressTime);
    assert.equal(await page.locator('#arenaHuntGrid button:enabled').count(),0);
    assert.equal(await page.locator('#arenaHuntRule').textContent(),'İSABET!');
    assert.equal(await page.locator('#arenaHuntProgress [data-result=hit]').count(),wave);
    advanceRound(hunt,c.endsAt);await sendHunt(c.endsAt);
    assert.equal(await page.locator('#arenaHuntGrid [data-state=target]').count(),0);
    ht=hunt.huntNextAt;
   }
   assert.equal(moves,2);
   const hs={...state(null,14000),game:'target_hunt',number:round,phase:'summary',deadline:20000,challenge:null,settings:{rounds:6,games:['target_hunt']}};
   hs.players[0].reaction=settleRound(hunt,['p0']).get('p0');
   await page.evaluate(data=>window.__arenaState(data),hs);
   assert.equal(await page.locator('#arenaHuntResult').isVisible(),true);
   assert.equal(await page.locator('#arenaHuntGrid').isVisible(),false);
   assert.equal(await page.locator('#arenaHuntResult .hunt-result-list>div').count(),5);
   assert.equal(await page.locator('#arenaHuntResult .hunt-score').textContent(), '+'+hs.players[0].reaction.points+' PUAN');
   assert.equal(await page.locator('#arenaHuntProgress [data-result=hit]').count(),5);
   assert.deepEqual(errors,[],'client runtime errors');
   console.log('Conflict browser visibility passed:',viewport);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

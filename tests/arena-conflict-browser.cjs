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
    const listeners={};window.__arenaEmits=[];
    window.io=()=>({connected:true,on(name,fn){listeners[name]=fn;},connect(){},timeout(){return this;},emit(_name,_payload,ack){window.__arenaEmits.push({event:_name,payload:_payload});if(_payload?.targetToken&&window.__holdHunt){window.__heldHunt={payload:_payload,ack};return;}ack(null,{ok:true,press:{kind:'answer'}});}});
    window.__arenaState=data=>listeners['arena:state'](data);
    window.__arenaConnect=()=>listeners.connect();
   });
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.hostname!=='arena.test')return route.abort();
    const file=path.resolve(publicDir,'.'+u.pathname);
    if(!file.startsWith(publicDir+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
    const ext=path.extname(file);
    if(ext==='.html'){
     const html=fs.readFileSync(file,'utf8').replace(/<script[^>]*src="([^"]+)"[^>]*>[^<]*<[/]script>/g,(tag,src)=>(src.startsWith('/arena-client.js')||src.startsWith('/arena-city-lobby.js')||src.startsWith('/arena-city-entry.js'))?tag:'');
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
   const hunt=openRound(0,random,'target_hunt');round++;advanceRound(hunt,2000);
   const sendHunt=async(t)=>page.evaluate(data=>window.__arenaState(data),{...state(visibleRound(hunt,'p0',t),t),huntRace:[{username:'p0',...visibleRound(hunt,'p0',t)},{username:'p1',points:0,hits:0}],game:'target_hunt',number:round,settings:{rounds:6,games:['target_hunt']}});
   for(let j=0;j<8;j++){
    const t=2200+j*200,c=visibleRound(hunt,'p0',t);await sendHunt(t);
    assert.equal(await page.locator('#arenaHuntGrid [data-kind=target]:visible').count(),1);
    assert.equal(await page.locator('#arenaHuntGrid [data-kind=trap]:visible').count(),c.trap?1:0);
    assert.equal(await page.locator('#arenaHuntGrid button:enabled').count(),c.trap?2:1);
    const geometry=await page.locator('#arenaHuntGrid').evaluate(el=>{const r=el.getBoundingClientRect();return [...el.querySelectorAll('button')].map(b=>{const x=b.getBoundingClientRect();return {w:x.width,h:x.height,left:x.left-r.left,right:r.right-x.right,top:x.top-r.top,bottom:r.bottom-x.bottom};});});
    assert.ok(geometry.every(x=>x.w>=44&&x.h>=44&&Math.min(x.left,x.right,x.top,x.bottom)>=-1),'orbs fit the playfield');
    assert.ok(registerPress(hunt,'p0',t,'target',c.targetToken,{x:0,y:0}));
   }
   await sendHunt(4000);
   // Pointerdown consumes the visible target before the server replies.
   await page.evaluate(()=>{window.__holdHunt=true;});
   const orb=page.locator('#arenaHuntGrid [data-kind=target]');const rect=await orb.boundingBox();
   await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);await page.mouse.down();
   assert.equal(await orb.count(),0);assert.ok(await page.locator('#arenaHuntGrid .hunt-burst[data-grade=perfect]').count()>0);
   const held=await page.evaluate(()=>window.__heldHunt?.payload);assert.ok(held?.targetToken);assert.ok(Math.hypot(held.aim.x,held.aim.y)<.28);
   const pressed=visibleRound(hunt,'p0',4000);assert.ok(registerPress(hunt,'p0',4000,'target',pressed.targetToken,held.aim));
   await page.evaluate(()=>{window.__heldHunt.ack(null,{ok:true,press:{kind:'answer'}});window.__holdHunt=false;});
   await page.mouse.up();await sendHunt(4000);assert.equal(await orb.count(),1);assert.ok(await page.locator('#arenaHuntGrid .hunt-burst[data-grade=perfect]').count()>0);assert.equal(await page.locator('#arenaHuntProgress .hunt-racer').count(),2);
   assert.match(await page.locator('#arenaHuntRule').textContent(),/KOMBO/);
   await page.evaluate(()=>{window.__holdHunt=true;window.__heldHunt=null;});
   await page.locator('#arenaHuntGrid').click({position:{x:8,y:8}});
   await page.waitForFunction(()=>window.__heldHunt?.payload?.choice==='miss');
   const miss=await page.evaluate(()=>window.__heldHunt.payload);assert.equal(miss.choice,'miss');assert.equal(await orb.count(),0);
   const mc=visibleRound(hunt,'p0',4200);assert.ok(registerPress(hunt,'p0',4200,'miss',mc.targetToken,miss.aim));
   await page.evaluate(()=>{window.__heldHunt.ack(null,{ok:true,press:{kind:'answer'}});window.__holdHunt=false;});
   await sendHunt(4200);assert.equal(await orb.count(),1);assert.match(await page.locator('#arenaHuntRule').textContent(),/BOŞ ATIŞ/);
   advanceRound(hunt,17000);await sendHunt(17000);assert.equal(await page.locator('#arenaHuntGrid button').count(),0);
   const hs={...state(null,17000),game:'target_hunt',number:round,phase:'summary',deadline:23000,challenge:null,settings:{rounds:6,games:['target_hunt']}};
   hs.players[0].reaction=settleRound(hunt,['p0']).get('p0');await page.evaluate(data=>window.__arenaState(data),hs);
   assert.equal(await page.locator('#arenaHuntResult').isVisible(),true);
   assert.equal(await page.locator('#arenaHuntGrid').isVisible(),false);
   assert.equal(await page.locator('#arenaHuntResult .hunt-final-stats>div').count(),6);
   assert.equal(await page.locator('#arenaHuntResult .hunt-score').textContent(),'+'+hs.players[0].reaction.points+' PUAN');
   const standings=Array.from({length:8},(_,i)=>({username:'player_'+i,rank:i+1,total:800-i*50,hits:5,wrong:0,early:0,missed:1,fastest:200,bestError:null}));
   const final={...hs,phase:'final',deadline:32000,serverTime:23000,you:'player_0',results:{id:'qa-final',games:['target_hunt'],standings,cancelled:false}};
   await page.evaluate(data=>window.__arenaState(data),final);
   assert.equal(await page.locator('#apPodium .ap-podium-card').count(),3);
   assert.equal(await page.locator('#apPersonalGrid .ap-personal-stat').count(),5);
   assert.equal(await page.locator('#apStar').isVisible(),true);
   const fits=()=>page.locator('#apPodium').evaluate(el=>{const r=el.getBoundingClientRect();return [...el.querySelectorAll('.ap-podium-card')].every(n=>{const c=n.getBoundingClientRect();return c.left>=r.left-1&&c.right<=r.right+1;});});
   assert.equal(await fits(),true);
   await page.evaluate(data=>window.__arenaState(data),{...final,results:{...final.results,id:'qa-tie',standings:standings.map(p=>({...p,rank:1,total:800}))}});
   assert.equal(await page.locator('#apPodium .ap-podium-card').count(),8);
   assert.match(await page.locator('#apPodiumTitle').textContent(),/ORTAK/);
   assert.equal(await fits(),true);
   const lobby={...state(null,24000),phase:'lobby',cityLobby:true,challenge:null,players:[{username:'p0',slot:0,online:true,ready:false,total:0,last:0},{username:'p1',slot:4,online:true,ready:true,total:0,last:0}]};
   await page.evaluate(data=>window.__arenaState(data),lobby);
   assert.equal(await page.locator('.cal-royal').isVisible(),true);
   assert.equal(await page.locator('.cal-slot').count(),8);
   assert.equal(await page.locator('.cal-slot[data-occupied=true]').count(),2);
   assert.equal(await page.locator('.cal-slot[data-seat="4"] .cal-name').textContent(),'p1');
   assert.equal(await page.locator('.cal-ready').textContent(),'✓ Hazırım');
   assert.equal(await page.locator('.cal-start').isDisabled(),true);
   assert.ok(await page.locator('.cal-slot').evaluateAll(nodes=>nodes.every(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.height>0&&r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;})));
   await page.evaluate(data=>window.__arenaState(data),{...lobby,players:lobby.players.map(p=>({...p,ready:true}))});
   assert.equal(await page.locator('.cal-start').isEnabled(),true);
   assert.equal(await page.locator('.cal-ready').getAttribute('aria-pressed'),'true');
   await page.evaluate(data=>window.__arenaState(data),{...lobby,players:[lobby.players[1]],host:'p1',you:'p1'});
   assert.equal(await page.locator('.cal-slot[data-seat="0"]').getAttribute('data-occupied'),'false');
   assert.equal(await page.locator('.cal-slot[data-seat="4"]').getAttribute('data-occupied'),'true');
   await page.goto('http://arena.test/arena.html?city=1',{waitUntil:'load'});
   await page.waitForFunction(()=>!document.documentElement.dataset.kpLobbyBoot);
   assert.ok(await page.evaluate(()=>!!window.CityArenaEntry),'City entry initialization: '+JSON.stringify(errors));
   await page.evaluate(()=>window.__arenaConnect());
   assert.equal(await page.locator('.cae-hall').isVisible(),true);
   assert.equal(await page.locator('.cae-hall #arenaCreate').count(),1);
   assert.equal(await page.locator('.cae-hall #arenaJoin').count(),1);
   assert.equal(await page.locator('.cae-hall #arenaCreate button').isEnabled(),true);
   await page.locator('#arenaCode').fill('abc23');
   assert.equal(await page.locator('#arenaCode').inputValue(),'ABC23');
   await page.locator('#arenaJoin button[type=submit]').click();
   await page.waitForFunction(()=>window.__arenaEmits.some(e=>e.event==='arena:join'&&e.payload.code==='ABC23'));
   await page.locator('#arenaCreate button[type=submit]').click();
   await page.waitForFunction(()=>window.__arenaEmits.some(e=>e.event==='arena:create'&&e.payload.city===true));
   await page.evaluate(data=>window.__arenaState(data),lobby);
   assert.equal(await page.locator('.cae-hall').isVisible(),false);
   assert.equal(await page.locator('.cal-royal').isVisible(),true);
   await page.locator('.cal-mode').click();
   assert.equal(await page.locator('.cal-settings').isVisible(),true);
   assert.equal(await page.locator('.cal-settings .arena-mode-card').count(),gameOptions.length);
   await page.evaluate(data=>window.__arenaState(data),{...lobby,phase:'countdown',deadline:27000,serverTime:24000,players:lobby.players.map(p=>({...p,ready:true}))});
   assert.equal(await page.locator('.cal-settings').isVisible(),false);
   assert.equal(await page.locator('.cal-countdown').isVisible(),true);
   assert.match(await page.locator('.cal-count-digit').textContent(),/^[123]$/);
   assert.equal(await page.locator('#arenaStage').isVisible(),false);
   await page.evaluate(data=>window.__arenaState(data),lobby);
   assert.equal(await page.locator('.cal-countdown').isVisible(),false);
   assert.deepEqual(errors,[],'client runtime errors');
   console.log('Conflict browser visibility passed:',viewport);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),express=require('express'),{createServer}=require('node:http'),{Server}=require('socket.io'),path=require('node:path');
const {attachMicrophone}=require('../mikrofon-sende');
(async()=>{
 const app=express(),server=createServer(app),io=new Server(server);let t=1000,tick;const records=[];
 const backend=attachMicrophone(io,{socketAccount:async socket=>{const name=String(socket.handshake.headers.cookie||'').match(/qa=(player[01])/)?.[1];if(!name)throw Error('missing account');return {id:name,username:name};},sessionToken:()=> 'qa-session',recordGameResults:async(...args)=>{records.push(args);return {cards:[]};}},{now:()=>t,schedule:f=>{tick=f;return 1},cancel(){},env:{}});
 const advance=ms=>{t+=ms;tick();};
 // Real Socket.IO and browser UI, fake account service and DB; portrait/reward APIs intentionally mocked.
 app.use(express.json());app.post('/api/account/:action',(req,res)=>res.json({username:String(req.headers.cookie||'').match(/qa=(player[01])/)?.[1],offers:[],preferences:{sound:true,effects:true,ambient:true}}));
 app.use(express.static(path.join(__dirname,'../public')));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 try{
  for(const viewport of [{width:1280,height:800},{width:390,height:844},{width:320,height:640},{width:844,height:390}]){
   const contexts=await Promise.all([0,1].map(()=>browser.newContext({viewport,permissions:['microphone']})));
   try{
    const pages=await Promise.all(contexts.map(async(c,i)=>{await c.addCookies([{name:'qa',value:'player'+i,url:base}]);const p=await c.newPage();await p.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==base)return route.abort();if(['/avatar-portraits.js','/experience-settings.js','/reward-effects.js','/match-cards.js'].includes(u.pathname))return route.fulfill({contentType:'application/javascript',body:''});return route.continue();});return p;}));
    const [a,b]=pages,errors=[];for(const p of pages){p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/mikrofon-sende.html');}
    const visible=async(p,id)=>p.locator('#'+id).waitFor({state:'visible'});
    const fits=async(p)=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+viewport.width);
    // Wait for socket authentication by retrying create until acknowledged.
    for(let i=0;i<10&&!(await a.locator('#room').isVisible());i++){await a.locator('#create').click();await a.waitForTimeout(150);}
    await visible(a,'room');await a.locator('[name=rounds]').selectOption('1');await a.locator('#save').click();await a.waitForTimeout(100);
    const code=await a.locator('#roomCode').textContent();await b.locator('#code').fill(code);await b.locator('#join').click();await visible(b,'room');for(const p of pages)await fits(p);
    // Verify dirty host settings survive incoming ready/voice snapshots.
    await a.locator('[name=think]').selectOption('15');await b.locator('#ready').click();await a.waitForTimeout(150);assert.equal(await a.locator('[name=think]').inputValue(),'15');await a.locator('[name=think]').selectOption('10');await a.locator('#save').click();await a.waitForTimeout(150);
    await a.locator('#ready').click();await b.locator('#ready').click();await a.locator('#start').click();await visible(a,'wordJoker');
    const word=await a.locator('#word').textContent();await a.locator('#wordJoker').click();await a.waitForFunction(old=>document.querySelector('#word').textContent!==old,word);await a.locator('#timeJoker').click();await a.waitForFunction(()=>document.querySelector('#timeJokerCount').textContent==='0');await a.locator('#singReady').click();await visible(a,'finish');await a.locator('#finish').click();await visible(b,'juryForm');assert.equal(await a.locator('#juryForm').isVisible(),false);await b.locator('input[name=valid][value=yes]').check();await b.locator('#juryForm button[type=submit]').click();await visible(a,'turnScore');for(const p of pages)await fits(p);advance(3000);await visible(b,'singReady');await b.locator('#singReady').click();await visible(b,'finish');await b.locator('#finish').click();await visible(a,'juryForm');await a.locator('input[name=valid][value=yes]').check();await a.locator('#juryForm button[type=submit]').click();await visible(b,'turnScore');advance(3000);for(const p of pages){await visible(p,'finalScreen');await fits(p);assert.equal(await p.locator('#finalPodium .micPlace').count(),2);assert.equal(await p.locator('#finalHistoryRows li').count(),1);assert.equal(await p.locator('#match').isVisible(),false);}
    await a.locator('#finalRematch').click();await visible(a,'lobbyLayout');await a.locator('#leave').click();await b.locator('#leave').click();await visible(b,'entry');assert.deepEqual(errors,[]);
   }finally{await Promise.all(contexts.map(c=>c.close()));}
  }
  assert.equal(records.length,4);console.log('Mikrofon Sende: desktop and 3 mobile/landscape viewport flows passed');
 }finally{await browser.close();backend.close();await new Promise(resolve=>io.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});

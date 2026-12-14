'use strict';
const {chromium}=require('playwright'),express=require('express'),http=require('node:http'),{Server}=require('socket.io'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {attachArenaWorldLive}=require('../arena-world-live');
(async()=>{
 const root=path.resolve('public'),app=express();
 for(const page of ['arena-world-preview.html','arena-world-lobby.html'])app.get('/party-lab/'+page,(_q,r)=>r.type('html').send(fs.readFileSync(path.join(root,'party-lab',page),'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/').replace('"imports":{','"imports":{"https://cdn.jsdelivr.net/npm/three@0.170.0/":"/__three/",')));
 app.use('/__three',express.static(path.resolve('node_modules/three')));app.use(express.static(root));
 const server=http.createServer(app),io=new Server(server);
 const accounts={async socketAccount(s){const id=/arenaQA=([ab])(?:;|$)/.exec(s.request.headers.cookie||'')?.[1];if(!id)throw Error('unauthorized');return {id,username:id==='a'?'Uzun oyuncu ismi masaüstü':'Mobil oyuncu',onboarded:true}},sessionToken:r=>r.get('cookie')};
 const live=attachArenaWorldLive(io,accounts);let browser;const errors=[];
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  async function open(id,mobile){const ctx=await browser.newContext({hasTouch:mobile,deviceScaleFactor:mobile?3:1,viewport:mobile?{width:390,height:844}:{width:1100,height:760}});await ctx.addCookies([{name:'arenaQA',value:id,url:base}]);const p=await ctx.newPage();p.setDefaultTimeout(90000);p.on('requestfailed',r=>console.error(r.url().slice(0,140),r.failure()));p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))});p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});await p.goto(base+'/party-lab/arena-world-lobby.html');await p.locator('#entry').waitFor({state:'visible'});return p;}
  const a=await open('a',false),b=await open('b',true);await a.locator('#create').click();await a.locator('#room').waitFor({state:'visible'});const code=await a.locator('#room-code').textContent();await b.locator('#code').fill(code);await b.locator('#join').click();await b.locator('#room').waitFor({state:'visible'});
  await b.waitForTimeout(350);await b.locator('#character').selectOption('golge');await b.waitForTimeout(400);await a.locator('#ready').click();await b.locator('#ready').click();await a.locator('#start').waitFor({state:'visible'});await a.waitForFunction(()=>!document.querySelector('#start').disabled);await a.waitForTimeout(350);await a.locator('#start').click();
  for(const p of [a,b]){await p.locator('#enter-match').waitFor({state:'visible'});assert.equal(await p.locator('#players .seat').count(),8);assert.equal(await p.locator('#players .seat-portrait canvas').count(),2);}
  fs.mkdirSync('arena-world-live-qa',{recursive:true});await b.screenshot({path:'arena-world-live-qa/mobile-lobby.png'});await Promise.all([a,b].map(p=>p.locator('#enter-match').click()));
  for(const p of [a,b])await p.waitForFunction(()=>window.arenaWorldAudit?.network?.connected&&window.arenaWorldAudit.rendered,{},{timeout:180000,polling:200}).catch(async e=>{console.error(p.url(),await p.evaluate(()=>[document.body.innerText.slice(0,300),window.arenaWorldAudit?.network?.connected,window.arenaWorldAudit?.rendered]));throw e});
  await a.waitForFunction(()=>window.arenaWorldAudit.network.opening===null,null,{timeout:100000});await b.waitForFunction(()=>window.arenaWorldAudit.network.opening===null,null,{timeout:100000});
  assert.equal(await b.evaluate(()=>window.arenaWorldAudit.pixelRatio),1);
  await a.locator('.kp-chat-toggle').click();await a.locator('.kp-chat-form input').fill('Kekipoly sohbet testi');await a.locator('.kp-chat-form button').click();await b.locator('.kp-chat-toggle').click();await b.locator('.kp-chat-log').getByText('Kekipoly sohbet testi',{exact:true}).waitFor({state:'visible'});await a.locator('.kp-chat-toggle').click();await b.locator('.kp-chat-toggle').click();
  const first=await a.evaluate(()=>window.arenaWorldAudit.network.activeSlot);
  for(const slot of [first,1-first]){
   const page=[a,b][slot];
   await page.waitForFunction(i=>window.arenaWorldAudit.network.phase==='await-roll'&&window.arenaWorldAudit.network.activeSlot===i,slot,{timeout:30000});
   assert.equal(await [a,b][1-slot].locator('#roll-dice').isDisabled(),true);
   assert.equal(await page.evaluate(()=>window.arenaWorldAudit.network.economy.race),true);
   if(slot===1){
    const bounds=await b.locator('#economy-panel').boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=390&&bounds.y+bounds.height<=844);
    await b.locator('.eco-collapse').click();assert.equal(await b.locator('#economy-panel').getAttribute('data-collapsed'),'true');await b.locator('.eco-collapse').click();
    await Promise.all([b.screenshot({path:'arena-world-live-qa/mobile-stop.png'}),a.screenshot({path:'arena-world-live-qa/desktop-board.png'})]);
   }
   await page.locator('#roll-dice').click();
   await page.waitForFunction(()=>window.arenaWorldAudit.network.phase==='property-action',null,{timeout:45000,polling:150});
   if(await page.evaluate(()=>!!window.arenaWorldAudit.network.economy.duel)){
    await page.getByRole('button',{name:'Taş',exact:true}).click();
    await [a,b][1-slot].getByRole('button',{name:'Makas',exact:true}).click();
   }
   await page.locator('#eco-finish').click();
  }
  await b.locator('.kp-intro').waitFor({state:'visible'});await a.locator('.kp-intro').waitFor({state:'visible'});assert.equal(await b.evaluate(()=>window.arenaWorldAudit.network.reflex),null);const mobileSocket=[...io.of('/arena-world-match-'+code).sockets.values()].find(s=>s.data.boardSeat.id==='b');
  assert.ok(mobileSocket);
  const visible=b.locator('dialog.race-link').waitFor({state:'visible',timeout:10000});
  mobileSocket.conn.close();
  await visible;
  await b.locator('dialog.race-link').waitFor({state:'hidden',timeout:30000});
  await b.waitForFunction(()=>window.arenaWorldAudit.network.connected&&window.arenaWorldAudit.network.intro);
  await a.locator('.kp-ready').click();await b.waitForFunction(()=>window.arenaWorldAudit.network.intro?.ready.includes(0));assert.equal(await b.evaluate(()=>window.arenaWorldAudit.network.reflex),null);await b.locator('.kp-ready').click();
  await b.waitForFunction(()=>['reflex','color','length','timing','luck','glass','balance','ice'].some(k=>window.arenaWorldAudit.network[k]),{},{timeout:20000,polling:150});assert.equal(await b.locator('#economy-panel').isVisible(),false);assert.deepEqual(errors,[]);console.log('Live lobby, two device board turns, responsive economy, and first minigame entry passed.');
 }finally{await browser?.close();live.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});

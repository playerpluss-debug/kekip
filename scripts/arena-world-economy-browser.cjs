'use strict';
const {chromium}=require('playwright'),express=require('express'),http=require('node:http'),{Server}=require('socket.io'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createBoardMatch}=require('../arena-world-turns'),{attachBoardSync}=require('../arena-world-sync');
(async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 const seats=[{id:'eco-a',slot:0},{id:'eco-b',slot:1}],tokens=seats.map(()=>randomUUID());
 const match=createBoardMatch({players:seats,nodes,random:()=>1,economyEnabled:true});seats.forEach(p=>match.setOnline(p.id,false));
 const app=express(),root=path.resolve('public');app.get('/party-lab/arena-world-preview.html',(_q,r)=>r.type('html').send(fs.readFileSync(path.join(root,'party-lab/arena-world-preview.html'),'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/').replace('"imports":{','"imports":{"https://cdn.jsdelivr.net/npm/three@0.170.0/":"/__three/",')));app.use('/__three',express.static(path.resolve('node_modules/three')));app.use(express.static(root));
 const server=http.createServer(app),io=new Server(server),transport=attachBoardSync(io,{match,authorize:s=>seats[tokens.indexOf(s.handshake.auth.token)]});let browser;const errors=[];
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 async function open(i){const p=await browser.newPage({viewport:i?{width:390,height:844}:{width:1280,height:800}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(t=>sessionStorage.setItem('arena-world-lab-token',t),tokens[i]);await p.goto(origin+'/party-lab/arena-world-preview.html?sync=1');await p.waitForFunction(slot=>window.arenaWorldAudit?.network?.connected&&window.arenaWorldAudit.network.you===slot&&window.arenaWorldAudit.rendered,i,{timeout:90000,polling:250});return p;}
 const a=await open(0),b=await open(1);
 const wait=(p,phase,slot)=>p.waitForFunction(({phase,slot})=>window.arenaWorldAudit.network.phase===phase&&window.arenaWorldAudit.network.activeSlot===slot,{phase,slot},{timeout:45000,polling:250});
 await a.locator('#roll-dice').click();await wait(a,'property-action',0);await wait(b,'property-action',0);
 assert.equal(await b.locator('#eco-buy').count(),0);await a.locator('#eco-buy').click();
 for(const p of [a,b])await p.waitForFunction(()=>window.arenaWorldAudit.ownedCities.some(p=>p.id===2&&p.ownerSlot===0)&&window.arenaWorldAudit.network.economy.players[0].cash===500,{},{timeout:30000,polling:250});
 fs.mkdirSync('arena-world-qa',{recursive:true});await a.screenshot({path:'arena-world-qa/economy-city.png',timeout:60000});
 await a.locator('#eco-finish').click();await wait(b,'await-roll',1);await b.locator('#roll-dice').click();await wait(b,'property-action',1);
 assert.equal(await b.locator('#eco-finish').innerText(),'Kirayı öde ve bitir');await b.locator('#eco-finish').click();await wait(a,'minigame-pending',null);await wait(b,'minigame-pending',null);
 for(const p of [a,b]){const e=await p.evaluate(()=>window.arenaWorldAudit.network.economy);assert.equal(e.players[0].cash,510);assert.equal(e.players[1].cash,590);assert.equal(e.properties.find(p=>p.id===2).ownerSlot,0);}
 assert.equal(match.nextRound(1,['eco-a','eco-b']),true);transport.publish();
 await wait(a,'await-roll',0);await a.locator('#roll-dice').click();await wait(a,'property-action',0);await wait(b,'property-action',0);
 await a.getByRole('button',{name:'Takas',exact:true}).click();
 async function offer(){await a.locator('input[data-side="give"][data-city="2"]').check();await a.locator('#eco-cashTake').fill('100');await a.locator('#eco-propose').click();await b.locator('#eco-reject').waitFor({timeout:30000});}
 await offer();await b.locator('#eco-reject').click();
 await a.locator('#eco-propose').waitFor({timeout:30000});assert.equal(match.snapshot().economy.properties.find(p=>p.id===2).ownerSlot,0);
 await offer();await b.locator('#eco-accept').click();
 for(const p of [a,b])await p.waitForFunction(()=>window.arenaWorldAudit.ownedCities.some(p=>p.id===2&&p.ownerSlot===1)&&window.arenaWorldAudit.network.economy.offer===null,{},{timeout:30000,polling:250});
 const after=match.snapshot().economy;assert.equal(after.players[1].cash,535);assert.equal(after.properties.find(p=>p.id===2).ownerSlot,1);
 await a.getByRole('button',{name:/Mülkler/}).click();assert.equal(await a.locator('.eco-region').count(),8);
 await b.getByRole('button',{name:/Mülkler/}).click();assert.equal(await b.locator('.eco-region').count(),8);
 assert.deepEqual(errors,[]);console.log('Economy UI: purchase, rent, rejected and accepted trade, shared owner colors and region indicators verified.');
 }finally{await browser?.close();transport.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});

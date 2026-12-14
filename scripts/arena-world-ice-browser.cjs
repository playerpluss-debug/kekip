'use strict';
const {chromium}=require('playwright'),express=require('express'),http=require('node:http'),{Server}=require('socket.io'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createBoardMatch}=require('../arena-world-turns'),{attachBoardSync}=require('../arena-world-sync');
(async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let t=1000,clock=0,start=false;
 const seats=[{id:'a',slot:0},{id:'b',slot:1}],tokens=seats.map(()=>randomUUID()),match=createBoardMatch({players:seats,nodes,now:()=>t,random:()=>1,economyEnabled:true});
 for(const [i,p] of seats.entries()){assert.equal(match.roll(p.id,{matchId:match.snapshot().id,turn:i+1}).ok,true);t=match.snapshot().motion.endsAt;match.tick();assert.equal(match.propertyAction(p.id,{matchId:match.snapshot().id,turn:i+1,action:'finish'}).ok,true);}
 const proxy={...match,phaseInfo(){const s=match.phaseInfo();return start?s:{...s,phase:'await-roll'};},snapshot(){const s=match.snapshot();return start?s:{...s,phase:'await-roll'};}};
 const root=path.resolve('public'),app=express();
 app.get('/party-lab/arena-world-preview.html',(_q,r)=>r.type('html').send(fs.readFileSync(path.join(root,'party-lab/arena-world-preview.html'),'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/').replace('"imports":{','"imports":{"https://cdn.jsdelivr.net/npm/three@0.170.0/":"/__three/",')));
 app.use('/__three',express.static(path.resolve('node_modules/three')));app.use(express.static(root));
 const server=http.createServer(app),io=new Server(server),transport=attachBoardSync(io,{match:proxy,authorize:s=>seats[tokens.indexOf(s.handshake.auth.token)],iceEnabled:true,appearances:{0:{character:'gece',saved:false},1:{character:'golge',saved:false}},reflexAutoAdvance:true,iceOptions:{now:()=>clock,random:()=>0}});
 let browser;const errors=[];
 try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/party-lab/arena-world-preview.html?sync=1';
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 async function open(i){const p=await browser.newPage({hasTouch:!!i,viewport:i?{width:390,height:844}:{width:1000,height:700}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(token=>sessionStorage.setItem('arena-world-lab-token',token),tokens[i]);await p.goto(url,{waitUntil:'commit',timeout:90000});try{await p.waitForFunction(()=>window.arenaWorldAudit?.network?.connected&&window.arenaWorldAudit.rendered,{},{timeout:150000,polling:250});}catch(error){console.error('Browser startup',JSON.stringify({seat:i,errors,state:await p.evaluate(()=>({ready:window.arenaWorldAudit?.ready,rendered:window.arenaWorldAudit?.rendered,connected:window.arenaWorldAudit?.network?.connected,phase:window.arenaWorldAudit?.network?.phase})).catch(()=>null)}));throw error;}return p;}
 const a=await open(0),b=await open(1);for(const p of [a,b])await p.waitForFunction(()=>[0,1].every(slot=>window.arenaWorldAudit.network.visual.actors[slot]?.state==='ready'),{},{timeout:90000,polling:250});start=true;
 const phase=async name=>Promise.all([a,b].map(p=>p.waitForFunction(v=>window.arenaWorldAudit.network.ice?.phase===v,name,{timeout:30000,polling:100})));
 const read=p=>p.evaluate(()=>window.arenaWorldAudit.network.ice);
 const own=async(p,slot)=>(await read(p)).players.find(q=>q.slot===slot);
 async function tick(ms=50){clock+=ms;await new Promise(r=>setTimeout(r,150));}
 async function until(p,slot,cond){for(let i=0;i<160;i++){if(cond(await own(p,slot)))return;await tick()}throw Error('ice condition not reached: '+JSON.stringify(await own(p,slot)))}
 await phase('countdown');assert.equal((await read(a)).radius,8.4);clock+=3000;await phase('play');const mute=a.locator('.ice-sound');await mute.click();assert.equal(await mute.getAttribute('aria-pressed'),'false');assert.equal(await a.evaluate(()=>localStorage.getItem('kekip-ice-sound')),'off');await mute.click();assert.equal(await mute.getAttribute('aria-pressed'),'true');
 fs.mkdirSync('arena-world-ice-qa',{recursive:true});await a.screenshot({path:'arena-world-ice-qa/desktop.png',timeout:60000});await b.screenshot({path:'arena-world-ice-qa/mobile.png',timeout:60000});
 await a.keyboard.press('e');await until(a,0,p=>p.pushAt!==null);const pushed=await own(a,0);assert.equal(pushed.pushReadyAt-pushed.pushAt,3000);assert.ok(pushed.speed>0);await a.waitForFunction(at=>document.querySelector('#ice-panel').dataset.lastPushAt===String(at),pushed.pushAt,{timeout:10000,polling:50});assert.equal(await a.locator('#ice-panel').getAttribute('data-push-reach'),'true');
 await a.keyboard.press('e');await tick(50);assert.equal((await own(a,0)).pushAt,pushed.pushAt);
 await a.keyboard.press('Space');await until(a,0,p=>!p.grounded);await a.waitForFunction(()=>document.querySelector('#ice-panel').dataset.pose==='jump',{},{timeout:10000,polling:50});await until(a,0,p=>p.grounded);
 const pad=await b.locator('.ice-stick').boundingBox(),session=await b.context().newCDPSession(b);
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pad.x+pad.width*.5,y:pad.y+pad.height*.84}]});await until(b,1,p=>p.z>.3);await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await b.locator('.ice-jump').tap();await until(b,1,p=>!p.grounded);await b.waitForFunction(()=>document.querySelector('#ice-panel').dataset.pose==='jump',{},{timeout:10000,polling:50});await until(b,1,p=>p.grounded);
 // Brake the mobile skater before the long simulated time advance.
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pad.x+pad.width*.5,y:pad.y+pad.height*.16}]});await until(b,1,p=>p.vz<0);await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await tick(350);
 await b.locator('.ice-push').tap();await until(b,1,p=>p.pushAt!==null);const mobilePush=await own(b,1);assert.equal(mobilePush.pushReadyAt-mobilePush.pushAt,3000);await b.waitForFunction(at=>document.querySelector('#ice-panel').dataset.lastPushAt===String(at),mobilePush.pushAt,{timeout:10000,polling:50});assert.equal(await b.locator('#ice-panel').getAttribute('data-push-reach'),'true');
 // Final 25 seconds: both browsers must render the same server radius.
 clock=58000;await Promise.all([a,b].map(p=>p.waitForFunction(()=>window.arenaWorldAudit.network.ice?.stage==='shrink',{},{timeout:30000,polling:100})));
 assert.ok(Math.abs((await read(a)).radius-7.4)<.01);await a.waitForFunction(()=>Math.abs(Number(document.querySelector('#ice-panel').dataset.radius)-7.4)<.01,{},{timeout:10000,polling:100});await a.screenshot({path:'arena-world-ice-qa/shrink.png',timeout:60000});
 await a.keyboard.down('d');await a.keyboard.down('Shift');await until(a,0,p=>p.status==='eliminated');await a.keyboard.up('d');await a.keyboard.up('Shift');
 await phase('results');assert.equal((await read(a)).ranking[0].slot,1);assert.equal((await read(b)).ranking[1].slot,0);await a.screenshot({path:'arena-world-ice-qa/results.png',timeout:60000});clock+=7001;
 for(const p of [a,b])await p.waitForFunction(()=>{const n=window.arenaWorldAudit.network;return n.round===2&&n.phase==='await-roll'&&!n.ice&&n.lastMiniGame?.kind==='ice';},{},{timeout:45000,polling:100});
 assert.deepEqual(match.snapshot().economy.players.map(p=>p.cash),[645,660]);assert.deepEqual(errors,[]);console.log('Ice: Gece/Golge, desktop and mobile shove, cooldown, jumps, shrink, elimination and board return verified.');
 }finally{await browser?.close();transport.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

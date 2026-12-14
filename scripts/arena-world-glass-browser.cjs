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
 const server=http.createServer(app),io=new Server(server),transport=attachBoardSync(io,{match:proxy,authorize:s=>seats[tokens.indexOf(s.handshake.auth.token)],glassEnabled:true,appearances:{0:{character:'gece',saved:false},1:{character:'golge',saved:false}},reflexAutoAdvance:true,glassOptions:{now:()=>clock,random:()=>1}});
 let browser;const errors=[];
 try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/party-lab/arena-world-preview.html?sync=1';
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 async function open(i){const p=await browser.newPage({hasTouch:!!i,viewport:i?{width:390,height:844}:{width:1000,height:700}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(token=>sessionStorage.setItem('arena-world-lab-token',token),tokens[i]);await p.goto(url,{waitUntil:'commit',timeout:90000});try{await p.waitForFunction(()=>window.arenaWorldAudit?.network?.connected&&window.arenaWorldAudit.rendered,{},{timeout:150000,polling:250});}catch(error){console.error('Browser startup',JSON.stringify({seat:i,errors,state:await p.evaluate(()=>({ready:window.arenaWorldAudit?.ready,rendered:window.arenaWorldAudit?.rendered,connected:window.arenaWorldAudit?.network?.connected,phase:window.arenaWorldAudit?.network?.phase})).catch(()=>null)}));throw error;}return p;}
 const a=await open(0),b=await open(1);for(const p of [a,b])await p.waitForFunction(()=>[0,1].every(slot=>window.arenaWorldAudit.network.visual.actors[slot]?.state==='ready'),{},{timeout:90000,polling:250});start=true;
 const phase=async name=>Promise.all([a,b].map(p=>p.waitForFunction(v=>window.arenaWorldAudit.network.glass?.phase===v,name,{timeout:30000,polling:100})));
 const read=p=>p.evaluate(()=>window.arenaWorldAudit.network.glass);
 const own=async(p,slot)=>(await read(p)).players.find(q=>q.slot===slot);
 async function tick(ms=50){clock+=ms;await new Promise(r=>setTimeout(r,150));}
 async function until(p,slot,cond){for(let i=0;i<100;i++){if(cond(await own(p,slot)))return;await tick()}throw Error('race condition not reached: '+JSON.stringify(await own(p,slot)))}
 await phase('race');assert.equal((await read(a)).tiles.length,24);assert.equal((await read(a)).rows,8);assert.ok((await read(b)).tiles.every(t=>t.state==='unknown'));assert.equal((await read(a)).route,undefined);const mute=a.locator('.glass-sound');await mute.click();assert.equal(await mute.getAttribute('aria-pressed'),'false');assert.equal(await a.evaluate(()=>localStorage.getItem('kekip-glass-sound')),'off');await mute.click();assert.equal(await mute.getAttribute('aria-pressed'),'true');
 fs.mkdirSync('arena-world-glass-qa',{recursive:true});await a.screenshot({path:'arena-world-glass-qa/desktop.png',timeout:60000});await b.screenshot({path:'arena-world-glass-qa/mobile.png',timeout:60000});
 await a.keyboard.down('w');await until(a,0,p=>p.z<=.2);await a.keyboard.press('Space');await until(a,0,p=>!p.grounded&&p.status==='racing');await a.waitForFunction(()=>document.querySelector('#glass-panel').dataset.pose==='jump',{},{timeout:10000,polling:50});await until(a,0,p=>p.z<=-2.2);await a.keyboard.up('w');
 await until(a,0,p=>p.status==='falling');assert.equal((await read(b)).tiles[0].state,'broken');assert.equal((await own(a,0)).falls,1);await a.waitForFunction(()=>document.querySelector('#glass-panel').dataset.pose==='fall',{},{timeout:10000,polling:50});
 await a.screenshot({path:'arena-world-glass-qa/fall.png',timeout:60000});await tick(3050);await until(a,0,p=>p.status==='racing'&&p.row===-1);assert.equal((await read(a)).tiles[0].state,'broken');
 const pad=await b.locator('.glass-stick').boundingBox(),session=await b.context().newCDPSession(b);const point={x:pad.x+pad.width*.5,y:pad.y+pad.height*.16};
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await until(b,1,p=>p.z<=.2);
 await b.locator('.glass-jump').click();await until(b,1,p=>!p.grounded&&p.status==='racing');await b.waitForFunction(()=>document.querySelector('#glass-panel').dataset.pose==='jump',{},{timeout:10000,polling:50});await until(b,1,p=>p.z<=-2.2);
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await until(b,1,p=>p.grounded&&p.row===0);assert.equal((await read(a)).tiles[1].state,'safe');
 await b.screenshot({path:'arena-world-glass-qa/safe.png',timeout:60000});clock=Math.max(clock,(await read(a)).endsAt+1);await phase('results');assert.equal((await read(a)).ranking[0].slot,1);clock+=7001;
 for(const p of [a,b])await p.waitForFunction(()=>{const n=window.arenaWorldAudit.network;return n.round===2&&n.phase==='await-roll'&&!n.glass&&n.lastMiniGame?.kind==='glass';},{},{timeout:45000,polling:100});
 assert.deepEqual(match.snapshot().economy.players.map(p=>p.cash),[645,660]);assert.deepEqual(errors,[]);console.log('Glass: keyboard and touch jump, shared breakage, respawn, progress and board return verified.');
 }finally{await browser?.close();transport.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

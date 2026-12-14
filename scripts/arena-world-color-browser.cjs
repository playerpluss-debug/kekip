'use strict';
const {chromium}=require('playwright'),express=require('express'),http=require('node:http'),{Server}=require('socket.io'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createBoardMatch}=require('../arena-world-turns'),{attachBoardSync}=require('../arena-world-sync');
(async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let t=1000,clock=0,start=false;
 const seats=[{id:'a',slot:0},{id:'b',slot:1}],tokens=seats.map(()=>randomUUID()),match=createBoardMatch({players:seats,nodes,now:()=>t,random:()=>1,economyEnabled:true});
 for(const [i,p] of seats.entries()){assert.equal(match.roll(p.id,{matchId:match.snapshot().id,turn:i+1}).ok,true);t=match.snapshot().motion.endsAt;match.tick();assert.equal(match.propertyAction(p.id,{matchId:match.snapshot().id,turn:i+1,action:'finish'}).ok,true);}
 const proxy={...match,snapshot(){const s=match.snapshot();return start?s:{...s,phase:'await-roll'};}};
 const root=path.resolve('public'),app=express();
 app.get('/party-lab/arena-world-preview.html',(_q,r)=>r.type('html').send(fs.readFileSync(path.join(root,'party-lab/arena-world-preview.html'),'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/')));
 app.use('/__three',express.static(path.resolve('node_modules/three')));app.use(express.static(root));
 const server=http.createServer(app),io=new Server(server),transport=attachBoardSync(io,{match:proxy,authorize:s=>seats[tokens.indexOf(s.handshake.auth.token)],colorEnabled:true,reflexAutoAdvance:true,colorOptions:{now:()=>clock,random:()=>0}});
 let browser;const errors=[];
 try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/party-lab/arena-world-preview.html?sync=1';
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 async function open(i){const p=await browser.newPage({viewport:i?{width:390,height:844}:{width:1000,height:700}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(token=>sessionStorage.setItem('arena-world-lab-token',token),tokens[i]);await p.goto(url);await p.waitForFunction(()=>window.arenaWorldAudit?.network?.connected&&window.arenaWorldAudit.rendered,{},{timeout:90000,polling:250});return p;}
 const a=await open(0),b=await open(1);start=true;
 const phase=async name=>Promise.all([a,b].map(p=>p.waitForFunction(v=>window.arenaWorldAudit.network.color?.phase===v,name,{timeout:30000,polling:100})));
 await phase('prepare');assert.equal(await a.locator('.color-cell').count(),0);clock=2000;await phase('lit');
 const read=p=>p.evaluate(()=>window.arenaWorldAudit.network.color);assert.equal((await read(a)).colorImage,(await read(b)).colorImage);assert.equal((await read(a)).correct,undefined);
 assert.equal(await b.locator('.color-cell').count(),9);const bounds=await b.locator('.color-cell').first().boundingBox();assert.ok(bounds.width>=44&&bounds.height>=44);
 fs.mkdirSync('arena-world-color-qa',{recursive:true});await a.screenshot({path:'arena-world-color-qa/color-desktop.png',timeout:60000});await b.screenshot({path:'arena-world-color-qa/color-mobile.png',timeout:60000});assert.equal(await b.locator('#color-panel').getAttribute('data-camera-mode'),'portrait');assert.equal(await a.locator('#color-panel').getAttribute('data-camera-mode'),'desktop');
 clock=2200;await a.keyboard.press('1');await a.waitForFunction(()=>window.arenaWorldAudit.network.color.choice===0,{},{timeout:30000,polling:100});assert.equal((await read(b)).choice,null);assert.equal((await read(b)).correct,undefined);
 clock=2800;await b.locator('[data-index="1"]').click();await phase('results');const result=await read(a);assert.deepEqual(result.ranking,(await read(b)).ranking);assert.equal(result.correct,0);assert.equal(result.ranking[0].points,100);assert.equal(result.ranking[1].points,0);assert.equal(await b.locator('.color-cell.correct').count(),1);assert.equal(await b.locator('.color-cell.wrong').count(),1);
 await a.screenshot({path:'arena-world-color-qa/color-results.png',timeout:60000});clock+=7001;
 for(const p of [a,b]){await p.waitForFunction(()=>{const n=window.arenaWorldAudit.network;return n.round===2&&n.phase==='await-roll'&&!n.color&&n.lastMiniGame?.kind==='color';},{},{timeout:45000,polling:100});assert.equal(await p.locator('#color-panel').isVisible(),false);}
 assert.deepEqual(match.snapshot().economy.players.map(p=>p.cash),[660,600]);assert.equal(match.completeColor(1,result.ranking),false);assert.deepEqual(errors,[]);console.log('Color: shared PNG, desktop keyboard, mobile choice, score, single reward and board return verified.');
 }finally{await browser?.close();transport.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

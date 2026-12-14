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
 const server=http.createServer(app),io=new Server(server),transport=attachBoardSync(io,{match:proxy,authorize:s=>seats[tokens.indexOf(s.handshake.auth.token)],lengthEnabled:true,reflexAutoAdvance:true,lengthOptions:{now:()=>clock,random:()=>0}});
 let browser;const errors=[];
 try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/party-lab/arena-world-preview.html?sync=1';
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 async function open(i){const p=await browser.newPage({viewport:i?{width:390,height:844}:{width:1000,height:700}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(token=>sessionStorage.setItem('arena-world-lab-token',token),tokens[i]);await p.goto(url,{waitUntil:'commit',timeout:90000});await p.waitForFunction(()=>window.arenaWorldAudit?.network?.connected&&window.arenaWorldAudit.rendered,{},{timeout:90000,polling:250});return p;}
 const a=await open(0),b=await open(1);start=true;
 const phase=async name=>Promise.all([a,b].map(p=>p.waitForFunction(v=>window.arenaWorldAudit.network.length?.phase===v,name,{timeout:30000,polling:100})));
 await phase('prepare');clock=2000;await phase('preview');const read=p=>p.evaluate(()=>window.arenaWorldAudit.network.length);assert.equal((await read(a)).targetImage,(await read(b)).targetImage);assert.equal((await read(a)).lengthImage,undefined);
 const targetWidth=await b.locator('.length-target .length-bar').evaluate(e=>e.getBoundingClientRect().width);assert.equal(await b.locator('.length-progress .current').textContent(),'1');
 fs.mkdirSync('arena-world-length-qa',{recursive:true});await b.screenshot({path:'arena-world-length-qa/target-mobile.png',timeout:60000});
 clock=4000;await phase('lit');assert.equal((await read(a)).targetImage,undefined);assert.equal((await read(a)).correct,undefined);assert.equal(await b.locator('.length-option').count(),4);
 const optionWidth=await b.locator('.length-option .length-bar').first().evaluate(e=>e.getBoundingClientRect().width);assert.ok(Math.abs(targetWidth-optionWidth)<1,JSON.stringify({targetWidth,optionWidth}));
 await a.screenshot({path:'arena-world-length-qa/length-desktop.png',timeout:60000});await b.screenshot({path:'arena-world-length-qa/length-mobile.png',timeout:60000});
 for(let q=1;q<=3;q++){
  const base=(q-1)*4500;
  if(q>1){await phase('prepare');clock=base+2000;await phase('preview');clock=base+4000;await phase('lit');}
  clock=base+4200;await a.keyboard.press('4');await a.waitForFunction(()=>window.arenaWorldAudit.network.length.choice===3,{},{timeout:30000,polling:100});assert.equal((await read(b)).choice,null);
  clock=base+4500;await b.locator('[data-index="0"]').click();
 }
 await phase('results');assert.equal(await b.locator('.length-result-row').count(),2);assert.equal(await b.locator('.length-review > div').count(),3);assert.equal(await b.locator('.length-progress .done').count(),3);const result=await read(a);assert.deepEqual(result.ranking,(await read(b)).ranking);assert.equal(result.ranking[0].correct,3);assert.equal(result.ranking[0].totalMs,600);assert.equal(result.ranking[1].correct,0);assert.equal(result.ranking[1].totalMs,1500);
 await b.screenshot({path:'arena-world-length-qa/results-mobile.png',timeout:60000});clock+=7001;
 for(const p of [a,b]){await p.waitForFunction(()=>{const n=window.arenaWorldAudit.network;return n.round===2&&n.phase==='await-roll'&&!n.length&&n.lastMiniGame?.kind==='length';},{},{timeout:45000,polling:100});assert.equal(await p.locator('#length-panel').isVisible(),false);}
 assert.deepEqual(match.snapshot().economy.players.map(p=>p.cash),[660,600]);assert.deepEqual(errors,[]);console.log('Length: target memory, equal scale, keyboard/touch, reward and return verified.');
 }finally{await browser?.close();transport.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

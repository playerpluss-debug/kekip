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
 const server=http.createServer(app),io=new Server(server),transport=attachBoardSync(io,{match:proxy,authorize:s=>seats[tokens.indexOf(s.handshake.auth.token)],timingEnabled:true,reflexAutoAdvance:true,timingOptions:{now:()=>clock,random:()=>0}});
 let browser;const errors=[];
 try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/party-lab/arena-world-preview.html?sync=1';
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 async function open(i){const p=await browser.newPage({hasTouch:!!i,viewport:i?{width:390,height:844}:{width:1000,height:700}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(token=>sessionStorage.setItem('arena-world-lab-token',token),tokens[i]);await p.goto(url,{waitUntil:'commit',timeout:90000});await p.waitForFunction(()=>window.arenaWorldAudit?.network?.connected&&window.arenaWorldAudit.rendered,{},{timeout:90000,polling:250});return p;}
 const a=await open(0),b=await open(1);start=true;
 const phase=async name=>Promise.all([a,b].map(p=>p.waitForFunction(v=>window.arenaWorldAudit.network.timing?.phase===v,name,{timeout:30000,polling:100})));
 const read=p=>p.evaluate(()=>window.arenaWorldAudit.network.timing);
 fs.mkdirSync('arena-world-timing-qa',{recursive:true});let base=0;
 for(let q=1;q<=3;q++){
  await phase('prepare');clock=base+2000;await phase('preview');const target=[3000,4000,6000][q-1];
  assert.equal((await read(a)).targetMs,target);assert.equal((await read(b)).targetMs,target);
  if(q===1)await b.screenshot({path:'arena-world-timing-qa/target-mobile.png',timeout:60000});
  clock=base+4000;await phase('active');
  assert.equal((await read(a)).targetMs,undefined);assert.equal((await read(b)).startedAt,undefined);
  assert.equal(await a.locator('.timing-target').count(),0);assert.equal(await b.locator('#timing-panel .length-timer').count(),0);
  if(q===1){await a.screenshot({path:'arena-world-timing-qa/active-desktop.png',timeout:60000});await b.screenshot({path:'arena-world-timing-qa/active-mobile.png',timeout:60000});}
  const before=await read(b);clock=base+4000+target-100;await a.locator('body').focus();await a.keyboard.press('Space');
  await a.waitForFunction(()=>window.arenaWorldAudit.network.timing?.answered===true,{},{timeout:30000,polling:100});
  assert.deepEqual(await read(b),before);clock=base+4000+target+200;await b.locator('.timing-press').tap();
  if(q<3){await phase('review');assert.equal((await read(a)).review.errorMs,100);assert.equal((await read(b)).review.errorMs,200);base+=4000+target+200+2400;clock=base;}
 }
 await phase('results');const result=await read(a);assert.deepEqual(result.ranking,(await read(b)).ranking);assert.deepEqual(result.ranking,[{slot:0,totalErrorMs:300,answered:3},{slot:1,totalErrorMs:600,answered:3}]);assert.equal(await b.locator('#timing-panel .timing-attempt').count(),3);assert.equal(await b.locator('.timing-verdict').first().textContent(),'Geç bastın');assert.equal(await a.locator('.timing-verdict').first().textContent(),'Erken bastın');
 await b.screenshot({path:'arena-world-timing-qa/results-mobile.png',timeout:60000});clock+=7001;
 for(const p of [a,b]){await p.waitForFunction(()=>{const n=window.arenaWorldAudit.network;return n.round===2&&n.phase==='await-roll'&&!n.timing&&n.lastMiniGame?.kind==='timing';},{},{timeout:45000,polling:100});assert.equal(await p.locator('#timing-panel').isVisible(),false);}
 assert.deepEqual(match.snapshot().economy.players.map(p=>p.cash),[660,645]);assert.deepEqual(errors,[]);console.log('Timing: three private rounds, no active timer, keyboard/touch, ranking, rewards and return verified.');
 }finally{await browser?.close();transport.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

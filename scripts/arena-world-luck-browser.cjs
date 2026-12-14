'use strict';
const {chromium}=require('playwright'),express=require('express'),http=require('node:http'),{Server}=require('socket.io'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {openBoard}=require('./arena-world-browser-ready.cjs');
const {createBoardMatch}=require('../arena-world-turns'),{attachBoardSync}=require('../arena-world-sync');
(async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let t=1000,clock=0,start=false;
 const seats=[{id:'a',slot:0},{id:'b',slot:1}],tokens=seats.map(()=>randomUUID()),match=createBoardMatch({players:seats,nodes,now:()=>t,random:()=>1,economyEnabled:true});
 for(const [i,p] of seats.entries()){assert.equal(match.roll(p.id,{matchId:match.snapshot().id,turn:i+1}).ok,true);t=match.snapshot().motion.endsAt;match.tick();assert.equal(match.propertyAction(p.id,{matchId:match.snapshot().id,turn:i+1,action:'finish'}).ok,true);}
 const proxy={...match,phaseInfo(){const s=match.phaseInfo();return start?s:{...s,phase:'await-roll'};},snapshot(){const s=match.snapshot();return start?s:{...s,phase:'await-roll'};}};
 const root=path.resolve('public'),app=express();
 app.get('/party-lab/arena-world-preview.html',(_q,r)=>r.type('html').send(fs.readFileSync(path.join(root,'party-lab/arena-world-preview.html'),'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/').replace('"imports":{','"imports":{"https://cdn.jsdelivr.net/npm/three@0.170.0/":"/__three/",')));
 app.use('/__three',express.static(path.resolve('node_modules/three')));app.use(express.static(root));
 const server=http.createServer(app),io=new Server(server),transport=attachBoardSync(io,{match:proxy,authorize:s=>seats[tokens.indexOf(s.handshake.auth.token)],luckEnabled:true,appearances:{0:{character:'gece',saved:false},1:{character:'golge',saved:false}},reflexAutoAdvance:true,luckOptions:{now:()=>clock,random:n=>n===5?0:n-1}});
 let browser;const errors=[];
 try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/party-lab/arena-world-preview.html?sync=1';
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 async function open(i){const p=await browser.newPage({hasTouch:!!i,viewport:i?{width:390,height:844}:{width:1000,height:700}});p.on('pageerror',e=>errors.push(e.message));// SwiftShader software graphics: use the existing player-selectable economy mode.
  await p.addInitScript(token=>{sessionStorage.setItem('arena-world-lab-token',token);localStorage.setItem('kekipoly.quality','eco')},tokens[i]);
  await openBoard(p,url,i,'arena-world-luck-qa',errors);assert.equal(await p.evaluate(()=>window.arenaWorldAudit.quality),'eco');return p;}
 const a=await open(0),b=await open(1);for(const p of [a,b])await p.waitForFunction(()=>[0,1].every(slot=>window.arenaWorldAudit.network.visual.actors[slot]?.state==='ready'),{},{timeout:90000,polling:250});start=true;
 const phase=async name=>Promise.all([a,b].map(p=>p.waitForFunction(v=>window.arenaWorldAudit.network.luck?.phase===v,name,{timeout:30000,polling:100})));
 const read=p=>p.evaluate(()=>window.arenaWorldAudit.network.luck);
 const tick=async()=>{clock+=100;await new Promise(r=>setTimeout(r,180))};
 async function advanceUntil(p,cond){for(let i=0;i<120;i++){if(cond(await read(p)))return;await tick()}throw Error('movement did not reach target: '+JSON.stringify(await read(p)))}
 await phase('choose');assert.equal((await read(a)).activeSlot,0);assert.equal((await read(b)).trap,undefined);assert.ok((await read(a)).buttons.every(b=>b.state==='available'));
 assert.equal(await a.locator('.luck-action').isDisabled(),true);assert.equal(await b.locator('.luck-action').count(),0);const sound=a.locator('.luck-sound');await sound.click();assert.equal(await sound.getAttribute('aria-pressed'),'false');assert.equal(await a.evaluate(()=>localStorage.getItem('kekip-luck-sound')),'off');await sound.click();assert.equal(await sound.getAttribute('aria-pressed'),'true');
 fs.mkdirSync('arena-world-luck-qa',{recursive:true});await a.screenshot({path:'arena-world-luck-qa/desktop.png',timeout:60000});
 await a.keyboard.down('w');await advanceUntil(a,r=>r.position.z<=-1.12);await a.keyboard.up('w');
 await a.waitForFunction(()=>document.querySelector('.luck-action')?.disabled===false,{},{timeout:10000,polling:50});await a.keyboard.press('e');
 await phase('reveal');assert.equal((await read(b)).buttons[2].state,'safe');assert.equal((await read(a)).last.kind,'safe');assert.equal(await a.locator('.luck-outcome.safe').textContent(),'GÜVENLİ SEÇİM');await a.waitForFunction(()=>document.querySelector('#luck-panel').dataset.reachSlot==='0',{},{timeout:10000,polling:50});await a.waitForFunction(()=>document.querySelector('#luck-panel').dataset.reactionKind==='safe',{},{timeout:10000,polling:50});
 clock+=1600;await phase('choose');assert.equal((await read(b)).activeSlot,1);assert.equal((await read(b)).buttons[2].state,'safe');
 await b.screenshot({path:'arena-world-luck-qa/mobile.png',timeout:60000});
 const pad=await b.locator('.luck-stick').boundingBox(),session=await b.context().newCDPSession(b);
 const point={x:pad.x+pad.width*.16,y:pad.y+pad.height*.16};
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
 await advanceUntil(b,r=>Math.hypot(r.position.x+5.2,r.position.z+2.6)<=1.45);
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await b.locator('.luck-action').tap();await phase('reveal');assert.equal((await read(a)).last.kind,'red');assert.equal((await read(a)).buttons[0].state,'red');assert.equal((await read(b)).players.find(p=>p.slot===1).status,'eliminated');assert.equal(await b.locator('.luck-outcome.red').textContent(),'KIRMIZI BUTON');await b.waitForFunction(()=>document.querySelector('#luck-panel').dataset.reactionKind==='red',{},{timeout:10000,polling:50});
 await a.screenshot({path:'arena-world-luck-qa/red.png',timeout:60000});
 clock+=1600;await phase('results');assert.equal((await read(a)).ranking[0].slot,0);assert.equal((await read(b)).ranking[1].slot,1);assert.equal(await a.locator('.luck-outcome.winner').textContent(),'KAZANDIN!');await a.waitForFunction(()=>document.querySelector('#luck-panel').dataset.reactionKind==='winner',{},{timeout:10000,polling:50});
 await b.screenshot({path:'arena-world-luck-qa/results.png',timeout:60000});clock+=7001;
 for(const p of [a,b])await p.waitForFunction(()=>{const n=window.arenaWorldAudit.network;return n.round===2&&n.phase==='await-roll'&&!n.luck&&n.lastMiniGame?.kind==='luck';},{},{timeout:45000,polling:100});
 assert.deepEqual(match.snapshot().economy.players.map(p=>p.cash),[660,645]);assert.deepEqual(errors,[]);console.log('Luck: physical keyboard and touch controls, public safe/red result, ranking and return verified.');
 }finally{await browser?.close();transport.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

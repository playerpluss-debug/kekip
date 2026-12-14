'use strict';
const {chromium}=require('playwright'),express=require('express'),http=require('node:http'),{Server}=require('socket.io'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createBoardMatch}=require('../arena-world-turns'),{attachBoardSync}=require('../arena-world-sync');
(async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 const seats=[{id:'a',slot:0},{id:'b',slot:1}],tokens=seats.map(()=>randomUUID());
 let t=1000;const match=createBoardMatch({players:seats,nodes,now:()=>t,random:()=>1,economyEnabled:true});
 // Trusted fixture advances the board to the minigame boundary, no public debug event.
 for(let i=0;i<2;i++){assert.equal(match.roll(seats[i].id,{matchId:match.snapshot().id,turn:i+1}).ok,true);t=match.snapshot().motion.endsAt;match.tick();assert.equal(match.propertyAction(seats[i].id,{matchId:match.snapshot().id,turn:i+1,action:'finish'}).ok,true);}
 const root=path.resolve('public'),app=express();
 app.get('/party-lab/arena-world-preview.html',(_q,r)=>r.type('html').send(fs.readFileSync(path.join(root,'party-lab/arena-world-preview.html'),'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/').replace('"imports":{','"imports":{"https://cdn.jsdelivr.net/npm/three@0.170.0/":"/__three/",')));
 app.use('/__three',express.static(path.resolve('node_modules/three')));app.use(express.static(root));
 const server=http.createServer(app),io=new Server(server);let transport,browser;const errors=[];
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/party-lab/arena-world-preview.html?sync=1';
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 // Keep the signal service disabled until both clients finish rendering.
 let start=false,signalTime=0;const proxy={...match,phaseInfo(){const s=match.phaseInfo();return start?s:{...s,phase:'await-roll'};},snapshot(){const s=match.snapshot();return start?s:{...s,phase:'await-roll'};}};
 transport=attachBoardSync(io,{match:proxy,authorize:s=>seats[tokens.indexOf(s.handshake.auth.token)],reflexEnabled:true,reflexAutoAdvance:true,resultHoldMs:7000,reflexOptions:{now:()=>signalTime,random:(min,max)=>min===2000?3600:min===350?600:1}});
 async function open(i){const p=await browser.newPage({viewport:i?{width:390,height:844}:{width:1000,height:700}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(token=>sessionStorage.setItem('arena-world-lab-token',token),tokens[i]);await p.goto(url,{waitUntil:'commit',timeout:90000});await p.waitForFunction(()=>window.arenaWorldAudit?.network?.connected&&window.arenaWorldAudit.rendered,{},{timeout:90000,polling:250});return p;}
 const a=await open(0),b=await open(1);start=true;
 for(const p of [a,b])await p.waitForFunction(()=>!!window.arenaWorldAudit.network.reflex,{},{timeout:30000,polling:100});
 await a.keyboard.press('e');await a.waitForFunction(()=>window.arenaWorldAudit.network.reflex.players[0].status==='early',{},{timeout:30000,polling:100});
 const phase=async name=>Promise.all([a,b].map(p=>p.waitForFunction(v=>window.arenaWorldAudit.network.reflex.phase===v,name,{timeout:30000,polling:100})));
 await b.locator('#reflex-press').evaluate(el=>{el.dataset.identity='stable-button';});signalTime=600;await phase('yellow');assert.equal(await b.locator('#reflex-press').getAttribute('data-identity'),'stable-button');signalTime=3600;await phase('green');assert.equal(await b.locator('#reflex-press').getAttribute('data-identity'),'stable-button');
 const layout=await b.evaluate(()=>{const hud=document.querySelector('.reflex-info').getBoundingClientRect(),btn=document.querySelector('#reflex-press').getBoundingClientRect();return {headerBottom:hud.bottom,buttonTop:btn.top,buttonBottom:btn.bottom,buttonHeight:btn.height,viewport:innerHeight};});assert.ok(layout.headerBottom<layout.buttonTop&&layout.buttonHeight>=58&&layout.buttonBottom<=layout.viewport);
 fs.mkdirSync('arena-world-reflex-qa',{recursive:true});await a.screenshot({path:'arena-world-reflex-qa/reflex-green-desktop.png',timeout:60000});const mobileShot=await b.screenshot({path:'arena-world-reflex-qa/reflex-green-mobile.png',timeout:60000});
 assert.equal(await b.locator('#reflex-panel').getAttribute('data-camera-mode'),'portrait');assert.equal(await a.locator('#reflex-panel').getAttribute('data-camera-mode'),'desktop');
 const green=await b.evaluate(async src=>{const im=new Image();im.src='data:image/png;base64,'+src;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);const d=ctx.getImageData(0,0,c.width,c.height).data;let count=0,minX=c.width,maxX=0,minY=c.height,maxY=0;for(let i=0;i<d.length;i+=4){if(d[i+1]>170&&d[i+1]>d[i]+75&&d[i+1]>d[i+2]+55){count++;const p=i/4,x=p%c.width,y=Math.floor(p/c.width);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}return {fraction:count/(c.width*c.height),width:maxX-minX,top:minY,bottom:maxY};},mobileShot.toString('base64'));
 assert.ok(green.fraction>.025&&green.width>180&&green.top>=layout.headerBottom&&green.bottom<layout.buttonTop,JSON.stringify(green));console.log('Mobile green screen visible:',JSON.stringify(green));
 signalTime=3820;await b.locator('#reflex-press').click();await phase('intermission');
 const read=p=>p.evaluate(()=>window.arenaWorldAudit.network.reflex);
 for(let i=2;i<=3;i++){signalTime+=1200;await phase('dark');assert.equal((await read(a)).attempt,i);signalTime+=3600;await phase('green');signalTime+=200;await a.keyboard.press('e');await a.waitForFunction(()=>window.arenaWorldAudit.network.reflex.players[0].status==='hit',{},{timeout:30000,polling:100});signalTime+=100;await b.locator('#reflex-press').click();await phase(i===3?'results':'intermission');}
 assert.deepEqual((await read(a)).ranking,(await read(b)).ranking);assert.equal((await read(a)).ranking[0].slot,1);assert.equal((await read(a)).ranking[0].ms,820);assert.equal((await read(a)).ranking[1].ms,2900);assert.equal(match.snapshot().economy.players[1].cash,600);
 assert.equal(await a.locator('#reflex-panel').isVisible(),true);assert.equal(await b.locator('#reflex-panel').isVisible(),true);assert.deepEqual(errors,[]);
 fs.mkdirSync('arena-world-reflex-qa',{recursive:true});await a.screenshot({path:'arena-world-reflex-qa/reflex-hall.png',timeout:60000});const finalRanking=(await read(a)).ranking;signalTime+=7001;for(const p of [a,b]){await p.waitForFunction(()=>{const n=window.arenaWorldAudit.network;return n.round===2&&n.phase==='await-roll'&&!n.reflex&&n.lastMiniGame?.round===1;},{},{timeout:45000,polling:100});assert.equal(await p.locator('#reflex-panel').isVisible(),false);const n=await p.evaluate(()=>window.arenaWorldAudit.network);assert.equal(n.economy.players[0].cash,645);assert.equal(n.economy.players[1].cash,660);assert.equal(n.lastMiniGame.ranking[0].reward,60);assert.equal(n.lastMiniGame.ranking[1].reward,45);}
 assert.equal(match.completeReflex(1,finalRanking),false);assert.equal(match.snapshot().economy.players[1].cash,660);assert.deepEqual(errors,[]);console.log('Two clients: three reflex attempts, cumulative ranking, penalties, reward once and board return verified.');
 }finally{await browser?.close();transport?.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});

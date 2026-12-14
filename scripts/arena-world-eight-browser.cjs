'use strict';
const {chromium}=require('playwright'),express=require('express'),http=require('node:http'),{Server}=require('socket.io'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createBoardMatch}=require('../arena-world-turns'),{attachBoardSync}=require('../arena-world-sync');
(async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 const seats=Array.from({length:8},(_,slot)=>({id:'stress-'+slot,slot})),token=randomUUID(),appearances=Object.fromEntries(seats.map(p=>[p.slot,{character:p.slot%2?'golge':'gece',saved:false}]));
 const match=createBoardMatch({players:seats,nodes,random:()=>2});seats.forEach(p=>match.setOnline(p.id,false));
 const app=express(),root=path.resolve('public');
 app.get('/party-lab/arena-world-preview.html',(_q,r)=>r.type('html').send(fs.readFileSync(path.join(root,'party-lab/arena-world-preview.html'),'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/').replace('"imports":{','"imports":{"https://cdn.jsdelivr.net/npm/three@0.170.0/":"/__three/",')));
 app.use('/__three',express.static(path.resolve('node_modules/three')));app.use(express.static(root));
 const server=http.createServer(app),io=new Server(server),transport=attachBoardSync(io,{match,appearances,authorize:s=>s.handshake.auth.token===token?seats[0]:null});
 let browser;
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',r=>r.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:'export * from '+JSON.stringify(origin+'/__three/build/three.module.js')+';'}));
 await page.addInitScript(t=>sessionStorage.setItem('arena-world-lab-token',t),token);
 await page.goto(origin+'/party-lab/arena-world-preview.html?sync=1');
 await page.waitForFunction(()=>{const a=window.arenaWorldAudit?.network?.visual?.actors;return a&&Object.keys(a).length===8&&Object.values(a).every(p=>p.state==='ready'||p.state==='error');},{},{timeout:480000});
 const read=()=>page.evaluate(()=>window.arenaWorldAudit.network);
 const initial=await read();assert.equal(initial.players.length,8);
 for(let i=0;i<8;i++){const a=initial.visual.actors[i];assert.equal(a.state,'ready',JSON.stringify(a));assert.equal(a.character,appearances[i].character);}
 await page.locator('#focus-stop').click({timeout:120000});
 const sample=await page.evaluate(()=>new Promise(resolve=>{let start=null,n=0;const loop=t=>{start??=t;n++;if(t-start>=2000)resolve({frames:n,elapsed:t-start,approxFps:(n-1)*1000/(t-start)});else requestAnimationFrame(loop);};requestAnimationFrame(loop);}));
 const after=await read();assert.ok(after.visual.poseUpdates>0);for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){const a=after.visual.positions[i],b=after.visual.positions[j];assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=.9-1e-6);}
 fs.mkdirSync('arena-world-eight-qa',{recursive:true});const report={eightModels:true,softwareRendererSample:sample,poseUpdates:after.visual.poseUpdates,idleSkipped:after.visual.idleSkipped,actors:after.visual.actors,arrival:null,screenshot:'pending'};const save=()=>fs.writeFileSync('arena-world-eight-qa/report.json',JSON.stringify(report,null,2));save();console.log('Eight models and spacing verified',JSON.stringify(report));
 await page.locator('#roll-dice').click({timeout:120000});await page.waitForFunction(()=>window.arenaWorldAudit.network.phase==='await-roll'&&window.arenaWorldAudit.network.activeSlot===1,{},{timeout:120000});
 const end=await read();assert.equal(end.players[0].node,3);assert.ok(end.players.slice(1).every(p=>p.node===1));assert.deepEqual(errors,[]);
 report.arrival=end.players[0].node;save();try{await page.screenshot({path:'arena-world-eight-qa/eight-avatars.png',timeout:90000});report.screenshot='captured';}catch(e){report.screenshot='failed: '+String(e);console.warn('Visual capture failed; model/position/arrival checks retained.');}save();console.log(JSON.stringify(report,null,2));
 }finally{await browser?.close();transport.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});

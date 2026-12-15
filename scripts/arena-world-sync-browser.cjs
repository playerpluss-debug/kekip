'use strict';
const {chromium}=require('playwright'),express=require('express'),http=require('node:http'),{Server}=require('socket.io'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createBoardMatch}=require('../arena-world-turns'),{attachBoardSync}=require('../arena-world-sync');
(async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 const seats=[{id:'pilot-a',slot:0},{id:'pilot-b',slot:1}],tokens=seats.map(()=>randomUUID());
 const match=createBoardMatch({players:seats,nodes,random:()=>2});seats.forEach(p=>match.setOnline(p.id,false));
 const root=path.resolve('public'),app=express();
 app.get('/party-lab/arena-world-preview.html',(_q,r)=>r.type('html').send(fs.readFileSync(path.join(root,'party-lab/arena-world-preview.html'),'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/').replace('"imports":{','"imports":{"https://cdn.jsdelivr.net/npm/three@0.170.0/":"/__three/",')));
 app.use('/__three',express.static(path.resolve('node_modules/three')));app.use(express.static(root));
 const server=http.createServer(app),io=new Server(server),transport=attachBoardSync(io,{match,appearances:{0:{character:'gece',saved:true,look:{colors:{},items:{},hair:null}},1:{character:'golge',saved:true,look:{colors:{},items:{},hair:null}}},authorize:s=>seats[tokens.indexOf(s.handshake.auth.token)]});
 let browser;const errors=[];
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/party-lab/arena-world-preview.html?sync=1';
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 async function open(i){const p=await browser.newPage({viewport:{width:960,height:640}});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',r=>r.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:'export * from '+JSON.stringify('http://127.0.0.1:'+server.address().port+'/__three/build/three.module.js')+';'}));await p.addInitScript(token=>sessionStorage.setItem('arena-world-lab-token',token),tokens[i]);await p.goto(url,{waitUntil:'commit',timeout:90000});try{await p.waitForFunction(slot=>window.arenaWorldAudit?.network?.connected&&window.arenaWorldAudit.network.you===slot&&window.arenaWorldAudit.rendered,i,{timeout:150000,polling:250});}catch(e){console.error('Reconnect/open diagnostics',JSON.stringify({slot:i,errors,state:await p.evaluate(()=>window.arenaWorldAudit?.network??null).catch(()=>null)}));throw e;}return p;}
 const a=await open(0);let b=await open(1);const ready=p=>p.waitForFunction(()=>{const a=window.arenaWorldAudit?.network?.visual.actors;return a?.[0]?.state==='ready'&&a?.[1]?.state==='ready';},{},{timeout:180000});await Promise.all([ready(a),ready(b)]);for(const p of [a,b]){const a=await p.evaluate(()=>window.arenaWorldAudit.network.visual.actors);assert.equal(a[0].character,'gece');assert.equal(a[1].character,'golge');assert.equal(a[0].appearanceSource,'match');assert.equal(a[1].appearanceSource,'match');assert.equal(a[0].accountLook,true);assert.equal(a[1].accountLook,true);}
 const wait=(p,phase,slot)=>p.waitForFunction(({phase,slot})=>window.arenaWorldAudit?.network?.phase===phase&&window.arenaWorldAudit.network.activeSlot===slot,{phase,slot},{timeout:45000});
 await Promise.all([wait(a,'await-roll',0),wait(b,'await-roll',0)]);
 assert.equal(await b.locator('#roll-dice').isDisabled(),true);
 assert.equal(await a.locator('#step').isDisabled(),true);
 await a.locator('#roll-dice').click();await Promise.all([a,b].map(p=>p.waitForFunction(()=>{const n=window.arenaWorldAudit?.network;return n?.motion?.turn===1||n?.last?.turn===1;},{},{timeout:45000})));
 const snapshot=p=>p.evaluate(()=>window.arenaWorldAudit.network);
 const first=await snapshot(a),remote=await snapshot(b);assert.deepEqual(first.motion||first.last,remote.motion||remote.last);assert.equal((first.motion||first.last).value,2);
 // Observe the actual disconnect before reconnecting, then require both clients to
 // receive the new online revision; phase alone may still match the old snapshot.
 await b.close();
 await a.waitForFunction(()=>window.arenaWorldAudit?.network?.players?.find(p=>p.slot===1)?.online===false,null,{timeout:15000});
 const offlineRevision=(await snapshot(a)).revision;
 b=await open(1);await ready(b);
 await Promise.all([a,b].map(p=>p.waitForFunction(rev=>{const n=window.arenaWorldAudit?.network;return n?.connected&&n.revision>rev&&n.players.length===2&&n.players.every(p=>p.online);},offlineRevision,{timeout:30000,polling:150})));
 await Promise.all([wait(a,'await-roll',1),wait(b,'await-roll',1)]);
 assert.ok(match.snapshot().players.every(p=>p.online),'Both seats must be online on the authoritative server');
 assert.deepEqual((await snapshot(a)).players,(await snapshot(b)).players);assert.equal((await snapshot(b)).players[0].node,3);
 await b.locator('#roll-dice').click();await Promise.all([wait(a,'minigame-pending',null),wait(b,'minigame-pending',null)]);
 assert.deepEqual((await snapshot(a)).players,(await snapshot(b)).players);assert.ok((await snapshot(a)).players.every(p=>p.node===3));
 assert.equal(await a.locator('#roll-dice').isDisabled(),true);assert.equal(await b.locator('#roll-dice').isDisabled(),true);
 await a.locator('#focus-stop').click();const target=nodes[2];for(const p of [a,b])await p.waitForFunction(n=>{const v=window.arenaWorldAudit.network.visual.positions;return v[0]&&v[1]&&Math.hypot(v[0].x-(n.x+.65),v[0].z-n.z)<.001&&Math.hypot(v[1].x-(n.x-.65),v[1].z-(n.z))<.001;},target,{timeout:15000});assert.deepEqual(errors,[]);fs.mkdirSync('arena-world-qa',{recursive:true});await a.screenshot({path:'arena-world-qa/sync-two-players.png'});
 console.log('Two independent browser seats: shared dice path, reconnect, next turn and minigame gate verified.');
 }finally{await browser?.close();transport.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});

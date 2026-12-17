'use strict';
const {chromium}=require('playwright'),express=require('express'),http=require('node:http'),{Server}=require('socket.io'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createBoardMatch}=require('../arena-world-turns'),{attachBoardSync}=require('../arena-world-sync');
(async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let t=1000,clock=0,start=false;
 const seats=[{id:'a',slot:0},{id:'b',slot:1}],appearances={0:{character:'gece',saved:false},1:{character:'golge',saved:false}},token=randomUUID(),match=createBoardMatch({players:seats,nodes,now:()=>t,random:()=>1,economyEnabled:true});
 function advanceBoard(){for(const p of seats){const s=match.snapshot();assert.equal(match.roll(p.id,{matchId:s.id,turn:s.turn}).ok,true);t=match.snapshot().motion.endsAt;match.tick();assert.equal(match.propertyAction(p.id,{matchId:s.id,turn:s.turn,action:'finish'}).ok,true);}}
 advanceBoard();const proxy={...match,phaseInfo(){const s=match.phaseInfo();return start?s:{...s,phase:'await-roll'};},snapshot(){const s=match.snapshot();return start?s:{...s,phase:'await-roll'};}};
 const root=path.resolve('public'),app=express();
 app.get('/party-lab/arena-world-preview.html',(_q,r)=>r.type('html').send(fs.readFileSync(path.join(root,'party-lab/arena-world-preview.html'),'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/').replace('"imports":{','"imports":{"https://cdn.jsdelivr.net/npm/three@0.170.0/":"/__three/",')));
 app.use('/__three',express.static(path.resolve('node_modules/three')));app.use(express.static(root));
 const server=http.createServer(app),io=new Server(server),transport=attachBoardSync(io,{match:proxy,appearances,authorize:s=>s.handshake.auth.token===token?seats[0]:null,reflexEnabled:true,colorEnabled:true,reflexAutoAdvance:true,reflexOptions:{now:()=>clock,random:(min,max)=>min===2000?3600:min===350?600:1},colorOptions:{now:()=>clock,random:()=>0}});
 let browser;const errors=[];
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1100,height:760}});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',r=>r.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:'export * from '+JSON.stringify(origin+'/__three/build/three.module.js')+';'}));
 await page.addInitScript(t=>sessionStorage.setItem('arena-world-lab-token',t),token);
 await page.goto(origin+'/party-lab/arena-world-preview.html?sync=1');
 await page.waitForFunction(()=>{const a=window.arenaWorldAudit?.network?.visual?.actors;return a&&Object.keys(a).length===2&&Object.values(a).every(p=>p.state==='ready'||p.state==='error');},{},{timeout:240000,polling:500});
 const read=()=>page.evaluate(()=>window.arenaWorldAudit.network);
 const initial=await read();for(const i of [0,1]){assert.equal(initial.visual.actors[i].state,'ready',JSON.stringify(initial.visual.actors[i]));assert.equal(initial.visual.actors[i].character,appearances[i].character);}
 const phase=async(kind,name)=>page.waitForFunction(([k,p])=>{
  const panel=document.getElementById(k+'-panel');
  return window.arenaWorldAudit.network[k]?.phase===p&&panel?.dataset.phase===p;
 },[kind,name],{timeout:45000,polling:100});
 const capture=async(name)=>page.screenshot({path:'arena-world-hall-avatars-qa/'+name+'.png',timeout:90000});
 fs.mkdirSync('arena-world-hall-avatars-qa',{recursive:true});start=true;await phase('reflex','dark');
 clock=3600;await phase('reflex','green');await page.waitForFunction(()=>document.querySelector('#reflex-panel').dataset.avatarCount==='2',{},{timeout:45000});const sizes=JSON.parse(await page.locator('#reflex-panel').getAttribute('data-avatar-heights'));assert.equal(sizes.length,2);assert.ok(sizes.every(a=>a.height>=1.5&&a.height<=2.5),JSON.stringify(sizes));assert.equal(await page.locator('#reflex-status').evaluate(e=>getComputedStyle(e).display),'flex');await capture('reflex-gece-golge-desktop');
 await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>document.querySelector('#reflex-panel').dataset.cameraMode==='portrait',{},{timeout:45000});await capture('reflex-gece-golge-mobile');
 for(let i=1;i<=3;i++){if(i>1){clock+=1200;await phase('reflex','dark');clock+=3600;await phase('reflex','green');}clock+=200;await page.keyboard.press('e');await page.waitForFunction(()=>window.arenaWorldAudit.network.reflex.players[0].status==='hit',{},{timeout:45000,polling:100});if(i===1){await page.waitForFunction(()=>document.querySelector('#reflex-panel').dataset.reachSlot==='0',{},{timeout:45000,polling:100});console.log('Gece reach animation executed on accepted input');}clock+=2500;await phase('reflex',i===3?'results':'intermission');}
 clock+=7001;await page.waitForFunction(()=>window.arenaWorldAudit.network.round===2&&window.arenaWorldAudit.network.phase==='await-roll',{},{timeout:45000,polling:100});advanceBoard();const beforeColor=match.snapshot().economy.players.map(p=>p.cash);await phase('color','prepare');clock+=2000;await phase('color','lit');await page.waitForFunction(()=>document.querySelector('#color-panel').dataset.avatarCount==='2',{},{timeout:45000});const colorSizes=JSON.parse(await page.locator('#color-panel').getAttribute('data-avatar-heights'));assert.equal(colorSizes.length,2);assert.ok(colorSizes.every(a=>a.height>=1.5&&a.height<=2.5),JSON.stringify(colorSizes));await capture('color-gece-golge-mobile');
 await page.setViewportSize({width:1100,height:760});await page.waitForFunction(()=>document.querySelector('#color-panel').dataset.cameraMode==='desktop',{},{timeout:45000});await capture('color-gece-golge-desktop');
// Screenshots and resizing consume real time while the match clock is frozen.
// Refresh the actual client countdown from the same simulated server instant.
 for(let q=1;q<=10;q++){
  clock+=200;
  transport.publish();
  await page.waitForFunction(([t,q])=>{
   const c=window.arenaWorldAudit.network.color;
   return c?.serverTime===t&&c.question===q&&c.phase==='lit'&&!!c.colorImage&&c.endsAt>t;
  },[clock,q],{timeout:45000,polling:100});
  await page.keyboard.press('2');await page.waitForFunction(n=>window.arenaWorldAudit.network.color.completed===n,q,{timeout:45000,polling:100});}await phase('color','waiting');for(let q=1;q<=10;q++){clock+=4000;await page.waitForFunction(n=>window.arenaWorldAudit.network.color.players[1].completed===n,q,{timeout:45000,polling:100});}await phase('color','results');clock+=7001;await page.waitForFunction(()=>window.arenaWorldAudit.network.round===3&&window.arenaWorldAudit.network.phase==='await-roll',{},{timeout:45000,polling:100});
 const end=await read();assert.deepEqual(end.economy.players.map(p=>p.cash),[beforeColor[0]+60,beforeColor[1]]);for(const i of [0,1])assert.equal(end.visual.actors[i].state,'ready');assert.deepEqual(errors,[]);
 console.log('Both real avatars rendered in both halls, portrait and landscape; two minigames returned to board.');
 }finally{await browser?.close();transport.close();await new Promise(r=>io.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

'use strict';
const {chromium}=require('playwright'),express=require('express'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve('public'),out=path.resolve('arena-world-qa');fs.mkdirSync(out,{recursive:true});
const app=express();
app.get('/party-lab/arena-world-preview.html',(_q,r)=>r.type('html').send(fs.readFileSync(path.join(root,'party-lab/arena-world-preview.html'),'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/__three/').replace('"imports":{','"imports":{"https://cdn.jsdelivr.net/npm/three@0.170.0/":"/__three/",')));
app.use('/__three',express.static(path.resolve('node_modules/three')));
app.post('/api/account/home-wardrobe-read',express.json(),(q,r)=>r.json({character:q.body.character,saved:false,look:null}));
app.use(express.static(root));
(async()=>{const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});let browser;const report=[];
try{browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:name==='mobile'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',r=>r.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:'export * from '+JSON.stringify('http://127.0.0.1:'+server.address().port+'/__three/build/three.module.js')+';'}));
 try{await page.goto('http://127.0.0.1:'+server.address().port+'/party-lab/arena-world-preview.html',{waitUntil:'commit',timeout:90000});
 await page.waitForFunction(()=>window.arenaWorldAudit?.rendered&&window.arenaWorldAudit?.assetsSettled,{},{timeout:90000});
 const audit=await page.evaluate(()=>window.arenaWorldAudit);
 assert.equal(audit.scenery.specials.count,19);assert.equal(audit.scenery.specials.types.length,9);assert.equal(audit.settlements.frontages,24);assert.equal(audit.count,44);assert.equal(audit.properties,24);assert.equal(audit.scenery.landmarks.length,8);
 assert.equal(audit.scenery.terrain.gardens,12);assert.equal(audit.scenery.terrain.crystalHills,2);assert.deepEqual(audit.failedAssets,[]);
 assert.ok(audit.staticBatch.saved>100);assert.ok(audit.renderStats.triangles>1000);await page.screenshot({path:path.join(out,name+'-overview.png')});
 await page.locator('#step').click();await page.waitForFunction(()=>window.arenaWorldAudit.selected===2&&!document.querySelector('#building-level').disabled,{},{timeout:15000});
 for(const level of [1,2,3,0]){await page.locator('#building-level').selectOption(String(level));assert.equal(await page.evaluate(()=>window.arenaWorldAudit.previewBuilding.level),level);assert.deepEqual(await page.evaluate(()=>window.arenaWorldAudit.hiddenFrontages),level?[2]:[]);}
 await page.locator('#building-level').selectOption('3');await page.locator('#focus-stop').click();assert.equal(await page.evaluate(()=>window.arenaWorldAudit.cameraMode),'stop');await page.locator('#zoom-in').click();await page.screenshot({path:path.join(out,name+'-property.png')});
 assert.deepEqual(errors,[]);
 if(name==='desktop'){
  for(const character of ['gece','golge']){
   await page.locator('#board-actor').selectOption(character);
   await page.waitForFunction(ch=>window.arenaWorldAudit.actor.character===ch&&['ready','error'].includes(window.arenaWorldAudit.actor.state),character,{timeout:120000});
   const actor=await page.evaluate(()=>window.arenaWorldAudit.actor);
   assert.equal(actor.state,'ready',JSON.stringify(actor));assert.equal(actor.model,true);assert.equal(actor.running,'mixamo');assert.ok(['embedded','mixamo'].includes(actor.walking));
   for(const gait of ['walk','run']){
    await page.locator('#gait').selectOption(gait);await page.locator('#step').click();
    await page.waitForFunction(({character,gait})=>window.arenaWorldAudit.motionHistory.some(m=>m.character===character&&m.mode===gait),{character,gait},{timeout:30000});
    await page.waitForFunction(()=>!document.querySelector('#step').disabled&&window.arenaWorldAudit.actorMode==='idle',{},{timeout:15000});
   }
   await page.screenshot({path:path.join(out,character+'-actor.png')});
  }
  await page.locator('#board-actor').selectOption('marker');
  await page.waitForFunction(()=>window.arenaWorldAudit.actor.state==='marker');
 }
 const start=await page.evaluate(()=>window.arenaWorldAudit.selected);await page.locator('#roll-dice').click();await page.waitForFunction(()=>window.arenaWorldAudit.dice.state==='complete',{},{timeout:45000});const dice=await page.evaluate(()=>window.arenaWorldAudit.dice);assert.ok(dice.value>=1&&dice.value<=6);assert.equal(dice.top,dice.value);assert.equal(dice.to,(start-1+dice.value)%44+1);assert.deepEqual(errors,[]);report.push({name,passed:true,audit:await page.evaluate(()=>window.arenaWorldAudit)});
 }catch(e){report.push({name,passed:false,error:String(e),errors,audit:await page.evaluate(()=>window.arenaWorldAudit||null).catch(()=>null)});await page.screenshot({path:path.join(out,name+'-failure.png')}).catch(()=>{});}
 finally{await page.close();}
}
}finally{await browser?.close();server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}if(report.some(r=>!r.passed))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});

'use strict';
// Baseline only. Real city page, simulated account; no production credentials/database.
const {chromium}=require('playwright'),express=require('express'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve('public'),vendor=path.resolve('node_modules/three'),out=path.resolve('city-startup-review');
fs.mkdirSync(out,{recursive:true});
const app=express();app.use(express.json());
app.get('/api/city-motion/features',(_q,r)=>r.json({enabled:false}));
app.post('/api/account/avatar',(q,r)=>r.json({appearance:{character:q.get('x-city-qa-character')==='golge'?'golge':'gece',items:{}}}));
app.post('/api/account/avatar22-wardrobe',(q,r)=>r.json({character:q.body.character,active:{},slots:[]}));
app.use('/__three',express.static(vendor));app.use(express.static(root));
const percentile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.max(0,Math.ceil(a.length*p)-1)];
(async()=>{
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 let browser;const report=[];
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const devices=[{name:'desktop',width:1280,height:800},{name:'mobile',width:390,height:844,isMobile:true,hasTouch:true}];
  for(const cfg of devices.flatMap(device=>['gece','golge'].map(character=>({...device,character})))){
   const page=await browser.newPage({viewport:{width:cfg.width,height:cfg.height},isMobile:!!cfg.isMobile,hasTouch:!!cfg.hasTouch,extraHTTPHeaders:{'x-city-qa-character':cfg.character}});
   const errors=[],failed=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('requestfailed',r=>failed.push({url:r.url(),failure:r.failure()?.errorText}));
   // Resolve the same Three.js build for bare imports and both CDN aliases.
   const imports={three:'/__three/build/three.module.js','https://esm.sh/three@0.170.0':'/__three/build/three.module.js',
    'https://esm.sh/three@0.170.0/':'/__three/','https://cdn.jsdelivr.net/npm/three@0.170.0/':'/__three/'};
   const html=fs.readFileSync(path.join(root,'party-lab/city.html'),'utf8');
   await page.route(origin+'/party-lab/city.html?*',route=>route.fulfill({contentType:'text/html',
    body:html.replace('<title>',()=>'<script type="importmap">'+JSON.stringify({imports})+'</script><title>')}));
   try{
    await page.goto(origin+'/party-lab/city.html?solo=1',{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.KEKIPCity30Pilot?.stats?.draws>0||window.KEKIPCity30Pilot?.stats?.failed,{},{timeout:90000});
    if(!await page.evaluate(()=>window.KEKIPCity30Pilot?.stats?.draws>0))throw Error('Native avatar failed: '+JSON.stringify(await page.evaluate(()=>window.KEKIPCity30Pilot?.stats)));
    const loaded=await page.evaluate(()=>({selected,gece:window.KEKIPCity30Pilot?.stats?.renderer?.geceLoads||0,golge:window.KEKIPCity30Pilot?.stats?.renderer?.golgeLoads||0}));
    if(loaded.selected!==cfg.character||!loaded[cfg.character])throw Error('Wrong avatar loaded: '+JSON.stringify(loaded));
    const startup=await page.evaluate(()=>({boot:Object.fromEntries(performance.getEntriesByType('mark').filter(m=>m.name.startsWith('kekip-city:')).map(m=>[m.name.slice(11),Math.round(m.startTime)])),firstObservedAvatarMs:performance.now(),pilot:window.KEKIPCity30Pilot.stats,assets:window.CityArt1501?.releaseStatus?.(),resources:performance.getEntriesByType('resource').map(r=>({url:r.name,ms:r.duration,bytes:r.transferSize,decoded:r.decodedBodySize})).sort((a,b)=>b.ms-a.ms).slice(0,15)}));
    await page.waitForFunction(()=>['ready','error'].includes(city30Renderer?.getFishingStatus(selected).status),null,{timeout:90000});
    const fishing=await page.evaluate(()=>city30Renderer.getFishingStatus(selected));
    if(fishing.status!=='ready')throw Error('Fishing rig: '+fishing.error);
    const intervals=await page.evaluate(()=>new Promise(resolve=>{let first,last;const a=[];function tick(now){if(first==null)first=now;if(last!=null)a.push(now-last);last=now;if(now-first<3000)requestAnimationFrame(tick);else resolve(a);}requestAnimationFrame(tick);}));
    await page.screenshot({path:path.join(out,cfg.name+'-'+cfg.character+'.png')});
    report.push({device:cfg.name,character:cfg.character,status:'measured',fishing,...startup,modelTiming:startup.pilot?.renderer?.localModelTiming,preparationMs:startup.pilot?.renderer?.localPreparationMs,firstRenderMs:startup.pilot?.renderer?.localFirstRenderMs,frameMs:{p50:percentile(intervals,.5),p95:percentile(intervals,.95)},errors,failed});
   }catch(e){report.push({device:cfg.name,character:cfg.character,status:'failed',error:String(e),errors,failed});await page.screenshot({path:path.join(out,cfg.name+'-'+cfg.character+'-failure.png')}).catch(()=>{});}
   finally{await page.close();}
  }
 }finally{await browser?.close();server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({environment:'headless software WebGL; not end-user FPS',report},null,2));}
 console.log(JSON.stringify(report,null,2));
 if(report.some(r=>r.status!=='measured'||r.errors.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});

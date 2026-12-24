'use strict';
// Matched real City pages, isolated contexts on the same software-WebGL runner.
// Only QA's served HTML disables the startup budget for the control.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),express=require('express');
const {chromium}=require('playwright');
(async()=>{
 const root=path.resolve(__dirname,'..'),app=express();app.use(express.json());
 app.get('/api/city-motion/features',(_q,r)=>r.json({enabled:false,publicCity:false}));
 app.post('/api/account/avatar',(q,r)=>r.json({appearance:{character:q.get('x-qa-character')==='golge'?'golge':'gece',items:{}}}));
 app.post('/api/account/avatar22-wardrobe',(q,r)=>r.json({character:q.body.character,active:{},slots:[]}));
 app.use('/api',(_q,r)=>r.status(401).json({error:'QA only'}));
 app.use('/vendor/three/0.170.0',express.static(path.join(root,'node_modules/three')));
 app.use(express.static(path.join(root,'public')));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 const origin='http://127.0.0.1:'+server.address().port;
 const html=fs.readFileSync(path.join(root,'public/party-lab/city.html'),'utf8');
 const needle='const cityStartupBudget=window.CityBootAssets?.createStartupFrameBudget?.();';
 assert.ok(html.includes(needle));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CITY_CHROMIUM?{executablePath:process.env.CITY_CHROMIUM}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const report=[];
  for(const [character,mobile,budget] of [['gece',false,false],['gece',false,true],['golge',true,true],['golge',true,false]]){
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,extraHTTPHeaders:{'x-qa-character':character}}),errors=[];
   try{
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(/^https?:\/\//,r=>r.request().url().startsWith(origin)?r.continue():r.abort());
    if(!budget)await page.route('**/party-lab/city.html?solo=1',r=>r.fulfill({contentType:'text/html',body:html.replace(needle,'const cityStartupBudget=null;')}));
    await page.goto(origin+'/party-lab/city.html?solo=1',{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(ch=>selected===ch&&window.KEKIPCity30Pilot?.stats?.renderer?.[ch+'Loads']>0&&window.KEKIPCity30Pilot.stats.draws>0&&performance.getEntriesByName('kekip-city:avatar-visible').length>0,character,{timeout:150000});
    const result=await page.evaluate(()=>{const p=window.KEKIPCity30Pilot.stats;return {firstAvatarMs:Math.round(performance.getEntriesByName('kekip-city:avatar-visible')[0].startTime),firstWorldMs:Math.round(performance.getEntriesByName('kekip-city:world-frame')[0].startTime),yielded:p.startupIdleFramesYielded||0,legacy:performance.getEntriesByName('kekip-city:avatar-fallback-visible').length,renderer:p.renderer,failed:p.failed,face:p.faceCorePreview,draws:p.draws,retries:p.retries};});
    assert.equal(result.failed,false);assert.equal(result.legacy,0);if(character==='gece')assert.equal(result.face,'active');
    for(const name of ['runningReady','jumpingReady','idleTurnReady','seatingReady'])assert.equal(result.renderer[name],1);
    if(!budget)assert.equal(result.yielded,0);
    await page.waitForFunction(({draws})=>window.KEKIPCity30Pilot.stats.draws>draws,result,{timeout:30000});
    assert.equal(await page.evaluate(()=>window.KEKIPCity30Pilot.stats.startupIdleFramesYielded||0),result.yielded,'Budget must never throttle after first visible avatar');
    assert.deepEqual(errors,[]);
    const item={character,device:mobile?'mobile':'desktop',budget,firstAvatarMs:result.firstAvatarMs,firstWorldMs:result.firstWorldMs,yielded:result.yielded,retries:result.retries};
    report.push(item);console.log('STARTUP_BUDGET '+JSON.stringify(item));
   }finally{await page.close();}
  }
  console.log('STARTUP_BUDGET_COMPARISON '+JSON.stringify(report));
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

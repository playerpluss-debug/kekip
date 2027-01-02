'use strict';
// Movement benchmark. Real city page, simulated account; no production credentials/database.
const {chromium}=require('playwright'),express=require('express'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.CITY_ROOT||'public'),vendor=path.resolve('node_modules/three'),out=path.resolve('city-startup-review');
fs.mkdirSync(out,{recursive:true});
const app=express();app.use(express.json());
app.get('/api/city-motion/features',(_q,r)=>r.json({enabled:false}));
app.post('/api/account/avatar',(q,r)=>r.json({appearance:{character:q.get('x-city-qa-character')==='golge'?'golge':'gece',items:{}}}));
app.post('/api/account/avatar22-wardrobe',(q,r)=>r.json({character:q.body.character,active:{},slots:[]}));
if(process.env.DRESSED)app.post('/api/account/home-wardrobe-read',async(q,r,next)=>{
 try{
  const ch=q.body.character,id=ch==='gece'?'meadow':'harbor';
  const {collectionPreviewLook}=await import('../public/party-lab/avatar-collection-preview.mjs');
  const set=collectionPreviewLook('preview.set.'+id);
  const owned=(await require('../city-fashion-shop').saleCatalog()).filter(p=>p.collection===id).map(p=>p.id);
  const wardrobe=require('../home-wardrobe');
  const look=wardrobe.cleanLook(ch,{...wardrobe.defaults(),items:set.items,hair:{style:set.hair,color:'original'}},owned);
  r.json({character:ch,saved:true,look,owned});
 }catch(e){next(e);}
});
app.use('/api',(_q,r)=>r.status(401).json({error:'QA fixture, no account'}));
app.use('/vendor/three/0.170.0',express.static(vendor));
if(process.env.V4)app.use(require('../city-models.cjs').serve);
app.use(express.static(root));
const percentile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.max(0,Math.ceil(a.length*p)-1)];
(async()=>{
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 let browser;const report=[];
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({...(process.env.CITY_CHROMIUM?{executablePath:process.env.CITY_CHROMIUM}:{}),args:['--proxy-server=http://127.0.0.1:1','--proxy-bypass-list=127.0.0.1','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const devices=[{name:'desktop',width:1280,height:800},{name:'mobile',width:390,height:844,isMobile:true,hasTouch:true}];
  for(const cfg of devices.filter(d=>d.name===(process.env.DEVICE||'desktop')).flatMap(device=>[process.env.CHARACTER||'gece'].map(character=>({...device,character})))){
   const page=await browser.newPage({viewport:{width:Number(process.env.WIDTH)||cfg.width,height:Number(process.env.HEIGHT)||cfg.height},isMobile:!!cfg.isMobile,hasTouch:!!cfg.hasTouch,extraHTTPHeaders:{'x-city-qa-character':cfg.character}});
   if(process.env.KBPS){
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:90,downloadThroughput:Number(process.env.KBPS)*125,uploadThroughput:200000});
   }
   const errors=[],failed=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('requestfailed',r=>failed.push({url:r.url(),failure:r.failure()?.errorText}));
   await page.addInitScript(()=>{
    performance.setResourceTimingBufferSize(1500);
    window.tasks=[];
    new PerformanceObserver(list=>{for(const e of list.getEntries())tasks.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true});
   });
   try{
    for(let pass=0;pass<Number(process.env.PASSES||1);pass++){
    errors.length=failed.length=0;
    await page.goto(origin+'/party-lab/city.html?solo=1'+(process.env.SOAK?'&perf4=1':''),{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.KEKIPCity30Pilot?.stats?.draws>2,null,{timeout:180000});
    console.log(JSON.stringify(await page.evaluate(()=>{
      const s=KEKIPCity30Pilot.stats,r=performance.getEntriesByType('resource');
      return {marks:performance.getEntriesByType('mark').map(e=>[e.name,e.startTime]),tasks:tasks.sort((a,b)=>b[1]-a[1]).slice(0,6),requests:r.length,bytes:r.reduce((a,v)=>a+v.transferSize,performance.getEntriesByType('navigation')[0].transferSize),models:r.filter(v=>v.name.includes('.glb')).map(v=>[v.transferSize,v.responseEnd]),timings:s.renderer.localModelTiming,prep:s.renderer.localPreparationStages,factory:s.renderer.localFactoryMs,triangles:s.renderer.triangles,render:s.renderer.localFirstRenderMs};
    })));
    if(process.env.SOAK){
     const cdp=await page.context().newCDPSession(page);
     const start=Date.now(),minutes=Number(process.env.SOAK);
     let direction='',run=false;
     for(let i=0;i<=minutes*6;i++){
      if(i%6===0){
       const counters=await cdp.send('Memory.getDOMCounters');
       const sample=await page.evaluate(()=>({report:cityPerfReport(),location:[p.x,p.y]}));
       console.log(JSON.stringify({minute:i/6,elapsed:Date.now()-start,counters,...sample}));
      }
      if(i===minutes*6)break;
      if(i===30){await page.keyboard.down('Shift');run=true;}
      if(i===60){await page.keyboard.up('Shift');run=false;}
      const key=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'][i%4];
      if(direction)await page.keyboard.up(direction);
      await page.keyboard.down(key);direction=key;
      await page.waitForTimeout(Math.max(0,start+(i+1)*10000-Date.now()));
     }
     if(direction)await page.keyboard.up(direction);
     if(run)await page.keyboard.up('Shift');
     console.log('Errors',errors);
     continue;
    }
    if(process.env.START_ONLY){
     if(process.env.CAPTURE){
      await page.screenshot({path:path.join(out,process.env.CAPTURE+'-'+pass+'.png'),timeout:60000});
     }
     console.log(JSON.stringify({pass,errors,failed:failed.slice(-8),guide:await page.evaluate(()=>window.CityGuideModel?.status())}));
     continue;
    }
    await page.waitForTimeout(2500);
    let touch;
    if(cfg.hasTouch){
      touch=await page.context().newCDPSession(page);
      const r=await page.locator('#joystick').boundingBox();
      const point={x:r.x+r.width/2,y:r.y+r.height/2,id:1};
      const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
      console.log('target',r,await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.outerHTML.slice(0,90),point));
      await send('touchStart',[point]);
      point.x+=52;
      await send('touchMove',[point]);
      await page.waitForTimeout(300);console.log('move',await page.evaluate(()=>[pointer,running,joyX,joyY]));
      await send('touchStart',[point,{x:120,y:200,id:2}]);
      console.log('sprint',await page.evaluate(()=>[running,joyX,joyY]));
    }else await page.keyboard.down('ArrowRight');
    const result=await page.evaluate(async duration=>{
      const times=[],reads=[],costs=[],start={...p};
      const proto=WebGL2RenderingContext.prototype,read=proto.readPixels;
      proto.readPixels=function(...args){const t=performance.now();try{return read.apply(this,args)}finally{reads.push(performance.now()-t)}};
      const paint=window.draw;
      window.draw=function(t){const a=performance.now();paint(t);costs.push(performance.now()-a)};
      let last=performance.now(),begin=last;
      while(last-begin<duration){await new Promise(requestAnimationFrame);const now=performance.now();times.push(now-last);last=now}
      const sum=a=>a.reduce((s,x)=>s+x,0);
      times.sort((a,b)=>a-b);
      const q=f=>times[Math.ceil(times.length*f)-1];
      return {max:times.at(-1),slow:[33,50,100,250].map(v=>times.filter(t=>t>v).length),low01:1000*Math.ceil(times.length*.001)/sum(times.slice(-Math.ceil(times.length*.001))),gpu:((s)=>[s.submitted,s.completed,s.reused,s.blocking])(window.KEKIPCity30Pilot.stats.renderer),fps:1000*times.length/sum(times),p50:q(.5),p95:q(.95),p99:q(.99),low:1000* Math.ceil(times.length*.01)/sum(times.slice(-Math.ceil(times.length*.01))),paint:sum(costs),reads:reads.length,readMs:sum(reads),distance:Math.hypot(p.x-start.x,p.y-start.y),level:CityArt1501.graphicsLevel};
    },Number(process.env.DURATION||15000));
    if(touch){
     await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
     console.log('cancel',await page.evaluate(()=>[running,joyX,joyY]));
    }else await page.keyboard.up('ArrowRight');
    console.log(cfg.name,cfg.character,result,errors);
    await page.screenshot({path:path.join(out,cfg.name+'-'+cfg.character+'.png')});
    }
   }finally{await page.close()}
  }
 }finally{await browser?.close();server.close()}
})();

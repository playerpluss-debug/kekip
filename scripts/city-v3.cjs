'use strict';
// Movement benchmark. Real city page, simulated account; no production credentials/database.
const {chromium}=require('playwright'),express=require('express'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.CITY_ROOT||'public'),vendor=path.resolve('node_modules/three'),out=path.resolve('city-startup-review');
fs.mkdirSync(out,{recursive:true});
const app=express();app.use(express.json());
app.get('/api/city-motion/features',(_q,r)=>r.json({enabled:false}));
app.post('/api/account/avatar',(q,r)=>r.json({appearance:{character:q.get('x-city-qa-character')==='golge'?'golge':'gece',items:{}}}));
app.post('/api/account/avatar22-wardrobe',(q,r)=>r.json({character:q.body.character,active:{},slots:[]}));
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
   const page=await browser.newPage({viewport:{width:cfg.width,height:cfg.height},isMobile:!!cfg.isMobile,hasTouch:!!cfg.hasTouch,extraHTTPHeaders:{'x-city-qa-character':cfg.character}});
   const errors=[],failed=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('requestfailed',r=>failed.push({url:r.url(),failure:r.failure()?.errorText}));
   await page.addInitScript(()=>{
    window.tasks=[];
    new PerformanceObserver(list=>{for(const e of list.getEntries())tasks.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true});
   });
   try{
    for(let pass=0;pass<Number(process.env.PASSES||1);pass++){
    await page.goto(origin+'/party-lab/city.html?solo=1',{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.KEKIPCity30Pilot?.stats?.draws>2,null,{timeout:180000});
    console.log(JSON.stringify(await page.evaluate(()=>{
      const s=KEKIPCity30Pilot.stats,r=performance.getEntriesByType('resource');
      return {marks:performance.getEntriesByType('mark').map(e=>[e.name,e.startTime]),tasks:tasks.sort((a,b)=>b[1]-a[1]).slice(0,6),requests:r.length,bytes:r.reduce((a,v)=>a+v.transferSize,performance.getEntriesByType('navigation')[0].transferSize),models:r.filter(v=>v.name.includes('.glb')).map(v=>[v.transferSize,v.responseEnd]),timings:s.renderer.localModelTiming,prep:s.renderer.localPreparationStages,factory:s.renderer.localFactoryMs,triangles:s.renderer.triangles,render:s.renderer.localFirstRenderMs};
    })));
    if(process.env.START_ONLY)continue;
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

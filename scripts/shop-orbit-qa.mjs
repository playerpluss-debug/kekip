import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
const root=resolve('public'),three=resolve('node_modules/three'),out=resolve('shop-orbit-qa');
mkdirSync(out,{recursive:true});
const server=createServer((req,res)=>{
 try{
  const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname),isThree=p.startsWith('/three/'),base=isThree?three:root;
  if(p==='/review'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js":"/three/build/three.module.js"}}</script><body><canvas id="city" width="384" height="384"></canvas>');}
  const f=resolve(base,'.'+(isThree?p.slice(6):p));if(!f.startsWith(base+sep))throw Error('path');
  res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.glb':'model/gltf-binary','.png':'image/png'})[extname(f)]||'application/octet-stream');res.end(readFileSync(f));
 }catch{res.writeHead(404);res.end();}
});
let browser;
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const glbRequests=[];
 page.on('request',req=>{if(new URL(req.url()).pathname.endsWith('.glb'))glbRequests.push(req.url());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/review');
 const result=await page.evaluate(async()=>{
  const T=await import('/three/build/three.module.js'),{GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js');
  const {createAvatar30CityRenderer}=await import('/party-lab/avatar30-city-renderer.mjs');
  const {createKekipShopUI}=await import('/party-lab/city-kekip-shop-ui.mjs');
  const {loadGeceCityActor}=await import('/party-lab/gece-city-v79.mjs');
  const {loadGeceFaceCorePreview}=await import('/party-lab/gece-face-core-city.mjs');
  const {loadGolgeCityActor}=await import('/party-lab/golge-city-glb.mjs');
  const {idlePose}=await import('/party-lab/avatar30-motion.mjs');
  const glContexts=new Set(),original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){const ctx=original.call(this,type,...args);if(ctx&&/^webgl/.test(type))glContexts.add(ctx);return ctx;};
  let actor=null,loading=null,loads=0,character='gece';
  const loader=new GLTFLoader();
  const factory=fn=>options=>{loads++;return loading=fn({...options,loader}).then(a=>(actor=a,a));};
  const renderer=createAvatar30CityRenderer({resolution:256,maxActors:3,geceFactory:factory(async options=>loadGeceFaceCorePreview({...options,actor:await loadGeceCityActor({...options,commonFaceBody:true})})),golgeFactory:factory(loadGolgeCityActor)});
  const city=document.querySelector('#city'),ctx=city.getContext('2d'),sheet=document.createElement('canvas');sheet.width=1536;sheet.height=768;const sc=sheet.getContext('2d');
  let ui=null,orbitCalls=0,readyCalls=0;const report=[];
  const snapshot=a=>{const out=[];a.avatar.traverse(o=>out.push([o.uuid,o.visible,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),...(o.morphTargetInfluences||[])]));return JSON.stringify(out);};
  const pause=ms=>new Promise(r=>setTimeout(r,ms));
  const waitFor=async(fn)=>{for(let i=0;i<100;i++){if(fn())return;await pause(25);}throw Error('Shop frame timeout');};
  try{
   ui=createKekipShopUI({getCharacter:()=>character,request:async()=>({balance:0}),drawTurntable:(...args)=>{orbitCalls++;const ok=renderer.drawShopPreview(...args);if(ok)readyCalls++;return ok;},drawAvatar:(...args)=>renderer.drawPreview(...args)});
   const dialog=document.querySelector('#kekipFashionShop'),canvas=dialog.querySelector('canvas'),pctx=canvas.getContext('2d');
   for(const [row,ch] of ['gece','golge'].entries()){
    character=ch;loading=null;
    const frame={character:ch,pose:idlePose(0),yaw:0,x:192,y:300,height:180,cacheKey:'shop-test',animationFrame:{yaw:0,animation:{mode:'idle',time:0,action:null,actionTime:0,gaitPhase:0}},dt:0};
    ctx.clearRect(0,0,384,384);if(renderer.draw(ctx,frame)!==false||renderer.getActorStatus()!=='loading'||ctx.getImageData(0,0,384,384).data.some((v,i)=>i%4===3&&v))throw Error('Old avatar shown before final GLB was ready');await waitFor(()=>loading!==null);await loading;await waitFor(()=>ch==='gece'?renderer.stats.geceLoads>0:renderer.stats.golgeLoads>0);
    if(ch==='gece'&&!actor.faceCoreActive)throw Error('Face Core not active');
    ctx.clearRect(0,0,384,384);renderer.draw(ctx,frame);
    const before=snapshot(actor),cityImage=city.toDataURL(),beforeLoads=loads,beforePoses=renderer.stats.poseUpdates,beforeCalls=readyCalls,start=performance.now();
    if(!ui.open())throw Error('Shop open failed');
    const openMs=performance.now()-start;
    if(readyCalls!==beforeCalls+1)throw Error('First orbit image not ready at open');
    if(renderer.stats.shopPreviewResolution<512)throw Error('Shop resolution below 512');
    const front=canvas.toDataURL(),visible=pctx.getImageData(0,0,384,384).data.some((v,i)=>i%4===3&&v>0);
    if(!visible)throw Error('Empty initial frame');
    // Touch drag through the actual UI, then complete a full orbit.
    canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,pointerType:'touch',clientX:300,button:0,bubbles:true,cancelable:true}));
    canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,pointerType:'touch',clientX:213,bubbles:true,cancelable:true}));
    canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,pointerType:'touch',clientX:213,bubbles:true}));
    await waitFor(()=>readyCalls>beforeCalls+1);
    if(front===canvas.toDataURL())throw Error('Touch drag did not rotate');
    const angles=new Set(),times=[];
    for(let i=0;i<8;i++){const t=performance.now();if(!renderer.drawShopPreview(pctx,i*Math.PI/4,ch))throw Error('Orbit failed '+ch+i);times.push(performance.now()-t);angles.add(canvas.toDataURL());sc.drawImage(canvas,(i%4)*384,row*384+Math.floor(i/4)*192,384,192);}
    if(angles.size<6)throw Error('Orbit angles not distinct');
    if(loads!==beforeLoads||glContexts.size!==1||renderer.stats.poseUpdates!==beforePoses||snapshot(actor)!==before)throw Error('Orbit mutated gameplay or loaded additional resources');
    ctx.clearRect(0,0,384,384);renderer.draw(ctx,frame);if(city.toDataURL()!==cityImage)throw Error('City raster changed after preview');
    const closed=new Promise(r=>dialog.addEventListener('close',r,{once:true}));ui.close();await closed;
    report.push({character:ch,faceCore:actor.faceCoreActive===true,firstFrameOnOpen:true,noLegacyFlash:true,shopResolution:renderer.stats.shopPreviewResolution,openMs,orbitMedianMs:times.sort((a,b)=>a-b)[4],distinctAngles:angles.size,extraActorLoads:loads-beforeLoads,webglContexts:glContexts.size,posePreserved:true,cityRasterPreserved:true});
   }
   const beforeReturn=loads,start=performance.now();
   character='gece';
   if(!renderer.switchLocalCharacter(character))throw Error('Returning Gece was not retained');
   const frame={character:'gece',pose:idlePose(0),yaw:0,x:192,y:300,height:180,cacheKey:'return-gece',animationFrame:{yaw:0,animation:{mode:'idle',time:0,action:null,actionTime:0,gaitPhase:0}},dt:0};
   ctx.clearRect(0,0,384,384);
   if(!renderer.draw(ctx,frame)||loads!==beforeReturn||renderer.stats.localActorReuses!==1)throw Error('Return switch reloaded actor or displayed an empty frame');
   if(!renderer.drawShopPreview(pctx,0,'gece')||!renderer.stats.shopPreviewFaceCore)throw Error('Returned actor lost new face');
   const returnSwitchMs=performance.now()-start;
   return {report,loads,orbitCalls,returnSwitchMs,localActorReuses:renderer.stats.localActorReuses,sheet:sheet.toDataURL('image/png').split(',')[1]};
  }finally{ui?.close();renderer.dispose();HTMLCanvasElement.prototype.getContext=original;}
 });
 if(glbRequests.length!==3)throw Error('Unexpected GLB requests: '+glbRequests.length);
 // Independent real-asset fishing preparation. The five node tests cover
 // inventory/round logic; this covers actual GLB parsing and reward portraits.
 const orbitGLBRequests=glbRequests.length;
 const origin='http://127.0.0.1:'+server.address().port;
 await page.route('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?**',r=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:"export {GLTFLoader} from '"+origin+"/three/examples/jsm/loaders/GLTFLoader.js';"}));
 const fishingAssets=[];
 const track=r=>{const p=new URL(r.url()).pathname;if(p.includes('/city-art/fishing/'))fishingAssets.push(p);};
 page.on('request',track);
 const fishing=await page.evaluate(async()=>{
  const T=await import('/three/build/three.module.js'),{GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js');
  const {loadGolgeCityActor}=await import('/party-lab/golge-city-glb.mjs');
  const {prepareCityFishingActor}=await import('/party-lab/avatar30-city-fishing-pilot.mjs');
  const loader=new GLTFLoader(),actor=await loadGolgeCityActor({THREE:T,loader});
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(192,192,false);
  let remote,local;
  try{
   remote=await prepareCityFishingActor(actor,renderer,{remote:true,persistent:true});
   if(remote.round!==null||remote.portraits.size!==0)throw Error('Remote fishing eagerly prepared reward images');
   remote.dispose();remote=null;
   const start=performance.now();
   local=await prepareCityFishingActor(actor,renderer,{persistent:false});
   const ids=[...local.portraits.keys()];
   if(ids.length!==12||new Set(ids).size!==12||[...local.portraits.values()].some(v=>!v.startsWith('data:image/png;base64,')))throw Error('Incomplete fishing reward images');
   if(!local.round.start('pond'))throw Error('Pond fishing failed to start');local.round.cancel();
   if(!local.round.start('sea'))throw Error('Sea fishing failed to start');local.round.cancel();
   return {rewardPortraits:ids.length,pond:true,sea:true,remotePortraits:0,prepareMs:Math.round(performance.now()-start)};
  }finally{local?.dispose();remote?.dispose();actor.dispose();renderer.dispose();}
 });
 page.off('request',track);
 const fishRequests=fishingAssets.filter(p=>p.includes('/fish/')&&p.endsWith('.glb'));
 if(fishRequests.length!==12||new Set(fishRequests).size!==12)throw Error('Fishing asset download duplication or missing fish: '+JSON.stringify(fishRequests));
 console.log('Fishing visual asset QA: '+JSON.stringify({...fishing,fishRequests:fishRequests.length}));
 writeFileSync(resolve(out,'fishing-assets.json'),JSON.stringify({...fishing,fishRequests:fishRequests.length},null,2));

 writeFileSync(resolve(out,'report.json'),JSON.stringify({...result,sheet:undefined,glbRequests:orbitGLBRequests},null,2));
 writeFileSync(resolve(out,'shop-orbit.png'),Buffer.from(result.sheet,'base64'));
 console.log('Shop orbit QA: '+JSON.stringify({report:result.report,loads:result.loads,returnSwitchMs:result.returnSwitchMs,localActorReuses:result.localActorReuses,glbRequests:orbitGLBRequests}));
}finally{await browser?.close();server.close();}

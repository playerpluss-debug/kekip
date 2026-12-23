import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const defaultLook=require('../home-wardrobe').defaults();
const root=resolve('public'),three=resolve('node_modules/three'),out=resolve('shop-orbit-qa');
mkdirSync(out,{recursive:true});
const server=createServer((req,res)=>{
 try{
  const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname),isThree=p.startsWith('/three/'),base=isThree?three:root;
  if(p==='/review'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js":"/three/build/three.module.js","https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0":"/three/examples/jsm/loaders/GLTFLoader.js"}}</script><body><canvas id="city" width="384" height="384"></canvas>');}
  const f=resolve(base,'.'+(isThree?p.slice(6):p));if(!f.startsWith(base+sep))throw Error('path');
  res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.css':'text/css','.json':'application/json'})[extname(f)]||'application/octet-stream');res.end(readFileSync(f));
 }catch{res.writeHead(404);res.end();}
});
let browser;
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({...(process.env.CITY_CHROMIUM?{executablePath:process.env.CITY_CHROMIUM}:{}),args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const glbRequests=[];
 page.on('request',req=>{if(new URL(req.url()).pathname.endsWith('.glb'))glbRequests.push(req.url());});
 const origin='http://127.0.0.1:'+server.address().port;
 // Current boutique requests account-backed wardrobe and catalogue metadata on open.
 // The fixture uses the real default outfit shape and never contacts production.
 await page.route(origin+'/api/account/**',async r=>{
  const action=new URL(r.request().url()).pathname.split('/').pop();
  const body=r.request().postDataJSON()||{},username='qa';
  const byAction={
   shop:{username,owned:[],catalog:[],retired:[],equipped:{chat:'default'}},
   'market-favorites':{username,ids:[]},
   'home-wardrobe-read':{username,character:body.character,look:defaultLook},
  };
  if(!Object.hasOwn(byAction,action))return r.fulfill({status:400,json:{error:'Unexpected account action '+action}});
  return r.fulfill({json:byAction[action]});
 });
 await page.goto(origin+'/review');
 const result=await page.evaluate(async()=>{
  const T=await import('/three/build/three.module.js'),{GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js');
  const {createAvatar30CityRenderer}=await import('/party-lab/avatar30-city-renderer.mjs');
  const {createKekipShopUI,shopProducts}=await import('/party-lab/city-kekip-shop-ui.mjs');
  const {loadGeceCityActor}=await import('/party-lab/gece-city-v79.mjs');
  const {loadGeceFaceCorePreview}=await import('/party-lab/gece-face-core-city.mjs');
  const {loadGolgeCityActor}=await import('/party-lab/golge-city-glb.mjs');
  const {idlePose}=await import('/party-lab/avatar30-motion.mjs');
  const glContexts=new Set(),original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){const ctx=original.call(this,type,...args);if(ctx&&/^webgl/.test(type))glContexts.add(ctx);return ctx;};
  let actor=null,loading=null,loads=0,character='gece';const actorsByCharacter=new Map();
  const loader=new GLTFLoader();
  const factory=fn=>options=>{loads++;const ch=character;return loading=fn({...options,loader}).then(a=>{actor=a;actorsByCharacter.set(ch,a);return a;});};
  const renderer=createAvatar30CityRenderer({resolution:256,maxActors:3,geceFactory:factory(async options=>loadGeceFaceCorePreview({...options,actor:await loadGeceCityActor({...options,commonFaceBody:true})})),golgeFactory:factory(loadGolgeCityActor)});
  const city=document.querySelector('#city'),ctx=city.getContext('2d'),sheet=document.createElement('canvas');sheet.width=1536;sheet.height=768;const sc=sheet.getContext('2d');
  let ui=null;const report=[],boutique=[];let orbitCalls=0;
  const snapshot=a=>{const out=[];a.avatar.traverse(o=>out.push([o.uuid,o.visible,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),...(o.morphTargetInfluences||[])]));return JSON.stringify(out);};
  const pause=ms=>new Promise(r=>setTimeout(r,ms));
  const waitFor=async(fn,label='Shop frame',limit=30000)=>{const end=performance.now()+limit;while(performance.now()<end){if(fn())return;await pause(50);}throw Error(label+' timeout: '+(document.querySelector('#kekipFashionShop footer')?.textContent||''));};
  try{
   // Preserve the old renderer's separate orbit contract directly; the current
   // boutique no longer accepts injected drawTurntable/drawAvatar callbacks.
   const canvas=document.createElement('canvas');canvas.width=canvas.height=384;const pctx=canvas.getContext('2d');
   for(const [row,ch] of ['gece','golge'].entries()){
    character=ch;loading=null;
    const frame={character:ch,pose:idlePose(0),yaw:0,x:192,y:300,height:180,cacheKey:'shop-test',animationFrame:{yaw:0,animation:{mode:'idle',time:0,action:null,actionTime:0,gaitPhase:0}},dt:0};
    ctx.clearRect(0,0,384,384);if(renderer.draw(ctx,frame)!==false||renderer.getActorStatus()!=='loading'||ctx.getImageData(0,0,384,384).data.some((v,i)=>i%4===3&&v))throw Error('Old avatar shown before final GLB was ready');
    await waitFor(()=>loading!==null);await loading;await waitFor(()=>ch==='gece'?renderer.stats.geceLoads>0:renderer.stats.golgeLoads>0);
    if(ch==='gece'&&!actor.faceCoreActive)throw Error('Face Core not active');
    ctx.clearRect(0,0,384,384);renderer.draw(ctx,frame);
    const before=snapshot(actor),cityImage=city.toDataURL(),beforeLoads=loads,beforePoses=renderer.stats.poseUpdates,start=performance.now();
    if(!renderer.drawShopPreview(pctx,0,ch))throw Error('First renderer orbit image not ready');
    const openMs=performance.now()-start;
    if(renderer.stats.shopPreviewResolution<512)throw Error('Shop resolution below 512');
    if(!pctx.getImageData(0,0,384,384).data.some((v,i)=>i%4===3&&v>0))throw Error('Empty initial frame');
    const angles=new Set(),times=[];
    for(let i=0;i<8;i++){const t=performance.now();if(!renderer.drawShopPreview(pctx,i*Math.PI/4,ch))throw Error('Orbit failed '+ch+i);orbitCalls++;times.push(performance.now()-t);angles.add(canvas.toDataURL());sc.drawImage(canvas,(i%4)*384,row*384+Math.floor(i/4)*192,384,192);}
    if(angles.size<6)throw Error('Orbit angles not distinct');
    if(loads!==beforeLoads||glContexts.size!==1||renderer.stats.poseUpdates!==beforePoses||snapshot(actor)!==before)throw Error('Renderer orbit mutated gameplay or loaded additional resources');
    ctx.clearRect(0,0,384,384);renderer.draw(ctx,frame);if(city.toDataURL()!==cityImage)throw Error('City raster changed after preview');
    report.push({character:ch,faceCore:actor.faceCoreActive===true,firstRendererFrame:true,noLegacyFlash:true,shopResolution:renderer.stats.shopPreviewResolution,openMs,orbitMedianMs:times.sort((a,b)=>a-b)[4],distinctAngles:angles.size,extraActorLoads:loads-beforeLoads,webglContexts:glContexts.size,posePreserved:true,cityRasterPreserved:true});
   }
   const beforeReturn=loads,start=performance.now();
   character='gece';
   if(!renderer.switchLocalCharacter(character))throw Error('Returning Gece was not retained');
   const frame={character:'gece',pose:idlePose(0),yaw:0,x:192,y:300,height:180,cacheKey:'return-gece',animationFrame:{yaw:0,animation:{mode:'idle',time:0,action:null,actionTime:0,gaitPhase:0}},dt:0};
   ctx.clearRect(0,0,384,384);
   if(!renderer.draw(ctx,frame)||loads!==beforeReturn||renderer.stats.localActorReuses!==1)throw Error('Return switch reloaded actor or displayed an empty frame');
   if(!renderer.drawShopPreview(pctx,0,'gece')||!renderer.stats.shopPreviewFaceCore)throw Error('Returned actor lost new face');
   const returnSwitchMs=performance.now()-start;
   // Actual current shop: separate, account-dressed WebGL preview, asynchronous
   // initial frame, user rotation controls, stable gameplay and resource cleanup.
   const directGLBs=performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.glb')||e.name.includes('.glb?')).length;
   ui=createKekipShopUI({
    getCharacter:()=>character,
    requestOwnership:async ch=>({character:ch,username:'qa',balance:5000,catalog:shopProducts('all',ch).map(p=>({id:p.id,priceKC:100,saleEnabled:true})),faceCatalog:shopProducts('face',ch).map(p=>({id:p.id,priceKC:100,saleEnabled:true})),owned:[],faceOwned:[]}),
    requestFurniture:async()=>({username:'qa',catalog:[],owned:[],saleEnabled:false}),
   });
   const dialog=document.querySelector('#kekipFashionShop'),actual=dialog.querySelector('canvas'),actualCtx=actual.getContext('2d'),stage=dialog.querySelector('.stage');
   const visible=()=>actualCtx.getImageData(0,0,384,384).data.some((v,i)=>i%4===3&&v>0);
   const modelRequests=()=>performance.getEntriesByType('resource').filter(e=>/\/(?:Gece_V73_Uzak|Gece_Natural_50|Golge_GUNCEL_ORTAK_CORE)\.glb(?:\?|$)/.test(e.name)).length;
   for(const ch of ['gece','golge']){
    character=ch;
    const cityBefore=city.toDataURL(),actorBefore=JSON.stringify([...actorsByCharacter].map(([kind,a])=>[kind,snapshot(a)])),cityLoads=loads,cityPoses=renderer.stats.poseUpdates,knownContexts=new Set(glContexts),started=performance.now();
    if(!ui.open('face'))throw Error('Actual shop failed to open '+ch);
    await waitFor(()=>dialog.open&&!stage.classList.contains('loading')&&visible(),'Actual '+ch+' shop preview',60000);
    const firstFrameMs=performance.now()-started,front=actual.toDataURL();
    if(!dialog.querySelector('.tools button')||dialog.querySelector('.tools').textContent.includes('Tekrar yükle'))throw Error('Preview unavailable '+ch);
    // Face-category cards are static, so thumbnail WebGL jobs cannot be
    // mistaken for an interactive actor reload during rotation.
    const beforeRequests=modelRequests();
    actual.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
    if(front===actual.toDataURL())throw Error('Keyboard did not rotate actual shop preview '+ch);
    const turn=dialog.querySelector('.tools button:last-child'),angles=new Set();
    for(let i=0;i<8;i++){turn.click();if(!visible())throw Error('Blank orbit '+ch);angles.add(actual.toDataURL());}
    if(angles.size<6)throw Error('Actual shop 360° orbit not distinct '+ch);
    await pause(100);
    if(modelRequests()!==beforeRequests)throw Error('Rotation reloaded a native model '+ch);
    if(loads!==cityLoads||renderer.stats.poseUpdates!==cityPoses||JSON.stringify([...actorsByCharacter].map(([kind,a])=>[kind,snapshot(a)]))!==actorBefore||city.toDataURL()!==cityBefore)throw Error('Independent boutique modified City actor '+ch);
    const created=[...glContexts].filter(c=>!knownContexts.has(c));
    if(!created.length)throw Error('Independent preview context missing '+ch);
    if(!ui.close())throw Error('Actual shop failed to close '+ch);
    await waitFor(()=>created.every(c=>c.isContextLost()),'Shop preview contexts released',3000);
    if(dialog.open||visible())throw Error('Shop close retained a visible preview '+ch);
    boutique.push({character:ch,firstFrameMs,distinctAngles:angles.size,rotationModelReloads:0,cityPosePreserved:true,releasedContexts:created.length});
   }
   return {report,boutique,loads,orbitCalls,returnSwitchMs,localActorReuses:renderer.stats.localActorReuses,directGLBs,sheet:sheet.toDataURL('image/png').split(',')[1]};
  }finally{ui?.close();renderer.dispose();HTMLCanvasElement.prototype.getContext=original;}
 });
 if(result.directGLBs!==3)throw Error('Unexpected direct renderer GLB requests: '+result.directGLBs);
 // Independent real-asset fishing preparation. The five node tests cover
 // inventory/round logic; this covers actual GLB parsing and reward portraits.
 const orbitGLBRequests=glbRequests.length;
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
 console.log('Shop orbit QA: '+JSON.stringify({report:result.report,boutique:result.boutique,loads:result.loads,returnSwitchMs:result.returnSwitchMs,localActorReuses:result.localActorReuses,glbRequests:orbitGLBRequests}));
}finally{await browser?.close();server.close();}

import {chromium} from 'playwright';
import express from 'express';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('public'),three=resolve('node_modules/three'),out=resolve('gece-qa');
mkdirSync(out,{recursive:true});
// Same-origin production asset paths, with deterministic anonymous QA APIs.
const app=express();
app.use(express.json());
app.post('/api/account/avatar',(_req,res)=>res.json(null));
app.post('/api/account/avatar22-wardrobe',(req,res)=>res.json({character:req.body.character,active:{},slots:[]}));
app.get('/api/city-motion/features',(_req,res)=>res.json({enabled:false,publicCity:false}));
app.use('/api',(_req,res)=>res.status(401).json({error:'QA fixture, no account'}));
app.use('/three',express.static(three));
app.use('/vendor/three/0.170.0',express.static(three));
app.use(express.static(root));
const server=createServer(app);
let browser;
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({...(process.env.CITY_CHROMIUM?{executablePath:process.env.CITY_CHROMIUM}:{}),args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768}});
 const url='http://127.0.0.1:'+server.address().port;
 await page.route(/^https?:\/\//,r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))errors.push(m.text());});
 await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/**',r=>r.fulfill({path:resolve(three,'build',new URL(r.request().url()).pathname.split('/').pop()),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
 await page.route(url+'/gece-test',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script><canvas id="stage" width="960" height="640"></canvas>'}));
 await page.goto(url+'/gece-test');
 const report=await page.evaluate(async()=>{
 const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js');
 const {loadGeceCityActor}=await import('/party-lab/gece-city-v79.mjs');
 const {createAvatar30CityRenderer}=await import('/party-lab/avatar30-city-renderer.mjs');
 const {createCityAvatar30Adapter}=await import('/party-lab/city-avatar-30-adapter.mjs');
 const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
 const renderer=createAvatar30CityRenderer({maxActors:1,geceFactory:({THREE,signal})=>loadGeceCityActor({THREE,signal,loader:new GLTFLoader()})});
 const bridge=createCityAvatar30Adapter(),dt=1/60;
 const draw=(x,y,options={})=>{const frame=bridge.advance({dt,...options});const t=performance.now();if(!renderer.draw(ctx,{character:'gece',pose:frame.pose,yaw:frame.yaw,x,y,height:150,animationFrame:frame,dt}))throw Error('draw failed');return performance.now()-t;};
 try{
 const initial=bridge.advance({dt});
 if(renderer.draw(ctx,{character:'gece',pose:initial.pose,yaw:initial.yaw,x:100,y:200,height:150,animationFrame:initial,dt})!==false)throw Error('Legacy avatar shown during GLB loading');
 if(renderer.getActorStatus()!=='loading'||ctx.getImageData(0,0,960,640).data.some((v,i)=>i%4===3&&v))throw Error('Initial loading frame must be empty');
 const deadline=performance.now()+90000;
 while(!renderer.stats.geceLoads&&!renderer.stats.geceFailures&&performance.now()<deadline)await new Promise(r=>setTimeout(r,50));
 if(renderer.stats.geceLoads!==1)throw Error('GLB did not load: '+JSON.stringify(renderer.stats));
 console.log('GECE_MODEL_READY',Math.round(performance.now()-(deadline-90000))+'ms');
 ctx.clearRect(0,0,960,640);
 const samples=[];
 for(const run of [false,true])for(let d=0;d<8;d++){
 const yaw=d*Math.PI/4;const options={dx:Math.sin(yaw)*.7,dy:Math.cos(yaw)*.2,run};
 const x=120+(d%4)*240,y=155+(Math.floor(d/4)+(run?2:0))*150;
 for(let i=0;i<15;i++)bridge.advance({dt,...options});
 const ms=draw(x,y,options);const rgba=ctx.getImageData(x-70,y-140,140,140).data;
 let count=0;for(let i=3;i<rgba.length;i+=4)if(rgba[i]>0)count++;
 if(count<200)throw Error('blank character '+d);
 samples.push({run,d,ms,count});
 }
 const sheet=canvas.toDataURL('image/png').split(',')[1];
 const frame=bridge.advance({dt}),base={character:'gece',pose:frame.pose,yaw:frame.yaw,x:120,y:200,height:150,animationFrame:frame,dt,cacheKey:'cache-test'};
 const capture=options=>{ctx.clearRect(0,0,960,640);const t=performance.now();if(!renderer.draw(ctx,options))throw Error('cache draw failed');return {ms:performance.now()-t,pixels:ctx.getImageData(0,0,960,640).data};};
 const first=capture(base),before=renderer.stats,cached=[];
 for(let i=0;i<10;i++){const next=capture(base);if(!next.pixels.every((v,j)=>v===first.pixels[j]))throw Error('cached pixels differ');cached.push(next.ms);}
 const after=renderer.stats;
 if(after.hits-before.hits!==10||after.renders!==before.renders)throw Error('cache missed');
 capture({...base,ambient:{night:1}});
 if(renderer.stats.renders!==after.renders+1)throw Error('night cache invalidation failed');
 const uncached=[];for(let i=0;i<5;i++)uncached.push(capture({...base,cacheKey:null}).ms);
 // Capture a deterministic contact sheet of actual blended poses and ambient grades.
 const {loadGeceCityActor:loadTransitionActor}=await import('/party-lab/gece-city-v79.mjs');
 const THREE=await import('/three/build/three.module.js');
 const actor=await loadTransitionActor({THREE,loader:new GLTFLoader()});
 const materialAudit=[];
 actor.model.traverse(o=>{if(!o.isMesh)return;const colors=o.geometry?.getAttribute('color');const sample=[];if(colors){const stride=Math.max(1,Math.floor(colors.count/128));for(let i=0;i<colors.count;i+=stride)sample.push([colors.getX(i),colors.getY(i),colors.getZ(i)]);}
 materialAudit.push({name:o.name,vertices:o.geometry?.getAttribute('position')?.count,normal:!!o.geometry?.getAttribute('normal'),materials:(Array.isArray(o.material)?o.material:[o.material]).map(m=>({name:m.name,type:m.type,color:m.color?.toArray(),vertexColors:m.vertexColors,map:!!m.map})),sample:sample.slice(0,128)});});
 // V104: independent head-only depth-tested mesh attribution renders.
 // Every row uses identical camera and pose, changing only visible facial meshes.
 const diagnostic=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 diagnostic.setSize(320,320);diagnostic.setClearColor(0x24202c,1);
 const scene=new THREE.Scene();
 scene.add(new THREE.AmbientLight(0xffffff,2));
 const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(-2,4,5);scene.add(light);
 const originalModelParent=actor.model.parent;
 scene.add(actor.model);
 actor.model.updateMatrixWorld(true);
 const head=actor.model.getObjectByName('Gece_head_reference');
 if(!head)throw Error('Missing head');
 const bounds=new THREE.Box3().setFromObject(head),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 const span=Math.max(size.x,size.y,size.z)*.65;
 const camera=new THREE.OrthographicCamera(-span,span,span,-span,.01,100);
 const sheetCanvas=document.createElement('canvas');sheetCanvas.width=960;sheetCanvas.height=6*348;
 const dctx=sheetCanvas.getContext('2d');dctx.fillStyle='#24202c';dctx.fillRect(0,0,sheetCanvas.width,sheetCanvas.height);
 const allMeshes=[];actor.model.traverse(o=>{if(o.isMesh)allMeshes.push(o);});
 const original=allMeshes.map(o=>({o,visible:o.visible,material:o.material}));
 const modes=[['baseline',null],['without eyes',/fixed_eye/],['without lids',/_(upper|lower)_lid$/],['without lash backing',/LashBacking/],['head only',/^(?!Gece_head_reference$)/],['mesh identity',null]];
 const debugMaterials=[];
 try{
 for(const [row,[label,hide]] of modes.entries()){
  for(const {o,visible,material} of original){
   o.visible=visible&&!(hide&&hide.test(o.name));o.material=material;
   if(label==='mesh identity'){
    const color=/fixed_eye/.test(o.name)?0x22ee44:/_(upper|lower)_lid$/.test(o.name)?0xff3322:/LashBacking/.test(o.name)?0x3366ff:0x999999;
    const m=new THREE.MeshBasicMaterial({color,side:material.side});debugMaterials.push(m);o.material=m;
   }
  }
  dctx.fillStyle='#ffffff';dctx.font='18px sans-serif';dctx.fillText(label,8,row*348+20);
  for(const [col,yaw] of [0,Math.PI/4,-Math.PI/4].entries()){
   camera.position.copy(center).add(new THREE.Vector3(Math.sin(yaw)*3,.45,Math.cos(yaw)*3));camera.lookAt(center);
   diagnostic.render(scene,camera);dctx.drawImage(diagnostic.domElement,col*320,row*348+28);
  }
 }
 }finally{for(const {o,visible,material} of original){o.visible=visible;o.material=material;}for(const m of debugMaterials)m.dispose();scene.remove(actor.model);originalModelParent.add(actor.model);actor.avatar.updateMatrixWorld(true);diagnostic.dispose();}
 const attribution=sheetCanvas.toDataURL('image/png').split(',')[1];
 // V158: inspect an entire facial clip instead of three hand-picked timestamps.
 // A closed lid may hide the iris, but must not turn the whole eye into black.
 const blinkRenderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 blinkRenderer.setSize(320,320);blinkRenderer.setClearColor(0x24202c,1);
 const blinkScene=new THREE.Scene();blinkScene.add(new THREE.AmbientLight(0xffffff,2));
 const blinkLight=new THREE.DirectionalLight(0xffffff,2);blinkLight.position.set(-2,4,5);blinkScene.add(blinkLight);blinkScene.add(actor.avatar);
 const blinkCamera=new THREE.OrthographicCamera(-1,1,1,-1,.001,100);
 const blinkCanvas=document.createElement('canvas');blinkCanvas.width=320*6;blinkCanvas.height=320*6;
 const blinkCtx=blinkCanvas.getContext('2d',{willReadFrequently:true}),blinkFrames=[];
 const blinkLidAudit=actor.getBlinkLidAudit();
 if(blinkLidAudit.length!==4)throw Error('Missing eyelid layers');
 for(const {mesh} of blinkLidAudit){
  const lid=actor.model.getObjectByName(mesh);
  if(!lid?.material?.isMeshStandardMaterial||!lid.geometry.getAttribute('geceSkinWeight')||lid.geometry.morphAttributes.normal?.length!==lid.geometry.morphAttributes.position?.length||!lid.geometry.morphAttributes.normal?.length)throw Error('Animated lid lighting or normal targets missing: '+mesh);
 }

 // Sample over 12 seconds so a short or long idle facial loop is exercised.
 // The adapter wraps the actual authored clip duration internally.
 try{
  // The GLB's actual facial clip is seven seconds and short blinks are
  // easily missed by evenly spaced snapshots. Read the four authored weights
  // every 1/60s and select each quarter-closure state, including full closure.
  const lid=actor.model.getObjectByName('Gece_L_upper_lid');
  const candidates=[];
  for(let i=0;i<420;i++){
   const t=i/60;actor.update({action:'idle',yaw:0,phase:0,faceTime:t,dt:1/60});
   const w=lid.morphTargetInfluences||[],close=w.reduce((sum,v,k)=>sum+v*(k+1)/4,0);
   candidates.push({t,close});
  }
  const ranked=candidates.filter(x=>x.close>.03);
  if(!ranked.length||Math.max(...ranked.map(x=>x.close))<.9)throw Error('No full authored blink captured');
  const selected=Array.from({length:36},(_,i)=>i<12?candidates[Math.floor(i*419/11)]:ranked.reduce((a,b)=>Math.abs(b.close-(i-12)/23)<Math.abs(a.close-(i-12)/23)?b:a,ranked[0]));
  for(let i=0;i<selected.length;i++){
   const {t:faceTime,close}=selected[i];
   actor.update({action:'idle',yaw:0,phase:0,faceTime,dt:.1});
   actor.frameInspection(blinkCamera,{view:0,region:'head',padding:1.15});
   blinkRenderer.render(blinkScene,blinkCamera);
   const x=(i%6)*320,y=Math.floor(i/6)*320;
   blinkCtx.drawImage(blinkRenderer.domElement,x,y);
   const pixels=blinkCtx.getImageData(x,y,320,320).data;
   let green=0,dark=0,skin=0;
   for(let yy=110;yy<205;yy++)for(let xx=65;xx<255;xx++){
    const k=(yy*320+xx)*4,r=pixels[k],g=pixels[k+1],b=pixels[k+2];
    if(g>r+14&&g>b+10&&g>45)green++;
    if(r<22&&g<22&&b<22)dark++;
    if(r>90&&r>g+8&&r>b+8)skin++;
   }
   if(skin<300)throw Error('Blank or misframed blink image '+faceTime+' / '+skin);
   blinkFrames.push({faceTime,close,green,dark,skin});
   blinkCtx.fillStyle='#fff';blinkCtx.font='15px sans-serif';blinkCtx.fillText(faceTime.toFixed(2)+' s / '+Math.round(close*100)+'%',x+8,y+20);
  }
 }finally{blinkScene.remove(actor.avatar);blinkRenderer.dispose();}
 const blinkSheet=blinkCanvas.toDataURL('image/png').split(',')[1];
 // V162: attribute protruding geometry at actual open, half and closed poses.
 const closureRenderer=new THREE.WebGLRenderer({alpha:false,antialias:true,preserveDrawingBuffer:true});
 closureRenderer.setSize(400,400);closureRenderer.setClearColor(0x24202c,1);
 const closureScene=new THREE.Scene();closureScene.add(new THREE.AmbientLight(0xffffff,2));
 const closureLight=new THREE.DirectionalLight(0xffffff,2);closureLight.position.set(-2,4,5);closureScene.add(closureLight);
 closureScene.add(actor.avatar);
 const closureCamera=new THREE.OrthographicCamera(-1,1,1,-1,.001,100);
 const closureCanvas=document.createElement('canvas');closureCanvas.width=400*3;closureCanvas.height=428*6;
 const cc=closureCanvas.getContext('2d');cc.fillStyle='#24202c';cc.fillRect(0,0,closureCanvas.width,closureCanvas.height);
 const closureModes=[['original',null],['without fixed eyes',/fixed_eye/],['without lash backing',/LashBacking/],['without upper lids',/_upper_lid$/],['without lower lids',/_lower_lid$/],['head only',/^(?!Gece_head_reference$)/]];
 const closureMeshes=[];actor.model.traverse(o=>{if(o.isMesh)closureMeshes.push(o);});
 const closureTimes=[0,.5,1].map(target=>blinkFrames.reduce((a,b)=>Math.abs(b.close-target)<Math.abs(a.close-target)?b:a).faceTime);
 try{
  for(let col=0;col<closureTimes.length;col++){
   actor.update({action:'idle',yaw:0,phase:0,faceTime:closureTimes[col],dt:0});
   actor.frameInspection(closureCamera,{view:0,region:'head',padding:1.1});
   const saved=closureMeshes.map(o=>[o,o.visible]);
   try{
    for(let row=0;row<closureModes.length;row++){
     const [label,hide]=closureModes[row];
     for(const [o,visible] of saved)o.visible=visible&&!(hide&&hide.test(o.name));
     closureRenderer.render(closureScene,closureCamera);
     cc.drawImage(closureRenderer.domElement,col*400,row*428+28);
     cc.fillStyle='#fff';cc.font='16px sans-serif';cc.fillText(label+' / '+closureTimes[col].toFixed(3)+'s',col*400+8,row*428+20);
    }
   }finally{for(const [o,visible] of saved)o.visible=visible;}
  }
 }finally{closureScene.remove(actor.avatar);closureRenderer.dispose();actor.update({action:'idle',yaw:0,phase:0,faceTime:0,dt:0});}
 const closureAttribution=closureCanvas.toDataURL('image/png').split(',')[1];
 // V166: check the actual blink at all eight viewing angles, not merely
 // the default front view. Reuse identical authored closure timestamps.
 const angleRenderer=new THREE.WebGLRenderer({alpha:false,antialias:true,preserveDrawingBuffer:true});
 angleRenderer.setSize(320,320);angleRenderer.setClearColor(0x24202c,1);
 const angleScene=new THREE.Scene();angleScene.add(new THREE.AmbientLight(0xffffff,2));
 const angleLight=new THREE.DirectionalLight(0xffffff,2);angleLight.position.set(-2,4,5);angleScene.add(angleLight);
 angleScene.add(actor.avatar);
 const angleCamera=new THREE.OrthographicCamera(-1,1,1,-1,.001,100);
 const angleCanvas=document.createElement('canvas');angleCanvas.width=320*8;angleCanvas.height=348*5;
 const ac=angleCanvas.getContext('2d');ac.fillStyle='#24202c';ac.fillRect(0,0,angleCanvas.width,angleCanvas.height);
 const angleFrames=[];
 try{
  for(let row=0;row<5;row++){
   const target=row/4;
   const frame=blinkFrames.reduce((a,b)=>Math.abs(b.close-target)<Math.abs(a.close-target)?b:a);
   actor.update({action:'idle',yaw:0,phase:0,faceTime:frame.faceTime,dt:0});
   for(let view=0;view<8;view++){
    actor.frameInspection(angleCamera,{view,region:'head',padding:1.1});
    angleRenderer.render(angleScene,angleCamera);
    ac.drawImage(angleRenderer.domElement,view*320,row*348+28);
    ac.fillStyle='#fff';ac.font='15px sans-serif';ac.fillText(view*45+' deg / '+Math.round(frame.close*100)+'%',view*320+8,row*348+20);
    angleFrames.push({view,closure:frame.close,time:frame.faceTime});
   }
  }
 }finally{angleScene.remove(actor.avatar);angleRenderer.dispose();actor.update({action:'idle',yaw:0,phase:0,faceTime:0,dt:0});}
 const blinkAngles=angleCanvas.toDataURL('image/png').split(',')[1];


 // V111: prove the cosmetic API is reversible, isolated and cache-safe.
 const eyeMeshes=[];actor.model.traverse(o=>{if(o.isMesh&&/^Gece_fixed_eye_[LR]$/.test(o.name))eyeMeshes.push(o);});
 const beforeEyes=eyeMeshes.map(o=>({o,colors:Array.from(o.geometry.getAttribute('color').array),positions:Array.from(o.geometry.getAttribute('position').array),indices:Array.from(o.geometry.index.array)}));
 const opticalAudit=actor.getOpticalAudit();
 if(opticalAudit.length!==2)throw Error('Both optical layers required');
 for(const entry of opticalAudit){
  if(entry.white<10||entry.iris<10||entry.restored<20||entry.groups<2)throw Error('Missing original optical pigment: '+JSON.stringify(entry));
  const mesh=eyeMeshes.find(o=>o.name===entry.mesh);
  if(!Array.isArray(mesh?.material)||mesh.material.length!==2||!mesh.material[0].isMeshBasicMaterial||mesh.material[0].toneMapped||!mesh.material[0].vertexColors||!mesh.material[1].isMeshStandardMaterial)throw Error('Optical/skin material isolation failed: '+entry.mesh);
  const g=mesh.geometry;
  if(g.groups[0].materialIndex!==0||g.groups.slice(1).some(x=>x.materialIndex!==1))throw Error('Optical draw groups not isolated: '+entry.mesh);
 }
 const initialEye=actor.getEyeStyle();
 if(initialEye.irisVertices.length!==2||initialEye.irisVertices.some(n=>n<10))throw Error('Missing iris selection');
 const cosmeticAudit=[];
 for(const style of ['blue','violet','amber','original']){
  actor.setEyeStyle(style);
  let changed=0;
  for(const {o,colors,positions,indices} of beforeEyes){
   const g=o.geometry,c=g.getAttribute('color');
   if(!positions.every((v,i)=>v===g.getAttribute('position').array[i])||!indices.every((v,i)=>v===g.index.array[i]))throw Error('Cosmetic changed topology');
   for(let i=0;i<c.array.length;i++)if(c.array[i]!==colors[i])changed++;
  }
  if(style==='original'?changed!==0:changed===0)throw Error('Cosmetic color change/restoration failed '+style);
  cosmeticAudit.push({style,changed,revision:actor.getEyeStyle().revision});
 }
 const cosmeticBase={...base,cacheKey:'cosmetic-proof'};
 const originalPixels=capture(cosmeticBase).pixels;
 const styleStats=renderer.stats;
 if(!renderer.setEyeStyle('local','blue'))throw Error('Renderer cosmetic API unavailable');
 const bluePixels=capture(cosmeticBase).pixels;
 if(renderer.stats.renders!==styleStats.renders+1)throw Error('Cosmetic cache did not invalidate');
 if(bluePixels.every((v,i)=>v===originalPixels[i]))throw Error('Cosmetic did not change rendered pixels');
 const blueStats=renderer.stats;capture(cosmeticBase);
 if(renderer.stats.hits!==blueStats.hits+1)throw Error('Cosmetic cache did not reuse');
 renderer.setEyeStyle('local','original');capture(cosmeticBase);
 if(renderer.stats.renders!==blueStats.renders+1)throw Error('Reset cache did not invalidate');
 const transitions=[];
 try{
  for(const [from,to] of [['idle','walk'],['walk','run'],['run','idle'],['idle','jump'],['idle','sit'],['seated','stand'],['idle','cast'],['wait','reel']]){
   actor.update({action:from,yaw:0,phase:.3,dt:.1});
   actor.update({action:from,yaw:0,phase:.4,dt:.1});
   const blends=[];
   for(let i=0;i<12;i++){
    const result=actor.update({action:to,yaw:0,phase:i/12,dt:1/60});
    if(!Number.isFinite(result.blend)||result.blend<0||result.blend>1)throw Error('Invalid blend '+from+' '+to);
    if(blends.length&&result.blend<blends.at(-1))throw Error('Nonmonotonic transition');
    blends.push(result.blend);
   }
   if(blends[0]>=1||blends.at(-1)<.999)throw Error('Incomplete transition '+from+' '+to);
   transitions.push({from,to,blends});
  }
 }finally{actor.dispose();}
 ctx.clearRect(0,0,960,640);
 for(const [i,ambient,lighting] of [[0,{night:0},{power:0}],[1,{night:1},{power:0}],[2,{night:1},{power:1,side:1}]]){
  if(!renderer.draw(ctx,{...base,x:160+i*320,y:420,height:260,ambient,lighting,cacheKey:'grade-'+i}))throw Error('Ambient grade draw');
 }
 const grades=canvas.toDataURL('image/png').split(',')[1];
 // V102: actual enlarged front and oblique renders for eye/lid seam diagnosis.
 ctx.clearRect(0,0,960,640);
 for(const [i,yaw] of [0,Math.PI/4,-Math.PI/4].entries()){
  if(!renderer.draw(ctx,{...base,pose:'idle',yaw,animationFrame:{...base.animationFrame,pose:'idle',yaw},x:160+i*320,y:590,height:530,ambient:{night:0},lighting:{power:0},cacheKey:'face-review-'+i}))throw Error('Face review draw '+i);
 }
 const faces=canvas.toDataURL('image/png').split(',')[1];
 

 return {samples,cache:{cached,uncached,hits:after.hits-before.hits},stats:renderer.stats,sheet,grades,faces,attribution,transitions,materialAudit,cosmeticAudit,opticalAudit,blinkFrames,blinkSheet,blinkLidAudit,closureAttribution,blinkAngles,angleFrames};
 }finally{renderer.dispose();}
 });
 writeFileSync(resolve(out,'directions.png'),Buffer.from(report.sheet,'base64'));delete report.sheet;
 writeFileSync(resolve(out,'ambient-grades.png'),Buffer.from(report.grades,'base64'));delete report.grades;
 writeFileSync(resolve(out,'face-review.png'),Buffer.from(report.faces,'base64'));delete report.faces;
 writeFileSync(resolve(out,'face-attribution.png'),Buffer.from(report.attribution,'base64'));delete report.attribution;
 writeFileSync(resolve(out,'eye-animation-sweep.png'),Buffer.from(report.blinkSheet,'base64'));delete report.blinkSheet;
 writeFileSync(resolve(out,'eye-closure-attribution.png'),Buffer.from(report.closureAttribution,'base64'));delete report.closureAttribution;
 writeFileSync(resolve(out,'eye-blink-eight-views.png'),Buffer.from(report.blinkAngles,'base64'));delete report.blinkAngles;
 assert.deepEqual(errors,[]);
 writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));
 // Exercise the real city HTML, not only the isolated renderer.
 await page.route('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?**',r=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:"export {GLTFLoader} from '"+url+"/three/examples/jsm/loaders/GLTFLoader.js';"}));
 // Serve the actual City page and its pinned /vendor/three/0.170.0 import map unchanged.
 // Measure the real cold city startup; do not extrapolate runner FPS to a phone.
 const startupRequests=[];
 const startupRequest=r=>{const u=new URL(r.url());if(u.origin===url)startupRequests.push(u.pathname);};
 page.on('request',startupRequest);
 await page.addInitScript(()=>{
  const tasks=[];window.__cityStartupTasks=tasks;
  if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
   const observer=new PerformanceObserver(list=>{for(const e of list.getEntries())tasks.push({start:e.startTime,duration:e.duration});});
   observer.observe({type:'longtask',buffered:true});
  }
 });
 await page.goto(url+'/party-lab/city.html?gece3d=1&geceqa=1&fishrewards=0&solo=1',{waitUntil:'domcontentloaded',timeout:90000});
 try{
  // A first visible native frame is the release gate, not renderer construction.
  // Allow the bounded recovery path to finish if the software runner is slow.
  await page.waitForFunction(()=>{const s=window.KEKIPCity30Pilot?.stats;return s?.renderer?.geceLoads===1&&s.draws>0&&!s.failed;},null,{timeout:150000});
 }catch(e){const status=await page.evaluate(()=>window.KEKIPCity30Pilot?.stats);throw Error('Native Gece startup failed: '+JSON.stringify(status),{cause:e});}
 const initial=await page.evaluate(()=>window.KEKIPCity30Pilot.stats);
 assert.equal(initial.renderer?.geceLoads,1,JSON.stringify(initial));
 assert.equal(initial.failed,false);
 page.off('request',startupRequest);
 const startup=await page.evaluate(()=>{
  const end=performance.now(),nav=performance.getEntriesByType('navigation')[0],tasks=window.__cityStartupTasks||[];
  const durations=tasks.map(x=>x.duration);
  return {firstActorFrameObservedMs:Math.round(end),domContentLoadedMs:Math.round(nav?.domContentLoadedEventEnd||0),longTasks:tasks.length,maxLongTaskMs:Math.round(Math.max(0,...durations)),blockingMs:Math.round(durations.reduce((sum,n)=>sum+Math.max(0,n-50),0)),calibrationMaxMs:window.KEKIPCity30Pilot.stats.renderer?.calibrationMaxMs??null};
 });
 const oldSpriteRequests=startupRequests.filter(p=>/\/party-lab\/(?:gece(?:-part\d+)?|golge(?:-part\d+)?)\.js$/i.test(p));
 assert.deepEqual(oldSpriteRequests,[],'Modern city requested retired character sheets');
 report.startup={...startup,oldSpriteRequests,modelRequests:startupRequests.filter(p=>p.endsWith('.glb')).length};
 writeFileSync(resolve(out,'city-startup.json'),JSON.stringify(report.startup,null,2));
 console.log('CITY STARTUP '+JSON.stringify(report.startup));
 await page.waitForFunction(()=>typeof window.KEKIPGeceOcclusionQA==='function',null,{timeout:10000});
 const occlusion=await page.evaluate(async()=>{
  const original={x:p.x,y:p.y};
  try{
   // Find a collision-free tile immediately behind a building in projected depth.
   for(const o of W.objects.filter(o=>o.kind==='building')){
    for(const offset of [0.6,1.2,1.8]){
     const x=o.x-o.w/2-offset,y=o.y-o.h/2-offset;
     if(x<1||y<1)continue;
     // Move only through the world's collision-aware movement API.
     p.x=original.x;p.y=original.y;
     W.move(p,x-p.x,y-p.y);
     if(Math.hypot(p.x-x,p.y-y)>.15)continue;
     await new Promise(r=>setTimeout(r,850));
     const faded=window.KEKIPGeceOcclusionQA();
     if(faded.some(([id,alpha])=>id===o.id&&alpha<.5))return {building:o.id,faded,position:{x:p.x,y:p.y},original};
    }
   }
   return {building:null,faded:window.KEKIPGeceOcclusionQA(),original};
  }finally{}
 });
 assert.ok(occlusion.building,'No verified occluded accessible position: '+JSON.stringify(occlusion));
 await page.screenshot({path:resolve(out,'city-occlusion-faded.png')});
 await page.evaluate(origin=>{p.x=origin.x;p.y=origin.y;},occlusion.original);
 await page.waitForFunction(id=>!window.KEKIPGeceOcclusionQA().some(([key,alpha])=>key===id&&alpha<.95),occlusion.building,{timeout:10000});
 await page.screenshot({path:resolve(out,'city-occlusion-restored.png')});
 await page.screenshot({path:resolve(out,'city-idle.png')});
 await page.bringToFront();
 await page.locator('canvas').first().click({position:{x:300,y:250}});
 const start=await page.evaluate(()=>window.KEKIPCity30Pilot.stats.position);
 await page.keyboard.down('ArrowRight');
 try{
  await page.waitForFunction(origin=>{const p=window.KEKIPCity30Pilot.stats.position;return p&&Math.hypot(p.x-origin.x,p.y-origin.y)>.05;},start,{timeout:15000});
 }finally{await page.keyboard.up('ArrowRight');}

 await page.screenshot({path:resolve(out,'city-after-move.png')});
 const final=await page.evaluate(()=>window.KEKIPCity30Pilot.stats);
 assert.equal(final.failed,false);assert.ok(final.draws>initial.draws);
 const distance=Math.hypot(final.position.x-initial.position.x,final.position.y-initial.position.y);
 assert.ok(distance>.05,'Keyboard did not move character');
 const interactions={distance};
 const stats=()=>page.evaluate(()=>window.KEKIPCity30Pilot.stats);
 await page.keyboard.press('Space');
 await page.waitForFunction(()=>window.KEKIPCity30Pilot.stats.action==='jump',null,{timeout:5000});
 await page.screenshot({path:resolve(out,'city-jump.png')});
 await page.waitForFunction(()=>window.KEKIPCity30Pilot.stats.action===null,null,{timeout:15000});
 interactions.jump=true;
 for(const [kind,expected] of [['sit','seated'],['fish','wait']]){
  assert.equal(await page.evaluate(k=>window.KEKIPGeceQA.approach(k),kind),true,'No valid interaction approach: '+kind);
  await page.locator('#act').waitFor({state:'visible'});
  await page.waitForFunction(k=>document.querySelector('#act').textContent===(k==='sit'?'Otur':'Balık tut'),kind,{timeout:10000});
  await page.locator('#act').click();
  try{await page.waitForFunction(k=>window.KEKIPCity30Pilot.stats.action===k,expected,{timeout:45000,polling:100});}catch(e){const diagnostic=await stats();await page.screenshot({path:resolve(out,'city-'+kind+'-failure.png')});throw Error('Interaction '+kind+' expected '+expected+'; actual '+JSON.stringify(diagnostic),{cause:e});}
  const during=await stats();
  assert.equal(during.activity,kind);assert.equal(during.failed,false);assert.equal(during.renderer.geceFailures,0);
  await page.screenshot({path:resolve(out,'city-'+kind+'.png')});
  await page.locator('#act').click();
  await page.waitForFunction(()=>window.KEKIPCity30Pilot.stats.activity===null&&window.KEKIPCity30Pilot.stats.action===null,null,{timeout:20000});
  interactions[kind]={action:during.action,position:during.position};
 }
 // This standalone static-server test uses the explicit old interaction mode;
 // persistent fishing is exercised by the dedicated server/client regression tests.
 // Remote actor lifecycle smoke: real renderer and separate actors, no simulated claim of network transport.
 const remote=await page.evaluate(async()=>{
 const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js');
 const {loadGeceCityActor}=await import('/party-lab/gece-city-v79.mjs');
 const {createAvatar30CityRenderer}=await import('/party-lab/avatar30-city-renderer.mjs');
 const {idlePose}=await import('/party-lab/avatar30-motion.mjs');
 const renderer=createAvatar30CityRenderer({maxActors:3,geceFactory:({THREE,signal})=>loadGeceCityActor({THREE,signal,loader:new GLTFLoader()})});
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=320;const ctx=canvas.getContext('2d');
 try{
 const draw=(id,x,mode,yaw)=>renderer.draw(ctx,{id,character:'gece',pose:idlePose(0),yaw,x,y:240,height:100,dt:1/30,animationFrame:{yaw,animation:{mode,action:null,time:1,actionTime:0,gaitPhase:.25,jumpVariant:null}}});
 if(draw('local',100,'idle',0)!==false||renderer.getActorStatus()!=='loading')throw Error('Initial actor must not flash an old model');
 renderer.prepareGece('remote-a');renderer.prepareGece('remote-b');
 const deadline=performance.now()+60000;
 while(renderer.stats.geceLoads<3&&!renderer.stats.geceFailures&&performance.now()<deadline)await new Promise(r=>setTimeout(r,50));
 if(renderer.stats.geceLoads!==3)throw Error('remote loading '+JSON.stringify(renderer.stats));
 ctx.clearRect(0,0,640,320);
 for(const [id,x,mode,yaw] of [['local',100,'idle',0],['remote-a',320,'walk',Math.PI/4],['remote-b',540,'run',Math.PI]])if(!draw(id,x,mode,yaw))throw Error('actor draw '+id);
 const counts=[100,320,540].map(x=>{const data=ctx.getImageData(x-70,100,140,140).data;let n=0;for(let i=3;i<data.length;i+=4)if(data[i])n++;return n;});
 if(counts.some(n=>n<200))throw Error('blank remote');
 const before=renderer.actorCount;renderer.remove('remote-a');renderer.remove('remote-b');const after=renderer.actorCount;
 if(before!==3||after!==1)throw Error('remote cleanup');
 return {counts,before,after,stats:renderer.stats};
 }finally{renderer.dispose();}
 });
 report.city={initial,final,errors,interactions,remote,occlusion};
 // V122: exercise the actual inspection page, not a duplicate renderer.
 await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/**',r=>r.fulfill({path:resolve(three,'examples/jsm',new URL(r.request().url()).pathname.split('/examples/jsm/')[1]),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
 const inspectionErrors=[];
 page.on('pageerror',e=>inspectionErrors.push(String(e)));
 await page.goto(url+'/party-lab/gece-inspection.html',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('V121'),null,{timeout:60000});
 const captures=[];
 for(const region of ['head','body']){
  await page.selectOption('#region',region);
  for(let view=0;view<8;view++){
   await page.locator('#views button').nth(view).click();
   await page.waitForFunction(({view,region})=>document.querySelector('#status').textContent.includes(view*45+'° · '+region),{view,region});
   const file='inspection-'+region+'-'+view*45+'.png';
   await page.locator('#stage canvas').screenshot({path:resolve(out,file)});
   captures.push(file);
  }
 }
 // V126: compare eye depth at fixed pose and lighting, then verify exact rollback.
 await page.selectOption('#region','head');
 await page.selectOption('#action','idle');
 await page.locator('#play').uncheck();
 await page.locator('#phase').fill('0.25');
 const depthCaptures=[];
 for(const view of [0,1,2,6,7]){
  await page.locator('#views button').nth(view).click();
  await page.waitForFunction(v=>document.querySelector('#status').textContent.includes(v*45+'° · head'),view);
  let baseline;
  for(const depth of [0,.25,.5,.75,1,0]){
   await page.locator('#eye-depth').fill(String(depth));
   await page.waitForFunction(d=>document.querySelector('#depth-value').textContent===Math.round(d*100)+'%',depth);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const png=await page.locator('#stage canvas').screenshot();
   if(depth===0&&baseline){assert.ok(png.equals(baseline),'Eye depth rollback differs at '+view*45+' degrees');continue;}
   if(depth===0)baseline=png;
   const file='eye-depth-'+view*45+'deg-'+Math.round(depth*100)+'.png';
   writeFileSync(resolve(out,file),png);
   depthCaptures.push({view:view*45,depth,file,changed:!png.equals(baseline)});
  }
 }
 assert.ok(depthCaptures.some(x=>x.depth===1&&x.changed),'Eye depth adjustment produced no visible change');
 report.eyeDepth={captures:depthCaptures,rollback:true};
 // V130: compare integrated orbital anatomy at multiple angles and facial times.
 const orbitalCaptures=[];
 await page.locator('#orbital-shape').waitFor({state:'visible'});
 assert.ok(await page.locator('#orbital-shape').isEnabled(),'Orbital geometry unavailable');
 for(const faceTime of [0,.5,1,2]){
  await page.locator('#face-time').fill(String(faceTime));
  for(const view of [0,1,2,6,7]){
   await page.locator('#views button').nth(view).click();
   await page.waitForFunction(v=>document.querySelector('#status').textContent.includes(v*45+'° · head'),view);
   let baseline;
   for(const amount of [0,.5,1,0]){
    await page.locator('#orbital-shape').fill(String(amount));
    await page.waitForFunction(a=>document.querySelector('#orbital-value').textContent===Math.round(a*100)+'%',amount);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const png=await page.locator('#stage canvas').screenshot();
    if(amount===0&&baseline){assert.ok(png.equals(baseline),'Orbital rollback differs at '+view*45+' degrees / '+faceTime);continue;}
    if(amount===0)baseline=png;
    const file='orbital-'+view*45+'deg-t'+faceTime+'-'+Math.round(amount*100)+'.png';
    writeFileSync(resolve(out,file),png);
    orbitalCaptures.push({view:view*45,faceTime,amount,file,changed:!png.equals(baseline)});
   }
  }
 }
 assert.ok(orbitalCaptures.some(x=>x.amount===1&&x.changed),'Orbital adjustment produced no visible change');
 report.orbital={captures:orbitalCaptures,rollback:true};
 await page.locator('#face-time').fill('0');
 // V136: compare broad, corner and cheek anatomy at identical camera/pose.
 const profileCaptures=[];
 const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const shot=()=>page.locator('#stage canvas').screenshot();
 for(const faceTime of [0,1]){
  await page.locator('#face-time').fill(String(faceTime));
  for(const view of [0,1,2,6,7]){
   await page.locator('#views button').nth(view).click();
   await page.waitForFunction(v=>document.querySelector('#status').textContent.includes(v*45+'° · head'),view);
   await page.locator('#orbital-shape').fill('0');await settle();
   const baseline=await shot();
   const baselineFile='profile-baseline-'+view*45+'deg-t'+faceTime+'.png';
   writeFileSync(resolve(out,baselineFile),baseline);
   profileCaptures.push({profile:'baseline',view:view*45,faceTime,file:baselineFile,changed:false});
   for(const profile of ['broad','corner','cheek','rounded']){
    await page.selectOption('#orbital-profile',profile);
    await page.locator('#orbital-shape').fill('1');await settle();
    const png=await shot(),file='profile-'+profile+'-'+view*45+'deg-t'+faceTime+'.png';
    writeFileSync(resolve(out,file),png);
    profileCaptures.push({profile,view:view*45,faceTime,file,changed:!png.equals(baseline)});
    await page.locator('#orbital-shape').fill('0');await settle();
    assert.ok((await shot()).equals(baseline),'Profile rollback differs: '+profile+' / '+view+' / '+faceTime);
   }
  }
 }
 for(const profile of ['corner','cheek','rounded'])assert.ok(profileCaptures.some(x=>x.profile===profile&&x.changed),'No visible change: '+profile);
 report.orbitalProfiles={captures:profileCaptures,rollback:true};
 // V141: actual eye-collar topology A/B and exact pixel rollback.
 const topologyCaptures=[];
 assert.ok(await page.locator('#collar-topology').isEnabled(),'Collar control unavailable');
 const topologyStats=await page.locator('#collar-stats').textContent();
 for(const faceTime of [0,1]){
  await page.locator('#face-time').fill(String(faceTime));
  for(const view of [0,1,2,6,7]){
   await page.locator('#views button').nth(view).click();
   await page.waitForFunction(v=>document.querySelector('#status').textContent.includes(v*45+'° · head'),view);
   await page.locator('#collar-topology').uncheck();await settle();
   const baseline=await shot();
   await page.locator('#collar-topology').check();await settle();
   const candidate=await shot();
   const prefix='collar-'+view*45+'deg-t'+faceTime;
   writeFileSync(resolve(out,prefix+'-original.png'),baseline);
   writeFileSync(resolve(out,prefix+'-new.png'),candidate);
   await page.locator('#collar-topology').uncheck();await settle();
   assert.ok((await shot()).equals(baseline),'Collar rollback differs at '+prefix);
   topologyCaptures.push({view:view*45,faceTime,original:prefix+'-original.png',candidate:prefix+'-new.png',changed:!candidate.equals(baseline)});
  }
 }
 report.collarTopology={stats:topologyStats,captures:topologyCaptures,rollback:true,visibleChange:topologyCaptures.some(x=>x.changed)};

 await page.selectOption('#orbital-profile','broad');
 await page.locator('#face-time').fill('0');


 // Completion package: verify all eight actual motion headings, not camera angles.
 await page.selectOption('#region','body');
 const movementCaptures=[];
 for(const action of ['walk','run','jump','seated','idle','wave']){
  await page.selectOption('#action',action);
  for(let heading=0;heading<8;heading++){
   await page.selectOption('#motion-yaw',String(heading));
   await page.locator('#phase').fill('0.35');
   await settle();
   const file='motion-'+action+'-'+heading*45+'.png';
   writeFileSync(resolve(out,file),await shot());
   movementCaptures.push({action,heading:heading*45,file});
  }
 }
 report.motionInspection={captures:movementCaptures};
 await page.selectOption('#motion-yaw','0');
 await page.selectOption('#region','body');
 await page.selectOption('#lighting','night');
 await page.selectOption('#action','run');
 await page.locator('#phase').fill('0.5');
 await page.selectOption('#appearance','amethyst');
 await page.waitForTimeout(150);
 await page.locator('#stage canvas').screenshot({path:resolve(out,'inspection-night-run.png')});
 await page.setViewportSize({width:390,height:844});
 await page.waitForTimeout(200);
 assert.ok(await page.locator('#stage canvas').isVisible());
 await page.screenshot({path:resolve(out,'inspection-mobile.png'),fullPage:true});
 assert.deepEqual(inspectionErrors,[]);
 report.inspection={captures,inspectionErrors,mobile:true};

 writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
}catch(e){writeFileSync(resolve(out,'error.txt'),String(e.stack||e));throw e;}
finally{await browser?.close();server.close();}

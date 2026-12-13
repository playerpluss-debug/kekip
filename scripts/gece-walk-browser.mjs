import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('public'),three=resolve('node_modules/three'),out=resolve('gece-walk-qa');
mkdirSync(out,{recursive:true});
const server=createServer((req,res)=>{try{
 const u=new URL(req.url,'http://localhost'),file=resolve(root,'.'+u.pathname);
 if(!file.startsWith(root+sep))throw Error('path');
 res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.glb':'model/gltf-binary'})[extname(file)]||'application/octet-stream');
 res.end(readFileSync(file));
}catch{res.writeHead(404);res.end();}});
let browser;
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1000,height:760}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text()))errors.push(m.text());});
 await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',r=>{const name=new URL(r.request().url()).pathname.split('three@0.170.0/')[1];return r.fulfill({path:resolve(three,name),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});});
 await page.goto('http://127.0.0.1:'+server.address().port+'/party-lab/gece-mixamo-walk.html');
 await page.waitForFunction(()=>!document.querySelector('#audit').disabled||document.querySelector('#status').textContent.includes('hatası'),null,{timeout:60000});
 assert.ok(await page.locator('#audit').isEnabled(),await page.locator('#status').textContent());
 await page.locator('#audit').click();
 assert.match(await page.locator('#status').textContent(),/33 evre kontrolü geçti/);
 const corrected=await page.evaluate(()=>window.KEKIPGeceWalkAudit);
 assert.equal(corrected.samples,33);assert.ok(corrected.maxGroundError<=.002);assert.equal(corrected.headings.length,8);assert.ok(corrected.headings.every(h=>h.maxGroundError<=.002));assert.ok(Number.isFinite(corrected.estimatedModelSpeed));
 await page.selectOption('#ground','off');await page.locator('#audit').click();
 assert.match(await page.locator('#status').textContent(),/33 evre kontrolü geçti/);
 const raw=await page.evaluate(()=>window.KEKIPGeceWalkAudit);
 assert.equal(raw.samples,33);
 const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 await page.selectOption('#ground','on');
 for(const mode of ['walk','mixamo']){
  await page.selectOption('#mode',mode);
  for(const view of [0,2,4,6]){
   await page.selectOption('#view',String(view));
   for(const phase of ['0','0.25','0.5','0.75']){
    await page.locator('#phase').fill(phase);await settle();
    await page.locator('#stage canvas').screenshot({path:resolve(out,mode+'-'+view*45+'-'+phase+'.png')});
   }
  }
 }
 await page.selectOption('#view','0');await page.selectOption('#mode','mixamo');
 for(let heading=0;heading<8;heading++){
  await page.selectOption('#heading',String(heading));await page.locator('#phase').fill('0.25');await settle();
  await page.locator('#stage canvas').screenshot({path:resolve(out,'heading-'+heading*45+'.png')});
 }
 const city=await page.evaluate(async()=>{
  const T=await import('three'),{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {loadGeceCityActor}=await import('/party-lab/gece-city-v79.mjs');
  const {createGeceCityWalking}=await import('/party-lab/gece-city-walking.mjs');
  const {createAvatar30CityRenderer}=await import('/party-lab/avatar30-city-renderer.mjs');
  const {createCityAvatar30Adapter}=await import('/party-lab/city-avatar-30-adapter.mjs');
  const canvas=document.createElement('canvas');canvas.width=400;canvas.height=400;const ctx=canvas.getContext('2d');
  const renderer=createAvatar30CityRenderer({maxActors:1,geceFactory:({THREE,signal})=>loadGeceCityActor({THREE,signal,loader:new GLTFLoader()}),geceWalkingFactory:createGeceCityWalking});
  const clock=createCityAvatar30Adapter({height:76});
  let tick=0;function draw(opts={}){const frame=clock.advance({dx:0,dy:0,dt:1/60,...opts});if(!renderer.draw(ctx,{character:'gece',pose:frame.pose,animationFrame:frame,yaw:frame.yaw,x:200,y:200,height:120,dt:1/60,cacheKey:tick++}))throw Error('City draw failed');return frame;}
  try{
   const initial=clock.advance({dt:1/60});
   if(renderer.draw(ctx,{character:'gece',pose:initial.pose,animationFrame:initial,yaw:initial.yaw,x:200,y:200,height:120,dt:1/60})!==false)throw Error('Unexpected placeholder during native loading');
   const deadline=performance.now()+90000;
   while(!renderer.stats.geceLoads&&!renderer.stats.geceFailures&&performance.now()<deadline){await new Promise(r=>setTimeout(r,50));}
   if(renderer.stats.geceLoads!==1)throw Error('Gece city model did not load '+JSON.stringify(renderer.stats));
   draw();const profile=renderer.getWalkingProfile('local','gece');if(!profile)throw Error('Missing calibrated city walking profile');
   clock.setWalkingProfile(profile);
   // Explicitly choose projected movement speed below the adapter's 2x cap.
   const samples=[];for(let i=0;i<12;i++){const f=draw({dx:0,dy:.12});samples.push(f.mixamoWalking);}
   const walking=renderer.stats.geceMixamoFrames;if(walking<2)throw Error('Gece walking not rendered '+JSON.stringify(samples));
   draw();if(renderer.stats.geceMixamoFrames!==walking)throw Error('Walking did not stop');
   for(let i=0;i<4;i++)draw({dx:0,dy:.3,run:true});
   if(renderer.stats.geceMixamoFrames!==walking)throw Error('Walking leaked into run');
   clock.jump();draw({dx:0,dy:.12});if(renderer.stats.geceMixamoFrames!==walking)throw Error('Walking leaked into jump');
   if(renderer.stats.geceMixamoFailures)throw Error('Walking fallback triggered');
   return {profile,walking,stats:renderer.stats};
  }finally{renderer.dispose();}
 });
 assert.deepEqual(errors,[]);
 writeFileSync(resolve(out,'report.json'),JSON.stringify({corrected,raw,city,errors},null,2));
 console.log(JSON.stringify({corrected:{...corrected,gait:undefined},raw:{...raw,gait:undefined},city}));
}catch(e){writeFileSync(resolve(out,'error.txt'),String(e.stack||e));throw e;}
finally{await browser?.close();server.close();}

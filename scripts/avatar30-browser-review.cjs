'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('public'),out=path.resolve('avatar30-qa');
fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+url.pathname);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':/\.m?js$/.test(file)?'text/javascript':'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{let browser;const errors=[],report={};
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/**',async route=>{
 const filename=new URL(route.request().url()).pathname.split('/').pop();
 const file=path.resolve('node_modules/three/build',filename);
 if(!fs.existsSync(file))return route.abort();
 await route.fulfill({path:file,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});
 });
 async function reviewEquipment(prefix){
  await page.locator('#carry').click();
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(()=>window.KEKIPAvatar30.motion.activity),'carry');
  const grip=await page.evaluate(()=>{const r=window.KEKIPAvatar30;return {fingers:r.bones.filter(b=>/_finger_|_thumb$/.test(b.name)).length,distances:r.measureCarryGrip()};});
  assert.equal(grip.fingers,18);assert.ok(grip.distances&&Object.values(grip.distances).every(Number.isFinite));
  await page.locator('#stage').screenshot({path:path.join(out,prefix+'-carry.png')});
  await page.locator('#stop-activity').click();
  await page.locator('#fish').click();
  await page.waitForFunction(()=>window.KEKIPAvatar30.handSockets.right.getObjectByName('preview-cast'));
  assert.deepEqual(await page.evaluate(()=>window.KEKIPAvatar30.inspectFishingLine()),{points:25,finite:true});
  await page.locator('#stage').screenshot({path:path.join(out,prefix+'-fishing.png')});
  await page.waitForFunction(()=>window.KEKIPAvatar30.motion.activity==='wait');
  await page.locator('#reel').click();
  await page.waitForFunction(()=>window.KEKIPAvatar30.motion.activity==='wait');
  await page.locator('#stop-activity').click();
  assert.equal(await page.evaluate(()=>window.KEKIPAvatar30.handSockets.right.children.length),0);
  assert.equal(await page.evaluate(()=>window.KEKIPAvatar30.inspectFishingLine()),null);
 }
 async function reviewFootLock(prefix){
  const samples=[];
  for(const enabled of [false,true]){
   await page.evaluate(v=>window.KEKIPAvatar30.setFootLock(v),enabled);
   for(const mode of ['walk','run']){
    await page.locator('[data-motion="'+mode+'"]').click();
    for(let i=0;i<8;i++){
     await page.locator('#views button').nth(i).click();
     await page.waitForTimeout(450);
     const sample=await page.evaluate(()=>{const r=window.KEKIPAvatar30;return {finite:r.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),unscaled:r.bones.every(b=>b.scale.toArray().every(v=>Math.abs(v-1)<1e-6)),targetError:r.footLockError};});
     assert.ok(sample.finite&&sample.unscaled);assert.ok(Number.isFinite(sample.targetError));
     samples.push({enabled,mode,direction:i,...sample});
     if(i===1||i===5)await page.locator('#stage').screenshot({path:path.join(out,prefix+'-ik-'+enabled+'-'+mode+'-'+i+'.png')});
    }
   }
  }
  await page.evaluate(()=>window.KEKIPAvatar30.setFootLock(true));
  return samples;
 }
 await page.goto('http://127.0.0.1:'+server.address().port+'/party-lab/avatar30.html');
 await page.waitForFunction(()=>!!window.KEKIPAvatar30,{},{timeout:30000});
 await page.waitForTimeout(700);
 // P160: exercise the raster cache before the lengthy animation screenshot suite.
 // Keep these exact-pixel comparisons independent of the later visual review.
 report.rasterSmoke=await page.evaluate(async()=>{
  const {createAvatar30CityRenderer}=await import('/party-lab/avatar30-city-renderer.mjs');
  const {idlePose}=await import('/party-lab/avatar30-motion.mjs');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=320;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const renderer=createAvatar30CityRenderer({resolution:256,maxActors:2});
  const capture=(options)=>{
   ctx.clearRect(0,0,320,320);
   const started=performance.now();
   const ok=renderer.draw(ctx,options),ms=performance.now()-started;
   if(!ok)throw Error('P160 renderer draw failed');
   return {pixels:ctx.getImageData(0,0,320,320).data,ms};
  };
  const diff=(a,b)=>{
   let pixels=0,max=0,alpha=0;
   for(let i=0;i<a.length;i+=4){
    let changed=false;
    for(let j=0;j<4;j++){const d=Math.abs(a[i+j]-b[i+j]);if(d){changed=true;max=Math.max(max,d);if(j===3)alpha++;}}
    if(changed)pixels++;
   }
   return {pixels,max,alpha};
  };
  const results=[];
  try{
   for(const character of ['golge','gece']){
    const base={id:character,character,pose:idlePose(0),yaw:Math.PI/4,x:160,y:240,height:108,cacheKey:'p160-idle'};
    const first=capture(base),before=renderer.stats;
    const repeated=capture(base),after=renderer.stats;
    const rainy=capture({...base,weather:{rain:1},wetGround:true,lighting:{power:.8,side:1}});
    const restored=capture(base);
    capture({...base,height:190,ambient:{night:1}});
    const resized=capture(base);
    const direct=capture({...base,cacheKey:null});
    const samples={cachedRepeat:diff(first.pixels,repeated.pixels),weatherChange:diff(first.pixels,rainy.pixels),dryRestore:diff(first.pixels,restored.pixels),resizeRestore:diff(first.pixels,resized.pixels),directRepeat:diff(first.pixels,direct.pixels)};
    const timings={cached:[],uncached:[]};
    capture(base);
    for(let i=0;i<5;i++)timings.cached.push(capture(base).ms);
    for(let i=0;i<5;i++)timings.uncached.push(capture({...base,cacheKey:null}).ms);
    const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
    results.push({character,samples,cacheHit:after.hits===before.hits+1&&after.renders===before.renders,medianDrawMs:{cached:median(timings.cached),uncached:median(timings.uncached)}});
   }
   return {results,stats:renderer.stats};
  }finally{renderer.dispose();}
 });
 console.log('RASTER SMOKE '+JSON.stringify(report.rasterSmoke));
 for(const r of report.rasterSmoke.results){
  assert.ok(r.cacheHit,r.character+' raster cache hit');
  assert.ok(r.samples.weatherChange.pixels>0,r.character+' weather response');
  for(const key of ['cachedRepeat','dryRestore','resizeRestore','directRepeat']){
   assert.equal(r.samples[key].pixels,0,r.character+' '+key+' '+JSON.stringify(r.samples[key]));
  }
 }
 report.rig=await page.evaluate(()=>{const r=window.KEKIPAvatar30;return {bones:r.bones.length,unique:new Set(r.bones.map(b=>b.name)).size,finite:r.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),canvas:!!document.querySelector('canvas')};});
 assert.equal(report.rig.bones,36);assert.equal(report.rig.unique,36);assert.ok(report.rig.finite&&report.rig.canvas);
 report.deformation=await page.evaluate(()=>window.KEKIPAvatar30.auditDeformation());
 assert.ok(report.deformation.surfaces>10&&report.deformation.headSurfaces>0);
 for(const [name,r] of Object.entries(report.deformation.results)){
  assert.equal(r.samples,25);assert.ok(r.finite,name+' finite vertices');
  assert.ok(r.maxScaleError<1e-6,name+' bone scaling');
  assert.ok(r.maxHeadError<1e-5,name+' head shape');
  assert.ok(r.maxWeightError<1e-5,name+' normalized weights');
  assert.ok(Number.isFinite(r.maxEdgeRatio),name+' edge deformation');
 }
 console.log('DEFORMATION '+JSON.stringify(report.deformation));
 for(let i=0;i<8;i++){await page.locator('#views button').nth(i).click();await page.waitForTimeout(450);await page.locator('#stage').screenshot({path:path.join(out,'direction-'+i+'.png')});}
 for(const mode of ['idle','walk','run']){await page.locator('[data-motion="'+mode+'"]').click();await page.waitForFunction(expected=>window.KEKIPAvatar30.motion.mode===expected,mode,{timeout:15000});await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>window.KEKIPAvatar30.motion.mode),mode);await page.locator('#stage').screenshot({path:path.join(out,mode+'.png')});}
 await page.locator('#jump').click();await page.waitForFunction(()=>window.KEKIPAvatar30.motion.pose.phase==='air');await page.locator('#stage').screenshot({path:path.join(out,'jump.png')});await page.waitForFunction(()=>window.KEKIPAvatar30.motion.action===null);
 await page.keyboard.down('KeyW');await page.keyboard.down('KeyD');await page.keyboard.down('Shift');await page.waitForFunction(()=>window.KEKIPAvatar30.motion.mode==='run');await page.keyboard.up('Shift');await page.keyboard.up('KeyW');await page.keyboard.up('KeyD');await page.waitForFunction(()=>window.KEKIPAvatar30.motion.mode==='idle');
 report.golgeFootLock=await reviewFootLock('golge');
 await reviewEquipment('golge');
 // Verify the independently shaped Gece model using the same rig and motion contract.
 await page.goto('http://127.0.0.1:'+server.address().port+'/party-lab/avatar30.html?character=gece');
 await page.waitForFunction(()=>window.KEKIPAvatar30?.character==='gece');
 report.gece=await page.evaluate(()=>{const r=window.KEKIPAvatar30;return {character:r.character,bones:r.bones.length,shoulderWidth:r.joints.right.shoulder.position.x-r.joints.left.shoulder.position.x,deformation:r.auditDeformation()};});
 assert.equal(report.gece.bones,36);assert.ok(report.gece.shoulderWidth<.45);
 // P158: test the actual new Gece geometry and blink morphs, not just pose math.
 report.geceGeometry=await page.evaluate(async()=>{
  const {createAvatar30Rig}=await import('/party-lab/avatar30-rig.mjs');
  const {idlePose}=await import('/party-lab/avatar30-motion.mjs');
  const rig=createAvatar30Rig('gece');
  try{
   const morphs=[],surfaces=[];
   rig.avatar.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal');
    const finite=a=>!a||a.array.every(Number.isFinite);
    surfaces.push({vertices:p.count,finite:finite(p)&&finite(n)&&finite(g.getAttribute('color')),indexValid:!g.index||g.index.array.every(i=>i>=0&&i<p.count)});
    if(o.morphTargetInfluences?.length)morphs.push(o);
   });
   const sample=t=>{
    rig.applyPose({...idlePose(0),faceTime:t});rig.avatar.updateMatrixWorld(true);
    return {influences:morphs.map(m=>m.morphTargetInfluences[0]),headScale:rig.head.getWorldScale(rig.head.scale.clone()).toArray(),finite:rig.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite))};
   };
   const open=sample(0),closed=sample(4.17),reopen=sample(4.35);
   const morphValid=morphs.every(m=>{
    const g=m.geometry,p=g.getAttribute('position'),target=g.morphAttributes.position[0];
    return target.count===p.count&&target.array.every(Number.isFinite);
   });
   // Measure maximum real vertex displacement in mesh-local units, accounting
   // for each dynamic facial mesh's authored scale.
   let maxBlinkDisplacement=0;
   for(const m of morphs){
    const p=m.geometry.getAttribute('position'),q=m.geometry.morphAttributes.position[0];
    for(let i=0;i<p.count;i++)maxBlinkDisplacement=Math.max(maxBlinkDisplacement,Math.hypot((q.getX(i)-p.getX(i))*m.scale.x,(q.getY(i)-p.getY(i))*m.scale.y,(q.getZ(i)-p.getZ(i))*m.scale.z));
   }
   return {surfaceCount:surfaces.length,vertexCount:surfaces.reduce((a,v)=>a+v.vertices,0),allFinite:surfaces.every(v=>v.finite&&v.indexValid),morphCount:morphs.length,morphValid,maxBlinkDisplacement,open,closed,reopen};
  }finally{rig.dispose();}
 });
 const g=report.geceGeometry;
 assert.ok(g.surfaceCount>10&&g.vertexCount>1000&&g.allFinite);
 assert.ok(g.morphCount>=4&&g.morphValid&&g.maxBlinkDisplacement>0);
 assert.ok(g.open.influences.every(v=>Math.abs(v)<1e-6));
 assert.ok(g.closed.influences.every(v=>v>.99));
 assert.ok(g.reopen.influences.every(v=>Math.abs(v)<1e-6));
 for(const sample of [g.open,g.closed,g.reopen]){
  assert.ok(sample.finite&&sample.headScale.every(v=>Math.abs(v-1)<1e-6));
 }
 console.log('GECE GEOMETRY '+JSON.stringify(g));

 for(const [name,r] of Object.entries(report.gece.deformation.results)){
  assert.equal(r.samples,25);assert.ok(r.finite,name);assert.ok(r.maxScaleError<1e-6);assert.ok(r.maxHeadError<1e-5);assert.ok(r.maxWeightError<1e-5);assert.ok(Number.isFinite(r.maxEdgeRatio));
 }
 for(let i=0;i<8;i++){await page.locator('#views button').nth(i).click();await page.waitForTimeout(450);await page.locator('#stage').screenshot({path:path.join(out,'gece-direction-'+i+'.png')});}
 for(const mode of ['idle','walk','run']){await page.locator('[data-motion="'+mode+'"]').click();await page.waitForFunction(expected=>window.KEKIPAvatar30.motion.mode===expected,mode,{timeout:15000});await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>window.KEKIPAvatar30.motion.mode),mode);await page.locator('#stage').screenshot({path:path.join(out,'gece-'+mode+'.png')});}
 await page.locator('#jump').click();await page.waitForFunction(()=>window.KEKIPAvatar30.motion.pose.phase==='air');await page.locator('#stage').screenshot({path:path.join(out,'gece-jump.png')});await page.waitForFunction(()=>window.KEKIPAvatar30.motion.action===null);
 report.geceFootLock=await reviewFootLock('gece');
 await reviewEquipment('gece');
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(300);await page.screenshot({path:path.join(out,'mobile.png'),fullPage:true});
 // Independent city renderer: both models, transparent pixels, foot anchor and resource lifecycle.
 report.cityRenderer=await page.evaluate(async()=>{
  const {createAvatar30CityRenderer}=await import('/party-lab/avatar30-city-renderer.mjs');
  const {idlePose,walkPose}=await import('/party-lab/avatar30-motion.mjs');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=320;
  const ctx=canvas.getContext('2d'),renderer=createAvatar30CityRenderer({resolution:256,maxActors:2}),samples=[];
  const sheets={};
  try{
   for(const character of ['golge','gece'])for(let direction=0;direction<8;direction++){
    ctx.clearRect(0,0,320,320);
    const ok=renderer.draw(ctx,{id:character,character,pose:direction%2?walkPose(.2):idlePose(0),yaw:direction*Math.PI/4,x:160,y:240,height:108});
    const pixels=ctx.getImageData(0,0,320,320).data;let count=0,left=320,right=0,top=320,bottom=0;
    for(let y=0;y<320;y++)for(let x=0;x<320;x++)if(pixels[(y*320+x)*4+3]>32){count++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
    samples.push({character,direction,ok,count,left,right,top,bottom,cornerAlpha:pixels[3]});
    if(!sheets[character]){const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=640;sheets[character]=sheet;}
    const sheet=sheets[character],sc=sheet.getContext('2d'),sx=(direction%4)*320,sy=Math.floor(direction/4)*320;
    sc.fillStyle='#30263e';sc.fillRect(sx,sy,320,320);sc.drawImage(canvas,sx,sy);
    sc.fillStyle='#ffffff';sc.font='14px sans-serif';sc.fillText(['front','front-right','right','back-right','back','back-left','left','front-left'][direction],sx+12,sy+22);

   }
   // P115: comparable idle poses at identical scale in every direction, plus a close-up.
   const portraits={};
   const directions=['front','front-right','right','back-right','back','back-left','left','front-left'];
   for(const character of ['golge','gece']){
    const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=640;
    const sc=sheet.getContext('2d');
    for(let direction=0;direction<8;direction++){
     ctx.clearRect(0,0,320,320);
     if(!renderer.draw(ctx,{id:character,character,pose:idlePose(0),yaw:direction*Math.PI/4,x:160,y:266,height:190}))throw Error('P115 portrait draw');
     const sx=direction%4*320,sy=Math.floor(direction/4)*320;
     sc.fillStyle='#30263e';sc.fillRect(sx,sy,320,320);sc.drawImage(canvas,sx,sy);
     sc.fillStyle='#ffffff';sc.font='15px sans-serif';sc.fillText(directions[direction],sx+12,sy+24);
    }
    portraits[character]=sheet.toDataURL('image/png').split(',')[1];
   }
   const options={id:'gece',character:'gece',pose:idlePose(0),yaw:0,x:160,y:240,height:108,cacheKey:'environment'};
   const capture=extra=>{ctx.clearRect(0,0,320,320);if(!renderer.draw(ctx,{...options,...extra}))throw Error('environment draw failed');return ctx.getImageData(0,0,320,320).data;};
   const dry=capture({}),initial=renderer.stats.renders;
   const repeated=capture({}),cached=renderer.stats.renders===initial;
   const rainy=capture({weather:{rain:1},wetGround:true,lighting:{power:.8,side:1}});
   const changed=rainy.some((v,i)=>v!==dry[i]);
   const restored=capture({}),restoredDry=restored.every((v,i)=>v===dry[i]);
   // P123 diagnostics: isolate readback, cache, wet materials, lamp, and resize.
   const diff=(a,b)=>{let pixels=0,max=0,sum=0,alpha=0;for(let i=0;i<a.length;i+=4){let changed=false;for(let j=0;j<4;j++){const d=Math.abs(a[i+j]-b[i+j]);max=Math.max(max,d);sum+=d;if(d)changed=true;if(j===3&&d)alpha++;}if(changed)pixels++;}return {pixels,max,mean:sum/a.length,alpha};};
   const fresh=()=>capture({cacheKey:null});
   const stableA=fresh(),stableB=fresh();
   capture({cacheKey:null,weather:{rain:1}});
   const afterWet=fresh();
   capture({cacheKey:null,lighting:{power:.8,side:1}});
   const afterLamp=fresh();
   capture({cacheKey:null,height:190});
   const afterResize=fresh();
   const diagnostics={original:diff(dry,restored),cachedRepeat:diff(dry,repeated),uncachedRepeat:diff(stableA,stableB),wetOnly:diff(stableB,afterWet),lampOnly:diff(afterWet,afterLamp),resizeOnly:diff(afterLamp,afterResize),cachedVsDirect:diff(restored,stableA),stats:renderer.stats};
   const before=renderer.actorCount;renderer.remove('golge');return {samples,portraits,before,after:renderer.actorCount,diagnostics,environment:{cached,changed,restoredDry},sheets:Object.fromEntries(Object.entries(sheets).map(([name,canvas])=>[name,canvas.toDataURL('image/png').split(',')[1]]))};
  }finally{renderer.dispose();}
 });
 for(const [name,data] of Object.entries(report.cityRenderer.sheets))fs.writeFileSync(path.join(out,'premium-city-'+name+'-8-directions.png'),Buffer.from(data,'base64'));
 delete report.cityRenderer.sheets;
 for(const [name,data] of Object.entries(report.cityRenderer.portraits))fs.writeFileSync(path.join(out,'premium-p115-'+name+'-portrait-directions.png'),Buffer.from(data,'base64'));
 delete report.cityRenderer.portraits;
 assert.deepEqual(report.cityRenderer.environment,{cached:true,changed:true,restoredDry:true});
 assert.equal(report.cityRenderer.before,2);assert.equal(report.cityRenderer.after,1);
 for(const sample of report.cityRenderer.samples){assert.ok(sample.ok&&sample.count>200,JSON.stringify(sample));assert.equal(sample.cornerAlpha,0);assert.ok(sample.left>0&&sample.right<319&&sample.top>0&&sample.bottom<319);assert.ok(Math.abs(sample.bottom-240)<30,JSON.stringify(sample));}
 assert.deepEqual(errors,[]);report.passed=true;
 }catch(e){report.error=String(e.stack||e);process.exitCode=1;}finally{report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(browser)await browser.close();server.close();}
})();

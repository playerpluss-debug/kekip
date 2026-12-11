'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('public'),out=path.resolve('avatar-motion-qa');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':/\.m?js$/.test(file)?'text/javascript':'application/octet-stream');fs.createReadStream(file).pipe(res);});
(async()=>{let browser;const errors=[];let samples=0;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1200,height:800},deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',async route=>{const file=path.resolve('node_modules/three',new URL(route.request().url()).pathname.split('/three@0.170.0/')[1]);if(!fs.existsSync(file))return route.abort();await route.fulfill({path:file,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});});
 await page.goto('http://127.0.0.1:'+server.address().port+'/party-lab/avatar-motion-compare.html');
 await page.waitForFunction(()=>!!window.KEKIPMotionCompare,{},{timeout:45000});
 const rest=await page.evaluate(()=>{const a=window.KEKIPMotionCompare;a.setPhase(0);return a.audit();});
 assert.equal(rest.length,2);assert.equal(rest[0].character,'gece');assert.equal(rest[0].revision,null);assert.equal(rest[1].character,'golge');assert.equal(rest[1].revision,'golge-v4');
 for(const mode of ['idle','walk','run','jump']){
  for(let view=0;view<8;view++){
   const frames=await page.evaluate(({mode,view})=>{const a=window.KEKIPMotionCompare;a.setMode(mode);a.setView(view);return [0,.125,.25,.375,.5,.625,.75,.875,1].map(p=>{a.setPhase(p);return a.audit();});},{mode,view});
   for(const pair of frames){assert.equal(pair.length,2);for(let i=0;i<2;i++){assert.equal(pair[i].bones.length,rest[i].bones.length);for(let j=0;j<pair[i].bones.length;j++){const b=pair[i].bones[j],r=rest[i].bones[j];assert.equal(b.name,r.name);assert.deepEqual(b.scale,r.scale);assert.ok(b.quaternion.every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...b.quaternion)-1)<1e-5);}}samples++;}
   await page.evaluate(()=>window.KEKIPMotionCompare.setPhase(.375));await page.locator('main').screenshot({path:path.join(out,mode+'-'+view+'.png')});
  }
 }
 // Exercise the parsed-source retargeter with a synthetic mirrored humanoid.
 // The fixture is deliberately not a copy of the user's licensed FBX asset.
 const mixamo=await page.evaluate(async()=>{
  const T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  const {createAvatar30Rig}=await import('/party-lab/avatar30-rig.mjs?v=golge4');
  const {createMixamoSource}=await import('/party-lab/avatar30-mixamo.mjs');
  const source=new T.Group(),add=(name,parent,x,y,z)=>{const b=new T.Bone();b.name='mixamorig'+name;b.position.set(x,y,z);parent.add(b);return b;};
  const hips=add('Hips',source,0,100,0),spine=add('Spine',hips,0,10,0),spine1=add('Spine1',spine,0,10,0),spine2=add('Spine2',spine1,0,10,0),neck=add('Neck',spine2,0,8,0),head=add('Head',neck,0,8,0);add('HeadTop_End',head,0,10,0);
  const tracks=[];
  for(const [side,sign] of [['Left',1],['Right',-1]]){
   const arm=add(side+'Arm',spine2,sign*15,0,0),elbow=add(side+'ForeArm',arm,sign*25,0,0),hand=add(side+'Hand',elbow,sign*20,0,0);add(side+'HandMiddle1',hand,sign*6,0,0);
   const leg=add(side+'UpLeg',hips,sign*9,-5,0),knee=add(side+'Leg',leg,0,-44,0),foot=add(side+'Foot',knee,0,-44,0);add(side+'ToeBase',foot,0,-4,12);
   for(const [bone,amplitude] of [[leg,.35*sign],[knee,.24],[arm,.15*sign]]){
    const values=[0,amplitude,0,-amplitude,0].flatMap(a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a).toArray());
    tracks.push(new T.QuaternionKeyframeTrack(bone.name+'.quaternion',[0,.25,.5,.75,1],values));
   }
  }
  source.animations=[new T.AnimationClip('synthetic-walk',1,tracks)];
  const rigs=[createAvatar30Rig('gece'),createAvatar30Rig('golge',{golgeHeadV1:true})];
  let retarget;
  try{
   const rest=rigs.map(r=>r.bones.map(b=>b.scale.toArray()));
   const ankle=r=>Math.min(...r.bones.filter(b=>/_foot$/.test(b.name)).map(b=>b.getWorldPosition(new T.Vector3()).y));
   const floors=rigs.map(r=>{r.avatar.updateMatrixWorld(true);return ankle(r);});
   retarget=createMixamoSource(source,rigs);
   const frames=[];
   for(let i=0;i<=30;i++){retarget.sample(i/30);frames.push(rigs.map((r,j)=>({scales:r.bones.every((b,k)=>b.scale.toArray().every((v,a)=>v===rest[j][k][a])),finite:r.bones.every(b=>b.quaternion.toArray().every(Number.isFinite)),floorError:Math.abs(ankle(r)-floors[j]),hip:r.bones.find(b=>b.name==='left_hip').quaternion.toArray()})));}
   return {frames,duration:retarget.duration,missing:retarget.missing};
  }finally{retarget?.dispose();rigs.forEach(r=>r.dispose());}
 });
 assert.equal(mixamo.duration,1);assert.deepEqual(mixamo.missing,[]);assert.equal(mixamo.frames.length,31);
 for(const pair of mixamo.frames)for(const f of pair){assert.ok(f.scales&&f.finite);assert.ok(f.floorError<1e-5);}
 for(let i=0;i<2;i++){assert.notDeepEqual(mixamo.frames[0][i].hip,mixamo.frames[7][i].hip);assert.deepEqual(mixamo.frames[0][i].hip,mixamo.frames[30][i].hip);}
 // Compare forward stance slip at the same calibrated constant travel speed.
 const slipComparison=await page.evaluate(async()=>{
  const {createAvatar30Rig}=await import('/party-lab/avatar30-rig.mjs?v=golge4');
  const {createEmbeddedWalking}=await import('/party-lab/avatar30-mixamo.mjs');
  const T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  const results=[];
  for(const character of ['gece','golge']){
   const rig=createAvatar30Rig(character,{golgeHeadV1:character==='golge'});
   let raw,corrected;
   try{
    rig.applyPose({joints:{},root:[0,0,0]});
    raw=createEmbeddedWalking([rig],{slipCorrection:false});
    rig.applyPose({joints:{},root:[0,0,0]});
    corrected=createEmbeddedWalking([rig]);
    const profile=corrected.gaitProfiles[0],speed=profile.modelSpeed;
    function measure(clip){
     const n=124,dt=clip.duration/n,frames=[];
     for(let i=0;i<=n;i++){
      clip.sample(i*dt);
      const h=rig.soleSupportHeights();
      frames.push({h:[h.left,h.right],z:['left','right'].map(side=>rig.bones.find(b=>b.name===side+'_foot').getWorldPosition(new T.Vector3()).z)});
     }
     let sum=0,weight=0;
     for(let i=0;i<n;i++){
      const a=frames[i],b=frames[i+1],h=a.h.map((v,j)=>(v+b.h[j])*.5),low=Math.min(...h);
      for(let j=0;j<2;j++){const w=clip.contactWeights((i+.5)*dt)[j],v=(b.z[j]-a.z[j])/dt+speed;sum+=w*v*v;weight+=w;}
     }
     return Math.sqrt(sum/weight);
    }
    const rawRms=measure(raw),correctedRms=measure(corrected);
    const pose=()=>rig.bones.map(b=>rig.avatar.worldToLocal(b.getWorldPosition(new T.Vector3())).toArray());
    let maxDirectionError=0;
    for(const phase of [0,.25,.5,.75]){
     rig.avatar.rotation.y=0;rig.avatar.position.set(0,0,0);corrected.sample(phase*corrected.duration);
     const reference=pose();
     for(let direction=0;direction<8;direction++){
      rig.avatar.rotation.y=direction*Math.PI/4;rig.avatar.position.set(2,.4,-3);corrected.sample(phase*corrected.duration);
      const current=pose();
      for(let j=0;j<reference.length;j++)maxDirectionError=Math.max(maxDirectionError,Math.hypot(...reference[j].map((v,k)=>v-current[j][k])));
     }
    }
    results.push({character,speed,correctionRange:profile.correctionRange,rawRms,correctedRms,maxDirectionError});
   }finally{raw?.dispose();corrected?.dispose();rig.dispose();}
  }
  return results;
 });
 fs.writeFileSync(path.join(out,'walking-slip-comparison.json'),JSON.stringify(slipComparison,null,2));
 for(const result of slipComparison){
  assert.ok(Number.isFinite(result.speed)&&result.speed>0&&result.speed<3,JSON.stringify(result));
  assert.ok(result.correctionRange<=.111,JSON.stringify(result));
  assert.ok(Number.isFinite(result.correctedRms)&&result.correctedRms<=result.rawRms+1e-5,JSON.stringify(result));
  assert.ok(Number.isFinite(result.maxDirectionError)&&result.maxDirectionError<1e-4,JSON.stringify(result));
 }
 // Exercise the embedded Walking clip through the same UI used by players.
 await page.locator('#builtin').click();
 await page.waitForFunction(()=>document.querySelector('#mode').value==='mixamo',{},{timeout:30000});
 await page.evaluate(()=>window.KEKIPMotionCompare.setPhase(0));
 const walkingFrames=await page.evaluate(()=>{
  const a=window.KEKIPMotionCompare;
  return Array.from({length:63},(_,i)=>{a.setPhase(i/62);return a.audit();});
 });
 for(const pair of walkingFrames){
  assert.equal(pair.length,2);
  for(let i=0;i<2;i++){
   assert.equal(pair[i].revision,rest[i].revision);
   assert.equal(pair[i].bones.length,rest[i].bones.length);
   for(let j=0;j<pair[i].bones.length;j++){
    const b=pair[i].bones[j],ref=rest[i].bones[j];
    assert.equal(b.name,ref.name);
    assert.deepEqual(b.scale,ref.scale);
    assert.ok(b.quaternion.every(Number.isFinite));
    assert.ok(Math.abs(Math.hypot(...b.quaternion)-1)<1e-5);
   }
  }
 }
 for(let i=0;i<2;i++){
  const hip=f=>f[i].bones.find(b=>b.name==='left_hip').quaternion;
  assert.ok(walkingFrames.some(f=>Math.abs(hip(f).reduce((s,v,k)=>s+v*hip(walkingFrames[0])[k],0))<.999));
  for(let j=0;j<rest[i].bones.length;j++){
   const a=walkingFrames[0][i].bones[j].quaternion,b=walkingFrames.at(-1)[i].bones[j].quaternion;
   assert.ok(Math.abs(Math.abs(a.reduce((s,v,k)=>s+v*b[k],0))-1)<1e-5);
  }
 }
 // Measure the actual near-seam sample, not only phase=1 which wraps to 0.
 const nearSeam=await page.evaluate(()=>{const a=window.KEKIPMotionCompare;a.setPhase(1-1e-5);return a.audit();});
 const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 const walkingDiagnostics=rest.map((r,i)=>{
  const samples=walkingFrames.map(f=>f[i]),first=samples[0],foot=(frame,side)=>frame.bones.find(b=>b.name===side+'_foot').worldPosition;
  const lowest=samples.map(f=>Math.min(foot(f,'left')[1],foot(f,'right')[1]));
  const seamAngles=first.bones.map((b,j)=>2*Math.acos(Math.min(1,Math.abs(b.quaternion.reduce((sum,v,k)=>sum+v*nearSeam[i].bones[j].quaternion[k],0)))));
  const feet=Object.fromEntries(['left','right'].map(side=>{
   const p=samples.map(f=>foot(f,side));
   // Local ankle motion in an in-place clip is expected; actual world
   // sliding also depends on the city movement speed and contact phase.
   return [side,{verticalRange:Math.max(...p.map(v=>v[1]))-Math.min(...p.map(v=>v[1])),forwardRange:Math.max(...p.map(v=>v[2]))-Math.min(...p.map(v=>v[2])),lateralRange:Math.max(...p.map(v=>v[0]))-Math.min(...p.map(v=>v[0])),nearSeamDistance:distance(p[0],foot(nearSeam[i],side))}];
  }));
  const result={character:r.character,lowestAnkleRange:Math.max(...lowest)-Math.min(...lowest),rootVerticalRange:Math.max(...samples.map(f=>f.rootPosition[1]))-Math.min(...samples.map(f=>f.rootPosition[1])),maxNearSeamAngleRad:Math.max(...seamAngles),feet};
  assert.ok(samples.every(f=>f.rootPosition.every(Number.isFinite)&&f.bones.every(b=>b.worldPosition.every(Number.isFinite))));
  const sole=samples.map(f=>f.soleGroundY);
  assert.ok(sole.every(Number.isFinite));
  result.lowestSoleRange=Math.max(...sole)-Math.min(...sole);
  assert.ok(result.lowestSoleRange<1e-4);
  return result;
 });
 fs.writeFileSync(path.join(out,'walking-diagnostics.json'),JSON.stringify(walkingDiagnostics,null,2));
 for(let view=0;view<8;view++){
  for(const phase of [0,.25,.5,.75]){
   await page.evaluate(({view,phase})=>{const a=window.KEKIPMotionCompare;a.setView(view);a.setPhase(phase);},{view,phase});
   await page.locator('main').screenshot({path:path.join(out,'mixamo-walking-'+view+'-'+Math.round(phase*100)+'.png')});
  }
 }
 // Exercise the actual city adapter + renderer path on an isolated canvas.
 const cityPilot=await page.evaluate(async()=>{
  const {createCityAvatar30Adapter}=await import('/party-lab/city-avatar-30-adapter.mjs');
  const {createAvatar30CityRenderer}=await import('/party-lab/avatar30-city-renderer.mjs');
  const {createEmbeddedWalking}=await import('/party-lab/avatar30-mixamo.mjs');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d'),view=createAvatar30CityRenderer({resolution:128,maxActors:1,walkingFactory:createEmbeddedWalking});
  const bridge=createCityAvatar30Adapter({height:76});
  let key=0;
  function draw(f,character='golge'){return view.draw(ctx,{character,pose:{...f.pose,faceTime:key/30},yaw:f.yaw,x:128,y:190,height:76,cacheKey:++key,animationFrame:f,dt:1/30});}
  try{
   const initial=draw(bridge.advance({dt:1/30}));
   const profile=view.getWalkingProfile();
   if(!profile||!bridge.setWalkingProfile(profile))return {initial,profile,stats:view.stats};
   const dx=profile.modelSpeed*(1/30)*76/1.75;
   const first=bridge.advance({dt:1/30,dx}),firstDraw=draw(first);
   const second=bridge.advance({dt:1/30,dx}),secondDraw=draw(second);
   const expected=dx*1.75/76/(profile.modelSpeed*profile.duration);
   const phaseError=Math.abs(((second.mixamoWalking.phase-first.mixamoWalking.phase+1)%1)-expected);
   const walkingFrames=view.stats.mixamoFrames;
   const stopped=bridge.advance({dt:1/30});draw(stopped);
   const running=bridge.advance({dt:1/30,dx,run:true});draw(running);
   bridge.jump();const jumping=bridge.advance({dt:1/30,dx});draw(jumping);
   const activityFrames=view.stats.mixamoFrames;
   bridge.reset();bridge.setWalkingProfile(null);
   const geceDraw=draw(bridge.advance({dt:1/30}),'gece');
   return {initial,profile,firstDraw,secondDraw,phaseError,walkingFrames,activityFrames,stopped:stopped.mixamoWalking.active,running:running.mixamoWalking.active,jumping:jumping.mixamoWalking.active,geceDraw,geceProfile:view.getWalkingProfile(),stats:view.stats};
  }finally{view.dispose();}
 });
 fs.writeFileSync(path.join(out,'walking-city-pilot.json'),JSON.stringify(cityPilot,null,2));
 assert.ok(cityPilot.initial&&cityPilot.firstDraw&&cityPilot.secondDraw,JSON.stringify(cityPilot));
 assert.ok(cityPilot.phaseError<1e-6&&cityPilot.walkingFrames===2,JSON.stringify(cityPilot));
 assert.equal(cityPilot.activityFrames,cityPilot.walkingFrames);
 assert.equal(cityPilot.stopped,false);assert.equal(cityPilot.running,false);assert.equal(cityPilot.jumping,false);
 assert.ok(cityPilot.geceDraw);assert.equal(cityPilot.geceProfile,null);assert.equal(cityPilot.stats.mixamoFailures,0);
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>window.KEKIPMotionCompare.setPhase(.5));await page.waitForFunction(()=>[...document.querySelectorAll('canvas')].every(c=>Math.abs(c.width-c.clientWidth)<2));
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({samples,views:8,modes:4,mixamoSyntheticSamples:31,embeddedWalkingSamples:63,embeddedWalkingScreenshots:32,unchangedBoneScale:true,errors},null,2));console.log('Motion comparison: '+samples+' synchronized samples');
 }catch(e){console.error(e);process.exitCode=1;fs.writeFileSync(path.join(out,'errors.json'),JSON.stringify({errors,error:String(e),samples},null,2));}finally{await browser?.close();server.close();}})();

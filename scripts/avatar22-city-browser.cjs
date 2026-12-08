'use strict';
// Real city HTML, world, renderer and keyboard events; local HTTP only.
// Mock account API, not a live account. Legacy sprite requests intentionally fail:
// the opt-in base model should remain independently playable.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const express=require('express');
const path=require('node:path');
const fs=require('node:fs/promises');
(async()=>{
 const out=path.resolve('avatar22-qa');await fs.mkdir(out,{recursive:true});
 const app=express();app.use(express.json());
 let activeLook={};
 app.post('/api/account/avatar',(_req,res)=>res.json({}));
 app.post('/api/account/avatar22-wardrobe',(req,res)=>res.json({username:'QA',character:req.body.character,active:req.body.character==='gece'?activeLook:{},slots:[]}));
 const looks={gece:{},golge:{}},outfits={gece:[],golge:[]};
 app.post('/api/account/avatar22-save',(req,res)=>{const {character,selection}=req.body;looks[character]=selection;res.json({username:'QA',character,active:looks[character],slots:outfits[character]});});
 app.post('/api/account/avatar22-slot-save',(req,res)=>{const {character,slot,name,selection}=req.body;outfits[character]=outfits[character].filter(r=>r.slot!==slot);outfits[character].push({slot,name,selection});res.json({username:'QA',character,active:looks[character],slots:outfits[character]});});
 app.post('/api/account/avatar22-slot-equip',(req,res)=>{const {character,slot}=req.body;looks[character]=outfits[character].find(r=>r.slot===slot).selection;res.json({username:'QA',character,active:looks[character],slots:outfits[character]});});
 app.post('/api/account/avatar22-slot-delete',(req,res)=>{const {character,slot}=req.body;outfits[character]=outfits[character].filter(r=>r.slot!==slot);res.json({username:'QA',character,active:looks[character],slots:outfits[character]});});
 app.get('/api/city-motion/features',(_req,res)=>res.json({enabled:false}));
 app.use(express.static(path.resolve(__dirname,'../public')));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});
  await page.route(/\/party-lab\/(gece(?:-part\d+)?|golge(?:-part\d+)?)\.js(?:\?|$)/,r=>r.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/party-lab/city.html?avatar22=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.draw?.name==='renderFrame'&&typeof city22State!=='undefined'&&city22State!==null&&!city22Failed,{},{timeout:30000});
  // Capture the actual production renderer in every direction and motion phase.
  const frames=await page.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=480;
   const ctx=canvas.getContext('2d'),out=[];
   for(const character of ['gece','golge'])for(const mode of ['idle','walk','run']){
    ctx.fillStyle='#282333';ctx.fillRect(0,0,1280,480);
    for(let row=0;row<4;row++)for(let col=0;col<8;col++){
     const dir=KEKIPAvatarCore.directions[col],phase=row/4,x=80+160*col,y=110+120*row;
     ctx.fillStyle='#d6cde0';ctx.font='12px sans-serif';ctx.textAlign='center';
     ctx.fillText(dir+' / '+phase.toFixed(2),x,y+8);
     KEKIPBaseAvatar.render(ctx,{character,dir,mode,phase,height:100,x,y:y-8});
    }
    out.push({name:character+'-'+mode,data:canvas.toDataURL('image/png').split(',')[1]});
   }
   return out;
  });
  assert.equal(frames.length,6);
  for(const frame of frames)await fs.writeFile(path.join(out,'motion-review-'+frame.name+'.png'),Buffer.from(frame.data,'base64'));
  console.log('AVATAR VISUAL REVIEW: 192 rendered samples across both characters, eight directions, three modes and four phases');
  // Physical room transition is independent from shop commerce.
  const initialSpawn=await page.evaluate(()=>({x:p.x,y:p.y}));
  const origin=await page.evaluate(()=>({...W.objects.find(o=>o.action==='shop').entry}));
  const outsideZoom=await page.evaluate(()=>zoomFactor);
  await page.evaluate(()=>{const door=W.objects.find(o=>o.action==='shop');if(!door?.entry)throw Error('Shop entrance missing');Object.assign(p,door.entry);});
  await page.waitForFunction(()=>W.nearby(p)?.action==='shop'&&!document.getElementById('act')?.disabled);
  await page.keyboard.press('e');
  await page.waitForFunction(()=>W.sceneId==='shop-interior'&&p.x===8&&p.y===12);
  const room=await page.evaluate(()=>({center:W.free(8,7),fixture:W.free(3,5),outside:W.free(-1,7),count:W.objects.length}));
  assert.deepEqual(room,{center:true,fixture:false,outside:false,count:11});
  await page.waitForFunction(()=>window.ShopRaster22?.hits>3);
  const rasterBefore=await page.evaluate(()=>({builds:ShopRaster22.builds,hits:ShopRaster22.hits}));
  await page.evaluate(()=>Object.assign(p,{x:8,y:8}));
  await page.waitForFunction(n=>ShopRaster22.hits>n+5,rasterBefore.hits);
  assert.equal(await page.evaluate(()=>ShopRaster22.builds),rasterBefore.builds);
  console.log('SHOP STATIC RASTER REUSE PASS');
  await page.waitForFunction(()=>window.ShopFixtureRaster22?.hits>10);
  const fixtureStats=await page.evaluate(()=>({builds:ShopFixtureRaster22.builds,hits:ShopFixtureRaster22.hits,count:ShopFixtureRaster22.items.size}));
  assert.equal(fixtureStats.count,7);
  await page.waitForFunction(n=>ShopFixtureRaster22.hits>n+14,fixtureStats.hits);
  assert.equal(await page.evaluate(()=>ShopFixtureRaster22.builds),fixtureStats.builds);
  console.log('SHOP FIXTURE RASTER REUSE PASS',JSON.stringify(fixtureStats));
  // Measure warm drawing time only, not a claim about FPS on end-user hardware.
  const measureShop=async label=>{
   await page.evaluate(()=>ShopPerf22.reset());
   await page.waitForFunction(()=>ShopPerf22.count>=60);
   const result=await page.evaluate(()=>ShopPerf22.report());
   assert.ok(result.frames>=60&&Number.isFinite(result.mean)&&Number.isFinite(result.p95));
   console.log('SHOP DRAW BENCHMARK '+label,JSON.stringify(result));
  };
  await measureShop('desktop-idle');
  const desktopView=page.viewportSize();
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>width===390&&Number.isFinite(zoom)&&zoom>0);
  await page.evaluate(()=>changeZoom(.15));
  assert.equal(await page.evaluate(()=>shopZoomFactor),1.15);
  assert.equal(await page.evaluate(()=>zoomFactor),outsideZoom);
  await measureShop('mobile-idle');
  await page.screenshot({path:path.join(out,'shop-interior-mobile.png')});
  await page.setViewportSize(desktopView);
  await page.waitForFunction(w=>width===w,desktopView.width);
  await page.evaluate(()=>changeZoom(-.15));
  await page.screenshot({path:path.join(out,'shop-interior-pilot.png')});
  await page.evaluate(()=>{Object.assign(p,{x:4.2,y:5});});
  await page.waitForFunction(()=>!act.hidden&&act.textContent==='İncele');
  await page.locator('#act').click();
  await page.waitForFunction(()=>activity?.shopStation==='display'&&city22State?.resting);
  await page.locator('#act').click();
  await page.waitForFunction(()=>!activity);
  await page.evaluate(()=>{Object.assign(p,{x:3,y:11.9});});
  await page.waitForFunction(()=>!act.hidden&&act.textContent==='Otur');
  await page.locator('#act').click();
  await page.waitForFunction(()=>city22State?.seated&&city22State.seatMix===1);
  await page.locator('#act').click();
  await page.waitForFunction(()=>!activity);
  await page.evaluate(()=>Object.assign(p,{x:4.5,y:10}));
  await page.waitForFunction(()=>!act.hidden&&act.textContent==='İncele');
  await page.locator('#act').click();
  await page.waitForFunction(()=>window.ShopCurtain22?.get('shop-fitting-left')>.95);
  await page.locator('#act').click();
  await page.waitForFunction(()=>window.ShopCurtain22?.get('shop-fitting-left')<.05);
  await page.evaluate(()=>Object.assign(p,{x:4.6,y:1}));
  await page.waitForFunction(()=>!act.hidden&&act.textContent==='İncele');
  await page.locator('#act').click();
  await page.waitForFunction(()=>activity?.shopStation==='mirror');
  await page.screenshot({path:path.join(out,'shop-mirror-preview.png')});
  await page.locator('#act').click();
  console.log('SHOP STATION PASS');
  await page.evaluate(()=>CityRegions1601.requestShopExit());
  await page.waitForFunction(o=>W.sceneId==='city'&&p.x===o.x&&p.y===o.y,origin);
  assert.equal(await page.evaluate(()=>zoomFactor),outsideZoom);
  console.log('SHOP CAMERA AND INTERIOR TRANSITION PASS');

  console.log('PREMIUM CITY RENDERER ACTIVE',await page.evaluate(()=>window.draw.name));
  // Compare the old full-skeleton contact calculation against the new lightweight path.
  // Warm up both paths and alternate measurements to reduce JIT/order bias.
  const contactBenchmark=await page.evaluate(()=>{
   const core=KEKIPAvatarCore,N=12000,phases=Array.from({length:N},(_,i)=>(i%128)/128);
   const full=()=>{let sum=0;for(const phase of phases){const r=core.rig('front-right','run',phase,140,{walk:.2,run:.8});sum+=r.worldJoints.leftFoot.z+r.worldJoints.rightHip.y;}return sum;};
   const light=()=>{let sum=0;for(const phase of phases){const r=core.contactGeometry(phase,.2,.8,140);sum+=r.left.foot.z+r.right.hip.y;}return sum;};
   full();light();const samples={full:[],light:[]};let delta=0;
   for(let i=0;i<5;i++){const values={};for(const name of i%2?['light','full']:['full','light']){const t=performance.now();values[name]=(name==='full'?full:light)();samples[name].push(performance.now()-t);}delta=Math.max(delta,Math.abs(values.full-values.light));}
   const median=a=>a.sort((a,b)=>a-b)[2];
   return {iterations:N,fullMs:median(samples.full),lightMs:median(samples.light),delta};
  });
  assert.ok(contactBenchmark.delta<1e-8);
  console.log('CITY CONTACT BENCHMARK',JSON.stringify(contactBenchmark));
  activeLook={hair:'g22-hair-test'};
  await page.evaluate(()=>{const c=new BroadcastChannel('kekip-avatar22-wardrobe');c.postMessage({type:'active-look-changed'});c.close();});
  await page.waitForFunction(()=>city22Looks.gece.hair==='g22-hair-test',null,{timeout:10000});
  activeLook={};
  await page.evaluate(()=>{const c=new BroadcastChannel('kekip-avatar22-wardrobe');c.postMessage({type:'active-look-changed'});c.close();});
  await page.waitForFunction(()=>!city22Looks.gece.hair,null,{timeout:10000});
  console.log('CITY WARDROBE REFRESH PASS');
  const lab=await browser.newPage({viewport:{width:390,height:844}});
  lab.on('pageerror',e=>errors.push(e.message));
  await lab.goto('http://127.0.0.1:'+server.address().port+'/party-lab/avatar-core-22-lab.html');
  await lab.waitForFunction(()=>!wardrobeBusy&&wardrobeState?.character==='gece');
  const disabled=async id=>assert.equal(await lab.locator('#'+id).isDisabled(),true);
  await disabled('saveLook');await disabled('saveSlot');await disabled('loadSlot');await disabled('deleteSlot');
  await lab.locator('#equipAll').click();assert.equal(await lab.locator('#saveLook').isEnabled(),true);
  await lab.locator('#saveLook').click();await lab.waitForFunction(()=>!wardrobeBusy&&savedLooks.gece.hair==='g22-hair-test');await disabled('saveLook');
  await lab.locator('#outfitName').fill('Gece QA');await lab.locator('#saveSlot').click();
  await lab.waitForFunction(()=>!wardrobeBusy&&wardrobeState.slots.length===1);
  await lab.locator('#clearAll').click();await lab.locator('#loadSlot').click();
  await lab.waitForFunction(()=>!wardrobeBusy&&drafts.gece.hair==='g22-hair-test');
  await lab.locator('#deleteSlot').click();await lab.waitForFunction(()=>!wardrobeBusy&&wardrobeState.slots.length===0);await disabled('loadSlot');
  await lab.locator('#saveCharacter').selectOption('golge');await lab.waitForFunction(()=>!wardrobeBusy&&wardrobeState?.character==='golge');
  await disabled('loadSlot');await disabled('saveLook');
  await lab.locator('#equipAll').click();assert.equal(await lab.locator('#saveLook').isEnabled(),true);
  await lab.close();console.log('WARDROBE UI PASS');

  const results=[];
  for(const character of ['gece','golge']){
   if(character==='golge'){
    await page.getByRole('button',{name:'Ayarlar',exact:true}).click();
    await page.locator('#character').click();
    await page.getByRole('button',{name:'Ayarlar',exact:true}).click();
   }
   assert.equal(await page.evaluate(()=>selected),character);
   // Exercise the real city renderer with a seated actor while legacy assets are unavailable.
   const seat=await page.evaluate(()=>{
    const target=W.objects.find(o=>o.action==='sit'&&o.kind!=='cafeSeat');
    if(!target)throw Error('No bench for seated pilot QA');
    Object.assign(p,{x:target.x,y:target.y});Object.assign(cam,W.project(p.x,p.y));
    activity={kind:'sit',id:target.id,start:performance.now(),direction:interactionDirection(target)};
    city22State=null;
    return {id:target.id,dir:activity.direction};
   });
   await page.waitForFunction(dir=>city22State?.seated===true&&city22State.seatMix===1&&city22State.dir===dir&&!city22Failed,seat.dir,{timeout:15000});
   const seatedRig=await page.evaluate(()=>{
    const s=city22State,rig=KEKIPAvatarCore.rig(s.dir,s.mode,s.phase,140,s);
    return {head:rig.headRadius,drop:rig.body.drop,finite:Object.values(rig.joints).every(j=>Number.isFinite(j.x)&&Number.isFinite(j.y))};
   });
   assert.ok(Math.abs(seatedRig.head-140*.145)<1e-9);assert.equal(seatedRig.drop,.18);assert.equal(seatedRig.finite,true);
   await page.screenshot({path:path.join(out,'city-seated-'+character+'.png')});
   await page.evaluate(()=>{activity=null;});
   await page.waitForFunction(()=>city22State&&!city22State.seated&&city22State.seatMix===0&&!city22Failed,null,{timeout:10000});
   console.log('CITY SEAT PASS',character,seat.id,seat.dir);
   const fishing=await page.evaluate(()=>{
    const target=W.objects.find(o=>o.action==='fish'&&o.entry);
    if(!target)throw Error('No fishing interaction in city');
    Object.assign(p,target.entry);Object.assign(cam,W.project(p.x,p.y));
    activity={kind:'fish',id:target.id,start:performance.now(),direction:interactionDirection(target)};
    city22State=null;return {dir:activity.direction};
   });
   await page.waitForFunction(dir=>city22State?.fishing&&city22State.dir===dir&&!city22Failed,fishing.dir,{timeout:15000});
   const arm=await page.evaluate(()=>{
    const s=city22State,rig=KEKIPAvatarCore.rig(s.dir,'idle',0,140,s);
    const next=KEKIPAvatarCore.rig(s.dir,'idle',0,140,{...s,fishTime:s.fishTime+1});
    const hand=rig.worldJoints.rightHand,other=next.worldJoints.rightHand;
    return {finite:Object.values(hand).every(Number.isFinite),movement:Math.hypot(hand.y-other.y,hand.z-other.z),head:rig.headRadius};
   });
   assert.equal(arm.finite,true);assert.ok(arm.movement>1e-6);assert.ok(Math.abs(arm.head-140*.145)<1e-9);
   await page.screenshot({path:path.join(out,'city-fishing-'+character+'.png')});
   await page.evaluate(()=>{activity=null;});
   await page.waitForFunction(()=>city22State&&!city22State.fishing&&!city22Failed,null,{timeout:10000});
   console.log('CITY FISH PASS',character);


   for(const [mode,expected] of [['walk',false],['run',true]]){
    if(await page.evaluate(()=>running)!==expected)await page.locator('#run').click();
    for(const [dir,keys] of [['front',['ArrowDown']],['front-left',['ArrowDown','ArrowLeft']],['left',['ArrowLeft']],['back-left',['ArrowUp','ArrowLeft']],['back',['ArrowUp']],['back-right',['ArrowUp','ArrowRight']],['right',['ArrowRight']],['front-right',['ArrowDown','ArrowRight']]]){
     const start=await page.evaluate(()=>{
      // Select a collision-free neighborhood, independent of the city layout.
      let spot=null;
      for(let x=4;x<100&&!spot;x++)for(let y=4;y<100&&!spot;y++){
       if([-.9,0,.9].every(dx=>[-.9,0,.9].every(dy=>W.free(x+dx,y+dy))))spot={x,y};
      }
      if(!spot)throw Error('No clear QA movement zone');
      Object.assign(p,spot);Object.assign(cam,W.project(p.x,p.y));activity=null;city22State=null;
      return {x:p.x,y:p.y};
     });
     console.log('CITY SCENARIO',character,mode,dir,JSON.stringify(start));
     for(const key of keys)await page.keyboard.down(key);
     try{
      await page.waitForFunction(({dir,mode,start})=>city22State?.dir===dir&&city22State?.mode===mode&&Math.hypot(p.x-start.x,p.y-start.y)>.025,{dir,mode,start},{timeout:10000});
      const state=await page.evaluate(()=>({dir:city22State.dir,mode:city22State.mode,failed:city22Failed,finite:Number.isFinite(city22State.angle)&&Number.isFinite(city22State.phase)}));
      assert.equal(state.failed,false);assert.equal(state.finite,true);results.push({character,...state});
     }catch(e){console.log('CITY FAILURE',JSON.stringify(await page.evaluate(()=>({pos:{x:p.x,y:p.y},motion:city22State,failed:city22Failed,keys:[...keys],running,activity,hidden:document.hidden}))));await page.screenshot({path:path.join(out,'city-failure.png')});throw e;}finally{for(const key of keys)await page.keyboard.up(key);}
    }
   }
  }
  await page.waitForFunction(()=>city22State?.mode==='idle');
  await page.waitForFunction(()=>city22State?.mode==='idle'&&city22State.walk===0&&city22State.run===0&&city22State.contacts===null,null,{timeout:15000});
  const before=await page.evaluate(()=>({...city22Perf}));
  await page.waitForFunction(n=>city22Perf.idleHits>=n+12,before.idleHits,{timeout:10000});
  const after=await page.evaluate(()=>({...city22Perf}));
  assert.equal(after.directDraws,before.directDraws);
  assert.ok(after.idleBuilds-before.idleBuilds<=1);
  console.log('CITY IDLE CACHE PASS',JSON.stringify({before,after}));
  await page.screenshot({path:path.join(out,'city-pilot-desktop.png')});
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>width<600&&city22State!==null&&!city22Failed);
  const touchResults=[],cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  const directions=[['front',0,1],['front-left',-1,1],['left',-1,0],['back-left',-1,-1],['back',0,-1],['back-right',1,-1],['right',1,0],['front-right',1,1]];
  const spot=await page.evaluate(()=>({x:p.x,y:p.y}));
  for(const character of ['golge','gece']){
   if(character==='gece'){
    await page.getByRole('button',{name:'Ayarlar',exact:true}).click();
    await page.locator('#character').click();
    await page.getByRole('button',{name:'Kapat',exact:true}).click();
   }
   for(const [mode,run] of [['walk',false],['run',true]]){
    if(await page.evaluate(()=>running)!==run)await page.locator('#run').click();
    for(const [dir,sx,sy] of directions){
     await page.evaluate(spot=>{Object.assign(p,spot);Object.assign(cam,W.project(p.x,p.y));city22State=null;activity=null;},spot);
     const box=await page.locator('#joystick').boundingBox();
     const k=27/Math.hypot(sx,sy),x=box.x+box.width/2+sx*k,y=box.y+box.height/2+sy*k;
     console.log('CITY TOUCH',character,mode,dir);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
     try{
      await page.waitForFunction(({dir,mode,spot})=>city22State?.dir===dir&&city22State?.mode===mode&&Math.hypot(p.x-spot.x,p.y-spot.y)>.025,{dir,mode,spot},{timeout:10000});
      touchResults.push({character,dir,mode});
     }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
     await page.waitForFunction(()=>joyX===0&&joyY===0&&pointer===null&&city22State?.mode==='idle',null,{timeout:10000});
    }
   }
  }
  await cdp.detach();
  assert.equal(touchResults.length,32);
  await page.screenshot({path:path.join(out,'city-pilot-mobile.png')});
  assert.equal(results.length,32);assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(()=>window.draw.name),'renderFrame');
  await fs.writeFile(path.join(out,'city-pilot-report.json'),JSON.stringify({results,touchResults,errors,contactBenchmark},null,2));
  console.log(JSON.stringify({cityPilot:results.length,touchScenarios:touchResults.length,errors}));
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});

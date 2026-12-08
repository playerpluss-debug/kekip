'use strict';
// Run against the self-contained approval package; no server, credentials or deployment.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
(async()=>{
 const output=path.resolve(process.argv[2]||'avatar22-qa');
 await fs.mkdir(output,{recursive:true});
 await fs.copyFile(path.resolve(__dirname,'../docs/avatar22-alpha18-review.html'),path.join(output,'KEKIP-Avatar22-Review.html'));
 const browser=await chromium.launch({headless:true});
 const errors=[],report=[];
 try{
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
   const context=await browser.newContext({viewport,acceptDownloads:true,offline:true});
   const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
   await page.goto(pathToFileURL(path.resolve(__dirname,'../docs/avatar22-alpha18-review.html')).href);
   await page.locator('#view').waitFor();
   await page.locator('#pause').click();
   await page.locator('#mode').selectOption('run');
   await page.locator('#phase').evaluate(e=>{e.value='48';e.dispatchEvent(new Event('input',{bubbles:true}));});
   const geometry=await page.evaluate(()=>{
    let poses=0,maxError=0,pixelClips=0,empty=0,canvas=document.createElement('canvas');canvas.width=canvas.height=400;
    const ctx=canvas.getContext('2d');
    for(const character of ['gece','golge'])for(const dir of KEKIPBaseAvatar.directions)for(const mode of ['idle','walk','run'])for(let i=0;i<8;i++){
     ctx.clearRect(0,0,400,400);
     const r=KEKIPBaseAvatar.render(ctx,{character,dir,mode,phase:i/8,height:200,x:200,y:300});
     maxError=Math.max(maxError,Math.abs(r.headRadius-41));poses++;
     const p=ctx.getImageData(0,0,400,400).data;let painted=false;
     for(let y=0;y<400;y++)for(let x=0;x<400;x++)if(p[(y*400+x)*4+3]>20){painted=true;if(x===0||x===399||y===0||y===399)pixelClips++;}
     if(!painted)empty++;
    }
    let turns=0,maxTurnError=0,maxHeadDelta=0,previous=41,phase=0,motion=KEKIPAvatarCore.advanceMotion(null,'idle',0),angle=0;
    for(let i=0;i<720;i++){
     const dir=KEKIPBaseAvatar.directions[Math.floor(i/90)%8],mode=i%180<90?'walk':'run';
     motion=KEKIPAvatarCore.advanceMotion(motion,mode,1/60);
     angle=KEKIPAvatarCore.advanceFacing(angle,dir,1/60);phase=motion.phase;
     const a=KEKIPAvatarCore.rig(dir,mode,phase,200,{...motion,angle});
     maxHeadDelta=Math.max(maxHeadDelta,Math.abs(a.headRadius-previous));previous=a.headRadius;
     maxTurnError=Math.max(maxTurnError,Math.abs(a.headRadius-41));turns++;
    }
    // Exercise transitions including stopping and reversing; head geometry must
    // remain invariant for both characters, not only steady walk/run loops.
    let transitionFrames=0,transitionHeadError=0,invalidTransitions=0;
    for(const character of ['gece','golge']){
     let state=null,facing=0;
     for(let i=0;i<960;i++){
      const mode=['idle','walk','run','walk','idle','run'][Math.floor(i/20)%6];
      const dir=KEKIPBaseAvatar.directions[Math.floor(i/15)%8];
      const dt=[1/120,1/60,1/30][i%3];
      state=KEKIPAvatarCore.advanceMotion(state,mode,dt);
      facing=KEKIPAvatarCore.advanceFacing(facing,dir,dt);
      ctx.clearRect(0,0,400,400);
      const pose=KEKIPAvatarCore.rig(dir,mode,state.phase,200,{...state,angle:facing});
      transitionHeadError=Math.max(transitionHeadError,Math.abs(pose.headRadius-41));
      if(![state.phase,facing,pose.headRadius].every(Number.isFinite))invalidTransitions++;
      transitionFrames++;
     }
    }
    let remotePoses=0,remoteClips=0;
    const h=140,size=Math.ceil(h*1.65);canvas.width=canvas.height=size;
    for(const character of ['gece','golge'])for(const dir of KEKIPBaseAvatar.directions)for(const mode of ['idle','walk','run'])for(let i=0;i<8;i++){
     ctx.clearRect(0,0,size,size);
     KEKIPBaseAvatar.render(ctx,{character,dir,mode,phase:i/8,height:h,x:size/2,y:size*.85,shadow:false,selection:KEKIPCosmetics22.sample(character)});
     const p=ctx.getImageData(0,0,size,size).data;
     for(let k=0;k<size;k++)for(const [x,y] of [[k,0],[k,size-1],[0,k],[size-1,k]])if(p[(y*size+x)*4+3]>20)remoteClips++;
     remotePoses++;
    }
    // Test each preview slot independently and the complete outfit at eight facings and sixteen cycle phases.
    let cosmeticPoses=0,cosmeticClips=0,cosmeticEmpty=0;
    canvas.width=canvas.height=240;
    for(const character of ['gece','golge']){
     const sample=KEKIPCosmetics22.sample(character);
     const looks=[...Object.entries(sample).map(([slot,id])=>({[slot]:id})),sample];
     for(const selection of looks)for(let i=0;i<16;i++){
      ctx.clearRect(0,0,240,240);
      const dir=KEKIPBaseAvatar.directions[Math.floor(i/2)];
      KEKIPBaseAvatar.render(ctx,{character,dir,mode:'run',phase:i/16,height:140,x:120,y:204,shadow:false,selection});
      const pixels=ctx.getImageData(0,0,240,240).data;
      let painted=false;
      for(let j=3;j<pixels.length;j+=4)if(pixels[j]>20){painted=true;break;}
      if(!painted)cosmeticEmpty++;
      for(let k=0;k<240;k++)for(const [x,y] of [[k,0],[k,239],[0,k],[239,k]])if(pixels[(y*240+x)*4+3]>20)cosmeticClips++;
      cosmeticPoses++;
     }
    }
    return {poses,maxError,pixelClips,empty,turns,maxTurnError,maxHeadDelta,remotePoses,remoteClips,transitionFrames,transitionHeadError,invalidTransitions,cosmeticPoses,cosmeticClips,cosmeticEmpty};
   });
   assert.equal(geometry.poses,384);assert.ok(geometry.maxError<1e-9);assert.equal(geometry.pixelClips,0);assert.equal(geometry.empty,0);assert.equal(geometry.turns,720);assert.equal(geometry.maxTurnError,0);assert.equal(geometry.maxHeadDelta,0);assert.equal(geometry.remotePoses,384);assert.equal(geometry.remoteClips,0);assert.equal(geometry.transitionFrames,1920);assert.equal(geometry.transitionHeadError,0);assert.equal(geometry.invalidTransitions,0);assert.equal(geometry.cosmeticPoses,384);assert.equal(geometry.cosmeticClips,0);assert.equal(geometry.cosmeticEmpty,0);
   await page.locator('#allViews').check();await page.waitForFunction(w=>document.getElementById('view').width===(w<640?450:900)&&document.getElementById('view').height===(w<640?880:440),viewport.width);
   await page.screenshot({path:path.join(output,'base-'+viewport.width+'.png'),fullPage:true});
   await page.locator('#stepNext').click();assert.equal(await page.locator('#phase').inputValue(),'49');
   await page.locator('#stepBack').click();assert.equal(await page.locator('#phase').inputValue(),'48');
   await page.locator('#playRate').selectOption('.125');await page.locator('#pause').click();
   await page.waitForFunction(()=>document.getElementById('phase').value!=='48');await page.locator('#pause').click();
   await page.locator('#equipAll').click();await page.locator('#saveCharacter').selectOption('golge');await page.locator('#equipAll').click();
   await page.locator('#allViews').check();await page.screenshot({path:path.join(output,'dressed-'+viewport.width+'.png'),fullPage:true});
   const event=page.waitForEvent('download');await page.locator('#exportSheet').click();const download=await event;
   const file=path.join(output,'contact-'+viewport.width+'.png');await download.saveAs(file);
   const bytes=await fs.readFile(file);assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
   report.push({viewport,geometry,pngBytes:bytes.length,reviewGrid:viewport.width<640?'2×4':'4×2'});await context.close();
  }
  assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(output,'report.json'),JSON.stringify({report,errors},null,2));
  console.log(JSON.stringify({report,errors}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

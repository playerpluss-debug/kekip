// One transparent offscreen WebGL surface, reused for sequential city canvas draws.
import {workshop} from './city-farm-tools.mjs?v=3';
import {renderPose} from './city-living-motion.mjs?v=2';
import {portraitKey,portraitLighting,withThreads} from './city-living-portrait.mjs?v=1';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createAvatar30Rig} from './avatar30-rig.mjs';
import {cityFrameToGece} from './gece-city-clock.mjs';
import {idlePose as golgeIdlePose} from './avatar30-motion.mjs';
import {createCityEmotes,EMOTE_CLIPS} from './avatar30-city-emotes.mjs?v=3-neutral';
// Convert authoritative network phase age to the same animation timings used locally.
export function remoteFishingPose(net,profiles){
 const age=Math.max(0,Number(net?.age)||0),phase=net?.phase,rod=net?.rod||'bamboo_rod';
 const duration=k=>Math.max(.1,Number(profiles?.[k]?.duration)||1);
 let p=phase,time=age,clip=phase,clipTime=age,fish=null;
 const castEnd=Math.min(duration('cast'),2.7),castDuration=Math.min(castEnd,1.65);
 if(phase==='cast'){time=Math.min(age,castDuration);clipTime=time/castDuration*castEnd;}
 else if(phase==='idle')clipTime=time%duration('idle');
 else if(phase==='reel'&&age>=duration('reel')){p='display';clip=null;time=Math.min(3,age-duration('reel'));clipTime=time;fish=net.fish;if(!fish)return null;}
 else if(phase==='failed'&&age>=duration('failed')){p='disappointed';clip=null;time=Math.min(2.4,age-duration('failed'));clipTime=time;}
 else if(phase!=='reel'&&phase!=='failed')return null;
 return {phase:p,time,clip,clipTime,castDuration,castRelease:Math.min(.9,1.9/castEnd),phaseDuration:p==='cast'?castDuration:p==='display'?3:p==='disappointed'?2.4:duration(p),rodVisible:['cast','idle','reel','failed'].includes(p),fishVisible:p==='display',fish,faceCamera:p==='display',loadout:{rod}};
}
export function createAvatar30CityRenderer({resolution=256,maxActors=24,geceFactory=null,walkingFactory=null,geceWalkingFactory=null,golgeFactory=null,runningFactory=null,jumpingFactory=null,idleTurnFactory=null,seatingFactory=null,fishingFactory=null,localHairFactory=null,localFaceFactory=null,localClothingFactory=null,localLookRead=null,motionReady=null}={}){
 if(!Number.isInteger(resolution)||resolution<64||resolution>512||!Number.isInteger(maxActors)||maxActors<1)throw new RangeError('Invalid renderer limits');
 const farmGear=workshop(T);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.5,1.5,1.5,-1.5,.01,100);
 camera.position.set(0,4.65,6);camera.lookAt(0,1.05,0);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(1);renderer.setSize(resolution,resolution,false);renderer.setClearColor(0,0);
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 // P112: fixed camera-space portrait lighting, independent of avatar facing.
 const hemi=new T.HemisphereLight(0xeee3ff,0x64516f,1.12);scene.add(hemi);
 const mainLight=new T.DirectionalLight(0xffe8d8,2.45);mainLight.position.set(-3.4,4.5,5);scene.add(mainLight);
 const fill=new T.DirectionalLight(0xdad4ff,.72);fill.position.set(4,1.9,3.8);scene.add(fill);
 const rim=new T.DirectionalLight(0xc7afff,1.10);rim.position.set(1.8,3.5,-4);scene.add(rim);
 const lamp=new T.DirectionalLight(0xffce91,0);scene.add(lamp);lamp.position.set(3,2,2);
 const illuminate=portraitLighting(T,mainLight,fill,rim,hemi,renderer);
 const actors=new Map(),rasters=new Map(),environments=new WeakMap(),posedYaw=new WeakMap();let disposed=false,active=null;
 const remoteLooks=new Map();
 const pending=new Map(),failed=new Set(),walkingClips=new Map(),walkingFailed=new Set(),geceWalks=new Map();
 function frameUpdate(rig,frame,last){const elapsed=Number.isFinite(last)?Math.max(0,Math.min(.1,frame.faceTime-last)):frame.dt;rig.update({...frame,dt:elapsed});rig.lastAnimationTime=frame.faceTime;}
 let generation=0;
 const nativeFactory=ch=>ch==='gece'?geceFactory:golgeFactory;
 function pendingRig(character){return {character,avatar:new T.Group(),pendingGLB:true,dispose(){this.avatar.removeFromParent();}};}
 function createWaitingRig(character){const rig=pendingRig(character);rig.avatar.visible=false;return rig;}
 function cancelLoad(id){const job=pending.get(id);if(job){job.controller.abort();pending.delete(id);}failed.delete(id);}
 // Keep the final actor unpublished until all approved motion profiles are
 // ready. Yield between calibration stages so the city remains responsive.
 let detail;
 async function prepareNativeActor(rig,id,job){
  const alive=()=>!disposed&&pending.get(id)===job&&!job.controller.signal.aborted;
  const timings=id==='local'?(stats.localPreparationStages={}):null;
  const record=(name,start)=>{if(timings)timings[name]=Math.round(performance.now()-start);};
  let stageStart=performance.now();
  // Native asset preparation may overlap module downloads, but no partially
  // calibrated actor is ever published. Cancellation releases an unseen rig.
  if(motionReady){
   const signal=job.controller.signal;let cancel;
   const aborted=new Promise(resolve=>{cancel=()=>resolve(null);signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)cancel();});
   let motion;try{motion=await Promise.race([motionReady,aborted]);}finally{signal.removeEventListener('abort',cancel);}
   if(!motion||!alive())return false;
   ({walkingFactory,geceWalkingFactory,runningFactory,jumpingFactory,idleTurnFactory,seatingFactory}=motion);
  }
  record('motionWait',stageStart);stageStart=performance.now();
  // Fishing assets arrive after publication. Preserve the neutral skeleton
  // before a turn, seated pose or emote can rotate the pelvis.
  const root=rig.model?.getObjectByName('root');
  if(root?.isBone && typeof fishingFactory==='function'){
   rig.avatar.updateWorldMatrix(true,true);
   const local=rig.avatar.matrixWorld.clone().invert().multiply(root.parent.matrixWorld);
   const poses=new Map();
   root.traverse(b=>{
    if(b.isBone)poses.set(b,{position:b.position.clone(),quaternion:b.quaternion.clone(),scale:b.scale.clone()});
   });
   rig.fishingBind={local,poses};
  }
  // Register supplied clips; retargeting is lazy on the first emote.
  if(Object.keys(EMOTE_CLIPS).length)try{rig.socialEmotes=createCityEmotes(rig);}catch(error){stats.emoteError=String(error);}
  record('bind',stageStart);
  for(const prepare of (id==='local'?[prepareRunning,prepareJumping,prepareIdleTurn,prepareSeating]:[prepareRunning,prepareJumping,prepareSeating])){
   await new Promise(resolve=>setTimeout(resolve,0));
   if(!alive())return false;
   const start=performance.now();prepare(rig,id);
   record(prepare.name,start);
   stats.calibrationMaxMs=Math.max(stats.calibrationMaxMs||0,performance.now()-start);
  }
  if(id==='local'&&typeof localClothingFactory==='function'&&alive()){
   stageStart=performance.now();try{rig.cityClothing=await localClothingFactory(rig,{signal:job.controller.signal,lookRead:job.lookRead});}catch(error){if(alive()){stats.clothingError=String(error);console.warn('Optional city clothing unavailable',error);}}record('clothing',stageStart);if(alive())stats.localLookMounted=!!rig.cityClothing?.look;
  }
  const resident=String(id).startsWith('@remote:resident-');
  if(resident){
   const look=remoteLooks.get(id)?.look;
   if(![look?.hair?.style,look?.items?.top,look?.items?.bottom,look?.items?.shoes].every(v=>v&&v!=='none'))throw Error('Missing resident outfit');
  }
  if(id!=='local'&&remoteLooks.get(id)?.look&&alive()){
   try{
    const {createHomeLook}=await import('./home-wardrobe.mjs?v=atelier2');
    if(!alive())return false;
    const control=await createHomeLook(T,rig,{look:remoteLooks.get(id).look});
    if(!alive()){control.dispose();return false;}
    rig.cityClothing=control;
    stats.remoteLookMounts=(stats.remoteLookMounts||0)+1;
   }catch(error){if(alive()){stats.remoteLookError=String(error);if(resident)throw error;console.warn('Remote city outfit unavailable',error);}}
  }
  if(id==='local'&&typeof localFaceFactory==='function'&&alive()&&!rig.cityClothing?.look?.face){
   stageStart=performance.now();try{rig.cityFace=await localFaceFactory(rig,{THREE:T,signal:job.controller.signal});}catch(error){if(alive()){stats.faceCosmeticError=String(error);console.warn('Optional city face cosmetics unavailable',error);}}record('face',stageStart);
  }
  if(id==='local'&&typeof localHairFactory==='function'&&alive()){
   stageStart=performance.now();try{rig.cityHair=await localHairFactory(rig,{THREE:T,signal:job.controller.signal});}catch(error){if(alive()){stats.hairError=String(error);console.warn('Optional city hair unavailable',error);}}record('hair',stageStart);
  }
  if(alive()&&typeof Worker!=='undefined'){
   stageStart=performance.now();
   try{
    const {cityDetail}=await import('./city-detail.mjs?v=1');
    if(!alive())return false;
    detail??=cityDetail(stats);
    rig.detail=await detail.prepare(rig.avatar,job.controller.signal,id==='local');
   }catch{stats.detailFallback=true;}
   record('detail',stageStart);
  }
  return alive();
 }
 function disposeUnpublished(rig){
  rig.cityHair?.dispose();rig.cityFace?.dispose();rig.cityClothing?.dispose();
  rig.socialEmotes?.dispose();rig.seater?.dispose();rig.idleTurn?.dispose();rig.jumper?.dispose();rig.runner?.dispose();rig.dispose();
 }
 function startLocalLookRead(id,character,job){
  if(id!=='local'||typeof localLookRead!=='function')return;
  const start=performance.now();stats.localLookReadStart=start;
  job.lookRead=Promise.resolve().then(()=>localLookRead(character,{signal:job.controller.signal})).catch(error=>{
   if(!job.controller.signal.aborted)console.warn('Account wardrobe unavailable',error);return null;
  }).then(data=>{if(pending.get(id)===job&&!job.controller.signal.aborted)stats.localLookReadMs=performance.now()-start;return data;});
 }
 function requestGece(id){
  if(typeof geceFactory!=='function'||pending.has(id)||failed.has(id))return;
  const job={controller:new AbortController(),generation:++generation,startedAt:performance.now()};pending.set(id,job);startLocalLookRead(id,'gece',job);stats.geceLoadStage='model';
  Promise.resolve().then(()=>geceFactory({THREE:T,signal:job.controller.signal,id})).then(async actor=>{
   if(disposed||pending.get(id)!==job||job.controller.signal.aborted){actor?.dispose?.();return;}
   if(!actor?.avatar||typeof actor.update!=='function'||typeof actor.dispose!=='function'){actor?.dispose?.();throw Error('Invalid Gece actor');}
   const old=actors.get(id);
   if(!old||old.character!=='gece'){actor.dispose();return;}
   const pelvis=actor.pelvis??actor.model?.getObjectByName('pelvis');if(!pelvis){actor.dispose();throw Error('Invalid Gece pelvis');}
   const rig={...actor,pelvis,geceGLB:true};stats.geceLoadStage='calibration';
   const preparedAt=performance.now();if(id==='local'){stats.localModelTiming=actor.loadTiming||null;stats.localFactoryMs=preparedAt-job.startedAt;stats.localFactoryStart=job.startedAt;}
   try{if(!await prepareNativeActor(rig,id,job)){disposeUnpublished(rig);return;}}catch(error){disposeUnpublished(rig);throw error;}
   if(id==='local')stats.localPreparationMs=performance.now()-preparedAt;
   pending.delete(id);releaseRig(id);actors.set(id,rig);scene.add(rig.avatar);rig.avatar.visible=false;stats.geceLoads++;stats.geceLoadStage='ready';
  }).catch(error=>{if(pending.get(id)===job){job.controller.abort();pending.delete(id);failed.add(id);stats.geceFailures++;stats.geceLoadStage='error';stats.geceError=String(error);console.warn('Gece GLB load failed',error);}});
 }
 function requestGolge(id){
  if(typeof golgeFactory!=='function'||pending.has(id)||failed.has(id))return;
  const job={controller:new AbortController(),generation:++generation,startedAt:performance.now()};pending.set(id,job);startLocalLookRead(id,'golge',job);
  Promise.resolve().then(()=>golgeFactory({THREE:T,signal:job.controller.signal,id})).then(async actor=>{
   if(disposed||pending.get(id)!==job||job.controller.signal.aborted){actor?.dispose?.();return;}
   if(!actor?.avatar||!actor.pelvis||typeof actor.update!=='function'||typeof actor.dispose!=='function'){actor?.dispose?.();throw Error('Invalid Golge actor');}
   const old=actors.get(id);
   if(!old||old.character!=='golge'){actor.dispose();return;}
   const rig={...actor,golgeGLB:true};
   const preparedAt=performance.now();if(id==='local'){stats.localModelTiming=actor.loadTiming||null;stats.localFactoryMs=preparedAt-job.startedAt;stats.localFactoryStart=job.startedAt;}
   try{if(!await prepareNativeActor(rig,id,job)){disposeUnpublished(rig);return;}}catch(error){disposeUnpublished(rig);throw error;}
   if(id==='local')stats.localPreparationMs=performance.now()-preparedAt;
   pending.delete(id);releaseRig(id);actors.set(id,rig);scene.add(rig.avatar);rig.avatar.visible=false;stats.golgeLoads++;
  }).catch(error=>{if(pending.get(id)===job){job.controller.abort();pending.delete(id);failed.add(id);stats.golgeFailures++;stats.golgeError=String(error);console.warn('Golge GLB load failed',error);}});
 }
 // Crossfade only walk <-> run, never extend a stopped gait into idle.
 function captureLocomotion(rig){const nodes=[];for(const name of ['root','pelvis','spine','chest','neck','head','shoulder_L','elbow_L','wrist_L','hip_L','knee_L','ankle_L','shoulder_R','elbow_R','wrist_R','hip_R','knee_R','ankle_R']){const node=rig.model?.getObjectByName(name);if(node?.isBone)nodes.push({node,q:node.quaternion.clone(),p:node.position.clone()});}return nodes;}
 // Jump entry/exit blends are independent of the approved walk/run crossfade.
 function blendJump(rig,mode,time){const old=rig.jumpVisualMode,wasJump=old==='jump',isJump=mode==='jump';if(old&&wasJump!==isJump&&rig.jumpSnapshot?.length)rig.jumpBlend={from:rig.jumpSnapshot,start:time,duration:isJump?.07:.10};else if(old!==mode&&!wasJump&&!isJump)rig.jumpBlend=null;const tr=rig.jumpBlend;if(tr){const u=T.MathUtils.clamp((time-tr.start)/tr.duration,0,1),w=u*u*(3-2*u);for(const {node,q,p} of tr.from){if(node.name==='root'){node.position.y=T.MathUtils.lerp(p.y,node.position.y,w);continue;}node.quaternion.slerpQuaternions(q,node.quaternion,w);}if(u>=1)rig.jumpBlend=null;}rig.jumpVisualMode=mode;rig.jumpSnapshot=captureLocomotion(rig);}
 function blendLocomotion(rig,mode,time){const moving=mode==='walk'||mode==='run';const old=rig.locomotionMode;const previous=rig.locomotionSnapshot;if(moving&&old!==mode&&(old==='walk'||old==='run')&&previous?.length)rig.locomotionBlend={from:previous,start:time};else if(!moving)rig.locomotionBlend=null;const transition=rig.locomotionBlend;if(transition){const u=T.MathUtils.clamp((time-transition.start)/.10,0,1),w=u*u*(3-2*u);for(const {node,q,p} of transition.from){node.quaternion.slerpQuaternions(q,node.quaternion,w);node.position.lerpVectors(p,node.position,w);}if(u>=1)rig.locomotionBlend=null;}rig.locomotionMode=mode;rig.locomotionSnapshot=moving?captureLocomotion(rig):null;}
 function prepareRunning(rig,id){if(typeof runningFactory!=='function')return;try{rig.runner=runningFactory(rig);stats.runningReady++;}catch(error){stats.runningFailures++;stats.runningError=String(error);console.warn('Shared run calibration fallback',error);}}
 function prepareSeating(rig,id){if(typeof seatingFactory!=='function')return;try{rig.seater=seatingFactory(rig);stats.seatingReady++;stats.seatingProfiles=rig.seater.profile;}catch(error){stats.seatingFailures++;stats.seatingError=String(error);}}
 function prepareIdleTurn(rig,id){if(id!=='local'||typeof idleTurnFactory!=='function')return;try{rig.idleTurn=idleTurnFactory(rig);stats.idleTurnReady++;stats.idleTurnProfiles=rig.idleTurn.profile;stats.idleTurnErrors=rig.idleTurn.errors;}catch(error){stats.idleTurnFailures++;stats.idleTurnError=String(error);}}
 function prepareJumping(rig,id){if(typeof jumpingFactory!=='function')return;try{rig.jumper=jumpingFactory(rig);stats.jumpingReady++;stats.jumpProfiles=rig.jumper.profile;stats.jumpClipErrors=rig.jumper.errors;}catch(error){stats.jumpingFailures++;stats.jumpingError=String(error);console.warn('Shared jump calibration fallback',error);}}
 const stats={seatingReady:0,seatingFailures:0,seatingFrames:0,idleTurnReady:0,idleTurnFailures:0,idleFrames:0,turnFrames:0,jumpingReady:0,jumpingFailures:0,jumpingFrames:0,runningReady:0,runningFailures:0,runningFrames:0,golgeLoads:0,golgeFailures:0,golgeMixamoFrames:0,renders:0,hits:0,poseUpdates:0,materialUpdates:0,resolution,resizes:0,geceLoads:0,geceFailures:0,mixamoFrames:0,mixamoFailures:0,geceMixamoFrames:0,geceMixamoFailures:0};
 // P113: retain the requested baseline but increase raster resolution at close zoom.
 // One outstanding transfer per actor. Never wait on the GPU in the animation loop.
 const transfers=new Map();
 function dropTransfer(id){
  const job=transfers.get(id);
  if(!job)return;
  transfers.delete(id);
  if(job.sync)job.gl.deleteSync(job.sync);
  job.gl.deleteBuffer(job.buffer);
 }
 function submit(id,gl,n,key,mode){
  if(!gl.fenceSync||!gl.getBufferSubData||gl.isContextLost())return false;
  let job=transfers.get(id);
  if(!job){
   const buffer=gl.createBuffer();
   if(!buffer)return false;
   job={gl,buffer};transfers.set(id,job);
  }
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,job.buffer);
  try{
   if(job.n!==n){
    gl.bufferData(gl.PIXEL_PACK_BUFFER,n*n*4,gl.STREAM_READ);
    if(gl.getBufferParameter(gl.PIXEL_PACK_BUFFER,gl.BUFFER_SIZE)!==n*n*4){dropTransfer(id);return false;}
   }
   gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,0);
   job.sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(!job.sync){dropTransfer(id);return false;}
   Object.assign(job,{key,n,mode,at:performance.now(),resumeAt:0});
   gl.flush();
   stats.submitted=(stats.submitted||0)+1;
   return true;
  }finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);}
 }
 let rasterResolution=resolution;
 // P159: reuse a CPU readback buffer, so the first raster after a resize and
 // every cached raster have the same pixel representation.
 let readback=null;
 const soleCenter=new T.Vector3();
 const ground=new T.Vector3(0,0,0).project(camera),top=new T.Vector3(0,1.75,0).project(camera);
 const sizeFactor=2/Math.abs(top.y-ground.y),footFactor=(1-ground.y)/2;
 function prepareFishing(rig,id){
  if(typeof fishingFactory!=='function'||rig.fishing||rig.fishingPending||rig.fishingError||!(rig.geceGLB||rig.golgeGLB))return;
  const controller=new AbortController();rig.fishingController=controller;rig.fishingPending=true;
  // Allow the first character frame to reach the screen before preparing props.
  new Promise(resolve=>setTimeout(resolve,0)).then(()=>{
   if(controller.signal.aborted||disposed||actors.get(id)!==rig)return null;
   return fishingFactory(rig,renderer,{remote:id!=='local',signal:controller.signal});
  }).then(f=>{
   if(!f)return;
   if(controller.signal.aborted||disposed||actors.get(id)!==rig){f.dispose();return;}
   rig.fishing=f;stats.fishingError=null;rasters.delete(id);
  }).catch(error=>{
   if(controller.signal.aborted||disposed||actors.get(id)!==rig)return;
   rig.fishingError=String(error);stats.fishingError=String(error);console.warn('City fishing preparation failed',error);
  }).finally(()=>{rig.fishingPending=false;if(rig.fishingController===controller)rig.fishingController=null;});
 }

 // At most one inactive, fully prepared local character. Keep animation
 // calibration and GPU resources across switches, not a second scene actor.
 let parkedLocal=null;
 function disposeRig(rig){
  rig.socialEmotes?.dispose();rig.fishingController?.abort();rig.fishing?.dispose();rig.seater?.dispose();rig.idleTurn?.dispose();rig.jumper?.dispose();rig.runner?.dispose();
  if(active===rig)active=null;
  const env=environments.get(rig);if(env){if(env.stitches)for(const m of env.stitches.values())m.dispose();for(const {mesh,dry} of env.bindings)mesh.material=dry;for(const m of env.variants.values())m.dispose();environments.delete(rig);}
  rig.cityHair?.dispose();rig.cityFace?.dispose();rig.cityClothing?.dispose();rig.dispose();
 }
 function releaseRig(id){
  dropTransfer(id);
  geceWalks.get(id)?.dispose();geceWalks.delete(id);walkingClips.get(id)?.dispose();walkingClips.delete(id);walkingFailed.delete(id);
  const rig=actors.get(id);if(!rig)return;disposeRig(rig);actors.delete(id);rasters.delete(id);
 }
 function remove(id){cancelLoad(id);releaseRig(id);remoteLooks.delete(id);}
 function disposeParked(record){if(!record)return;record.walk?.dispose();disposeRig(record.rig);}
 // A restored browser history entry can contain a stale account outfit.
 function invalidateLocalLook(){if(disposed)return;remove('local');disposeParked(parkedLocal);parkedLocal=null;}
 function switchLocalCharacter(character){
  if(disposed)return false;
  character=character==='golge'?'golge':'gece';
  const rig=actors.get('local');
  if(rig?.character===character&&!failed.has('local'))return !!(rig.geceGLB||rig.golgeGLB);
  const next=parkedLocal?.rig.character===character?parkedLocal:null;
  if(next)parkedLocal=null;
  cancelLoad('local');
  if(rig&&(rig.geceGLB||rig.golgeGLB)){
   // No asynchronous work or visual state may continue on the parked actor.
   rig.fishingController?.abort();rig.fishing?.round?.cancel();rig.fishing?.restore();
   rig.socialEmotes?.restore();rig.seater?.restore();rig.idleTurn?.restore();rig.jumper?.restore();rig.runner?.restore();
   const walk=geceWalks.get('local');walk?.restore();
   geceWalks.delete('local');walkingClips.get('local')?.dispose();walkingClips.delete('local');walkingFailed.delete('local');
   rig.avatar.visible=false;rig.avatar.removeFromParent();if(active===rig)active=null;actors.delete('local');dropTransfer('local');rasters.delete('local');
   disposeParked(parkedLocal);parkedLocal={rig,walk};
  }else releaseRig('local');
  if(!next)return false;
  const resumed=next.rig;resumed.avatar.visible=false;resumed.lastAnimationTime=undefined;resumed.cityHair?.resetMotion?.();resumed.cityClothing?.resetMotion?.();resumed.locomotionMode=null;resumed.locomotionBlend=null;resumed.locomotionSnapshot=null;resumed.jumpVisualMode=null;resumed.jumpBlend=null;resumed.jumpSnapshot=null;resumed.wasMixamo=false;resumed.fishingVisual=null;
  actors.set('local',resumed);scene.add(resumed.avatar);if(next.walk)geceWalks.set('local',next.walk);posedYaw.delete(resumed);dropTransfer('local');rasters.delete('local');stats.localActorReuses=(stats.localActorReuses||0)+1;
  return true;
 }
 const speechAnchors=new WeakMap();
 function draw(ctx,{id='local',character='golge',pose,yaw=0,x,y,height=108,cacheKey=null,lighting=null,weather=null,wetGround=false,ambient=null,seatAnchor=false,seatGround=null,animationFrame=null,dt=0,fishingState=null,living=null,portraitEnv=null}={}){
  const farm=globalThis.CityFarm?.pose(id);
  if(farm){
   cacheKey=farm.kind||cacheKey==null?null:cacheKey+':'+farm.tool+':'+farm.tier;
   if(Number.isFinite(farm.yaw)){
    const u=Math.min(1,farm.phase*6,(1-farm.phase)*6),delta=farm.yaw-yaw;
    yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*u*u*(3-2*u);
   }
  }
  if(living)({lighting,weather,ambient,wetGround}=living);
  if(disposed||renderer.getContext().isContextLost()||!ctx||!pose||![yaw,x,y,height].every(Number.isFinite)||height<=0)return false;
  character=character==='gece'?'gece':'golge';
  let rig=actors.get(id);if(rig&&rig.character!==character){if(id==='local'){switchLocalCharacter(character);rig=actors.get(id);}else{remove(id);rig=null;}}
  if(!rig){if(actors.size>=maxActors)return false;rig=animationFrame&&typeof nativeFactory(character)==='function'?createWaitingRig(character):createAvatar30Rig(character,{golgeHeadV1:id==='local'&&character==='golge'&&typeof walkingFactory==='function'});actors.set(id,rig);scene.add(rig.avatar);rig.avatar.visible=false;}
  if(rig.pendingGLB){if(character==='gece')requestGece(id);else requestGolge(id);return false;}
  // Isolated Gölge pilot: calibration runs once per local actor, never for Gece.
  if(id==='local'&&character==='golge'&&!rig.golgeGLB&&typeof walkingFactory==='function'&&!walkingClips.has(id)&&!walkingFailed.has(id)){
   let clip;
   try{
    rig.applyPose({joints:{},root:[0,0,0]});clip=walkingFactory([rig]);
    const profile=clip.gaitProfiles[0];
    if(!Number.isFinite(profile?.modelSpeed)||profile.modelSpeed<.1||profile.modelSpeed>3)throw Error('Invalid Mixamo speed');
    walkingClips.set(id,clip);
   }catch(error){clip?.dispose();walkingFailed.add(id);stats.mixamoFailures++;console.warn('Mixamo pilot fallback',error);}
  }
  // Only callers supplying authoritative animation timing opt into the new rig.
  if(character==='gece'&&animationFrame&&!rig.geceGLB)requestGece(id);
  if(character==='golge'&&animationFrame&&!rig.golgeGLB)requestGolge(id);
  if(rig.golgeGLB&&!animationFrame){remove(id);rig=createAvatar30Rig(character);actors.set(id,rig);scene.add(rig.avatar);rig.avatar.visible=false;}
  if(rig.geceGLB&&!animationFrame){remove(id);rig=createAvatar30Rig(character);actors.set(id,rig);scene.add(rig.avatar);rig.avatar.visible=false;}
  if(rig.geceGLB&&animationFrame&&typeof geceWalkingFactory==='function'&&!geceWalks.has(id)&&!walkingFailed.has(id)){
   try{const walk=geceWalkingFactory(rig);if(!walk?.profile||typeof walk.apply!=='function'||typeof walk.restore!=='function'){walk?.dispose?.();throw Error('Invalid Gece walk adapter');}geceWalks.set(id,walk);}
   catch(error){walkingFailed.add(id);stats.geceMixamoFailures++;stats.walkingError=String(error);console.warn('Gece Mixamo calibration fallback',error);}
  }
  if(id==='local'||fishingState)prepareFishing(rig,id);if(fishingState?.network&&rig.fishing)fishingState=remoteFishingPose(fishingState.network,rig.fishing.profiles);if(id!=='local'&&fishingState?.faceCamera)yaw=0;const fishActive=!!(fishingState&&rig.fishing&&!rig.fishingError);
  // Placeholder rigs are frozen. Fishing visuals belong only to loaded GLB wrappers.
  if(rig.geceGLB||rig.golgeGLB)rig.fishingVisual=null;
  const size=height*sizeFactor,footY=footFactor*size;
  const transform=typeof ctx.getTransform==='function'?ctx.getTransform():null;
  const pixelScale=transform?Math.max(Math.hypot(transform.a,transform.b),Math.hypot(transform.c,transform.d)):1;
  const targetPixels=size*Math.max(1,pixelScale);
  const desired=rig.geceGLB?Math.min(384,Math.max(160,Math.ceil(targetPixels/32)*32)):targetPixels>resolution*.95?Math.min(512,Math.max(resolution,Math.ceil(targetPixels/64)*64)):resolution;
  // Deterministic 64px resolution buckets: returning to the same zoom must restore the same raster size.
  let raster=rasters.get(id);
  let env=environments.get(rig);if(!env){const bindings=[];rig.avatar.traverse(o=>{if(o.material?.isMeshPhysicalMaterial&&!o.material.userData?.kekipCityHair&&!o.material.userData?.kekipClothingColor)bindings.push({mesh:o,dry:o.material});});env={wet:null,bindings,variants:new Map()};environments.set(rig,env);}
  let posed=false,seatState=null;const ensurePose=()=>{if(posed)return;rig.socialEmotes?.restore();rig.fishing?.restore();rig.seater?.restore();rig.idleTurn?.restore();rig.jumper?.restore();rig.runner?.restore();const anim=animationFrame?.animation;const standingStill=anim?.mode==='idle'&&!anim.action&&!animationFrame?.mixamoTurn&&!fishActive;if(standingStill&&(rig.geceGLB||rig.golgeGLB)){rig.locomotionBlend=null;rig.jumpBlend=null;rig.jumpVisualMode='idle';rig.locomotionMode=null;rig.locomotionSnapshot=null;rig.jumpSnapshot=null;}const useEmote=!!(anim?.mode==='idle'&&Number.isFinite(anim.actionTime)&&rig.socialEmotes?.has(anim.action));if(fishActive){try{const ft=anim?.time??pose.faceTime??0;if(rig.geceGLB)rig.update({action:'idle',yaw,phase:0,faceTime:ft,dt,immediate:true});else rig.update({pose:golgeIdlePose(ft),yaw,faceTime:ft,standingIdle:true,idlePose:golgeIdlePose(ft)});const result=rig.fishing.apply(fishingState,{yaw,dt});const tip=result.prop?.tipWorld?.clone().project(camera);rig.fishingVisual={line:!!result.prop?.frame.line,progress:result.prop?.frame.waterProgress??0,tip:tip?[x+tip.x*size/2,y+(ground.y-tip.y)*size/2]:null};stats.activeClip='Fishing '+fishingState.phase;stats.fishingFrames=(stats.fishingFrames||0)+1;posed=true;stats.poseUpdates++;return;}catch(error){rig.fishing.restore();rig.fishingError=String(error);stats.fishingError=String(error);}}const useSeat=!!(rig.seater&&animationFrame?.mixamoSeat&&['sitting','seated','standing'].includes(anim?.action));const requestedJump=anim?.action==='jump'&&Number.isFinite(anim.actionTime)?(anim.jumpVariant==='run'?'runJump':'jump'):null;const jumpKind=requestedJump&&rig.jumper?.has(requestedJump)?requestedJump:null;let useJump=!!jumpKind;const exitJump=rig.wasJumping&&!useJump;const runClock=animationFrame?.mixamoRunning;const runPhase=rig.runner&&anim?.mode==='run'&&!anim.action?(runClock?.active?runClock.phase:anim.gaitPhase):null;const useRun=Number.isFinite(runPhase);const exitRun=rig.wasRunning&&!useRun;if(rig.golgeGLB){const a=animationFrame.animation;const walking=a?.mode==='walk'&&!a.action;const phase=walking?(animationFrame.mixamoWalking?.active?animationFrame.mixamoWalking.phase:a.gaitPhase):null;const standingIdle=a?.mode==='idle'&&(!a.action||useEmote);const faceTime=a?.time??pose.faceTime??0;rig.update({pose:useEmote?golgeIdlePose(faceTime):pose,yaw,faceTime,walkPhase:phase,standingIdle:standingIdle||useRun||useJump||useSeat,idlePose:standingIdle||useRun||useJump||useSeat?golgeIdlePose(faceTime):null,calibratedWalk:!!animationFrame.mixamoWalking?.active,skipWalkEntryBlend:!!(walking&&(exitJump||(rig.runner&&rig.locomotionMode==='run')))});if(walking)stats.golgeMixamoFrames++;}else if(rig.geceGLB){const frame=cityFrameToGece({...animationFrame,yaw},dt);const last=rig.lastAnimationTime,walk=geceWalks.get(id),walking=animationFrame?.mixamoWalking;
   walk?.restore();
   const walkPhase=walking?.active?walking.phase:animationFrame.animation.gaitPhase;
   const useMixamo=walk&&frame.action==='walk'&&Number.isFinite(walkPhase);
   // Mixamo is an overlay on the directional idle base. Do not blend old
   // directional leg rotations into this base or retain a ghost step on stop.
   const exitingMixamo=rig.wasMixamo&&!useMixamo;
   frameUpdate(rig,useMixamo||useRun||useJump||useSeat||useEmote?{...frame,action:'idle',phase:0,immediate:true}:(standingStill||exitingMixamo||exitRun||exitJump)&&frame.action==='idle'?{...frame,immediate:true}:frame,last);
   rig.wasMixamo=!!useMixamo;
   if(useMixamo){try{walk.apply(walkPhase);stats.geceMixamoFrames++;}catch(error){walk.dispose();geceWalks.delete(id);walkingFailed.add(id);stats.geceMixamoFailures++;stats.walkingError=String(error);rig.wasMixamo=false;rig.update({...frame,immediate:true});console.warn('Gece Mixamo playback fallback',error);}}}else{rig.avatar.rotation.y=yaw;rig.applyPose(pose);const clip=walkingClips.get(id),walking=animationFrame?.mixamoWalking;if(clip&&anim?.mode==='walk'&&!anim.action&&walking?.active&&Number.isFinite(walking.phase)){try{clip.sample(walking.phase*clip.duration);stats.mixamoFrames++;}catch(error){clip.dispose();walkingClips.delete(id);walkingFailed.add(id);stats.mixamoFailures++;rig.applyPose(pose);console.warn('Mixamo playback fallback',error);}}}if(useRun){try{rig.runner.apply(runPhase);stats.runningFrames++;}catch(error){rig.runner.dispose();rig.runner=null;stats.runningFailures++;stats.runningError=String(error);if(rig.geceGLB)rig.update({...cityFrameToGece({...animationFrame,yaw},dt),immediate:true});else if(rig.golgeGLB)rig.update({pose,yaw,faceTime:anim.time});console.warn('Shared run playback fallback',error);}}if(useJump){try{rig.jumper.apply(jumpKind,anim.actionTime);stats.jumpingFrames++;if(id==='local'){stats.lastJumpClip=jumpKind==='runJump'?'Running Jump':'Jump';stats.lastJumpTime=anim.actionTime;}}catch(error){rig.jumper.dispose();rig.jumper=null;useJump=false;stats.jumpingFailures++;stats.jumpingError=String(error);if(rig.geceGLB)rig.update({...cityFrameToGece({...animationFrame,yaw},dt),immediate:true});else if(rig.golgeGLB)rig.update({pose,yaw,faceTime:anim.time});console.warn('Shared jump playback fallback',error);}}
   // Procedural rigs are frozen; only the mutable GLB renderer wrappers own run state.
   if(rig.geceGLB||rig.golgeGLB){rig.wasJumping=useJump;rig.wasRunning=useRun&&!!rig.runner;if(id==='local')stats.activeClip=useJump?(jumpKind==='runJump'?'Running Jump':'Jump'):rig.wasRunning?'Treadmill Running':anim?.mode==='walk'&&!anim.action&&(rig.golgeGLB||rig.wasMixamo)?'Walking':anim?.mode==='idle'&&!anim.action?'Idle':'Original '+(anim?.action||anim?.mode||'idle');}if(rig.runner&&(rig.geceGLB||rig.golgeGLB)){const locomotion=anim&&!anim.action?(anim.mode==='run'&&rig.wasRunning?'run':anim.mode==='walk'?'walk':null):null;blendLocomotion(rig,locomotion,anim?.time??0);}if(rig.jumper&&(rig.geceGLB||rig.golgeGLB)){const mode=useJump?'jump':anim?.action||anim?.mode||'idle';blendJump(rig,mode,anim?.time??0);}if(useSeat){try{seatState=rig.seater.apply(anim.action,anim.actionTime);stats.seatingFrames++;stats.activeClip=rig.seater.profile[seatState.kind].name;}catch(error){rig.seater.dispose();rig.seater=null;stats.seatingFailures++;stats.seatingError=String(error);if(rig.geceGLB)rig.update({...cityFrameToGece({...animationFrame,yaw},dt),immediate:true});else if(rig.golgeGLB)rig.update({pose,yaw,faceTime:anim.time});}}
 if(rig.idleTurn&&anim?.mode==='idle'&&!anim.action){
 const turn=animationFrame.mixamoTurn,kind=turn&&rig.idleTurn.has(turn.kind)?turn.kind:'idle';
 if(rig.idleTurn.has(kind)){try{
  const phase=kind==='idle'?anim.time/rig.idleTurn.profile.idle.duration:turn.phase;
  rig.idleTurn.apply(kind,phase);if(kind==='idle')stats.idleFrames++;else stats.turnFrames++;
  if(id==='local'){stats.activeClip=rig.idleTurn.profile[kind].name;if(kind!=='idle')stats.lastTurnClip=stats.activeClip;}
 }catch(error){rig.idleTurn.dispose();rig.idleTurn=null;stats.idleTurnFailures++;stats.idleTurnError=String(error);}}
 }
 if(useEmote){if(rig.socialEmotes.apply(anim.action,anim.actionTime)){stats.emoteFrames=(stats.emoteFrames||0)+1;if(id==='local')stats.activeClip=EMOTE_CLIPS[anim.action].name;}else{stats.emoteFallbacks=(stats.emoteFallbacks||0)+1;if(rig.geceGLB)rig.update({...cityFrameToGece({...animationFrame,yaw},dt),immediate:true});else if(rig.golgeGLB)rig.update({pose,yaw,faceTime:anim.time});}}
 rig.avatar.updateMatrixWorld(true);posedYaw.set(rig,yaw);posed=true;stats.poseUpdates++;};
  const power=Math.round(T.MathUtils.clamp(Number(lighting?.power)||0,0,1)*12)/12,side=Math.round(T.MathUtils.clamp(Number(lighting?.side)||0,-1,1)*8)/8;
  lamp.intensity=power*1.65;lamp.position.set(side*3,2.2,2.5);lamp.updateMatrixWorld(true);
  const night=Math.round(T.MathUtils.clamp(Number(ambient?.night)||0,0,1)*8)/8;
  hemi.intensity=1.12-night*.35;
 mainLight.intensity=2.45-night*.85;
 fill.intensity=.72-night*.20;
 rim.intensity=1.10-night*.18;
 renderer.toneMappingExposure=1.02-night*.10;
  const wet=Math.round(T.MathUtils.clamp(Number(weather?.rain)||0,0,1)*8)/8;
  const appearance=rig.geceGLB?(rig.getEyeStyle?.().revision??0):0;
  const runActive=!!(rig.runner&&animationFrame?.animation?.mode==='run'&&!animationFrame.animation.action);
  const jumpActive=!!(rig.jumper&&animationFrame?.animation?.action==='jump'&&rig.jumper.has(animationFrame.animation.jumpVariant==='run'?'runJump':'jump'));
  const idleKey=rig.idleTurn&&animationFrame?.animation?.mode==='idle'&&!animationFrame.animation.action?(animationFrame.mixamoTurn?.kind??'breathing'):null;
  const seatKey=rig.seater&&animationFrame?.mixamoSeat&&['sitting','seated','standing'].includes(animationFrame?.animation?.action)?animationFrame.animation.action:null;
  const mixamoKey=seatKey??(jumpActive?'jump':runActive?'run':idleKey??((rig.golgeGLB||walkingClips.has(id)||geceWalks.has(id))&&animationFrame?.animation?.mode==='walk'&&!animationFrame.animation.action&&animationFrame?.mixamoWalking?.active?'mixamo':'standard'));
  const portrait=portraitKey(living||portraitEnv);
  const key=fishActive||cacheKey==null?null:(rig.geceGLB?'glb:':rig.golgeGLB?'golge-glb:':'legacy:')+character+':'+(rig.geceGLB?Math.round(yaw*4/Math.PI):yaw)+':'+cacheKey+':'+portrait+':'+power+':'+side+':'+wet+':'+night+':'+desired+':'+appearance+':'+!!living?.motion+':'+mixamoKey+':'+(animationFrame?.animation?.mode??'legacy')+':'+(animationFrame?.animation?.action??'none');
  const modeKey=animationFrame?.animation?.mode;
  const asyncPose=key!==null&&(!raster||raster.canvas.width===desired)&&!fishActive&&!seatAnchor&&
   !animationFrame?.animation?.action&&['walk','run','idle'].includes(modeKey);
  const job=transfers.get(id);
  let waiting=false,forceRead=false;
  if(job?.sync){
   const {gl,n,sync}=job;
   if(!asyncPose||job.n!==desired||(raster&&job.mode!==modeKey))dropTransfer(id);
   else{
    const status=gl.clientWaitSync(sync,0,0);
    if(status===gl.TIMEOUT_EXPIRED&&performance.now()-job.at<10000){
     waiting=true;stats.reused=(stats.reused||0)+1;
    }else if(status===gl.CONDITION_SATISFIED||status===gl.ALREADY_SIGNALED){
     gl.deleteSync(sync);job.sync=null;
     if(readback?.length!==n*n*4)readback=new Uint8Array(n*n*4);
     gl.bindBuffer(gl.PIXEL_PACK_BUFFER,job.buffer);
     try{gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,readback);}
     finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);}
     publish(n,job.key,gl);
     const lag=performance.now()-job.at;
     stats.lastFenceMs=lag;
     // Give input and the compositor a turn before resubmitting to a saturated GPU.
     if(lag>90){job.resumeAt=performance.now()+Math.min(110,lag*.2);waiting=true;}
     stats.completed=(stats.completed||0)+1;
    }else{dropTransfer(id);forceRead=true;}
   }
  }
  if(asyncPose&&job?.mode===modeKey&&raster&&job.resumeAt>performance.now())waiting=true;
  if(waiting||(key!==null&&raster?.key===key)){stats.hits++;}
  else{
   // Cache hits must never resize the shared WebGL surface.
   if(desired!==rasterResolution){rasterResolution=desired;renderer.setSize(desired,desired,false);stats.resolution=desired;stats.resizes++;}
   if(active!==rig){if(active)active.avatar.visible=false;active=rig;rig.avatar.visible=true;}
   detail?.select(rig.detail,targetPixels<=300);
   ensurePose();
   const hairAnim=animationFrame?.animation;
   const hairFrame={time:pose?.faceTime??hairAnim?.time??0,yaw,mode:fishActive?'idle':hairAnim?.mode??'idle',action:fishActive?'fishing':hairAnim?.action??null,phase:hairAnim?.gaitPhase??0};
   if(living?.motion&&living.scene==='city')hairFrame.breeze=(weather?.wind||0)*Math.sin(living.time*1.5-.52*living.origin.x+.27*living.origin.y);
   rig.cityHair?.updateMotion?.(hairFrame);rig.cityClothing?.updateMotion?.(hairFrame);
   // Restore exact dry material parameters and invalidate shader variants when wetness changes.
   if(env.wet!==wet){
    for(const {mesh,dry} of env.bindings){
     if(wet===0){mesh.material=dry;continue;}
     let m=env.variants.get(dry);
     if(!m){m=dry.clone();env.variants.set(dry,m);}
     m.roughness=Math.max(.55,dry.roughness-wet*.15);
     m.clearcoat=Math.min(.28,dry.clearcoat+wet*.13);
     m.needsUpdate=true;mesh.material=m;
    }
    env.wet=wet;stats.materialUpdates++;
   }
   // Explicitly clear color and depth before sequential transparent actor draws.
   renderer.setRenderTarget(null);renderer.clear(true,true,true);
   const rasterStarted=performance.now();
   illuminate(portrait,night,()=>withThreads(rig,env,portrait,()=>
    renderPose(T,rig,fishActive||seatAnchor?null:living,yaw,animationFrame,()=>farmGear.render(scene,rig,farm,yaw,()=>renderer.render(scene,camera),camera,76*sizeFactor))));
   stats.renders++;
   if(renderer.info){
    stats.programs=renderer.info.programs?.length;stats.calls=renderer.info.render.calls;stats.triangles=renderer.info.render.triangles;
    stats.geometries=renderer.info.memory.geometries;stats.textures=renderer.info.memory.textures;
   }
   if(id==='local'&&stats.localFirstRenderMs===undefined)stats.localFirstRenderMs=performance.now()-rasterStarted;
   const gl=renderer.getContext(),n=rasterResolution;
   const beforeRead=performance.now();
   if(forceRead||!asyncPose||!submit(id,gl,n,key,modeKey)){
    if(readback?.length!==n*n*4)readback=new Uint8Array(n*n*4);
    gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,readback);
    publish(n,key,gl);
    stats.blocking=(stats.blocking||0)+1;
   }
   stats.readMs=performance.now()-beforeRead;
   stats.totalReadMs=(stats.totalReadMs||0)+stats.readMs;
  }
  function publish(n,completedKey,gl){
    if(!raster){const canvas=document.createElement('canvas');canvas.width=canvas.height=n;raster={canvas,ctx:canvas.getContext('2d',{willReadFrequently:true}),key:null,pixels:null};rasters.set(id,raster);}
    if(raster.canvas.width!==n){raster.canvas.width=raster.canvas.height=n;raster.pixels=null;}
    if(!raster.pixels)raster.pixels=raster.ctx.createImageData(n,n);
    const dst=raster.pixels.data,premultiplied=gl.getContextAttributes().premultipliedAlpha;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
     const from=((n-1-y)*n+x)*4,to=(y*n+x)*4,a=readback[from+3];
     dst[to+3]=a;
     if(!a){dst[to]=dst[to+1]=dst[to+2]=0;continue;}
     const k=premultiplied?255/a:1;
     // Apply a restrained, alpha-safe grade to the baked GLB colors only.
     // This also adapts unlit facial materials without changing their textures.
     if(rig.geceGLB){
      const r=readback[from]*k,g=readback[from+1]*k,b=readback[from+2]*k;
      const l=.2126*r+.7152*g+.0722*b;
      // Soft peach midtone correction, limited to warm skin-like pixels.
      const smooth=(v)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
      const skin=smooth((r-b-5)/25)*smooth((r-g+4)/18)*smooth((l-65)/65)*smooth((255-l)/35);
      const sat=1.055,shade=1-night*(portrait?.015:.12-.04*skin),warm=power*.035;
      const lift=skin*5*(1-l/255);
      dst[to]=Math.max(0,Math.min(255,Math.round((l+(r-l)*sat)*shade*(1+warm)+skin*7+lift)));
      dst[to+1]=Math.max(0,Math.min(255,Math.round((l+(g-l)*sat)*shade+skin*2+lift)));
      dst[to+2]=Math.max(0,Math.min(255,Math.round((l+(b-l)*sat)*shade*(1+night*.045-warm)-skin*3+lift)));
     }else{
      dst[to]=Math.min(255,Math.round(readback[from]*k));
      dst[to+1]=Math.min(255,Math.round(readback[from+1]*k));
      dst[to+2]=Math.min(255,Math.round(readback[from+2]*k));
     }
    }
    raster.ctx.putImageData(raster.pixels,0,0);raster.key=completedKey;
  }
  if(!raster)return false;
  if(seatAnchor){ensurePose();const hip=rig.pelvis.getWorldPosition(new T.Vector3()).project(camera);const sx=x-hip.x*size/2,sy=y-(ground.y-hip.y)*size/2-(seatState?height*.035:0);if(seatGround&&animationFrame?.mixamoSeat&&[seatGround.x,seatGround.y].every(Number.isFinite)){const w=seatState?.anchor??(animationFrame.animation.action?1:0);x=T.MathUtils.lerp(seatGround.x,sx,w);y=T.MathUtils.lerp(seatGround.y,sy,w);}else{x=sx;y=sy;}}
  // Soft projected ground contact; independent of the cached avatar raster.
  const scale=size/3, lift=Math.max(0,Number(pose.root?.[1])||0),spread=1+Math.min(.7,lift),opacity=Math.max(.12,.42-lift*.5);
  if(!seatAnchor){ctx.save();ctx.translate(x,y);ctx.scale(1,.48);
  const radius=scale*.29*spread,shadow=ctx.createRadialGradient(0,0,0,0,0,radius);
  shadow.addColorStop(0,'rgba(28,19,39,'+opacity+')');shadow.addColorStop(.55,'rgba(28,19,39,'+(opacity*.55)+')');shadow.addColorStop(1,'rgba(28,19,39,0)');
  ctx.fillStyle=shadow;ctx.fillRect(-radius,-radius,radius*2,radius*2);ctx.restore();
  if(lift<.09&&!rig.geceGLB&&!rig.golgeGLB){
   ensurePose();
   for(const {foot} of Object.values(rig.joints)){
    soleCenter.set(0,-.099,.038);foot.localToWorld(soleCenter);
    if(soleCenter.y>.075)continue;
    soleCenter.y=0;soleCenter.project(camera);
    const sx=x+soleCenter.x*size/2,sy=y+(ground.y-soleCenter.y)*size/2,r=scale*.105;
    ctx.save();ctx.translate(sx,sy);ctx.scale(1,.45);const contact=ctx.createRadialGradient(0,0,0,0,0,r);contact.addColorStop(0,'rgba(21,14,31,.42)');contact.addColorStop(1,'rgba(21,14,31,0)');ctx.fillStyle=contact;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
   }
  }
  }
  const image=raster.canvas;
  // Read the same raster used on screen, not the player's collision/approach point.
  if(!raster.head||raster.headKey!==raster.key||raster.key===null){let top=0,mid=raster.canvas.width/2;const n=raster.canvas.width,pixels=raster.pixels?.data;if(pixels){outer:for(let row=0;row<n;row++){let lo=n,hi=-1,count=0;for(let col=0;col<n;col++)if(pixels[(row*n+col)*4+3]>100){lo=Math.min(lo,col);hi=Math.max(hi,col);count++;}if(count>=3){top=row/n;mid=(lo+hi)/2;break outer;}}}raster.head={x:mid/n-.5,y:top};raster.headKey=raster.key;}
  speechAnchors.set(rig,{x:x+raster.head.x*size,y:y-footY+raster.head.y*size});
  if(!seatAnchor&&wetGround&&wet>.15&&lift<.08){ctx.save();ctx.translate(x,y);ctx.scale(1,-.22);ctx.globalAlpha*=wet*.11;ctx.beginPath();ctx.rect(-size/2,-size,size,size);ctx.clip();ctx.drawImage(image,-size/2,-footY,size,size);ctx.restore();}
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,x-size/2,y-footY,size,size);ctx.restore();return true;
 }
 function setEyeStyle(id,style){const rig=actors.get(id);if(!rig?.geceGLB||typeof rig.setEyeStyle!=='function')return false;rig.setEyeStyle(style);return true;}
 function getRunningProfile(id='local',character=null){const actor=actors.get(id);return actor&&(!character||actor.character===character)?actor.runner?.profile??null:null;}
 function getWalkingProfile(id='local',character=null){const actor=actors.get(id);if(character&&actor?.character!==character)return null;if(actor?.golgeGLB)return actor.walkingProfile;const walk=geceWalks.get(id);if(walk)return walk.profile;const clip=walkingClips.get(id);return clip?{modelSpeed:clip.gaitProfiles[0].modelSpeed,duration:clip.duration}:null;}
 function getEyeStyle(id){return actors.get(id)?.getEyeStyle?.()??null;}
 function prepareRemote(id,character='gece',look=null,revision=0){if(disposed||id==='local')return false;character=character==='golge'?'golge':'gece';const key=character+':'+(Number.isSafeInteger(revision)?revision:0)+':'+JSON.stringify(look??null);let rig=actors.get(id);if((rig&&rig.character!==character)||(remoteLooks.has(id)&&remoteLooks.get(id).key!==key)){remove(id);rig=null;}remoteLooks.set(id,{key,look:look??null});if(rig?.geceGLB||rig?.golgeGLB)return true;if(!rig){if(actors.size>=maxActors-(actors.has('local')?0:1))return false;rig=typeof nativeFactory(character)==='function'?createWaitingRig(character):createAvatar30Rig(character);actors.set(id,rig);scene.add(rig.avatar);rig.avatar.visible=false;}if(character==='gece')requestGece(id);else requestGolge(id);return false;}
 function prepareLocal(character='gece'){
  if(disposed)return false;character=character==='golge'?'golge':'gece';if(typeof nativeFactory(character)!=='function')return false;
  let rig=actors.get('local');if(rig&&rig.character!==character){switchLocalCharacter(character);rig=actors.get('local');}
  if(rig?.geceGLB||rig?.golgeGLB)return true;
  if(!rig){if(actors.size>=maxActors)return false;rig=createWaitingRig(character);actors.set('local',rig);scene.add(rig.avatar);}
  if(character==='gece')requestGece('local');else requestGolge('local');return false;
 }
 function prepareGece(id){if(disposed)return false;let rig=actors.get(id);if(rig?.geceGLB)return true;if(!rig){if(actors.size>=maxActors-(actors.has('local')?0:1))return false;rig=typeof geceFactory==='function'?createWaitingRig('gece'):createAvatar30Rig('gece');actors.set(id,rig);scene.add(rig.avatar);rig.avatar.visible=false;}requestGece(id);return false;}
 function dispose(){if(disposed)return;detail?.stop();for(const id of transfers.keys())dropTransfer(id);farmGear.dispose();disposed=true;for(const id of pending.keys())cancelLoad(id);for(const id of actors.keys())remove(id);failed.clear();disposeParked(parkedLocal);parkedLocal=null;renderer.dispose();renderer.forceContextLoss();}
 function getFishing(character){const a=actors.get('local');return a?.character===character&&!a.fishingError?a.fishing??null:null;}
 function getFishingStatus(character){const a=actors.get('local');if(!a||a.character!==character)return {status:'loading'};if(a.fishingError)return {status:'error',error:a.fishingError};return {status:a.fishing?'ready':'loading'};}
 function getFishingVisual(id='local'){return actors.get(id)?.fishingVisual??null;}
 // Shop orbit reuses the actual loaded actor, GPU buffers and context.
 // A dedicated camera only; no loader, second renderer, pose update or model clone.
 const shopCamera=new T.OrthographicCamera(-1.15,1.15,1.15,-1.15,.01,50);
 let shopRaster=null;
 function drawShopPreview(ctx,angle=0,character=null){
  const rig=actors.get('local');
  if(disposed||!rig||!ctx||!Number.isFinite(angle)||renderer.getContext().isContextLost()||(character&&rig.character!==character))return false;
  if(!posedYaw.has(rig))return false;
  detail?.select(rig.detail,false);
  const n=Math.max(512,Math.min(640,Math.ceil(Math.max(ctx.canvas.width,ctx.canvas.height)/64)*64)),lights=[hemi,mainLight,fill,rim,lamp],intensities=lights.map(l=>l.intensity),exposure=renderer.toneMappingExposure;
  const visibility=Array.from(actors.values(),a=>[a.avatar,a.avatar.visible]);
  const target=renderer.getRenderTarget(),oldSize=renderer.getSize(new T.Vector2());
  try{
   if(oldSize.x!==n||oldSize.y!==n)renderer.setSize(n,n,false);
   for(const [avatar] of visibility)avatar.visible=avatar===rig.avatar;
   [1.12,2.45,.72,1.10,0].forEach((v,i)=>{lights[i].intensity=v;});renderer.toneMappingExposure=1.02;
   const yaw=(posedYaw.get(rig)??0)+angle,center=(Number(rig.modelHeight)||1.75)*.52;
   shopCamera.position.set(Math.sin(yaw)*6,center+1.05,Math.cos(yaw)*6);shopCamera.lookAt(0,center,0);shopCamera.updateMatrixWorld(true);
   renderer.setRenderTarget(null);renderer.clear(true,true,true);renderer.render(scene,shopCamera);
   // Copy synchronously before the next city frame. Use the same alpha-safe
   // readback strategy as the city renderer for mobile browser compatibility.
   if(!shopRaster||shopRaster.canvas.width!==n){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
    const c=canvas.getContext('2d',{willReadFrequently:true});shopRaster={canvas,c,bytes:new Uint8Array(n*n*4),pixels:c.createImageData(n,n)};
   }
   const gl=renderer.getContext(),src=shopRaster.bytes,dst=shopRaster.pixels.data,premultiplied=gl.getContextAttributes().premultipliedAlpha;
   gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,src);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=((n-1-y)*n+x)*4,j=(y*n+x)*4,a=src[i+3],k=a&&premultiplied?255/a:1;
    dst[j]=a?Math.min(255,Math.round(src[i]*k)):0;dst[j+1]=a?Math.min(255,Math.round(src[i+1]*k)):0;dst[j+2]=a?Math.min(255,Math.round(src[i+2]*k)):0;dst[j+3]=a;
   }
   shopRaster.c.putImageData(shopRaster.pixels,0,0);
   const w=ctx.canvas.width,h=ctx.canvas.height,size=Math.min(w,h);
   ctx.save();try{ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(shopRaster.canvas,(w-size)/2,(h-size)/2,size,size);}finally{ctx.restore();}
   stats.shopPreviewResolution=n;stats.shopPreviewFrames=(stats.shopPreviewFrames||0)+1;stats.shopPreviewFaceCore=rig.faceCoreActive===true;
   return true;
  }catch(error){stats.shopPreviewError=String(error);return false;}
  finally{for(const [avatar,visible] of visibility)avatar.visible=visible;lights.forEach((l,i)=>{l.intensity=intensities[i];});renderer.toneMappingExposure=exposure;if(oldSize.x!==n||oldSize.y!==n)renderer.setSize(oldSize.x,oldSize.y,false);renderer.setRenderTarget(target);}
 }
 // Read the already rendered local avatar without changing animation, rig or WebGL state.
 function drawPreview(ctx,x,y,width,height){
  const r=rasters.get('local');if(disposed||!r?.canvas||!ctx||![x,y,width,height].every(Number.isFinite)||width<=0||height<=0)return false;
  const size=Math.min(width,height);ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(r.canvas,x+(width-size)/2,y+(height-size)/2,size,size);ctx.restore();return true;
 }
 return Object.freeze({draw,drawPreview,drawShopPreview,remove,switchLocalCharacter,invalidateLocalLook,dispose,getSpeechAnchor(id='local'){return speechAnchors.get(actors.get(id))??null;},getActorStatus(id='local'){const a=actors.get(id);return failed.has(id)?'error':a?.geceGLB||a?.golgeGLB?'ready':'loading';},prepareLocal,prepareGece,prepareRemote,getFishing,getFishingStatus,getFishingVisual,setEyeStyle,getEyeStyle,getWalkingProfile,getRunningProfile,get actorCount(){return actors.size;},get stats(){return {...stats,actors:actors.size,pending:pending.size,failed:failed.size,queue:[...transfers.values()].filter(j=>j.sync).length};}});
}

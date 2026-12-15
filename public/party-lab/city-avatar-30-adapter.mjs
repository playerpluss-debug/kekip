// Opt-in motion bridge: consumes actual collision-resolved projected displacement.
// Does not move the player, alter the world, or replace the renderer.
import {createMotionController,plantedFootSpeed,advanceYaw,bodyBalance,applyBodyBalance,applyTurnBalance,emotePose,idlePose,walkPose,runPose,seatedPose,jumpPose,WALK,RUN} from './avatar30-motion.mjs?v=181';
export function remoteCityPose(mode,phase,time,seated=false,emote=null,jump=null){
 if(seated)return seatedPose(time);
 if(jump)return jumpPose(jump.age,jump.variant);
 if(emote)return emotePose(emote.age,emote.kind);
 return mode==='walk'?walkPose(phase*WALK.cycle):mode==='run'?runPose(phase*RUN.cycle):idlePose(time);
}
export function createCityAvatar30Adapter({height=108,depth=.28,modelHeight=1.75}={}){
 if(![height,depth,modelHeight].every(v=>Number.isFinite(v)&&v>0))throw new RangeError('Invalid city avatar scale');
 const motion=createMotionController();let yaw=0,target=0,previous={x:0,z:0},balance={pitch:0,roll:0},stationaryTurn=null;
 // Optional Mixamo clock. Its phase is driven by collision-resolved distance,
 // not elapsed time or raw keyboard input. The existing pose stays untouched.
 let walkingProfile=null,walkingPhase=0,walkingActive=false,runningProfile=null,runningPhase=0,runningActive=false;
 function setRunningProfile(profile){const speed=profile?.modelSpeed,duration=profile?.duration;if(!Number.isFinite(speed)||speed<.1||speed>6||!Number.isFinite(duration)||duration<.2||duration>5){runningProfile=null;runningPhase=0;runningActive=false;return false;}if(runningProfile?.modelSpeed===speed&&runningProfile?.duration===duration)return true;runningProfile={modelSpeed:speed,duration};runningPhase=0;runningActive=false;return true;}
 function setWalkingProfile(profile){
  if(profile==null){walkingProfile=null;walkingPhase=0;walkingActive=false;return false;}
  const {modelSpeed,duration}=profile;
  if(!Number.isFinite(modelSpeed)||modelSpeed<.1||modelSpeed>3||!Number.isFinite(duration)||duration<.2||duration>5){walkingProfile=null;walkingPhase=0;walkingActive=false;return false;}
  if(walkingProfile?.modelSpeed===modelSpeed&&walkingProfile?.duration===duration)return true;
  walkingProfile={modelSpeed,duration};walkingPhase=0;walkingActive=false;return true;
 }
 // Match the local analog input to the measured stride in the experimental
 // mode. The same reduced input goes to the authoritative online simulation.
 // Default movement, run speed and collision processing are not modified.
 function limitWalkingInput({x,y,run=false,profile,project,worldSpeed,maxRate=1.65,allowRunning=false}={}){
  if(![x,y].every(Number.isFinite))throw new TypeError('Invalid input');
  const unchanged={x,y};
  if((run&&!allowRunning)||!profile||typeof project!=='function'||!Number.isFinite(worldSpeed)||worldSpeed<=0||!Number.isFinite(maxRate)||maxRate<=0||maxRate>2||!Number.isFinite(profile.modelSpeed)||profile.modelSpeed<.1||profile.modelSpeed>(allowRunning?6:3))return unchanged;
  const length=Math.hypot(x,y);if(!length)return unchanged;
  const magnitude=Math.min(1,length),wx=(x+y)/(Math.SQRT2*length)*worldSpeed*magnitude,wy=(y-x)/(Math.SQRT2*length)*worldSpeed*magnitude;
  const a=project(0,0),b=project(wx,wy);
  const modelSpeed=Math.hypot(b.x-a.x,(b.y-a.y)/depth)*modelHeight/height;
  if(!Number.isFinite(modelSpeed)||modelSpeed<=0||modelSpeed<=profile.modelSpeed*maxRate)return unchanged;
  const factor=profile.modelSpeed*maxRate/modelSpeed*magnitude/length;
  return {x:x*factor,y:y*factor};
 }
 function reset(){motion.cancelAction();motion.setMode('idle');motion.setGaitRate(0);target=yaw;previous={x:0,z:0};balance={pitch:0,roll:0};walkingPhase=0;walkingActive=false;runningPhase=0;runningActive=false;stationaryTurn=null;}
 function advance({dx=0,dy=0,dt=0,run=false,seated=false,facing=null,activity=null,intentYaw=null,idleTurn=false,movementIntent=null}={}){
  if(![dx,dy,dt].every(Number.isFinite)||dt<=0||dt>.1||Math.hypot(dx,dy/depth)>height*.75){reset();return null;}
  if(seated){if(!motion.seated||motion.action==='standing'){motion.cancelAction();motion.sit();}if(Number.isFinite(facing))yaw=target=facing;dx=dy=0;}else if(motion.seated)motion.stand();
  if(!seated&&activity){if(Number.isFinite(facing))yaw=target=facing;dx=dy=0;if(activity==='fish'&&!motion.activity&&!motion.seated){if(motion.action)motion.cancelAction();motion.startActivity('cast');}else if(activity!=='fish'&&motion.activity)motion.stopActivity();}else if(motion.activity)motion.stopActivity();
  // A released local control is authoritative for the visual gait. Network
  // reconciliation and subpixel drift must not leave a foot in a walk sample.
  if(movementIntent===false&&!seated&&!activity)dx=dy=0;
  const x=dx*modelHeight/height,z=dy/depth*modelHeight/height,distance=Math.hypot(x,z);
  const speed=distance/dt,mode=distance>.00001&&speed>.015?(run?'run':'walk'):'idle';
  if(mode!=='idle')target=Math.atan2(x,z);
  else if(idleTurn&&!seated&&!activity&&!motion.action&&Number.isFinite(intentYaw))target=intentYaw;
  const released=mode==='idle'&&(movementIntent===false||!Number.isFinite(intentYaw))&&!seated&&!activity&&!motion.action;
  if(released){target=yaw;stationaryTurn=null;}
  const errorBefore=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));
  if(idleTurn&&mode==='idle'&&!released&&!seated&&!activity&&!motion.action){
   if(Math.abs(errorBefore)>.14){
    const kind=errorBefore>0?'left':'right';
    if(!stationaryTurn||stationaryTurn.kind!==kind||Math.abs(Math.atan2(Math.sin(target-stationaryTurn.target),Math.cos(target-stationaryTurn.target)))>.2)stationaryTurn={kind,target,time:0,duration:Math.max(.18,Math.min(.55,Math.abs(errorBefore)/10+.12))};
   }
   if(stationaryTurn){stationaryTurn.time+=dt;if(stationaryTurn.time>=stationaryTurn.duration)stationaryTurn=null;}
  }else stationaryTurn=null;
  yaw=advanceYaw(yaw,target,dt);
  const velocity={x:x/dt,z:z/dt},desired=bodyBalance(previous,velocity,yaw,dt),blend=1-Math.exp(-10*dt);
  balance={pitch:balance.pitch+(desired.pitch-balance.pitch)*blend,roll:balance.roll+(desired.roll-balance.roll)*blend};previous=velocity;
  if(released){balance={pitch:0,roll:0};previous={x:0,z:0};}
  const nominal=plantedFootSpeed(mode),rate=nominal>0?Math.min(1,speed/nominal):0;
  motion.setMode(mode);motion.setGaitRate(rate);
  const raw=motion.update(dt),headingError=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));
  const pose=motion.action?raw:released?idlePose(motion.time):applyTurnBalance(applyBodyBalance(raw,balance),headingError,speed);
  // Only walking without an activity is eligible; stop the Mixamo clock
  // when blocked, seated, jumping, running, or travelling too fast for the clip.
  const walkingRate=walkingProfile?speed/walkingProfile.modelSpeed:0;
  const eligible=!!walkingProfile&&mode==='walk'&&!motion.action&&!seated&&!activity;
  if(eligible){
   if(!walkingActive)walkingPhase=runningActive?runningPhase:motion.gaitPhase;
   else walkingPhase=(walkingPhase+Math.min(distance,2*dt*walkingProfile.modelSpeed)/(walkingProfile.modelSpeed*walkingProfile.duration))%1;
  }
  const runRate=runningProfile?speed/runningProfile.modelSpeed:0;
  const runEligible=!!runningProfile&&mode==='run'&&!motion.action&&!seated&&!activity;
  if(runEligible){if(!runningActive)runningPhase=walkingActive?walkingPhase:motion.gaitPhase;runningPhase=(runningPhase+Math.min(distance,2*dt*runningProfile.modelSpeed)/(runningProfile.modelSpeed*runningProfile.duration))%1;}
  runningActive=runEligible;walkingActive=eligible;
  return {pose,yaw,mode,rate,speed,distance,mixamoTurn:stationaryTurn?{kind:stationaryTurn.kind,phase:stationaryTurn.time/stationaryTurn.duration}:null,phase:motion.gaitPhase,action:motion.action,...(runningProfile?{mixamoRunning:{active:runEligible,phase:runningPhase,rate:runEligible?runRate:0}}:{}),...(walkingProfile?{mixamoWalking:{active:eligible,phase:walkingPhase,rate:eligible?walkingRate:0}}:{}),animation:{mode:motion.mode,action:motion.action,time:motion.time,actionTime:motion.actionTime,gaitPhase:motion.gaitPhase,jumpVariant:motion.jumpVariant}};
 }
 return Object.freeze({advance,reset,emotePose,remoteCityPose,jump:motion.jump,get jumpVariant(){return motion.jumpVariant;},setWalkingProfile,setRunningProfile,limitWalkingInput});
}

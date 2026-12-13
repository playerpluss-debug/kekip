// Home uses the same native GLB and Mixamo layers as City, not a second rig.
import * as motion from './avatar30-motion.mjs?v=181';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=n=>((n%1)+1)%1;
export const HOME_ACTIONS=Object.freeze(['idle','walk','run','jump','runJump','sit','stand','lie','turnLeft','turnRight','edit']);
export function gaitPhase(phase,distance,profile,scale=1){const stride=(profile?.modelSpeed||1.1)*(profile?.duration||1.12)*scale;return wrap(phase+Math.max(0,distance)/Math.max(.08,stride))}
export async function prepareHomeMotion(actor,{signal,onProgress=()=>{}}={}){
 const kind=actor.character, layers={},errors={};
 const specs=[...(kind==='gece'?[['walk','./gece-city-walking.mjs?v=4','createGeceCityWalking']]:[]),['run','./avatar30-city-running.mjs?v=3','createCityRunning'],['jump','./avatar30-city-jumping.mjs?v=4','createCityJumping'],['idle','./avatar30-city-idle-turn.mjs?v=1','createCityIdleTurn'],['seat','./avatar30-city-seating.mjs?v=1','createCitySeating']];
 function restore(){for(const l of Object.values(layers))l.restore()}
 function disposeLayers(){for(const l of Object.values(layers))l.dispose()}
 try{
  for(const [key,url,factory] of specs){if(signal?.aborted)throw Error('Home motion cancelled');onProgress(key);await new Promise(r=>setTimeout(r,0));try{const m=await import(url);if(signal?.aborted)throw Error('Home motion cancelled');layers[key]=m[factory](actor)}catch(e){if(signal?.aborted)throw e;errors[key]=String(e);console.warn('Home Mixamo '+key+' fallback',e)}}
 }catch(e){disposeLayers();throw e}
 const walkProfile=kind==='gece'?layers.walk?.profile:actor.walkingProfile,runProfile=layers.run?.profile;
 let last='',closed=false;
 function play({action='idle',yaw=0,phase=0,time=0,actionTime=0,dt=0}={}){
  if(closed)return null;restore();
  const walking=action==='walk',running=action==='run',jumping=action==='jump'||action==='runJump',seating=action==='sit'||action==='stand',turning=action==='turnLeft'||action==='turnRight';
  const seatAction=action==='stand'?'standing':actionTime<motion.SEAT.duration?'sitting':'seated';
  const layer=walking&&kind==='gece'?layers.walk:running?layers.run:jumping&&layers.jump?.has(action)?layers.jump:seating?layers.seat:turning||action==='idle'?layers.idle:null;
  const idle=motion.idlePose(time);
  if(kind==='gece'){const native=layer?'idle':walking?'walk':running?'run':seating?'seated':jumping?'jump':'idle';actor.update({action:native,yaw,phase:walking||running?phase:time/4.2,faceTime:time,dt,immediate:!!layer||last!==action})}
  else actor.update({pose:layer||walking||action==='idle'?idle:seating?motion.seatedPose(actionTime):jumping?motion.jumpPose(actionTime,action==='runJump'?'run':'idle'):running?motion.runPose(phase):idle,yaw,faceTime:time,walkPhase:walking?phase:null,standingIdle:!!layer||action==='idle',idlePose:idle,calibratedWalk:true,skipWalkEntryBlend:last==='run'||last==='jump'||last==='runJump'});
  let seatState=null;
  try{if(walking&&kind==='gece'&&layer)layer.apply(phase);else if(running&&layer)layer.apply(phase);else if(jumping&&layer)layer.apply(action,actionTime);else if(seating&&layer)seatState=layer.apply(seatAction,actionTime);else if(layer&&action==='idle'&&layer.has('idle'))layer.apply('idle',time/layer.profile.idle.duration);else if(layer&&turning){const k=action==='turnLeft'?'left':'right';if(layer.has(k))layer.apply(k,clamp(actionTime/layer.profile[k].duration,0,1))}}catch(e){layer?.restore();console.warn('Home Mixamo playback',e)}
  last=action;return seatState;
 }
 return Object.freeze({walkProfile,runProfile,errors:Object.freeze(errors),profiles:Object.freeze(Object.fromEntries(Object.entries(layers).map(([k,v])=>[k,v.profile]))),play,restore,dispose(){if(closed)return;closed=true;disposeLayers()}});
}
export {motion};

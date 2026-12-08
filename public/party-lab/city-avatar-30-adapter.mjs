// Opt-in motion bridge: consumes actual collision-resolved projected displacement.
// Does not move the player, alter the world, or replace the renderer.
import {createMotionController,plantedFootSpeed,advanceYaw} from './avatar30-motion.mjs?v=28';
export function createCityAvatar30Adapter({height=108,depth=.28,modelHeight=1.75}={}){
 if(![height,depth,modelHeight].every(v=>Number.isFinite(v)&&v>0))throw new RangeError('Invalid city avatar scale');
 const motion=createMotionController();let yaw=0;
 function reset(){motion.cancelAction();motion.setMode('idle');motion.setGaitRate(0);}
 function advance({dx=0,dy=0,dt=0,run=false}={}){
  if(![dx,dy,dt].every(Number.isFinite)||dt<=0||dt>.1||Math.hypot(dx,dy/depth)>height*.75){reset();return null;}
  const x=dx*modelHeight/height,z=dy/depth*modelHeight/height,distance=Math.hypot(x,z);
  const speed=distance/dt,mode=distance>.00001?(run?'run':'walk'):'idle';
  if(mode!=='idle')yaw=advanceYaw(yaw,Math.atan2(x,z),dt);
  const nominal=plantedFootSpeed(mode),rate=nominal>0?Math.min(1,speed/nominal):0;
  motion.setMode(mode);motion.setGaitRate(rate);
  return {pose:motion.update(dt),yaw,mode,rate,speed,distance,phase:motion.gaitPhase};
 }
 return Object.freeze({advance,reset});
}

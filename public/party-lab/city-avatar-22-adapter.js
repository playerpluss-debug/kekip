/* Opt-in Avatar Core 22 city adapter. Never changes account cosmetics or world movement. */
(function(root,factory){
 const core=typeof module==='object'&&module.exports?require('./avatar-core-shared.js'):root.KEKIPAvatarCore;
 const api=factory(core);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPCityAvatar22=api;
})(globalThis,core=>{
 'use strict';
 const HEIGHT=140,DEPTH=.28,TAU=Math.PI*2;
 const wrap=n=>((n%TAU)+TAU)%TAU;
 function advance(previous,{dx=0,dy=0,dt=0,run=false,height=HEIGHT,reset=false}={}){
  const old=previous||{dir:'front',angle:0,phase:0,walk:0,run:0};
  if(reset||!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(dt)||dt<=0||dt>.1||!Number.isFinite(height)||height<=0)
   return {...old,walk:0,run:0,speed:0,mode:'idle',distance:0};
  // dx/dy are actual projected displacement, before camera and zoom.
  const px=dx,py=dy/DEPTH,distance=Math.hypot(px,py);
  if(distance>height*.75)return {...old,walk:0,run:0,speed:0,mode:'idle',distance:0};
  const moving=distance>.001,mode=moving?(run?'run':'walk'):'idle';
  const blend=core.advanceMotion(old,mode,dt);
  const target=moving?wrap(Math.atan2(-px,py)):old.angle;
  const delta=((target-old.angle+Math.PI+TAU)%TAU)-Math.PI;
  const angle=wrap(old.angle+Math.sign(delta)*Math.min(Math.abs(delta),Math.PI*3*dt));
  const stride=4*(.095*blend.walk+.155*blend.run)*height;
  // At steady speed and direction, stance travel cancels root travel exactly.
  // Turning and changing stride are intentionally left for world-space foot IK.
  const forward=Math.max(0,-Math.sin(angle)*px+Math.cos(angle)*py);
  const phase=moving&&stride>1e-6?(old.phase+forward/stride)%1:old.phase;
  return {...blend,phase,angle,dir:core.direction(px,py,old.dir),distance,mode};
 }
 return Object.freeze({advance,HEIGHT,DEPTH});
});

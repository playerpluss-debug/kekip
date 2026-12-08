/* Opt-in Avatar Core 22 city adapter. Never changes account cosmetics or world movement. */
(function(root,factory){
 const core=typeof module==='object'&&module.exports?require('./avatar-core-shared.js'):root.KEKIPAvatarCore;
 const api=factory(core);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPCityAvatar22=api;
})(globalThis,core=>{
 'use strict';
 const HEIGHT=140,DEPTH=.28,TAU=Math.PI*2;
 const wrap=n=>((n%TAU)+TAU)%TAU;
 function footTargets(old,next,px,py,dt,height){
  const nominal=core.rig(next.dir,next.mode,next.phase,height,next);
  const c=Math.cos(next.angle),s=Math.sin(next.angle),pc=Math.cos(old.angle),ps=Math.sin(old.angle);
  const result={},contacts={};
  for(const side of ['left','right']){
   const foot=nominal.worldJoints[side+'Foot'],hip=nominal.worldJoints[side+'Hip'];
   const planted=nominal.feet[side].planted;
   const prev=old.contacts?.[side];
   let x=foot.x,z=foot.z;
   if(prev){
    // Keep previous ground contact in world space, then inverse-rotate it into the new rig.
    const wx=pc*prev.x-ps*prev.z-px/height,wz=ps*prev.x+pc*prev.z-py/height;
    const lx=c*wx+s*wz,lz=-s*wx+c*wz;
    if(planted&&prev.planted){x=lx;z=lz;}
    else if(!planted){
     // On liftoff carry the prior correction, then fade it during swing.
     const k=Math.exp(-dt/.055);
     const ox=pc*prev.ox-ps*prev.oz,oz=ps*prev.ox+pc*prev.oz;
     x+=(c*ox+s*oz)*k;z+=(-s*ox+c*oz)*k;
    }
    // Release a stopped character toward its natural standing stance.
    if(next.mode==='idle'){
     const k=1-Math.exp(-dt/.12);x+=(foot.x-x)*k;z+=(foot.z-z)*k;
    }
   }
   const dx=x-foot.x,dz=z-foot.z,d=Math.hypot(dx,dz),cap=.09;
   if(d>cap){x=foot.x+dx*cap/d;z=foot.z+dz*cap/d;}
   const safe=core.reachableFoot(hip,{x,y:foot.y,z});
   result[side]={x:safe.x,z:safe.z};
   contacts[side]={...result[side],ox:safe.x-foot.x,oz:safe.z-foot.z,planted};
  }
  return {footOverrides:result,contacts};
 }
 function advance(previous,{dx=0,dy=0,dt=0,run=false,height=HEIGHT,reset=false}={}){
  const old=previous||{dir:'front',angle:0,phase:0,walk:0,run:0};
  if(reset||!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(dt)||dt<=0||dt>.1||!Number.isFinite(height)||height<=0)
   return {...old,walk:0,run:0,speed:0,mode:'idle',distance:0,contacts:null,footOverrides:null};
  // dx/dy are actual projected displacement, before camera and zoom.
  const px=dx,py=dy/DEPTH,distance=Math.hypot(px,py);
  if(distance>height*.75)return {...old,walk:0,run:0,speed:0,mode:'idle',distance:0,contacts:null,footOverrides:null};
  const moving=distance>.001,mode=moving?(run?'run':'walk'):'idle';
  const blend=core.advanceMotion(old,mode,dt);
  const target=moving?wrap(Math.atan2(-px,py)):old.angle;
  const delta=((target-old.angle+Math.PI+TAU)%TAU)-Math.PI;
  const angle=wrap(old.angle+Math.sign(delta)*Math.min(Math.abs(delta),Math.PI*3*dt));
  const stride=4*(.095*blend.walk+.155*blend.run)*height;
  // At steady speed and direction, stance travel cancels root travel exactly.
  // Bounded world-space contact correction below handles turning and stride changes.
  const forward=Math.max(0,-Math.sin(angle)*px+Math.cos(angle)*py);
  const phase=moving&&stride>1e-6?(old.phase+forward/stride)%1:old.phase;
  const next={...blend,phase,angle,dir:core.direction(px,py,old.dir),distance,mode};
  // Once standing contacts have converged, skip rebuilding the full joint rig.
  if(mode==='idle'&&blend.walk===0&&blend.run===0){
   const settled=old.contacts&&['left','right'].every(side=>{
    const f=old.contacts[side];return f&&Math.hypot(f.ox,f.oz)<.0001;
   });
   if(settled||!old.contacts)return {...next,contacts:null,footOverrides:null};
  }
  return {...next,...footTargets(old,next,px,py,dt,height)};
 }
 return Object.freeze({advance,footTargets,HEIGHT,DEPTH});
});

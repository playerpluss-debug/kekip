import {CARD_MS} from './crown-stunts.mjs';
// Pure camera framing policy for the live Crown board. Distances are in
// scene units, not screen pixels; portrait framing protects nearby tiles.
export function boardCameraFrame({aspect=1.6,fov=39,phase='idle'}={}){
 const a=Number.isFinite(aspect)?Math.max(.35,Math.min(3,aspect)):1.6;
 const f=Number.isFinite(fov)?Math.max(25,Math.min(70,fov)):39;
 const profiles={idle:[9.2,5.4,.69,.98,.10],roll:[7.2,4.8,.61,1.10,0],walk:[9.4,5.8,.67,1.02,.26],arrival:[8.0,5.2,.63,1.10,0],fork:[12.2,8,.78,.85,0]};
 const [height,width,elevation,targetY,lead]=profiles[phase]??profiles.idle;
 const visibleHeight=Math.max(height,width/a);
 const distance=Math.min(40,Math.max(9,visibleHeight/(2*Math.tan(f*Math.PI/360))));
 return {distance,elevation,targetY,lead};
}
export function cameraEase(dt,reduced=false){
 return reduced?1:1-Math.exp(-8*Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0)));
}

 // Visual-only event windows. They are driven by fresh authoritative cues,
 // and never delay a roll, alter a pawn position or restart on a snapshot.
 export function boardEventShot({kind,elapsed,distance=0,aspect=1.6}={}){
  if(!Number.isFinite(elapsed)||elapsed<0)return null;
  const duration=kind==='crown'?1800:kind==='card'?CARD_MS:kind==='landing'?950:0;
  if(!duration||elapsed>=duration)return null;
  const u=elapsed/duration,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const weight=smooth(u/.20)*smooth((1-u)/.24);
  const together=kind==='card'&&Number.isFinite(distance)&&distance>0&&distance<=7;
  const frame=boardCameraFrame({aspect,phase:'roll'});
  return {weight,duration,together,mix:together?.42*smooth((u-.12)/.28):0,
   distance:Math.max(9,frame.distance+(together?distance*.85:0)),
   elevation:kind==='crown'?.58:.62,targetY:kind==='crown'?1.65:1.24};
 }
 export function cardBodyPose(id,u,recipient=false,blocked=false){
  if(!Number.isInteger(id)||id<0||id>17||!Number.isFinite(u)||u<=0||u>=1)return null;
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  const v=recipient?(u-.35)/.65:u;
  if(v<=0)return null;
  const envelope=smooth(v/.22)*smooth((1-v)/.28),wave=Math.sin(Math.PI*v);
  if(recipient)return {lift:blocked?0:id===3?.20*wave:0,lean:(blocked?-.11:.15)*envelope,pitch:(blocked?.10:-.10)*envelope};
  const profiles=[[.12,-.08,.06],[.34,-.13,-.08],[.02,.13,.10],[.18,-.14,0],[0,-.07,.09],[.06,.15,.12],[.16,-.06,-.08],[.10,.12,.05],[0,.08,.17],[.08,-.10,.10],[.17,-.14,.08],[.01,.06,.16],[.14,.02,-.06],[.19,-.12,.09],[.22,.01,.06],[.23,-.12,-.08],[.1,-.15,-.12],[.08,.07,.05]];
  const [lift,lean,pitch]=profiles[id]??profiles[id===11?8:id===12?6:2];return {lift:lift*wave,lean:lean*envelope,pitch:pitch*envelope};
 }

// A readable action axis: look across two nearby pawns from the side
// nearest the current view. Wide attacks keep the caster and contact area
// readable without zooming out until the characters become specks.
export function flightProgress(id,u){
 const release=id===16?.32:.26;
 const v=Math.min(1,Math.max(0,(u-release)/(.62-release)));
 return v*v*(3-2*v);
}
// Track the launched model until contact, then hold the victim before returning.
export function targetedShot(id,elapsed,aspect){
 const u=Math.max(0,elapsed)/CARD_MS;
 if(u>=1.23)return null;
 const smooth=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)};
 const progress=flightProgress(id,u);
 const lift=[2,10,13,16].includes(id)?(id===16?.54:1.65)*Math.sin(Math.PI*progress):0;
 return {progress,lift,weight:smooth(u/.22)*smooth((1.23-u)/.28),
  duration:CARD_MS,targetY:1.12+lift,elevation:.62,distance:boardCameraFrame({aspect,phase:'roll'}).distance};
}
export function combatPairFrame({dx,dz,viewX,viewZ,aspect=1.6,progress=0,distance=0}={}){
 if(![dx,dz,viewX,viewZ,aspect,progress,distance].every(Number.isFinite))return null;
 const span=Math.hypot(dx,dz),view=Math.hypot(viewX,viewZ);
 if(span<.1||view<.001)return null;
 const a=Math.max(.35,Math.min(3,aspect)),u=Math.max(0,Math.min(1,progress));
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const fx=viewX/view,fz=viewZ/view;
 let nx=-dz/span,nz=dx/span;if(nx*fx+nz*fz<0){nx=-nx;nz=-nz}
 // Prefer a slightly oblique shot in portrait instead of excessive zoom.
 const blend=a<.72?.42:.76;
 nx=nx*blend+fx*(1-blend);nz=nz*blend+fz*(1-blend);
 const normal=Math.hypot(nx,nz);nx/=normal;nz/=normal;
 const close=span<=Math.max(7,Math.min(13,9*a)),mix=close?.5*smooth(u/.32):smooth((u-.27)/.35);
 const width=Math.abs(dx*nz-dz*nx)+3.2;
 const fit=width/(2*Math.tan(39*Math.PI/360)*a);
 const zoom=close?Math.min(40,Math.max(distance,fit)):Math.min(30,Math.max(distance,11+Math.min(span,16)*.28));
 return {nx,nz,mix,distance:zoom,close,elevation:close?.62:.68};
}

// Explicit inspection glides are time-based, independent of render FPS.
export function inspectionGlide(elapsed,distance,reduced=false){
 const span=Number.isFinite(distance)?Math.max(0,distance):0;
 const duration=reduced?0:Math.max(280,Math.min(520,280+span*4));
 const u=duration===0?1:Math.max(0,Math.min(1,(Number.isFinite(elapsed)?elapsed:0)/duration));
 return {duration,weight:u*u*(3-2*u),done:u>=1};
}

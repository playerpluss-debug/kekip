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
  const duration=kind==='crown'?1800:kind==='card'?1200:kind==='landing'?950:0;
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

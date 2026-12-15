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

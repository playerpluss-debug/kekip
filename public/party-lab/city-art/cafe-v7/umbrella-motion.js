/* KEKIP 19.1.8.8 — staged umbrella renderer; coordinates in original sprite pixels. */
(function(root){
function pose(t,wind=0,reduced=false){
 const time=Number.isFinite(t)?t:0,w=reduced?0:Math.max(0,Math.min(1,Number(wind)||0));
 const gust=.72+.28*Math.sin(time/2100);
 return {angle:w*gust*(Math.sin(time/1050)*.022+Math.sin(time/460)*.008),shift:0,breath:w*gust*Math.sin(time/780)*.009};
}
// Cache the amber halo once; the stationary pole and canopy pivot remain aligned.
let glowBrush=null;
function bulbGlow(ctx,x,y,n){
 if(!glowBrush&&root.document?.createElement){
  const cv=root.document.createElement('canvas');cv.width=cv.height=52;const c=cv.getContext('2d');
  if(c){const gr=c.createRadialGradient(26,26,0,26,26,26);gr.addColorStop(0,'rgba(255,207,112,.70)');gr.addColorStop(.4,'rgba(255,184,91,.23)');gr.addColorStop(1,'rgba(255,184,91,0)');c.fillStyle=gr;c.fillRect(0,0,52,52);glowBrush=cv;}
 }
 ctx.save();try{
  if(glowBrush){ctx.globalAlpha*=n;ctx.drawImage(glowBrush,x-15,y-15,30,30);}
  else{const gr=ctx.createRadialGradient(x,y,0,x,y,13);gr.addColorStop(0,'rgba(255,202,94,'+n*.65+')');gr.addColorStop(1,'rgba(255,202,94,0)');ctx.fillStyle=gr;ctx.fillRect(x-13,y-13,26,26);}
 }finally{ctx.restore();}
}
function paint(ctx,images,spec,x,y,width,t,wind,night,reduced=false){
 if(!images.cloth||!images.pole||!spec||width<=0)return false;
 const s=width/spec.canvas[0],h=spec.canvas[1]*s,px=spec.pivot[0],py=spec.pivot[1],m=pose(t,wind,reduced),n=Math.max(0,Math.min(1,Number(night)||0));
 const lift=spec.canvas[0]*.34;ctx.save();ctx.translate(x-width/2,y-h);ctx.scale(s,s);/* Canopy only: the table renderer draws a continuous pole separately. */ctx.translate(0,-lift);ctx.translate(px+m.shift,py);ctx.rotate(m.angle);ctx.scale(1+m.breath,1-m.breath*.45);ctx.translate(-px,-py);ctx.drawImage(images.cloth,0,0);
 for(const [bx,by] of spec.bulbs){ctx.fillStyle='#6f5944';ctx.fillRect(bx-1,by-6,2,4);if(n>.01)bulbGlow(ctx,bx,by,n);ctx.fillStyle=n>.1?'#fff0be':'#8a887d';ctx.beginPath();ctx.ellipse(bx,by,3.2,4,0,0,Math.PI*2);ctx.fill();}
 ctx.restore();return true;
}
const api={pose,paint};if(typeof module!=='undefined')module.exports=api;else root.KekipCafeUmbrella=api;
})(typeof globalThis!=='undefined'?globalThis:this);

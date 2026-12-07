/* KEKIP 19.1.8.8 — staged umbrella renderer; coordinates in original sprite pixels. */
(function(root){
function pose(t,wind=0,reduced=false,seed=0){
 const time=Number.isFinite(t)?t:0,w=reduced?0:Math.max(0,Math.min(1,Number(wind)||0));
 const offset=Number.isFinite(seed)?seed:0,phase=time+offset*137;
 const gust=.72+.28*Math.sin(phase/2100);
 return {angle:w*gust*(Math.sin(phase/1280)*.026+Math.sin(phase/510)*.009),shift:0,breath:w*gust*Math.sin(phase/950)*.012};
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
// 19.9.8C: retain cloth texture and alpha, bake a subtle lavender material grade.
const clothCache=new WeakMap();
function gradedCloth(im){
 if(clothCache.has(im))return clothCache.get(im);
 const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
 if(!w||!h||w*h>1048576||!root.document?.createElement)return im;
 let result=im;
 try{
  const cv=root.document.createElement('canvas');cv.width=w;cv.height=h;
  const c=cv.getContext('2d');
  if(c){c.drawImage(im,0,0);c.globalCompositeOperation='source-atop';
   const grad=c.createLinearGradient(0,0,w*.25,h);
   grad.addColorStop(0,'rgba(239,214,255,.18)');
   grad.addColorStop(.45,'rgba(175,138,210,.10)');
   grad.addColorStop(1,'rgba(76,44,104,.19)');
   c.fillStyle=grad;c.fillRect(0,0,w,h);result=cv;
  }
 }catch(_){/* retain original cloth */}
 clothCache.set(im,result);return result;
}
function paint(ctx,images,spec,x,y,width,t,wind,night,reduced=false,seed=0){
 if(!images.cloth||!images.pole||!spec||width<=0)return false;
 const s=width/spec.canvas[0],h=spec.canvas[1]*s,px=spec.pivot[0],py=spec.pivot[1],m=pose(t,wind,reduced,seed),n=Math.max(0,Math.min(1,Number(night)||0));
 const lift=spec.canvas[0]*.34;ctx.save();ctx.translate(x-width/2,y-h);ctx.scale(s,s);/* Canopy only: the table renderer draws a continuous pole separately. */ctx.translate(0,-lift);ctx.translate(px+m.shift,py);ctx.rotate(m.angle);ctx.scale(1+m.breath,1-m.breath*.45);ctx.translate(-px,-py);ctx.drawImage(gradedCloth(images.cloth),0,0);
 for(const [bx,by] of spec.bulbs){ctx.fillStyle='#6f5944';ctx.fillRect(bx-1,by-6,2,4);if(n>.01)bulbGlow(ctx,bx,by,n);ctx.fillStyle=n>.1?'#fff2c9':'#8a887d';ctx.beginPath();ctx.ellipse(bx,by,3.2,4,0,0,Math.PI*2);ctx.fill();}
 ctx.restore();return true;
}
const api={pose,paint};if(typeof module!=='undefined')module.exports=api;else root.KekipCafeUmbrella=api;
})(typeof globalThis!=='undefined'?globalThis:this);

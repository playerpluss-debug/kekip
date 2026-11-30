'use strict';
// Use the current adapter appearance, never a fixed-costume interaction atlas.
window.InteractionLook555=(()=>{
 const work=document.createElement('canvas');work.width=640;work.height=540;const g=work.getContext('2d',{willReadFrequently:true});
 function bounds(im){const a=im.getContext('2d').getImageData(0,0,im.width,im.height).data;let l=im.width,r=-1,t=im.height,b=-1;for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++)if(a[(y*im.width+x)*4+3]>30){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}return r<l?null:{l,t,w:r-l+1,h:b-t+1};}
 function box(ctx,x,y,w,h,fill,stroke='#b19acc'){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);ctx.strokeStyle=stroke;ctx.lineWidth=1.4;ctx.strokeRect(x,y,w,h);}
 function draw(c,api,st,pose,extras,debug,ch){const s={...st,mode:'idle',phase:0,emote:null,emoteAge:0};const side=s.dir==='left'||s.dir==='right',sign=s.dir==='left'?-1:1;const native=pose!=='rest'&&ch==='gece'&&side?api.pose555(s):null;const source=native||api.render(s);if(!source)return {ready:false};const im=AccessoryCore.compose(source,s,extras,debug,ch);const b=bounds(im);if(!b)return {ready:false};const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);const x=160,y=297;const scale=Math.min(220/b.h,160/b.w),w=b.w*scale,h=b.h*scale;
 if(pose==='rest'){
  box(ctx,32,177,256,108,'#594478');box(ctx,38,165,244,102,'#a88ecf');const pillowLeft=s.dir!=='left';box(ctx,pillowLeft?42:232,173,45,88,'#e4d9f1');
  const sc=Math.min(225/b.h,82/b.w);ctx.save();ctx.translate(x,216);ctx.rotate(pillowLeft?-Math.PI/2:Math.PI/2);ctx.drawImage(im,b.l,b.t,b.w,b.h,-b.w*sc/2,-b.h*sc/2,b.w*sc,b.h*sc);ctx.restore();
 }else{
  const cx=pose==='desk'&&side?x-28*sign:x;
  ctx.save();ctx.translate(cx,0);if(side)ctx.scale(sign,1);
  box(ctx,-51,187,12,72,'#8264b0');box(ctx,-45,246,82,10,'#a98dce');box(ctx,-40,256,5,41,'#6e5b86');box(ctx,29,256,5,41,'#6e5b86');ctx.restore();
  if(pose==='desk'){
   ctx.save();ctx.translate(x,0);if(side)ctx.scale(sign,1);
   const dl=side?13:-63,dr=side?97:63;box(ctx,dl,224,dr-dl,11,'#a68dcf');box(ctx,dr-6,235,5,61,'#6b587e');box(ctx,dl+3,235,5,61,'#6b587e');
   box(ctx,side?53:-18,216,side?27:36,6,'#31273f');box(ctx,side?78:35,182,side?5:28,30,'#4f3a69');box(ctx,side?76:46,212,8,12,'#786395');ctx.restore();
  }
  if(native){const z=Math.min(216/b.h,154/b.w);ctx.drawImage(im,b.l,b.t,b.w,b.h,cx-b.w*z/2,y-b.h*z,b.w*z,b.h*z);}
  else{
   // Approximation only: preserve the source head/torso pixels and compress the lower third.
   const split=Math.round(b.h*.70),top=split*scale,lower=(b.h-split)*scale*.55;
   ctx.drawImage(im,b.l,b.t,b.w,split,cx-w/2,y-top-lower,w,top);
   ctx.drawImage(im,b.l,b.t+split,b.w,b.h-split,cx-w/2+(side?sign*9:0),y-lower,w,lower);
  }
  if(pose==='desk'&&s.dir!=='back'){ctx.save();ctx.translate(x,0);if(side)ctx.scale(sign,1);box(ctx,side?40:-63,235,side?57:126,6,'#73598e');box(ctx,side?91:58,241,5,55,'#6b587e');ctx.restore();}
 }
 ctx.font='12px system-ui';ctx.fillStyle='#d5c5f2';ctx.textAlign='center';ctx.fillText(pose==='rest'?'Yaklaşık yatış':native?(pose==='desk'?'Gerçek oturuş · sabit eller':'Mevcut oturma karesi'):'Yaklaşık oturuş',160,330);
 return {ready:true,native:!!native,approximate:!native||pose==='desk',pose};
 }
 return {draw};
})();

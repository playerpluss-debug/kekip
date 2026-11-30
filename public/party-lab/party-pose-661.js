'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartyPose661=api;})(globalThis,()=>{
function bounds(im){const {width:w,height:h}=im,data=im.getContext('2d').getImageData(0,0,w,h).data;let l=w,r=-1,t=h,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>30){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}return r<l?null:{l,r,t,b};}
function seated(b,scale=1,compression=.55,anchorX=null){if(!b||!Number.isFinite(scale)||scale<=0||!Number.isFinite(compression)||compression<=0||compression>1||b.b<=b.t||b.r<b.l)return null;const h=b.b-b.t+1,w=b.r-b.l+1,top=Math.max(1,Math.min(h-1,Math.round(h*.70))),bottom=h-top;return {w,h,top,bottom,x:Number.isFinite(anchorX)?(b.l-anchorX)*scale:-w*scale/2,topY:-(top+bottom*compression)*scale,lowerY:-bottom*compression*scale,scale,compression};}
function draw(ctx,im,b,x,y,scale,compression=.55){const p=seated(b,scale,compression,im.width/2);if(!p)return false;ctx.drawImage(im,b.l,b.t,p.w,p.top,x+p.x,y+p.topY,p.w*scale,p.top*scale);ctx.drawImage(im,b.l,b.t+p.top,p.w,p.bottom,x+p.x,y+p.lowerY,p.w*scale,p.bottom*scale*compression);return true;}
return Object.freeze({bounds,seated,draw});
});

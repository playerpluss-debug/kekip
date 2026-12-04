/* KEKIP 19.1.8.8 — staged umbrella renderer; coordinates in original sprite pixels. */
(function(root){
function pose(t,wind=0,reduced=false){const w=reduced?0:Math.max(0,Math.min(1,Number(wind)||0));return {angle:w*(Math.sin(t/820)*.025+Math.sin(t/370)*.009),shift:w*Math.sin(t/670)*1.1};}
function paint(ctx,images,spec,x,y,width,t,wind,night,reduced=false){
 if(!images.cloth||!images.pole||!spec||width<=0)return false;
 const s=width/spec.canvas[0],h=spec.canvas[1]*s,px=spec.pivot[0],py=spec.pivot[1],m=pose(t,wind,reduced),n=Math.max(0,Math.min(1,Number(night)||0));
 const lift=spec.canvas[0]*.34;ctx.save();ctx.translate(x-width/2,y-h);ctx.scale(s,s);ctx.drawImage(images.pole,0,-lift);ctx.fillStyle='#73533d';ctx.fillRect(px-2, spec.canvas[1]-lift-8,4,lift+5);ctx.fillStyle='#b88b60';ctx.fillRect(px-1,spec.canvas[1]-lift-8,1,lift+5);ctx.translate(0,-lift);ctx.translate(px+m.shift,py);ctx.rotate(m.angle);ctx.translate(-px,-py);ctx.drawImage(images.cloth,0,0);
 for(const [bx,by] of spec.bulbs){ctx.fillStyle='#6f5944';ctx.fillRect(bx-1,by-6,2,4);if(n>.01){const g=ctx.createRadialGradient(bx,by,0,bx,by,13);g.addColorStop(0,'rgba(255,202,94,'+n*.65+')');g.addColorStop(1,'rgba(255,202,94,0)');ctx.fillStyle=g;ctx.fillRect(bx-13,by-13,26,26);}ctx.fillStyle=n>.1?'#fff0be':'#c4b59d';ctx.beginPath();ctx.ellipse(bx,by,3.2,4,0,0,Math.PI*2);ctx.fill();}
 ctx.restore();return true;
}
const api={pose,paint};if(typeof module!=='undefined')module.exports=api;else root.KekipCafeUmbrella=api;
})(typeof globalThis!=='undefined'?globalThis:this);

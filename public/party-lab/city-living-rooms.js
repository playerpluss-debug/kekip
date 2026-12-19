// Project one reusable, transparent set of inlays and contact shadows between
// the room sprite and depth-sorted furniture. No interaction or hit geometry.
(function(root){
 'use strict';
 if(!root.CityLivingWorld)return;
 const tau=2*Math.PI,reduce=root.matchMedia?.('(prefers-reduced-motion: reduce)');
 let cached=null;
 function path(c,points,color,width,closed=false){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  if(closed)c.closePath();
  if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke();}
  else{c.fillStyle=color;c.fill();}
 }
 function oval(c,x,y,w,h,fill,stroke,weight=.04){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.lineWidth=weight;c.strokeStyle=stroke;c.stroke();}
 }
 function light(c,x,y,w,h,color){
  c.save();c.translate(x,y);c.scale(w,h);
  const r=c.createRadialGradient(0,0,0,0,0,1);
  r.addColorStop(0,color);r.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=r;c.fillRect(-1,-1,2,2);c.restore();
 }
 function star(c,x,y,r,color){
  c.save();c.translate(x,y);c.scale(r,r);
  path(c,[[0,-1],[.22,-.24],[1,0],[.22,.24],[0,1],[-.22,.24],[-1,0],[-.22,-.24]],color);
  c.restore();
 }
 function border(c,x,y,w,h,color){
  c.strokeStyle=color;c.lineWidth=.045;c.strokeRect(x-w/2,y-h/2,w,h);
  for(const a of [-1,1])for(const b of [-1,1])star(c,x+a*w/2,y+b*h/2,.18,color);
 }
 function rug(c,x,y,w,h,base,trim){
  c.fillStyle=base;c.fillRect(x-w/2,y-h/2,w,h);
  border(c,x,y,w-.23,h-.23,trim);
  c.strokeStyle=trim;c.lineWidth=.022;
  for(const side of [-1,1])for(let i=.08;i<w;i+=.12){
   c.beginPath();c.moveTo(x-w/2+i,y+side*h/2);c.lineTo(x-w/2+i,y+side*(h/2+.12));c.stroke();
  }
 }
 function leaf(c,x,y,r,angle,color){
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-r*.38,-r*.58,0,-r);
  c.quadraticCurveTo(r*.38,-r*.58,0,0);c.fillStyle=color;c.fill();c.restore();
 }
 function sprig(c,x,y,r,angle,color){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
  path(c,[[0,0],[0,-1.25]],color,.038);
  for(let i=0;i<4;i++)for(const d of [-1,1])leaf(c,0,-.12-i*.27,.43-i*.04,d*.88,color);
  leaf(c,0,-1.08,.49,0,color);c.restore();
 }
 function cafe(c){
  for(const x of [3.1,12.9]){
   rug(c,x,9.1,3.92,5.8,'#8b4845','#ecb57c');
   for(const y of [7.6,10.6]){
    oval(c,x,y,1.22,1.22,'#a55e4e','#dc946a');
    for(let i=0;i<16;i++)leaf(c,x,y,1.15,i*tau/16,'#e9a46e60');
   }
  }
  for(const side of [-1,1])for(let j=0;j<2;j++)sprig(c,8+side*.93,9.8+(j?1:-1)*2.35,.42,-side*(j?.86:2.28),'#f7cb85');
 }
 function grocery(c){
  rug(c,8,8.48,2.42,5.8,'#285950','#e7c788');
  for(const angle of [-.65,.65])sprig(c,8,9.46,.92,angle,'#f8d691');
  sprig(c,8,9.45,1.21,0,'#ffe8ac');
  for(const x of [4.92,11.08]){
   border(c,x,8.25,3.82,2.76,'#b5865c');
   for(const y of [6.55,9.95])for(let i=-2;i<=2;i++)
    path(c,[[x+i*.67,y-.19],[x+i*.67+.19,y],[x+i*.67,y+.19],[x+i*.67-.19,y]],'#50756699');
  }
 }
 function butcher(c){
  rug(c,8,10.25,5.94,3.85,'#862e45','#f0b779');
  for(const d of [-1,1]){
   sprig(c,8,11.4,1.23,d*.97,'#edb87e');
   sprig(c,8,9.06,.86,d*2.17,'#edb87e');
  }
  oval(c,8,10.2,.62,.62,'#5c203a','#ffda98');
  star(c,8,10.2,.45,'#ffda98');
  for(let j=0;j<13;j++){
   const x=2+j;
   path(c,[[x-.4,7],[x,6.6],[x+.4,7],[x,7.4]],j%2?'#8e4759aa':'#65465d80');
   star(c,x,7,.22,'#ffe6b2');
  }
 }
 function marine(c){
  rug(c,8,8.25,2.56,3.84,'#19435b','#ddb878');
  for(let j=0;j<3;j++)for(let i=0;i<4;i++)
   oval(c,7.34+i*.44,9.52-j*.19,.22,.12,'#19435b','#7fd6ce');
  oval(c,8,7.95,.85,.85,null,'#dfb87d');
  for(const d of [-1,1]){
   path(c,[[8,7.22],[8+d*.23,7.98],[8,8.69]],d>0?'#f5d89d':'#df7c55');
   star(c,8+d*.62,7.95,.13,'#f6dfac');
  }
  oval(c,8,7.98,.09,.09,'#185169');
 }
 function salon(c){
  for(const [x,y,r] of [[7.7,10.35,1.94],[3.3,10.4,1.18],[4.55,6.1,2.11]]){
   oval(c,x,y,r,r,'#97549523','#b38473');
   oval(c,x,y,r+.14,r+.14,null,'#ffefd6');
   for(let j=0;j<8;j++)star(c,x+(r+.14)*Math.cos(j*tau/8),y+(r+.14)*Math.sin(j*tau/8),.2,'#ad7960');
  }
  for(const a of [-1,1]){
   path(c,[[8+a*1.47,4],[8+a*1.47,8.2],[8+a*2.17,9]],'#ad7960',.05);
   for(let i=0;i<7;i++)star(c,8+a*1.24,4.4+i*.56,.1,'#ad7960');
  }
 }
 function arcade(c){
  const x=8,y=6.1;
  light(c,x,y,5,5,'#612d9dcc');
  for(const side of [-1,1]){
   const line=[[x+side*1.5,y+1],[x+side*2.34,y+1.84],[x+side*4.6,y+1.84],[x+side*5.85,9.19]];
   path(c,line,'#663586',.19);path(c,line,'#ffccf1',.06);
   oval(c,x+side*5.85,9.19,.17,.17,'#ffdd93','#57357b');
  }
  for(let i=0;i<3;i++)path(c,[[7.48,9.78+i*.53],[8,9.34+i*.53],[8.52,9.78+i*.53]],'#753c9d',.15);
 }
 const patterns={'cafe-interior':cafe,'grocery-interior':grocery,'butcher-interior':butcher,
  'shop-interior':salon,'fish-shop-interior':marine,'game-center-interior':arcade};
 function elevation(c,kind,s){
  if(kind===butcher){
   c.save();c.setTransform(s,-s/2,0,s,(14+.32-11.55)*s,(4+(.32+11.55)/2-1.98)*s);
   c.fillStyle='#723c38';c.fillRect(-1.52,-.97,3.04,1.94);
   c.fillStyle='#29353b';c.fillRect(-1.42,-.87,2.84,1.74);
   border(c,0,0,2.69,1.56,'#eeb87a');
   // Chalk drawing of a marbled cut and two rosemary branches.
   oval(c,0,0,.76,.52,'#ce6360','#ffe2b8',.09);
   oval(c,-.32,0,.21,.21,'#72343a','#ffddd1',.08);
   for(const x of [.07,.28,.49])path(c,[[x-.1,-.29],[x+.08,.02],[x,.27]],'#f5a895',.04);
   for(const side of [-1,1])sprig(c,side*.88,.48,.62,side*.23,'#d3d9a6');
   c.restore();
  }
  if(kind===cafe||kind===grocery||kind===butcher){
   c.save();c.setTransform(s,s/2,0,s,(14-.42)*s,4.21*s);
   if(kind===cafe){
    for(let i=0;i<2;i++){
     const x=5.12+i*2.88;
     c.beginPath();c.moveTo(x,-2.55);c.quadraticCurveTo(x+1.44,-1.46,x+2.88,-2.55);
     c.strokeStyle='#744435';c.lineWidth=.05;c.stroke();
     for(let j=0;j<6;j++){
      const f=(j+.5)/6,u=x+f*2.88,v=-2.45+2.18*f*(1-f);
      light(c,u,v,.55,.55,'#ffb438cd');
      oval(c,u,v,.083,.12,'#fff2b1');
     }
    }
   }
   for(const x of kind===cafe?[5.1,10.8]:kind===grocery?[1,4.6,10.9,14.5]:[3.3,6.3,10,14.8]){
    light(c,x,-2.08,1.37,1.85,'#ffbf5782');
   }
   c.restore();
  }
  if(kind===arcade){
   c.save();c.setTransform(s,-s/2,0,s,(14+.32-11.38)*s,(4+(.32+11.38)/2-2.05)*s);
   const stars=[[-1.5,.29],[-.88,-.1],[-.56,.23],[.1,-.4],[.74,.18],[1.05,-.28],[1.54,-.05]];
   path(c,stars,'#bf89ff',.04);
   for(const [x,y] of stars){
    light(c,x,y,.51,.47,'#c568ffdc');
    star(c,x,y,.17,'#ffe090');
   }
   c.restore();
  }
 }
 function bake(W,scale){
  const canvas=cached?.canvas||document.createElement('canvas');
  canvas.width=30*scale;canvas.height=19*scale;
  const c=canvas.getContext('2d');
  c.setTransform(scale,scale/2,-scale,scale/2,14*scale,4*scale);
  c.save();c.beginPath();c.rect(.28,.28,15.5,13.5);c.clip();
  patterns[W.sceneId](c);
  for(const o of W.objects){
   if(!o.w||!o.h)continue;
   const w=o.w*.65+.17,h=o.h*.65+.17;
   light(c,o.x+.24,o.y+.33,w+.31,h+.27,'#35173755');
   light(c,o.x,o.y,w,h,'#27112777');
  }
  c.restore();
  elevation(c,patterns[W.sceneId],scale);
  cached={canvas,scene:W.sceneId,scale,objects:W.objects};
 }
 // Three fixed radial masks, reused even when the camera changes zoom.
 const masks=new Map();
 function halo(x,y,w,h,color){
  let image=masks.get(color);
  if(!image){
   image=document.createElement('canvas');image.width=image.height=96;
   light(image.getContext('2d'),48,48,48,48,color);
   masks.set(color,image);
  }
  g.drawImage(image,x-w,y-h,w*2,h*2);
 }
 function floor(t=performance.now()){
  const pattern=patterns[W.sceneId];if(!pattern)return;
  const level=root.CityArt1501?.graphicsLevel??0,scale=level?48:32;
  if(!cached||cached.scene!==W.sceneId||cached.scale!==scale||cached.objects!==W.objects)bake(W,scale);
  const [x,y]=P(0,0),s=W.TILE*zoom;
  g.save();g.drawImage(cached.canvas,x-14*s,y-4*s,30*s,19*s);
  const phase=level&&!reduce?.matches?t*.001:0;
  if(pattern===arcade||pattern===marine){
   g.translate(x,y);g.transform(s,s/2,-s,s/2,0,0);g.globalCompositeOperation='screen';
   if(pattern===arcade){
    for(let i=0;i<3;i++)halo(8,9.53+i*.53,1.2,.64,'#ee8bff85');
    halo(8,6.1,3.2+.34*Math.sin(phase*2),3.2,'#aa70ffab');
   }else for(let i=0;i<8;i++){
    const y=4+i*.94;
    halo(4.1+.55*Math.sin(phase+i),y,1.6,.57,'#81eee977');
   }
  }
  g.restore();
 }
 function steam(o,t){
  if(!o.id.startsWith('cafe-table-')||reduce?.matches||!root.CityArt1501?.graphicsLevel)return;
  const s=W.TILE*zoom,[x,y]=P(o.x,o.y);
  g.save();g.translate(x-.45*s,y-1.02*s);g.scale(s,s);g.lineWidth=.046;
  for(let i=0;i<2;i++){
   const f=(t*.00052+i*.5+o.x*.17+o.y*.42)%1,dx=Math.sin(f*6)*.09;
   g.strokeStyle='rgba(255,247,216,'+(.78*Math.sin(f*Math.PI))+')';
   g.beginPath();g.moveTo(dx,-f*.54);g.bezierCurveTo(dx+.16,-f*.54-.12,dx-.16,-f*.54-.15,0,-f*.54-.29);g.stroke();
  }
  g.restore();
 }
 root.CityLivingRooms={floor,steam};
})(globalThis);

/* KEKIP 20.0.14D-POND.6 — layered water optics and cached coherent lantern reflections. */
(function(root){'use strict';
const cache=new WeakMap(),decks=new WeakMap();
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function path(c,pts){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();}
function shape(c,pts,color){path(c,pts);c.fillStyle=color;c.fill();}
function line(c,a,b,color,w=1){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=w;c.stroke();}
function canvas(w,h){const cv=root.document.createElement('canvas');cv.width=w;cv.height=h;return cv;}
function projection(world,o){const center=world.project(o.x,o.y);return (x,y,z=0)=>{const p=world.project(x,y);return [p.x-center.x,p.y-center.y-z];};}
function sampled(points,n){const lens=[0];for(let i=0;i<points.length;i++)lens.push(lens[i]+dist(points[i],points[(i+1)%points.length]));const total=lens.at(-1);let j=0;return Array.from({length:n},(_,i)=>{const t=i*total/n;while(j+1<lens.length-1&&lens[j+1]<t)j++;return [j,(t-lens[j])/(lens[j+1]-lens[j])];});}
function geometry(world,o){const P=projection(world,o),inner=world.pondOutline(o,0).map(p=>P(...p)),outer=world.pondOutline(o,.57).map(p=>P(...p));const len=inner.reduce((sum,p,i)=>sum+dist(p,inner[(i+1)%inner.length]),0),samples=sampled(inner,Math.max(28,Math.round(len/36)));const at=(a,[i,t])=>mix(a[i],a[(i+1)%a.length],t);const stones=samples.map(s=>({inner:at(inner,s),outer:at(outer,s)}));const minX=Math.min(...outer.map(p=>p[0])),maxX=Math.max(...outer.map(p=>p[0])),minY=Math.min(...outer.map(p=>p[1])),maxY=Math.max(...outer.map(p=>p[1]));return {P,inner,outer,stones,l:Math.floor(minX)-20,t:Math.floor(minY)-36,w:Math.ceil(maxX-minX)+40,h:Math.ceil(maxY-minY)+66};}
function make(world,o){const previous=cache.get(o),key=[world.spatialRevision,o.x,o.y,o.w,o.h].join(':');if(previous?.world===world&&previous.key===key)return previous;const a=geometry(world,o);if(a.w>2048||a.h>2048)return null;const water=canvas(a.w,a.h),bank=canvas(a.w,a.h),contact=canvas(a.w,a.h),c=water.getContext('2d'),b=bank.getContext('2d'),k=contact.getContext('2d');if(!c||!b||!k)return null;const R=rng(20714),{l,t,w,h,inner,stones}=a;
c.translate(-l,-t);path(c,inner);c.clip();const base=c.createLinearGradient(l,t,l+w*.65,t+h);base.addColorStop(0,'#087eaa');base.addColorStop(.28,'#08769c');base.addColorStop(.62,'#09547e');base.addColorStop(1,'#123c66');c.fillStyle=base;c.fillRect(l,t,w,h);
for(const [u,v,rx,color] of [[.25,.34,.32,'#2ab6c55c'],[.64,.48,.33,'#149aba70'],[.4,.77,.25,'#17a6c54d'],[.84,.25,.32,'#272c627a']]){const x=l+w*u,y=t+h*v,r=w*rx,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(l,t,w,h);}
// Multi-scale warped wave field, painted once. A non-periodic surface with
// deep blue troughs and short cyan crests replaces the regular caustic lattice.
function noiseGrid(seed,nx,ny){const R=rng(seed),v=Array.from({length:nx*ny},()=>R());return (x,y)=>{x=clamp(x,0,nx-1.001);y=clamp(y,0,ny-1.001);const i=Math.floor(x),j=Math.floor(y),u=x-i,t=y-j,f=u*u*(3-2*u),g=t*t*(3-2*t);return (v[j*nx+i]*(1-f)+v[j*nx+i+1]*f)*(1-g)+(v[(j+1)*nx+i]*(1-f)+v[(j+1)*nx+i+1]*f)*g;};}
const cw=Math.ceil(w*.72),ch=Math.ceil(h*.72),fx=canvas(cw,ch),fc=fx.getContext('2d');if(!fc)return null;
const im=fc.createImageData(cw,ch),data=im.data,N=noiseGrid(77231,45,60),B=noiseGrid(98042,15,19),F=noiseGrid(18921,87,100);
for(let py=0;py<ch;py++)for(let px=0;px<cw;px++){
 const u=px/cw,v=py/ch,n=B(u*13,v*17),warp=N(u*40,v*55),detail=F(u*84,v*97);
 const phase=v*92+n*6.8+warp*2.4+Math.sin(u*22+n*4)*1.45;
 const wave=.5+.5*Math.sin(phase),crest=Math.pow(wave,12),broken=clamp((warp-.29)*2.1),spark=crest*broken;
 const trough=Math.pow(1-wave,4)*(.22+.78*detail),glow=.5+.5*Math.sin(u*9+v*7+n*4);
 const a=(py*cw+px)*4;
 if(spark>.13){data[a]=94+Math.round(glow*58);data[a+1]=197+Math.round(glow*46);data[a+2]=234;data[a+3]=Math.round(10+spark*72);}
 else{data[a]=12+Math.round(n*17);data[a+1]=44+Math.round(n*31);data[a+2]=90+Math.round(n*30);data[a+3]=Math.round(5+trough*29+Math.abs(detail-.5)*12);}
}
fc.putImageData(im,0,0);c.drawImage(fx,l,t,w,h);
// Irregular, short overlapping highlights, elongated in the screen plane.
for(let k=0;k<980;k++){
 const x=l+R()*w,y=t+R()*h,u=(x-l)/w,v=(y-t)/h,n=B(u*13,v*17),wave=N(u*40,v*55);
 if(wave<.43)continue;
 const len=4+R()*22*(.45+wave),bend=(R()-.5)*3.4,alpha=.035+R()*.11*wave;
 c.beginPath();c.moveTo(x-len*.5,y);c.bezierCurveTo(x-len*.21,y+bend,x+len*.16,y-bend*.55,x+len*.5,y+.6);c.strokeStyle='rgba(149,238,248,'+alpha+')';c.lineWidth=.6+R()*.8;c.stroke();
 if(n>.58&&k%4===0)line(c,[x-len*.14,y],[x+len*.22,y+.25],'#b4f6ed48',.7);
}
// Dark submerged bank, bright thin rim; surface has real depth instead of a flat blue slab.
for(let i=10;i>=0;i--){path(c,inner);c.strokeStyle=i===0?'#081f35':'rgba(9,34,54,.055)';c.lineWidth=5+i*4;c.stroke();}path(c,inner);c.strokeStyle='#71d3d16b';c.lineWidth=2;c.stroke();
// Project a soft masonry contact shadow onto the actual terrain, never the interior water.
k.translate(-l,-t);k.lineJoin='round';
for(const [width,alpha] of [[25,.055],[18,.085],[11,.14],[5,.18]]){path(k,a.outer);k.strokeStyle='rgba(48,27,61,'+alpha+')';k.lineWidth=width;k.stroke();}
k.globalCompositeOperation='destination-out';path(k,a.inner);k.fillStyle='#000';k.fill();k.globalCompositeOperation='source-over';
b.translate(-l,-t);const lift=(p,z)=>[p[0],p[1]-z];
// Stone mesh, inner wall faces, raised top bevels and outer masonry faces.
const stoneColors=['#c5adb8','#bca7ba','#d2b9be','#ab96ac','#cdb2b8'];
function roundShape(c,pts,r,color){
 const corners=pts.map((p,i)=>{const a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length];return {p,a:mix(p,a,Math.min(.28,r/Math.max(1,dist(a,p)))),b:mix(p,b,Math.min(.28,r/Math.max(1,dist(b,p))))};});
 c.beginPath();c.moveTo(...corners[0].a);for(const q of corners){c.lineTo(...q.a);c.quadraticCurveTo(...q.p,...q.b);}c.closePath();c.fillStyle=color;c.fill();
}
for(let i=0;i<stones.length;i++){
 const A=stones[i],B=stones[(i+1)%stones.length],j=(i%5-2)*.008,gap=.027+(i%3)*.009,u=mix(A.outer,B.outer,gap),v=mix(A.outer,B.outer,1-gap),p=mix(A.inner,B.inner,gap+j),q=mix(A.inner,B.inner,1-gap+j),z=9+(i%4)*.7;
 const U=lift(u,z),V=lift(v,z),Q=lift(q,z-1.3),P=lift(p,z-1.3);
 roundShape(b,[lift(u,-4),lift(v,-4),V,U],2,'#4f3d52');roundShape(b,[lift(u,0),lift(v,0),V,U],2,i%2?'#8e7180':'#796478');roundShape(b,[P,Q,lift(q,-1),lift(p,-1)],2,'#46526a');
 const grad=b.createLinearGradient(U[0]-4,U[1]-6,Q[0]+4,Q[1]+9);grad.addColorStop(0,'#ead5d7');grad.addColorStop(.28,stoneColors[i%5]);grad.addColorStop(.78,'#b39ba9');grad.addColorStop(1,'#857186');roundShape(b,[U,V,Q,P],3.5,grad);
 const u1=mix(mix(U,V,.06),mix(P,Q,.06),.12),v1=mix(mix(U,V,.94),mix(P,Q,.94),.12),q1=mix(mix(U,V,.94),mix(P,Q,.94),.83),p1=mix(mix(U,V,.06),mix(P,Q,.06),.83);roundShape(b,[u1,v1,q1,p1],2,'#f2d9d41c');
 b.save();path(b,[u1,v1,q1,p1]);b.clip();for(let k=0;k<43;k++){const s=R(),t=R(),p=mix(mix(u1,v1,s),mix(p1,q1,s),t);b.fillStyle=k%4===0?'#67506132':'#f6dfd92e';b.fillRect(p[0],p[1],.6+R()*1.9,.5+R()*.9);}b.restore();
 line(b,mix(U,V,.11),mix(U,V,.89),'#f9e0dba8',1.2);line(b,mix(P,Q,.08),mix(P,Q,.92),'#766477b0',1.3);
}
// Low lanterns mounted ON the coping, not in the walkable grass. Use back-rim anchors only.
const lights=[],minX=Math.min(...inner.map(p=>p[0])),maxX=Math.max(...inner.map(p=>p[0]));
function inside(x,y,pts){let ok=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const A=pts[i],B=pts[j];if((A[1]>y)!==(B[1]>y)&&x<(B[0]-A[0])*(y-A[1])/(B[1]-A[1])+A[0])ok=!ok;}return ok;}
for(const frac of [.15,.35,.59,.81]){
 const tx=minX+(maxX-minX)*frac;
 const candidates=stones.filter(s=>s.inner[1]<-12&&inside(s.inner[0],s.inner[1]+68,inner)&&inside(s.inner[0],s.inner[1]+128,inner)).sort((a,b)=>Math.abs(a.inner[0]-tx)-Math.abs(b.inner[0]-tx)||a.inner[1]-b.inner[1]);
 const s=candidates.find(s=>!lights.some(k=>dist(k,s.inner)<75)&&!world.objects.some(p=>p.kind==='pier'&&!p.coastal&&dist(a.P(p.x,p.y),s.inner)<100));
 if(s){const q=mix(s.inner,s.outer,.48);lights.push([q[0],q[1]-8]);}
}
// Use the actual lantern positions to grade the stone surface; no extra full-scene lighting pass.
b.save();b.globalCompositeOperation='source-atop';
for(const [x,y] of lights){const g=b.createRadialGradient(x,y,1,x,y,60);g.addColorStop(0,'#ffcc856b');g.addColorStop(.43,'#eab47b35');g.addColorStop(1,'#ffa25500');b.fillStyle=g;b.fillRect(x-60,y-60,120,120);}
b.restore();
const result={...a,world,key,water,bank,contact,lights};cache.set(o,result);return result;}
function drawLayer(c,a,layer,x,y,z){c.drawImage(a[layer],x+a.l*z,y+a.t*z,a.w*z,a.h*z);}
// Small reusable animation atlas: bright broken highlights plus soft amber body.
// Per visible frame, at most two blits per lantern instead of hundreds of strokes.
const goldFrames=new Map();
function goldAtlas(quality=2){
 const q=quality===0?0:1;if(goldFrames.has(q))return goldFrames.get(q);
 const frames=[],count=q?12:6,marks=q?34:20,R=rng(9231),jitter=Array.from({length:marks},()=>R());
 for(let k=0;k<count;k++){
  const cv=canvas(100,190),c=cv.getContext('2d');if(!c)return null;
  const phase=k*Math.PI*2/count,glow=c.createRadialGradient(50,30,0,50,61,70);glow.addColorStop(0,'#ffcb645e');glow.addColorStop(.48,'#ffae4030');glow.addColorStop(1,'#ffae4000');c.fillStyle=glow;c.fillRect(0,0,100,190);c.lineCap='round';
  for(let i=0;i<marks;i++){const f=i/marks,crest=.5+.5*Math.sin(phase+i*1.47),x=50+Math.sin(phase+i*.88)*(2+f*7),y=5+f*176+(jitter[i]-.5)*4,span=2+crest*11+f*6,alpha=(.55+.45*crest)*Math.pow(1-f,.7);
   line(c,[x-span,y],[x+span,y+.3],'rgba(255,166,58,'+alpha*.5+')',3.7);line(c,[x-span*.62,y],[x+span*.62,y+.4],'rgba(255,230,151,'+alpha+')',1.2+crest*1.4);if(i%3!==1)line(c,[x-2,y],[x+2,y],'rgba(255,252,222,'+alpha+')',1.15);
  }frames.push(cv);
 }goldFrames.set(q,frames);return frames;
}
function reflect(c,a,x,y,z,t,weather={},reduced=false,quality=2){
 const frames=goldAtlas(quality);if(!frames)return;const n=frames.length,clock=reduced?0:Math.max(0,t)/125,atten=1-.6*clamp(weather.fog||0);
 c.save();c.translate(x,y);c.scale(z,z);path(c,a.inner);c.clip();
 for(let j=0;j<a.lights.length;j++){
  const [sx,sy]=a.lights[j],phase=clock+j*2.3,k=Math.floor(phase)%n,u=reduced?0:phase-Math.floor(phase);
  c.globalAlpha=atten*(1-u);c.drawImage(frames[k],sx-50,sy+3,100,190);
  if(u>.015){c.globalAlpha=atten*u;c.drawImage(frames[(k+1)%n],sx-50,sy+3,100,190);}
 }c.restore();
}
const waveFrames=new WeakMap();
function waveAtlas(a){
 if(waveFrames.has(a))return waveFrames.get(a);
 const frames=[],R=rng(7443),marks=Array.from({length:130},()=>({x:a.l+R()*a.w,y:a.t+R()*a.h,w:8+R()*32,phase:R()*Math.PI*2}));
 for(let f=0;f<12;f++){
  const cv=canvas(Math.ceil(a.w*.65),Math.ceil(a.h*.65)),c=cv.getContext('2d');if(!c)return null;
  c.scale(.65,.65);c.translate(-a.l,-a.t);path(c,a.inner);c.clip();
  const phase=f*Math.PI/6;
  for(const m of marks){const d=.5+.5*Math.sin(m.phase+phase),x=m.x+Math.sin(m.phase+phase)*4,y=m.y+Math.cos(m.phase+phase)*2,alpha=.025+.15*d*d;
   c.beginPath();c.moveTo(x-m.w*.5,y);c.quadraticCurveTo(x-m.w*.12,y-1.8*d,x+m.w*.5,y+.5);c.strokeStyle='rgba(154,237,249,'+alpha+')';c.lineWidth=.6+d*.8;c.stroke();
   if(d>.72){c.beginPath();c.moveTo(x-m.w*.16,y-.7);c.lineTo(x+m.w*.10,y-.7);c.strokeStyle='rgba(221,252,247,'+((d-.72)*.33)+')';c.lineWidth=.8;c.stroke();}
  }frames.push(cv);
 }waveFrames.set(a,frames);return frames;
}
function surfaceMotion(c,a,x,y,z,t,weather={},reduced=false,quality=2){
 if(quality<1)return;const frames=waveAtlas(a);if(!frames)return;
 const speed=210-80*clamp(weather.wind||0),f=reduced?0:Math.max(0,t)/speed,i=Math.floor(f)%frames.length,u=f-Math.floor(f),alpha=1-.48*clamp(weather.fog||0);
 c.save();c.globalAlpha=alpha*(1-u);c.drawImage(frames[i],x+a.l*z,y+a.t*z,a.w*z,a.h*z);if(u>.015){c.globalAlpha=alpha*u;c.drawImage(frames[(i+1)%frames.length],x+a.l*z,y+a.t*z,a.w*z,a.h*z);}c.restore();
}
// Bridge the land/water transition with a stone sill, using only existing deck and paving.
const landingCache=new WeakMap();
function landingGeometry(world,o){
 const key=[world.spatialRevision,o.x,o.y,o.w,o.h].join(':');const previous=landingCache.get(o);if(previous?.world===world&&previous.key===key)return previous.tiles;
 const x0=o.x-o.w/2,y0=o.y-o.h/2,y1=o.y+o.h/2,tiles=[];
 for(let x=Math.floor(x0)-2;x<=Math.floor(x0);x++)for(let y=Math.floor(y0);y<Math.ceil(y1);y++){
  if(x+1<x0-1.8||x>=x0+.01)continue;
  if([.12,.5,.88].every(dx=>[.12,.5,.88].every(dy=>world.free(x+dx,y+dy)&&['paving','cobble','park-path'].includes(world.surface(x+dx,y+dy)))))tiles.push({x,y});
 }landingCache.set(o,{world,key,tiles});return tiles;
}
function lanterns(c,a,x,y,z){c.save();c.translate(x,y);c.scale(z,z);for(const [sx,sy] of a.lights){const r=c.createRadialGradient(sx,sy-13,0,sx,sy-13,29);r.addColorStop(0,'#ffd08480');r.addColorStop(1,'#ffc36900');c.fillStyle=r;c.fillRect(sx-30,sy-43,60,60);shape(c,[[sx-6,sy],[sx+6,sy],[sx+4,sy-5],[sx-4,sy-5]],'#423142');line(c,[sx,sy-3],[sx,sy-10],'#453344',4);shape(c,[[sx-5,sy-10],[sx+5,sy-10],[sx+6,sy-22],[sx-6,sy-22]],'#62412f');shape(c,[[sx-3,sy-11],[sx+3,sy-11],[sx+4,sy-21],[sx-4,sy-21]],'#ffdc84');line(c,[sx-1,sy-12],[sx-1,sy-20],'#fff4c7',2);shape(c,[[sx-7,sy-22],[sx+7,sy-22],[sx,sy-27]],'#4c3443');}c.restore();}
function deck(world,o){const old=decks.get(o),key=[world.spatialRevision,o.x,o.y,o.w,o.h].join(':');if(old?.key===key&&old.world===world)return old;const P=projection(world,o),l=o.x-o.w/2,u=o.y-o.h/2,r=o.x+o.w/2,v=o.y+o.h/2,points=[P(l,u),P(r,u),P(r,v),P(l,v)],x=Math.floor(Math.min(...points.map(p=>p[0])))-12,y=Math.floor(Math.min(...points.map(p=>p[1])))-10,w=Math.ceil(Math.max(...points.map(p=>p[0])))-x+12,h=Math.ceil(Math.max(...points.map(p=>p[1])))-y+32,cv=canvas(w*2,h*2),c=cv.getContext('2d');if(!c)return null;c.setTransform(2,0,0,2,-x*2,-y*2);const R=rng(7314);function prism(x0,y0,x1,y1,top,bottom,col){shape(c,[P(x0,y1,bottom),P(x1,y1,bottom),P(x1,y1,top),P(x0,y1,top)],col[1]);shape(c,[P(x1,y0,bottom),P(x1,y1,bottom),P(x1,y1,top),P(x1,y0,top)],col[2]);shape(c,[P(x0,y0,top),P(x1,y0,top),P(x1,y1,top),P(x0,y1,top)],col[0]);}
for(const X of [l+.18,(l+r)/2,r-.22])for(const Y of [u+.17,v-.18]){prism(X-.13,Y-.13,X+.13,Y+.13,-6,-29,['#a47652','#714735','#493039']);}
prism(l,u,r,v,0,-12,['#c68a60','#875038','#513135']);
for(const Y of [u+.10,v-.10])prism(l+.02,Y-.075,r-.02,Y+.075,1,-10,['#b77e52','#724232','#513037']);
for(const X of [l+.08,r-.08])prism(X-.065,u+.03,X+.065,v-.03,1,-9,['#d69b66','#89513b','#614037']);const n=Math.round(o.w*5),step=o.w/n;for(let i=0;i<n;i++){const a=l+i*step,b=a+step,grad=c.createLinearGradient(...P(a,u),...P(b,v));grad.addColorStop(0,['#e7b382','#dba172','#d3986c','#edbd8d'][i%4]);grad.addColorStop(.52,['#d19a6c','#c4875d','#c99469'][i%3]);grad.addColorStop(1,'#a36646');shape(c,[P(a+.009,u+.025),P(b-.012,u+.025),P(b-.012,v-.025),P(a+.009,v-.025)],grad);line(c,P(a+.012,u+.04),P(a+.012,v-.04),'#f6c39796',.9);for(let j=0;j<7;j++){const X=a+step*(.18+R()*.64),Y=u+.15+R()*(o.h-.5),end=Math.min(v-.1,Y+.16+R()*.65);c.beginPath();c.moveTo(...P(X,Y));c.quadraticCurveTo(...P(X+.013,(Y+end)/2),...P(X-.008,end));c.strokeStyle=j%2?'#80502c66':'#f7c9956b';c.lineWidth=.65;c.stroke();}for(const Y of [u+.12,v-.12]){const q=P(a+step*.5,Y);c.fillStyle='#553a36';c.beginPath();c.arc(...q,1,0,Math.PI*2);c.fill();}}
for(const Y of [u+.04,v-.04])line(c,P(l,Y),P(r,Y),'#f2ba827a',1.7);line(c,P(r,u),P(r,v),'#f3b984',1.7);const out={cv,x,y,w,h,key,world};decks.set(o,out);return out;}
// Reference-style reflections originate at the shoreline nearest actual surrounding trees.
// Screen-space position, not arbitrary world-axis strips. Keep the largest silhouettes near the edge.
function canopySites(world,pond){
 const P=projection(world,pond),rim=world.pondOutline(pond).map(p=>P(...p)),sites=[];
 for(const tree of world.objects.filter(o=>o.kind==='tree')){
  const q=P(tree.x,tree.y);let edge=null,d=Infinity;
  for(let i=0;i<rim.length;i++){
   const A=rim[i],B=rim[(i+1)%rim.length],dx=B[0]-A[0],dy=B[1]-A[1],u=clamp(((q[0]-A[0])*dx+(q[1]-A[1])*dy)/(dx*dx+dy*dy)),p=mix(A,B,u),k=dist(q,p);
   if(k<d){d=k;edge=p;}
  }
  if(!edge||d>185)continue;
  const len=Math.hypot(edge[0],edge[1])||1,dx=-edge[0]/len,dy=-edge[1]/len;
  sites.push({tree,x:edge[0]+dx*5,y:edge[1]+dy*5,dx,dy,strength:clamp(1-d/225,.18,.9),distance:d});
 }
 return sites.sort((a,b)=>a.distance-b.distance).slice(0,4);
}
const canopyCache=new WeakMap();
function canopySitesCached(a,world,pond){let hit=canopyCache.get(a);if(!hit){hit=canopySites(world,pond);canopyCache.set(a,hit);}return hit;}
function drawCanopy(c,a,site,image,x,y,z,t,weather={},reduced=false,quality=2){
 if(!image||!image.naturalWidth||!image.naturalHeight)return false;
 const wide=Math.min(150,Math.max(85,(site.tree.decorWidth||145)*.74)),long=Math.min(142,wide*image.naturalHeight/image.naturalWidth*.72),n=quality>1?12:7,phase=reduced?0:t/1080;
 c.save();c.translate(x,y);c.scale(z,z);path(c,a.inner);c.clip();
 // Mirror the tree from its root and attenuate the image progressively toward the water.
 c.translate(site.x,site.y);c.rotate(Math.atan2(site.dy,site.dx)-Math.PI/2);
 for(let i=0;i<n;i++){
  const f=i/n,h=long/n,sy=image.naturalHeight*(1-(i+1)/n),sh=image.naturalHeight/n,warp=reduced?0:Math.sin(phase+i*.91)*4;
  c.globalAlpha=site.strength*(.35-.20*f)*(1-.55*clamp(weather.fog||0));
  c.save();c.translate(warp,i*h+h);c.scale(1,-1);c.drawImage(image,0,sy,image.naturalWidth,sh,-wide/2,0,wide,h+.7);c.restore();
 }
 c.restore();return true;
}
// High-resolution botanical sprites: pads have curled rims and radial veins,
// blossoms have distinct shadowed outer and warm illuminated inner petals.
const lilySprites=new Map(),koiSprites=new Map();
function oval(c,x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
function lilySprite(variant){
 const key=((variant%3)+3)%3;if(lilySprites.has(key))return lilySprites.get(key);
 const cv=canvas(192,128),c=cv.getContext('2d');if(!c)return null;c.scale(2,2);const R=rng(177+key);
 const pads=[[-22,-5,14,8,.6],[-8,-12,14,8,1.7],[12,-10,16,9,3.8],[24,4,13,7,4.6],[-12,10,15,8,2.6],[7,11,15,8,.2]];
 for(const [x,y,rx,ry,a] of pads){
  const X=48+x,Y=37+y;oval(c,X+1,Y+1.6,rx,ry,'#163c4766');
  c.save();c.translate(X,Y);c.scale(1,ry/rx);c.beginPath();c.moveTo(0,0);c.arc(0,0,rx,a+.18,a+Math.PI*2-.18);c.closePath();
  const g=c.createLinearGradient(-rx,-rx,rx,rx);g.addColorStop(0,'#b5c980');g.addColorStop(.3,'#779e5b');g.addColorStop(.7,'#4a8051');g.addColorStop(1,'#28564b');c.fillStyle=g;c.fill();c.strokeStyle='#365f48';c.lineWidth=1.1;c.stroke();
  c.strokeStyle='#c0d18b70';c.lineWidth=.55;for(let i=0;i<7;i++){const p=a+.4+i*.79;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(Math.cos(p-.15)*rx*.45,Math.sin(p-.15)*rx*.45,Math.cos(p)*rx*.88,Math.sin(p)*rx*.88);c.stroke();}
  c.beginPath();c.arc(0,0,rx-.65,3.45,5.4);c.strokeStyle='#d0d7988c';c.lineWidth=.8;c.stroke();c.restore();
  if(R()>.3){oval(c,X+rx*.28,Y-ry*.18,1.3,.85,'#e0f5c5b0');oval(c,X+rx*.28-.3,Y-ry*.18-.3,.55,.4,'#ffffffd0');}
 }
 function bloom(x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);oval(c,0,1,10,4.4,'#2a354c66');
  for(let row=0;row<3;row++)for(let i=0;i<(row===2?6:9);i++){const a=i*Math.PI*2/(row===2?6:9)+row*.34,len=[13,10,6.5][row];c.save();c.scale(1,.66+row*.13);c.rotate(a);
   const g=c.createLinearGradient(0,0,0,-len);g.addColorStop(0,['#a34895','#dd79b3','#f4a9d0'][row]);g.addColorStop(.58,['#e787c3','#f8c2e0','#ffdfec'][row]);g.addColorStop(1,'#fff0f5');
   c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-5,-len*.38,-3,-len*.8,0,-len);c.bezierCurveTo(4,-len*.72,5,-len*.35,0,1);c.closePath();c.fillStyle=g;c.fill();c.restore();
  }
  oval(c,0,-1,3.2,2.5,'#f8b849');for(let i=0;i<6;i++){const a=i*Math.PI/3;oval(c,Math.cos(a)*2,Math.sin(a)*1.4-1,.65,.65,'#fff3a2');}c.restore();
 }
 bloom(45+key*2,27,1.05);if(key!==1)bloom(key===0?68:24,35,.68);lilySprites.set(key,cv);return cv;
}
function koiSprite(variant,frame){
 const key=variant%3+':'+frame;if(koiSprites.has(key))return koiSprites.get(key);const cv=canvas(112,64),c=cv.getContext('2d');if(!c)return null;c.scale(2,2);c.translate(28,16);
 const tail=Math.sin(frame*Math.PI/2)*4,colors=['#f7e7d0','#f4b05c','#f4e0df'],g=c.createLinearGradient(0,-6,0,6);g.addColorStop(0,'#fff6e2');g.addColorStop(.48,colors[variant%3]);g.addColorStop(1,'#b87363');
 // Separate translucent pectoral fins, forked tail and tapered body.
 shape(c,[[-3,-3],[-12,-8],[-8,-3],[-2,0]],'#f7dfc8aa');shape(c,[[-3,3],[-12,8],[-8,3],[-2,0]],'#f6d2b2aa');
 c.beginPath();c.moveTo(-10,0);c.quadraticCurveTo(-17,tail*.35,-24,tail-6);c.quadraticCurveTo(-21,tail,-18,tail);c.quadraticCurveTo(-21,tail,-24,tail+6);c.quadraticCurveTo(-16,tail*.35,-10,0);c.fillStyle='#f0d2bcbd';c.fill();
 c.beginPath();c.moveTo(-13,0);c.bezierCurveTo(-6,-5.8,5,-6.3,11,-3.1);c.quadraticCurveTo(15,0,11,3.1);c.bezierCurveTo(5,6.3,-6,5.8,-13,0);c.closePath();c.fillStyle=g;c.fill();c.save();c.clip();
 const color=variant%3===1?'#bf582c':'#df7546';oval(c,4,-1,5.8,3.4,color);oval(c,-5,1.5,3.7,3,color);if(variant%3===2)oval(c,1,3,3,2.1,'#695768');line(c,[-9,-1],[7,-2.6],'#fff3df9a',.9);c.restore();
 oval(c,10,-1.7,.75,.75,'#4d383b');oval(c,10,1.7,.75,.75,'#4d383b');koiSprites.set(key,cv);return cv;
}
const shoreGroundSprites=new Map();
function shoreGroundSprite(variant){
 const key=variant%4;if(shoreGroundSprites.has(key))return shoreGroundSprites.get(key);
 const cv=canvas(128,80),c=cv.getContext('2d');if(!c)return null;c.scale(2,2);const R=rng(9601+key);
 oval(c,32,26,26,11,'#2d24433b');
 for(let i=0;i<38;i++){const a=R()*Math.PI*2,r=.35+R()*.65,x=32+Math.cos(a)*23*r,y=24+Math.sin(a)*9*r;
  c.save();c.translate(x,y);c.rotate(a*.7);const len=3+R()*6;c.beginPath();c.moveTo(0,1);c.quadraticCurveTo(-3,-len*.45,0,-len);c.quadraticCurveTo(3,-len*.45,0,1);c.fillStyle=['#385b4d','#536d58','#6e8863','#839b70'][i%4];c.fill();c.restore();
 }
 for(let i=0;i<15;i++){const x=11+R()*42,y=14+R()*19,rad=1.25+R()*1.5,col=['#d3a4ee','#b484df','#f0b6db','#c2b6ed'][key];for(let j=0;j<4;j++){const a=j*Math.PI/2;oval(c,x+Math.cos(a)*rad*.76,y+Math.sin(a)*rad*.58,rad*.65,rad*.54,col);}oval(c,x,y,.65,.5,'#f6d6a0');}
 shoreGroundSprites.set(key,cv);return cv;
}
const api={geometry,make,drawLayer,reflect,lanterns,deck,waveAtlas,surfaceMotion,landingGeometry,canopySites,canopySitesCached,drawCanopy,lilySprite,koiSprite,goldAtlas,shoreGroundSprite};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityReferencePond=api;
})(globalThis);

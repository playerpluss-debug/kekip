/* KEKIP City — original fishing shop cutaway. Original room art + optional CC0 fishing props.
   The physical layout lives in city-regions-1601, shared with the server. */
(function(root){'use strict';
const cache={key:'',canvas:null},fixtures={key:'',sprites:new Map()};let props=null,propsRequested=false,merchant=null,merchantReady=false,merchantRequested=false;
function prepareProps(){if(propsRequested)return;propsRequested=true;import('./city-fish-shop-props.mjs?v=5').then(m=>{props=m;return m.prepare();}).catch(e=>console.warn('Fish shop props unavailable',e));}
function paint({g,P,W,zoom,dpr,width,height,p,actors,drawPlayer,drawRemote}){
 prepareProps();
 if(!merchantRequested){merchantRequested=true;merchant=new Image();merchant.onload=()=>{merchantReady=true;};merchant.src='./city-art/fish-shop-merchant.svg?v=1';}
 const poly=(ctx,pts,fill,stroke)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(.6,zoom);ctx.stroke();}};
 const line=(ctx,a,b,color,w=1)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineWidth=w*zoom;ctx.strokeStyle=color;ctx.stroke();};
 const rect=(ctx,project,x,y,w,h,z,color,edge)=>poly(ctx,[project(x,y,z),project(x+w,y,z),project(x+w,y+h,z),project(x,y+h,z)],color,edge);
 const shade=(ctx,a,b,light,dark)=>{const grad=ctx.createLinearGradient(a[0],a[1],b[0]+.001,b[1]+.001);grad.addColorStop(0,light);grad.addColorStop(1,dark);return grad;};
 const solid=(ctx,project,x,y,w,h,z,top,front,side,base=0)=>{poly(ctx,[project(x+w,y,base),project(x+w,y+h,base),project(x+w,y+h,z),project(x+w,y,z)],shade(ctx,project(x+w,y+h,z),project(x+w,y+h,base),side,'#48303e'),'#503342');poly(ctx,[project(x,y+h,base),project(x+w,y+h,base),project(x+w,y+h,z),project(x,y+h,z)],shade(ctx,project(x,y+h,z),project(x+w,y+h,base),front,'#573643'),'#503342');rect(ctx,project,x,y,w,h,z,shade(ctx,project(x,y,z),project(x+w,y+h,z),'#f4ca96',top),'#b38a60');};
 function local(ctx,project,x,y,z,fn){const q=project(x,y,z);ctx.save();ctx.translate(...q);ctx.scale(zoom,zoom);fn(ctx);ctx.restore();}
 function ellipse(ctx,x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
 function round(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.2;ctx.stroke();}}
 function fish(ctx,x,y,s,color){ctx.save();ctx.translate(x,y);ctx.scale(s,s);poly(ctx,[[8,0],[20,-9],[20,9]],color,'#684957');ellipse(ctx,0,0,14,8,color);ellipse(ctx,-6,-2,2.2,2.2,'#30243a');ctx.restore();}
 function lantern(ctx,project,x,y,z){local(ctx,project,x,y,z,c=>{const glow=c.createRadialGradient(0,0,1,0,0,45);glow.addColorStop(0,'#ffdb8c88');glow.addColorStop(1,'#ffdb8c00');c.fillStyle=glow;c.fillRect(-45,-45,90,90);round(c,-7,-12,14,22,3,'#ffdf91','#754831');c.fillStyle='#624039';c.fillRect(-9,-15,18,4);c.fillRect(-9,10,18,4);c.fillRect(-1,-12,2,22);});}
 const origin=P(0,0),corners=[[0,0],[16,0],[16,14],[0,14]].map(([x,y])=>W.project(x,y));
 const left=Math.min(...corners.map(q=>q.x))*zoom-15,top=(Math.min(...corners.map(q=>q.y))-120)*zoom-15;
 const sw=Math.ceil(Math.max(...corners.map(q=>q.x))*zoom-left+15),sh=Math.ceil(Math.max(...corners.map(q=>q.y))*zoom-top+15);
 const key=zoom.toFixed(6)+'|'+dpr+'|retail-v3';
 if(cache.key!==key){
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(sw*dpr);canvas.height=Math.ceil(sh*dpr);const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  const Q=(x,y,z=0)=>{const q=W.project(x,y);return [q.x*zoom-left,(q.y-z)*zoom-top];};
  solid(c,Q,0,0,16,14,0,'#af805c','#684253','#4d374a',-18);
  // Narrow staggered oak planks rather than a flat grid of large tiles.
  for(let y=0;y<14;y+=.5){
   const row=Math.round(y*2),offset=row%2?1:0;
   for(let x=-offset;x<16;x+=2){
    const l=Math.max(0,x),r=Math.min(16,x+2),w=r-l;if(w<=0)continue;
    const color=['#ad7950','#bf8b5f','#c3976b','#b0825e','#c69b70'][(Math.abs(row*13+Math.round(x)*7))%5];
    rect(c,Q,l,y,w,.5,0,shade(c,Q(l,y),Q(r,y+.5),color,'#976341'),'#815536');
    for(let j=0;j<3;j++){const yy=y+.12+j*.12,k=Math.min(w*.22,.13+j*.06);line(c,Q(l+k,yy),Q(r-k,yy+.018),'#f7d1a82e',.55);}
    for(const xx of [l+.07,r-.07]){const [px,py]=Q(xx,y+.12);ellipse(c,px,py,.8*zoom,.45*zoom,'#755137');}
   }
  }
  // Perimeter trim and a fitted threshold, matching the cutaway silhouette.
  for(const [x,y,w,h] of [[0,0,16,.19],[0,0,.19,14],[15.81,0,.19,14],[0,13.81,6.45,.19],[9.55,13.81,6.45,.19]])rect(c,Q,x,y,w,h,1,'#775039','#d6a16b');
  for(const o of W.objects){if(o.kind==='fish-seller')continue;const [sx,sy]=Q(o.x+.1,o.y+.14,0);c.save();c.translate(sx,sy);c.scale(1,.5);const rr=Math.max(28,Math.min(100,(o.w+o.h)*13))*zoom;const shade=c.createRadialGradient(0,0,0,0,0,rr);shade.addColorStop(0,'#3b233a77');shade.addColorStop(1,'#3b233a00');c.fillStyle=shade;c.fillRect(-rr,-rr,rr*2,rr*2);c.restore();}
  // Two cutaway walls, lavender upper panels and timber wainscoting.
  for(const [axis,n] of [['x',16],['y',14]]){
   const q=(v,z)=>axis==='x'?Q(v,0,z):Q(0,v,z);
   poly(c,[q(0,0),q(n,0),q(n,106),q(0,106)],axis==='x'?'#8f6ca4':'#69507e','#54364f');
   poly(c,[q(0,0),q(n,0),q(n,32),q(0,32)],'#80533e','#54364f');
   for(let i=0;i<n;i++){line(c,q(i,2),q(i,31),'#ac7955',1);if(i%3===0)line(c,q(i,32),q(i,106),'#d8b384',3);}
   for(let i=0;i<n;i+=2){poly(c,[q(i+.13,40),q(Math.min(n-.13,i+1.87),40),q(Math.min(n-.13,i+1.87),99),q(i+.13,99)],'#bd94cf18','#d2a77a66');}line(c,q(0,34),q(n,34),'#e1b37a',3);line(c,q(0,106),q(n,106),'#e0b77d',4);
  }
  // Sea-view window and nautical wall sign.
  const wall=(x,z)=>Q(x,0,z);
  const board=(x,z,w,h,fill,edge)=>poly(c,[wall(x,z),wall(x+w,z),wall(x+w,z+h),wall(x,z+h)],fill,edge);
  board(.55,37,3.95,63,'#61433e','#dfb784');board(.72,40,3.6,57,'#50394e','#b38b63');
  for(const z of [43,67]){board(.8,z,3.45,4,'#d7aa76','#8e6043');for(let i=0;i<4;i++){const x=1.05+i*.8;local(c,Q,x,0,z+4,cc=>{round(cc,-7,-14,14,14,3,i%2?'#9c78af':'#6a9a99','#b99e7c');round(cc,-7,-17,14,4,2,'#e1bb83','#986c4b');cc.fillStyle='#fff0c9';cc.fillRect(-4,-8,8,4);});}}
  board(.85,87,3.25,8,'#79548a','#dbb37d');
  local(c,Q,2.45,0,91,cc=>{cc.fillStyle='#ffe1b2';cc.font='bold 9px Georgia';cc.textAlign='center';cc.fillText('KIYI TEDARİK',0,3);});
  // Left wall: framed nautical chart, ropes and inset timber trim.
  const leftBoard=(y,z,w,h,color,edge)=>poly(c,[Q(0,y,z),Q(0,y+w,z),Q(0,y+w,z+h),Q(0,y,z+h)],color,edge);
  leftBoard(1.1,46,2.6,49,'#6a4239','#e7b77d');leftBoard(1.25,49,2.3,43,'#e3c69a','#a57d5c');
  for(let i=0;i<5;i++)line(c,Q(0,1.45,54+i*7),Q(0,3.3,55+i*7),'#8aafab88',.7);
  poly(c,[Q(0,1.5,59),Q(0,2.2,67),Q(0,2.75,61),Q(0,3.1,80),Q(0,2.05,83),Q(0,1.5,74)],'#a3b48c','#738c80');
  local(c,Q,0,11.8,75,cc=>{for(let j=0;j<5;j++){cc.strokeStyle=j%2?'#d5b17b':'#9b7958';cc.lineWidth=3;cc.beginPath();cc.ellipse(0,0,15-j*2,20-j*2,0,0,Math.PI*2);cc.stroke();}cc.strokeStyle='#d5b17b';cc.beginPath();cc.moveTo(9,9);cc.quadraticCurveTo(24,30,12,42);cc.stroke();});

  local(c,Q,0,7.2,78,cc=>{ellipse(cc,0,0,20,23,'#d5b58e');ellipse(cc,0,0,14,17,'#87678d');cc.strokeStyle='#c77966';cc.lineWidth=5;for(let i=0;i<4;i++){cc.beginPath();cc.arc(0,0,17,i*Math.PI/2-.21,i*Math.PI/2+.21);cc.stroke();}cc.strokeStyle='#e9c79a';cc.lineWidth=1.5;cc.beginPath();cc.ellipse(0,0,22,25,0,0,Math.PI*2);cc.stroke();});
  poly(c,[wall(5,45),wall(10.8,45),wall(10.8,96),wall(5,96)],'#a76c46','#f0c18a');
  poly(c,[wall(5.25,48),wall(10.55,48),wall(10.55,93),wall(5.25,93)],shade(c,wall(5.25,93),wall(10.55,48),'#6e70af','#67b1ba'),'#5b4771');
  poly(c,[wall(5.3,48),wall(10.5,48),wall(10.5,65),wall(5.3,65)],'#43869c');
  for(let i=0;i<5;i++)line(c,wall(5.5+i*.94,54+i%2*4),wall(6.2+i*.94,54+i%2*4),'#d4e9de',1);
  // Distant moonlit coast, reflection and thicker window frame.
  const moon=wall(9.7,82);ellipse(c,moon[0],moon[1],8*zoom,8*zoom,'#ffe8af');
  for(let i=0;i<8;i++){const x=5.3+i*.64;line(c,wall(x,58+i%3*3),wall(Math.min(x+.42,10.5),58+i%3*3),'#b7ebe377',1);}
  for(const x of [5.13,7.9,10.67])line(c,wall(x,47),wall(x,94),'#e5c493',3.5);
  line(c,wall(5.12,95),wall(10.69,95),'#f0c48b',3.5);line(c,wall(5.12,46),wall(10.69,46),'#9b643e',5);
  line(c,wall(7.9,48),wall(7.9,93),'#e5c493',3);line(c,wall(5.25,71),wall(10.55,71),'#e5c493',3);
  local(c,Q,12.9,0,78,c=>{round(c,-44,-18,88,36,7,'#5c3769','#f4c98d');c.fillStyle='#ffe9c6';c.font='bold 11px Georgia';c.textAlign='center';c.fillText('BALIKÇI',0,-2);fish(c,0,9,.65,'#d7b674');});
  for(const [x,y] of [[2.5,0],[14.6,0],[0,4.5],[0,10]])lantern(c,Q,x,y,73);
  // Central runner leads straight to seller; entrance mat has a fish emblem.
  rect(c,Q,5.8,5.5,4.4,5.8,1,'#513456','#e2b67b');rect(c,Q,6,5.7,4,5.4,1,'#71508c','#c9a276');rect(c,Q,6.14,5.84,3.72,5.12,1,'#805d96','#a481ad');for(const xx of [6.23,9.77])for(let j=0;j<10;j++){const yy=6+j*.5;poly(c,[Q(xx-.09,yy,1),Q(xx,yy-.13,1),Q(xx+.09,yy,1),Q(xx,yy+.13,1)],'#d9b682');}
  for(let j=6;j<11;j++){poly(c,[Q(8,j-.3,1),Q(8.45,j,1),Q(8,j+.3,1),Q(7.55,j,1)],'#bb94be','#d1ad85');}
  rect(c,Q,6.45,12.2,3.1,1.5,1,'#50354e','#e4b87e');rect(c,Q,6.6,12.35,2.8,1.2,1,'#805e91','#c29d77');local(c,Q,8,12.75,2,c=>fish(c,0,0,.75,'#e9bb81'));
  rect(c,Q,6.45,13.75,3.1,.25,2,'#d4a16a','#885a40');
  local(c,Q,8,13.65,3,c=>{round(c,-33,-8,66,16,4,'#5b3d68','#e4b67b');c.fillStyle='#fff0cf';c.font='bold 10px Georgia';c.textAlign='center';c.fillText('ŞEHRE DÖN',0,3);});
  // Warm floor pools add depth without a dynamic lighting cost.
  c.save();c.beginPath();[Q(0,0),Q(16,0),Q(16,14),Q(0,14)].forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.closePath();c.clip();for(const [x,y] of [[2.5,2.4],[12.7,2.8],[2.5,9.8]]){const [lx,ly]=Q(x,y);c.save();c.translate(lx,ly);c.scale(1,.5);const r=125*zoom,glow=c.createRadialGradient(0,0,0,0,0,r);glow.addColorStop(0,'#ffce7d36');glow.addColorStop(1,'#ffce7d00');c.fillStyle=glow;c.fillRect(-r,-r,r*2,r*2);c.restore();}c.restore();
  cache.key=key;cache.canvas=canvas;
 }
 const base=W.project(0,0);
 const ambient=g.createRadialGradient(width*.5,height*.43,0,width*.5,height*.48,Math.max(width,height)*.7);ambient.addColorStop(0,'#4c365b');ambient.addColorStop(.63,'#251d36');ambient.addColorStop(1,'#171224');g.fillStyle=ambient;g.fillRect(0,0,width,height);
 g.drawImage(cache.canvas,origin[0]+left-base.x*zoom,origin[1]+top-base.y*zoom,cache.canvas.width/dpr,cache.canvas.height/dpr);
 // Mounted trophies and a rope coil are decorative, outside movement geometry.
 if(props){
  for(const [k,x,y,z,w,h] of [['trophyBass',11.55,0,45,43,30],['trophyMarlin',14.5,0,43,52,32],['trophyGold',0,5.1,68,39,40],['rope',0,11.8,52,40,32]]){
   const [a,b]=P(x,y,z);props.draw(g,k,a,b,zoom,w,h,'center');
  }
 }
 function fixture(o,g,P){
  const prop=(key,x,y,z,w,h)=>{const [a,b]=P(x,y,z);return props?.draw(g,key,a,b,zoom,w,h)||false;};
  const x=o.x-o.w/2,y=o.y-o.h/2,w=o.w,h=o.h;
  const block=(xx,yy,ww,hh,z,top='#c49969',front='#825138',side='#634039',b=0)=>solid(g,P,xx,yy,ww,hh,z,top,front,side,b);
  function label(title,x0,y0,z0){local(g,P,x0,y0,z0,c=>{round(c,-29,-9,58,18,4,'#5f3d72','#dfb67c');c.fillStyle='#fff0cf';c.font='bold 10px Georgia';c.textAlign='center';c.fillText(title,0,3);});}
  function crate(xx,yy,ww,hh,z=0){block(xx,yy,ww,hh,z+18,'#c69a66','#9c6747','#785041',z);for(const k of [.22,.78])line(g,P(xx+ww*k,yy+hh,z+3),P(xx+ww*k,yy+hh,z+15),'#e1b17a',2);line(g,P(xx,yy+hh,z+12),P(xx+ww,yy+hh,z+12),'#6e4938',.8);}
  function sack(xx,yy,z){local(g,P,xx,yy,z,c=>{ellipse(c,0,0,14,6,'#42283c40');c.beginPath();c.moveTo(-11,-4);c.bezierCurveTo(-17,-16,-9,-27,-5,-27);c.lineTo(-8,-33);c.quadraticCurveTo(0,-38,8,-33);c.lineTo(5,-27);c.bezierCurveTo(15,-26,18,-8,11,-4);c.quadraticCurveTo(0,1,-11,-4);c.fillStyle=shade(c,[-12,-30],[12,0],'#e9ca92','#a78051');c.fill();c.strokeStyle='#866047';c.stroke();c.strokeStyle='#b58553';c.lineWidth=2;c.beginPath();c.moveTo(-7,-27);c.lineTo(7,-27);c.stroke();});}
  if(o.kind==='fish-planter'){
   local(g,P,o.x,o.y,0,c=>{ellipse(c,0,0,19,7,'#39243d50');round(c,-15,-27,30,26,6,shade(c,[-15,-27],[15,0],'#ac83bd','#5d3d79'),'#e5b67c');ellipse(c,0,-27,15,5,'#5d4847');for(let j=0;j<7;j++){const angle=(j-3)*.43,xx=Math.sin(angle)*25,yy=-48-Math.cos(angle)*15;c.strokeStyle='#7fa083';c.lineWidth=2;c.beginPath();c.moveTo(0,-28);c.quadraticCurveTo(xx*.45,-47,xx,yy);c.stroke();ellipse(c,xx,yy+5,6,9,'#708f77');ellipse(c,xx,yy,7,7,['#c792d9','#a772c6','#e9b8eb'][j%3]);ellipse(c,xx,yy,2,2,'#ffe0a4');}});return;
  }
  if(o.kind==='fish-tackle-display'){
   block(x,y,w,h,25,'#b58059','#956348','#674438');block(x-.03,y-.03,w+.06,h+.06,30,'#d9aa74','#aa744c','#7d523e',25);
   for(let k=0;k<2;k++){const xx=x+.25+k*1.05;crate(xx,y+.2,.85,.8,30);for(let j=0;j<3;j++)local(g,P,xx+.16+j*.23,y+.56,49,c=>{ellipse(c,0,-3,4.5,7,['#ad80cb','#b1c5bd','#d9b978'][j]);ellipse(c,0,-9,2,2,'#fff1c8');});}
   if(!prop('tackle',x+w*.7,y+h*.76,30,62,38))crate(x+w*.52,y+h*.53,.85,.66,30);
   prop('floats',x+w*.25,y+h*.77,30,41,30);label('TAKIMLAR',o.x,y+h,13);return;
  }
  if(o.kind==='fish-storage'){
   if(prop('storage',o.x,o.y,0,100,90))return;
   crate(x,y,w,h);crate(x+.09,y+.12,w*.49,h*.71,18);sack(x+w*.8,y+h*.35,18);sack(x+w*.75,y+h*.75,18);local(g,P,x+w*.32,y+h*.48,37,c=>{round(c,-12,-11,24,11,3,'#829a98','#e3c095');ellipse(c,0,-11,12,4,'#adcdc1');});return;
  }
  if(o.kind==='fish-seller'){
   if(prop('merchant',o.x,o.y,0,82,102))return;
   if(merchantReady){const [a,b]=P(o.x,o.y,0),height=102*zoom,width=height*120/180;g.drawImage(merchant,a-width/2,b-height,width,height);return;}
   local(g,P,o.x,o.y,0,c=>{
    ellipse(c,0,-2,19,6,'#24162655');round(c,-12,-40,24,33,8,'#69537b','#422e4e');round(c,-14,-59,28,30,9,'#596b7b','#3b344e');round(c,-10,-55,20,26,4,'#9670b0','#e5b77d');
    for(const k of [-1,1]){round(c,k*16-4,-57,8,24,4,'#536879','#41364f');ellipse(c,k*16,-34,4.5,6,'#e1b28e');round(c,k*7-4,-15,9,15,3,'#5b4039');}
    ellipse(c,0,-70,17,20,'#e7b792');ellipse(c,-15,-69,3,5,'#d4a27f');ellipse(c,15,-69,3,5,'#d4a27f');
    ellipse(c,0,-82,19,11,'#777278');round(c,-19,-88,38,9,5,'#705187','#d2a971');ellipse(c,0,-88,16,8,'#9474b2');round(c,-20,-82,40,5,2,'#bd9459');
    ellipse(c,-6,-70,2.6,3.2,'#352735');ellipse(c,6,-70,2.6,3.2,'#352735');ellipse(c,-6.5,-71,1,1,'#fff1da');ellipse(c,5.5,-71,1,1,'#fff1da');ellipse(c,0,-64,2,2,'#c28e73');c.beginPath();c.moveTo(-5,-61);c.quadraticCurveTo(0,-58,5,-61);c.strokeStyle='#8e6159';c.stroke();
    round(c,-7,-51,14,13,3,'#bb986a','#8b684b');fish(c,0,-45,.32,'#f7d4a0');
   });return;
  }
  if(o.kind==='fish-counter'){
   const a=W.project(x,y+h),b=W.project(x+w,y);
   if(prop('counter',o.x,o.y,0,Math.abs(b.x-a.x)+8,94))return;
   block(x+.04,y+.04,w-.08,h-.08,6,'#9c694c','#794637','#573844');
   block(x,y,w,h,35,'#a36b4a','#b37b54','#8c5847');block(x-.08,y-.08,w+.16,h+.16,42,'#d9a875','#c59462','#9e6948',35);
   for(let j=0;j<5;j++)line(g,P(x+.12,y+.16+j*.23,42),P(x+w-.1,y+.16+j*.23,42),'#a974474e',.9);
   for(const xx of [x+.07,x+w-.22])block(xx,y+h-.03,.15,.06,34,'#e3b482','#b78a60','#926446',5);
   for(let k=0;k<3;k++){const a=x+.22+k*w/3,b=a+w/3-.45;poly(g,[P(a,y+h,7),P(b,y+h,7),P(b,y+h,29),P(a,y+h,29)],shade(g,P(a,y+h,29),P(b,y+h,7),'#a07bb4','#583d72'),'#e2b580');line(g,P(a+.07,y+h,9),P(b-.07,y+h,9),'#4e355f');}
   local(g,P,o.x,y+h,19,c=>fish(c,0,0,.9,'#e4b97e'));
   block(x+.35,y+.25,.7,.5,51,'#c5ac91','#78676a','#514953',42);local(g,P,x+.65,y+.48,51,c=>{round(c,-12,-17,24,16,4,'#665276','#d5af82');round(c,-8,-14,16,7,2,'#a4cfbc','#405d59');c.fillStyle='#dfc3a0';for(let j=0;j<3;j++)c.fillRect(-7+j*5,-4,3,2);});local(g,P,x+1.8,y+.52,41,c=>{round(c,-13,-3,26,15,2,'#745179','#e8b879');round(c,-11,-4,22,12,1,'#f2d9ae');for(let j=0;j<3;j++){c.fillStyle='#9d7958';c.fillRect(-7,-1+j*3,14,1);}});if(!prop('tackle',x+w-.85,y+.62,40,46,36))local(g,P,x+w-.85,y+.62,40,c=>round(c,-16,-15,32,15,4,'#688b8b','#bb9763'));return;
  }
  if(o.kind==='fish-rods'){
   block(x,y,w,h,9,'#ba865e','#86533e','#684039');block(x,y,.18,h,86,'#ad805c','#855941','#69413d',9);
   for(const yy of [y,y+h-.16])block(x,yy,w,.16,79,'#d1a37b','#996449','#754a3c',9);
   block(x+w-.18,y,.18,h,18,'#c69b70','#80533c','#69413d',9);
   block(x+.18,y+.16,w-.36,h-.32,13,'#c89c68','#825138','#634039',9);
   for(let j=0;j<5;j++)line(g,P(x+.18,y+.48+j*.85,13),P(x+w-.2,y+.48+j*.85,13),'#78513d',1);
   
   for(let j=0;j<5;j++){const yy=y+.48+j*.85;if(prop('rod',x+.60,yy,13,40,77))continue;const a=P(x+.65,yy,13),b=P(x+.12,yy+.15,88);line(g,a,b,['#a27540','#80b9bb','#ad87d1'][j%3],3);local(g,P,x+.65,yy,27,c=>{ellipse(c,0,0,6,6,'#be945d');ellipse(c,0,0,3,3,'#694f72');});}local(g,P,o.x,y+h,31,c=>{round(c,-23,-9,46,18,4,'#6c477c','#e3b77e');c.fillStyle='#fff0cc';c.font='bold 10px Georgia';c.textAlign='center';c.fillText('OLTALAR',0,3);});return;
  }
  if(o.kind==='fish-bait'){
   block(x,y,w,h,18,'#ba8c63','#9f6c4d','#76503e');block(x,y,.14,h,79,'#d5a777','#80533c','#69413d',18);block(x+w-.14,y,.14,h,79,'#d5a777','#80533c','#69413d',18);block(x,y,w,.14,78,'#986b51','#80533c','#69413d',18);for(const z of [40,67]){block(x,y,w,h,z,'#ceaa79','#976c4b','#79503c',z-4);for(let j=0;j<5;j++)local(g,P,x+.35+j*.68,y+.6,z,c=>{round(c,-6,-16,12,16,4,shade(c,[-6,-16],[6,0],j%2?'#a5d8c1':'#d0a6d9',j%2?'#4d8f8f':'#885891'),'#65546d');round(c,-7,-19,14,5,2,'#dfb27c','#8d6247');round(c,-5,-10,10,6,1,'#ead8b8','#ab8c70');ellipse(c,-3,-13,1.2,2.5,'#ffefdb');});}for(const xx of [x,x+w-.12])block(xx,y,.12,h,70,'#c69b70','#80533c','#69413d',18);prop('floats',x+w*.5,y+.58,70,36,30);block(x+.2,y+.13,.72,.76,26,'#d2a174','#976343','#674439',18);block(x+w-.95,y+.13,.72,.76,26,'#d2a174','#976343','#674439',18);local(g,P,o.x,y+h,12,c=>{round(c,-26,-8,52,16,4,'#6c477c','#e3b77e');c.fillStyle='#fff0cc';c.font='bold 10px Georgia';c.textAlign='center';c.fillText('YEMLER',0,3);});return;
  }
  if(o.kind==='fish-crates'){if(prop('fishcrate',o.x,o.y,0,105,75))return;block(x,y,w,h,18,'#bd936d','#87583e','#60403a');crate(x+.08,y+.1,w*.45,h*.8,18);rect(g,P,x+.14,y+.18,w*.4,h*.72,37,'#b0c7c3','#c2b1a0');for(let j=0;j<4;j++)local(g,P,x+w*.24,y+.35+j*.41,38,c=>fish(c,0,0,.55,['#b3c8cf','#d5ad72','#91b4c8','#b6a8ca'][j]));if(!prop('cooler',x+w*.73,y+h*.55,18,74,58))crate(x+w*.54,y+.25,w*.41,h*.8,18);label('BALIKLAR',o.x,y+h,10);return;}
  if(o.kind==='fish-barrel'){if(prop('barrel',o.x,o.y,0,56,65))return;crate(x+.04,y+.04,w-.08,h-.08);if(prop('bucket',o.x,o.y,18,55,52))return;}
  if(o.kind==='fish-net'){block(x,y,w,h,5,'#b38559','#8f6045','#604039');sack(x+.24,y+.23,5);if(prop('net',o.x+.15,o.y,5,67,88))return;}
  local(g,P,o.x,o.y,0,c=>{ellipse(c,0,-2,24,9,'#33243b55');if(o.kind==='fish-barrel'){round(c,-17,-32,34,31,7,'#9e6749','#68433b');ellipse(c,0,-32,17,7,'#c89b6a');ellipse(c,0,-32,12,4,'#685149');for(const yy of [-26,-9])round(c,-18,yy,36,4,2,'#b7a08c','#70564b');}else{round(c,-21,-11,42,11,4,'#9f7654','#68433b');c.strokeStyle='#d5b991';c.lineWidth=1.5;for(let j=0;j<6;j++){c.beginPath();c.moveTo(-18+j*7,-46);c.lineTo(-18+j*7,-12);c.stroke();}for(let j=0;j<5;j++){c.beginPath();c.moveTo(-18,-46+j*8);c.lineTo(18,-46+j*8);c.stroke();}round(c,-22,-49,44,5,2,'#a77a50','#67463c');}});
 }
 // Cache each fixture separately to retain depth ordering with walking avatars.
 const fixtureKey=key+'|'+Number(merchantReady)+'|'+(props?.getRevision?.()||0);
 if(fixtures.key!==fixtureKey){fixtures.key=fixtureKey;fixtures.sprites.clear();}
 function paintFixture(o){
  let sprite=fixtures.sprites.get(o.id);
  if(!sprite){
   const center=W.project(o.x,o.y),corners=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([a,b])=>W.project(o.x+a*(o.w/2+.2),o.y+b*(o.h/2+.2)));
   const l=Math.floor(Math.min(...corners.map(q=>(q.x-center.x)*zoom))-55*zoom-4);
   const top=Math.floor(Math.min(...corners.map(q=>(q.y-center.y-120)*zoom))-20*zoom-4);
   const right=Math.ceil(Math.max(...corners.map(q=>(q.x-center.x)*zoom))+55*zoom+4);
   const bottom=Math.ceil(Math.max(...corners.map(q=>(q.y-center.y)*zoom))+24*zoom+4);
   const canvas=document.createElement('canvas');canvas.width=Math.ceil((right-l)*dpr);canvas.height=Math.ceil((bottom-top)*dpr);
   const ctx=canvas.getContext('2d');if(!ctx){fixture(o,g,P);return;}ctx.setTransform(dpr,0,0,dpr,0,0);
   const Q=(x,y,z=0)=>{const q=W.project(x,y);return [(q.x-center.x)*zoom-l,(q.y-center.y-z)*zoom-top];};
   fixture(o,ctx,Q);sprite={canvas,l,top};fixtures.sprites.set(o.id,sprite);
  }
  const [x,y]=P(o.x,o.y);g.drawImage(sprite.canvas,x+sprite.l,y+sprite.top,sprite.canvas.width/dpr,sprite.canvas.height/dpr);
 }
 const sorted=[...W.objects,...actors,{id:'fish-local-player',x:p.x,y:p.y}].sort((a,b)=>(a.x+a.y)-(b.x+b.y));
 for(const o of sorted){if(o.id==='fish-local-player')drawPlayer();else if(o.kind==='remoteActor')drawRemote(o);else paintFixture(o);}
}
root.CityFishShopInterior={paint};
})(globalThis);

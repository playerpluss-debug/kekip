/* KEKIP City — original fishing shop cutaway. Original room art + optional CC0 fishing props.
   The physical layout lives in city-regions-1601, shared with the server. */
(function(root){'use strict';
const cache={key:'',canvas:null},fixtures={key:'',sprites:new Map()};let props=null,propsRequested=false,merchant=null,merchantReady=false,merchantRequested=false,merchantYaw=0,merchantAt=0;
function prepareProps(){if(propsRequested)return;propsRequested=true;import('./city-fish-shop-props.mjs?v=15').then(m=>{props=m;return m.prepare();}).catch(e=>console.warn('Fish shop props unavailable',e));}
// Stable topological painter order for an isometric X/Z ground plane.
// A comparator based on different pairwise formulas is not transitive; use explicit dependencies.
function depthOrder(items){
 const n=items.length,edges=Array.from({length:n},()=>new Set()),incoming=Array(n).fill(0);
 const bounds=items.map(o=>{const w=o.w||0,h=o.h||0;return {x0:o.x-w/2,x1:o.x+w/2,y0:o.y-h/2,y1:o.y+h/2,depth:o.x+o.y};});
 const eps=.0001;
 function edge(a,b){if(!edges[a].has(b)){edges[a].add(b);incoming[b]++;}}
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
  const a=bounds[i],b=bounds[j];
  // Screen-horizontal ranges in tile units. A small margin covers character shoulders.
  if(a.x1-a.y0+.45<b.x0-b.y1||b.x1-b.y0+.45<a.x0-a.y1)continue;
  const aBefore=a.x1<=b.x0+eps||a.y1<=b.y0+eps;
  const bBefore=b.x1<=a.x0+eps||b.y1<=a.y0+eps;
  if(aBefore&&!bBefore)edge(i,j);
  else if(bBefore&&!aBefore)edge(j,i);
 }
 const remaining=new Set(items.map((_,i)=>i)),out=[];
 const stable=(a,b)=>bounds[a].depth-bounds[b].depth||String(items[a].id).localeCompare(String(items[b].id));
 while(remaining.size){
  const available=[...remaining].filter(i=>incoming[i]===0).sort(stable);
  // Degenerate overlapping silhouettes may cycle; choose a deterministic fallback.
  const i=available[0]??[...remaining].sort(stable)[0];
  remaining.delete(i);out.push(items[i]);for(const j of edges[i])incoming[j]--;
 }
 return out;
}
function paint({g,P,W,zoom,dpr,width,height,p,actors,drawPlayer,drawRemote,t=performance.now()}){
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
 const left=(Math.min(...corners.map(q=>q.x))-45)*zoom-12,top=(Math.min(...corners.map(q=>q.y))-208)*zoom-12;
 const sw=Math.ceil((Math.max(...corners.map(q=>q.x))+45)*zoom-left+12),sh=Math.ceil((Math.max(...corners.map(q=>q.y))+40)*zoom-top+12);
 const key=zoom.toFixed(6)+'|'+dpr+'|retail-v8|'+Number(!!props?.has('floor'))+'|'+Number(!!props?.has('floorDark'));
 if(cache.key!==key){
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(sw*dpr);canvas.height=Math.ceil(sh*dpr);const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  const Q=(x,y,z=0)=>{const q=W.project(x,y);return [q.x*zoom-left,(q.y-z)*zoom-top];};
  solid(c,Q,0,0,16,14,0,'#af805c','#684253','#4d374a',-18);
  // Original KayKit 4x4 plank mesh, baked at the same scale as the city.
  if(props?.has('floor')){
   c.save();c.beginPath();[Q(0,0),Q(16,0),Q(16,14),Q(0,14)].forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.closePath();c.clip();
   for(let yy=2;yy<16;yy+=4)for(let xx=2;xx<16;xx+=4){const [px,py]=Q(xx,yy);props.draw(c,'floor',px,py,zoom,0,0,'world');}
   c.restore();
  }else{
  // Fallback plank geometry only if the uploaded floor asset is unavailable.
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
  }
  // Perimeter trim and a fitted threshold, matching the cutaway silhouette.
  for(const [x,y,w,h] of [[0,0,16,.19],[0,0,.19,14],[15.81,0,.19,14],[0,13.81,6.45,.19],[9.55,13.81,6.45,.19]])rect(c,Q,x,y,w,h,1,'#775039','#d6a16b');
  // Ground ambient occlusion stays inside the floor footprint and follows long furniture shapes.
  c.save();c.beginPath();[Q(0,0),Q(16,0),Q(16,14),Q(0,14)].forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath();c.clip();
  for(let i=0;i<7;i++){
   const d=.12+i*.17,alpha=(.062-i*.007).toFixed(3);
   rect(c,Q,0,0,16,d,.2,'rgba(36,24,32,'+alpha+')');
   rect(c,Q,0,0,d,14,.2,'rgba(36,24,32,'+alpha+')');
   rect(c,Q,16-d,0,d,14,.2,'rgba(36,24,32,'+alpha+')');
   rect(c,Q,0,14-d,16,d,.2,'rgba(36,24,32,'+alpha+')');
  }
  for(const o of W.objects){
   const {x,y,w,h}=o;
   // Layered projected footprints, not one circular blob around every fixture.
   for(let i=0;i<6;i++){const spread=.09+i*.075,alpha=(.085-i*.012).toFixed(3);
    rect(c,Q,x-w/2-spread+.08,y-h/2-spread+.12,w+spread*2,h+spread*2,.3,'rgba(43,28,37,'+alpha+')');
   }
  }
  c.restore();
  // Thick architectural walls with cornice and storage ledges.
  const H=177,th=.38;
  for(const [axis,n] of [['x',16],['y',14]]){
   const q=(v,z,d=0)=>axis==='x'?Q(v,-d,z):Q(-d,v,z);
   poly(c,[q(0,0),q(n,0),q(n,H),q(0,H)],shade(c,q(0,H),q(n,0),axis==='x'?'#a486bb':'#9172a5','#55405f'),'#50374c');
   poly(c,[q(0,0),q(n,0),q(n,42),q(0,42)],'#724b3e','#4c3238');
   for(let i=0;i<n;i+=.55)line(c,q(i,3),q(i,41),'#b3825c',.85);
   for(let i=0;i<n;i+=2){
    const end=Math.min(n-.12,i+1.88);if(end<=i+.12)continue;
    poly(c,[q(i+.12,48),q(end,48),q(end,H-17),q(i+.12,H-17)],shade(c,q(i+.12,H-17),q(end,48),'#b894c755','#65497844'),'#d8b88b77');
    line(c,q(i+.08,46),q(i+.08,H-10),'#674b68',2);
   }
   for(const z of [5,44,H-12,H-4]){line(c,q(0,z),q(n,z),'#573a38',5);line(c,q(0,z+2),q(n,z+2),'#d4a873',2);}
   poly(c,[q(0,H),q(n,H),q(n,H,th),q(0,H,th)],'#e5bd8a','#75513f');
   poly(c,[q(n,0),q(n,H),q(n,H,th),q(n,0,th)],'#573c47','#49313e');
   for(const v of [0,n/2,n-.08])poly(c,[q(v-.10,0),q(v+.10,0),q(v+.10,H),q(v-.10,H)],shade(c,q(v-.1,H),q(v+.1,0),'#bd9169','#77513c'),'#593c40');
  }
  // Continuous timber lintels, with recessed beam faces instead of painted merchandise.
  for(const [axis,n] of [['x',16],['y',14]]){
   const q=(v,z,d=.10)=>axis==='x'?Q(v,d,z):Q(d,v,z);
   poly(c,[q(.18,145),q(n-.18,145),q(n-.18,159),q(.18,159)],'#67473f','#4b3340');
   poly(c,[q(.18,159),q(n-.18,159),q(n-.18,159,.25),q(.18,159,.25)],'#c5986c','#76503f');
   line(c,q(.18,147),q(n-.18,147),'#c18e5c',2);
   for(let v=.25;v<n;v+=3.2){
    poly(c,[q(v,42),q(v+.17,42),q(v+.17,146),q(v,146)],'#795647','#4e3841');
    line(c,q(v+.03,43),q(v+.03,145),'#be926b',1.5);
   }
  }
  // Sea-view window and nautical wall sign.
  const wall=(x,z)=>Q(x,0,z);
  const board=(x,z,w,h,fill,edge)=>poly(c,[wall(x,z),wall(x+w,z),wall(x+w,z+h),wall(x,z+h)],fill,edge);
  // Left wall: framed nautical chart, ropes and inset timber trim.
  const leftBoard=(y,z,w,h,color,edge)=>poly(c,[Q(0,y,z),Q(0,y+w,z),Q(0,y+w,z+h),Q(0,y,z+h)],color,edge);
  leftBoard(1.1,46,2.6,49,'#6a4239','#e7b77d');leftBoard(1.25,49,2.3,43,'#e3c69a','#a57d5c');
  for(let i=0;i<5;i++)line(c,Q(0,1.45,54+i*7),Q(0,3.3,55+i*7),'#8aafab88',.7);
  poly(c,[Q(0,1.5,59),Q(0,2.2,67),Q(0,2.75,61),Q(0,3.1,80),Q(0,2.05,83),Q(0,1.5,74)],'#a3b48c','#738c80');
  local(c,Q,0,7.2,78,cc=>{ellipse(cc,0,0,20,23,'#d5b58e');ellipse(cc,0,0,14,17,'#87678d');cc.strokeStyle='#c77966';cc.lineWidth=5;for(let i=0;i<4;i++){cc.beginPath();cc.arc(0,0,17,i*Math.PI/2-.21,i*Math.PI/2+.21);cc.stroke();}cc.strokeStyle='#e9c79a';cc.lineWidth=1.5;cc.beginPath();cc.ellipse(0,0,22,25,0,0,Math.PI*2);cc.stroke();});
  poly(c,[wall(5,(45)+29),wall(10.8,(45)+29),wall(10.8,(96)+29),wall(5,(96)+29)],'#a76c46','#f0c18a');
  poly(c,[wall(5.25,(48)+29),wall(10.55,(48)+29),wall(10.55,(93)+29),wall(5.25,(93)+29)],shade(c,wall(5.25,(93)+29),wall(10.55,(48)+29),'#6e70af','#67b1ba'),'#5b4771');
  poly(c,[wall(5.3,(48)+29),wall(10.5,(48)+29),wall(10.5,(65)+29),wall(5.3,(65)+29)],'#43869c');
  for(let i=0;i<5;i++)line(c,wall(5.5+i*.94,(54+i%2*4)+29),wall(6.2+i*.94,(54+i%2*4)+29),'#d4e9de',1);
  // Distant moonlit coast, reflection and thicker window frame.
  const moon=wall(9.7,(82)+29);ellipse(c,moon[0],moon[1],8*zoom,8*zoom,'#ffe8af');
  for(let i=0;i<8;i++){const x=5.3+i*.64;line(c,wall(x,(58+i%3*3)+29),wall(Math.min(x+.42,10.5),58+i%3*3+29),'#b7ebe377',1);}
  for(const x of [5.13,7.9,10.67])line(c,wall(x,(47)+29),wall(x,(94)+29),'#e5c493',3.5);
  line(c,wall(5.12,(95)+29),wall(10.69,(95)+29),'#f0c48b',3.5);line(c,wall(5.12,(46)+29),wall(10.69,(46)+29),'#9b643e',5);
  line(c,wall(7.9,(48)+29),wall(7.9,(93)+29),'#e5c493',3);line(c,wall(5.25,(71)+29),wall(10.55,(71)+29),'#e5c493',3);
  for(const [x,y] of [[4.7,0],[15.3,0],[0,4.5],[0,10]])lantern(c,Q,x,y,111);
  // Compact woven natural-fibre rug: cream ground, muted plum and clay border.
  const rug=(x,y,w,h)=>{
   rect(c,Q,x-.035,y-.035,w+.07,h+.07,.6,'#51372d55');
   rect(c,Q,x,y,w,h,1,'#694b59','#6d4a43');
   rect(c,Q,x+.10,y+.10,w-.20,h-.20,1,'#d6bf9a','#b49a79');
   rect(c,Q,x+.19,y+.19,w-.38,h-.38,1,'#81566a');
   rect(c,Q,x+.27,y+.27,w-.54,h-.54,1,'#e2cfad');
   for(let i=.36;i<h-.30;i+=.12)line(c,Q(x+.29,y+i,1.1),Q(x+w-.29,y+i,1.1),'#947d6527',.48);
   for(let i=.42;i<w-.36;i+=.27)line(c,Q(x+i,y+.29,1.1),Q(x+i,y+h-.29,1.1),'#fff2d728',.45);
   for(const yy of [y+.43,y+h-.43]){
    line(c,Q(x+.40,yy,1.2),Q(x+w-.40,yy,1.2),'#aa7865',1.3);
    for(let i=.50;i<w-.40;i+=.40)poly(c,[Q(x+i-.08,yy,1.2),Q(x+i,yy-.065,1.2),Q(x+i+.08,yy,1.2),Q(x+i,yy+.065,1.2)],'#785368');
   }
   for(let i=.10;i<w-.05;i+=.14)for(const yy of [y,y+h]){
    const d=yy===y?-.12:.12;line(c,Q(x+i,yy,1),Q(x+i+.025,yy+d,1),'#dbc4a0',1.1);
   }
  };
  rug(6.55,6.35,2.90,3.85);
  rug(7.02,12.12,1.96,.98);
  rect(c,Q,6.45,13.75,3.1,.25,2,'#d4a16a','#885a40');
  // Project warm pools onto the wood floor. Window bounce is cooler and much softer.
  c.save();c.beginPath();[Q(0,0),Q(16,0),Q(16,14),Q(0,14)].forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.closePath();c.clip();
  c.globalCompositeOperation='screen';
  for(const [x,y,r,inner,middle] of [[4.7,2.1,175,'#e5a55b45','#b7732c18'],[13.2,2.8,175,'#e5a55b40','#b7732c14'],[2.2,9.8,145,'#e5a55b36','#b7732c12'],[8,3.5,145,'#9fc5ee24','#6686c40c']]){
   const [lx,ly]=Q(x,y);c.save();c.translate(lx,ly);c.scale(1,.5);
   const radius=r*zoom,glow=c.createRadialGradient(0,0,0,0,0,radius);glow.addColorStop(0,inner);glow.addColorStop(.48,middle);glow.addColorStop(1,'#00000000');c.fillStyle=glow;c.fillRect(-radius,-radius,radius*2,radius*2);c.restore();
  }c.restore();
  cache.key=key;cache.canvas=canvas;
 }
 const base=W.project(0,0);
 const ambient=g.createRadialGradient(width*.5,height*.43,0,width*.5,height*.48,Math.max(width,height)*.7);ambient.addColorStop(0,'#30273c');ambient.addColorStop(.63,'#211b2b');ambient.addColorStop(1,'#16121e');g.fillStyle=ambient;g.fillRect(0,0,width,height);
 g.drawImage(cache.canvas,origin[0]+left-base.x*zoom,origin[1]+top-base.y*zoom,cache.canvas.width/dpr,cache.canvas.height/dpr);
 function fixture(o,g,P){
  // Each furniture assembly has a real 3D depth buffer; the old canvas drawing is only a load-failure fallback.
  const modelKey=o.kind==='fish-front-cabinet'?(o.id.endsWith('left')?'fish-front-cabinet-left':'fish-front-cabinet-right'):o.kind;
  const [fx,fy]=P(o.x,o.y,0);
  if(o.kind!=='fish-seller'&&props?.draw(g,modelKey,fx,fy,zoom,0,0,'world'))return;
  const prop=(key,x,y,z,w,h)=>{const [a,b]=P(x,y,z);return props?.draw(g,key,a,b,zoom,w,h)||false;};
  const x=o.x-o.w/2,y=o.y-o.h/2,w=o.w,h=o.h;
  const block=(xx,yy,ww,hh,z,top='#c49969',front='#825138',side='#634039',b=0)=>solid(g,P,xx,yy,ww,hh,z,top,front,side,b);
  function label(title,x0,y0,z0){local(g,P,x0,y0,z0,c=>{round(c,-29,-9,58,18,4,'#5f3d72','#dfb67c');c.fillStyle='#fff0cf';c.font='bold 10px Georgia';c.textAlign='center';c.fillText(title,0,3);});}
  function crate(xx,yy,ww,hh,z=0){block(xx,yy,ww,hh,z+18,'#c69a66','#9c6747','#785041',z);for(const k of [.22,.78])line(g,P(xx+ww*k,yy+hh,z+3),P(xx+ww*k,yy+hh,z+15),'#e1b17a',2);line(g,P(xx,yy+hh,z+12),P(xx+ww,yy+hh,z+12),'#6e4938',.8);}
  function sack(xx,yy,z){local(g,P,xx,yy,z,c=>{ellipse(c,0,0,14,6,'#42283c40');c.beginPath();c.moveTo(-11,-4);c.bezierCurveTo(-17,-16,-9,-27,-5,-27);c.lineTo(-8,-33);c.quadraticCurveTo(0,-38,8,-33);c.lineTo(5,-27);c.bezierCurveTo(15,-26,18,-8,11,-4);c.quadraticCurveTo(0,1,-11,-4);c.fillStyle=shade(c,[-12,-30],[12,0],'#e9ca92','#a78051');c.fill();c.strokeStyle='#866047';c.stroke();c.strokeStyle='#b58553';c.lineWidth=2;c.beginPath();c.moveTo(-7,-27);c.lineTo(7,-27);c.stroke();});}
  if(o.kind==='fish-planter'){
   local(g,P,o.x,o.y,0,c=>{ellipse(c,0,0,19,7,'#39243d50');round(c,-15,-27,30,26,6,shade(c,[-15,-27],[15,0],'#ac83bd','#5d3d79'),'#e5b67c');ellipse(c,0,-27,15,5,'#5d4847');for(let j=0;j<7;j++){const angle=(j-3)*.43,xx=Math.sin(angle)*25,yy=-48-Math.cos(angle)*15;c.strokeStyle='#7fa083';c.lineWidth=2;c.beginPath();c.moveTo(0,-28);c.quadraticCurveTo(xx*.45,-47,xx,yy);c.stroke();ellipse(c,xx,yy+5,6,9,'#708f77');ellipse(c,xx,yy,7,7,['#c792d9','#a772c6','#e9b8eb'][j%3]);ellipse(c,xx,yy,2,2,'#ffe0a4');}});return;
  }
  if(o.kind==='fish-wall-stock'||o.kind==='fish-front-cabinet'){
   const rear=o.kind==='fish-wall-stock',z=rear?55:38;
   block(x,y,w,h,8,'#b58a61','#75503e','#62413f');block(x,y,w,h,z,'#b88b61','#80533e','#6e4945',8);
   block(x-.04,y-.04,w+.08,h+.08,z+4,'#dfb57b','#9e6b48','#77513e',z);
   for(let j=0;j<3;j++){const a=x+.12+j*w/3,b=a+w/3-.19;poly(g,[P(a,y+h,11),P(b,y+h,11),P(b,y+h,z-5),P(a,y+h,z-5)],'#785581','#cba16f');local(g,P,(a+b)/2,y+h,z*.54,c=>round(c,-4,-2,8,4,2,'#e4bf85','#815639'));}
   if(rear){
    for(const xx of [x,x+w-.12])block(xx,y,.12,h,105,'#ba8c62','#926344','#6e4844',z);
    block(x,y,w,.15,105,'#987052','#80523e','#65413c',z);
    block(x,y,w,h,81,'#d8b27a','#986744','#75503e',77);block(x,y,w,h,105,'#c99d68','#986744','#75503e',101);
    for(const [k,f,z0] of [['tackle',.22,59],['cooler',.71,59],['bucket',.22,81],['floats',.72,81]])prop(k,x+w*f,y+h*.57,z0,45,34);
   }else for(const [k,f] of [['storage',.21],['barrel',.56],['fishcrate',.8]])prop(k,x+w*f,y+h*.52,z+4,48,50);
   return;
  }
  if(o.kind==='fish-tackle-display'){
   block(x,y,w,h,25,'#b58059','#956348','#674438');block(x-.03,y-.03,w+.06,h+.06,30,'#d9aa74','#aa744c','#7d523e',25);
   for(let k=0;k<2;k++){const xx=x+.18+k*.83;crate(xx,y+.2,.68,.8,30);for(let j=0;j<3;j++)local(g,P,xx+.16+j*.23,y+.56,49,c=>{ellipse(c,0,-3,4.5,7,['#ad80cb','#b1c5bd','#d9b978'][j]);ellipse(c,0,-9,2,2,'#fff1c8');});}
   if(!prop('tackle',x+w*.7,y+h*.76,30,62,38))crate(x+w*.52,y+h*.53,.85,.66,30);
   prop('floats',x+w*.25,y+h*.77,30,41,30);prop('bucket',x+w*.75,y+h*.36,30,48,42);prop('net',x+w*.24,y+h*.38,30,36,58);label('TAKIMLAR',o.x,y+h,13);return;
  }
  if(o.kind==='fish-storage'){
   const stock=[['storage',.25,.24,105,90],['storage',.65,.68,105,90],['barrel',.28,.80,54,60]];
   let count=0;for(const [k,fx,fy,ww,hh] of stock)if(prop(k,x+w*fx,y+h*fy,0,ww,hh))count++;if(count===stock.length)return;
   crate(x,y,w,h);crate(x+.09,y+.12,w*.49,h*.71,18);sack(x+w*.8,y+h*.35,18);sack(x+w*.75,y+h*.75,18);local(g,P,x+w*.32,y+h*.48,37,c=>{round(c,-12,-11,24,11,3,'#829a98','#e3c095');ellipse(c,0,-11,12,4,'#adcdc1');});return;
  }
  if(o.kind==='fish-seller'){
   if(prop('merchant',o.x,o.y,0,100,132))return;
   if(merchantReady){const [a,b]=P(o.x,o.y,0),height=126*zoom,width=height*120/180;g.drawImage(merchant,a-width/2,b-height,width,height);return;}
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
   const endW=.95;block(x,y,endW,h,45,'#b98d60','#82523f','#64423f');
   block(x+w-endW,y,endW,h,45,'#b98d60','#82523f','#64423f');
   for(const xx of [x,x+w-endW]){block(xx-.02,y-.03,endW+.04,h+.06,49,'#d6a876','#a46f49','#805441',45);prop('tackle',xx+endW*.5,o.y,49,44,30);}
   if(prop('counter',o.x,o.y,0,Math.abs(b.x-a.x)*.83,108))return;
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
   
   for(let j=0;j<6;j++){const yy=y+.43+j*(h-.8)/5;const a=P(x+w*.74,yy,14),b=P(x+.18,yy+.12,102);
    line(g,a,b,'#3c2b37',4.6);line(g,a,b,['#d6b06a','#7db6b6','#a98bd2'][j%3],2.9);
    const t=P(x+w*.61,yy,38);ellipse(g,t[0],t[1],4.8*zoom,4.8*zoom,'#b7a18c');ellipse(g,t[0],t[1],2.4*zoom,2.4*zoom,'#554552');
    if(j%2===0)prop('rod',x+w*.5,yy,13,44,92);
   }local(g,P,o.x,y+h,31,c=>{round(c,-23,-9,46,18,4,'#6c477c','#e3b77e');c.fillStyle='#fff0cc';c.font='bold 10px Georgia';c.textAlign='center';c.fillText('OLTALAR',0,3);});return;
  }
  if(o.kind==='fish-bait'){
   block(x,y,w,h,18,'#ba8c63','#9f6c4d','#76503e');block(x,y,.14,h,108,'#d5a777','#80533c','#69413d',18);block(x+w-.14,y,.14,h,108,'#d5a777','#80533c','#69413d',18);block(x,y,w,.14,107,'#986b51','#80533c','#69413d',18);for(const z of [40,67,94]){block(x,y,w,h,z,'#ceaa79','#976c4b','#79503c',z-4);for(let j=0;j<5;j++)local(g,P,x+.35+j*.68,y+.6,z,c=>{round(c,-6,-16,12,16,4,shade(c,[-6,-16],[6,0],j%2?'#a5d8c1':'#d0a6d9',j%2?'#4d8f8f':'#885891'),'#65546d');round(c,-7,-19,14,5,2,'#dfb27c','#8d6247');round(c,-5,-10,10,6,1,'#ead8b8','#ab8c70');ellipse(c,-3,-13,1.2,2.5,'#ffefdb');});}for(const xx of [x,x+w-.12])block(xx,y,.12,h,70,'#c69b70','#80533c','#69413d',18);prop('floats',x+w*.5,y+.58,70,36,30);block(x+.2,y+.13,.72,.76,26,'#d2a174','#976343','#674439',18);block(x+w-.95,y+.13,.72,.76,26,'#d2a174','#976343','#674439',18);local(g,P,o.x,y+h,12,c=>{round(c,-26,-8,52,16,4,'#6c477c','#e3b77e');c.fillStyle='#fff0cc';c.font='bold 10px Georgia';c.textAlign='center';c.fillText('YEMLER',0,3);});return;
  }
  if(o.kind==='fish-crates'){const a1=prop('fishcrate',x+w*.36,y+h*.30,0,91,74),a2=prop('fishcrate',x+w*.62,y+h*.72,0,85,70);if(a1&&a2){prop('cooler',x+w*.18,y+h*.73,0,47,43);return;}block(x,y,w,h,18,'#bd936d','#87583e','#60403a');crate(x+.08,y+.1,w*.45,h*.8,18);rect(g,P,x+.14,y+.18,w*.4,h*.72,37,'#b0c7c3','#c2b1a0');for(let j=0;j<4;j++)local(g,P,x+w*.24,y+.35+j*.41,38,c=>fish(c,0,0,.55,['#b3c8cf','#d5ad72','#91b4c8','#b6a8ca'][j]));if(!prop('cooler',x+w*.73,y+h*.55,18,74,58))crate(x+w*.54,y+.25,w*.41,h*.8,18);label('BALIKLAR',o.x,y+h,10);return;}
  if(o.kind==='fish-barrel'){if(prop('barrel',o.x,o.y,0,65,80)){prop('bucket',x+w*.18,y+h*.83,0,32,32);return;}crate(x+.04,y+.04,w-.08,h-.08);if(prop('bucket',o.x,o.y,18,55,52))return;}
  if(o.kind==='fish-net'){block(x,y,w,h,5,'#b38559','#8f6045','#604039');sack(x+.24,y+.23,5);if(prop('net',o.x+.15,o.y,5,67,88))return;}
  local(g,P,o.x,o.y,0,c=>{ellipse(c,0,-2,24,9,'#33243b55');if(o.kind==='fish-barrel'){round(c,-17,-32,34,31,7,'#9e6749','#68433b');ellipse(c,0,-32,17,7,'#c89b6a');ellipse(c,0,-32,12,4,'#685149');for(const yy of [-26,-9])round(c,-18,yy,36,4,2,'#b7a08c','#70564b');}else{round(c,-21,-11,42,11,4,'#9f7654','#68433b');c.strokeStyle='#d5b991';c.lineWidth=1.5;for(let j=0;j<6;j++){c.beginPath();c.moveTo(-18+j*7,-46);c.lineTo(-18+j*7,-12);c.stroke();}for(let j=0;j<5;j++){c.beginPath();c.moveTo(-18,-46+j*8);c.lineTo(18,-46+j*8);c.stroke();}round(c,-22,-49,44,5,2,'#a77a50','#67463c');}});
 }
 // Cache each fixture separately to retain depth ordering with walking avatars.
 const fixtureKey=key+'|'+Number(merchantReady)+'|'+(props?.getRevision?.()||0);
 if(fixtures.key!==fixtureKey){fixtures.key=fixtureKey;fixtures.sprites.clear();}
 function paintFixture(o){
  if(o.kind==='fish-seller'){
   const [x,y]=P(o.x,o.y),dx=p.x-o.x,dy=p.y-o.y,dist=Math.hypot(dx,dy);
   const nearby=dist<5.5&&dy>0;
   // Rigid source mesh: only rotate, never stretch/bob the body or invent a skeletal animation.
   const desired=nearby?Math.max(-36,Math.min(36,Math.atan2(dx,dy)*180/Math.PI)):0;
   const dt=Math.min(.1,Math.max(0,(t-merchantAt)/1000));merchantAt=t;
   merchantYaw+=(desired-merchantYaw)*(1-Math.exp(-dt*6));
   if(props?.drawMerchant(g,x,y,zoom,merchantYaw))return;
   fixture(o,g,P);return;
  }
  // Baked models already have transparent cropped bounds and exact world anchors.
  // Draw directly: no second rasterisation and no clipping in an arbitrary fixture canvas.
  const modelKey=o.kind==='fish-front-cabinet'?(o.id.endsWith('left')?'fish-front-cabinet-left':'fish-front-cabinet-right'):o.kind;
  const [ax,ay]=P(o.x,o.y,0);
  if(o.kind!=='fish-seller'&&props?.draw(g,modelKey,ax,ay,zoom,0,0,'world'))return;
  let sprite=fixtures.sprites.get(o.id);
  if(!sprite){
   const center=W.project(o.x,o.y),corners=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([a,b])=>W.project(o.x+a*(o.w/2+.2),o.y+b*(o.h/2+.2)));
   const l=Math.floor(Math.min(...corners.map(q=>(q.x-center.x)*zoom))-55*zoom-4);
   const top=Math.floor(Math.min(...corners.map(q=>(q.y-center.y-220)*zoom))-20*zoom-4);
   const right=Math.ceil(Math.max(...corners.map(q=>(q.x-center.x)*zoom))+55*zoom+4);
   const bottom=Math.ceil(Math.max(...corners.map(q=>(q.y-center.y)*zoom))+24*zoom+4);
   const canvas=document.createElement('canvas');canvas.width=Math.ceil((right-l)*dpr);canvas.height=Math.ceil((bottom-top)*dpr);
   const ctx=canvas.getContext('2d');if(!ctx){fixture(o,g,P);return;}ctx.setTransform(dpr,0,0,dpr,0,0);
   const Q=(x,y,z=0)=>{const q=W.project(x,y);return [(q.x-center.x)*zoom-l,(q.y-center.y-z)*zoom-top];};
   fixture(o,ctx,Q);sprite={canvas,l,top};fixtures.sprites.set(o.id,sprite);
  }
  const [x,y]=P(o.x,o.y);g.drawImage(sprite.canvas,x+sprite.l,y+sprite.top,sprite.canvas.width/dpr,sprite.canvas.height/dpr);
 }
 // Order by spatial separation with stable dependencies, not an inconsistent Array.sort comparator.
 const sorted=depthOrder([...W.objects,...actors.map(a=>({...a,w:0,h:0})),{id:'fish-local-player',x:p.x,y:p.y,w:0,h:0}]);
 for(const o of sorted){if(o.id==='fish-local-player')drawPlayer();else if(o.kind==='remoteActor')drawRemote(o);else paintFixture(o);}
 // Upper-wall labels and mounted decorations are deliberately above the product silhouettes.
 function plaque(title,x,y,z,wide=74){
  local(g,P,x,y,z,c=>{
   round(c,-wide/2,-10,wide,20,3,'#50384a','#c7a077');
   c.fillStyle='#f7e6c9';c.font='bold 10px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(title,0,0);
  });
 }
 plaque('BALIKÇI',8,0,151,96);
 plaque('OLTALAR',0,4.4,161,70);
 plaque('TAKIMLAR',0,8.55,135,78);
 plaque('YEMLER',13.15,0,163,72);
 // Move wall fish trophies to free wall sections; the horizontal rope belongs on the floor.
 if(props)for(const [k,x,y,z,w,h] of [
  ['trophyGold',0,6.15,113,39,40],
  ['trophyBass',0,10.65,133,47,36],
  ['trophyMarlin',0,12.4,104,53,36]
 ]){const [a,b]=P(x,y,z);props.draw(g,k,a,b,zoom,w,h,'center');}
 // Low cutaway walls occlude objects normally. Fade each segment near the player's projected body.
 const [px,py]=P(p.x,p.y);
 function facadeAlpha(x,y,w,h,z){
  const v=[P(x,y),P(x+w,y),P(x+w,y+h),P(x,y+h),P(x,y,z),P(x+w,y,z),P(x+w,y+h,z),P(x,y+h,z)];
  const minX=Math.min(...v.map(q=>q[0])),maxX=Math.max(...v.map(q=>q[0])),minY=Math.min(...v.map(q=>q[1])),maxY=Math.max(...v.map(q=>q[1]));
  if(px+18*zoom<minX||px-18*zoom>maxX||py<minY||py-95*zoom>maxY)return 1;
  const near=Math.hypot(Math.max(x-p.x,0,p.x-(x+w)),Math.max(y-p.y,0,p.y-(y+h)));
  return Math.min(1,.25+near*.28);
 }
 for(const [x,y,w,h] of [[-.14,13.72,6.48,.46],[9.66,13.72,6.48,.46],[15.72,0,.46,13.72]]){
  // Short segments prevent the entire facade fading when only a single corner is approached.
  const along=w>h,n=along?w:h;
  for(let t=0;t<n;t+=1.6){
   const len=Math.min(1.6,n-t),xx=along?x+t:x,yy=along?y:y+t,ww=along?len:w,hh=along?h:len;
   g.save();g.globalAlpha*=facadeAlpha(xx,yy,ww,hh,45);
   solid(g,P,xx,yy,ww,hh,45,'#b98b65','#6d5066','#64483e');
   line(g,along?P(xx,yy+hh,39):P(xx+ww,yy,39),P(xx+ww,yy+hh,39),'#e0b57e',2);
   g.restore();
  }
 }
 for(const [x,y,z] of [[-.16,13.56,83],[15.55,13.55,86],[15.55,-.08,177],[6.12,13.62,73],[9.46,13.62,73]]){
  g.save();g.globalAlpha*=facadeAlpha(x,y,.64,.64,z);
  solid(g,P,x,y,.48,.48,z,'#e2b681','#956943','#69473f');
  solid(g,P,x-.08,y-.08,.64,.64,z+5,'#efca8f','#a8784c','#79523f',z-3);
  solid(g,P,x-.07,y-.07,.62,.62,8,'#c99b66','#79503d','#61403d');g.restore();
 }
 // Timber threshold recessed into the front wall; no opaque lintel across the player.
 rect(g,P,6.6,13.48,2.8,.66,2,'#715047','#c19a72');
 rect(g,P,6.6,13.78,2.8,.36,3,'#cba370','#efd3a0');
 line(g,P(6.62,14.12,4),P(9.38,14.12,4),'#e6bd83',2);
 // Exit marker stays on the clear central approach, away from the door jambs.
 local(g,P,8,12.15,3,c=>{c.fillStyle='#50354e';c.font='bold 10px Georgia';c.textAlign='center';c.fillText('ŞEHRE DÖN',0,3);});
}
root.CityFishShopInterior={paint,depthOrder,assetStatus:()=>props?.getStatus?.()||{phase:'loading',ready:[],missing:[],parts:[]}};
})(globalThis);

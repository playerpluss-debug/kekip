/* KEKIP 19.1.8.10 — staged sprite renderer. No live activation until assets are ready. */
(function(root){'use strict';
// 20.0.10D: compact aligned terrace tables and canopies; seat geometry stays fixed.
const widths={chair:47,lounge:50,table:66,umbrella:132};
function terraceWidths(table){return table.id?.startsWith('aligned-cafe-')?{...widths,table:66,umbrella:132}:widths;}
function direction(c){return c.dx<0?'west':c.dx>0?'east':c.dy<0?'north':'south';}
function chairKey(c,lounge,manifest){const d=direction(c);if(lounge)return d==='west'?'lounge-chair':d==='north'?'lounge-chair-mirror':null;return manifest.chairDirections[d];}
function drawOrder(table,chairs){const rear=[],front=[];for(const c of chairs)(c.x+c.y<table.x+table.y?rear:front).push(c);const sort=(a,b)=>a.x+a.y-b.x-b.y||a.x-b.x;return [...rear.sort(sort).map(c=>({kind:'chair',chair:c})),{kind:'table'},...front.sort(sort).map(c=>({kind:'chair',chair:c})),...(table.canopy?[{kind:'umbrella'}]:[])];}
function occupied(c,seat){return !!seat&&Math.hypot(c.x-seat.x,c.y-seat.y)<.02;}
// Steam sprites are small reusable alpha masks. No gradients or path construction per puff.
function steamPose(t,seed,index,wind=0){
 const phase=((Math.max(0,Number(t)||0)/(2450+index*170)+seed*.073+index*.31)%1+1)%1;
 return {dx:Math.sin(phase*5+seed*.12)*3+Math.max(0,Math.min(1,wind))*phase*9,dy:-phase*24,scale:.50+phase*.85,alpha:Math.pow(Math.sin(Math.PI*phase),1.5)*.62};
}
let steamBrush=null;
function paintSteam(ctx,x,y,z,t,seed,wind,quality){
 if(!steamBrush&&root.document?.createElement){
  const cv=root.document.createElement('canvas');cv.width=36;cv.height=48;const c=cv.getContext('2d');
  if(c){for(const [x,y,r,a] of [[17,30,10,.32],[21,20,11,.37],[14,12,10,.24]]){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,244,231,'+a+')');g.addColorStop(1,'rgba(255,244,231,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}steamBrush=cv;}
 }
 if(!steamBrush)return;
 ctx.save();for(let i=0;i<(quality>1?6:4);i++){const p=steamPose(t,seed,i,wind),cx=x+(i%2?8:-8)*z+p.dx*z,cy=y-43*z+p.dy*z;ctx.globalAlpha=p.alpha;ctx.drawImage(steamBrush,cx-7*p.scale*z,cy-12*p.scale*z,14*p.scale*z,19*p.scale*z);}ctx.restore();
}
function create(manifest,images,umbrella){
 const specs=manifest.sprites;function ready(k){const im=images[k];return !!(specs[k]&&im&&im.complete!==false&&(im.naturalWidth||im.width)>0);}
 // 19.9.8B: bake gentle material lighting once per loaded furniture sprite.
 const materialCache=new WeakMap();
 function material(k){
  const im=images[k];
  if(!/^(chair-|lounge-chair|coffee-table|table-|railing-|cafe-sign)/.test(k)||!root.document?.createElement)return im;
  if(materialCache.has(im))return materialCache.get(im);
  const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
  if(!w||!h||w*h>1048576)return im;
  let result=im;
  try{
   const cv=root.document.createElement('canvas');cv.width=w;cv.height=h;
   const c=cv.getContext('2d');if(c){
    c.drawImage(im,0,0);c.globalCompositeOperation='source-atop';
    const grad=c.createLinearGradient(0,0,w*.28,h);
    grad.addColorStop(0,'rgba(255,215,158,.28)');
    grad.addColorStop(.40,'rgba(255,221,184,.06)');
    grad.addColorStop(.78,'rgba(91,47,42,.10)');
    grad.addColorStop(1,'rgba(48,29,61,.21)');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    if(/^(chair-|lounge-chair)/.test(k)){const tint=c.createLinearGradient(0,h*.15,w,h*.85);tint.addColorStop(0,'rgba(250,213,170,.045)');tint.addColorStop(.55,'rgba(130,101,154,.045)');tint.addColorStop(1,'rgba(96,62,132,.04)');c.fillStyle=tint;c.fillRect(0,0,w,h);}
    const relief=c.createRadialGradient(w*.28,h*.27,0,w*.28,h*.27,Math.max(w,h)*.72);
    relief.addColorStop(0,'rgba(255,204,141,.12)');relief.addColorStop(.55,'rgba(255,204,141,.035)');relief.addColorStop(1,'rgba(255,204,141,0)');c.fillStyle=relief;c.fillRect(0,0,w,h);
    c.globalCompositeOperation='source-over';result=cv;
   }
  }catch(_){/* use original sprite */}
  materialCache.set(im,result);return result;
 }
 function draw(ctx,k,x,y,width,zoom){const im=material(k),spec=specs[k],w=width*zoom,h=w*spec.pixels[1]/spec.pixels[0];ctx.drawImage(im,x-w*spec.anchor[0],y-h*spec.anchor[1],w,h);}
 let contactBrush=null;
 function contact(ctx,x,y,rx,ry,z){
  if(!contactBrush&&root.document?.createElement){
   const cv=root.document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d');
   if(c){const gr=c.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(55,29,62,.38)');gr.addColorStop(.45,'rgba(55,29,62,.22)');gr.addColorStop(1,'rgba(55,29,62,0)');c.fillStyle=gr;c.fillRect(0,0,64,64);contactBrush=cv;}
  }
  if(contactBrush){ctx.drawImage(contactBrush,x-rx*z,y-ry*z,2*rx*z,2*ry*z);return;}
  ctx.save();ctx.fillStyle='rgba(54,33,18,.19)';ctx.beginPath();ctx.ellipse(x,y,rx*z,ry*z,0,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 function pole(ctx,x,y,z,umbrellaWidth=widths.umbrella){const spec=manifest.umbrellaLayers['umbrella-large'],s=umbrellaWidth*z/spec.canvas[0],top=y-(spec.canvas[1]+spec.canvas[0]*.34-spec.pivot[1])*s,px=x+(spec.pivot[0]-spec.canvas[0]/2)*s;ctx.save();ctx.lineCap='round';ctx.strokeStyle='#593f2c';ctx.lineWidth=4.6*z;ctx.beginPath();ctx.moveTo(px,y-3*z);ctx.lineTo(px,top);ctx.stroke();ctx.strokeStyle='#bd9365';ctx.lineWidth=1.5*z;ctx.beginPath();ctx.moveTo(px-.65*z,y-5*z);ctx.lineTo(px-.65*z,top);ctx.stroke();ctx.restore();}
 const layouts=new WeakMap();let planBuilds=0,planHits=0;
 function plan(table,chairs){
  const signature=table.x+':'+table.y+':'+table.lounge+':'+table.canopy+':'+chairs.map(c=>[c.x,c.y,c.dx,c.dy].join(',')).join(';');
  const cached=layouts.get(table);if(cached?.signature===signature){planHits++;return cached.value;}
  const index=Number(table.id?.split('-').pop())||0,tableKey=table.lounge?'coffee-table':index%4===2&&ready('table-lantern')?'table-lantern':index%2===0?'table-flowers':'table-tea';
  const layers=drawOrder(table,chairs).map(l=>l.kind==='chair'?{...l,key:chairKey(l.chair,table.lounge,manifest)}:l);
  const value={tableKey,layers,required:[...new Set([tableKey,...layers.filter(l=>l.kind==='chair').map(l=>l.key).filter(Boolean),...(table.canopy?['umbrella-large-cloth','umbrella-large-pole']:[])])]};
  layouts.set(table,{signature,value});planBuilds++;return value;
 }
 function paint(ctx,table,chairs,seat,env){const p=plan(table,chairs);if(!p.required.every(ready)||table.canopy&&!umbrella?.paint)return false;const {project,zoom,t=0,wind=0,night=0,reduced=false,rain=0,wet=0,quality=2,actor,rearLounge}=env;if(table.lounge&&typeof rearLounge!=='function')return false;if(!(zoom>0)||typeof project!=='function'||seat&&typeof actor!=='function')return false;
  const [x,y]=project(table.x,table.y),size=terraceWidths(table);contact(ctx,x,y+2*zoom,43*size.table/widths.table,18,zoom);for(const layer of p.layers){if(layer.kind==='chair'){const c=layer.chair,[cx,cy]=project(c.x,c.y);const k=layer.key;contact(ctx,cx,cy,12,5,zoom);if(k){draw(ctx,k,cx,cy,k.startsWith('lounge')?widths.lounge:widths.chair,zoom);if(occupied(c,seat))actor(seat);}else{rearLounge(c,occupied(c,seat)?()=>actor(seat):null);}}else if(layer.kind==='table'){contact(ctx,x,y,20,8,zoom);if(table.canopy)pole(ctx,x,y,zoom,size.umbrella);draw(ctx,p.tableKey,x,y,size.table,zoom);if(!reduced&&quality>0&&rain<.55&&p.tableKey==='table-tea'){
 const seed=String(table.id||'').split('').reduce((a,c)=>a+c.charCodeAt(0),0)%97;paintSteam(ctx,x,y,zoom,t,seed,wind,quality);
 }if(night>.02&&table.canopy){ctx.save();try{ctx.globalCompositeOperation='screen';const n=Math.min(1,night)*.26;ctx.translate(x,y-25*zoom);ctx.scale(1,.34);const local=ctx.createRadialGradient(0,0,0,0,0,19*zoom);local.addColorStop(0,'rgba(255,214,149,'+n+')');local.addColorStop(1,'rgba(255,214,149,0)');ctx.fillStyle=local;ctx.fillRect(-19*zoom,-19*zoom,38*zoom,38*zoom);}finally{ctx.restore();}}}else {const spec=manifest.umbrellaLayers['umbrella-large'];umbrella.paint(ctx,{cloth:images['umbrella-large-cloth'],pole:images['umbrella-large-pole']},spec,x,y,size.umbrella*zoom,t,wind,night,reduced,String(table.id||'').split('').reduce((a,c)=>a+c.charCodeAt(0),0)%97);}}
  return true;
 }
 function paintEdge(ctx,o,project,zoom,night=0){
 const [x,y]=project(o.x,o.y),n=Math.max(0,Math.min(1,Number(night)||0));
 if(o.kind==='cafeMenuVisual'){if(!ready('cafe-sign'))return false;contact(ctx,x,y,10,4,zoom);draw(ctx,'cafe-sign',x,y,46,zoom);return true;}
 if(o.kind==='cafeLanternVisual'){
  if(!ready('lantern-post-day')||!ready('lantern-post-night'))return false;
  contact(ctx,x,y,9,4,zoom);draw(ctx,'lantern-post-day',x,y,30,zoom);
  // Neutral tinted glass masks the residual baked warm glow in the day sprite.
  const spec=specs['lantern-post-day'],w=30*zoom,hh=w*spec.pixels[1]/spec.pixels[0],lx=x,ly=y-hh*spec.anchor[1]+hh*.34;
  if(n<.99){ctx.save();ctx.globalAlpha=(1-n)*.72;ctx.fillStyle='#77796e';ctx.beginPath();ctx.ellipse(lx,ly,3.4*zoom,5.0*zoom,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  if(n>.01){ctx.save();ctx.globalAlpha=n;draw(ctx,'lantern-post-night',x,y,30,zoom);ctx.globalAlpha=1;ctx.globalCompositeOperation='screen';const glow=ctx.createRadialGradient(lx,ly,0,lx,ly,22*zoom);glow.addColorStop(0,'rgba(255,202,111,'+n*.55+')');glow.addColorStop(1,'rgba(255,202,111,0)');ctx.fillStyle=glow;ctx.fillRect(lx-22*zoom,ly-22*zoom,44*zoom,44*zoom);ctx.restore();}
  return true;
 }
 if(o.kind!=='cafeRailVisual')return false;
 const k=o.axis==='x'?'railing-east':'railing-south';
 if(!ready(k))return false;
 const A=o.axis==='x'?project(o.lo,o.fixed):project(o.fixed,o.lo),B=o.axis==='x'?project(o.hi,o.fixed):project(o.fixed,o.hi);
 const im=material(k),span=Math.abs(B[0]-A[0]),rise=Math.abs(B[1]-A[1]),cap=3.5*zoom;
 if(!(span>0&&zoom>0))return false;
 // Maintain the projected baseline and consistent post height at every segment length.
 const w=span+2*cap,h=rise+33*zoom+cap;
 ctx.drawImage(im,Math.min(A[0],B[0])-cap,Math.max(A[1],B[1])+cap-h,w,h);
 // Short joining posts conceal alpha gaps without stretching decorative end caps.
 const joint=B;
 ctx.save();ctx.lineCap='round';ctx.strokeStyle='#805435';ctx.lineWidth=5*zoom;
 ctx.beginPath();ctx.moveTo(joint[0],joint[1]);ctx.lineTo(joint[0],joint[1]-29*zoom);ctx.stroke();
 ctx.strokeStyle='#d3a16d';ctx.lineWidth=1.7*zoom;ctx.beginPath();ctx.moveTo(joint[0]-.9*zoom,joint[1]-1*zoom);ctx.lineTo(joint[0]-.9*zoom,joint[1]-29*zoom);ctx.stroke();ctx.restore();
 return true;
 }
 return {paint,plan,ready,paintEdge,stats:()=>({planBuilds,planHits})};
}
async function load(base='city-art/cafe-v7/',fetcher=fetch,ImageType=Image){const response=await fetcher(base+'manifest.json');if(!response.ok)throw Error('Cafe manifest HTTP '+response.status);const manifest=await response.json(),images={};await Promise.all(Object.entries(manifest.sprites).map(([k,s])=>new Promise(resolve=>{const im=new ImageType();im.onload=()=>{images[k]=im;resolve();};im.onerror=()=>resolve();im.src=base+s.file;})));return create(manifest,images,root.KekipCafeUmbrella);}
const api={create,load,drawOrder,chairKey,direction,occupied,widths,terraceWidths,steamPose,paintSteam};if(typeof module!=='undefined')module.exports=api;else root.KekipCafeSprites=api;
})(typeof globalThis!=='undefined'?globalThis:this);

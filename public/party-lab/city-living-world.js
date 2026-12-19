// Living World • city-only Canvas pass. No ownership of simulation or account state.
(function(root){
 'use strict';
 if(typeof location==='undefined'||new URLSearchParams(location.search).get('living')==='0')return;
 const tau=2*Math.PI, {sin,cos}=Math;
 const cache=new Map();
 // Only fixed keys: one inlay, four meadow stamps, three panels, one vignette and six glows.
 function stamp(key,w,h,paint){
  if(cache.has(key))return cache.get(key);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d');ctx.translate(w/2,h/2);paint(ctx);
  cache.set(key,c);return c;
 }
 function draw(c,x,y,w,h){
  g.drawImage(c,x-w/2,y-h/2,w,h);
 }
 function oval(ctx,x,y,w,h,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fill();
 }
 function glow(x,y,w,h,color,a){
  if(a<=.002)return;
  const tex=stamp(color,128,128,c=>{
   const r=c.createRadialGradient(0,0,0,0,0,64);
   r.addColorStop(0,color);r.addColorStop(.42,color+'70');r.addColorStop(1,color+'00');
   c.fillStyle=r;c.fillRect(-64,-64,128,128);
  });
  const alpha=g.globalAlpha;g.globalAlpha=alpha*Math.min(1,a);draw(tex,x,y,w,h);g.globalAlpha=alpha;
 }
 // Compass rose in brass and enamel. Bake in plan view and project onto paving.
 function compass(c){
  const brass='#e4b477';
  for(const [r,color] of [[208,'#201733'],[204,brass],[201,'#473656'],[192,'#967595'],[188,'#352948'],[160,brass],[157,'#504067'],[145,'#2d2442']])oval(c,0,0,r,r,color);
  function facet(points,color){
   c.fillStyle=color;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill();
  }
  for(let i=0;i<48;i++){
   if(i%6===0)facet([[0,-187],[9,-174],[0,-162],[-9,-174]],'#ffdb94');
   else oval(c,0,-174,2.5,2.5,'#c09c88');
   c.rotate(tau/48);
  }
  for(let i=0;i<8;i++){
   const r=i%2?103:151;
   facet([[0,-r],[27,-28],[0,0]],i%2?'#b595db':'#ffdd98');
   facet([[0,-r],[-27,-28],[0,0]],i%2?'#78659e':'#ad7554');
   c.rotate(tau/16);
   c.strokeStyle='#b58daa';c.lineWidth=3;c.beginPath();c.moveTo(0,-58);
   c.bezierCurveTo(-49,-112,0,-129,0,-129);c.bezierCurveTo(0,-129,49,-112,0,-58);c.stroke();
   c.rotate(tau/16);
  }
  for(const [r,color] of [[40,brass],[35,'#372548'],[25,'#9670d1'],[17,'#d4b6ff']])oval(c,0,0,r,r,color);
 }
 function meadow(c,seed){
  let n=seed+37;
  const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<22;i++){
   const x=(rand()-.5)*91,y=(rand()-.5)*(41-Math.abs(x)*.81)+6;
   oval(c,x,y,6,1.6,'#24193642');
   for(let j=-1;j<=1;j++){
    const h=3+rand()*6;
    c.fillStyle=['#4c5463','#689383','#b2bc88'][j+1];c.beginPath();c.moveTo(x-1,y);
    c.quadraticCurveTo(x+j*2,y-h*.82,x+j*5,y-h);c.lineTo(x+1,y);c.fill();
    if(rand()>.8)oval(c,x+j*5,y-h,1.4,2,rand()>.5?'#ffd897':'#e2c1ff');
   }
  }
 }
 const meadowCells=new WeakMap();
 function ground(x,y,q,profile,level){
  if(W.sceneId!=='city'||!level||profile.id!=='grass'||profile.garden||profile.plaza||profile.coast)return;
  const k=(x*317+y*113+x*y*43)>>>0;
  if(k%11>level)return;
  if(!meadowCells.has(profile))meadowCells.set(profile,W.free(x+.5,y+.5));
  if(!meadowCells.get(profile))return;
  const v=(k>>3)&3,scale=zoom*(.65+v*.08);
  draw(stamp('grass'+v,112,64,c=>meadow(c,v)),q[0],q[1]+24*zoom,112*scale,64*scale);
 }
 function streets(items,s,w,t,level,still){
  if(W.sceneId!=='city')return;
  g.save();
  const [u,v]=P(16.5,13.5);
  if(u>-175*zoom&&u<width+175*zoom&&v>-90*zoom&&v<height+90*zoom){
   g.globalAlpha=.87-.35*w.snow;
   draw(stamp('dial',424,424,compass),u,v,270*zoom,135*zoom);
   g.globalAlpha=1;
  }
  let count=0;
  for(const o of items){
   if(o.kind!=='tree'&&o.kind!=='building'&&o.kind!=='lamp')continue;
   const [x,y]=P(o.x,o.y);
   if(x<-310*zoom||x>width+310*zoom||y<-160*zoom||y>height+220*zoom)continue;
   if(o.kind==='lamp'){
    const wet=w.rain*s.lamps;
    if(wet>.01){
     glow(x,y+36*zoom,44*zoom,151*zoom,'#ffb458',wet*.52);
     g.fillStyle='#ffe3ac';g.globalAlpha=wet*.52;
     for(let i=0;i<10;i++)g.fillRect(x-(4+3*sin(i*21+(still?0:t*.003)))*zoom,y+(7+i*i)*zoom,8*zoom,zoom);
     g.globalAlpha=1;
    }
   }else if(o.kind==='building'){
    glow(x,y+o.h*21*zoom,(o.w+o.h)*54*zoom,130*zoom,'#261639',.34);
   }else if(level&&count++<(width<600?5:12)){
    const drift=still?0:sin(t*.0014+o.x)*5*w.wind;
    glow(x+(s.shadowX*100+drift)*zoom,y+s.shadowY*54*zoom,286*zoom,117*zoom,'#261639',s.shadowStrength*1.45);
   }
  }
  g.restore();
 }
 // Called inside the real pond clip, behind fish, floats and pier.
 function water(x,y,t,s,w,level,still){
  const time=still?0:t*.001,night=s.lamps;
  g.save();g.translate(x,y);g.scale(zoom,zoom);g.globalCompositeOperation='screen';
  glow(55,-36,880,472,'#26dbc9',.29+.14*night);
  glow(-128,60,534,280,'#ab87ff',.19*night);
  const count=level===2?76:level?36:12;
  for(let i=0;i<count;i++){
   const a=sin(i*43.7)*350,b=sin(i*79.32)*162;
   const f=(.5+.5*cos(i*22+time*1.6))**4;
   g.globalAlpha=f*(.53-.29*w.cover);
   const u=a+7*sin(time+i),v=b+2*cos(time*2+i);
   oval(g,u,v,3+f*6,.9,i%3?'#b3fff0':'#fff2b6');
   if(i%5===0)oval(g,u,v,1,f*6+.2,'#fff7c7');
  }
  g.restore();
 }
 const steps=[];
 let previous=null;
 function footfall(t,level,still,w){
  const scene=W.sceneId;
  if(still||!level||activity||scene!=='city'){previous=null;steps.length=0;return;}
  if(!previous)previous={x:p.x,y:p.y,side:1};
  const d=Math.hypot(p.x-previous.x,p.y-previous.y);
  if(d>.37){
   if(d<1.2){
    const side=previous.side*.085/d;
    steps.push({x:p.x+(p.y-previous.y)*side,y:p.y-(p.x-previous.x)*side,t});
   }
   previous={x:p.x,y:p.y,side:-previous.side};
  }
  while(steps.length&&(t-steps[0].t>470||steps.length>5))steps.shift();
  g.save();
  for(const step of steps){
   const [x,y]=P(step.x,step.y),f=(t-step.t)/470;
   g.globalAlpha=(1-f)*.53;
   if(w.rain>.12){
    g.strokeStyle='#d0f4ff';g.beginPath();g.ellipse(x,y,(4+16*f)*zoom,(2+8*f)*zoom,0,0,tau);g.stroke();
   }else for(let i=-1;i<=1;i++)oval(g,x+i*f*11*zoom,y-9*f*zoom,2*zoom,1.2*zoom,w.snow>.1?'#fffaff':'#efd5ad');
  }
  g.restore();
 }
 function field(c){
  const shade=c.createRadialGradient(0,0,48,0,0,181);
  shade.addColorStop(0,'#190e3500');shade.addColorStop(.68,'#190e3566');shade.addColorStop(1,'#140d2c');
  c.fillStyle=shade;c.fillRect(-128,-128,256,256);
 }
 // Flowers attract paired butterflies. Their flight bends away from a passing player.
 function butterflies(t,s,w,level,still){
  if(still||!level||W.sceneId!=='city')return;
  const alpha=(1-s.lamps)*(1-w.cover);
  if(alpha<.08)return;
  g.save();
  const [px,py]=P(p.x,p.y);
  for(const [a,b] of [[14,16],[12,28],[24,25],[30,37],[9,12],[20,13],[39,28]]){
   const [x,y]=P(a,b);
   if(x<-120||x>width+120||y<-130||y>height+130)continue;
   for(let i=0;i<level;i++){
    const f=t*.001+a+i*2.8,dx=x-px,dy=y-py,near=Math.max(0,1-Math.hypot(dx,dy)/(126*zoom));
    const u=x+(48*sin(f*.82)+18*cos(f*1.9))*zoom+dx*near;
    const v=y+(17*cos(f*1.64)-34-8*sin(f*3.9)-near*60)*zoom;
    g.save();g.translate(u,v);g.scale(zoom,zoom);g.rotate(.6*sin(f*2));
    g.globalAlpha=alpha;const span=1.2+2.5*(.5+.5*sin(f*24));
    for(const d of [-1,1]){
     oval(g,d*span,-1,span,3.4,'#50305f');
     oval(g,d*span,-1,span*.83,2.8,i?'#dfb4ff':'#ffcf73');
     oval(g,d*span*.7,2,span*.65,1.8,i?'#bc85de':'#eb9065');
    }
    g.restore();
   }
  }
  g.restore();
 }
 function finish(t,s,w,level,still,indoor=false){
  if(!indoor)butterflies(t,s,w,level,still);
  const time=still?0:t*.001;
  g.save();
  g.globalAlpha=indoor?.53:.29+.27*s.lamps;
  draw(stamp('shade',256,256,field),width/2,height/2,width,height);
  g.globalAlpha=1;
  g.globalCompositeOperation='screen';

  const sun=indoor ? .21-.15*s.lamps : (1-w.cover)*(1-s.lamps)*(.16+s.warm);
  const left=indoor||s.hour<12;
  const cool=indoor&&['fish-shop-interior','game-center-interior'].includes(W.sceneId);
  if(sun>.015){
   g.save();
   if(!left){g.translate(width,0);g.scale(-1,1);}
   const reach=Math.min(width,740);
   glow(reach*.18,0,reach*1.55,height*1.5,cool?'#87caff':'#ffc982',sun);
   if(level&&!indoor){
    const beam=g.createLinearGradient(0,0,0,height*.85);
    beam.addColorStop(0,cool?'#c0dcff':'#ffedbe');beam.addColorStop(1,'#ffedbe00');
    g.fillStyle=beam;g.globalAlpha=sun*.36;
    g.transform(1,0,.42,1,8*sin(time*.23),0);
    for(const [a,b] of [[-.21,.24],[.057,.025],[.102,.14],[.37,.035]])g.fillRect(a*reach,0,b*reach,height*.85);
   }
   g.restore();
  }
  if(level&&!still){
   const n=(width<600?8:16)*level;
   for(let i=0;i<n;i++){
    const k=i*13.317,phase=time*.69+k;
    const u=(width+50)*((i*.618+time*.009)%1)-25+12*sin(phase);
    const v=(height+40)*(1-(i*.347+time*.022)%1)-20+14*cos(phase);
    g.globalAlpha=(.28+.27*sin(phase))*(indoor?1:1-w.cover);
    oval(g,u,v,i%3?1.25:2,1.3,i%3?'#ffdf91':'#e4c4ff');
   }
  }
  g.restore();
 }
 document.documentElement.classList.add("living-city");
 // A triptych on the west wall. Store the paintings flat and use the same
 // isometric basis as the room so they stay pinned at every zoom.
 function landscape(c,index){
  c.fillStyle='#4a2c39';c.fillRect(-90,-68,180,136);
  c.fillStyle='#e2b477';c.fillRect(-86,-64,172,128);
  c.fillStyle='#482c42';c.fillRect(-84,-62,168,124);
  c.beginPath();c.rect(-78,-56,156,112);c.clip();
  const sky=c.createLinearGradient(0,-56,0,56);
  sky.addColorStop(0,'#312950');sky.addColorStop(.6,'#e79098');sky.addColorStop(1,'#fcc475');
  c.fillStyle=sky;c.fillRect(-78,-56,156,112);
  for(let j=0;j<23;j++)oval(c,75*cos(j*65+index),-29+22*sin(j*39),1,1,'#ffecbd');
  if(index===1)oval(c,0,-16,20,20,'#ffe0a3');
  for(let i=0;i<3;i++){
   c.fillStyle=['#81558b','#534174','#2d284c'][i];c.beginPath();c.moveTo(-80,60);
   for(let j=-80;j<84;j+=4){
    const k=j+index*156;
    c.lineTo(j,7+i*16+13*sin(k*.03+i)+5*cos(k*.092)+2*sin(k));
   }
   c.lineTo(82,60);c.fill();
  }
  for(let j=0;j<14;j++){
   const x=sin(j*79+index)*78,h=20+27*cos(j*32)**2;
   c.beginPath();c.moveTo(x-10,58);c.lineTo(x,55-h);c.lineTo(x+10,58);c.fill();
  }
 }
 function cafe(t){
  const tile=W.TILE*zoom;
  g.save();
  for(let i=0;i<3;i++){
   const [x,y]=P(.28,11.7-i*4.35,2.05*W.TILE);
   g.save();g.translate(x,y);g.transform(tile,-tile/2,0,tile,0,0);
   draw(stamp('panel'+i,180,136,c=>landscape(c,i)),0,0,2.56,1.94);g.restore();
  }
  const [u,v]=P(8,9.8,4);
  g.save();g.translate(u,v);g.transform(tile,tile/2,-tile,tile/2,0,0);
  g.globalAlpha=.74;
  draw(stamp('dial',424,424,compass),0,0,2.16,2.16);
  for(const d of [-1,1])for(let i=0;i<3;i++){
   const y=d*(1.55+i*.55),r=i===1?.17:.08;
   g.fillStyle='#ffe2a2';g.beginPath();g.moveTo(0,y-r*2);g.lineTo(r,y);
   g.lineTo(0,y+r*2);g.lineTo(-r,y);g.fill();
  }
  g.restore();
  const s=cityLight(t);
  g.globalCompositeOperation='screen';
  for(const a of [5.3,10.7]){
   const [x,y]=P(a,.52,2.5*W.TILE);
   glow(x,y,3.4*tile,3.4*tile,'#ffb458',.35+.44*s.lamps);
   glow(x,y,.86*tile,.86*tile,'#ffc982',.52);
  }
  g.restore();
 }
 root.CityLivingWorld={cafe,ground,streets,water,footfall,finish};
})(globalThis);

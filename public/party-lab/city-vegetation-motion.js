/* 19.2.10 — bounded vegetation frame scheduling and performance controls. */
(function(root){'use strict';
const profiles=Object.freeze({
 'tree-green':[1,.78,1,5,'round','#527e48','#8db76a'],
 'tree-cherry':[.95,.92,1.2,6,'round','#c47e9c','#f2c2d6'],
 'tree-wisteria':[1.05,1.25,1.5,6,'hanging','#79649e','#c7a6e9'],
 'tree-gold':[1,.88,1.15,5,'round','#a87c38','#ebc36c'],
 'tree-maple':[1.1,.9,1.2,6,'round','#a85c42','#e69b58'],
 'tree-pine':[.56,.35,.6,4,'pine','#345d4d','#78a38a'],
 'tree-birch':[.76,1.05,1.2,5,'round','#567c42','#9dc770'],
 'tree-willow':[1.15,1.3,1.7,6,'hanging','#547e4a','#9bbd6d'],
 'tree-palm':[.65,1.25,1.65,7,'palm','#397653','#80b66a'],
 'tree-purple':[1,.9,1.2,5,'round','#79609e','#b79de1'],
 'tree-flower-white':[.95,.86,1.15,5,'round','#6b9160','#f1eee0'],
 'tree-flower-pink':[.95,.9,1.2,5,'round','#a86d8b','#edb1d0'],
 'shrub-green':[.5,1.1,1.4,4,'shrub','#497348','#8cb776'],
 'shrub-pink':[.5,1.1,1.4,4,'shrub','#648452','#e4a8c6'],
 'shrub-blue':[.5,1.1,1.4,4,'shrub','#65865c','#b2a8e7'],
 daisies:[.45,1.25,1.6,5,'flower','#588749','#f5eccc'],
 vine:[.45,1.1,1.6,5,'hanging','#497649','#94b66e'],
 "lavender":[0.32,1.3,1.5,7,"spike","#527b55","#b49bdf"],
 "tulip":[0.35,1.15,1.3,5,"cup","#568451","#ec7792"],
 "rose":[0.3,0.9,1.1,5,"rose","#486b45","#c95272"],
 "sunflower":[0.55,1.15,1.5,3,"sun","#63854b","#f2c448"],
 "fern":[0.25,1.3,1.7,7,"fern","#3f784e","#99c277"],
 "ornamental-grass":[0.18,1.55,1.8,9,"grass","#648444","#b2c77a"],
 "reeds":[0.45,1.45,1.6,7,"reed","#668653","#a48350"],
 "hydrangea":[0.35,0.8,1.1,5,"cluster","#54784b","#a9b7e7"],
 "ivy":[0.24,1.1,1.55,6,"creeper","#426e40","#8db26c"],
 "water-lily":[0.12,0.45,0.6,3,"lily","#477c55","#f1b5cf"],
 "succulent":[0.15,0.35,0.45,7,"rosette","#548976","#a5c7a4"],
 "boxwood":[0.2,0.45,0.65,5,"hedge","#385f3e","#7aab60"]
});
const clamp=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
// Shared travelling gust field. Direction is the direction of travel in world degrees.
// Project the wind vector onto the city's isometric screen axes.
function windField(t,weather={},x=0,y=0){
 const ms=Number.isFinite(t)?t:0,angle=Number.isFinite(weather.direction)?weather.direction*Math.PI/180:0;
 const ux=Math.cos(angle),uy=Math.sin(angle),wind=clamp(weather.wind),rain=clamp(weather.rain),snow=clamp(weather.snow);
 x=Number.isFinite(x)?x:0;y=Number.isFinite(y)?y:0;
 const travel=x*ux+y*uy,phase=ms/1250-travel*.52;
 const wave=.65+.23*Math.sin(phase)+.12*Math.sin(phase*1.7);
 const intensity=clamp(wind*wave*(1+.16*rain)*(1-.32*snow));
 return {ux,uy,screenX:(ux-uy)/Math.SQRT2,screenY:(ux+uy)/(2*Math.SQRT2),wave,intensity,rain,snow};
}
// Seasonal game-art profiles: stable branch selection, not real-time calendar/weather.
const seasons=Object.freeze(['spring','summer','autumn','winter']);
const evergreen=new Set(['tree-pine','tree-palm','shrub-green','boxwood','ivy','succulent']);
const blossomTrees=new Set(['tree-cherry','tree-wisteria','tree-purple','tree-flower-white','tree-flower-pink']);
const bloomWindows=Object.freeze({tulip:['spring'],daisies:['spring','summer'],lavender:['summer'],rose:['spring','summer'],sunflower:['summer','autumn'],hydrangea:['summer'], 'shrub-pink':['spring','summer'],'shrub-blue':['spring','summer'],'water-lily':['summer']});
function seasonProfile(id,season='summer',snow=0){
 const p=Object.prototype.hasOwnProperty.call(profiles,id)?profiles[id]:null;if(!p)return null;
 if(!seasons.includes(season))season='summer';
 const tree=id.startsWith('tree-'),keep=evergreen.has(id),flower=blossomTrees.has(id),window=Object.prototype.hasOwnProperty.call(bloomWindows,id)?bloomWindows[id]:null;
 let dark=p[5],light=p[6],foliage=1,bloom=1,leafFall=.35,petalFall=1;
 if(flower){bloom=season==='spring'?1:0;if(!bloom){dark='#527746';light='#8eb168';}petalFall=bloom;}
 if(window){bloom=window.includes(season)?1:0;if(!bloom){dark='#58774a';light='#87a567';}petalFall=bloom;}
 if(season==='spring'){foliage=tree&&!keep?.85:1;leafFall=.15;}
 if(season==='summer'){leafFall=.3;}
 if(season==='autumn'){
  leafFall=keep?.25:1.4;foliage=keep?1:tree?.72:.65;
  if(!keep){dark='#9b703c';light=id==='tree-maple'?'#e68c4c':'#dfb16a';if(window&&bloom){light=p[6];}}
 }
 if(season==='winter'){
  leafFall=.1;foliage=keep?1:tree?.08:id==='reeds'||id==='ornamental-grass'?.65:.24;
  if(!keep){dark='#826f51';light='#b5a488';}
  bloom=0;petalFall=0;
 }
 return {season,dark,light,foliage,bloom,leafFall,petalFall,snowCover:clamp(snow)*(season==='winter'?1:.55),evergreen:keep};
}
// Pure lighting calibration for the workshop; no changes to the live city renderer.
function lightingProfile(weather={}){
 const hour=Number.isFinite(weather.hour)?((weather.hour%24)+24)%24:12;
 const elevation=Math.max(0,Math.sin((hour-6)*Math.PI/12));
 const daylight=clamp((elevation+.12)/.65),night=1-daylight;
 const cloud=clamp(Math.max(clamp(weather.rain)*.8,clamp(weather.snow)*.55));
 const az=(hour-6)*Math.PI/12,ux=Math.cos(az),uy=Math.sin(az);
 const dx=-(ux-uy)/Math.SQRT2,dy=-(ux+uy)/(2*Math.SQRT2);
 const lamp=clamp(weather.lamp),distance=Number.isFinite(weather.lampDistance)?Math.max(0,weather.lampDistance):2;
 const warm=lamp*night/(1+distance*distance*.22);
 return {hour,night,daylight,cloud,warm,dx,dy,shadowLength:Math.min(1.15,.25+.85*(1-elevation)),shadowAlpha:daylight*(1-cloud*.75)*.30,contactAlpha:.18+night*.09};
}
function shadeColor(color,l,highlight=false){
 if(typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color))return color;
 const c=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)),base=1-.49*l.night-.10*l.cloud;
 const k=highlight?1.2:1;
 const channels=c.map((v,i)=>Math.max(0,Math.min(255,Math.round(v*base+[0,5,24][i]*l.night+[65,37,9][i]*l.warm*k))));
 return '#'+channels.map(v=>v.toString(16).padStart(2,'0')).join('');
}
function drawGroundLight(ctx,id,x,y,w,h,weather={},quality=2){
 if(!(w>0&&h>0)||!Object.prototype.hasOwnProperty.call(profiles,id))return false;
 const l=lightingProfile(weather),p=seasonProfile(id,weather.season,weather.snow);
 const tree=id.startsWith('tree-'),r=Math.max(1,w*(tree?.19:.26));
 ctx.save();try{
  // Fixed contact shadow, and a projected, elongated canopy shadow opposite the sun.
  ctx.globalAlpha=l.contactAlpha;oval(ctx,x,y,r,r*.38,'#151c22');
  if(quality>0&&l.shadowAlpha>.005){
   const len=Math.min(h*.8,h*l.shadowLength),ox=l.dx*len,oy=l.dy*len;
   const alpha=l.shadowAlpha*(.3+.7*p.foliage);
   ctx.globalAlpha=alpha;oval(ctx,x+ox*.55,y+oy*.55,Math.max(r,Math.hypot(ox,oy)*.58),r*.42,'#16251d',Math.atan2(oy,ox));
   if(quality>1){ctx.globalAlpha=alpha*.55;oval(ctx,x+ox,y+oy,w*.34,w*.13,'#16251d',Math.atan2(oy,ox));}
  }
  if(l.warm>.015&&quality>0){
   ctx.globalAlpha=l.warm*.23;oval(ctx,x-w*.24,y,w*.72,w*.27,'#ffcc80');
   if(quality>1){ctx.globalAlpha=l.warm*.13;oval(ctx,x-w*.24,y,w*.94,w*.34,'#ffd997');}
  }
 }finally{ctx.restore();}
 return true;
}
function sample(id,t,seed=0,weather={},quality=2,reduced=false){
 const p=Object.prototype.hasOwnProperty.call(profiles,id)?profiles[id]:null;if(!p)return null;
 const ms=Number.isFinite(t)?t:0,phase=(Number.isFinite(seed)?seed:0)*.618;
 const field=windField(ms,weather,weather.x,weather.y),active=reduced||quality<=0?0:1;
 const strength=active*(.035+.965*field.intensity)*(1-.40*field.snow)*(quality===1?.7:1);
 const local=Math.sin(ms/1450+phase*.16)*.65+Math.sin(ms/610+phase*.23)*.35;
 const sway=field.screenX*(.35+.65*field.wave)+local*.22;
 const trunk=sway*.025*p[0]*strength;
 const branches=Array.from({length:p[3]},(_,i)=>{
  const a=phase+i*2.399,base=sway*.085*p[1]*strength;
  const bend=base+Math.sin(ms/1050+a)*.043*p[1]*strength;
  const crown=bend+Math.sin(ms/720+a+1.2)*.035*p[2]*strength;
  const tips=quality>=2?crown+Math.sin(ms/400+a)*.055*p[2]*strength:crown;
  return {bend,crown,tips};
 });
 const seasonal=seasonProfile(id,weather.season,field.snow),lighting=lightingProfile(weather);return {trunk,branches,shape:p[4],dark:shadeColor(seasonal.dark,lighting),light:shadeColor(seasonal.light,lighting,true),field,seasonal,lighting};
}
function line(ctx,x1,y1,x2,y2,w,color){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function oval(ctx,x,y,rx,ry,color,angle=0){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill()}
// Small plants use distinct silhouettes and root-pinned flexible stems.
const smallShapes=new Set(['spike','cup','rose','sun','fern','grass','reed','cluster','creeper','lily','rosette','hedge']);
function snowPatch(ctx,m,x,y,rx,ry){if(m.seasonal.snowCover>.02){ctx.save();try{ctx.globalAlpha=m.seasonal.snowCover*.86;oval(ctx,x,y,rx,ry,shadeColor('#edf5fa',m.lighting,true));}finally{ctx.restore();}}}
function smallPlant(ctx,m,id){
 const n=m.branches.length,shape=m.shape;
 for(let i=0;i<n;i++){
  const b=m.branches[i],u=n===1?0:i/(n-1)*2-1,base=u*27;
  const tall=shape==='reed'||shape==='sun'?68:shape==='spike'?54:shape==='grass'||shape==='fern'?44:shape==='rosette'||shape==='lily'||shape==='hedge'?15:38;
  const length=tall*(.78+.22*(1-Math.abs(u)))+(i%2)*5;
  const ex=base+u*12+Math.sin(b.bend)*length,ey=-length;
  ctx.save();try{
   if(shape==='lily'||shape==='rosette'||shape==='hedge'){
    oval(ctx,base,-5,14,6,m.dark,u*.3+b.crown*.2);
    if(shape==='lily'){if(i===1&&m.seasonal.bloom){for(let j=0;j<7;j++){const a=j*Math.PI*2/7;oval(ctx,base+Math.cos(a)*5,-10+Math.sin(a)*3,5,2.7,m.light,a+b.tips*.1);}oval(ctx,base,-10,2.5,2,'#eac76d');}}
    else if(shape==='rosette'){for(let j=0;j<5;j++){const a=j*1.26+i;oval(ctx,base+Math.cos(a)*7,-8+Math.sin(a)*4,7,3,m.light,a+b.crown*.2);}}
    else{oval(ctx,base,-13,15,14,m.dark);oval(ctx,base-3,-17,11,9,m.light,b.crown*.4);}
    snowPatch(ctx,m,base,-12,10,3);continue;
   }
   ctx.strokeStyle=m.dark;ctx.lineWidth=shape==='grass'?2.5:2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(base,0);ctx.quadraticCurveTo(base+u*5,ey*.55,ex,ey);ctx.stroke();
   if(shape==='grass'){oval(ctx,ex,ey+6,2,8,m.light,u*.3+b.tips);continue;}
   if(shape==='fern'||shape==='creeper'){
    for(let j=1;j<=5;j++){const f=j/6,cx=base+(ex-base)*f,cy=ey*f,side=j%2?1:-1;oval(ctx,cx+side*7,cy,9*(1-f*.45),3,m.light,side*.55+b.tips);}
    continue;
   }
   oval(ctx,base-5,ey*.42,9,3,m.dark,-.6+b.bend);
   oval(ctx,base+5,ey*.63,8,3,m.light,.65+b.bend);
   ctx.translate(ex,ey);ctx.rotate(b.crown);
   if(!m.seasonal.bloom&&['spike','cup','sun','rose','cluster'].includes(shape)){oval(ctx,0,0,3,5,m.dark);snowPatch(ctx,m,0,-2,3,1.4);continue;}
   if(shape==='spike'){for(let j=0;j<5;j++)oval(ctx,(j%2?1:-1)*2,-j*3,4-j*.35,2.8,m.light,b.tips);}
   else if(shape==='reed'){oval(ctx,0,-4,3.1,8,m.light,b.tips*.3);}
   else if(shape==='cup'){oval(ctx,0,-3,7,7,m.light);oval(ctx,-4,-6,3,5,'#f3abbc',-.2);oval(ctx,4,-6,3,5,m.light,.2);}
   else if(shape==='sun'){for(let j=0;j<9;j++){const a=j*Math.PI*2/9;oval(ctx,Math.cos(a)*8,Math.sin(a)*8,5,2.5,m.light,a+b.tips*.1);}oval(ctx,0,0,6,6,'#775234');}
   else if(shape==='rose'){oval(ctx,0,0,8,6,m.light);oval(ctx,-2,-2,5,3,'#ef9aaf');oval(ctx,1,-1,2.5,2,'#a53d61');}
   else if(shape==='cluster'){for(let j=0;j<6;j++){const a=j*1.9;oval(ctx,Math.cos(a)*6,Math.sin(a)*5,4,4,m.light,a+b.tips*.2);}}
   snowPatch(ctx,m,0,-5,4,1.8);
  }finally{ctx.restore();}
 }
}
function draw(ctx,id,x,y,width,height,t,seed,weather,quality=2,reduced=false){
 const m=sample(id,t,seed,weather,quality,reduced);if(!m||width<=0||height<=0)return false;
 ctx.save();try{
 ctx.translate(x,y);ctx.scale(width/100,height/(smallShapes.has(m.shape)?80:140));
 if(smallShapes.has(m.shape)){smallPlant(ctx,m,id);return true;}
 const low=m.shape==='shrub'||m.shape==='flower',top=low?-32:-94,tx=Math.sin(m.trunk)*Math.abs(top);
 const bark=shadeColor(id==='tree-birch'?'#ded9cd':'#876041',m.lighting);
 // The root stays at (0,0); every branch is attached to the current trunk.
 line(ctx,0,0,tx,top,low?3:7,bark);
 const n=m.branches.length;
 for(let i=0;i<n;i++){
  const b=m.branches[i],side=i%2?1:-1,k=Math.floor(i/2),startY=top+(low?5:22)-k*10,startX=tx*(startY/top);
  const a=side*(.68+k*.12)+b.bend,L=m.shape==='palm'?43:low?22:36-k*3;
  const ex=startX+Math.sin(a)*L,ey=startY-Math.cos(a)*L;
  line(ctx,startX,startY,ex,ey,low?2:3.8,bark);
  // Stable per-branch visibility keeps leafless silhouettes from flickering.
  if(m.seasonal.foliage<1&&(i+.5)/n>m.seasonal.foliage){snowPatch(ctx,m,ex,ey,4,1.5);continue;}
  ctx.save();ctx.translate(ex,ey);ctx.rotate(b.crown);
  if(m.shape==='palm'){
   ctx.strokeStyle=m.dark;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(side*18,-22,side*34,8+b.tips*30);ctx.stroke();
   for(let j=1;j<=5;j++){const xx=side*j*5,yy=-13*Math.sin(j/6*Math.PI)+j*j*.2;line(ctx,xx,yy,xx+side*7,yy+8+b.tips*15,3,m.light);}
  }else if(m.shape==='pine'){
   ctx.fillStyle=m.dark;ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(-23,13);ctx.lineTo(23,13);ctx.closePath();ctx.fill();ctx.fillStyle=m.light;ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(-15,7);ctx.lineTo(3,4);ctx.closePath();ctx.fill();
  }else if(m.shape==='hanging'){
   oval(ctx,0,-6,19,15,m.dark);oval(ctx,-4,-11,13,9,m.light);
   for(let j=0;j<4;j++){const xx=(j-1.5)*9,dy=18+(j%2)*9;ctx.strokeStyle=j%2?m.light:m.dark;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(xx,0);ctx.quadraticCurveTo(xx+b.tips*40,dy*.55,xx+b.tips*65,dy);ctx.stroke();}
  }else if(m.shape==='flower'){
   for(let j=0;j<5;j++){const q=j*2*Math.PI/5;oval(ctx,Math.cos(q)*5,Math.sin(q)*5,4,3,m.light,q);}oval(ctx,0,0,3,3,'#d8ad43');
  }else{
   oval(ctx,0,0,low?13:20,low?11:17,m.dark);oval(ctx,-5,-5,low?10:15,low?8:12,m.light);
   for(let j=0;j<3;j++){const q=j*2.1+b.tips*3;oval(ctx,Math.cos(q)*12,Math.sin(q)*10,5,3,m.light,q);}
  }
  snowPatch(ctx,m,0,m.shape==='pine'?-9:-13,m.shape==='pine'?10:13,4);
  ctx.restore();
 }
 }finally{ctx.restore()}return true;
}
// Deterministic, time-based particles: no unbounded emitter arrays or world objects.
const shedProfiles=Object.freeze({
 'tree-green':['leaf',.35,'#92b76c'],'tree-gold':['leaf',.72,'#edbf65'],'tree-maple':['leaf',.85,'#d98b53'],
 'tree-cherry':['petal',.95,'#f4c2d7'],'tree-wisteria':['petal',.8,'#cbb1ed'],
 'tree-birch':['leaf',.5,'#b4c77b'],'tree-willow':['leaf',.45,'#9bbc72'],
 'tree-palm':['leaf',.08,'#94b875'],'tree-purple':['petal',.7,'#bc9cde'],
 'tree-flower-white':['petal',.8,'#fff5dc'],'tree-flower-pink':['petal',.85,'#f2b9d1'],
 'shrub-pink':['petal',.28,'#e7a5c4'],'shrub-blue':['petal',.24,'#bcb0e8'],
 daisies:['petal',.12,'#f5ead2'],vine:['leaf',.22,'#91b471'],lavender:['petal',.22,'#b49bdf'],tulip:['petal',.30,'#ec7792'],rose:['petal',.35,'#c95272'],sunflower:['petal',.12,'#f2c448'],hydrangea:['petal',.3,'#a9b7e7'],ivy:['leaf',.18,'#8db26c']
});
function random01(seed,index,cycle,salt){
 let n=(Math.imul(seed|0,374761393)^Math.imul(index+1,668265263)^Math.imul(cycle|0,1274126177)^Math.imul(salt+1,2246822519))>>>0;
 n=Math.imul(n^(n>>>15),2246822519)>>>0;n=Math.imul(n^(n>>>13),3266489917)>>>0;return ((n^(n>>>16))>>>0)/4294967296;
}
function particleBudget(quality=2,mobile=false,reduced=false){
 return reduced||quality<=0?0:quality===1?(mobile?8:12):(mobile?20:36);
}
function sheddingSample(id,t,seed=0,weather={},quality=2,reduced=false,limit=6){
 const p=Object.prototype.hasOwnProperty.call(shedProfiles,id)?shedProfiles[id]:null;
 if(!p||reduced||quality<=0||!Number.isFinite(limit)||limit<=0)return [];
 const ms=Number.isFinite(t)?Math.max(0,t):0,field=windField(ms,weather,weather.x,weather.y);
 const wind=clamp(weather.wind),rain=field.rain,snow=field.snow;
 const seasonal=seasonProfile(id,weather.season,snow);const kind=p[0]==='petal'&&seasonal.season==='autumn'&&id.startsWith('tree-')?'leaf':p[0];const density=clamp(p[1]*(kind==='petal'?(.45+.55*wind)*seasonal.petalFall:(.12+.88*wind)*seasonal.leafFall)*(1-.8*snow)*(1-.35*rain));
 const count=Math.min(quality===1?3:6,Math.floor(limit)),result=[];
 const low=id.startsWith('shrub')||id==='daisies'||smallShapes.has(profiles[id]?.[4]);
 for(let i=0;i<count;i++){
  const period=3800+random01(seed,i,0,0)*2400,shift=random01(seed,i,0,1)*period,clock=ms+shift,cycle=Math.floor(clock/period),age=(clock%period)/period;
  if(random01(seed,i,cycle,2)>density)continue;
  const life=.72+random01(seed,i,cycle,3)*.19;
  if(age>=life)continue;
  const f=age/life,ox=(random01(seed,i,cycle,4)-.5)*.62,oy=low?.26+random01(seed,i,cycle,5)*.12:.56+random01(seed,i,cycle,5)*.30;
  const fall=Math.min(1,f/.78),land=f>=.78,flutter=Math.sin(fall*10+random01(seed,i,cycle,6)*6.283)*.045*Math.sin(fall*Math.PI);
  const travel=(.10+.44*wind)*fall;
  const x=ox+field.screenX*travel+flutter,y=-oy*(1-fall)+field.screenY*travel*.24;
  const alpha=clamp(Math.min(f*14,1,(1-f)*7))*(land?.72:1);
  result.push({kind,color:kind==='leaf'&&seasonal.season==='autumn'?seasonal.light:p[2],x,y,alpha,land,angle:random01(seed,i,cycle,7)*6.283+fall*(p[0]==='leaf'?4.5:2.1),size:.019+random01(seed,i,cycle,8)*.014});
 }
 return result;
}
function drawShedding(ctx,id,x,y,w,h,t,seed,weather,quality=2,reduced=false,limit=6){
 const particles=sheddingSample(id,t,seed,weather,quality,reduced,limit);if(!particles.length)return 0;const lighting=lightingProfile(weather);
 for(const p of particles){
  const size=Math.max(1.1,w*p.size);ctx.save();try{
   ctx.translate(x+p.x*w,y+p.y*h);ctx.rotate(p.angle);ctx.globalAlpha=p.alpha;ctx.fillStyle=shadeColor(p.color,lighting,true);ctx.beginPath();
   if(p.kind==='leaf'){ctx.moveTo(-size,0);ctx.quadraticCurveTo(0,-size*.8,size,0);ctx.quadraticCurveTo(0,size*.7,-size,0);ctx.closePath();}
   else ctx.ellipse(0,0,size,size*.62,0,0,Math.PI*2);
   ctx.fill();
  }finally{ctx.restore();}
 }
 return particles.length;
}
// Workshop performance policy: bounded draw cadence and hysteretic quality adaptation.
function framePolicy(requested=2,mobile=false,visible=0,reduced=false,adaptive=2){
 const q=reduced?0:Math.max(0,Math.min(2,Math.floor(Number.isFinite(requested)?requested:2),Math.floor(Number.isFinite(adaptive)?adaptive:2)));
 const count=Math.max(0,Math.floor(Number.isFinite(visible)?visible:0));
 const fps=q===0?0:q===1?20:mobile||count>10?30:45;
 return {quality:q,fps,interval:fps?1000/fps:Infinity,dpr:mobile?1.25:q===1?1.5:2,budget:particleBudget(q,mobile,reduced),active:fps>0&&count>0};
}
function createQualityController(){
 let tier=2,slow=0,fast=0;
 return {get tier(){return tier;},reset(){tier=2;slow=fast=0;},observe(workMs){
  if(!Number.isFinite(workMs)||workMs<0)return tier;
  if(workMs>12){slow++;fast=0;}else if(workMs<5){fast++;slow=0;}else{slow=fast=0;}
  if(slow>=8&&tier>1){tier--;slow=fast=0;}else if(fast>=120&&tier<2){tier++;slow=fast=0;}
  return tier;
 }};
}
const api=Object.freeze({version:'19.2.10',framePolicy,createQualityController,lightingProfile,shadeColor,drawGroundLight,seasons,seasonProfile,windField,ids:Object.freeze(Object.keys(profiles)),sample,draw,particleBudget,sheddingSample,drawShedding});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityVegetationMotion=api;
})(globalThis);
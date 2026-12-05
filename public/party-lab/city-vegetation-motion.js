/* 19.2.5 — articulated vegetation with shared directional weather field. */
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
 vine:[.45,1.1,1.6,5,'hanging','#497649','#94b66e']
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
 return {trunk,branches,shape:p[4],dark:p[5],light:p[6],field};
}
function line(ctx,x1,y1,x2,y2,w,color){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function oval(ctx,x,y,rx,ry,color,angle=0){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill()}
function draw(ctx,id,x,y,width,height,t,seed,weather,quality=2,reduced=false){
 const m=sample(id,t,seed,weather,quality,reduced);if(!m||width<=0||height<=0)return false;
 ctx.save();try{
 ctx.translate(x,y);ctx.scale(width/100,height/140);
 const low=m.shape==='shrub'||m.shape==='flower',top=low?-32:-94,tx=Math.sin(m.trunk)*Math.abs(top);
 const bark=id==='tree-birch'?'#ded9cd':'#876041';
 // The root stays at (0,0); every branch is attached to the current trunk.
 line(ctx,0,0,tx,top,low?3:7,bark);
 const n=m.branches.length;
 for(let i=0;i<n;i++){
  const b=m.branches[i],side=i%2?1:-1,k=Math.floor(i/2),startY=top+(low?5:22)-k*10,startX=tx*(startY/top);
  const a=side*(.68+k*.12)+b.bend,L=m.shape==='palm'?43:low?22:36-k*3;
  const ex=startX+Math.sin(a)*L,ey=startY-Math.cos(a)*L;
  line(ctx,startX,startY,ex,ey,low?2:3.8,bark);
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
  ctx.restore();
 }
 }finally{ctx.restore()}return true;
}
const api=Object.freeze({version:'19.2.5',windField,ids:Object.freeze(Object.keys(profiles)),sample,draw});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityVegetationMotion=api;
})(globalThis);
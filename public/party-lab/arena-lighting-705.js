'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaLighting705=api;})(globalThis,()=>{
const enabled=map=>map?.id==='arena_championship';
const lights=Object.freeze([
 {x:960,y:300,r:310,color:'#b28aff',phase:0},{x:620,y:290,r:215,color:'#8e76ff',phase:1.3},{x:1300,y:290,r:215,color:'#b878ee',phase:2.6},
 {x:290,y:700,r:235,color:'#69aaff',phase:.8},{x:960,y:705,r:315,color:'#a77aff',phase:2},{x:1620,y:700,r:250,color:'#65e2d5',phase:3.1},{x:960,y:1120,r:205,color:'#ad8aff',phase:1.7}
].map(Object.freeze));
const visible=(r,x,y,rx,ry=rx)=>x+rx>=r.x&&x-rx<=r.x+r.w&&y+ry>=r.y&&y-ry<=r.y+r.h;
function intensity(t,phase,reduced=false,quality=0){return reduced||quality>=2?.76:.76+.12*Math.sin((Number.isFinite(t)?t:0)*Math.PI/3000+phase);}
function paintFloor(g,map){
 if(!enabled(map))return false;
 const zones=Object.fromEntries(map.zones.map(zone=>[zone.id,zone]));
 const {stage,center,entry,lounge,arcade}=zones;
 g.save();
 const path=(points,close=false)=>{
  g.beginPath();
  points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  if(close)g.closePath();
 };
 const fill=(points,color)=>{path(points,true);g.fillStyle=color;g.fill();};
 const stroke=(points,color,width=1,close=false)=>{path(points,close);g.strokeStyle=color;g.lineWidth=width;g.stroke();};
 const slab=(x,y,w,h,cut)=>[[x+cut,y],[x+w-cut,y],[x+w,y+cut],[x+w,y+h-cut],[x+w-cut,y+h],[x+cut,y+h],[x,y+h-cut],[x,y+cut]];
 const gradient=(y,h,top,bottom)=>{const value=g.createLinearGradient(0,y,0,y+h);value.addColorStop(0,top);value.addColorStop(1,bottom);return value;};
 const label=(text,x,y,size,color,align='center')=>{
  g.font='800 '+size+'px system-ui';
  g.textAlign=align;
  g.textBaseline='middle';
  g.fillStyle=color;
  g.fillText(text,x,y);
 };
 const track=(points,accent)=>{
  stroke(points,accent+'22',22);
  stroke(points,accent+'52',8);
  stroke(points,accent+'cc',2);
 };
 const panel=(z,accent,top,bottom,cut=18)=>{
  const shape=slab(z.x,z.y,z.w,z.h,cut);
  fill(shape,gradient(z.y,z.h,top,bottom));
  stroke(shape,accent+'66',2,true);
  stroke(slab(z.x+10,z.y+10,z.w-20,z.h-20,Math.max(5,cut-8)),accent+'28',1,true);
 };
 const sideHall=(z,accent,title,right)=>{
  panel(z,accent,right?'#17343e':'#202d49',right?'#15232f':'#171d33');
  const x=z.x+26,y=z.y+27,w=z.w-52;
  g.fillStyle=accent+'20';g.fillRect(x,y,w,39);
  label(title,x+15,z.y+z.h-52,18,accent,'left');
  for(let row=0;row<6;row++)for(let col=0;col<5;col++){
   const tx=x+col*(w/5),ty=z.y+92+row*48;
   stroke([[tx,ty+9],[tx+10,ty],[tx+w/5-8,ty]],accent+(col===0||col===4?'38':'1a'));
  }
  stroke([[x,z.y+z.h-31],[x+w,z.y+z.h-31]],accent+'7c',2);
 };
 g.lineJoin='bevel';
 g.fillStyle=gradient(0,map.height,'#181c31','#121120');
 g.fillRect(0,0,map.width,map.height);
 for(let y=48;y<map.height-35;y+=52){
  stroke([[48,y],[map.width-48,y]],'#a6a4d415');
  for(let x=48+(y%104===48?0:52);x<map.width-48;x+=104)stroke([[x,y],[x,y+52]],'#a6a4d415');
 }
 // The solid-looking perimeter sits in the existing non-walkable margin.
 g.fillStyle=gradient(0,43,'#34334b','#151927');
 g.fillRect(0,0,map.width,42);
 g.fillRect(0,map.height-39,map.width,39);
 stroke([[45,map.height-39],[45,43],[map.width-45,43],[map.width-45,map.height-39]],'#75559e',2);
 for(let x=58;x<map.width-52;x+=62){
  g.fillStyle=x%5===3?'#68ded377':'#a287da58';
  g.fillRect(x,29,29,3);
 }
 panel(stage,'#bd95ff','#2e264d','#231d38',39);
 const sx=stage.x,sy=stage.y,sw=stage.w,sh=stage.h;
 fill(slab(sx+42,sy+30,sw-84,144,24),gradient(sy+30,144,'#353458','#20263f'));
 for(let i=0;i<10;i++){
  const d=18+i*29;
  stroke([[sx+53,sy+d],[sx+sw-53,sy+d]],'#8f80c726',1);
 }
 track([[sx+56,sy+76],[sx+56,sy+sh-65],[sx+110,sy+sh-21],[sx+sw-110,sy+sh-21],[sx+sw-56,sy+sh-65],[sx+sw-56,sy+76]],'#bc99ff');
 label('ŞAMPİYONLUK SAHNESİ',sx+sw/2,sy+sh+17,15,'#ede3ff');
 for(const side of [-1,1]){
  const x=sx+sw/2+side*278;
  fill(slab(x-103,sy+196,206,55,14),'#141929');
  stroke(slab(x-103,sy+196,206,55,14),side<0?'#74d4ed80':'#cf93ff80',2,true);
  label(side<0?'YARIŞMA':'FİNAL',x,sy+224,23,side<0?'#9de9ff':'#e9bcff');
 }
 panel(center,'#a483ee','#272543','#201c35',54);
 const cx=center.x+center.w/2,cy=center.y+center.h*.50;
 const orbit=(rx,ry,color,width)=>{g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=width;g.stroke();};
 orbit(270,175,'#b097ee52',2);
 orbit(241,151,'#8bbbd952',2);
 orbit(192,117,'#a281e22b',1);
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12;
  stroke([[cx+244*Math.cos(a),cy+153*Math.sin(a)],[cx+260*Math.cos(a),cy+166*Math.sin(a)]],i%6===0?'#8be9da':'#a488dc90',i%6===0?4:2);
 }
 const mark=[[cx-74,cy-68],[cx-35,cy-68],[cx-35,cy-13],[cx+29,cy-68],[cx+76,cy-68],[cx+3,cy-5],[cx+79,cy+62],[cx+31,cy+62],[cx-35,cy+7],[cx-35,cy+62],[cx-74,cy+62]];
 fill(mark,gradient(cy-68,130,'#d6c4ff','#776398'));
 stroke(mark,'#e7d9ff',2,true);
 label('KEKIP ARENA',cx,cy+104,20,'#e9dcff');
 sideHall(lounge,'#9cceff','OYUNCU LOCASI',false);
 sideHall(arcade,'#8cf5e1','ANTRENMAN',true);
 track([[lounge.x+lounge.w+9,cy],[center.x-11,cy]],'#8ec3fe');
 track([[center.x+center.w+11,cy],[arcade.x-9,cy]],'#81e8d8');
 for(const offset of [-78,78])track([[cx+offset,center.y+center.h+4],[cx+offset,entry.y-5]],'#bc99ff');
 panel(entry,'#af8bea','#27223b','#19192c',26);
 track([[entry.x+63,entry.y+entry.h-12],[entry.x+63,entry.y+53],[entry.x+109,entry.y+22]],'#8bcbef');
 track([[entry.x+entry.w-63,entry.y+entry.h-12],[entry.x+entry.w-63,entry.y+53],[entry.x+entry.w-109,entry.y+22]],'#b493ff');
 for(let i=0;i<4;i++){
  const y=entry.y+50+i*29;
  stroke([[cx-28,y+10],[cx,y],[cx+28,y+10]],i%2?'#8ac8e080':'#c4a2ffb0',2);
 }
 label('ARENA GİRİŞİ',cx,entry.y+entry.h-36,17,'#e6daff');
 g.restore();
 return true;
}
function createRenderer(document){const cache=new Map();function texture(color){if(cache.has(color))return cache.get(color);const im=document.createElement('canvas');im.width=192;im.height=192;const g=im.getContext('2d'),d=g.createRadialGradient(96,96,0,96,96,96);d.addColorStop(0,color+'40');d.addColorStop(.25,color+'30');d.addColorStop(.55,color+'14');d.addColorStop(1,color+'00');g.fillStyle=d;g.fillRect(0,0,192,192);cache.set(color,im);return im;}
function draw(g,map,r,t,{reduced=false,quality=0,overview=false,stageOn=false}={}){if(!enabled(map))return 0;let count=0;g.save();for(let i=0;i<lights.length;i++){const l=lights[i];if(quality>=2&&(i===1||i===2))continue;if(quality>=3&&i!==0&&i!==4&&i!==6)continue;if(!visible(r,l.x,l.y,l.r))continue;const boost=stageOn&&i<3?1.25:1;g.globalAlpha=Math.min(1,intensity(t,l.phase,reduced||overview,quality)*boost);g.drawImage(texture(l.color),l.x-l.r,l.y-l.r,l.r*2,l.r*2);count++;}g.restore();return count;}
function spots(g,map,r,t,{reduced=false,quality=0,overview=false,stageOn=false}={}){if(!enabled(map)||quality>=2||overview||!visible(r,960,278,500,220))return 0;const motion=reduced?0:Math.sin((Number.isFinite(t)?t:0)*Math.PI/4500)*36;g.save();for(const [x,dir,color] of [[545,1,'#a88cff'],[1375,-1,'#d69cff']]){const end=x+dir*(235+motion);g.globalAlpha=stageOn?.23:.10;const d=g.createLinearGradient(x,182,end,365);d.addColorStop(0,color+'a0');d.addColorStop(.55,color+'38');d.addColorStop(1,color+'00');g.fillStyle=d;g.beginPath();g.moveTo(x-9,182);g.lineTo(end-105,365);g.lineTo(end+105,365);g.lineTo(x+9,182);g.closePath();g.fill();}g.restore();return 2;}
return {draw,spots,size:()=>cache.size};}
return Object.freeze({enabled,lights,visible,intensity,paintFloor,createRenderer});
});

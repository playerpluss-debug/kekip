'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaLighting705=api;})(globalThis,()=>{
const enabled=map=>map?.id==='arena_championship';
const lights=Object.freeze([
 {x:960,y:300,r:310,color:'#b28aff',phase:0},{x:620,y:290,r:215,color:'#8e76ff',phase:1.3},{x:1300,y:290,r:215,color:'#b878ee',phase:2.6},
 {x:290,y:700,r:235,color:'#69aaff',phase:.8},{x:960,y:705,r:315,color:'#a77aff',phase:2},{x:1620,y:700,r:250,color:'#65e2d5',phase:3.1},{x:960,y:1120,r:205,color:'#ad8aff',phase:1.7}
].map(Object.freeze));
const visible=(r,x,y,rx,ry=rx)=>x+rx>=r.x&&x-rx<=r.x+r.w&&y+ry>=r.y&&y-ry<=r.y+r.h;
function intensity(t,phase,reduced=false,quality=0){return reduced||quality>=2?.76:.76+.12*Math.sin((Number.isFinite(t)?t:0)*Math.PI/3000+phase);}
function paintFloor(g,map){if(!enabled(map))return false;g.save();const strip=(points,color)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineJoin='round';g.lineCap='round';g.strokeStyle=color+'19';g.lineWidth=18;g.stroke();g.strokeStyle=color+'60';g.lineWidth=7;g.stroke();g.strokeStyle=color+'b5';g.lineWidth=2;g.stroke();};
for(const z of map.zones){const color=z.id==='arcade'?'#74e7da':z.id==='lounge'?'#83b8ff':'#b897ff',x=z.x+16,y=z.y+16,w=z.w-32,h=z.h-32;strip([[x,y+50],[x,y],[x+50,y]],color);strip([[x+w-50,y],[x+w,y],[x+w,y+50]],color);strip([[x,y+h-50],[x,y+h],[x+50,y+h]],color);strip([[x+w-50,y+h],[x+w,y+h],[x+w,y+h-50]],color);}
strip([[920,970],[920,950]],'#c5a7ff');strip([[1000,970],[1000,950]],'#c5a7ff');strip([[500,700],[550,700]],'#8ab7ff');strip([[1370,700],[1414,700]],'#74e7da');g.restore();return true;}
function createRenderer(document){const cache=new Map();function texture(color){if(cache.has(color))return cache.get(color);const im=document.createElement('canvas');im.width=192;im.height=192;const g=im.getContext('2d'),d=g.createRadialGradient(96,96,0,96,96,96);d.addColorStop(0,color+'40');d.addColorStop(.45,color+'20');d.addColorStop(1,color+'00');g.fillStyle=d;g.fillRect(0,0,192,192);cache.set(color,im);return im;}
function draw(g,map,r,t,{reduced=false,quality=0,overview=false,stageOn=false}={}){if(!enabled(map))return 0;let count=0;g.save();for(let i=0;i<lights.length;i++){const l=lights[i];if(quality>=2&&(i===1||i===2))continue;if(!visible(r,l.x,l.y,l.r))continue;const boost=stageOn&&i<3?1.25:1;g.globalAlpha=Math.min(1,intensity(t,l.phase,reduced||overview,quality)*boost);g.drawImage(texture(l.color),l.x-l.r,l.y-l.r,l.r*2,l.r*2);count++;}g.restore();return count;}
function spots(g,map,r,t,{reduced=false,quality=0,overview=false,stageOn=false}={}){if(!enabled(map)||quality>=2||overview||!visible(r,960,278,500,220))return 0;const motion=reduced?0:Math.sin((Number.isFinite(t)?t:0)*Math.PI/4500)*36;g.save();for(const [x,dir,color] of [[545,1,'#a88cff'],[1375,-1,'#d69cff']]){const end=x+dir*(235+motion);g.globalAlpha=stageOn?.19:.085;const d=g.createLinearGradient(x,182,end,365);d.addColorStop(0,color+'a0');d.addColorStop(1,color+'00');g.fillStyle=d;g.beginPath();g.moveTo(x-9,182);g.lineTo(end-105,365);g.lineTo(end+105,365);g.lineTo(x+9,182);g.closePath();g.fill();}g.restore();return 2;}
return {draw,spots,size:()=>cache.size};}
return Object.freeze({enabled,lights,visible,intensity,paintFloor,createRenderer});
});

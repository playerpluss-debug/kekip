'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CourtLighting735=api;})(globalThis,()=>{
const enabled=m=>m?.id==='court_grand_hall';
const lamps=Object.freeze([[960,265,330,'#ffda9c'],[315,595,240,'#e6bf8d'],[1605,595,240,'#e6bf8d'],[960,580,280,'#ffe7b8'],[355,1030,220,'#ddbc91'],[1535,1000,220,'#d4bd9e'],[960,1190,180,'#e1c59d']].map(Object.freeze));
const visible=(r,x,y,rad)=>x+rad>=r.x&&x-rad<=r.x+r.w&&y+rad>=r.y&&y-rad<=r.y+r.h;
function intensity(t,i=0,still=false){return still?.78:.78+.035*Math.sin((Number.isFinite(t)?t:0)*Math.PI/6800+i);}
function createRenderer(doc){const cache=new Map();function texture(c){if(!cache.has(c)){const im=doc.createElement('canvas');im.width=im.height=160;const g=im.getContext('2d'),a=g.createRadialGradient(80,80,0,80,80,80);a.addColorStop(0,c+'55');a.addColorStop(.5,c+'20');a.addColorStop(1,c+'00');g.fillStyle=a;g.fillRect(0,0,160,160);cache.set(c,im);}return cache.get(c);}
function draw(g,map,r,t,{reduced=false,overview=false,quality=0,stageOn=false,objects=[]}={}){if(!enabled(map))return 0;let n=0;const still=reduced||overview||quality>=2;g.save();for(const [i,[x,y,rad,c]] of lamps.entries()){if(quality>=2&&i>3)continue;if(!visible(r,x,y,rad))continue;g.globalAlpha=intensity(t,i,still)*(stageOn?1:.65);g.drawImage(texture(c),x-rad,y-rad,rad*2,rad*2);n++;}for(const o of objects){if(!o.owner||!['console','court_witness'].includes(o.id)||!visible(r,o.x,o.y,150))continue;g.globalAlpha=.82;g.drawImage(texture('#fff1cc'),o.x-150,o.y-118,300,300);n++;}g.restore();return n;}
function spots(g,map,r,{quality=0,overview=false,stageOn=false,objects=[]}={}){if(!enabled(map)||quality>=2||overview||!stageOn)return 0;let n=0;g.save();for(const [x,y,rad,id] of [[960,265,170,'console'],[960,580,75,'court_witness']]){if(!visible(r,x,y,rad+40))continue;const occupied=objects.some(o=>o.id===id&&o.owner);g.globalAlpha=occupied?.22:.12;g.fillStyle='#ffe6b3';g.beginPath();g.ellipse(x,y+14,rad,38,0,0,Math.PI*2);g.fill();n++;}g.restore();return n;}
return {draw,spots,size:()=>cache.size};}
function column(g,d,on=false){if(d?.kind!=='column')return false;g.save();g.translate(d.x,d.y);g.globalAlpha=on?.35:.15;g.fillStyle='#fff2d2';g.fillRect(-28,-219,5,190);g.fillStyle='#362a26';g.fillRect(23,-219,7,190);g.restore();return true;}
function lamp(g,o,t,still=false){if(o?.kind!=='console'||!o.owner)return false;g.save();g.globalAlpha=intensity(t,0,still);g.fillStyle='#fce4b3';g.beginPath();g.arc(o.id==='console'?0:20,-15,3,0,Math.PI*2);g.fill();g.restore();return true;}
return Object.freeze({enabled,intensity,visible,createRenderer,column,lamp});
});

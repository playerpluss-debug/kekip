/* KEKIP City — butcher interior concept 4. Shared physical layout.
   The room is independent of the fishing shop and home systems. */
(function(root){'use strict';
const width=16,depth=14,radius=.24;
const objects=[
 {id:'butcher-display',kind:'curved-display',x:8,y:5.1,w:9.4,h:1.65},
 {id:'butcher-npc',kind:'butcher-npc',x:6.2,y:3.55,w:.85,h:.85},
 {id:'butcher-cutting',kind:'cutting-block',x:8.5,y:2.1,w:2.6,h:1.45},
 {id:'butcher-sink',kind:'sink',x:11.5,y:1.65,w:2.1,h:1.35},
 {id:'butcher-scale',kind:'scale-cabinet',x:14.1,y:2.0,w:1.8,h:1.6},
 {id:'butcher-back-left',kind:'work-cabinet',x:4,y:1.55,w:4,h:1.25},
 {id:'butcher-shelves',kind:'stock-shelf',x:1.3,y:4.5,w:1.25,h:3.6},
 {id:'butcher-fish-crates',kind:'fish-crates',x:1.65,y:8.15,w:1.8,h:2.6},
 {id:'butcher-barrels',kind:'barrels',x:14.3,y:4.7,w:1.4,h:2.1},
 {id:'butcher-right-crate',kind:'stock-crate',x:14.25,y:8.5,w:1.5,h:1.5},
 {id:'butcher-front-left',kind:'planter',x:4.8,y:12.7,w:1.0,h:1.0},
 {id:'butcher-front-right',kind:'planter',x:11.2,y:12.7,w:1.0,h:1.0}
].map(Object.freeze);
const station=Object.freeze({id:'butcher-trade',kind:'butcher-trader',x:8,y:6.55,label:'Kasap · Balık dilimle'});
const exit=Object.freeze({id:'butcher-exit',kind:'exit',x:8,y:12.8,label:'Şehre dön'});
const spawn=Object.freeze({x:8,y:11.8});
function free(x,y){return Number.isFinite(x)&&Number.isFinite(y)&&x>=.65&&x<=width-.65&&y>=.65&&y<=depth-.65&&!objects.some(o=>Math.abs(x-o.x)<o.w/2+radius&&Math.abs(y-o.y)<o.h/2+radius);}
function move(p,dx,dy){if(!Number.isFinite(dx)||!Number.isFinite(dy))return p;const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.1));for(let i=0;i<steps;i++){if(free(p.x+dx/steps,p.y))p.x+=dx/steps;if(free(p.x,p.y+dy/steps))p.y+=dy/steps;}return p;}
function nearby(p){return [station,exit].filter(o=>Math.hypot(p.x-o.x,p.y-o.y)<=(o.kind==='exit'?.85:1.2)).sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0]||null;}
const api=Object.freeze({width,depth,objects:Object.freeze(objects),station,exit,spawn,free,move,nearby});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityButcherLayout=api;
})(globalThis);

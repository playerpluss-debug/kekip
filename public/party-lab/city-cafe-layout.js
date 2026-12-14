/* Cafe dining room: collision and station geometry shared by client/server. */
(function(root){'use strict';
const width=16,depth=14,radius=.24;
const objects=[
{id:'cafe-counter',kind:'checkout',x:8,y:4,w:6,h:1.25},
{id:'cafe-npc',kind:'grocer',x:8,y:2.65,w:.85,h:.85},
{id:'cafe-back-l',kind:'coffee-shelf',x:3,y:1.3,w:3.6,h:1.05},
{id:'cafe-back-r',kind:'coffee-shelf',x:13,y:1.3,w:3.6,h:1.05},
{id:'cafe-display',kind:'meal-display',x:12.5,y:4,w:2.5,h:1.4},
{id:'cafe-table-l1',kind:'cafe-table',x:3.1,y:7.6,w:3.1,h:2.0},
{id:'cafe-table-l2',kind:'cafe-table',x:3.1,y:10.6,w:3.1,h:2.0},
{id:'cafe-table-r1',kind:'cafe-table',x:12.9,y:7.6,w:3.1,h:2.0},
{id:'cafe-table-r2',kind:'cafe-table',x:12.9,y:10.6,w:3.1,h:2.0},
{id:'cafe-pot-left',kind:'planter',x:1.4,y:12.7,w:1,h:1},
{id:'cafe-pot-right',kind:'planter',x:14.6,y:12.7,w:1,h:1}
].map(Object.freeze);
const station=Object.freeze({id:'cafe-trade',kind:'cafe-trader',x:8,y:5.4,label:'Kafeterya · Yemek sat'});
const exit=Object.freeze({id:'cafe-exit',kind:'exit',x:8,y:12.8,label:'Şehre dön'});
const spawn=Object.freeze({x:8,y:11.8});
function free(x,y){return Number.isFinite(x)&&Number.isFinite(y)&&x>=.65&&x<=width-.65&&y>=.65&&y<=depth-.65&&!objects.some(o=>Math.abs(x-o.x)<o.w/2+radius&&Math.abs(y-o.y)<o.h/2+radius);}
function move(p,dx,dy){if(!Number.isFinite(dx)||!Number.isFinite(dy))return p;const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.1));for(let i=0;i<steps;i++){if(free(p.x+dx/steps,p.y))p.x+=dx/steps;if(free(p.x,p.y+dy/steps))p.y+=dy/steps;}return p;}
function nearby(p){return [station,exit].filter(o=>Math.hypot(p.x-o.x,p.y-o.y)<=(o.kind==='exit'?.85:1.2)).sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0]||null;}
const api=Object.freeze({width,depth,objects:Object.freeze(objects),station,exit,spawn,free,move,nearby});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityCafeLayout=api;
})(globalThis);

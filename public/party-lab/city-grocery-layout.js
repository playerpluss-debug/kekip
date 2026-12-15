/* Reference 1 grocery interior: collision and station geometry shared by client/server. */
(function(root){'use strict';
const width=16,depth=14,radius=.24;
const objects=[
{id:'grocery-counter',kind:'checkout',x:8,y:4.0,w:5.5,h:1.25},
{id:'grocery-npc',kind:'grocer',x:8,y:2.65,w:.85,h:.85},
{id:'grocery-back-l',kind:'pantry',x:3.0,y:1.3,w:3.6,h:1.05},
{id:'grocery-back-c',kind:'pantry',x:8,y:1.15,w:3.1,h:.85},
{id:'grocery-back-r',kind:'pantry',x:13,y:1.3,w:3.6,h:1.05},
{id:'grocery-left-shelf',kind:'pantry-side',x:1.05,y:4.45,w:1.1,h:3.8},
{id:'grocery-left-produce',kind:'produce-side',x:1.65,y:8.0,w:1.7,h:3.6},
{id:'grocery-island',kind:'produce-island',x:4.92,y:8.25,w:3.42,h:2.28},
{id:'grocery-market',kind:'produce-island',x:11.08,y:8.25,w:3.42,h:2.28},
{id:'grocery-right-shelf',kind:'pantry-side-right',x:14.95,y:4.3,w:1.1,h:3.2},
{id:'grocery-bakery',kind:'bakery',x:14.3,y:7.3,w:1.65,h:2.5},
{id:'grocery-chiller',kind:'chiller',x:14.3,y:10.2,w:1.65,h:2.4},
{id:'grocery-pot-left',kind:'planter',x:2.0,y:12.7,w:1,h:1},
{id:'grocery-pot-right',kind:'planter',x:14,y:12.7,w:1,h:1}
].map(Object.freeze);
const station=Object.freeze({id:'grocery-trade',kind:'grocery-trader',x:8,y:5.4,label:'Bakkal · Alışveriş'});
const exit=Object.freeze({id:'grocery-exit',kind:'exit',x:8,y:12.8,label:'Şehre dön'});
const spawn=Object.freeze({x:8,y:11.8});
function free(x,y){return Number.isFinite(x)&&Number.isFinite(y)&&x>=.65&&x<=width-.65&&y>=.65&&y<=depth-.65&&!objects.some(o=>Math.abs(x-o.x)<o.w/2+radius&&Math.abs(y-o.y)<o.h/2+radius);}
function move(p,dx,dy){if(!Number.isFinite(dx)||!Number.isFinite(dy))return p;const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.1));for(let i=0;i<steps;i++){if(free(p.x+dx/steps,p.y))p.x+=dx/steps;if(free(p.x,p.y+dy/steps))p.y+=dy/steps;}return p;}
function nearby(p){return [station,exit].filter(o=>Math.hypot(p.x-o.x,p.y-o.y)<=(o.kind==='exit'?.85:1.2)).sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0]||null;}
const api=Object.freeze({width,depth,objects:Object.freeze(objects),station,exit,spawn,free,move,nearby});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityGroceryLayout=api;
})(globalThis);

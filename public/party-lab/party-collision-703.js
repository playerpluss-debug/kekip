'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartyCollision703=api;})(globalThis,()=>{
 // Ground footprints, not the full height of the artwork. The arch is passable between its posts.
 const arena=Object.freeze([
 ['seat',210,675,47,16],['console',1620,650,43,12],
 ['scoreboardL',740,245,20,12],['scoreboardR',1180,245,20,12],
 ['podium',960,370,151,20],['speakerL',545,310,32,13],['speakerR',1375,310,32,13],
 ['table',345,815,62,20],['displayA',1510,570,40,12],['displayB',1745,570,40,12],
 ['gateL',815,1240,18,12],['gateR',1105,1240,18,12]
 ].map(([id,x,y,rx,ry])=>Object.freeze({id,x,y,rx,ry})));
 const none=Object.freeze([]),radius=12;
 const footprints=map=>map?.id==='arena_championship'?arena:none;
 const inside=(b,x,y)=>Math.abs(x-b.x)<b.rx+radius&&Math.abs(y-b.y)<b.ry+radius;
 function free(map,x,y){return !footprints(map).some(b=>inside(b,x,y));}
 function distanceToEdge(b,x,y){return Math.min(b.rx+radius-Math.abs(x-b.x),b.ry+radius-Math.abs(y-b.y));}
 function allowed(bs,x,y,nx,ny){return bs.every(b=>!inside(b,nx,ny)||(inside(b,x,y)&&distanceToEdge(b,nx,ny)<distanceToEdge(b,x,y)-1e-7));}
 function move(map,x,y,tx,ty){const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));tx=clamp(tx,map.margin,map.width-map.margin);ty=clamp(ty,map.margin,map.height-map.margin);const bs=footprints(map);if(!bs.length)return {x:tx,y:ty};const dx=tx-x,dy=ty-y,n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/4));for(let i=0;i<n;i++){const nx=x+dx/n,ny=y+dy/n;if(allowed(bs,x,y,nx,y))x=nx;if(allowed(bs,x,y,x,ny))y=ny;}return {x,y};}
 return Object.freeze({footprints,free,move});
});

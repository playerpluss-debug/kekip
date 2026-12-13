import test from 'node:test';
import assert from 'node:assert/strict';
import {nodes,districts,mapMeta,routePoint,routeLength,routeBetweenStops,plotCorners} from '../public/party-lab/arena-world-layout.mjs';
test('kingdom prototype has exactly 44 distinct stops and one complete directed loop',()=>{
 assert.equal(nodes.length,44);assert.equal(nodes[0].type,'start');assert.equal(nodes.filter(n=>n.type==='start').length,1);
 const visited=new Set();let n=nodes[0];for(let i=0;i<44;i++){assert.ok(!visited.has(n.id));visited.add(n.id);const next=nodes.find(x=>x.id===n.next);assert.ok(next);const distance=Math.hypot(n.x-next.x,n.z-next.z);assert.ok(distance>3&&distance<4.3,'Stop spacing: '+distance);n=next;}assert.equal(n.id,1);assert.equal(visited.size,44);
});
test('eight groups reserve three plots each, outside the track',()=>{
 assert.equal(districts.length,8);assert.equal(mapMeta.economy,false);
 assert.equal(nodes.filter(n=>n.plot).length,24);assert.equal(nodes.filter(n=>!n.plot).length,20);
 for(const d of districts)assert.equal(nodes.filter(n=>n.group===d.id).length,3);
 for(const n of nodes.filter(n=>n.plot)){assert.equal(n.type,'property');assert.ok(Math.abs(Math.hypot(n.x-n.plot.x,n.z-n.plot.z)-4.8)<1e-6);assert.ok(n.plot.width>3&&n.plot.depth>=4);}
});

test('curved route interpolation follows consecutive stops including wraparound',()=>{
 assert.ok(routeLength>140);
 for(const n of nodes){const next=nodes[n.next-1],a=routeBetweenStops(n,next,0),b=routeBetweenStops(n,next,1);
 assert.ok(Math.hypot(a.x-n.x,a.z-n.z)<1e-7);assert.ok(Math.hypot(b.x-next.x,b.z-next.z)<1e-7);
 const mid=routeBetweenStops(n,next,.5);assert.ok(Math.hypot(mid.x-n.x,mid.z-n.z)>1.4);assert.ok(Math.hypot(mid.x-next.x,mid.z-next.z)>1.4);
 }assert.throws(()=>routeBetweenStops(nodes[0],nodes[2],.5));
});
test('reserved plots fit inside island and remain separated from road and other plots',()=>{
 const lots=nodes.filter(n=>n.plot),route=Array.from({length:1024},(_,i)=>routePoint(i/1024));
 for(const n of lots){for(const p of plotCorners(n)){
  assert.ok((p.x/37.7)**2+(p.z/29.9)**2<1,'lot outside land: '+n.id);
  assert.ok(route.every(v=>Math.hypot(v.x-p.x,v.z-p.z)>2.6),'lot corner near road: '+n.id);
 }}
 for(let i=0;i<lots.length;i++)for(let j=i+1;j<lots.length;j++){
  const a=lots[i],b=lots[j],A=plotCorners(a),B=plotCorners(b);
  const separate=[a.yaw,a.yaw+Math.PI/2,b.yaw,b.yaw+Math.PI/2].some(angle=>{
   const u=A.map(p=>p.x*Math.sin(angle)+p.z*Math.cos(angle)),v=B.map(p=>p.x*Math.sin(angle)+p.z*Math.cos(angle));
   return Math.max(...u)+.10<Math.min(...v)||Math.max(...v)+.10<Math.min(...u);
  });assert.ok(separate,'overlapping lots '+a.id+' / '+b.id);
 }
});

import {DICE_FACES,diceRoute} from '../public/party-lab/arena-world-dice.mjs';
test('dice routes advance the exact number of stops including wraparound',()=>{
 for(const n of nodes)for(let value=1;value<=6;value++){
  const path=diceRoute(nodes,n.id,value);assert.equal(path.length,value);
  for(let i=0;i<value;i++)assert.equal(path[i].id,(n.id+i)%44+1);
 }
 for(const invalid of [0,7,1.5,NaN])assert.throws(()=>diceRoute(nodes,1,invalid));
 assert.throws(()=>diceRoute(nodes,99,1));
 for(const f of DICE_FACES){const opposite=DICE_FACES.find(o=>o.axis.every((x,i)=>x===-f.axis[i]));assert.equal(f.value+opposite.value,7);}
});

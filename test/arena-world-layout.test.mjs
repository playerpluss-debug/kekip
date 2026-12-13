import test from 'node:test';
import assert from 'node:assert/strict';
import {nodes,districts,mapMeta} from '../public/party-lab/arena-world-layout.mjs';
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

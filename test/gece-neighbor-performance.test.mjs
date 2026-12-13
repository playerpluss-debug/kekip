import test from 'node:test';
import assert from 'node:assert/strict';
import {createVertexNeighborSearch} from '../public/party-lab/gece-city-v79.mjs';
test('nearest lash pigment matches original strict-radius ascending scan',()=>{
 const rows=Array.from({length:450},(_,i)=>[(i*17%79)/31,(i*29%83)/31,(i*41%89)/31]);rows[10]=rows[11]=[1,1,1];
 const p={getX:i=>rows[i][0],getY:i=>rows[i][1],getZ:i=>rows[i][2]};
 const ids=rows.map((_,i)=>i).filter(i=>i%3!==0);
 const search=createVertexNeighborSearch(p,ids);
 for(const q of [...rows,[1,1,1]])for(const reach of [.01,.2,2]){
  let best=reach*reach,near=-1;for(const j of ids){const d=(q[0]-p.getX(j))**2+(q[1]-p.getY(j))**2+(q[2]-p.getZ(j))**2;if(d<best){best=d;near=j;}}
  const got=search(...q,1)[0];assert.equal(got&&got.d<reach*reach?got.j:-1,near);
 }
});

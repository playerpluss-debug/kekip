import test from 'node:test';
import assert from 'node:assert/strict';
import {regionParticles} from '../public/party-lab/crown-region-atmosphere.mjs';
test('regional effects stay inside reserved landmark footprints and are deterministic',()=>{
 const parcels=Array.from({length:6},(_,zone)=>({zone,x:zone*8,z:-zone*4,radius:1.2+zone*.15}));
 const rows=regionParticles(parcels);
 assert.equal(rows.length,96);
 assert.deepEqual(rows,regionParticles(parcels));
 for(const r of rows){
  const p=parcels[r.zone];
  assert.equal(r.x,p.x);assert.equal(r.z,p.z);
  assert.ok(r.radius>0&&r.radius<=p.radius*.63);
  assert.ok(r.height>0&&r.speed>0&&r.phase>=0&&r.phase<1);
 }
 assert.deepEqual(regionParticles([]),[]);
});

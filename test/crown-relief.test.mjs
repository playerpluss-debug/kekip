import test from 'node:test';
import assert from 'node:assert/strict';
import {crownReliefHeight,planCrownLandscape} from '../public/party-lab/crown-world.mjs';
import {crownNodes} from '../public/party-lab/crown-routes.mjs?v=42';

test('inner relief keeps every sampled route and reserved parcel flat',()=>{
 const plan=planCrownLandscape(crownNodes);
 const parcels=[...plan.footprints,...plan.details,...plan.neighborhoods,...plan.gardens];
 for(const p of [...plan.samples,...parcels])assert.equal(crownReliefHeight(p.x,p.z,2,plan.samples,parcels),0);
 for(const [x,z] of [[0,2],[0,-12.1],[0,23],[12,2]])assert.equal(crownReliefHeight(x,z,4,[],[]),0);
});
test('relief is bounded, has positive height outside reservations and blends region amplitudes',()=>{
 const x=25,z=-10;
 const low=crownReliefHeight(x,z,0,[],[]);
 const high=crownReliefHeight(x,z,2,[],[]);
 assert.ok(low>0&&high>low);
 assert.ok(Math.abs(crownReliefHeight(x,z,0,[],[],2,.5)-(low+high)/2)<1e-10);
 assert.equal(crownReliefHeight(x,z,0,[{x:x-3.55,z}],[]),0);
 assert.equal(crownReliefHeight(x,z,0,[],[{x:x-1,z,radius:1}]),0);
 for(let k=0;k<6;k++)for(let i=0;i<100;i++){
  const h=crownReliefHeight(-30+i*.6,18*Math.sin(i),k,[],[]);
  assert.ok(Number.isFinite(h)&&h>=0&&h<=1.65);
 }
});

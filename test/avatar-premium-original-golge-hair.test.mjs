import test from 'node:test';
import assert from 'node:assert/strict';
import {hairSilhouette,ORIGINAL_GOLGE_STYLES} from '../public/party-lab/avatar-original-golge-hair.mjs';
test('two distinct original hairlines with bounded finite sculpt profiles',()=>{
 for(const id of Object.keys(ORIGINAL_GOLGE_STYLES))for(let a=0;a<=Math.PI*2;a+=.04)for(let v=0;v<=1;v+=.05){const p=hairSilhouette(id,a,v);assert.ok(Object.values(p).every(Number.isFinite));assert.ok(p.phi>=0&&p.phi<Math.PI&&p.volume>=0);}
 assert.ok(hairSilhouette('curtainNatural',Math.PI/2,1).phi<hairSilhouette('curtainNatural',Math.PI/3,1).phi);
 assert.ok(hairSilhouette('shortNatural',Math.PI*1.5,1).phi>hairSilhouette('shortNatural',Math.PI/2,1).phi);
});

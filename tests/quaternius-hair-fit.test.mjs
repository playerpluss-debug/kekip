import assert from 'node:assert/strict';
import {interpolateCrownBand,HAIR_CATALOG} from '../public/party-lab/avatar-quaternius-hair.mjs';
const bands=[[0,1,2,3],[1,2,3,4],[2,3,4,5],[3,4,5,6],[4,5,6,7]];
assert.deepEqual(interpolateCrownBand(bands,-1),bands[0]);
assert.deepEqual(interpolateCrownBand(bands,1),bands[4]);
assert.deepEqual(interpolateCrownBand(bands,.25),bands[2]);
assert.deepEqual(interpolateCrownBand(bands,.375),[2.5,3.5,4.5,5.5]);
assert.deepEqual(Object.values(HAIR_CATALOG).map(x=>x.character),['gece','gece','golge']);
console.log('Hair crown interpolation and character catalog verified');

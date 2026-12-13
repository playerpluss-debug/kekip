import test from 'node:test';
import assert from 'node:assert/strict';
import {ORIGINAL_HEADWEAR,profileAt,lowerEdge} from '../public/party-lab/avatar-original-headwear.mjs';
test('four original character-specific designs',()=>{assert.equal(Object.keys(ORIGINAL_HEADWEAR).length,4);for(const p of Object.values(ORIGINAL_HEADWEAR)){assert.ok(p.top>p.base);assert.ok(p.top>1);}});
test('rear cap opening is higher than forehead lip',()=>assert.ok(lowerEdge('neon',Math.PI*1.5)>lowerEdge('neon',Math.PI/2)+.15));
test('crown interpolation is continuous and bounded',()=>{const p=[[0,1],[.5,.8],[1,0]];assert.equal(profileAt(p,.25),.9);assert.equal(profileAt(p,1),0);assert.equal(profileAt(p,-1),1);});

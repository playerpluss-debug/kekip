import test from 'node:test';
import assert from 'node:assert/strict';
import {colorCellAtUV} from '../public/party-lab/arena-world-color.mjs';
test('world puzzle UV maps to the same nine top-down server choice indices',()=>{
 for(let i=0;i<9;i++)assert.equal(colorCellAtUV((i%3+.5)/3,1-(Math.floor(i/3)+.5)/3),i);
 assert.equal(colorCellAtUV(0,1),0);assert.equal(colorCellAtUV(1,0),8);
 assert.equal(colorCellAtUV(-.01,.5),null);assert.equal(colorCellAtUV(.5,1.01),null);assert.equal(colorCellAtUV(NaN,.5),null);
});

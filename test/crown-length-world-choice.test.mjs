import test from 'node:test';
import assert from 'node:assert/strict';
import {lengthChoiceAtUV} from '../public/party-lab/arena-world-length.mjs';
const uv=(x,y)=>lengthChoiceAtUV(x/600,1-y/336);
test('four 3D length choices use the exact canvas rows and exclude headings and gaps',()=>{
 for(let i=0;i<4;i++){
  assert.equal(uv(300,72+i*64+31),i);
  assert.equal(uv(100,72+i*64+1),i);
  assert.equal(uv(500,72+i*64+61),i);
  assert.equal(uv(300,72+i*64+63.5),null);
 }
 for(const [x,y] of [[74,100],[526,100],[300,60],[300,330]])assert.equal(uv(x,y),null);
 assert.equal(lengthChoiceAtUV(NaN,.5),null);
 assert.equal(lengthChoiceAtUV(.5,-.1),null);
});

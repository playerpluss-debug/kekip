import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {GECE_ASSET,validateGeceBytes,clipName} from '../public/party-lab/gece-city-v79.mjs';
import {createCityAvatar30Adapter} from '../public/party-lab/city-avatar-30-adapter.mjs';
import {cityFrameToGece} from '../public/party-lab/gece-city-clock.mjs';
test('actual deployed asset matches GLB contract',()=>{
 const bytes=readFileSync(new URL('../public/party-lab/gece/Gece_V73_Uzak.glb',import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),GECE_ASSET.sha256);
 const json=validateGeceBytes(Uint8Array.from(bytes).buffer);
 assert.equal(json.animations.length,288);
 assert.equal(json.skins[0].joints.length,42);
 assert.ok(json.nodes.some(n=>n.name==='pelvis'));
});
test('actual city adapter clocks map to existing clips',()=>{
 const bytes=readFileSync(new URL('../public/party-lab/gece/Gece_V73_Uzak.glb',import.meta.url));
 const names=new Set(validateGeceBytes(Uint8Array.from(bytes).buffer).animations.map(a=>a.name));
 const dt=1/60;
 for(let d=0;d<8;d++){
  const bridge=createCityAvatar30Adapter();
  const yaw=d*Math.PI/4;
  const sample=options=>{const frame=bridge.advance({dt,...options});assert.ok(frame);const mapped=cityFrameToGece(frame,dt);assert.ok(names.has(clipName(mapped.action,mapped.yaw)));assert.ok(mapped.phase>=0&&mapped.phase<=1);return mapped;};
  for(const run of [false,true])for(let i=0;i<90;i++)sample({dx:Math.sin(yaw)*.7,dy:Math.cos(yaw)*.2,run});
  assert.ok(bridge.jump());
  for(let i=0;i<90;i++)sample({});
  for(let i=0;i<90;i++)sample({seated:true,facing:yaw});
  for(let i=0;i<90;i++)sample({});
  for(let i=0;i<180;i++)sample({activity:'fish',facing:yaw});
 }
});

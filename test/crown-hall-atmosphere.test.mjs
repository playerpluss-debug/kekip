import test from 'node:test';
import assert from 'node:assert/strict';
import {hallAtmosphereProfile,palettes} from '../public/party-lab/kekipoly-stage.mjs';
import {arenaSoundscape,soundscapes} from '../public/party-lab/kekipoly-score.mjs';

test('cue-sensitive halls have no moving decor or particle clock',()=>{
 for(const k of ['reflex','color','length','timing']){
  const p=hallAtmosphereProfile(k);
  assert.equal(p.staticCue,true);
  assert.equal(p.interval,Infinity);
  assert.equal(p.particles,0);
  assert.ok(p.intensity>0);
 }
});
test('movement halls use bounded local atmosphere effects',()=>{
 for(const k of ['luck','glass','balance','ice']){
  const p=hallAtmosphereProfile(k);
  assert.equal(p.staticCue,false);
  assert.ok(p.particles>0&&p.particles<=28);
  assert.ok(p.interval>=50);
  assert.ok(p.range<=32);
  assert.equal(palettes[k].length,3);
 }
});
test('synthesized hall ambience is bounded and timing challenge has no bed',()=>{
 assert.equal(arenaSoundscape(4,3),null);
 assert.deepEqual(arenaSoundscape(0,2),soundscapes[2]);
 assert.deepEqual(arenaSoundscape(9,2),soundscapes[2]);
 for(const kind of [1,2,3,5,6,7,8]){
  const p=arenaSoundscape(kind,3);
  assert.equal(p.length,4);
  assert.ok(p.every(Number.isFinite));
  assert.ok(p[2]<=5&&p[3]<=.04);
 }
});

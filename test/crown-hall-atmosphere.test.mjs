import test from 'node:test';
import assert from 'node:assert/strict';
import {hallAtmosphereProfile,palettes} from '../public/party-lab/kekipoly-stage.mjs';
import {sceneAudio} from '../public/party-lab/kekipoly-score.mjs';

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
test('approved hall ambience matches the selected asset bank',()=>{
 assert.equal(sceneAudio(4,3).air,null);
 assert.equal(sceneAudio(0,2).air,'amb:region:2');
 assert.equal(sceneAudio(9,2).air,'amb:region:2');
 assert.equal(sceneAudio(2,3).air,'amb:color');
 assert.equal(sceneAudio(6,3).air,'amb:glass');
 assert.equal(sceneAudio(7,3).air,'amb:balance');
});

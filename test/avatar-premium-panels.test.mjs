import test from 'node:test';
import assert from 'node:assert/strict';
import {PANEL_LAYOUTS,BACK_PANELS,panelSamples} from '../public/party-lab/avatar-premium-panels.mjs';
test('all collection panels have finite bounded coordinates and raised center',()=>{
 for(const layouts of Object.values(PANEL_LAYOUTS))for(const l of layouts){
  const s=panelSamples(l,16,5);
  assert.equal(s.length,102);
  assert.ok(s.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=-1&&p.x<=1&&p.y>=0&&p.y<=1&&p.lift>0));
  assert.ok(s[0].lift>s.at(-1).lift);
 }
});
test('collection layouts have distinct silhouettes',()=>{
 assert.notDeepEqual(PANEL_LAYOUTS.neon,PANEL_LAYOUTS.moonlight);
 assert.notDeepEqual(PANEL_LAYOUTS.guardian,PANEL_LAYOUTS.street);
});

test('rear panels remain bounded and distinct for all four collections',()=>{
 assert.equal(Object.keys(BACK_PANELS).length,4);
 for(const [id,layouts] of Object.entries(BACK_PANELS)){
  assert.ok(layouts.length>=2,id);
  for(const l of layouts)assert.ok(panelSamples(l).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=-1&&p.x<=1&&p.y>=0&&p.y<=1&&p.lift>0),id);
 }
 assert.equal(new Set(Object.values(BACK_PANELS).map(x=>JSON.stringify(x))).size,4);
});

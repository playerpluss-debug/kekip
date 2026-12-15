import test from 'node:test';
import assert from 'node:assert/strict';
import {biomeSurfaceStyle,applyCrownTerrainSurface} from '../public/party-lab/crown-terrain-surface.mjs';
test('six regional surfaces are distinct and interpolate continuously',()=>{
 const profiles=Array.from({length:6},(_,i)=>biomeSurfaceStyle(i));
 assert.equal(new Set(profiles.map(JSON.stringify)).size,6);
 for(let i=0;i<6;i++){
  const j=(i+1)%6,a=profiles[i],b=profiles[j];
  assert.deepEqual(biomeSurfaceStyle(i,j,0),a);
  assert.ok(biomeSurfaceStyle(i,j,1).every((v,k)=>Math.abs(v-b[k])<1e-10));
  assert.ok(biomeSurfaceStyle(i,j,.5).every((v,k)=>Math.abs(v-(a[k]+b[k])/2)<1e-10));
 }
});
test('surface hook adds interpolated style and material roughness without displacement',()=>{
 const mat=applyCrownTerrainSurface({});
 const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>\n#include <roughnessmap_fragment>'};
 mat.onBeforeCompile(shader);
 assert.match(shader.vertexShader,/attribute vec4 crownTerrainStyle/);
 assert.match(shader.fragmentShader,/roughnessFactor=clamp/);
 assert.match(shader.fragmentShader,/#include <color_fragment>/);
 assert.doesNotMatch(shader.vertexShader,/transformed\s*[+*\-]?=/);
});

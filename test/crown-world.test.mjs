import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
import {planCrownLandscape,createCrownWorld} from '../public/party-lab/crown-world.mjs';
test('six distinct Crown landmarks preserve the continuous route clearance',()=>{const plan=planCrownLandscape(nodes);assert.equal(plan.footprints.length,6);assert.equal(new Set(plan.footprints.map(f=>f.zone)).size,6);for(const f of plan.footprints){assert.ok(plan.samples.every(p=>Math.hypot(p.x-f.x,p.z-f.z)>=f.radius+2.35));assert.ok(Number.isFinite(f.yaw));}for(const f of plan.footprints)for(const other of plan.footprints)if(f!==other)assert.ok(Math.hypot(f.x-other.x,f.z-other.z)>=f.radius+other.radius+.6);});
test('Crown scenery creates bounded finite geometry, animates and disposes',()=>{const scene=new T.Scene(),before=JSON.stringify(nodes),world=createCrownWorld(T,scene,nodes);assert.equal(world.buildings.length,6);assert.equal(world.stats.terrainTriangles,2816);assert.equal(JSON.stringify(nodes),before);world.update(1200);scene.updateMatrixWorld(true);let meshes=0;scene.traverse(o=>{if(o.isMesh){meshes++;assert.ok(o.matrixWorld.elements.every(Number.isFinite));assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});assert.ok(meshes<200);world.dispose();assert.equal(scene.children.length,0);});

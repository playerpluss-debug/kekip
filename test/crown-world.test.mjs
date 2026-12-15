import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
import {planCrownLandscape,createCrownWorld,crownGardenClear} from '../public/party-lab/crown-world.mjs';
test('six distinct Crown landmarks preserve the continuous route clearance',()=>{const plan=planCrownLandscape(nodes);assert.equal(plan.footprints.length,6);assert.equal(new Set(plan.footprints.map(f=>f.zone)).size,6);assert.equal(plan.details.length,12);for(const k of [0,1,2,3,4,5])assert.equal(plan.details.filter(f=>f.zone===k).length,2);const all=[...plan.footprints,...plan.details];for(const f of all){assert.ok(plan.samples.every(p=>Math.hypot(p.x-f.x,p.z-f.z)>=f.radius+2.35));assert.ok(Number.isFinite(f.yaw));}for(const f of all)for(const other of all)if(f!==other)assert.ok(Math.hypot(f.x-other.x,f.z-other.z)>=f.radius+other.radius+.6);});
test('Crown scenery creates bounded finite geometry, animates and disposes',()=>{const scene=new T.Scene(),before=JSON.stringify(nodes),world=createCrownWorld(T,scene,nodes);assert.equal(world.buildings.length,6+world.stats.details.length);assert.equal(world.stats.details.length,12);assert.equal(world.stats.terrainTriangles,2816);assert.equal(JSON.stringify(nodes),before);world.update(1200);scene.updateMatrixWorld(true);let meshes=0;scene.traverse(o=>{if(o.isMesh){meshes++;assert.ok(o.matrixWorld.elements.every(Number.isFinite));assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});assert.ok(meshes<420);assert.ok(world.stats.gardens>=10);assert.ok(world.stats.gardenInstances<800);world.dispose();assert.equal(scene.children.length,0);});

test('inner gardens avoid lake, castle, ceremony plaza, route and all shortcut corridors',()=>{const plan=planCrownLandscape(nodes);assert.ok(plan.gardens.length>=10);for(const p of plan.gardens)assert.ok(crownGardenClear(p.x,p.z,p.radius,nodes,plan.samples));for(const p of plan.gardens)for(const q of plan.gardens)if(p!==q)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>=p.radius+q.radius+.32);});

test('Crown motion is frozen for reduced motion preference',()=>{const scene=new T.Scene(),world=createCrownWorld(T,scene,nodes,{still:true});const portal=world.root.getObjectByName('temple-ruins');const surface=portal.children.find(o=>o.material?.isShaderMaterial);assert.ok(surface);assert.equal(surface.material.uniforms.clock.value,0);world.update(5000);assert.equal(surface.material.uniforms.clock.value,0);world.dispose();});

import {crownEffect} from '../public/party-lab/crown-stage.mjs';
test('visual cues do not replay initial or repeated snapshots; all ten item cues have a palette',()=>{assert.equal(crownEffect(null,{serial:1,itemCue:0}),null);assert.equal(crownEffect({serial:1},{serial:1,itemCue:0}),null);for(let i=0;i<10;i++){const cue=crownEffect({serial:1},{serial:2,itemCue:i,event:''});assert.ok(cue?.color);assert.ok(cue?.kind);}assert.equal(crownEffect({serial:2},{serial:3,event:'♛ Taç alındı · Yeni hedef #8'}).kind,'crown');assert.equal(crownEffect({serial:3},{serial:4,event:'Portal → 12'}).kind,'orbit');});

import {createBoardDice} from '../public/party-lab/arena-world-dice.mjs';
test('royal dice preserve all authoritative faces and do not finish early',()=>{for(const still of [false,true]){const scene=new T.Scene(),d=createBoardDice(T,scene,{still});for(let face=1;face<=6;face++){d.start(face,new T.Vector3());assert.equal(d.update(100),null);for(const t of [300,1150,1860,2240]){assert.equal(d.update(t),null);assert.ok(d.body.position.y>=.82);assert.ok(d.body.quaternion.toArray().every(Number.isFinite))}assert.equal(d.update(2350),face);assert.equal(d.topValue(),face);d.reset();assert.equal(d.root.visible,false)}d.dispose();assert.equal(scene.children.length,0)}});


import {crownNodes,crownRoadLanes,crownRouteBetweenStops,junctions as branchJunctions,primary as branchPrimary,alternates as branchAlternates} from '../public/party-lab/crown-routes.mjs';
test('seven separate Crown roads match all playable stop positions and preserve landscape clearance',()=>{
 assert.equal(crownNodes.length,44);assert.equal(crownRoadLanes().length,7);
 for(const j of branchJunctions){for(const [a,b] of j.main.map((n,i)=>[i?j.main[i-1]:j.fork,n]).concat(j.side.map((n,i)=>[i?j.side[i-1]:j.fork,n]))){const from=crownNodes[a-1],to=crownNodes[b-1];for(const [u,p] of [[0,from],[1,to]]){const q=crownRouteBetweenStops(from,to,u);assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<.001)}}}
 for(const [a,b] of [...branchPrimary,...branchAlternates])for(const u of [0,.5,1]){const q=crownRouteBetweenStops(crownNodes[a-1],crownNodes[b-1],u);assert.ok([q.x,q.y,q.z].every(Number.isFinite))}
 const plan=planCrownLandscape(crownNodes);assert.equal(plan.footprints.length,6);for(const f of [...plan.footprints,...plan.details])assert.ok(plan.samples.every(p=>Math.hypot(p.x-f.x,p.z-f.z)>=f.radius+2.35));
});


test('branched board neighborhood parcels preserve all walking corridors and do not intersect',()=>{
 const plan=planCrownLandscape(crownNodes),lots=plan.neighborhoods;assert.ok(lots.length>=6,JSON.stringify(lots));
 for(const p of lots){assert.ok(crownGardenClear(p.x,p.z,p.radius,crownNodes,plan.samples));for(const q of [...plan.footprints,...plan.details,...lots])if(q!==p)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>=p.radius+q.radius+.52);for(const q of plan.gardens)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>=p.radius+q.radius+.35)}
 const scene=new T.Scene(),world=createCrownWorld(T,scene,crownNodes);assert.equal(world.stats.neighborhoods.length,lots.length);assert.equal(world.stats.terrainTriangles,5632);assert.ok(world.stats.skylineInstances>0&&world.stats.skylineInstances<=60);assert.deepEqual(world.stats.regionalGardens,Array.from({length:6},(_,k)=>plan.gardens.filter(p=>p.zone===k).length));assert.ok(world.stats.gardenInstances<=plan.gardens.length*16);assert.ok(world.stats.animatedSystems>0);world.update(1000);scene.updateMatrixWorld(true);scene.traverse(o=>{if(o.isMesh)assert.ok(o.matrixWorld.elements.every(Number.isFinite))});world.dispose();assert.equal(scene.children.length,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {forkCrownInfo,forkCameraBounds,routeDockLayout} from '../public/party-lab/crown-route-choice.mjs';
import {routePath,crownNodes} from '../public/party-lab/crown-routes.mjs';
test('crown tracker uses real directed routes and distinguishes landing from passing',()=>{
 const f={node:8,paths:{main:routePath(8,3),side:routePath(8,3,true)}};
 const crowns=[f.paths.side[2]];
 const i=forkCrownInfo(f,crowns);
 assert.deepEqual(i.nearest,{node:crowns[0],steps:3});
 assert.deepEqual(i.lanes[1],{node:crowns[0],steps:3,onRoute:true,landing:true});
 assert.equal(i.lanes[0].onRoute,false);
 const passed=forkCrownInfo(f,[f.paths.main[0]]);
 assert.equal(passed.lanes[0].landing,false);assert.equal(passed.lanes[0].onRoute,true);
 assert.equal(forkCrownInfo(f,[]).nearest,null);
});
test('camera fits full route endpoints and real crown at both screen shapes',()=>{
 const points=[crownNodes[7],...routePath(8,6).map(n=>crownNodes[n-1]),crownNodes[28]];
 const wide=forkCameraBounds(points,1.78),portrait=forkCameraBounds(points,.46);
 assert.ok(portrait.distance>wide.distance);
 for(const [fit,aspect] of [[wide,1.78],[portrait,.46]]){
  const span=fit.distance*Math.sin(Math.atan(Math.tan(39*Math.PI/360)*Math.min(1,aspect)*.78));
  assert.ok(points.every(p=>Math.hypot(p.x-fit.x,p.z-fit.z,(p.y??.34)-fit.y)<span));
 }
 assert.equal(forkCameraBounds([]),null);
});

test('route dock keeps both touch cards inside narrow and wide viewports',()=>{
 for(const w of [240,280,320,390,768,1920]){
  const {width,offset}=routeDockLayout(w);
  assert.ok(width>=44);
  assert.ok(w/2-offset-width/2>=8-1e-9);
  assert.ok(w/2+offset+width/2<=w-8+1e-9);
 }
});

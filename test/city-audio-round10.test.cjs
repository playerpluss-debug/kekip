'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../public/party-lab/city-audio-config.js');
require('../public/party-lab/city-audio-routing.js');
const config=globalThis.KEKIPCityAudioConfig;
const audit=require('../docs/city-audio-round10-integration.json');
test('only exact approved clips are present and every clip has a route',()=>{
 assert.equal(audit.approved,67);assert.equal(audit.rejected,198);
 assert.equal(Object.keys(config.assets).length,66);
 assert.deepEqual(Object.keys(config.assets).sort(),[...audit.exactAssets,...audit.packRepresentatives].map(x=>x.id).sort());
 const used=new Set();
 for(const [key,value] of Object.entries(config.routes))for(const id of [value].flat()){
  const a=config.assets[id];assert.ok(a,key);used.add(id);
  assert.equal(a.approved,true);assert.match(a.sha256,/^[a-f0-9]{64}$/);assert.match(a.src,/^\/party-lab\/audio\//);
  assert.ok(a.volume>0&&a.volume<=.65);
 }
 assert.equal(used.size,66);assert.equal(audit.held.length,0);assert.equal(audit.packResolution.H103.representative,'R5-05');assert.equal(audit.packRepresentatives.length,2);
});
test('routing waits for unlock, handles scene/phase and movement without repeat spam',async()=>{
 const calls=[];const engine={has:id=>!!config.assets[id],resume:async()=>true,suspend:async()=>{},dispose:async()=>{},setListener(){},setLayer:async(s,id)=>{calls.push(['layer',s,id]);return true},stopLayer(){},playVariant:async(k,ids)=>{calls.push(['event',k,ids]);return true},getSettings(){return{}},setSettings(){}};
 globalThis.KEKIPCityAudio={create:()=>engine};
 const a=globalThis.KEKIPCityAudioRouting.create(config);
 const snap={scene:'city',phase:'Gündüz',x:0,y:0,t:100,pond:{x:2,y:2}};
 a.refresh(snap);assert.equal(calls.length,0);
 await a.unlock();await Promise.resolve();
 assert.ok(calls.some(x=>x[1]==='music'&&x[2]==='M102'));
 a.refresh({...snap,t:200,phase:'Gece'});await Promise.resolve();
 assert.ok(calls.some(x=>x[1]==='music'&&x[2]==='M113'));
 const m={id:'test',local:true,x:0,y:0,mode:'walk',action:'walk',surface:'stone'};
 a.motion({...m,t:210,phase:.2});a.motion({...m,t:230,phase:.3});a.motion({...m,t:250,phase:.55});await Promise.resolve();
 assert.equal(calls.filter(x=>x[1]==='step.stone.walk').length,1);
 await a.stop();assert.equal(await a.event('fish.cast'),false);
});

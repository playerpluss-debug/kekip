'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create,utf8Size}=require('../public/party-lab/motion-diagnostics-801');
test('diagnostics uses a bounded rolling sample window and calculates p95',()=>{
 const d=create({now:()=>0,limit:16});
 for(let i=1;i<=20;i++)d.sample('frameCostMs',i);
 assert.deepEqual(d.report().metrics.frameCostMs,{n:16,avg:12.5,p95:20,max:20});
 d.sample('frameCostMs',NaN);assert.equal(d.report().metrics.frameCostMs.n,16);
});
test('diagnostics excludes known collision and held-object intervals from stationary input',()=>{
 const d=create({now:()=>0});const i={x:1,y:0};
 d.movement(16,i,0,0);d.movement(16,i,2,0);d.movement(16,i,0,0,{collision:true});d.movement(16,i,0,0,{blocked:true});d.movement(16,{x:0,y:0},0,0);
 assert.deepEqual(d.report().motion,{activeMs:32,stationaryMs:16,stationaryPercent:50});
});
test('diagnostics counts UTF-8 JSON bytes without retaining player content',()=>{
 const d=create({now:()=>0});d.snapshot(10,{name:'PRIVATE TEST',data:'ağ🎮'});d.snapshot(60,{name:'PRIVATE TEST'});
 const r=d.report();assert.equal(utf8Size('ağ🎮'),7);assert.equal(r.metrics.snapshotGapMs.avg,50);assert.equal(r.metrics.snapshotJsonBytes.n,1);assert.ok(!JSON.stringify(r).includes('PRIVATE TEST'));
});
test('diagnostics distinguishes exact input acknowledgement and superseded inputs',()=>{
 const d=create({now:()=>0});d.sent(1,10,true);d.sent(2,20,true);d.ack(2,55);d.ack(1,60);
 assert.equal(d.report().metrics.inputAckMs.avg,35);assert.equal(d.report().counts.supersededInput,1);
});
test('diagnostics does not count hidden/disconnected gaps and resets samples',()=>{
 let now=0;const d=create({now:()=>now});d.snapshot(0,{});d.snapshot(50,{});d.pause();d.snapshot(9000,{});assert.equal(d.report().metrics.snapshotGapMs.n,1);
 d.avatar('gece','attempt');d.avatar('gece','assets',80);d.avatar('gece','ready',100);assert.equal(d.report().avatarLoads.gece.readyMs,100);
 now=100;d.reset();assert.deepEqual(d.report().metrics,{});assert.equal(d.report().motion.stationaryPercent,null);
});

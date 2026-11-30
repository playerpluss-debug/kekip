'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {summarizeArena,readArenaStats}=require('../arena-stats');
test('arena stats keep legacy rows separate and use per-mode attempts',()=>{
 const s=summarizeArena([{result:{complete:true}},{result:{finished:true,modeRounds:[{game:'reflex',kind:'hit',points:100,ms:200},{game:'reflex',kind:'wrong',points:0,ms:20},{game:'target_hunt',hits:8,wrong:1,misses:1,bestCombo:5,points:120},{game:'color_conflict',answers:[{kind:'hit',ms:300},{kind:'miss'}],points:30},{game:'timing',kind:'hit',ms:2000,errorMs:25,points:80}]}},{result:{forfeit:true}}]);
 assert.equal(s.completed,2);assert.equal(s.rewardEligible,1);assert.equal(s.forfeits,1);assert.equal(s.legacy,2);
 const g=id=>s.games.find(m=>m.id===id);
 assert.equal(g('reflex').accuracy,50);assert.equal(g('reflex').averageMs,200);
 assert.equal(g('target_hunt').accuracy,80);assert.equal(g('target_hunt').bestCombo,5);
 assert.equal(g('color_conflict').accuracy,50);assert.equal(g('timing').averageMs,null);assert.equal(g('timing').bestErrorMs,25);
 assert.equal(g('cups').accuracy,null);
});
test('arena stats query scoped to authenticated account',async()=>{
 const s=await readArenaStats({query:async(sql,args)=>{assert.deepEqual(args,['own']);assert.match(sql,/account_id=\$1/);return {rows:[]};}},{id:'own',username:'player'});
 assert.equal(s.scope.recordCount,0);assert.equal(s.games.length,9);assert.deepEqual(s.history,[]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {awardRows,awardStat} from '../public/party-lab/crown-award-rows.mjs';
import {hallActive,toggleHudSlot,liveHudState} from '../public/party-lab/crown-live-hud.mjs';
test('board UI stays hidden for the intro and each of eight game scenes including results',()=>{
 const base={connected:true,you:1,economy:{branching:true,players:[{slot:1}]}};
 for(const key of ['intro','reflex','color','length','timing','luck','glass','balance','ice']){
  const state={...base,[key]:{phase:'results'}};
  assert.equal(hallActive(state),true);
  assert.equal(liveHudState(state),null);
 }
 assert.ok(liveHudState(base));
});
test('duplicate inventory cards are independently selected by slot; slot zero is valid',()=>{
 assert.equal(toggleHudSlot(null,0),0);
 assert.equal(toggleHudSlot(0,1),1);
 assert.equal(toggleHudSlot(1,1),null);
 assert.equal(toggleHudSlot(null,2),2);
});
test('result presentation matches reward and rank by slot and supports unqualified players',()=>{
 const r={awards:[{slot:5,ka:0},{slot:2,ka:40,bonus:'Kalkan'}],ranking:[{slot:2,rank:1,hits:5},{slot:5,rank:2,hits:0}]};
 const rows=awardRows(r);
 assert.deepEqual(rows.map(a=>[a.slot,a.rank,a.ka,awardStat(a.score)]),[[2,1,40,'5 isabet'],[5,2,0,'0 isabet']]);
 assert.equal(rows[0].bonus,'Kalkan');
 assert.equal(awardRows({awards:[{slot:1,ka:0}]})[0].rank,null);
 assert.equal(awardStat(), '');
});
test('glass progress never exceeds eight and finished players show correct number',()=>{
 assert.equal(awardStat({bestRow:-1,falls:0}),'0 / 8 sıra · 0 düşüş');
 assert.equal(awardStat({bestRow:8,falls:2}),'8 / 8 sıra · 2 düşüş');
 assert.equal(awardStat({kills:2,eliminatedMs:null}),'2 rakip · Hayatta');
});

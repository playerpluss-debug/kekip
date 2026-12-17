import test from 'node:test';
import assert from 'node:assert/strict';
import {gameClockState} from '../public/party-lab/crown-game-clock.mjs';
const board={connected:true,phase:'await-roll',turn:1,activeSlot:0,you:0,offlineDeadline:60000};
test('board clock uses the server deadline and never counts below zero',()=>{
 assert.equal(gameClockState(board,1000).remaining,59000);
 assert.equal(gameClockState(board,61000).remaining,0);
 assert.equal(gameClockState({...board,connected:false},1000),null);
 assert.equal(gameClockState({...board,opening:{}},1000),null);
});
test('junction uses the actual server window rather than a fixed countdown',()=>{
 const fork={at:1000,until:21000,paths:{main:[2],side:[4]}};
 const s={...board,phase:'moving',motion:{fork}};
 assert.equal(gameClockState(s,999),null);
 assert.equal(gameClockState(s,12000).remaining,9000);
 assert.equal(gameClockState(s,12000).span,20000);
 assert.equal(gameClockState(s,21000),null);
});
test('mini-game countdown uses the published clock and never leaks timing challenge targets',()=>{
 const s={...board,phase:'minigame-pending'};
 assert.equal(gameClockState({...s,timing:{phase:'active',endsAt:10000,serverTime:0}},1000),null);
 assert.equal(gameClockState({...s,reflex:{phase:'waiting'}},1000),null);
 const luck={id:'g',phase:'choose',turn:1,turnMs:30000,endsAt:30000,serverTime:1000};
 assert.equal(gameClockState({...s,luck},0,2000).remaining,27000);
 assert.equal(gameClockState({...s,luck},0,2000).span,30000);
 assert.equal(gameClockState({...s,luck:{...luck,phase:'results'}},0,2000),null);
});
test('preparation and launch use their own public server timestamp',()=>{
 const intro={round:1,serverTime:1000,expiresAt:91000,launchAt:null};
 assert.equal(gameClockState({...board,intro},0,2000).remaining,88000);
 assert.equal(gameClockState({...board,intro:{...intro,launchAt:4000}},0,1000).remaining,2000);
});
test('automatic stop clock uses the explicit shortened server window, not the old shop timer',()=>{
 const state={...board,phase:'property-action',autoFinishMs:2400,offlineDeadline:3400,economy:{offer:{shop:true}}};
 assert.deepEqual(gameClockState(state,1200),{id:'auto:1',label:'Sıra bitiyor',remaining:2200,span:2400,mode:'normal'});
 assert.equal(gameClockState(state,3500).remaining,0);
});

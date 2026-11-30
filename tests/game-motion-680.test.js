'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),E=require('../public/party-lab/party-engine-600'),M=require('../public/party-lab/party-map-610'),{createRooms}=require('../party-motion-core');
test('game-scoped rooms do not share movement, membership is revalidated, studio map is selected',()=>{
 let now=1000;const membership=new Map([['a','ROOM1'],['b','ROOM1']]),opts={now:()=>now,roomFor:id=>membership.get(id)};
 const arena=createRooms(E,M,opts),studio=createRooms(E,M,{...opts,mapId:'studio'});
 arena.join('a','a','A',null);arena.join('b','b','B',null);studio.join('a2','a','A',null);
 assert.equal(arena.view('a').players.length,2);assert.equal(studio.view('a2').players.length,1);
 assert.equal(studio.view('a2').players[0].x,M.maps[1].spawn[0].x);
 assert.equal(studio.view('a2').objects.find(o=>o.id==='bench').x,580);
 membership.delete('a');now+=50;arena.tick(.05);studio.tick(.05);assert.equal(arena.view('a'),null);assert.equal(studio.view('a2'),null);
});

test('Arena round transition revokes movement without changing game state',()=>{
 let now=1000,phase='lobby';const game={score:42,round:3};const R=createRooms(E,M,{now:()=>now,roomFor:id=>id==='a'&&['lobby','summary'].includes(phase)?'ARENA':null});
 R.join('s','a','A',null);assert.equal(R.input('s',{seq:0,x:1,y:0,run:false}),true);R.tick(.05);assert.equal(R.view('s').players[0].mode,'walk');phase='round';now+=50;R.tick(.05);assert.equal(R.view('s'),null);assert.throws(()=>R.join('s','a','A',null));assert.equal(game.score,42);assert.equal(game.round,3);phase='summary';assert.equal(R.join('s','a','A',null).players.length,1);
});

test('Gecikmeli Cevap scene is available only in non-timed phases and clears on question start',()=>{
 const {phaseAllowed}=require('../public/party-lab/game-motion-policy-683');
 for(const phase of ['lobby','turn_ready','summary'])assert.equal(phaseAllowed('late_answer',phase),true);
 for(const phase of ['prepare','intro','answer','final',undefined])assert.equal(phaseAllowed('late_answer',phase),false);
 let phase='turn_ready',now=1000;const R=createRooms(E,M,{now:()=>now,mapId:'studio',roomFor:id=>id==='a'&&phaseAllowed('late_answer',phase)?'LATE1':null});
 R.join('s','a','A',null);assert.equal(R.view('s').objects.find(o=>o.id==='bench').x,580);
 phase='prepare';now+=50;R.tick(.05);assert.equal(R.view('s'),null);assert.throws(()=>R.join('s','a','A',null));
 phase='answer';assert.throws(()=>R.join('s','a','A',null));phase='summary';assert.equal(R.join('s','a','A',null).players.length,1);
});

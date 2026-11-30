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

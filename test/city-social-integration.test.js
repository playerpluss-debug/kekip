'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createCityRooms}=require('../city-motion-core');
const world=require('../public/party-lab/city-world-1301');
const regions=require('../public/party-lab/city-regions-1601');
const nav=require('../public/party-lab/city-navigation');
const npc=require('../public/party-lab/city-npcs');
const friends=require('../public/party-lab/city-friends');
test('social channels preserve game-center transition and party privacy',()=>{
 let t=0;
 const roomFor=id=>id==='outsider'?'other':'party';
 const rooms=createCityRooms({roomFor,now:()=>t});
 const door=world.objects.find(o=>o.id==='games').entry;
 rooms.join('a','alice','alice','gece',{}, {resume:{account:'alice',key:'party',scope:'party',regions:regions.create(world),...door}});
 rooms.join('b','bobby','bobby');rooms.join('c','outsider','outsider');
 assert.ok(rooms.shop('a','games-enter'));
 assert.equal(rooms.view('a').scene,'game-center-interior');
 assert.deepEqual(rooms.chatAudience('a',8,'nearby').recipients,['a']);
 assert.deepEqual(rooms.chatAudience('a',8,'general').recipients,['a','b']);
 assert.deepEqual(rooms.chatAudience('a',8,'private','b').recipients,['a','b']);
 assert.equal(rooms.chatAudience('a',8,'private','c'),null);
 assert.equal(rooms.chatAudience('a',8,'private','a'),null);
 assert.ok(rooms.emote('a','wave'));
 assert.equal(rooms.view('a').players[0].emote.kind,'wave');
 assert.equal(rooms.emote('a','dance'),false);
 t=2500;rooms.tick(.05);
 assert.equal(rooms.view('a').players[0].emote,undefined);
 assert.ok(rooms.shop('a','exit'));
 assert.equal(rooms.view('a').scene,'city');
});
test('navigation reaches every active map destination using real collision movement',()=>{
 for(const id of ['fishing-shop','shop','games','cafe','cinema','library','townhall','park','pond','harbor','botanical','culture','north-homes','central-homes','southern-homes','neighborhood-court','cafe-terrace','pond-meadow','garden-west','garden-east']){
  const end=nav.destination(world,id),path=end&&nav.route(world,{x:17,y:16},end);
  assert.ok(path,id);
  for(let i=1;i<path.length;i++)assert.ok(nav.clearSegment(world,path[i-1],path[i]),id+' segment '+i);
 }
});
test('NPCs use reachable sites and respect region boundaries',()=>{
 const facade=regions.create(world).facade,actors=npc.list(facade);
 assert.equal(actors.length,1);
 assert.deepEqual(actors[0].site.topics.map(t=>t.id),['welcome','home','social','tips']);
 assert.equal(npc.nearby(facade,{x:12.5,y:28.5}),null);
 assert.equal(npc.nearby(facade,{x:55.5,y:44.5}),null);
 for(const a of actors){assert.ok(world.free(a.x,a.y));assert.equal(npc.nearby(facade,a).id,a.id);}
 assert.deepEqual(npc.list({sceneId:'fish-shop-interior'}),[]);
});
test('friends presence only exposes accepted friends with nonhidden status',()=>{
 const people=[{username:'alice',state:'friend'},{username:'bobby',state:'friend'},{username:'carol',state:'incoming'}];
 const result=friends.mergePeople(people,[{username:'alice',activity:'home'},{username:'bobby',activity:'offline'},{username:'carol',activity:'home'}]);
 assert.deepEqual(result.map(a=>a.online),[true,false,false]);
});

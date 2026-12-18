'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),deeds=require('../public/party-lab/city-house-deeds');
test('deed placement is beside the door, not on its approach centerline',()=>{for(const facing of ['east','south','west','north']){const p=deeds.anchor({free:()=>true},{front:{door:{x:10,y:10},facing}});assert.ok(p);assert.ok(Math.hypot(p.x-10,p.y-10)>1)}});
test('blocked site chooses another side or skips sign',()=>{const parcel={front:{door:{x:10,y:10},facing:'east'}};assert.ok(deeds.anchor({free:(x,y)=>y<10},parcel).y<10);assert.equal(deeds.anchor({free:()=>false},parcel),null)});
test('stale rental snapshot is not displayed',()=>{assert.equal(deeds.fresh(null,1),false);assert.equal(deeds.fresh(100,35099),true);assert.equal(deeds.fresh(100,35100),false)});
test('valid state requires fourteen different houses and server price',()=>{const houses=require('../public/party-lab/city-personal-home').HOUSE_IDS.map(houseId=>({houseId,available:true,isMine:false}));assert.equal(deeds.validState({houses,price:null,balance:0}),true);assert.equal(deeds.validState({houses,price:-1,balance:0}),false);assert.equal(deeds.validState({houses:[...houses.slice(1),houses[1]],price:1,balance:0}),false)});
test('all current map houses have unique walkable rental signs beside accessible doors',()=>{
 const world=require('../public/party-lab/city-world-1301'),homes=require('../public/party-lab/city-personal-home');
 const parcels=world.parcels.filter(p=>p.use==='residential');
 assert.deepEqual(parcels.map(p=>p.buildingId).sort(),[...homes.HOUSE_IDS].sort());
 const signs=world.objects.filter(o=>o.kind==='rentalSign');
 assert.deepEqual(signs.map(o=>o.houseId).sort(),[...homes.HOUSE_IDS].sort());
 const points=new Set();
 for(const p of parcels){
  const a=deeds.anchor(world,p),sign=signs.find(o=>o.houseId===p.buildingId);
  assert.deepEqual(a,{x:sign.x,y:sign.y},p.buildingId);
  const key=String(a.x)+','+String(a.y);
  assert.ok(!points.has(key),'Duplicate rental sign position');points.add(key);
  assert.equal(world.walkClass(a.x,a.y),'none',p.buildingId);
  // Current city design treats the sign as a visual prop, leaving the approach clear.
  assert.ok(world.free(a.x,a.y),'Kiralık tabela yürüyüşü engellememeli');
  assert.ok(world.free(p.front.door.x,p.front.door.y),'Ev kapısı açık kalmalı');
  assert.ok(Math.hypot(a.x-p.front.door.x,a.y-p.front.door.y)>.75,'Tabela kapıyı kapatmamalı');
  assert.match(homes.homeUrl('gece',p.buildingId),new RegExp('house='+p.buildingId+'$'));
 }
});

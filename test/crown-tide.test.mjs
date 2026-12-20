import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/first-light/three-170.mjs';
import {createRace} from '../arena-world-crown.js';
import {boardSubjects,createBoardOcclusion} from '../public/party-lab/arena-world-occlusion.mjs';
import {contactEvents,landingHit,landingLabel} from '../public/party-lab/crown-contact-fx.mjs';
import {portalExit,routeForecast,forkCrownInfo} from '../public/party-lab/crown-route-choice.mjs';
import {hallAction} from '../public/party-lab/crown-hall-action.mjs';
import {routePath,skyways} from '../public/party-lab/crown-routes.mjs';

function fixture(){
 const seats=[0,1].map(slot=>({slot,id:String(slot),node:1}));
 const race=createRace(seats,10,min=>min,65,{branching:true,stockRandom:min=>min});
 function equip(slot,node,item,args={}){
  const seat=seats[slot];seat.node=node;race.arrive(seat,[node]);
  assert.ok(race.purchase(seat,{action:'shop',item}));race.reset();
  seat.node=5;assert.ok(race.use(seat,{action:'use',item,...args}));race.reset();
 }
 return {seats,race,equip};
}
test('shield on a mine followed by real terrain damage never reads as a full block',()=>{
 const {race,seats:[p],equip}=fixture();
 equip(0,20,4);equip(1,36,11,{offset:1});
 race.roll(p,()=>1);
 const economy=race.snapshot(),old=economy.players[0];
 const prediction=routeForecast({you:0,round:1,economy},{node:5},[6]);
 p.node=6;race.arrive(p,[6]);
 const {arrival,players}=race.snapshot();
 const hit=landingHit(old,players[0],arrival);
 assert.equal(prediction.damage,8);assert.equal(prediction.spent,true);
 assert.equal(hit.damage,prediction.damage);assert.equal(hit.blocked,false);
 assert.match(landingLabel(hit)[0],/−8 CAN/);
 assert.deepEqual(contactEvents(null,0,{slot:0,...hit},100).map(e=>[e.kind,e.node]),[['guard',6],['hazard',6]]);
});
test('trap loss uses only the trap receipt, even on a separate loss tile',()=>{
 const {race,seats:[p],equip}=fixture();equip(1,5,8,{offset:1});
 p.node=5;race.roll(p,()=>1);const old=race.snapshot().players[0];
 p.node=6;race.arrive(p,[6]);const {arrival,players}=race.snapshot();
 const hit=landingHit(old,players[0],arrival);
 assert.equal(hit.loss,5);assert.equal(hit.cashLoss,8);assert.equal(hit.damage,20);
 assert.deepEqual(contactEvents(null,0,{slot:0,...hit},100).map(e=>e.kind),['trap','hazard']);
});
test('all 44 exits agree with the server and the crown at portal exit is reachable',()=>{
 for(let node=1;node<=44;node++){
  const {race,seats:[p]}=fixture();p.node=node;race.arrive(p,[node]);
  assert.equal(portalExit(node,race.snapshot().tiles),p.node);
 }
 const {tiles}=fixture().race.snapshot();
 const f={node:8,paths:{main:routePath(8,1),side:routePath(8,1,true)}};
 assert.equal(forkCrownInfo(f,[23],tiles).lanes[1].portal,true);
 assert.equal(forkCrownInfo(f,[24],tiles).lanes[1].steps,2);
});
test('only a complete contract promises KA and earlier crossings spend shields',()=>{
 const s={economy:fixture().race.snapshot(),round:1,you:0};
 assert.equal(routeForecast(s,{node:8},[9]).reward,0);
 assert.equal(routeForecast(s,{node:8},[9,10,11]).reward,2);
 Object.assign(s.economy.players[0],{shield:true,hp:8});
 s.motion={from:6,path:[1,2,3,6]};
 const result=routeForecast(s,{node:1,index:1},[2,3,6]);
 assert.equal(result.spent,true);assert.equal(result.lethal,true);assert.equal(result.reward,0);
});
test('eleven crossing forecasts match authoritative damage and gate payouts',()=>{
 for(const [node,crossing] of skyways){
  const {race,seats:[p]}=fixture();p.node=node;race.roll(p,()=>1);
  const s={economy:race.snapshot(),you:0,round:1};
  const prediction=routeForecast(s,{node,crossing},[crossing.to]);
  p.node=crossing.to;race.arrive(p,[p.node]);
  assert.equal(100-race.snapshot().players[0].hp,prediction.damage);
  assert.equal(prediction.reward,[5,13].includes(node)?2:0);
 }
});
test('spectator and combat target have separate occlusion rays, buildings behind remain opaque',()=>{
 const pawns=[0,1,2].map(i=>{const p=new T.Group();p.position.x=i*6;return p});
 const camera=new T.PerspectiveCamera();camera.position.set(0,1,10);
 const network={stats:{you:0,visual:{followSlot:1},cardCue:{start:0,slot:1,target:2}},getPawn:i=>pawns[i]};
 const manager=createBoardOcclusion(T),opacity=[1,1,1];
 for(const [i,x] of [3,6,10].entries())manager.add({bounds:new T.Box3(new T.Vector3(x-.4,0,4.8),new T.Vector3(x+.4,3,5.2)),enabled:()=>true,setOpacity:a=>opacity[i]=a});
 manager.update(camera,boardSubjects(network,800),.2);
 assert.ok(opacity[0]<.4&&opacity[1]<.4);assert.equal(opacity[2],1);
 manager.update(camera,boardSubjects(network,2000),1);
 assert.ok(opacity[1]<.4);
 manager.update(camera,boardSubjects(network,2800),1);
 assert.ok(opacity[0]<.4);assert.equal(opacity[1],1);manager.dispose();
});
test('eight halls use finite, distinct bounded responses and release the instance buffer',()=>{
 const signatures=new Set();
 for(const [i,kind] of ['reflex','color','length','timing','luck','glass','balance','ice'].entries()){
  const scene=new T.Scene(),p=new T.Group(),fx=hallAction(T,scene,kind);
  fx.begin();
  for(let slot=0;slot<8;slot++)fx.contact(slot,p,.64,i<4?new T.Vector3(0,3,-5):null,'safe');
  fx.draw();const shards=scene.children[0];
  assert.equal(shards.count,96);assert.ok(shards.instanceMatrix.array.every(Number.isFinite));
  signatures.add(shards.instanceMatrix.array.slice(0,32).join(','));
  fx.dispose();assert.equal(scene.children.length,0);
 }
 assert.equal(signatures.size,8);
});

test('projectile trails terminate at contact, cannot leak between casts and respect reduced motion',async()=>{
 const {workshop}=await import('../public/party-lab/crown-workshop.mjs');
 for(const still of [true,false]){
  const root=new T.Group(),a=new T.Group(),b=new T.Group();
  b.position.set(8,.3,2);
  const props=workshop(T,root,[{x:2,y:1,z:3}],still);
  const trail=root.children.find(o=>o.isInstancedMesh);
  for(const id of [2,8,10,11,13]){
   const cue={id,slot:0,target:1};
   const cast=u=>props.cast(cue,u,a,{getPawn:()=>b},{economy:{traps:[{slot:0,kind:id,node:1}]}});
   cast(.24);assert.equal(trail.visible,false);
   cast(.49);assert.equal(trail.visible,!still);
   assert.ok(trail.count<=14&&trail.instanceMatrix.array.every(Number.isFinite));
   cast(.62);assert.equal(trail.visible,false);
   props.cast(null,0,null);assert.equal(trail.visible,false);
  }
  props.dispose();props.paint.dispose();assert.equal(trail.parent,null);
 }
});

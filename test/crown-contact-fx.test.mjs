import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/first-light/three-170.mjs';
import {hitDelta,hitKind,contactTime,contactEvents,createContactFx,FX_BUDGET} from '../public/party-lab/crown-contact-fx.mjs';
import {cardPerformance,cardLocalProgress,stunts} from '../public/party-lab/crown-stunts.mjs';
const player={hp:100,cash:50,shield:false,protected:false,ice:false};
test('shield, shield break, frost, coins, teleport and rebirth are distinguished by authoritative deltas',()=>{
 const d=(id,changes,old={},origin=4,dest=4)=>hitDelta({...player,...old},{...player,...changes},id,origin,dest);
 assert.equal(hitKind(10,d(10,{hp:68})), 'blast');
 assert.equal(hitKind(10,d(10,{}, {shield:true})), 'guard');
 assert.equal(hitKind(13,d(13,{hp:86},{shield:true})), 'break');
 assert.equal(hitKind(13,d(13,{hp:86})), 'pulse');
 assert.equal(hitKind(14,d(14,{hp:80})), 'pulse');
 assert.equal(hitKind(2,d(2,{ice:true})), 'frost');
 assert.equal(hitKind(5,d(5,{cash:28})), 'coins');
 assert.equal(hitKind(3,d(3,{}, {},4,12)), 'portal');
 assert.equal(hitKind(5,d(5,{}, {cash:50})), null);
 assert.equal(hitKind(10,d(10,{protected:true,cash:41},{hp:11},6,1)), 'reborn');
 assert.equal(d(10,{protected:true},{hp:11}).damage,11);
 assert.equal(d(13,{hp:86},{shield:true}).blocked,false);
 assert.equal(hitKind(2,d(2,{}, {shield:true})), 'guard');
});
test('primary and secondary impact beats align with the animation clock and do not reveal future contacts',()=>{
 const hurt={damage:16};
 const cue={id:16,slot:0,target:1,impacts:{1:hurt,2:{damage:8}}};
 assert.equal(contactTime(16),1364);
 assert.ok(Math.abs(cardLocalProgress(16,contactTime(16,true),true)-.62)<1e-8);
 assert.equal(contactEvents(cue,1363).length,0);
 assert.deepEqual(contactEvents(cue,1450).map(e=>e.slot),[1]);
 assert.deepEqual(contactEvents(cue,1750).map(e=>e.slot),[1,2]);
 assert.equal(contactEvents(cue,2600).length,0);
 const reduced=contactEvents(cue,1750,null,0,true);
 assert.ok(reduced.every(e=>e.age===.45));
});
test('heal, guard and portal have no fake damage and use separate origin effects',()=>{
 assert.deepEqual(contactEvents({id:12,slot:0,heal:35},1450).map(e=>e.kind),['heal']);
 assert.deepEqual(contactEvents({id:17,slot:0,heal:10},1450).map(e=>e.kind),['heal','guard']);
 const swap={id:3,slot:0,target:1,origins:{0:4,1:9},impacts:{1:{swapped:true,origin:9}}};
 assert.deepEqual(contactEvents(swap,1450).map(e=>e.kind),['portal','portal']);
 assert.equal(contactEvents({id:3,slot:0,target:1,impacts:{1:{blocked:true}}},1450).length,1);
 assert.equal(contactEvents(null,0,{slot:2,damage:26},50)[0].kind,'trap');
});
test('instanced contact FX are bounded, finite, reset when hidden, and dispose all owned meshes',()=>{
 const scene=new T.Group(),nodes=Array.from({length:8},(_,i)=>new T.Vector3(i,0,0));
 const pawns=Array.from({length:8},(_,i)=>({position:new T.Vector3(i*2,0,0)})),network={getPawn:i=>pawns[i]};
 const fx=createContactFx(T,scene,nodes,false);
 const cue={id:14,start:0,slot:0,impacts:Object.fromEntries(pawns.slice(1).map((p,i)=>[i+1,{damage:20}]))};
 fx.frame(1620,network,{cardCue:cue},true);
 assert.equal(scene.children.length,4);
 const caps=Object.values(FX_BUDGET);
 for(const [i,m] of scene.children.entries()){
  assert.ok(m.count<=caps[i]);assert.ok(m.instanceMatrix.array.every(Number.isFinite));
 }
 assert.ok(scene.children.some(m=>m.count>0));
 fx.frame(1720,network,{cardCue:cue},false);
 assert.ok(scene.children.every(m=>!m.visible&&m.count===0));
 fx.dispose();assert.equal(scene.children.length,0);
});
test('shield breaking and area attacks have different additive reactions and restored bones',()=>{
 assert.equal(cardPerformance(13,.8,true,{broken:true,damage:14}).clip,'shieldBreak');
 assert.equal(cardPerformance(14,.8,true,{damage:20}).clip,'shockHit');
 assert.equal(cardPerformance(13,.5,true,{broken:true,damage:14}),null);
 const root=new T.Group(),bone=new T.Bone();bone.name='spine';root.add(bone);
 const layer=stunts(T,root),q=bone.quaternion.toArray();
 layer.sample({clip:'trapStagger',progress:.5});
 assert.notDeepEqual(bone.quaternion.toArray(),q);layer.restore();assert.deepEqual(bone.quaternion.toArray(),q);
});

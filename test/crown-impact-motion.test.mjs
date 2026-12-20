import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/first-light/three-170.mjs';
import {impactMotion,impactDirection,cardImpactMotion,landingImpactKind,landingImpactMotion,impactSound} from '../public/party-lab/crown-impact-motion.mjs';
import {contactTime,contactEvents,hitDelta} from '../public/party-lab/crown-contact-fx.mjs';
import {stunts} from '../public/party-lab/crown-stunts.mjs';
const kinds=['guard','break','frost','portal','coins','blast','pulse','kick','crossing','hazard','trap','reborn'];
test('all contact profiles are bounded, separate, and return to neutral before leaving the timeline',()=>{
 const signatures=new Set(),dir={x:3,z:4};
 for(const kind of kinds){
  assert.equal(impactMotion(kind,-141),null);
  const zero=impactMotion(kind,0,{damage:32,direction:dir});
  assert.equal(zero.recoil,0);assert.equal(zero.lift,0);
  const last=impactMotion(kind,zero.duration-1,{damage:32,direction:dir});
  assert.ok(last.recoil<.01&&Math.abs(last.pitch)<.01&&last.lift<.01);
  assert.equal(last.stage,'recover');assert.equal(impactMotion(kind,zero.duration),null);
  signatures.add(JSON.stringify(impactMotion(kind,zero.duration*.33,{damage:32,direction:dir})));
  for(let t=0;t<zero.duration;t+=9){
   const pose=impactMotion(kind,t,{damage:100,direction:dir});
   assert.ok(pose.progress>=0&&pose.progress<=1);assert.ok(pose.recoil>=0&&pose.recoil<=.6);
   assert.ok(pose.lift>=0&&pose.lift<=1.3);assert.ok(Math.abs(pose.pitch)<=2*Math.PI);
   assert.ok(Math.abs(Math.hypot(pose.recoilX,pose.recoilZ)-pose.recoil)<1e-8);
  }
 }
 assert.equal(signatures.size,kinds.length);
 assert.equal(impactMotion('invalid',5),null);
 assert.equal(impactMotion('blast',NaN),null);
});
test('genuine impact and collateral reaction start at the same beat as FX; no hit before contact',()=>{
 const cue={id:16,slot:0,target:1,impacts:{1:{damage:16},2:{damage:8},3:{damage:0}}};
 assert.equal(cardImpactMotion(cue,1,contactTime(16)-1),null);
 assert.equal(cardImpactMotion(cue,2,contactTime(16,true)-1),null);
 assert.deepEqual(contactEvents(cue,1450).map(x=>x.slot),[1]);
 assert.equal(cardImpactMotion(cue,1,1450).clip,'roll');
 assert.equal(cardImpactMotion(cue,2,1750).clip,'trapStagger');
 assert.equal(cardImpactMotion(cue,3,1750),null);
 assert.equal(cardImpactMotion(cue,1,2600),null);
 const guard=cardImpactMotion({id:10,target:2,impacts:{2:{blocked:true,damage:0}}},2,1270);
 assert.equal(guard.stage,'brace');assert.equal(guard.recoil,0);assert.equal(guard.lift,0);
});
test('actual hit deltas select shield, frost, blast, rebirth and no-effect motion',()=>{
 const old={hp:100,cash:60,shield:false};
 const cases=[[10,{hp:68},'blast'],[2,{ice:true},'frost'],[5,{cash:38},'coins'],[10,{protected:true},'reborn'],[10,{},null]];
 for(const [id,delta,expected] of cases){
  const hit=hitDelta(old,{...old,...delta},id,1,2);
  const pose=cardImpactMotion({id,target:1,impacts:{1:hit}},1,1470);
  assert.equal(pose?.kind??null,expected);
 }
 const landing={damage:20,contacts:[{kind:'snare',damage:12},{kind:'hazard',damage:8}]};
 assert.equal(landingImpactKind(landing),'hazard');
 assert.equal(landingImpactKind({...landing,reborn:true}),'reborn');
 assert.equal(landingImpactKind({blocked:true,damage:0}),'guard');
 assert.equal(landingImpactMotion(landing,800),null);
});
test('direction is normalized, offsets never modify authoritative input points, and impact layers restore actual bone quaternions',()=>{
 const from={x:5,z:2},to={x:8,z:6},before=structuredClone([from,to]);
 const direction=impactDirection(from,to);assert.deepEqual(direction,{x:.6,z:.8});
 assert.deepEqual([from,to],before);assert.equal(impactDirection(from,from),null);
 const root=new T.Group(),names=['hip_L','hip_R','knee_L','knee_R','spine','chest','neck','shoulder_L','shoulder_R','elbow_L','elbow_R'];
 const bones=names.map(name=>{const b=new T.Bone();b.name=name;b.rotateY(.13);root.add(b);return b;});
 const layer=stunts(T,root),rest=bones.map(b=>b.quaternion.toArray());
 for(const kind of kinds){
  const pose=impactMotion(kind,250,{damage:20,direction});
  layer.sample(pose);assert.ok(bones.some((b,i)=>b.quaternion.toArray().some((n,j)=>n!==rest[i][j])));
  assert.ok(bones.every(b=>b.quaternion.toArray().every(Number.isFinite)));
  layer.restore();assert.deepEqual(bones.map(b=>b.quaternion.toArray()),rest);
 }
});
test('audio selects one verified contact and gives real damage priority over a blocked area hit',()=>{
 assert.equal(impactSound(['guard','pulse']),'impactPulse');
 assert.equal(impactSound(['kick'],{secondary:true}),'ricochet');
 assert.equal(impactSound(['guard']),'deflect');assert.equal(impactSound(['reborn','blast']),'recover');
 assert.equal(impactSound(['break','blast']),'shatter');assert.equal(impactSound([]),null);
});

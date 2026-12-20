import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/first-light/three-170.mjs';
import {cardPerformance,cardLocalProgress,cardTravel,celebrationPose,stunts} from '../public/party-lab/crown-stunts.mjs';
import {combatPairFrame} from '../public/party-lab/crown-camera.mjs';

test('each card has an authored performance or dedicated kick; rig layers restore exactly',()=>{
 const root=new T.Group(),bones=[];
 for(const name of ['spine','chest','neck','shoulder_L','shoulder_R','elbow_L','elbow_R','hip_L','hip_R','knee_L','knee_R']){
  const bone=new T.Bone();bone.name=name;bone.rotation.set(.04,.02,-.03);root.add(bone);bones.push(bone);
 }
 const initial=bones.map(b=>b.quaternion.toArray()),layer=stunts(T,root),signatures=new Set();
 for(let id=0;id<18;id++){
  assert.equal(cardPerformance(id,0),null);assert.equal(cardPerformance(id,1),null);
  const pose=cardPerformance(id,.42);
  if(id===16){assert.equal(pose,null);continue}
  assert.ok(pose?.clip);signatures.add(pose.clip);
  layer.sample(pose);
  assert.ok(bones.some((b,i)=>b.quaternion.toArray().some((v,j)=>Math.abs(v-initial[i][j])>1e-5)));
  assert.ok(bones.every(b=>Number.isFinite(b.quaternion.length())&&Math.abs(b.quaternion.length()-1)<1e-6));
  layer.restore();assert.deepEqual(bones.map(b=>b.quaternion.toArray()),initial);
 }
 assert.ok(signatures.size>=13);
});
test('recipient responses distinguish guard, actual damage and non-damaging status',()=>{
 assert.equal(cardPerformance(10,.5,true,{damage:32}),null);
 assert.equal(cardPerformance(10,.8,true,{damage:32}).clip,'flinch');
 assert.equal(cardPerformance(10,.8,true,{blocked:true}).clip,'guard');
 assert.equal(cardPerformance(2,.8,true,{}).clip,'shiver');
 assert.equal(cardPerformance(3,.8,true,{}).clip,'surprise');
 assert.equal(cardPerformance(5,.8,true,{}).clip,'surprise');
 assert.equal(cardPerformance(16,.8,true,{damage:16}).clip,'roll');
 assert.equal(cardPerformance(10,.8,true,{}),null);
 assert.equal(celebrationPose(.4,true).clip,'triumph');
 assert.equal(celebrationPose(.4,false).clip,'setback');
});
test('teleport and defeat wait for contact, knockback ends at exact authoritative stop',()=>{
 for(const id of [3,15]){assert.equal(cardTravel(id,.619),0);assert.equal(cardTravel(id,.62),1)}
 assert.equal(cardTravel(10,.6,{reborn:true}),0);assert.equal(cardTravel(10,.62,{reborn:true}),1);
 assert.equal(cardTravel(16,cardLocalProgress(16,1363)),0);
 assert.ok(cardTravel(16,cardLocalProgress(16,1450))>0);
 assert.equal(cardTravel(16,cardLocalProgress(16,1450,true)),0);
 assert.ok(cardTravel(16,cardLocalProgress(16,1750,true))>0);
 assert.equal(cardTravel(16,1),1);
});
test('combat camera stays finite, on the same side and bounded for portrait and wide screens',()=>{
 for(const aspect of [.38,.62,1,1.6,2.4])for(const span of [1,6,12,50])for(const progress of [0,.2,.62,.85,1]){
  const f=combatPairFrame({dx:span,dz:1,viewX:2,viewZ:3,aspect,progress,distance:16});
  assert.ok(f);assert.ok(Math.abs(Math.hypot(f.nx,f.nz)-1)<1e-9);
  assert.ok(f.nx*2+f.nz*3>0);assert.ok(f.distance>=16&&f.distance<=40);
  assert.ok(f.mix>=0&&f.mix<=1);
  if(span===50)assert.ok(f.distance<=30);
 }
});

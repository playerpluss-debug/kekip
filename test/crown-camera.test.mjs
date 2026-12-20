import test from 'node:test';
import assert from 'node:assert/strict';
import {boardCameraFrame,cameraEase,boardEventShot,cardBodyPose,inspectionGlide} from '../public/party-lab/crown-camera.mjs';
test('responsive turn camera gives close dice shots and readable junctions',()=>{
 for(const aspect of [.38,.46,.56,1,1.33,1.77,2.4]){
  const phases=['idle','roll','walk','arrival','fork'];
  const frames=Object.fromEntries(phases.map(phase=>[phase,boardCameraFrame({aspect,fov:39,phase})]));
  for(const f of Object.values(frames)){
   assert.ok(Object.values(f).every(Number.isFinite));
   assert.ok(f.distance>=9&&f.distance<=40);
   assert.ok(f.elevation>0&&f.elevation<1);
   assert.ok(f.targetY>0);
  }
  assert.ok(frames.roll.distance<frames.walk.distance);
  assert.ok(frames.fork.distance>frames.walk.distance);
  const width=frames.fork.distance*2*Math.tan(39*Math.PI/360)*aspect;
  assert.ok(width>=8-1e-9);
 }
});
test('smooth camera interpolation is bounded, frame-rate aware and reduced-motion safe',()=>{
 assert.equal(cameraEase(0),0);
 assert.ok(cameraEase(.016)>0&&cameraEase(.016)<cameraEase(.033));
 assert.equal(cameraEase(10),cameraEase(.1));
 assert.equal(cameraEase(-1),0);
 assert.equal(cameraEase(NaN),0);
 assert.equal(cameraEase(.016,true),1);
 const one=cameraEase(.032),two=cameraEase(.016);
 assert.ok(Math.abs(one-(1-(1-two)**2))<1e-12);
});

test('card and crown shots use bounded windows and frame nearby recipients without chasing remote seats',()=>{
 for(const kind of ['card','crown']){
  const duration=kind==='card'?2200:1800;
  assert.equal(boardEventShot({kind,elapsed:-1}),null);
  assert.equal(boardEventShot({kind,elapsed:duration}),null);
  assert.equal(boardEventShot({kind,elapsed:0}).weight,0);
  assert.ok(boardEventShot({kind,elapsed:duration-1}).weight<.01);
  for(const aspect of [.4,.6,1,1.77,2.4])for(const distance of [0,2,7,8,90]){
   const shot=boardEventShot({kind,elapsed:duration*.5,aspect,distance});
   assert.equal(shot.weight,1);assert.equal(shot.together,kind==='card'&&distance>0&&distance<=7);
   assert.ok(shot.distance>=9&&shot.distance<=46);
   assert.ok(shot.mix>=0&&shot.mix<=.42);
  }
 }
});
test('all eighteen visual card poses are bounded and recipient reaction starts after the caster',()=>{
 const signatures=new Set();
 for(let id=0;id<18;id++){
  assert.equal(cardBodyPose(id,0),null);assert.equal(cardBodyPose(id,1),null);
  assert.equal(cardBodyPose(id,.2,true),null);
  signatures.add(JSON.stringify(cardBodyPose(id,.5)));
  for(const recipient of [false,true])for(const blocked of [false,true])for(let j=1;j<100;j++){
   const p=cardBodyPose(id,j/100,recipient,blocked);
   if(!p)continue;
   assert.ok(p.lift>=0&&p.lift<=.34);
   assert.ok(Math.abs(p.lean)<=.15&&Math.abs(p.pitch)<=.17);
   assert.ok(Object.values(p).every(Number.isFinite));
  }
 }
 assert.equal(signatures.size,18);
 assert.equal(cardBodyPose(18,.5),null);
});

test('manual focus glides are bounded, monotonic and reduced-motion safe',()=>{
 for(const distance of [0,1,12,60,120,Infinity,NaN]){
  const initial=inspectionGlide(0,distance);
  assert.equal(initial.weight,0);assert.ok(initial.duration>=280&&initial.duration<=520);
  let last=0;
  for(let t=0;t<=600;t+=10){const f=inspectionGlide(t,distance);assert.ok(f.weight>=last&&f.weight<=1);last=f.weight;}
  assert.equal(inspectionGlide(initial.duration/2,distance).weight,.5);
  assert.equal(inspectionGlide(600,distance).done,true);
  assert.deepEqual(inspectionGlide(0,distance,true),{duration:0,weight:1,done:true});
 }
});

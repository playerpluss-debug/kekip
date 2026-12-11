'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
test('idle is deterministic, finite and keeps leg and root positions fixed',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');
 for(let i=0;i<1000;i++){const p=m.idlePose(i*.016);assert.deepEqual(p,m.idlePose(i*.016));assert.deepEqual(p.root,[0,0,0]);assert.equal(Object.keys(p.joints).length,18);for(const [k,a] of Object.entries(p.joints)){assert.ok(a.every(Number.isFinite));if(/hip|knee|foot/.test(k))assert.deepEqual(a,[0,0,0]);}}
});
test('transition is continuous and rejects unsupported motions',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');const c=m.createMotionController();const before=c.pose;c.setMode('idle');assert.deepEqual(c.update(0),before);for(let i=0;i<30;i++)c.update(1/60);assert.deepEqual(c.pose,m.idlePose(c.time));const moving=c.pose;c.setMode('neutral');assert.deepEqual(c.update(0),moving);for(let i=0;i<30;i++)c.update(1/60);assert.deepEqual(c.pose,m.neutralPose());assert.throws(()=>c.setMode('unknown'),RangeError);
});

test('walk has double support, bounded joint angles and deterministic targets',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');let double=0;
 for(let i=0;i<1000;i++){const p=m.walkPose(i*m.WALK.cycle/1000);assert.deepEqual(p,m.walkPose(i*m.WALK.cycle/1000));assert.ok(p.contacts.left.planted||p.contacts.right.planted);if(p.contacts.left.planted&&p.contacts.right.planted)double++;for(const a of Object.values(p.joints))assert.ok(a.every(Number.isFinite));for(const side of ['left','right']){const h=p.joints[side+'_hip'][0],k=p.joints[side+'_knee'][0],f=p.contacts[side];const y=m.WALK.upper*Math.cos(h)+m.WALK.lower*Math.cos(h+k)+m.WALK.ankleZ*Math.sin(h+k);const z=-m.WALK.upper*Math.sin(h)-m.WALK.lower*Math.sin(h+k)+m.WALK.ankleZ*Math.cos(h+k);assert.ok(Math.abs(y-(m.WALK.upper+m.WALK.lower+p.root[1]-f.lift))<1e-5);assert.ok(Math.abs(z-f.z-m.WALK.ankleZ)<1e-5);}}
 assert.ok(double>0);
 const c=m.createMotionController();c.setMode('walk');for(let i=0;i<60;i++)c.update(1/60);assert.deepEqual(c.pose,m.walkPose(c.gaitPhase*m.WALK.cycle));
});

test('run has flight without double support and remains deterministic',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');let flight=0;
 for(let i=0;i<1000;i++){const p=m.runPose(i*m.RUN.cycle/1000);assert.deepEqual(p,m.runPose(i*m.RUN.cycle/1000));assert.ok(!(p.contacts.left.planted&&p.contacts.right.planted));if(!p.contacts.left.planted&&!p.contacts.right.planted)flight++;for(const side of ['left','right']){const h=p.joints[side+'_hip'][0],k=p.joints[side+'_knee'][0],f=p.contacts[side];const y=m.WALK.upper*Math.cos(h)+m.WALK.lower*Math.cos(h+k)+m.WALK.ankleZ*Math.sin(h+k);const z=-m.WALK.upper*Math.sin(h)-m.WALK.lower*Math.sin(h+k)+m.WALK.ankleZ*Math.cos(h+k);assert.ok(Math.abs(y-(m.WALK.upper+m.WALK.lower+p.root[1]-f.lift))<1e-5);assert.ok(Math.abs(z-f.z-m.WALK.ankleZ)<1e-5);}}
 assert.ok(flight>0);const c=m.createMotionController();c.setMode('walk');c.update(.1);const before=c.pose;c.setMode('run');assert.deepEqual(c.update(0),before);for(let i=0;i<60;i++)c.update(1/60);assert.deepEqual(c.pose,m.runPose(c.gaitPhase*m.RUN.cycle));
});

test('jump is one-shot, has preparation, flight and landing, resumes every locomotion mode',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');
 for(const mode of ['idle','walk','run']){
  const c=m.createMotionController();c.setMode(mode);for(let i=0;i<60;i++)c.update(1/60);
  const before=c.pose;assert.equal(c.jump(),true);assert.equal(c.jump(),false);assert.deepEqual(c.update(0),before);
  let peak=0,air=false,landing=false;
  for(let i=0;i<120;i++){const p=c.update(1/120);peak=Math.max(peak,p.root[1]);if(p.phase==='air'){air=true;assert.equal(p.contacts.left.planted,false);assert.equal(p.contacts.right.planted,false);}if(p.phase==='land'){landing=true;assert.equal(p.contacts.left.planted,true);}}
  for(let i=0;i<60;i++)c.update(1/60);assert.equal(c.action,null);assert.equal(c.mode,mode);assert.ok(air&&landing&&peak>.39);assert.equal(c.jump(),true);c.cancelAction();assert.equal(c.action,null);
 }
 for(let i=0;i<=1020;i++){const p=m.jumpPose(i/1000,'run');for(const a of Object.values(p.joints))assert.ok(a.every(Number.isFinite));assert.ok(p.root.every(Number.isFinite));}
});

test('eight directions normalize diagonal speed and preserve last heading on stop',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');const directions=new Set();
 for(const x of [-1,0,1])for(const z of [-1,0,1])if(x||z){
  const p=m.movementInput(x,z);directions.add(Math.round((p.yaw+2*Math.PI)%(2*Math.PI)/(Math.PI/4))%8);
  assert.ok(Math.abs(Math.hypot(p.x,p.z)-2.45)<1e-10);
  assert.equal(p.mode,'walk');assert.equal(m.movementInput(x,z,true).speed,4.2);
 }
 assert.equal(directions.size,8);assert.equal(m.movementInput(0,0,false,1.2).yaw,1.2);
 assert.equal(m.movementInput(NaN,Infinity).speed,0);
});
test('rotation takes shortest route and shared controller resumes movement after jump',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');
 assert.ok(m.advanceYaw(Math.PI-.05,-Math.PI+.05,.01)>Math.PI-.05);
 const c=m.createAvatarController();c.move(1,1,true);const p=c.update(.016);assert.equal(p.mode,'run');assert.ok(p.yaw>0&&p.yaw<Math.PI/4);
 assert.equal(c.jump(),true);c.move(0,0);for(let i=0;i<100;i++)c.update(.016);assert.equal(c.motion.action,null);assert.equal(c.motion.mode,'idle');
});

test('seating is stable, blocks jump and movement, and resumes locomotion',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');const c=m.createAvatarController();c.move(0,0);for(let i=0;i<30;i++)c.update(.016);assert.equal(c.sit(),true);assert.equal(c.sit(),false);assert.equal(c.jump(),false);
 for(let i=0;i<60;i++)c.update(.016);assert.equal(c.motion.action,'seated');assert.deepEqual(c.motion.pose.root,[0,m.SEAT.rootY,m.SEAT.rootZ]);assert.equal(c.jump(),false);
 c.move(1,0);assert.equal(c.motion.action,'standing');assert.deepEqual(c.update(.016).velocity,{x:0,z:0});for(let i=0;i<60;i++)c.update(.016);assert.equal(c.motion.action,null);assert.equal(c.motion.mode,'walk');assert.equal(c.jump(),true);
});

test('fishing and carrying share guarded actions',async()=>{
 const m=await import('../public/party-lab/avatar30-motion.mjs');const c=m.createMotionController();c.setMode('idle');assert.equal(c.startActivity('cast'),true);assert.equal(c.jump(),false);assert.equal(c.sit(),false);assert.equal(c.reel(),false);for(let i=0;i<80;i++)c.update(.016);assert.equal(c.activity,'wait');assert.equal(c.reel(),true);for(let i=0;i<100;i++)c.update(.016);assert.equal(c.activity,'wait');assert.equal(c.stopActivity(),true);assert.equal(c.startActivity('carry'),true);assert.equal(c.stopActivity(),true);assert.equal(c.jump(),true);
 for(const phase of ['cast','wait','reel'])for(let i=0;i<25;i++)assert.ok(Object.values(m.fishingPose(i/24,phase).joints).flat().every(Number.isFinite));
});

test('emotes are finite, guarded, and return to locomotion',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');for(const [kind,d] of Object.entries(m.EMOTES)){const c=m.createMotionController();c.setMode('idle');assert.equal(c.startActivity(kind),true);assert.equal(c.jump(),false);assert.equal(c.startActivity('cast'),false);for(let i=0;i<25;i++)assert.ok(Object.values(m.emotePose(d*i/24,kind).joints).flat().every(Number.isFinite));for(let i=0;i<Math.ceil(d/.016)+2;i++)c.update(.016);assert.equal(c.activity,null);assert.equal(c.mode,'idle');assert.equal(c.jump(),true);}});

test('gait phase persists through speed changes and stationary pauses',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const c=m.createMotionController();c.setMode('walk');c.update(.1);const phase=c.gaitPhase;c.setMode('run');c.update(0);assert.equal(c.gaitPhase,phase);c.update(.1);assert.ok(Math.abs(c.gaitPhase-(phase+.1/m.RUN.cycle)%1)<1e-12);c.setMode('idle');const paused=c.gaitPhase;for(let i=0;i<20;i++)c.update(.1);assert.equal(c.gaitPhase,paused);c.setMode('walk');c.update(0);assert.equal(c.gaitPhase,paused);});

test('carry layers arm pose over moving legs and root',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');for(const mode of ['walk','run']){const c=m.createMotionController();c.setMode(mode);assert.equal(c.startActivity('carry'),true);for(let i=0;i<40;i++)c.update(.016);const base=mode==='walk'?m.walkPose(c.gaitPhase*m.WALK.cycle):m.runPose(c.gaitPhase*m.RUN.cycle);assert.deepEqual(c.pose.root,base.root);for(const side of ['left','right'])for(const part of ['hip','knee','foot'])assert.deepEqual(c.pose.joints[side+'_'+part],base.joints[side+'_'+part]);assert.deepEqual(c.pose.joints.left_elbow,[-1.02,0,0]);assert.equal(c.stopActivity(),true);}});

test('analog input scales gait cadence at steady speed and while carrying',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');for(const run of [false,true]){const a=m.createAvatarController(),b=m.createAvatarController(),cycle=run?m.RUN.cycle:m.WALK.cycle;a.move(0,1,run);b.move(0,.5,run);for(let i=0;i<10;i++){a.update(.1);b.update(.1);}const pa=a.motion.gaitPhase,pb=b.motion.gaitPhase;a.update(.016);b.update(.016);assert.ok(Math.abs((a.motion.gaitPhase-pa+1)%1-2*((b.motion.gaitPhase-pb+1)%1))<1e-10);assert.equal(b.startActivity('carry'),true);const before=b.motion.gaitPhase;b.update(.1);assert.ok(Math.abs((b.motion.gaitPhase-before+1)%1-.05/cycle)<1e-10);b.move(0,0);for(let i=0;i<10;i++)b.update(.1);const paused=b.motion.gaitPhase;b.update(.1);assert.equal(b.motion.gaitPhase,paused);}});

test('planted foot ground speed matches stance trajectory and analog rate',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');for(const mode of ['walk','run']){const g=mode==='walk'?m.WALK:m.RUN,foot=mode==='walk'?m.walkFoot:m.runFoot;const derivative=(foot(.1).z-foot(.2).z)/(.1*g.cycle);assert.ok(Math.abs(m.plantedFootSpeed(mode)-derivative)<1e-12);assert.ok(Math.abs(m.plantedFootSpeed(mode,.5)-derivative*.5)<1e-12);const c=m.createAvatarController();c.move(0,.5,mode==='run');for(let i=0;i<10;i++)c.update(.1);assert.ok(Math.abs(c.update(.016).modelGroundSpeed-derivative*.5)<1e-12);c.move(0,0);for(let i=0;i<10;i++)c.update(.1);assert.equal(c.update(.016).modelGroundSpeed,0);}});

test('foot anchors persist through translation and turning and release on swing',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const a=m.createFootAnchors(),p={contacts:{left:{planted:true,z:.1},right:{planted:false,z:0}}};const first=a.update(p,{x:0,z:0},0);const next=a.update(p,{x:.2,z:.1},Math.PI/4);assert.deepEqual(next.left.world,first.left.world);assert.ok(next.left.error>0);assert.equal(next.right,null);assert.equal(a.update({contacts:{}},{x:0,z:0},0).left,null);const fresh=a.update(p,{x:1,z:0},0);assert.notDeepEqual(fresh.left.world,first.left.world);a.reset();assert.equal(a.update(p,{x:NaN,z:0},0).left,null);});

test('foot anchor IK corrects planted sagittal target within bounded reach',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const p=m.walkPose(.1),side='left',f=p.contacts[side],z=f.z+m.WALK.ankleZ;assert.ok(f.planted);const q=m.applyFootAnchorIK(p,{left:{local:{z:z-.04}}});assert.ok(Math.abs(q.contacts.left.z-f.z+.04)<1e-10);assert.deepEqual(q.joints.right_hip,p.joints.right_hip);assert.deepEqual(q.joints.head,p.joints.head);assert.deepEqual(q.root,p.root);assert.equal(m.applyFootAnchorIK(p,{}, {weight:0}),p);const h=q.joints.left_hip[0],k=q.joints.left_knee[0];const actual=-m.WALK.upper*Math.sin(h)-m.WALK.lower*Math.sin(h+k)+m.WALK.ankleZ*Math.cos(h+k);assert.ok(Math.abs(actual-(z-.04))<1e-5);const bounded=m.applyFootAnchorIK(p,{left:{local:{z:z-100}}});assert.ok(Math.abs(bounded.contacts.left.z-f.z)<=.0800001);});

test('lateral IK reaches bounded diagonal target in XYZ hip rotation',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const p=m.walkPose(.1),z=p.contacts.left.z+m.WALK.ankleZ-.02;const q=m.applyFootAnchorIK(p,{left:{local:{x:-.095,z}}});const [a,b,c]=q.joints.left_hip,k=q.joints.left_knee[0];let x=0,y=-m.WALK.upper-m.WALK.lower*Math.cos(k)-m.WALK.ankleZ*Math.sin(k),v=-m.WALK.lower*Math.sin(k)+m.WALK.ankleZ*Math.cos(k);[x,y]=[x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c)];[x,v]=[x*Math.cos(b)+v*Math.sin(b),-x*Math.sin(b)+v*Math.cos(b)];[y,v]=[y*Math.cos(a)-v*Math.sin(a),y*Math.sin(a)+v*Math.cos(a)];assert.ok(Math.abs(x-.03)<1e-5);assert.ok(Math.abs(v-z)<1e-5);assert.ok(Math.abs(q.contacts.left.x+.095)<1e-5);assert.deepEqual(q.joints.head,p.joints.head);});

test('stance lock fades smoothly at touchdown and toe-off',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');assert.equal(m.stanceLockWeight(0),0);assert.equal(m.stanceLockWeight(1),0);assert.equal(m.stanceLockWeight(.5),1);assert.ok(m.stanceLockWeight(.06)>0&&m.stanceLockWeight(.06)<1);for(const [g,foot] of [[m.WALK,m.walkFoot],[m.RUN,m.runFoot]]){assert.equal(foot(0).lockWeight,0);assert.ok(foot(g.stance*.5).lockWeight>.999);assert.ok(foot(g.stance*.999).lockWeight<.001);assert.equal(foot(g.stance+.001).planted,false);}const p=m.walkPose(0),q=m.applyFootAnchorIK(p,{left:{local:{x:-.1,z:0}}});assert.deepEqual(q.joints.left_hip,p.joints.left_hip);});

test('clap contact envelope is bounded, periodic and fades at action boundaries',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');assert.equal(m.emotePose(0,'clap').handContact,0);assert.equal(m.emotePose(m.EMOTES.clap,'clap').handContact,0);assert.ok(m.emotePose(.84,'clap').handContact>.99);assert.ok(m.emotePose(1.05,'clap').handContact<.001);for(const kind of Object.keys(m.EMOTES))for(let i=0;i<=100;i++){const p=m.emotePose(m.EMOTES[kind]*i/100,kind);assert.ok(p.handContact>=0&&p.handContact<=1);if(kind!=='clap')assert.equal(p.handContact,0);}});

test('grip channels blend continuously into and out of activities',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const idle=m.idlePose(0),carry=m.carryPose(0);assert.equal(m.mixPose(idle,carry,.5).grip,.35);assert.equal(m.mixPose(carry,idle,.5).grip,.35);const c=m.createMotionController();c.setMode('idle');c.startActivity('carry');c.update(.1);assert.ok(c.pose.grip>0&&c.pose.grip<.7);for(let i=0;i<4;i++)c.update(.1);assert.equal(c.pose.grip,.7);c.stopActivity();c.update(.1);assert.ok(c.pose.grip>0&&c.pose.grip<.7);for(let i=0;i<4;i++)c.update(.1);assert.equal(c.pose.grip??0,0);});

test('fishing bite and catch are guarded and return to wait',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const c=m.createMotionController();assert.equal(c.bite(),false);c.startActivity('cast');assert.equal(c.bite(),false);for(let i=0;i<80;i++)c.update(.016);assert.equal(c.activity,'wait');assert.equal(c.bite(),true);assert.equal(c.bite(),false);assert.equal(c.reel(),true);assert.equal(c.activity,'catch');assert.equal(c.jump(),false);for(let i=0;i<80;i++)c.update(.016);assert.equal(c.activity,'wait');for(const phase of ['bite','catch'])for(let i=0;i<=25;i++)assert.ok(Object.values(m.fishingPose(m.FISH[phase]*i/25,phase).joints).flat().every(Number.isFinite));});

test('fishing round resolves catch, miss and cancellation without duplicate strikes',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');for(const outcome of ['caught','missed','cancelled']){const c=m.createMotionController(),r=m.createFishingRound(c,{waitSeconds:.25});const tick=()=>{c.update(.02);r.update(.02);};assert.equal(r.start(),true);assert.equal(r.start(),false);assert.equal(r.strike(),false);for(let i=0;i<150&&r.state!=='bite';i++)tick();assert.equal(r.state,'bite');if(outcome==='caught'){assert.equal(r.strike(),true);assert.equal(r.strike(),false);}if(outcome==='cancelled')c.stopActivity();for(let i=0;i<150&&r.state!=='done';i++)tick();assert.equal(r.result,outcome);assert.equal(c.activity,null);r.reset();assert.equal(r.state,'idle');assert.equal(r.result,null);}});

test('velocity acceleration, braking and reversal remain bounded',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const zero={x:0,z:0},target={x:0,z:4.2};let v=m.advanceVelocity(zero,target,.1);assert.ok(Math.abs(v.z-1.2)<1e-10);for(let i=0;i<10;i++)v=m.advanceVelocity(v,target,.1);assert.deepEqual(v,target);v=m.advanceVelocity(v,zero,.1);assert.ok(Math.abs(v.z-2.4)<1e-10);for(let i=0;i<10;i++)v=m.advanceVelocity(v,zero,.1);assert.deepEqual(v,zero);const reverse=m.advanceVelocity(target,{x:0,z:-4.2},.1);assert.ok(reverse.z>0&&reverse.z<4.2);const diagonal=m.advanceVelocity(zero,{x:3,z:3},.1);assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.z)-1.2)<1e-10);assert.deepEqual(m.advanceVelocity(zero,target,NaN),zero);});

test('avatar controller applies bounded acceleration and braking to output velocity',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const c=m.createAvatarController();c.move(0,1,true);const first=c.update(.1);assert.ok(Math.abs(first.velocity.z-1.2)<1e-10);for(let i=0;i<10;i++)c.update(.1);assert.ok(Math.abs(c.update(0).velocity.z-4.2)<1e-10);c.move(0,0);assert.ok(Math.abs(c.update(.1).velocity.z-2.4)<1e-10);for(let i=0;i<10;i++)c.update(.1);assert.deepEqual(c.update(0).velocity,{x:0,z:0});assert.equal(c.sit(),true);c.move(1,0);assert.deepEqual(c.update(.016).velocity,{x:0,z:0});});

test('body balance responds to acceleration and braking with bounded compensated posture',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const zero={x:0,z:0},forward={x:0,z:1};const a=m.bodyBalance(zero,forward,0,.1),b=m.bodyBalance(forward,zero,0,.1);assert.ok(a.pitch>0&&b.pitch<0);assert.equal(a.roll,0);const lateral=m.bodyBalance(zero,{x:100,z:0},0,.1);assert.equal(lateral.roll,-.1);const p=m.neutralPose(),q=m.applyBodyBalance(p,a);assert.ok(q.joints.spine[0]>0&&q.joints.head[0]<0);assert.deepEqual(q.joints.left_hip,p.joints.left_hip);assert.deepEqual(q.root,p.root);assert.deepEqual(m.bodyBalance(zero,forward,0,0),{pitch:0,roll:0});});

test('braking keeps gait active until velocity settles',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const c=m.createAvatarController();c.move(0,1,true);for(let i=0;i<10;i++)c.update(.1);c.move(0,0);const first=c.update(.05);assert.equal(first.mode,'run');assert.ok(first.modelGroundSpeed>0);for(let i=0;i<10;i++)c.update(.1);assert.equal(c.update(0).mode,'idle');assert.equal(c.update(0).modelGroundSpeed,0);});

test('turn balance is bounded, directional and preserves leg geometry',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const p=m.neutralPose();for(const angle of [Math.PI/2,Math.PI,-Math.PI/2,-Math.PI]){const q=m.applyTurnBalance(p,angle,4.2);assert.ok(q.joints.head[1]*angle>0);assert.ok(Math.abs(q.joints.head[1])<=.09600001);assert.deepEqual(q.joints.left_knee,p.joints.left_knee);assert.deepEqual(q.root,p.root);}assert.deepEqual(m.applyTurnBalance(p,0),p);});

test('stationary pivot alternates leg lift and preserves upper body',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const p=m.neutralPose(),a=m.applyPivotSteps(p,.25,1),b=m.applyPivotSteps(p,.75,1);assert.ok(a.joints.left_knee[0]>a.joints.right_knee[0]);assert.ok(b.joints.right_knee[0]>b.joints.left_knee[0]);assert.deepEqual(a.joints.head,p.joints.head);assert.equal(m.applyPivotSteps(p,0,0),p);const c=m.createAvatarController();c.face(Math.PI);let frame=c.update(.05);assert.equal(frame.mode,'idle');assert.deepEqual(frame.velocity,{x:0,z:0});assert.ok(frame.pose.joints.left_knee[0]>0);for(let i=0;i<60;i++)frame=c.update(.05);assert.ok(Math.abs(Math.abs(frame.yaw)-Math.PI)<1e-8);assert.ok(Math.abs(frame.pose.joints.left_knee[0])<.01);});

test('sharp reversal brakes to zero before opposite acceleration',async()=>{const m=await import('../public/party-lab/avatar30-motion.mjs');const c=m.createAvatarController();c.move(0,1,true);for(let i=0;i<10;i++)c.update(.1);c.move(0,-1,true);let stopped=false,reversed=false;for(let i=0;i<20;i++){const v=c.update(.05).velocity.z;if(v===0)stopped=true;if(v<0){assert.ok(stopped);reversed=true;}}assert.ok(reversed);assert.ok(Math.abs(c.update(0).velocity.z+4.2)<1e-10);});

test('city avatar adapter uses resolved displacement and never invents movement',async()=>{
 const {createCityAvatar30Adapter}=await import('../public/party-lab/city-avatar-30-adapter.mjs');
 const a=createCityAvatar30Adapter();
 const first=a.advance({dx:0,dy:0,dt:.05});
 assert.equal(first.mode,'idle');assert.equal(first.speed,0);assert.equal(first.rate,0);
 const walk=a.advance({dx:1,dy:0,dt:.05});
 assert.equal(walk.mode,'walk');assert.ok(walk.rate>0&&walk.rate<=1);
 assert.ok(walk.pose.root.every(Number.isFinite));
 const run=a.advance({dx:1,dy:.28,dt:.05,run:true});
 assert.equal(run.mode,'run');assert.ok(Math.abs(run.distance-Math.SQRT2*1.75/108)<1e-10);
 const stopped=a.advance({dt:.05});assert.equal(stopped.mode,'idle');assert.equal(stopped.speed,0);
 const phase=stopped.phase;assert.equal(a.advance({dt:.05}).phase,phase);
 for(const bad of [{dx:10000,dt:.05},{dx:NaN,dt:.05},{dt:0},{dt:.2}])assert.equal(a.advance(bad),null);
 assert.throws(()=>createCityAvatar30Adapter({depth:0}),RangeError);
});

test('city avatar adapter completes jump, seated transition, stand and fishing without replacing rig',async()=>{
 const {createCityAvatar30Adapter}=await import('../public/party-lab/city-avatar-30-adapter.mjs');
 const a=createCityAvatar30Adapter({height:76});
 a.advance({dt:.05});assert.equal(a.jump(),true);assert.equal(a.jump(),false);
 let airborne=false;for(let i=0;i<40;i++){const f=a.advance({dt:.05});if(f.pose.phase==='air')airborne=true;}
 assert.ok(airborne);
 let f;for(let i=0;i<20;i++)f=a.advance({dt:.05,seated:true,facing:Math.PI/2});
 assert.equal(f.action,'seated');assert.equal(f.yaw,Math.PI/2);assert.equal(a.jump(),false);
 for(let i=0;i<20;i++)f=a.advance({dt:.05});
 assert.equal(f.action,null);
 for(let i=0;i<40;i++)f=a.advance({dt:.05,activity:'fish',facing:0});
 assert.equal(f.action,'wait');
 f=a.advance({dt:.05,activity:'rest',facing:Math.PI});assert.equal(f.action,null);
 assert.equal(f.yaw,Math.PI);
});

test('Mixamo pilot limits real projected city input in every heading without changing run or default movement',async()=>{
 const {createCityAvatar30Adapter}=await import('../public/party-lab/city-avatar-30-adapter.mjs');
 const profile={modelSpeed:.6519643983928701,duration:31/30};
 const project=(x,y)=>({x:(x-y)*48,y:(x+y)*24});
 const speed=2.45,dt=1/60;
 for(let heading=0;heading<8;heading++){
  const x=Math.sin(heading*Math.PI/4),y=Math.cos(heading*Math.PI/4);
  const a=createCityAvatar30Adapter({height:76});a.setWalkingProfile(profile);
  const input=a.limitWalkingInput({x,y,profile,project,worldSpeed:speed});
  const len=Math.hypot(input.x,input.y);assert.ok(len>0&&len<1);
  const pos=project((input.x+input.y)/Math.SQRT2*speed*dt,(input.y-input.x)/Math.SQRT2*speed*dt);
  const first=a.advance({dx:pos.x,dy:pos.y,dt}),second=a.advance({dx:pos.x,dy:pos.y,dt});
  assert.ok(first.mixamoWalking.active&&second.mixamoWalking.active);
  assert.ok(second.mixamoWalking.rate<=1.650001);
  assert.ok(second.mixamoWalking.rate>1.64);
  assert.notEqual(first.mixamoWalking.phase,second.mixamoWalking.phase);
  assert.deepEqual(a.limitWalkingInput({x,y,run:true,profile,project,worldSpeed:speed}),{x,y});
  assert.deepEqual(a.limitWalkingInput({x,y,profile:null,project,worldSpeed:speed}),{x,y});
 }
 const a=createCityAvatar30Adapter({height:76});
 assert.deepEqual(a.limitWalkingInput({x:0,y:0,profile,project,worldSpeed:speed}),{x:0,y:0});
 const input=a.limitWalkingInput({x:.01,y:0,profile,project,worldSpeed:speed});
 assert.deepEqual(input,{x:.01,y:0});
 const diagonal=a.limitWalkingInput({x:1,y:1,profile,project,worldSpeed:speed});
 assert.ok(diagonal.x===diagonal.y&&Math.hypot(diagonal.x,diagonal.y)<1);
});

// KEKIP Premium Avatar 3.0 — experimental 3D model. No legacy runtime dependencies.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createAvatarController,movementInput,advanceYaw,idlePose,walkPose,runPose,jumpPose,JUMP,WALK,RUN,seatedPose,carryPose,fishingPose,FISH,emotePose,EMOTES,createFootAnchors,applyFootAnchorIK,plantedFootSpeed,createFishingRound} from './avatar30-motion.mjs?v=28';
import {createAvatar30Rig} from './avatar30-rig.mjs';
const stage=document.getElementById('stage'),status=document.getElementById('status');
const character=new URLSearchParams(location.search).get('character')==='gece'?'gece':'golge';const gece=character==='gece';
document.getElementById('character-name').textContent=gece?'Gece':'Gölge';
const scene=new T.Scene();scene.background=new T.Color(0x211a31);
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);
const renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;stage.appendChild(renderer.domElement);
const mat=(color,roughness=.7)=>new T.MeshStandardMaterial({color,roughness,metalness:0});
// P161: the lab and city must render the exact same shared avatar rig.
const rig=createAvatar30Rig(character);
const {avatar,bones,skeleton,joints,root:bodyBones,pelvis:pelvisBone,spine:spineBone,chest:chestBone,neck:neckBone,head:headBone}=rig;
scene.add(avatar);
const boneIndex=new Map(bones.map((b,i)=>[b,i]));
function mesh(geo,material,parent=avatar){const m=new T.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
// Independent pose inspection, no city runtime changes.
const rest=bones.map(b=>b.quaternion.clone()),restRoot=bodyBones.position.clone();
const controller=createAvatarController(),motion=controller.motion;const fishingRound=createFishingRound(motion);let playing=false;
const footAnchors=createFootAnchors(),halfHip=gece?.135:.125;
const contactRoot={x:0,z:0};let footLockEnabled=true,lastFootError=0;
function resetFootLock(){footAnchors.reset();contactRoot.x=contactRoot.z=0;lastFootError=0;}
function previewFootLock(pose,dt,yaw,speed){
 if(!footLockEnabled||!pose.contacts||(motion.mode!=='walk'&&motion.mode!=='run')||(motion.action&&motion.action!=='carry')){resetFootLock();return pose;}
 contactRoot.x+=Math.sin(yaw)*speed*dt;contactRoot.z+=Math.cos(yaw)*speed*dt;
 const targets=footAnchors.update(pose,contactRoot,yaw,1,halfHip);
 lastFootError=Math.max(targets.left?.error??0,targets.right?.error??0);
 return applyFootAnchorIK(pose,targets,{halfHip});
}
function applyMotion(pose){
 rig.applyPose(pose);
 if(pose.handContact>0)alignClap(pose.handContact);
 if(pose.phase==='carry')alignCarry();
}
function alignClap(weight){alignHands(weight,side=>chestBone.localToWorld(new T.Vector3(side==='left'?-.045:.045,-.20,.37)));}
// Grip profiles define object-local wrist targets and palm facing directions.
const GRIP_PROFILES=Object.freeze({box:Object.freeze({left:Object.freeze([-.195,-.055,.035]),right:Object.freeze([.195,-.055,.035])})});
function gripTarget(side){return previewEquipment.localToWorld(new T.Vector3(...GRIP_PROFILES.box[side]));}
function orientCarryWrists(){
 avatar.updateMatrixWorld(true);
 for(const side of ['left','right']){
  const hand=bones.find(b=>b.name===side+'_hand');
  const desired=new T.Quaternion().setFromEuler(new T.Euler(0,side==='left'?Math.PI/2:-Math.PI/2,0));
  const world=previewEquipment.getWorldQuaternion(new T.Quaternion()).multiply(desired);
  const local=hand.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(world);
  const angle=hand.quaternion.angleTo(local);
  hand.quaternion.slerp(local,Math.min(1,.45/Math.max(angle,1e-8)));
 }
 avatar.updateMatrixWorld(true);
}
function alignCarry(){
 if(previewEquipment?.name!=='preview-carry')return;
 alignHands(1,gripTarget);orientCarryWrists();
}
function measureCarryGrip(){
 if(previewEquipment?.name!=='preview-carry')return null;
 avatar.updateMatrixWorld(true);
 return Object.fromEntries(['left','right'].map(side=>{
  const target=gripTarget(side);
  const hand=bones.find(b=>b.name===side+'_hand');
  return [side,hand.getWorldPosition(new T.Vector3()).distanceTo(target)];
 }));
}
function alignHands(weight,targetForSide){
 avatar.updateMatrixWorld(true);
 const w=Math.min(1,Math.max(0,weight));
 for(const side of ['left','right']){
  const j=joints[side],hand=bones.find(b=>b.name===side+'_hand');
  const target=targetForSide(side);
  const originals=[j.shoulder.quaternion.clone(),j.elbow.quaternion.clone()];
  for(let i=0;i<5;i++)for(const b of [j.elbow,j.shoulder]){
   const pivot=b.getWorldPosition(new T.Vector3()),from=hand.getWorldPosition(new T.Vector3()).sub(pivot),to=target.clone().sub(pivot);
   if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)continue;
   const q=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());
   const parent=b.parent.getWorldQuaternion(new T.Quaternion());
   b.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent));
   b.updateMatrixWorld(true);
  }
  [j.shoulder,j.elbow].forEach((b,i)=>{const solved=b.quaternion.clone(),angle=originals[i].angleTo(solved);b.quaternion.copy(originals[i]).slerp(solved,w*Math.min(1,.65/Math.max(angle,1e-8)));});
  avatar.updateMatrixWorld(true);
 }
}
function play(mode){if(!playing)controller.resetMovement(yaw);playing=true;const moving=mode==='walk'||mode==='run';controller.move(moving?Math.sin(targetYaw):0,moving?Math.cos(targetYaw):0,mode==='run');}
function playIdle(){play('idle');}
function pauseMotion(){resetFootLock();controller.resetMovement(yaw);playing=false;bodyBones.position.copy(restRoot);}
function previewPose(name='neutral'){
 pauseMotion();
 bones.forEach((b,i)=>b.quaternion.copy(rest[i]));
 if(name==='bend'||name==='stride'){
  for(const [side,j] of Object.entries(joints)){
   const sign=side==='left'?1:-1;
   j.shoulder.rotateX(name==='bend'?-.35:sign*.40);
   j.elbow.rotateX(-.85);
   j.hip.rotateX(name==='bend'?-.30:sign*.34);
   j.knee.rotateX(name==='bend'?.65:(sign>0?.60:.16));
   j.foot.rotateX(-.18);
  }
 }
 avatar.updateMatrixWorld(true);
}
function jump(){if(!playing)play('idle');return motion.jump();}
function sit(){if(!playing)play('idle');return motion.sit();}
function stand(){return motion.stand();}
const handSockets={};
for(const side of ['left','right']){
 const bone=bones.find(b=>b.name===side+'_hand');
 const socket=new T.Group();socket.name=side+'-equipment';socket.position.set(0,-.055,0);bone.add(socket);handSockets[side]=socket;
}
function attachEquipment(side,object){if(!handSockets[side]||!object?.isObject3D)return false;handSockets[side].clear();handSockets[side].add(object);return true;}
function clearEquipment(){clearPreviewEquipment();Object.values(handSockets).forEach(x=>x.clear());}
// Original lightweight lab props; no store assets or paid dependencies.
let fishingRipples=[],splash=null;
let previewEquipment=null,fishingLine=null,fishingFloat=null,fishingReel=null,fishingClock=0,lastFishingPhase=null,castReach=.35,reelStart=1.7;
function clearPreviewEquipment(){
 for(const effect of [...fishingRipples,...(splash?[splash]:[])]){effect.removeFromParent();effect.geometry.dispose();effect.material.dispose();}
 fishingRipples=[];splash=null;
 if(fishingLine){fishingLine.removeFromParent();fishingLine.geometry.dispose();fishingLine.material.dispose();fishingLine=null;}
 if(fishingFloat){fishingFloat.removeFromParent();fishingFloat.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});fishingFloat=null;}
 fishingReel=null;fishingClock=0;lastFishingPhase=null;castReach=.35;reelStart=1.7;
 if(!previewEquipment)return;
 previewEquipment.removeFromParent();
 previewEquipment.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
 previewEquipment=null;
}
function showPreviewEquipment(kind){
 clearPreviewEquipment();
 if(kind!=='carry'&&kind!=='cast')return;
 const group=new T.Group();group.name='preview-'+kind;
 const part=(geometry,color,x,y,z)=>{const m=new T.Mesh(geometry,mat(color));m.position.set(x,y,z);m.castShadow=true;group.add(m);return m;};
 if(kind==='cast'){
  part(new T.CylinderGeometry(.009,.019,.84,10),0x92754d,0,-.39,0);
  part(new T.CylinderGeometry(.024,.024,.16,12),0x3d334a,0,0,0);
  fishingReel=part(new T.TorusGeometry(.045,.009,8,18),0xc3a36a,.035,-.12,0);
  const handle=new T.Mesh(new T.BoxGeometry(.012,.065,.014),mat(0x453b49));handle.position.x=.035;fishingReel.add(handle);
  handSockets.right.add(group);group.rotation.x=-Math.PI/2;
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(25*3),3).setUsage(T.DynamicDrawUsage));
  fishingLine=new T.Line(geometry,new T.LineBasicMaterial({color:0xd7d9e4,transparent:true,opacity:.8}));fishingLine.name='preview-fishing-line';fishingLine.frustumCulled=false;scene.add(fishingLine);
  fishingFloat=new T.Group();fishingFloat.name='preview-fishing-float';
  for(const [color,y] of [[0xf5e9db,0],[0xf15c66,.035]]){const m=new T.Mesh(new T.SphereGeometry(.035,12,8),mat(color));m.scale.y=.65;m.position.y=y;fishingFloat.add(m);}scene.add(fishingFloat);
  for(let i=0;i<3;i++){const ring=new T.Mesh(new T.RingGeometry(.86,1,48),new T.MeshBasicMaterial({color:0xb8dfff,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);fishingRipples.push(ring);}
  splash=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(12*3),3).setUsage(T.DynamicDrawUsage)),new T.PointsMaterial({color:0xd6efff,size:.022,transparent:true,opacity:0,depthWrite:false}));splash.visible=false;splash.frustumCulled=false;scene.add(splash);
 }else{
  part(new T.BoxGeometry(.32,.22,.24),0x98704d,0,0,0);
  part(new T.BoxGeometry(.34,.035,.26),0xbc956a,0,.12,0);
  group.position.set(0,-.23,.36);chestBone.add(group);
 }
 previewEquipment=group;
}
function activity(kind){if(!playing)play('idle');const accepted=motion.startActivity(kind);if(accepted)showPreviewEquipment(kind);return accepted;}
function syncPreviewEquipment(dt){
 if(previewEquipment&&!['carry','cast','wait','reel','bite','catch'].includes(motion.activity))clearPreviewEquipment();
 if(!fishingLine||!previewEquipment)return;
 const phase=motion.activity;if(phase!==lastFishingPhase){if(phase==='reel'||phase==='catch')reelStart=castReach;fishingClock=0;lastFishingPhase=phase;}fishingClock+=dt;
 const u=phase==='cast'?Math.min(1,fishingClock/FISH.cast):['reel','catch'].includes(phase)?Math.min(1,fishingClock/FISH[phase]):1;
 if(phase==='cast')castReach=.35+1.35*u;else if(phase==='reel'||phase==='catch')castReach=reelStart+(.35-reelStart)*u;
 const reach=castReach;
 if(fishingReel&&['reel','catch'].includes(phase))fishingReel.rotation.z+=dt*12;
 const tip=previewEquipment.localToWorld(new T.Vector3(0,-.81,0));
 const end=avatar.localToWorld(new T.Vector3(.35,.035,reach));
 end.y+=phase==='wait'?.012*Math.sin(fishingClock*4):phase==='bite'?-.07*Math.sin(Math.PI*Math.min(1,fishingClock/FISH.bite))**2:0;
 if(fishingFloat)fishingFloat.position.copy(end);
 const active=phase==='wait'||phase==='bite';
 fishingRipples.forEach((ring,i)=>{const p=(fishingClock*.7+i/3)%1;ring.visible=active;ring.position.set(end.x,.009+i*.001,end.z);ring.scale.setScalar(.04+p*(phase==='bite'?.30:.16));ring.material.opacity=active?(1-p)*(phase==='bite'?.65:.25):0;});
 if(splash){const v=Math.min(1,fishingClock/FISH.bite);splash.visible=phase==='bite';splash.material.opacity=1-v;const a=splash.geometry.attributes.position;for(let i=0;i<a.count;i++){const angle=i/a.count*Math.PI*2,r=.025+.18*v;a.setXYZ(i,end.x+Math.cos(angle)*r,.035+.15*Math.sin(Math.PI*v)*(1-i%3*.15),end.z+Math.sin(angle)*r);}a.needsUpdate=true;}
 const a=fishingLine.geometry.attributes.position;
 for(let i=0;i<a.count;i++){const t=i/(a.count-1),sag=.14*4*t*(1-t);a.setXYZ(i,tip.x+(end.x-tip.x)*t,Math.max(.025,tip.y+(end.y-tip.y)*t-sag),tip.z+(end.z-tip.z)*t);}
 a.needsUpdate=true;
}

// Deterministic offline geometry audit. All sampled vertices use actual GPU skinning
// transforms via Three.js CPU equivalent; no per-frame audit overhead in production.
function auditDeformation(){
 const saved=bones.map(b=>b.quaternion.clone()),savedRoot=bodyBones.position.clone(),savedYaw=avatar.rotation.y;
 const surfaces=[];avatar.traverse(o=>{if(o.isSkinnedMesh)surfaces.push(o);});
 avatar.rotation.y=0;avatar.updateMatrixWorld(true);
 const headSurfaces=surfaces.filter(m=>{const ids=m.geometry.getAttribute('skinIndex'),w=m.geometry.getAttribute('skinWeight'),headId=boneIndex.get(headBone);if(!ids||!w)return false;for(let i=0;i<w.count;i++)if(ids.getX(i)!==headId||Math.abs(w.getX(i)-1)>1e-6)return false;return true;});
 const v=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3();
 function measure(){
  avatar.updateMatrixWorld(true);skeleton.update();
  let finite=true,maxScaleError=0,maxHeadError=0,maxWeightError=0,maxEdgeRatio=0;
  const headMatrix=new T.Matrix4().copy(headBone.matrixWorld).invert();
  for(const b of bones)maxScaleError=Math.max(maxScaleError,Math.abs(b.scale.x-1),Math.abs(b.scale.y-1),Math.abs(b.scale.z-1));
  for(const m of surfaces){
   const positions=m.geometry.getAttribute('position'),weights=m.geometry.getAttribute('skinWeight'),ids=m.geometry.getAttribute('skinIndex');
   const stride=Math.max(1,Math.floor(positions.count/120));
   for(let i=0;i<positions.count;i+=stride){
    const sum=weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i);
    maxWeightError=Math.max(maxWeightError,Math.abs(sum-1));
    if([ids.getX(i),ids.getY(i),ids.getZ(i),ids.getW(i)].some(k=>k>=bones.length))finite=false;
    m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);finite=finite&&v.toArray().every(Number.isFinite);
   }
   // Compare consecutive vertices of each connected triangle, not arbitrary distant parts.
   const idx=m.geometry.index, count=idx?idx.count:positions.count;
   for(let i=0;i+2<count;i+=Math.max(3,Math.floor(count/90/3)*3)){
    const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1;
    p.fromBufferAttribute(positions,a);q.fromBufferAttribute(positions,b);
    const d=p.distanceTo(q);if(d<.002)continue;
    m.getVertexPosition(a,p);m.getVertexPosition(b,q);maxEdgeRatio=Math.max(maxEdgeRatio,p.distanceTo(q)/d);
   }
  }
  // Rigid head vertices must preserve distances, independent of head yaw/pitch.
  for(const m of headSurfaces){
   const pos=m.geometry.getAttribute('position'),a=0,b=Math.floor(pos.count/2);
   p.fromBufferAttribute(pos,a);q.fromBufferAttribute(pos,b);const d=p.distanceTo(q);
   m.getVertexPosition(a,p).applyMatrix4(m.matrixWorld).applyMatrix4(headMatrix);
   m.getVertexPosition(b,q).applyMatrix4(m.matrixWorld).applyMatrix4(headMatrix);
   maxHeadError=Math.max(maxHeadError,Math.abs(d-p.distanceTo(q)));
  }
  return {finite,maxScaleError,maxHeadError,maxWeightError,maxEdgeRatio};
 }
 const results={};
 try{
  for(const [name,fn,duration] of [['idle',idlePose,7.4],['walk',walkPose,WALK.cycle],['run',runPose,RUN.cycle],['jump',t=>jumpPose(t,'run'),JUMP.duration],['seated',seatedPose,4.2],['carry',carryPose,4.2],['cast',t=>fishingPose(t,'cast'),FISH.cast],['reel',t=>fishingPose(t,'reel'),FISH.reel],...Object.keys(EMOTES).map(k=>[k,t=>emotePose(t,k),EMOTES[k]])]){
   const result={samples:25,finite:true,maxScaleError:0,maxHeadError:0,maxWeightError:0,maxEdgeRatio:0};
   for(let i=0;i<25;i++){applyMotion(fn(duration*i/24));const r=measure();result.finite=result.finite&&r.finite;for(const k of ['maxScaleError','maxHeadError','maxWeightError','maxEdgeRatio'])result[k]=Math.max(result[k],r[k]);}
   results[name]=result;
  }
 }finally{bones.forEach((b,i)=>b.quaternion.copy(saved[i]));bodyBones.position.copy(savedRoot);avatar.rotation.y=savedYaw;avatar.updateMatrixWorld(true);skeleton.update();}
 return {surfaces:surfaces.length,headSurfaces:headSurfaces.length,results};
}
window.KEKIPAvatar30=Object.freeze({...rig,previewPose,motion,controller,play,playIdle,pauseMotion,jump,sit,stand,activity,fishingRound,startFishingRound,bite:motion.bite,handSockets,attachEquipment,clearEquipment,auditDeformation,measureCarryGrip,inspectFishingEffects(){return {rings:fishingRipples.length,visibleRings:fishingRipples.filter(r=>r.visible).length,splash:!!splash,splashVisible:!!splash?.visible};},inspectFishingLine(){return fishingLine?{points:fishingLine.geometry.attributes.position.count,finite:fishingLine.geometry.attributes.position.array.every(Number.isFinite)}:null;},gripProfiles:GRIP_PROFILES,setFootLock(enabled){footLockEnabled=!!enabled;resetFootLock();},get footLockError(){return lastFootError;}});
document.getElementById('jump').onclick=jump;
document.getElementById('sit').onclick=sit;document.getElementById('stand').onclick=stand;
document.querySelectorAll('[data-emote]').forEach(b=>b.onclick=()=>activity(b.dataset.emote));
document.getElementById('fish').onclick=()=>activity('cast');
const roundButton=document.getElementById('fish-round'),strikeButton=document.getElementById('fish-strike'),roundStatus=document.getElementById('fish-round-status');
function startFishingRound(){if(!['idle','done'].includes(fishingRound.state))return false;if(fishingRound.state==='done')fishingRound.reset();if(!playing)play('idle');if(!fishingRound.start())return false;showPreviewEquipment('cast');return true;}
if(roundButton)roundButton.onclick=startFishingRound;
if(strikeButton)strikeButton.onclick=()=>fishingRound.strike();
const roundLabels={idle:'Deneme hazır',casting:'Olta atılıyor…',waiting:'Balığı bekle…',bite:'ŞİMDİ ÇEK!',retrieving:'Balık çekiliyor…'};
function updateFishingRound(dt){const state=fishingRound.update(dt);if(roundStatus){const label=state==='done'?({caught:'Balık yakalandı!',missed:'Balık kaçtı.',cancelled:'İptal edildi.'}[fishingRound.result]??'Bitti'):roundLabels[state];if(roundStatus.textContent!==label)roundStatus.textContent=label;}if(strikeButton)strikeButton.disabled=state!=='bite';if(roundButton)roundButton.disabled=!['idle','done'].includes(state);}
document.getElementById('reel').onclick=()=>motion.reel();document.getElementById('carry').onclick=()=>activity('carry');document.getElementById('stop-activity').onclick=()=>{motion.stopActivity();clearEquipment();};
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!['INPUT','BUTTON','TEXTAREA'].includes(document.activeElement?.tagName)){e.preventDefault();jump();}});
document.querySelectorAll('[data-motion]').forEach(b=>b.onclick=()=>{play(b.dataset.motion);document.querySelectorAll('[data-pose],[data-motion]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});
document.querySelectorAll('[data-pose]').forEach(b=>b.onclick=()=>{previewPose(b.dataset.pose);document.querySelectorAll('[data-motion]').forEach(x=>x.setAttribute('aria-pressed','false'));document.querySelectorAll('[data-pose]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});
const ground=mesh(new T.CircleGeometry(1.25,96),mat(0x463957),scene);ground.rotation.x=-Math.PI/2;ground.position.y=-.002;ground.castShadow=false;
scene.add(new T.HemisphereLight(0xfff1ee,0x6c537d,2.0));
const key=new T.DirectionalLight(0xffe1c7,3.3);key.position.set(3,5,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-2;key.shadow.camera.right=2;key.shadow.camera.top=3;key.shadow.camera.bottom=-2;key.shadow.normalBias=.015;scene.add(key);
const rim=new T.DirectionalLight(0xbca5ff,2.1);rim.position.set(-3,3,-3);scene.add(rim);
let yaw=0,targetYaw=0,zoom=3.6,spin=false,drag=null;
const held=new Set(),touches=new Map();let driven=false;
const keys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
function drive(){const all=new Set([...held,...touches.values()]);const has=(...codes)=>codes.some(c=>all.has(c));const x=Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft')),z=Number(has('KeyS','ArrowDown'))-Number(has('KeyW','ArrowUp'));const input=movementInput(x,z,has('ShiftLeft','ShiftRight'),targetYaw);if(input.speed){if(motion.seated)motion.stand();driven=true;spin=false;targetYaw=input.yaw;play(input.mode);}else if(driven){driven=false;play('idle');}}
window.addEventListener('keydown',e=>{if(!keys.has(e.code)||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;e.preventDefault();held.add(e.code);drive();});
window.addEventListener('keyup',e=>{if(keys.has(e.code)){held.delete(e.code);drive();}});
window.addEventListener('blur',()=>{held.clear();touches.clear();drive();});
document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.key);drive();};const release=e=>{touches.delete(e.pointerId);drive();};b.onpointerup=b.onpointercancel=b.onlostpointercapture=release;});
function resize(){const w=stage.clientWidth,h=stage.clientHeight,a=w/Math.max(h,1);camera.left=-zoom*a/2;camera.right=zoom*a/2;camera.top=zoom/2;camera.bottom=-zoom/2;camera.position.set(0,2.2,6);camera.lookAt(0,1.05,0);camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(stage);resize();
const names=['Ön','Sağ ön','Sağ','Sağ arka','Arka','Sol arka','Sol','Sol ön'];names.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{spin=false;targetYaw=i*Math.PI/4;document.querySelectorAll('#views button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));};b.setAttribute('aria-pressed',String(i===0));document.getElementById('views').append(b);});
document.getElementById('zoom').oninput=e=>{zoom=Number(e.target.value);resize();};document.getElementById('spin').onclick=()=>{spin=!spin;};
renderer.domElement.onpointerdown=e=>{drag=e.clientX;spin=false;renderer.domElement.setPointerCapture(e.pointerId);};renderer.domElement.onpointermove=e=>{if(drag!==null){targetYaw+=(e.clientX-drag)*.012;drag=e.clientX;}};renderer.domElement.onpointerup=renderer.domElement.onpointercancel=()=>{drag=null;};
let lastTime=null;renderer.setAnimationLoop(ms=>{const dt=lastTime===null?0:Math.min(.1,Math.max(0,(ms-lastTime)/1000));lastTime=ms;if(spin)targetYaw+=dt*.48;if(playing){controller.face(targetYaw);const frame=controller.update(dt);yaw=frame.yaw;avatar.rotation.y=yaw;applyMotion(previewFootLock(frame.pose,dt,yaw,frame.modelGroundSpeed));}else{yaw=advanceYaw(yaw,targetYaw,dt);avatar.rotation.y=yaw;}updateFishingRound(dt);syncPreviewEquipment(dt);renderer.render(scene,camera);});
status.textContent='P161 — şehir ile ortak Avatar 30 modeli.';

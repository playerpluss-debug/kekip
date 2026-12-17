import {stunts,reactionTime} from './crown-stunts.mjs?v=impact2';
import {acting} from './crown-acting.mjs';
import {optimizeActor} from './crown-avatar-detail.mjs';
// Single local character pilot for the isolated board preview.
import {idlePose,walkPose,runPose,jumpPose,JUMP} from './avatar30-motion.mjs?v=181';
export async function loadBoardActor({THREE:T,loader,character,signal,onStatus=()=>{},useAccount=true,appearance=null,previewOnly=false}){
 if(!['gece','golge'].includes(character))throw Error('Bilinmeyen karakter');
 let emotes,actor,clothes,hair,face,walking,running,closed=false;
 const warnings=[],check=()=>{if(signal?.aborted)throw new DOMException('Karakter değiştirildi','AbortError')};
 const cleanup=()=>{if(closed)return;closed=true;emotes?.dispose();running?.dispose();walking?.dispose();face?.dispose();hair?.dispose();clothes?.dispose();actor?.dispose();};
 const optional=async(name,fn)=>{try{const result=await fn();if(signal?.aborted){if(result&&result!==actor)result.dispose?.();check();}return result;}catch(e){if(signal?.aborted)throw e;warnings.push(name+': '+e.message);return null;}};
 try{
  onStatus('Karakter modeli yükleniyor…');
  const bridge=character==='gece'?await import('./gece-city-v79.mjs?v=172-perf23'):await import('./golge-city-glb.mjs?v=8');
  check();
  actor=await (character==='gece'?bridge.loadGeceCityActor:bridge.loadGolgeCityActor)({THREE:T,loader,signal,commonFaceBody:character==="gece"});check();

  if(character==='gece'){const enhanced=await optional('Face Core',async()=>{const m=await import('./gece-face-core-city.mjs?v=505');return m.loadGeceFaceCorePreview({THREE:T,loader,actor,signal,natural:true});});if(enhanced?.faceCoreActive)actor=enhanced;
   else if(actor.commonFaceBody){
    // Restore the full legacy face only when the dedicated face is unavailable.
    actor.dispose();actor=await bridge.loadGeceCityActor({THREE:T,loader,signal});
   }
  }
  if(!previewOnly&&appearance)emotes=await optional('Hareketler',async()=>{const m=await import('./avatar30-city-emotes.mjs');return m.createCityEmotes(actor)});
  check();const detail=await optional('Model ayrıntısı',()=>optimizeActor(T,actor.avatar,signal));check();onStatus('Kombin hazırlanıyor…');
  if(appearance?.character===character&&appearance.saved&&appearance.look)clothes=await optional('Maç kombini',async()=>{const m=await import('./home-wardrobe.mjs?v=15-six-collections');return m.createHomeLook(T,actor,appearance);});
  else if(useAccount)clothes=await optional('Gardırop',async()=>{const m=await import('./city-account-wardrobe.mjs?v=4');return m.mountAccountCityLook(actor,{signal});});
  if(appearance?.character===character&&appearance.preview?.hair&&!clothes?.look?.hair)hair=await optional('Maç saçı',async()=>{const m=await import('./city-hair-selection.mjs?v=7');return m.mountCityHair({THREE:T,loader,actor,character,signal,look:appearance.preview.hair});});
  else if(useAccount&&!clothes?.look?.hair)hair=await optional('Saç',async()=>{const m=await import('./city-hair-selection.mjs?v=7');return m.mountCityHair({THREE:T,loader,actor,character,signal});});
  if(appearance?.character===character&&appearance.preview?.face)face=await optional('Maç yüzü',async()=>{const m=await import('./city-face-selection.mjs?v=1');return m.mountCityFace({THREE:T,actor,character,signal,look:appearance.preview.face});});
  else if(useAccount)face=await optional('Yüz',async()=>{const m=await import('./city-face-selection.mjs?v=1');return m.mountCityFace({THREE:T,actor,character,signal});});
  check();onStatus('Hareketler hazırlanıyor…');
  if(!previewOnly&&character==='gece')walking=await optional('Mixamo yürüyüş',async()=>{const m=await import('./gece-city-walking.mjs');return m.createGeceCityWalking(actor);});
  if(!previewOnly)running=await optional('Mixamo koşu',async()=>{const m=await import('./avatar30-city-running.mjs');return m.createCityRunning(actor);});
  check();
  const root=new T.Group(),visual=new T.Group();root.name='Arena '+character;visual.name='Presentation-only body motion';root.add(visual);visual.add(actor.avatar);
  const rollAxis=new T.Vector3(),localImpact=new T.Quaternion(),impactYaw=new T.Quaternion(),inverseImpactYaw=new T.Quaternion(),impactEuler=new T.Euler(),up=new T.Vector3(0,1,0),accents=acting(T,actor.model),clips=stunts(T,actor.model);
  const scale=.94;root.scale.setScalar(scale);
  let elapsed=0,phase=0,lastMode='idle',lastAir=false,yaw=0,reachSaved=null;
  const braceBones=['shoulder_L','elbow_L','shoulder_R','elbow_R'].map(n=>actor.model.getObjectByName(n));
  const saved=braceBones.map(()=>new T.Quaternion());
  let braced=false;
  function resetBrace(){
   if(braced)braceBones.forEach((b,i)=>b?.quaternion.copy(saved[i]));
   braced=false;
  }
  const arm=['shoulder_R','elbow_R','wrist_R'].map(n=>actor.model.getObjectByName(n));
  // Reuse IK scratch objects for the lifetime of the rig.
  const armBase=[new T.Quaternion(),new T.Quaternion()],solution=new T.Quaternion();
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),delta=new T.Quaternion(),parent=new T.Quaternion();
  function restoreReach(){if(!reachSaved)return;arm[0].quaternion.copy(reachSaved[0]);arm[1].quaternion.copy(reachSaved[1]);reachSaved=null;root.updateWorldMatrix(true,true);}
  // Short visual CCD reach on the shared arm rig. Never changes gameplay or root position.
  function reach(target,weight){restoreReach();if(closed||weight<=0||arm.some(b=>!b?.isBone))return false;weight=Math.min(1,weight);reachSaved=armBase;for(let i=0;i<2;i++)armBase[i].copy(arm[i].quaternion);root.updateWorldMatrix(true,true);
   for(let pass=0;pass<4;pass++)for(const joint of [arm[1],arm[0]]){joint.getWorldPosition(a);arm[2].getWorldPosition(b);b.sub(a);c.copy(target).sub(a);if(b.lengthSq()<1e-8||c.lengthSq()<1e-8)continue;delta.setFromUnitVectors(b.normalize(),c.normalize());joint.parent.getWorldQuaternion(parent);delta.premultiply(parent.clone().invert()).multiply(parent);joint.quaternion.premultiply(delta).normalize();root.updateWorldMatrix(true,true);}
   arm.slice(0,2).forEach((joint,i)=>{const solved=solution.copy(joint.quaternion);joint.quaternion.copy(reachSaved[i]).slerp(solved,weight);});root.updateWorldMatrix(true,true);return true;
  }
  // Interpolate the rig only on changes of locomotion. All clothing follows the same bones.
  const joints=[];
  actor.model.traverse(b=>{if(b.isBone&&/shoulder|elbow|hip|thigh|knee|ankle|spine/i.test(b.name))joints.push([b,b.quaternion.clone(),b.quaternion.clone()])});
  // Three skips writing unchanged tracks. Undo our interpolated rotations
  // before sampling the next frame, including the final blend frame.
  let transition=1,blended=false;
  function restoreBlend(){
   if(blended)for(const [joint,,target] of joints)joint.quaternion.copy(target);
   blended=false;
  }
  function blendGait(dt){
   if(transition>=1)return;
   transition=Math.min(1,transition+dt/.135);
   const mix=transition*transition*(3-2*transition);
   if(mix>=1)return;
   blended=true;
   for(const [joint,from,target] of joints){
    target.copy(joint.quaternion);
    // Plant both feet on the first stationary frame, even on throttled clients.
    if(lastMode==='idle'&&!lastAir&&/hip|thigh|knee|ankle/i.test(joint.name))continue;
    joint.quaternion.slerp(from,1-mix);
   }
  }
  const duration=mode=>mode==='run'?(running?.profile?.duration||.82):mode==='walk'?(walking?.profile?.duration||actor.walkDuration||1.12):1;
  function update({front=false,dt=0,mode='idle',heading=0,speed=0,air=null,gesture=null,choreography=null}={}){
   if(closed)return;restoreReach();emotes?.restore();clips.restore();accents.restore();resetBrace();dt=Number.isFinite(dt)?Math.min(.1,Math.max(0,dt)):0;elapsed+=dt;
   // Restore the base standing pose immediately after a gait or airborne pose.
   // Keep the breathing loop alive even while an external gait overlays it.
   const airborne=!!air&&['jump','fall','land'].includes(air.kind);
   if(front||!dt)transition=1;
   else if(lastMode!==mode||lastAir!==airborne){
    for(const [joint,from] of joints)from.copy(joint.quaternion);
    transition=0;
   }
   const resetGround=!airborne&&(lastAir||(lastMode!=='idle'&&mode==='idle'));
   lastAir=airborne;
   const faceTime=reactionTime(character,elapsed,choreography,gesture);
   const idlePhase=(elapsed/3.2)%1;
   // The nested visual group leaves the authoritative pawn and actor root untouched.
   const retreat=choreography?.recoil||0;
   const bodyMotion=mode==='idle'&&!air;
   visual.position.x=bodyMotion&&choreography?.directional?choreography.recoilX:-Math.sin(heading)*retreat;
   visual.position.z=bodyMotion&&choreography?.directional?choreography.recoilZ:-Math.cos(heading)*retreat;
   visual.position.y=mode==='idle'&&!air?(choreography?.lift??0):0;
   const pitch=mode==='idle'&&!air?(choreography?.pitch??0):0;
   const rolling=choreography?.clip==='roll';
   if(rolling)visual.quaternion.setFromAxisAngle(rollAxis.set(Math.cos(heading),0,-Math.sin(heading)),pitch);
   else if(bodyMotion&&choreography?.directional){
    // Rotate additive impact accents in the actor's facing frame, not fixed world axes.
    impactYaw.setFromAxisAngle(up,heading);inverseImpactYaw.copy(impactYaw).invert();
    localImpact.setFromEuler(impactEuler.set(pitch,choreography.twist??0,choreography.lean??0));
    visual.quaternion.copy(impactYaw).multiply(localImpact).multiply(inverseImpactYaw);
   }else visual.rotation.set(pitch,choreography?.twist??0,bodyMotion?(choreography?.lean??0):0);
   if(lastMode!==mode){if(lastMode==='idle'||mode==='idle')phase=0;lastMode=mode;}
   const profile=mode==='run'?running?.profile:walking?.profile||actor.walkingProfile;
   const nominal=profile?.modelSpeed;
   const rate=Number.isFinite(nominal)&&nominal>0?Math.min(2.4,Math.max(.55,speed/(nominal*scale))):1;
   if(mode!=='idle')phase=(phase+dt*rate/duration(mode))%1;
   if(front)yaw=0;let delta=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw));yaw+=Math.max(-dt*14,Math.min(dt*14,delta*(1-Math.exp(-dt*21))));
   restoreReach();restoreBlend();running?.restore();walking?.restore();
   if(airborne){
    const u=Math.max(0,Math.min(1,Number(air.progress)||0));
    const time=air.kind==='land'?JUMP.prepare+JUMP.air+u*JUMP.land:air.kind==='fall'?JUMP.prepare+JUMP.air*.5:JUMP.prepare+u*JUMP.air;
    if(character==='gece'){actor.update({action:'jump',yaw,phase:time/JUMP.duration,faceTime,dt});}
    else{const pose=jumpPose(time,'run');pose.root=[0,0,0];if(air.kind==='fall'){for(const side of ['left','right']){pose.joints[side+'_shoulder']=[-.68,0,side==='left'?.55:-.55];pose.joints[side+'_elbow']=[-.42,0,0];}}actor.update({pose,yaw,faceTime});}
    blendGait(dt);
    if(air.kind==='fall')accents.apply({action:'tumble',force:Math.sin(u*Math.PI)});
    return;
   }
   if(character==='gece'){const action=mode==='idle'||(mode==='walk'&&walking)||(mode==='run'&&running)?'idle':mode;actor.update({action,yaw,phase:action==='idle'?idlePhase:phase,faceTime,dt,immediate:front||resetGround});if(mode==='walk'&&walking)walking.apply(phase);}
   else{const pose=mode==='run'?runPose(phase*.82):mode==='walk'?walkPose(phase*1.12):idlePose(elapsed);actor.update({pose,yaw,faceTime,walkPhase:mode==='walk'?phase:null,calibratedWalk:mode==='walk',standingIdle:mode==='idle',idlePose:mode==='idle'?pose:null});}
   if(mode==='run'&&running)running.apply(phase);
   blendGait(dt);
   if(choreography?.brace){
    braced=true;
    braceBones.forEach((bone,i)=>{
     if(!bone)return;
     saved[i].copy(bone.quaternion);
     const k=choreography.brace;
     bone.rotateX((i%2?-.72:-.49)*k);
     bone.rotateZ((i<2?1:-1)*(i%2?.16:.41)*k);
    });
   }
   if(choreography?.clip)clips.sample(choreography);
   else accents.apply(choreography);
   if(gesture&&mode==='idle')emotes?.apply(gesture.kind,gesture.age);
  }
  update({dt:0});
  return {root,character,update,reach,restoreReach,stats:{character,detail,model:true,accountLook:!!clothes,appearanceSource:appearance?'match':useAccount?'local-account':'default',faceCore:actor.faceCoreActive===true,walking:character==='golge'?'embedded':walking?'mixamo':'native',running:running?'mixamo':'fallback',warnings},dispose(){restoreReach();root.removeFromParent();cleanup();}};
 }catch(e){cleanup();throw e;}
}

// Single local character pilot for the isolated board preview.
import {idlePose,walkPose,runPose} from './avatar30-motion.mjs?v=181';
export async function loadBoardActor({THREE:T,loader,character,signal,onStatus=()=>{},useAccount=true,appearance=null}){
 if(!['gece','golge'].includes(character))throw Error('Bilinmeyen karakter');
 let actor,clothes,hair,face,walking,running,closed=false;
 const warnings=[],check=()=>{if(signal?.aborted)throw new DOMException('Karakter değiştirildi','AbortError')};
 const cleanup=()=>{if(closed)return;closed=true;running?.dispose();walking?.dispose();face?.dispose();hair?.dispose();clothes?.dispose();actor?.dispose();};
 const optional=async(name,fn)=>{try{const result=await fn();if(signal?.aborted){if(result&&result!==actor)result.dispose?.();check();}return result;}catch(e){if(signal?.aborted)throw e;warnings.push(name+': '+e.message);return null;}};
 try{
  onStatus('Karakter modeli yükleniyor…');
  const bridge=character==='gece'?await import('./gece-city-v79.mjs?v=172-perf23'):await import('./golge-city-glb.mjs?v=8');
  check();
  actor=await (character==='gece'?bridge.loadGeceCityActor:bridge.loadGolgeCityActor)({THREE:T,loader,signal});check();
  if(character==='gece'){const enhanced=await optional('Face Core',async()=>{const m=await import('./gece-face-core-city.mjs?v=505');return m.loadGeceFaceCorePreview({THREE:T,loader,actor,signal,natural:true});});if(enhanced)actor=enhanced;}
  check();onStatus('Kombin hazırlanıyor…');
  if(appearance?.character===character&&appearance.saved&&appearance.look)clothes=await optional('Maç kombini',async()=>{const m=await import('./home-wardrobe.mjs?v=2');return m.createHomeLook(T,actor,appearance);});
  else if(useAccount)clothes=await optional('Gardırop',async()=>{const m=await import('./city-account-wardrobe.mjs?v=4');return m.mountAccountCityLook(actor,{signal});});
  if(appearance?.character===character&&appearance.preview?.hair&&!clothes?.look?.hair)hair=await optional('Maç saçı',async()=>{const m=await import('./city-hair-selection.mjs?v=7');return m.mountCityHair({THREE:T,loader,actor,character,signal,look:appearance.preview.hair});});
  else if(useAccount&&!clothes?.look?.hair)hair=await optional('Saç',async()=>{const m=await import('./city-hair-selection.mjs?v=7');return m.mountCityHair({THREE:T,loader,actor,character,signal});});
  if(appearance?.character===character&&appearance.preview?.face)face=await optional('Maç yüzü',async()=>{const m=await import('./city-face-selection.mjs?v=1');return m.mountCityFace({THREE:T,actor,character,signal,look:appearance.preview.face});});
  else if(useAccount)face=await optional('Yüz',async()=>{const m=await import('./city-face-selection.mjs?v=1');return m.mountCityFace({THREE:T,actor,character,signal});});
  check();onStatus('Hareketler hazırlanıyor…');
  if(character==='gece')walking=await optional('Mixamo yürüyüş',async()=>{const m=await import('./gece-city-walking.mjs');return m.createGeceCityWalking(actor);});
  running=await optional('Mixamo koşu',async()=>{const m=await import('./avatar30-city-running.mjs');return m.createCityRunning(actor);});
  check();
  const root=new T.Group();root.name='Arena '+character;root.add(actor.avatar);
  const scale=.94;root.scale.setScalar(scale);
  let elapsed=0,phase=0,lastMode='idle',yaw=0;
  const duration=mode=>mode==='run'?(running?.profile?.duration||.82):mode==='walk'?(walking?.profile?.duration||actor.walkDuration||1.12):1;
  function update({dt=0,mode='idle',heading=0,speed=0}={}){
   if(closed)return;dt=Math.min(.1,Math.max(0,dt));elapsed+=dt;
   if(lastMode!==mode){phase=0;lastMode=mode;}
   const profile=mode==='run'?running?.profile:walking?.profile||actor.walkingProfile;
   const nominal=profile?.modelSpeed;
   const rate=Number.isFinite(nominal)&&nominal>0?Math.min(2.4,Math.max(.55,speed/(nominal*scale))):1;
   if(mode!=='idle')phase=(phase+dt*rate/duration(mode))%1;
   let delta=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw));yaw+=Math.max(-dt*14,Math.min(dt*14,delta));
   running?.restore();walking?.restore();
   if(character==='gece'){actor.update({action:mode==='idle'?'idle':mode==='walk'&&walking||mode==='run'&&running?'idle':mode,yaw,phase,faceTime:elapsed,dt});if(mode==='walk'&&walking)walking.apply(phase);}
   else{const pose=mode==='run'?runPose(phase*.82):mode==='walk'?walkPose(phase*1.12):idlePose(elapsed);actor.update({pose,yaw,faceTime:elapsed,walkPhase:mode==='walk'?phase:null,calibratedWalk:mode==='walk',standingIdle:mode==='idle',idlePose:mode==='idle'?pose:null});}
   if(mode==='run'&&running)running.apply(phase);
  }
  update({dt:0});
  return {root,character,update,stats:{character,model:true,accountLook:!!clothes,appearanceSource:appearance?'match':useAccount?'local-account':'default',faceCore:actor.faceCoreActive===true,walking:character==='golge'?'embedded':walking?'mixamo':'native',running:running?'mixamo':'fallback',warnings},dispose(){root.removeFromParent();cleanup();}};
 }catch(e){cleanup();throw e;}
}

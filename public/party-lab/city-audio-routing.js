/* City-specific audio routing. Approved local assets only; disabled until configured.
 * No sound generation. No changes to world, network or game state.
 */
(function(root){
'use strict';
const scenes=Object.freeze({'shop-interior':'fashion','fish-shop-interior':'fish-shop','game-center-interior':'arcade','butcher-interior':'butcher','grocery-interior':'grocery','cafe-interior':'cafe','cinema-interior':'cinema'});
function phaseKey(phase){return phase==='Gece'?'night':phase==='Altın saat'||phase==='Gün batımı'?'golden':'day'}
function sceneKey(scene,phase){return scene==='city'||scene==='forest'?scene+'.'+phaseKey(phase):scenes[scene]||(/^home(?:$|[-_])/.test(scene||'')?'home':'interior')}
function create(config={},options={}){
 const engine=root.KEKIPCityAudio.create(config.assets||{},options);
 const routes=config.routes||{},active=new Map(),actors=new Map();let enabled=false,disposed=false,scene=null,lastUpdate=0,desired=null,revision=0,lastPhase=null,birdAt=0,cafeAt=0,lastFish=null,lastBite=false,lastResult=null;
 const ids=key=>{const x=routes[key];return (Array.isArray(x)?x:typeof x==='string'?[x]:[]).filter(id=>engine.has(id))};
 const choose=(key,previous)=>{const a=ids(key);if(!a.length)return null;const b=a.filter(x=>x!==previous);const pool=b.length?b:a;return pool[Math.floor(Math.random()*pool.length)]};
 function event(key,opt={}){if(!enabled||disposed)return Promise.resolve(false);const a=ids(key);return a.length?Promise.resolve().then(()=>engine.playVariant(key,a,opt)).catch(()=>false):Promise.resolve(false)}
 async function layer(slot,key,opt={},force=false){
  const previous=active.get(slot);if(!force&&previous?.key===key&&(!previous.retryAt||root.performance.now()<previous.retryAt))return;
  const id=choose(key,previous?.id);const record={key,id};active.set(slot,record);
  if(!id){engine.stopLayer(slot,opt.fade??1.5);return}
  const ok=await Promise.resolve().then(()=>engine.setLayer(slot,id,opt)).catch(()=>false);if(!ok&&active.get(slot)===record)record.retryAt=root.performance.now()+5000
 }
 async function unlock(){if(disposed)return false;if(enabled)return true;enabled=await engine.resume();if(enabled){active.clear();if(desired)refresh(desired,true)}return enabled}
 function refresh(snapshot,force=false){
  if(!snapshot||disposed)return;desired=snapshot;
  if(!enabled)return;
  const {scene:next,phase,x,y,t,pond}=snapshot;if(!force&&Number.isFinite(t)&&t-lastUpdate<80)return;lastUpdate=t||0;
  if(Number.isFinite(x)&&Number.isFinite(y))engine.setListener(x,y);
  if(scene!==next){const old=scene;scene=next;actors.clear();revision++;if(old!==null){void event(next==='city'||next==='forest'?'door.close':'door.open',{cooldown:.65});lastFish=null;lastBite=false;lastResult=null}}
  const cabin=next?.endsWith(':cabin'),island=!cabin&&next?.startsWith('island:'),k=sceneKey(cabin?'home':island?'forest':next,phase),light=phaseKey(phase),outside=island||next==='city'||next==='forest';
  if(outside&&lastPhase!==null&&lastPhase!==light&&light==='night')void event('day.night',{cooldown:3});lastPhase=light;
  void layer('music','music.'+k,{fade:2,loop:true});
  void layer('ambience','ambience.'+k,{fade:2,loop:true});
  void layer('night-bird',outside&&light==='night'?'ambience.night-bird':'none',{fade:2,loop:true,volume:.55});
  const clock=Number.isFinite(t)?t:root.performance.now();if(outside&&light!=='night'&&clock>=birdAt){birdAt=clock+18000+Math.random()*14000;void event('ambience.birds',{cooldown:12})}
  if(next==='cafe-interior'&&snapshot.cafe&&clock>=cafeAt){cafeAt=clock+35000+Math.random()*30000;void event('cafe.pour',{volume:.3,position:{x:snapshot.cafe.x,z:snapshot.cafe.y,near:1,far:7},cooldown:25});}
  const f=snapshot.fishing;if(f){if(f.phase!==lastFish){if(f.phase==='cast')void event('fish.cast');if(lastFish==='cast'&&f.phase==='idle')void event('fish.splash');if(f.phase==='failed'||f.phase==='disappointed'){if(!['failed','disappointed'].includes(lastFish))void event('fish.fail')}lastFish=f.phase}if(f.bite&&!lastBite)void event('fish.bite');lastBite=!!f.bite;if(f.resultKind==='success'&&['display','done'].includes(f.phase)&&lastResult!=='success'){lastResult='success';void event(['legendary','mythic'].includes(f.rarity)?'reward.special':['rare','epic'].includes(f.rarity)?'fish.rare':'fish.success')}if(f.phase==='cast')lastResult=null;void layer('reel',f.phase==='reel'?'ambience.reel':'none',{fade:.12,loop:true})}else{lastFish=null;lastBite=false;lastResult=null;void layer('reel','none',{fade:.12})}
  if((island||next==='city')&&pond&&Number.isFinite(pond.x)&&Number.isFinite(pond.y)){
   const key='ambience.pond.'+phaseKey(phase),fallback=ids(key).length?key:'ambience.pond';
   void layer('pond',fallback,{fade:1.5,loop:true,position:{x:pond.x,z:pond.y,near:2,far:14}});
  }else{if(active.has('pond')){active.delete('pond');engine.stopLayer('pond',1.2)}}
  const now=Number.isFinite(t)?t:root.performance.now();for(const [id,s] of actors)if(now-s.at>2500)actors.delete(id)
 }
 function motion(s){
  if(!enabled||disposed||!s||!s.id||!Number.isFinite(s.x)||!Number.isFinite(s.y))return;
  const now=Number.isFinite(s.t)?s.t:root.performance.now(),id=String(s.id),prior=actors.get(id),mode=s.mode,phase=Number.isFinite(s.phase)?((s.phase%1)+1)%1:null,action=['idle','walk','run','moving','standing'].includes(s.action)?null:s.action==='runJump'?'jump':s.action||null,step=phase===null?null:Math.floor(phase*2),surface=['stone','grass','wood','carpet','gravel','leaves','mud','generic'].includes(s.surface)?s.surface:'generic';
  const state={mode,action,step,phase,at:now};actors.set(id,state);if(actors.size>48)actors.delete(actors.keys().next().value);
  if(!prior||now-prior.at>500)return;
  const opt={emitter:id,cooldown:.12,...(s.local?{}:{position:{x:s.x,z:s.y,near:1,far:10}})};
  if(['sit','seated'].includes(action)&&!['sit','seated'].includes(prior.action)){void event('seat.sit',opt);return}
  if(action==='jump'&&prior.action!=='jump'){void event('jump.'+surface,opt);return}
  if(prior.action==='jump'&&action!=='jump'){void event('land.'+surface,opt);return}
  if(['clap','cheer'].includes(action)&&prior.action!==action){void event('emote.'+action,opt);return}
  if(action||!['walk','run'].includes(mode)||prior.mode!==mode||step===null||prior.step===null||step===prior.step)return;
  void event('step.'+surface+'.'+mode,opt)
 }
 function stop(){enabled=false;active.clear();actors.clear();lastFish=null;lastBite=false;lastResult=null;return engine.suspend()}
 async function resume(){return unlock()}
 async function dispose(){disposed=true;enabled=false;active.clear();actors.clear();await engine.dispose()}
 return Object.freeze({unlock,refresh,motion,event,stop,resume,dispose,getSettings:engine.getSettings,setSettings:engine.setSettings,isEnabled:()=>enabled,hasAssets:()=>Object.keys(config.assets||{}).some(id=>engine.has(id))})
}
root.KEKIPCityAudioRouting=Object.freeze({create,phaseKey,sceneKey});
})(typeof window!=='undefined'?window:globalThis);


/* City-specific audio routing. Approved local assets only; disabled until configured.
 * No sound generation. No changes to world, network or game state.
 */
(function(root){
'use strict';
const scenes=Object.freeze({'shop-interior':'fashion','fish-shop-interior':'fish-shop','game-center-interior':'arcade','butcher-interior':'butcher','grocery-interior':'grocery','cafe-interior':'cafe','cinema-interior':'cinema'});
function phaseKey(phase){return phase==='Gece'?'night':phase==='Altın saat'||phase==='Gün batımı'?'golden':'day'}
function sceneKey(scene,phase){return scene==='city'||scene==='forest'?scene+'.'+phaseKey(phase):scenes[scene]||(/^home[-_]/.test(scene||'')?'home':'interior')}
function create(config={},options={}){
 const engine=root.KEKIPCityAudio.create(config.assets||{},options);
 const routes=config.routes||{},active=new Map(),actors=new Map();let enabled=false,disposed=false,scene=null,lastUpdate=0,desired=null,revision=0;
 const ids=key=>{const x=routes[key];return (Array.isArray(x)?x:typeof x==='string'?[x]:[]).filter(id=>engine.has(id))};
 const choose=(key,previous)=>{const a=ids(key);if(!a.length)return null;const b=a.filter(x=>x!==previous);const pool=b.length?b:a;return pool[Math.floor(Math.random()*pool.length)]};
 function event(key,opt={}){if(!enabled||disposed)return Promise.resolve(false);const a=ids(key);return a.length?engine.playVariant(key,a,opt):Promise.resolve(false)}
 async function layer(slot,key,opt={},force=false){
  const previous=active.get(slot);if(!force&&previous?.key===key&&(!previous.retryAt||root.performance.now()<previous.retryAt))return;
  const id=choose(key,previous?.id);const record={key,id};active.set(slot,record);
  if(!id){engine.stopLayer(slot,opt.fade??1.5);return}
  const ok=await engine.setLayer(slot,id,opt);if(!ok&&active.get(slot)===record)record.retryAt=root.performance.now()+5000
 }
 async function unlock(){if(disposed)return false;if(enabled)return true;enabled=await engine.resume();if(enabled){active.clear();if(desired)refresh(desired,true)}return enabled}
 function refresh(snapshot,force=false){
  if(!snapshot||disposed)return;desired=snapshot;
  if(!enabled)return;
  const {scene:next,phase,x,y,t,pond}=snapshot;if(!force&&Number.isFinite(t)&&t-lastUpdate<80)return;lastUpdate=t||0;
  if(Number.isFinite(x)&&Number.isFinite(y))engine.setListener(x,y);
  if(scene!==next){const old=scene;scene=next;actors.clear();revision++;if(old!==null)event('scene.transition',{cooldown:.25})}
  const k=sceneKey(next,phase);
  void layer('music','music.'+k,{fade:2,loop:true});
  void layer('ambience','ambience.'+k,{fade:2,loop:true});
  if(next==='city'&&pond&&Number.isFinite(pond.x)&&Number.isFinite(pond.y)){
   const key='ambience.pond.'+phaseKey(phase),fallback=ids(key).length?key:'ambience.pond';
   void layer('pond',fallback,{fade:1.5,loop:true,position:{x:pond.x,z:pond.y,near:2,far:14}});
  }else{if(active.has('pond')){active.delete('pond');engine.stopLayer('pond',1.2)}}
  const now=Number.isFinite(t)?t:root.performance.now();for(const [id,s] of actors)if(now-s.at>2500)actors.delete(id)
 }
 function motion(s){
  if(!enabled||disposed||!s||!s.id||!Number.isFinite(s.x)||!Number.isFinite(s.y))return;
  const now=Number.isFinite(s.t)?s.t:root.performance.now(),id=String(s.id),prior=actors.get(id),mode=s.mode,phase=Number.isFinite(s.phase)?((s.phase%1)+1)%1:null,action=s.action||null,step=phase===null?null:Math.floor(phase*2),surface=['stone','grass','wood'].includes(s.surface)?s.surface:'stone';
  const state={mode,action,step,phase,at:now};actors.set(id,state);if(actors.size>48)actors.delete(actors.keys().next().value);
  if(!prior||now-prior.at>500)return;
  const opt={emitter:id,cooldown:.12,...(s.local?{}:{position:{x:s.x,z:s.y,near:1,far:10}})};
  if(action==='jump'&&prior.action!=='jump'){void event('jump.'+surface,opt);return}
  if(prior.action==='jump'&&action!=='jump'){void event('land.'+surface,opt);return}
  if(['clap','cheer'].includes(action)&&prior.action!==action){void event('emote.'+action,opt);return}
  if(action||!['walk','run'].includes(mode)||prior.mode!==mode||step===null||prior.step===null||step===prior.step)return;
  void event('step.'+surface+'.'+mode,opt)
 }
 function stop(){enabled=false;active.clear();actors.clear();return engine.suspend()}
 async function resume(){return unlock()}
 async function dispose(){disposed=true;enabled=false;active.clear();actors.clear();await engine.dispose()}
 return Object.freeze({unlock,refresh,motion,event,stop,resume,dispose,getSettings:engine.getSettings,setSettings:engine.setSettings,isEnabled:()=>enabled,hasAssets:()=>Object.keys(config.assets||{}).some(id=>engine.has(id))})
}
root.KEKIPCityAudioRouting=Object.freeze({create,phaseKey,sceneKey});
})(typeof window!=='undefined'?window:globalThis);

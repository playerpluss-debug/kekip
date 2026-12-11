// Opt-in persistent fishing mode. The offline pilot remains independent.
import {createFishingPresentation} from './avatar30-fishing-reward.mjs?v=6';
import {createFishTracking,trackingRandom} from './avatar30-fish-tracking.mjs?v=2';
async function requestRound(action,body){
 const res=await fetch('/api/city/fishing/round/'+action,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 const data=await res.json();if(!res.ok)throw Object.assign(new Error(data.error||'Balıkçılık bağlantısı kurulamadı.'),{status:res.status});return data;
}
export function createPersistentFishingRound(profiles,{request=requestRound,now=()=>performance.now()}={}){
 const clock=createFishingPresentation(profiles);
 let generation=0,waterBody='pond',position=null,roundId=null,biteAt=0,biteEnd=0,game=null,held=false,lastHeld=false,events=[],pending=null,error=null,saved=false,hookedAt=0,loadout=null;
 const remoteCancel=id=>{if(id)Promise.resolve(request('cancel',{id})).catch(()=>{});};
 function snapshot(){
  const s=clock.snapshot(),t=now(),bite=!pending&&!game&&!!roundId&&s.phase==='idle'&&t>=biteAt&&t<biteEnd;
  return Object.freeze({...s,waterBody,bite,biteRemaining:bite?(biteEnd-t)/1000:0,challenge:game&&!game.snapshot().result?game.snapshot():null,pending,error,saved,loadout,persistent:true});
 }
 function reset(){game=null;held=lastHeld=false;events=[];pending=null;error=null;saved=false;roundId=null;loadout=null;}
 function cancel(){const id=roundId;generation++;reset();clock.cancel();remoteCancel(id);}
 function start(habitat=waterBody,entry=position){
  if(pending||!['ready','done'].includes(clock.snapshot().phase)||!entry||!Number.isFinite(entry.x)||!Number.isFinite(entry.y))return false;
  const g=++generation;reset();waterBody=habitat;position={x:entry.x,y:entry.y,online:entry.online===true};pending='start';
  Promise.resolve(request('start',{position,online:position.online})).then(r=>{
   if(g!==generation){remoteCancel(r.id);return;}
   roundId=r.id;loadout=r.loadout??null;waterBody=r.habitat;biteAt=now()+r.biteInMs;biteEnd=biteAt+r.biteWindowMs;pending=null;clock.start();
  }).catch(e=>{if(g===generation){pending=null;error=e.message||'Olta atılamadı.';}});
  return true;
 }
 function input(){
  const s=snapshot();if(pending||game)return 'busy';if(s.phase==='ready'||s.phase==='done')return start()?'cast':'busy';
  if(!s.bite)return 'early';const g=generation,id=roundId;pending='hook';
  async function hookRequest(){try{return await request('hook',{id});}catch(e){if(e.status&&e.status<500)throw e;return request('hook',{id});}}
  hookRequest().then(r=>{
   if(g!==generation)return;game=createFishTracking(r.candidate,{random:trackingRandom(r.seed)});held=lastHeld=false;events=[];hookedAt=now();pending=null;
  }).catch(e=>{if(g!==generation)return;pending=null;error=e.message;remoteCancel(id);roundId=null;clock.resolve({success:false});});
  return 'challenge';
 }
 function setHeld(v){held=!!game&&!game.snapshot().result&&!!v;return held;}
 function finish(){
  const g=generation,id=roundId,payload={id,ticks:game.snapshot().tick,events:[...events]};pending='save';game=null;held=false;
  async function submit(){try{return await request('finish',payload);}catch(e){if(e.status&&e.status<500&&e.status!==409)throw e;return request('finish',payload);}}
  submit().then(r=>{if(g!==generation)return;pending=null;saved=!!r.success;clock.resolve(r.success?{success:true,fish:r.fish}:{success:false});}).catch(e=>{if(g!==generation)return;pending=null;error=(e.message||'Balık kaydedilemedi.')+' · Envanterini kontrol et.';remoteCancel(id);roundId=null;clock.resolve({success:false});});
 }
 function update(dt){
  const s=clock.update(dt);
  if(game&&now()-hookedAt>55000){const id=roundId;game=null;held=false;roundId=null;error='Mini oyun süresi doldu.';remoteCancel(id);clock.resolve({success:false});return snapshot();}
  if(game){
   const q=game.snapshot(),maxTicks=Math.max(0,Math.floor((now()-hookedAt)*120/1000)),n=Math.min(12,Math.max(0,maxTicks-q.tick));
   if(n){
    if(held!==lastHeld){events.push({tick:q.tick,held});game.setHeld(held);lastHeld=held;}
    game.advanceTicks(n);
    if(game.snapshot().result)finish();
   }
  }else if(!pending&&roundId&&s.phase==='idle'&&now()>=biteEnd){remoteCancel(roundId);roundId=null;clock.resolve({success:false});}
  return snapshot();
 }
 return Object.freeze({start,input,setHeld,update,snapshot,cancel});
}

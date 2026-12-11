'use strict';
// Server-issued, time-bounded rounds. Clients submit controls, never a fish
// or an outcome. Replay validation is not a proof that a human played.
const crypto=require('crypto');
const {recordVerifiedCatch}=require('./city-fishing-book');
const {prepareCast}=require('./city-fishing-equipment');
const world=require('./public/party-lab/city-world-1301.js');
const error=(message,status=400)=>Object.assign(new Error(message),{status});
const engine=()=>import('./public/party-lab/avatar30-fish-tracking.mjs');
const catalog=()=>import('./public/party-lab/avatar30-fish-catalog.mjs');
const secureRandom=()=>crypto.randomInt(0,0x100000000)/0x100000000;
function createFishingRounds({now=Date.now,random=secureRandom,seed=()=>crypto.randomBytes(4).readUInt32LE(),uuid=crypto.randomUUID,save=recordVerifiedCatch,gear=prepareCast,city=null,shore=position=>world.fishingShoreTarget(position)}={}){
 const rounds=new Map(),cooldowns=new Map(),starting=new Set();
 function sweep(t){for(const [id,r] of rounds)if(!r.saving&&t>r.expiresAt){if(r.online)city?.updateFishing(id,r.session,r.id,'cancel');rounds.delete(id);}for(const [id,until] of cooldowns)if(t>=until)cooldowns.delete(id);}
 function owned(accountId,session,roundId){const t=now();sweep(t);const r=rounds.get(accountId);if(!r||r.session!==session||r.id!==roundId)throw error('Balıkçılık turu bulunamadı.',404);if(r.online&&!r.saved){const p=city?.fishingPosition(accountId,session);if(!p||p.denied||p.id!==r.cityId||p.scene!=='city'||p.fishingId!==r.id)throw error('Şehir bağlantısı sona erdi.',409);}return r;}
 async function start(accountId,session,position,db,requireOnline=false){
  const t=now();sweep(t);const oldOnline=rounds.get(accountId);if(oldOnline?.online&&!oldOnline.saving&&!oldOnline.saved){const p=city?.fishingPosition(accountId,oldOnline.session);if(!p||p.denied||p.id!==oldOnline.cityId||p.fishingId!==oldOnline.id)rounds.delete(accountId);}if(rounds.get(accountId)?.phase==='finished'&&!cooldowns.has(accountId)){const old=rounds.get(accountId);if(old.online)city?.updateFishing(accountId,old.session,old.id,'cancel');rounds.delete(accountId);}if(rounds.size+starting.size>=512&&!rounds.has(accountId))throw error('Balıkçılık şu anda yoğun.',429);
  if(rounds.has(accountId)||cooldowns.has(accountId)||starting.has(accountId))throw error('Önce mevcut turu tamamla veya biraz bekle.',409);
  if(!position||!Number.isFinite(position.x)||!Number.isFinite(position.y)||position.x<0||position.y<0||position.x>128||position.y>128)throw error('Geçersiz kıyı konumu.');
  const online=city?.fishingPosition(accountId,session);if(requireOnline&&!online)throw error('Parti şehri bağlantısı bulunamadı.',409);if(online?.denied)throw error('Bu şehir oturumu farklı bir cihazda açık.',409);if(online&&online.scene!=='city')throw error('Balık tutmak için şehre dön.',409);
  const target=shore(online||position);if(!target||!['pond','sea'].includes(target.waterBody))throw error('Olta atmak için kıyıya yaklaş.');
  starting.add(accountId);let reserved=false,roundId=uuid();try{
  const {rollCityFish}=await catalog();
  if(online){if(!city.beginFishing(accountId,session,roundId,target,null,20000))throw error('Kıyıda sabit dur ve tekrar dene.',409);reserved=true;}
  const loadout=await gear(db,accountId);
  const startedAt=now(),biteAt=startedAt+Math.round((3500+Math.floor(random()*2500))*loadout.biteFactor);
  const r={id:roundId,session,online:!!online,cityId:online?.id,habitat:target.waterBody,fish:rollCityFish(target.waterBody,random),seed:seed()>>>0,loadout,biteAt,expiresAt:biteAt+2500,phase:'waiting'};
  if(online&&!city.updateFishing(accountId,session,r.id,'cast',Math.max(1000,r.expiresAt-startedAt),loadout.rod))throw error('Kıyıda sabit dur ve tekrar dene.',409);
  rounds.set(accountId,r);cooldowns.set(accountId,startedAt+7500);
  return {id:r.id,habitat:r.habitat,biteInMs:biteAt-now(),biteWindowMs:2500,loadout};
  }catch(e){if(reserved)city.updateFishing(accountId,session,roundId,'cancel');throw e;}finally{starting.delete(accountId);}
 }
 async function hook(accountId,session,id){
  const r=owned(accountId,session,id),t=now();if(r.phase==='tracking')return {id:r.id,seed:r.seed,candidate:{id:r.fish.id,difficulty:r.fish.difficulty,zoneBonus:r.loadout.zoneBonus},maxTicks:5400};if(r.phase!=='waiting')throw error('Tur zaten başladı.',409);
  if(t<r.biteAt-150)throw error('Balık henüz oltaya vurmadı.',409);
  if(r.online&&!city.updateFishing(accountId,session,id,'idle',60000))throw error('Şehirdeki av sona erdi.',409);
  r.phase='tracking';r.hookedAt=t;r.expiresAt=t+60000;
  return {id:r.id,seed:r.seed,candidate:{id:r.fish.id,difficulty:r.fish.difficulty,zoneBonus:r.loadout.zoneBonus},maxTicks:5400};
 }
 async function finish(db,accountId,session,id,payload){
  const r=owned(accountId,session,id);if(r.saved)return r.saved;if(r.saving)throw error('Kayıt sürüyor.',409);
  if(r.phase!=='tracking')throw error('Mini oyun başlamadı.',409);
  const {ticks,events}=payload??{};
  if(!Number.isSafeInteger(ticks)||ticks<1||ticks>5400||!Array.isArray(events)||events.length>1200)throw error('Geçersiz kontrol kaydı.');
  const elapsed=now()-r.hookedAt;if(ticks/120*1000>elapsed+250)throw error('Tur süresi geçersiz.');
  let last=-1,held=false;
  for(const e of events){if(!e||!Number.isSafeInteger(e.tick)||e.tick<0||e.tick>=ticks||e.tick<=last||typeof e.held!=='boolean'||e.held===held)throw error('Geçersiz kontrol sırası.');last=e.tick;held=e.held;}
  const {createFishTracking,trackingRandom}=await engine();
  if(rounds.get(accountId)!==r||r.phase!=='tracking'||r.saving)throw error('Tur artık geçerli değil.',409);
  const game=createFishTracking({...r.fish,zoneBonus:r.loadout.zoneBonus},{random:trackingRandom(r.seed)});let cursor=0;
  for(const e of events){game.advanceTicks(e.tick-cursor);if(game.snapshot().result)throw error('Tur bitiminden sonra kontrol gönderildi.');game.setHeld(e.held);cursor=e.tick;}
  game.advanceTicks(ticks-cursor);const result=game.snapshot();
  if(result.tick!==ticks||!result.result)throw error('Tur henüz tamamlanmadı.');
  if(result.result!=='success'){if(r.online)city.updateFishing(accountId,session,id,'failed',5200);r.phase='finished';r.saved={success:false};r.expiresAt=now()+10000;return r.saved;}
  owned(accountId,session,id);r.saving=true;try{await save(db,accountId,r.id,r.fish);if(r.online)city.updateFishing(accountId,session,id,'reel',6500,null,r.fish);r.phase='finished';r.saved={success:true,fish:r.fish,inventoryId:'fish:'+r.id};r.expiresAt=now()+30000;return r.saved;}finally{r.saving=false;}
 }
 function cancel(accountId,session,id){sweep(now());const r=rounds.get(accountId);if(!r||r.session!==session||r.id!==id)throw error('Balıkçılık turu bulunamadı.',404);if(r.saving)throw error('Kayıt sürüyor.',409);if(r.online)city.updateFishing(accountId,session,id,'cancel');rounds.delete(accountId);return {ok:true};}
 return {start,hook,finish,cancel};
}
function attachCityFishingRounds(app,accounts,{city=null}={}){
 const express=require('express'),rounds=createFishingRounds({city}),json=express.json({limit:'48kb'});
 // Opt-in until browser integration is validated; no impact on existing pilot.
 const route=(path,fn)=>app.post('/api/city/fishing/round/'+path,json,async(req,res)=>{
  try{res.set('Cache-Control','no-store');accounts.safeRequest(req);if(process.env.KEKIP_FISHING_REWARDS_ENABLED!=='true')throw error('Kalıcı balıkçılık henüz etkin değil.',503);
   const db=await accounts.database(),a=await accounts.requireAccount(db,req),session=accounts.sessionToken(req);
   if(!session)throw error('Oturum bulunamadı.',401);
   res.json(await fn(db,a.id,session,req.body??{}));
  }catch(e){res.status(e.status||503).json({error:e.status?e.message:'Balıkçılık kaydı şu anda işlenemiyor.'});}
 });
 route('start',(db,a,s,b)=>rounds.start(a,s,b.position,db,b.online===true));
 route('hook',(_db,a,s,b)=>rounds.hook(a,s,b.id));
 route('finish',(db,a,s,b)=>rounds.finish(db,a,s,b.id,b));
 route('cancel',(_db,a,s,b)=>rounds.cancel(a,s,b.id));
}
module.exports={createFishingRounds,attachCityFishingRounds};

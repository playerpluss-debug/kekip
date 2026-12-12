'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createFishingRounds}=require('../city-fishing-rounds');
const {priceFish,PRICE_RANGES}=require('../city-fish-sales');
const catalog=()=>import('../public/party-lab/avatar30-fish-catalog.mjs');
const tracking=()=>import('../public/party-lab/avatar30-fish-tracking.mjs');

test('all twelve fish and all three rod bonuses: tracking wins, idle escapes',async()=>{
 const {FISH_CATALOG}=await catalog(),{createFishTracking,trackingRandom}=await tracking();
 for(const f of FISH_CATALOG)for(const zoneBonus of [0,.035,.065])for(const follow of [true,false]){
  const game=createFishTracking({...f,zoneBonus},{random:trackingRandom(123)});let prev=.5;
  for(let i=0;i<5400&&!game.snapshot().result;i++){
   const q=game.snapshot(),v=(q.center-prev)*120;prev=q.center;game.setHeld(follow&&q.fish>q.center+v*.075);game.advanceTicks(1);
  }
  assert.equal(game.snapshot().result,follow?'success':'escaped',f.id+' '+zoneBonus+' '+follow);
 }
});
test('server quotes obey all species price bounds',async()=>{
 const {FISH_CATALOG}=await catalog();
 for(const f of FISH_CATALOG){assert.equal(priceFish(f,f.minLength*10),PRICE_RANGES[f.rarity][0]);assert.equal(priceFish(f,f.maxLength*10),PRICE_RANGES[f.rarity][1]);}
});
test('persistent client recovers a lost hook reply and grants once',async()=>{
 const {createPersistentFishingRound}=await import('../public/party-lab/avatar30-fishing-persistent.mjs');
 let t=0,writes=0,hooks=0,finished=null;
 const service=createFishingRounds({now:()=>t,random:()=>.1,seed:()=>123,uuid:()=> 'round-a',gear:async()=>({rod:'river_rod',zoneBonus:.035,biteFactor:.8}),shore:()=>({waterBody:'pond'}),save:async()=>{writes++;}});
 const request=async(action,b)=>{
  if(action==='start')return service.start('a','s',b.position,{},b.online);
  if(action==='hook'){const r=await service.hook('a','s',b.id);if(++hooks===1)throw Error('Simulated dropped response');return r;}
  if(action==='finish'){finished=b;return service.finish({},'a','s',b.id,b);}
  return service.cancel('a','s',b.id);
 };
 const profiles=Object.fromEntries(['cast','idle','reel','failed'].map(k=>[k,{duration:1}]));
 const round=createPersistentFishingRound(profiles,{request,now:()=>t});
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 assert.equal(round.start('pond',{x:1,y:2}),true);await flush();await flush();
 // Wait for the dynamic catalog import and the start reply, without advancing fake time.
 for(let i=0;i<1000&&round.snapshot().pending;i++)await flush();
 assert.equal(round.snapshot().phase,'cast');
 for(let i=0;i<200&&!round.snapshot().bite;i++){t+=25;round.update(.025);}
 assert.equal(round.snapshot().bite,true);round.input();
 for(let i=0;i<1000&&round.snapshot().pending;i++)await flush();
 assert.equal(hooks,2);assert.ok(round.snapshot().challenge);
 let prev=.5;
 for(let i=0;i<1800&&round.snapshot().challenge;i++){const q=round.snapshot().challenge,v=(q.center-prev)/.025;prev=q.center;round.setHeld(q.fish>q.center+v*.075);t+=25;round.update(.025);}
 for(let i=0;i<1000&&round.snapshot().pending;i++)await flush();
 assert.equal(round.snapshot().saved,true);assert.equal(writes,1);
 assert.ok(finished);await service.finish({},'a','s',finished.id,finished);assert.equal(writes,1);
 for(let i=0;i<50;i++){t+=25;round.update(.025);}
 assert.equal(round.snapshot().rewardFish?.id,'tetra');
});
test('online cast cannot fall back to client position after disconnect',async()=>{
 const service=createFishingRounds({city:{fishingPosition:()=>null},shore:()=>({waterBody:'pond'}),gear:async()=>({rod:'bamboo_rod',zoneBonus:0,biteFactor:1})});
 await assert.rejects(service.start('a','s',{x:1,y:2},{},true),e=>e.status===409);
});

test('normal city and Face Core preserve inventory-backed fishing without extra URL flags',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public/party-lab/city.html'),'utf8');
 const source=['city22Requested','cityAvatarParams','cityGeceRequested','cityFishingPersistent','cityFishingPilot'].map(name=>{
  const line=html.match(new RegExp('const '+name+'=[^;]+;'));
  assert.ok(line,'Missing city flag '+name);return line[0];
 }).join('\n');
 const flags=search=>new Function('location',source+'\nreturn {cityFishingPersistent,cityFishingPilot};')({search});
 for(const search of ['', '?facecore=1','?fishrewards=1','?facecore=1&fishrewards=1']){
  assert.deepEqual(flags(search),{cityFishingPersistent:true,cityFishingPilot:true},search);
 }
 assert.deepEqual(flags('?fishpilot=1'),{cityFishingPersistent:false,cityFishingPilot:true});
 for(const search of ['?fishrewards=0','?avatar22=1','?avatar30=1'])assert.deepEqual(flags(search),{cityFishingPersistent:false,cityFishingPilot:false},search);
});

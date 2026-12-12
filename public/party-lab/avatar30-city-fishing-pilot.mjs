// Offline fishing pilot. No inventory, currency or network writes.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {GLTFLoader} from 'https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0';
import {createCityFishing} from './avatar30-city-fishing.mjs?v=7';
import {createFishingEquipment} from './avatar30-fishing-equipment.mjs?v=7';
import {createFishingPresentation} from './avatar30-fishing-reward.mjs?v=6';
import {createFishDisplay} from './avatar30-fish-display.mjs?v=2';
import {FISH_CATALOG,rollCityFish} from './avatar30-fish-catalog.mjs?v=1';
import {createPersistentFishingRound} from './avatar30-fishing-persistent.mjs?v=5';
import {buildFishingRodVariant} from './avatar30-fishing-rod-variants.mjs?v=1';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const fishList=FISH_CATALOG;
// Shared immutable downloads. Only the rod and motion data are required
// to prepare the fishing rig. A remote actor never downloads all 12 fish.
const assetRoot=new URL('./city-art/fishing/',import.meta.url),assetCache=new Map();
function readAsset(name,type='buffer'){
 if(!assetCache.has(name)){
  const pending=fetch(new URL(name,assetRoot)).then(r=>{if(!r.ok)throw Error(name+' HTTP '+r.status);return type==='json'?r.json():r.arrayBuffer();}).catch(error=>{assetCache.delete(name);throw error;});
  assetCache.set(name,pending);
 }
 return assetCache.get(name);
}
async function assets(){
 const [data,rod]=await Promise.all([readAsset('fishing-motion-data.json','json'),readAsset('bamboo-rod.glb')]);
 return {data,rod};
}
// Yield to paint and input between large model parses and PNG readbacks.
function yieldToCity(){return new Promise(resolve=>setTimeout(resolve,0));}
// Tracking challenge: zone size, fish speed, direction interval, gain, loss.
export const FISH_CHALLENGE=Object.freeze([
 [.38,.24,1.40,.25,.11],[.33,.31,1.20,.22,.13],[.29,.40,1.00,.20,.15],
 [.25,.49,.80,.18,.16],[.23,.58,.70,.17,.17],[.20,.66,.60,.16,.18]
].map(([width,speed,turn,gain,loss])=>Object.freeze({width,speed,turn,gain,loss})));
// Fictional species-specific motion patterns: target range, tempo, speed and rhythm.
export const FISH_BEHAVIORS=Object.freeze(Object.fromEntries([
 ['tetra','zigzag',.16,.84,.88,.92],['goldfish','glide',.17,.83,1.20,.94],
 ['betta','dart',.12,.88,.95,1.04],['armoredcatfish','bottom',.06,.65,1.16,.94],
 ['koi','sweep',.10,.90,1.18,.98],['bluegoldfish','feint',.08,.92,.90,1.02],
 ['clownfish','bob',.20,.88,.94,.96],['bluetang','sweep',.10,.90,1.06,1.02],
 ['redsnapper','surge',.10,.90,1.12,1.03],['lionfish','hover',.12,.86,1.14,.94],
 ['tuna','dart',.08,.92,.94,1.04],['anglerfish','lurk',.05,.80,1.05,1.02]
].map(([id,pattern,low,high,tempo,speedScale])=>[id,Object.freeze({pattern,low,high,tempo,speedScale})])));
export function createCityFishingRound(profiles,{random=Math.random,biteWindow=1.6}={}){
 const clock=createFishingPresentation(profiles);
 let biteAt=0,waterBody='pond',candidate=null,game=null,held=false;
 const rand=()=>clamp(random(),0,1);
 function start(habitat=waterBody){if(!['pond','sea'].includes(habitat)||!clock.start())return false;waterBody=habitat;game=null;held=false;biteAt=2.5+rand()*2.5;candidate=rollCityFish(waterBody,random);return true;}
 function snapshot(){const s=clock.snapshot(),bite=!game&&s.phase==='idle'&&s.time>=biteAt&&s.time<biteAt+biteWindow;return Object.freeze({...s,waterBody,bite,biteRemaining:bite?Math.max(0,biteAt+biteWindow-s.time):0,challenge:game?Object.freeze({width:game.width,fish:game.fish,center:game.center,progress:game.progress,difficulty:game.difficulty,inside:Math.abs(game.fish-game.center)<=game.width/2,held}):null});}
 function finish(success){game=null;held=false;clock.resolve(success?{success:true,fish:candidate}:{success:false});}
 function input(){const s=snapshot();if(s.phase==='done'||s.phase==='ready')return start()?'cast':'busy';if(s.phase!=='idle'||game)return 'busy';if(!s.bite)return 'early';
  const difficulty=clamp(candidate.difficulty||1,1,6),config=FISH_CHALLENGE[difficulty-1];
  held=false;game={...config,difficulty,behavior:FISH_BEHAVIORS[candidate.id]??FISH_BEHAVIORS.tetra,fish:.5,center:.5,velocity:0,fishVelocity:0,target:.78,untilTurn:1.05,progress:.32,elapsed:0,turnIndex:0,pace:1};return 'challenge';
 }
 function setHeld(value){held=!!game&&!!value;return held;}
 function step(h){const g=game;g.elapsed+=h;g.untilTurn-=h;if(g.untilTurn<=0){const b=g.behavior,span=b.high-b.low,i=++g.turnIndex,u=rand(),v=rand(),opposite=g.fish<(b.low+b.high)/2?b.high:b.low;let next=b.low+span*u,tempo=1,pace=1;
   switch(b.pattern){
    case 'zigzag':next=opposite;tempo=.85;break;
    case 'glide':next=opposite;tempo=1.15;pace=.90;break;
    case 'dart':next=opposite;tempo=i%3===0?.72:1.12;pace=i%3===0?1.08:.93;break;
    case 'bottom':next=i%3===0?b.high:b.low+span*u*.55;tempo=1.15;break;
    case 'sweep':next=i%2?b.high:b.low;tempo=1.12;break;
    case 'feint':next=i%4===0?g.fish+(opposite-g.fish)*.45:opposite;tempo=i%4===0?.62:1.15;break;
    case 'bob':next=i%3===0?b.low:b.high-span*u*.38;break;
    case 'surge':next=opposite;tempo=i%3===0?1.35:.95;pace=i%3===0?1.06:.94;break;
    case 'hover':next=i%3===0?g.fish+(opposite-g.fish)*.55:opposite;tempo=1.2;pace=.88;break;
    case 'lurk':next=i%3===0?b.high:b.low+span*u*.5;tempo=i%3===0?.88:1.15;break;
   }
   if(Math.abs(next-g.fish)<.22)next=opposite;g.target=clamp(next,b.low,b.high);g.pace=pace;g.untilTurn=g.turn*b.tempo*tempo*(.9+v*.55);}
  const speed=g.speed*g.behavior.speedScale*g.pace,desired=clamp((g.target-g.fish)*4,-speed,speed);g.fishVelocity+=(desired-g.fishVelocity)*Math.min(1,h*9);g.fish=clamp(g.fish+g.fishVelocity*h,.03,.97);
  // Damped, speed-limited input: no accumulated acceleration or long reverse drift.
  const level=(g.difficulty-1)/5,up=.46+.26*level,down=.34+.30*level,targetVelocity=held?up:-down;
  g.velocity+=(targetVelocity-g.velocity)*(1-Math.exp(-h*10));const half=g.width/2;g.center=clamp(g.center+g.velocity*h,half,1-half);if((g.center<=half&&g.velocity<0)||(g.center>=1-half&&g.velocity>0))g.velocity=0;
  const inside=Math.abs(g.fish-g.center)<=half;if(g.elapsed>.65)g.progress=clamp(g.progress+(inside?g.gain:-g.loss)*h,0,1);if(g.progress>=1)finish(true);else if(g.progress<=0||g.elapsed>=45)finish(false);
 }
 function update(dt){const s=clock.update(dt);if(game){let left=Math.min(dt,.1);while(game&&left>1e-8){const h=Math.min(left,1/120);step(h);left-=h;}}else if(s.phase==='idle'&&s.time>=biteAt+biteWindow)finish(false);return snapshot();}
 return Object.freeze({start,input,setHeld,update,snapshot,cancel(){candidate=null;game=null;held=false;clock.cancel();}});
}
export async function prepareCityFishingActor(actor,renderer,{persistent=false,remote=false,signal}={}){
 const src=await assets(),loader=new GLTFLoader(),props=[],portraits=new Map();let motion,equipment,rod;const variants=new Map(),sources=[];const check=()=>{if(signal?.aborted)throw Error('Fishing actor preparation cancelled');};check();
 try{
  rod=(await loader.parseAsync(src.rod.slice(0),'')).scene;sources.push(rod);check();await yieldToCity();check();
  motion=createCityFishing(actor,src.data);equipment=createFishingEquipment(actor,{rodScene:rod});variants.set('bamboo_rod',equipment);
  if(persistent)for(const key of ['river_rod','ocean_rod']){try{const model=buildFishingRodVariant(rod,key);sources.push(model);variants.set(key,createFishingEquipment(actor,{rodScene:model}));}catch(e){console.warn('Fishing rod variant unavailable',key,e);}}
  // Preserve the complete local catalogue and reward images before marking
  // the round ready, but fetch/parse in bounded batches rather than a burst.
  for(let i=0;!remote&&i<fishList.length;i+=2){
   check();const batch=fishList.slice(i,i+2);
   const buffers=await Promise.all(batch.map(f=>readAsset('fish/'+f.file)));
   for(let j=0;j<batch.length;j++){
    check();await yieldToCity();check();const f=batch[j],d=createFishDisplay(await loader.parseAsync(buffers[j].slice(0),''));
    props.push({id:f.id,d});check();actor.avatar.add(d.group);
    await yieldToCity();check();
    try{portraits.set(f.id,d.portrait(renderer));}catch(e){console.warn('Fishing portrait unavailable',e);}
   }
  }
  check();
  const round=remote?null:persistent?createPersistentFishingRound(motion.profiles):createCityFishingRound(motion.profiles);
  let disposed=false;const remotePending=new Set();
  function loadRemoteFish(id){if(!remote||disposed||remotePending.has(id)||props.some(p=>p.id===id))return;const i=fishList.findIndex(f=>f.id===id);if(i<0)return;remotePending.add(id);readAsset('fish/'+fishList[i].file).then(bytes=>loader.parseAsync(bytes.slice(0),'')).then(model=>{const d=createFishDisplay(model);if(disposed){d.dispose();return;}props.push({id,d});actor.avatar.add(d.group);}).catch(e=>console.warn('Remote fish prop unavailable',e)).finally(()=>remotePending.delete(id));}
  function restore(){for(const e of variants.values()){e.restoreHands();e.hide();}motion.restore();for(const {d} of props)d.hide();}
  function apply(state,{yaw,dt}){
   if(remote&&state.fish?.id)loadRemoteFish(state.fish.id);
   const forward=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)),pose=motion.apply(state,{dt,forward}),active=variants.get(state.loadout?.rod)||equipment,prop=active.update(state,{forward});
   for(const {id,d} of props){
    if(id!==state.fish?.id){d.hide();continue;}
    // Display computes world coordinates; transform them into actor-local
    // coordinates so visibility follows the sequential avatar raster.
    if(d.update({state,pose,forward,dt})){const matrix=new T.Matrix4().compose(d.group.position,d.group.quaternion,d.group.scale);actor.avatar.updateWorldMatrix(true,false);actor.avatar.matrixWorld.clone().invert().multiply(matrix).decompose(d.group.position,d.group.quaternion,d.group.scale);d.group.updateWorldMatrix(true,true);}
   }
   return {prop,pose};
  }
  return {round,profiles:motion.profiles,portraits,restore,apply,dispose(){disposed=true;round?.cancel();restore();for(const e of variants.values())e.dispose();motion.dispose();for(const {d} of props)d.dispose();disposeRodSources();}};
 }catch(error){for(const e of variants.values())e.dispose();motion?.dispose();for(const {d} of props)d.dispose();disposeRodSources();throw error;}
 function disposeRodSources(){const geos=new Set(),mats=new Set(),textures=new Set();for(const model of sources)model.traverse(n=>{if(n.geometry)geos.add(n.geometry);for(const m of [].concat(n.material||[])){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});for(const x of geos)x.dispose();for(const x of mats)x.dispose();for(const x of textures)x.dispose();}
}

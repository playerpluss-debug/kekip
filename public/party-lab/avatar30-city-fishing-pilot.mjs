// Offline fishing pilot. No inventory, currency or network writes.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {GLTFLoader} from 'https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0';
import {createCityFishing} from './avatar30-city-fishing.mjs?v=5';
import {createFishingEquipment} from './avatar30-fishing-equipment.mjs?v=5';
import {createFishingPresentation} from './avatar30-fishing-reward.mjs?v=6';
import {createFishDisplay} from './avatar30-fish-display.mjs?v=2';
import {FISH_CATALOG,rollCityFish} from './avatar30-fish-catalog.mjs?v=1';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const fishList=FISH_CATALOG;
let assetsPromise;
async function assets(){
 if(!assetsPromise)assetsPromise=(async()=>{
  const root=new URL('./city-art/fishing/',import.meta.url),read=async(name,type)=>{const r=await fetch(new URL(name,root));if(!r.ok)throw Error(name+' HTTP '+r.status);return type==='json'?r.json():r.arrayBuffer();};
  const [data,rod,...fish]=await Promise.all([read('fishing-motion-data.json','json'),read('bamboo-rod.glb','buffer'),...fishList.map(f=>read('fish/'+f.file,'buffer'))]);return {data,rod,fish};
 })().catch(error=>{assetsPromise=null;throw error;});return assetsPromise;
}
// Six difficulty tiers: target width, sweep frequency, required hits, time limit.
export const FISH_CHALLENGE=Object.freeze([
 [.42,.65,1,7],[.34,.78,2,9],[.28,.92,2,9],[.22,1.05,3,11],[.17,1.18,3,11],[.12,1.32,4,13]
].map(([width,speed,hits,seconds])=>Object.freeze({width,speed,hits,seconds})));
export function createCityFishingRound(profiles,{random=Math.random,biteWindow=1.6}={}){
 const clock=createFishingPresentation(profiles);
 let biteAt=0,waterBody='pond',candidate=null,game=null;
 const target=width=>width/2+.08+clamp(random(),0,1)*(.84-width);
 const cursor=g=>1-Math.abs((g.elapsed*g.speed*2%2)-1);
 function start(habitat=waterBody){if(!['pond','sea'].includes(habitat)||!clock.start())return false;waterBody=habitat;game=null;biteAt=2.5+clamp(random(),0,1)*2.5;candidate=rollCityFish(waterBody,random);return true;}
 function snapshot(){const s=clock.snapshot(),bite=!game&&s.phase==='idle'&&s.time>=biteAt&&s.time<biteAt+biteWindow;return Object.freeze({...s,waterBody,bite,biteRemaining:bite?Math.max(0,biteAt+biteWindow-s.time):0,challenge:game?Object.freeze({...game,cursor:cursor(game),remaining:Math.max(0,game.seconds-game.elapsed)}):null});}
 function finish(success){game=null;clock.resolve(success?{success:true,fish:candidate}:{success:false});}
 function input(){const s=snapshot();if(s.phase==='done'||s.phase==='ready')return start()?'cast':'busy';if(s.phase!=='idle')return 'busy';
  if(game){if(game.elapsed-game.lastInput<.22)return 'busy';game.lastInput=game.elapsed;if(Math.abs(cursor(game)-game.center)<=game.width/2){game.score++;if(game.score>=game.hits){finish(true);return 'caught';}game.center=target(game.width);return 'hit';}game.misses++;if(game.misses>=3){finish(false);return 'escaped';}return 'miss';}
  if(!s.bite)return 'early';const difficulty=clamp(candidate.difficulty||1,1,6),config=FISH_CHALLENGE[difficulty-1];game={...config,difficulty,elapsed:0,score:0,misses:0,lastInput:0,center:target(config.width)};return 'challenge';
 }
 function update(dt){const s=clock.update(dt);if(game){game.elapsed+=Math.min(dt,.1);if(game.elapsed>=game.seconds)finish(false);}else if(s.phase==='idle'&&s.time>=biteAt+biteWindow)finish(false);return snapshot();}
 return Object.freeze({start,input,update,snapshot,cancel(){candidate=null;game=null;clock.cancel();}});
}
export async function prepareCityFishingActor(actor,renderer){
 const src=await assets(),loader=new GLTFLoader(),props=[],portraits=new Map();let motion,equipment,rod;
 try{
  rod=(await loader.parseAsync(src.rod.slice(0),'')).scene;
  motion=createCityFishing(actor,src.data);equipment=createFishingEquipment(actor,{rodScene:rod});
  for(let i=0;i<fishList.length;i++){const f=fishList[i],d=createFishDisplay(await loader.parseAsync(src.fish[i].slice(0),''));props.push({id:f.id,d});actor.avatar.add(d.group);try{portraits.set(f.id,d.portrait(renderer));}catch(e){console.warn('Fishing portrait unavailable',e);}}
  const round=createCityFishingRound(motion.profiles);
  function restore(){equipment.restoreHands();motion.restore();equipment.hide();for(const {d} of props)d.hide();}
  function apply(state,{yaw,dt}){
   const forward=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)),pose=motion.apply(state,{dt,forward}),prop=equipment.update(state,{forward});
   for(const {id,d} of props){
    if(id!==state.fish?.id){d.hide();continue;}
    // Display computes world coordinates; transform them into actor-local
    // coordinates so visibility follows the sequential avatar raster.
    if(d.update({state,pose,forward,dt})){const matrix=new T.Matrix4().compose(d.group.position,d.group.quaternion,d.group.scale);actor.avatar.updateWorldMatrix(true,false);actor.avatar.matrixWorld.clone().invert().multiply(matrix).decompose(d.group.position,d.group.quaternion,d.group.scale);d.group.updateWorldMatrix(true,true);}
   }
   return {prop,pose};
  }
  return {round,portraits,restore,apply,dispose(){restore();equipment.dispose();motion.dispose();for(const {d} of props)d.dispose();rod.traverse(n=>{n.geometry?.dispose();for(const m of [].concat(n.material||[])){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});}};
 }catch(error){equipment?.dispose();motion?.dispose();for(const {d} of props)d.dispose();throw error;}
}

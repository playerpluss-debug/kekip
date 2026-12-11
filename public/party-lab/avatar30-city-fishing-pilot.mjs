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
// Tracking challenge: zone size, fish speed, direction interval, gain, loss.
export const FISH_CHALLENGE=Object.freeze([
 [.38,.24,1.40,.25,.11],[.33,.31,1.20,.22,.13],[.29,.40,1.00,.20,.15],
 [.25,.51,.80,.18,.17],[.21,.64,.65,.16,.19],[.18,.78,.50,.15,.21]
].map(([width,speed,turn,gain,loss])=>Object.freeze({width,speed,turn,gain,loss})));
export function createCityFishingRound(profiles,{random=Math.random,biteWindow=1.6}={}){
 const clock=createFishingPresentation(profiles);
 let biteAt=0,waterBody='pond',candidate=null,game=null,held=false;
 const rand=()=>clamp(random(),0,1);
 function start(habitat=waterBody){if(!['pond','sea'].includes(habitat)||!clock.start())return false;waterBody=habitat;game=null;held=false;biteAt=2.5+rand()*2.5;candidate=rollCityFish(waterBody,random);return true;}
 function snapshot(){const s=clock.snapshot(),bite=!game&&s.phase==='idle'&&s.time>=biteAt&&s.time<biteAt+biteWindow;return Object.freeze({...s,waterBody,bite,biteRemaining:bite?Math.max(0,biteAt+biteWindow-s.time):0,challenge:game?Object.freeze({width:game.width,fish:game.fish,center:game.center,progress:game.progress,difficulty:game.difficulty,inside:Math.abs(game.fish-game.center)<=game.width/2,held}):null});}
 function finish(success){game=null;held=false;clock.resolve(success?{success:true,fish:candidate}:{success:false});}
 function input(){const s=snapshot();if(s.phase==='done'||s.phase==='ready')return start()?'cast':'busy';if(s.phase!=='idle'||game)return 'busy';if(!s.bite)return 'early';
  const difficulty=clamp(candidate.difficulty||1,1,6),config=FISH_CHALLENGE[difficulty-1];
  held=false;game={...config,difficulty,fish:.5,center:.5,velocity:0,fishVelocity:0,target:.78,untilTurn:1.05,progress:.32,elapsed:0};return 'challenge';
 }
 function setHeld(value){held=!!game&&!!value;return held;}
 function step(h){const g=game;g.elapsed+=h;g.untilTurn-=h;if(g.untilTurn<=0){const next=.10+rand()*.80;g.target=Math.abs(next-g.fish)<.30?(g.fish<.5?.76+rand()*.14:.10+rand()*.14):next;g.untilTurn=g.turn*(.85+rand()*.7);}
  const desired=clamp((g.target-g.fish)*4,-g.speed,g.speed);g.fishVelocity+=(desired-g.fishVelocity)*Math.min(1,h*9);g.fish=clamp(g.fish+g.fishVelocity*h,.03,.97);
  g.velocity=clamp(g.velocity+(held?2.8:-2.3)*h,-.67,.67);const half=g.width/2;g.center=clamp(g.center+g.velocity*h,half,1-half);if((g.center<=half&&g.velocity<0)||(g.center>=1-half&&g.velocity>0))g.velocity=0;
  const inside=Math.abs(g.fish-g.center)<=half;if(g.elapsed>.65)g.progress=clamp(g.progress+(inside?g.gain:-g.loss)*h,0,1);if(g.progress>=1)finish(true);else if(g.progress<=0||g.elapsed>=45)finish(false);
 }
 function update(dt){const s=clock.update(dt);if(game){let left=Math.min(dt,.1);while(game&&left>1e-8){const h=Math.min(left,1/120);step(h);left-=h;}}else if(s.phase==='idle'&&s.time>=biteAt+biteWindow)finish(false);return snapshot();}
 return Object.freeze({start,input,setHeld,update,snapshot,cancel(){candidate=null;game=null;held=false;clock.cancel();}});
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

import {games,festival,current,unpack} from './festival-index.mjs?v=arc3';
import {CARD_MS} from './crown-stunts.mjs';
import {seatName} from './crown-names.mjs';
import {openingShot,openingGroupFrame} from './crown-opening-shot.mjs?v=1';
// Network-only preview: visual positions are derived from authoritative timestamps, not local roll RNG.
import {bindBoardConnection} from './crown-link.mjs?v=43';
import {boardCameraFrame,cameraEase,boardEventShot,cardBodyPose,targetedShot,combatPairFrame,inspectionGlide} from './crown-camera.mjs?v=cam2';
import {cameraFollowContext,nextFollowMode,liveFollowMode,insideFollowFrame,shouldRescueFollow} from './crown-camera-follow.mjs?v=cam2';
import {createBoardDice} from './arena-world-dice.mjs?v=starlight1';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadBoardActor} from './arena-world-actor.mjs?v=impact2';
import {seatOffsets,poseSchedule,followSlot,finalGesture} from './arena-world-seat-layout.mjs?v=17';

// Visual-only choreography. The authoritative snapshot owns the result;
// reconnects, repeated revisions and subsequent turns cannot replay a card.
import {cardPerformance,cardLocalProgress,cardTravel,celebrationPose} from './crown-stunts.mjs?v=impact2';
import {cardAction} from './crown-acting.mjs';
import {hitDelta,landingHit} from './crown-contact-fx.mjs?v=impact2';
import {cardImpactMotion,landingImpactMotion,impactDirection} from './crown-impact-motion.mjs?v=impact2';
export function freshCardCue(previous,next,connected){
 const p=previous?.economy,e=next?.economy,id=e?.itemCue;
 if(!connected||!previous||previous.id!==next.id||previous.turn!==next.turn||
    previous.activeSlot!==next.activeSlot||next.phase!=='await-roll'||next.opening||
    !e?.race||!e.used||p?.used||!Number.isInteger(id)||id<0||id>17||
    !Number.isInteger(e.serial)||p?.serial===e.serial)return null;
 return {id,...(id===16&&Number.isInteger(e.collision)?{victims:[e.collision]}:{}),...(id===14?{victims:p.players?.find(q=>q.slot===next.activeSlot)?.targets?.[14]}:{}),slot:next.activeSlot,target:Number.isInteger(e.itemTarget)?e.itemTarget:null,
  blocked:typeof e.event==='string'&&e.event.includes('Kalkan saldırıyı durdurdu'),turn:next.turn,serial:e.serial};
}
export function cardReach(id,u,recipient=false,blocked=false){
 if(!Number.isFinite(u)||u<=0||u>=1||!Number.isInteger(id)||id<0||id>17)return null;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const weight=smooth(u/.18)*smooth((1-u)/.25);
 if(recipient){
  if(u<.38)return null;
  const w=smooth((u-.38)/.16)*smooth((1-u)/.25);
  return {height:blocked?1.35:id===2?.85:id===3?1.65:1.05,distance:blocked?.32:.48,side:blocked?-.16:.24,weight:w};
 }
 const profiles=[[1.68,.58,.24],[1.38,.72,.08],[1.42,.83,.04],[1.52,.67,.08],[1.13,.34,-.18],
  [1.15,.68,.12],[1.44,.38,.12],[1.65,.52,.28],[.55,.66,.18],[1.05,.48,.16]];
 if(id===12){
  const tip=Math.sin(Math.PI*u)**2;
  return {height:1.09+.49*tip,distance:.56-.17*tip,side:.32-.29*tip,weight};
 }
 const [height,distance,side]=profiles[id]??profiles[id===11?8:2];
 return {height:height+.12*Math.sin(u*Math.PI),distance,side,weight};
}

export function freshCrownCue(previous,next,connected){
 const p=previous?.economy,e=next?.economy;
 if(!connected||!p?.race||!e?.race||previous.id!==next.id||!Number.isInteger(e.serial)||e.serial===p.serial)return null;
 // Confirm the award by the authoritative crown count rather than just a text.
 const winners=e.players.filter(q=>Number.isInteger(q.crowns)&&q.crowns>(p.players.find(old=>old.slot===q.slot)?.crowns??Infinity));
 if(winners.length!==1||!e.event?.startsWith('♛ Taç alındı'))return null;
 return {slot:winners[0].slot,serial:e.serial,turn:next.turn,node:next.players.find(q=>q.slot===winners[0].slot)?.node};
}
export function diceReach(elapsed,duration){
 if(!Number.isFinite(elapsed)||!Number.isFinite(duration)||duration<=0||elapsed<0||elapsed>=duration)return null;
 const t=elapsed/Math.min(760,duration);
 if(t>=1)return null;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const throwPhase=smooth((t-.20)/.35);
 return {distance:.28+.58*throwPhase,height:1.16+.42*Math.sin(Math.PI*throwPhase),side:.20,weight:smooth(t/.18)*smooth((1-t)/.28)};
}
import {portrait} from './crown-portrait.mjs';
export function mountBoardSync({T,renderer,scene,nodes,routeBetweenStops,controls,camera,onState,token,room=null}){
 const colors=['#b47aef','#62b5e8','#e6a963','#77ce9b','#e78db7','#d5c76e','#a4a3f2','#e6e2ee'];
 const actors=new Map(),pending=new Map(),failed=new Set(),poseFrames=new Map(),abort=new AbortController();const lanes=[Promise.resolve(),Promise.resolve()];let queued=0,formation={};
 const gestures=new Map();let landingCue=null,cardCue=null,crownCue=null;
 const reachPoint=new T.Vector3();
 const followGoal=new T.Vector3(),followEye=new T.Vector3(),followOffset=new T.Vector3(),eventGoal=new T.Vector3(),eventEye=new T.Vector3(),followHead=new T.Vector3(),followFeet=new T.Vector3();
 let manualAt=-Infinity,manualDragging=false,manualGlide=null,reacquireAt=-Infinity;
 const tokens=new Map(),dice=createBoardDice(T,scene),byId=new Map(nodes.map(n=>[n.id,n]));
 const root=new T.Group();root.name='Synchronized board seats';scene.add(root);
 const sphere=new T.SphereGeometry(.33,16,12),body=new T.CapsuleGeometry(.29,.43,5,12),base=new T.CylinderGeometry(.41,.46,.12,24);
 let slide=null,followTime=0,framing=1;
 let secondDie=null,cut=null,observed=null;
 function resetShot(){
  if(!cut)return;
  // Keep the current eye when the event is interrupted; following rebases from it.
  cut=null
 }
 controls.addEventListener('start',resetShot);
 let socket,unbindConnection,state=null,received=0,connected=false,activeRoll=null,rollClock=0,focus='off',closed=false,introCamera=null,introDone=!room,introWait=null,finalStartedAt=null;const reduceMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;const stopIntro=()=>{if(!state||state.opening)return;introDone=true;introCamera=null;};controls.addEventListener('start',stopIntro);
 const manualCamera=()=>{if(controls.kpRouteActive)return;manualDragging=true;manualGlide=null;focus='off';manualAt=performance.now();framing=1;};
 const endManualCamera=()=>{if(!manualDragging)return;manualDragging=false;manualAt=performance.now();};
 controls.addEventListener('start',manualCamera);controls.addEventListener('end',endManualCamera);window.addEventListener('blur',endManualCamera);
 const stats={connected:false,transport:'loading',players:[],phase:'connecting',you:null,visual:{positions:{},dieTop:null,dieVisible:false,actors:{},poseUpdates:0,idleSkipped:0}};
 function pawn(slot){if(tokens.has(slot))return tokens.get(slot);const p=new T.Group(),m=new T.MeshStandardMaterial({color:colors[slot]});
  for(const [g,y] of [[base,.06],[body,.62],[sphere,1.23]]){const o=new T.Mesh(g,m);o.position.y=y;o.castShadow=true;p.add(o);}
  const c=document.createElement('canvas');c.width=256;c.height=64;
  const ctx=c.getContext('2d');ctx.fillStyle='#221631ec';ctx.beginPath();ctx.roundRect(2,2,252,60,25);ctx.fill();
  ctx.strokeStyle=slot===state.you?'#ffdb85':'#cfb2f3';ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='bold 35px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(seatName(state,slot,11),128,31,228);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const label=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false,depthWrite:false}));
  label.position.y=1.95;label.scale.set(1.84,.46,1);p.add(label);p.userData.fallback=p.children.filter(o=>o!==label);p.userData.label=label;root.add(p);tokens.set(slot,p);return p;}
 function ensureActor(player){
  const {slot,appearance}=player;if(!appearance||!['gece','golge'].includes(appearance.character)||actors.has(slot)||pending.has(slot)||failed.has(slot))return;
  const p=pawn(slot);stats.visual.actors[slot]={state:'queued',character:appearance.character};pending.set(slot,true);
  const lane=queued++%lanes.length;lanes[lane]=lanes[lane].then(async()=>{if(closed)return;stats.visual.actors[slot].state='loading';try{
   const actor=await loadBoardActor({THREE:T,loader:new GLTFLoader(),character:appearance.character,appearance,useAccount:false,signal:abort.signal});
   if(closed){actor.dispose();return;}try{portrait(T,renderer,actor,slot)}catch(err){console.warn("Portre",err)}actors.set(slot,actor);p.add(actor.root);p.userData.fallback.forEach(o=>o.visible=false);
   actor.root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(actor.root),height=box.max.y-box.min.y;
   // Preserve the shared character proportions; label remains above the loaded head.
   if(Number.isFinite(height)&&height>0)p.userData.baseY=p.userData.label.position.y=Math.max(1.95,height+.32);
   stats.visual.actors[slot]={state:'ready',...actor.stats};
  }catch(e){if(!closed){failed.add(slot);stats.visual.actors[slot]={state:'error',character:appearance.character,error:String(e)};}}
  finally{pending.delete(slot);reportLoaded()}});
 }
 // Report loading independently of GPU frame delivery.
 function reportLoaded(){
  if(closed||!connected||!state?.opening||stats.loadedSent||!state.players.every(p=>!p.appearance||actors.has(p.slot)||failed.has(p.slot)))return;
  stats.loadedSent=true;
  const id=socket.id;
  socket.timeout(4000).emit('board:loaded',{},err=>{
   if(err&&!closed&&connected&&socket.id===id&&state?.opening){stats.loadedSent=false;reportLoaded()}
  });
 }
 function ingest(s){if(closed||!s||typeof s.id!=='string'||!Array.isArray(s.players)||!Number.isFinite(s.serverTime)||!Number.isInteger(s.revision)||!s.players.some(p=>p.slot===s.you))return false;if(state&&(s.id!==state.id||s.revision<state.revision))return false;
  if(s.highway?.cars)s={...s,highway:unpack(s.highway)};if(s.rubble?.rows)s={...s,rubble:unpack(s.rubble)};
  const cue=freshCardCue(state,s,connected);
  if(cue){
   const impacts={},directions={};
   const origins=Object.fromEntries(state.players.map(p=>[p.slot,p.node]));
   const seatPoint=slot=>{const node=byId.get(origins[slot]),offset=formation[slot];return node&&{x:node.x+(offset?.x??0),z:node.z+(offset?.z??0)};};
   for(const q of s.economy.players??[]){
    if(q.slot!==cue.target&&!cue.victims?.includes(q.slot))continue;
    const old=state.economy.players.find(x=>x.slot===q.slot);
    if(!old)continue;
    impacts[q.slot]=hitDelta(old,q,cue.id,state.players.find(p=>p.slot===q.slot)?.node,s.players.find(p=>p.slot===q.slot)?.node);
    // Collateral kick follows the primary pawn's travel; other hits point away
    // from the caster's original location (including crowded same-stop seats).
    const source=cue.id===16&&q.slot!==cue.target?cue.target:cue.slot;
    directions[q.slot]=impactDirection(seatPoint(source),seatPoint(q.slot));
   }
   const beforeCaster=state.economy.players.find(q=>q.slot===cue.slot),afterCaster=s.economy.players.find(q=>q.slot===cue.slot);
   const heal=Math.max(0,(afterCaster?.hp??0)-(beforeCaster?.hp??0));
   cardCue={...cue,impacts,heal,origins,directions,start:performance.now()};
  }
  else if(!connected||s.turn!==state?.turn||(s.phase!=='await-roll'&&s.phase!=='moving')||s.opening)cardCue=null;
  stats.cardCue=cardCue;
  const award=freshCrownCue(state,s,connected);
  if(award)crownCue={...award,start:performance.now()};
  else if(!connected||s.turn!==state?.turn||s.opening||s.phase==='finished')crownCue=null;
  stats.crownCue=crownCue;
  const arrival=s.economy?.arrival;
  if(!connected||s.turn!==state?.turn||s.phase!=='property-action')landingCue=null;
  else if(arrival&&arrival.serial!==state.economy?.arrival?.serial&&state.phase==='moving'){
   const old=state.economy.players.find(q=>q.slot===arrival.slot),next=s.economy.players.find(q=>q.slot===arrival.slot);
   if(old&&next&&(next.hp<old.hp||(!old.protected&&next.protected)||old.shield&&!next.shield)){
    const hit=landingHit(old,next,arrival),path=s.last?.path??[],index=path.lastIndexOf(hit.origin);
    const previous=index>0?path[index-1]:s.last?.from??state.players.find(q=>q.slot===arrival.slot)?.node;
    const direction=impactDirection(byId.get(previous),byId.get(hit.origin));
    landingCue={slot:arrival.slot,serial:arrival.serial,start:performance.now(),turn:s.turn,...hit,direction};
   }
  }
  stats.landingCue=landingCue;
  if(!connected||s.phase!=='property-action'||slide?.turn!==s.turn)slide=null;
  if(connected&&!reduceMotion&&arrival?.node===16&&arrival.to===18&&arrival.transport&&
    state?.turn===s.turn&&state?.economy?.arrival?.serial!==arrival.serial){
   slide={turn:s.turn,slot:arrival.slot,start:performance.now()};
  }
  const nextFocus=cue&&!manualDragging?'active':nextFollowMode(state,s,focus,connected,{dragging:manualDragging});
  if(nextFocus==='active'&&(nextFocus!==focus||cameraFollowContext(state)!==cameraFollowContext(s)||!connected)){
   reacquireAt=performance.now();manualGlide=null;manualAt=-Infinity;
  }
  focus=nextFocus;
  if(s.opening||s.phase==='minigame-pending'||s.phase==='finished'){manualGlide=null;manualDragging=false;}
  connected=stats.connected=true;stats.transport='ready';stats.linkStopped=false;
  if(s.phase==='finished'&&finalStartedAt===null)finalStartedAt=s.serverTime;
  stats.opening=s.opening;stats.matchId=s.id;stats.serverTime=s.serverTime;formation=seatOffsets(s.players.map(p=>p.slot));state=s;received=performance.now();stats.received=received;stats.error=null;Object.assign(stats,{phase:s.phase,you:s.you,round:s.round,turn:s.turn,activeSlot:s.activeSlot,revision:s.revision,offlineDeadline:s.offlineDeadline??null,autoFinishMs:s.autoFinishMs??null,motion:s.motion,last:s.last,players:s.players,economy:s.economy??null,rollOrder:s.rollOrder,maxRounds:s.maxRounds,standings:s.standings,reflex:s.reflex??null,color:s.color??null,length:s.length??null,timing:s.timing??null,luck:s.luck??null,glass:s.glass??null,balance:s.balance??null,ice:s.ice??null,fishing:s.fishing??null,monster:s.monster??null,...Object.fromEntries(festival.map(k=>[k,s[k]??null])),lastMiniGame:s.lastMiniGame??null,intro:s.intro??null});
  for(const p of [...s.players].sort((a,b)=>Number(b.slot===s.you)-Number(a.slot===s.you)))ensureActor(p);reportLoaded();onState(stats);return true;
 }
 function localTime(t){return state.serverTime+Math.max(0,t-received);}
 function update(t){if(!state)return;const now=localTime(t),m=state.motion;const inHall=!!(state.reflex||state.color||state.length||state.timing||state.luck||state.glass||state.balance||state.ice||state.fishing||state.monster||current(state));
  for(const p of state.players){const o=pawn(p.slot),n=byId.get(p.node);let point=n,heading=n.yaw,mode='idle',speed=0;
   if(m?.slot===p.slot&&now>=m.moveAt){const elapsed=Math.max(0,(now-m.moveAt-(m.pausedMs||0)-(m.fork?Math.max(0,Math.min(now,m.fork.until)-m.fork.at):0))/m.stepMs),i=Math.min(m.path.length-1,Math.floor(elapsed)),from=byId.get(i?m.path[i-1]:m.from),to=byId.get(m.path[i]),u=Math.min(1,elapsed-i);point=routeBetweenStops(from,to,u);const a=routeBetweenStops(from,to,Math.max(0,u-.015)),b=routeBetweenStops(from,to,Math.min(1,u+.015));heading=Math.atan2(b.x-a.x,b.z-a.z);if(elapsed<m.path.length&&now<m.endsAt&&!(m.fork&&now>=m.fork.at&&now<m.fork.until)){mode='run';const sampleSpan=Math.min(1,u+.015)-Math.max(0,u-.015);speed=Math.min(9,Math.max(1.2,Math.hypot(b.x-a.x,b.z-a.z)/Math.max(.001,sampleSpan*m.stepMs/1000)));}}
   if(slide?.slot===p.slot){
    const u=Math.max(0,(t-slide.start)/820);
    if(u>=1||m||inHall)slide=null;
    else{
     // Stop 17 is only a visual waypoint here. It never triggers a duel.
     const progress=2*u*(2-u),segment=progress>=1?17:16;
     const from=byId.get(segment),to=byId.get(segment+1);
     point=routeBetweenStops(from,to,progress%1);
     heading=Math.atan2(to.x-from.x,to.z-from.z);
    }
   }
   // Presentation follows contact time, even though the authoritative
   // snapshot already contains the final stop. Never synthesize a walk.
   const impact=cardCue?.impacts?.[p.slot];
   if(!reduceMotion&&!inHall&&cardCue&&(!m||now<m.moveAt)&&state.turn===cardCue.turn){
    const origin=cardCue.origins?.[p.slot],src=byId.get(origin);
    const involved=p.slot===cardCue.slot||!!impact;
    if(src&&involved&&origin!==p.node){
     const secondary=cardCue.id===16&&p.slot!==cardCue.target;
     const f=cardTravel(cardCue.id,cardLocalProgress(cardCue.id,t-cardCue.start,secondary),{reborn:impact?.reborn});
     point={x:src.x+(point.x-src.x)*f,z:src.z+(point.z-src.z)*f,y:(src.y??.34)+((point.y??.34)-(src.y??.34))*f};
    }
   }
   const offset=formation[p.slot];
   const crowded=!inHall&&state.players.some(q=>q.slot!==p.slot&&q.node===p.node);
   o.userData.label.visible=!crowded||p.slot===state.activeSlot||p.slot===state.you;
   if(!inHall)o.userData.label.position.y=(o.userData.baseY??=o.userData.label.position.y)+(crowded&&p.slot===state.you&&p.slot!==state.activeSlot?.55:0);
   if(!state.reflex&&!state.color&&!state.length&&!state.timing&&!state.luck&&!state.glass&&!state.balance&&!state.ice&&!state.fishing&&!state.monster&&!current(state))o.position.set(point.x+offset.x,.39+((point.y??.34)-.34),point.z+offset.z);if(state.reflex||state.color||state.length||state.timing||state.luck||state.glass||state.balance||state.ice||state.fishing||state.monster||current(state)){heading=0;mode='idle';}o.visible=true;stats.visual.positions[p.slot]={x:o.position.x,z:o.position.z};const actor=actors.get(p.slot);if(actor&&!state.luck&&!state.glass&&!state.balance&&!state.ice&&!state.fishing&&!state.monster&&!current(state)){
 const bodyEffects=!reduceMotion&&!inHall&&!state.opening&&connected&&mode==='idle';
 const cardActive=bodyEffects&&cardCue&&state.turn===cardCue.turn&&(state.phase==='await-roll'||m&&now<m.moveAt);
 const cardReaction=cardActive?cardImpactMotion(cardCue,p.slot,t-cardCue.start,cardCue.directions?.[p.slot]):null;
 const landingReaction=bodyEffects&&landingCue?.slot===p.slot&&!crownCue?landingImpactMotion(landingCue,t-landingCue.start,landingCue.direction):null;
 const reacting=!reduceMotion&&!inHall&&(!!cardReaction||!!landingReaction||!!(cardActive&&cardCue.slot===p.slot&&t-cardCue.start<CARD_MS)||!!(crownCue?.slot===p.slot&&t-crownCue.start<1800)||gestures.has(p.slot)||state.phase==='finished');
 const frame=poseSchedule(poseFrames.get(p.slot),{time:t,mode:reacting?'cast':mode,slot:p.slot,count:state.players.length});if(frame){let gesture=null;const g=gestures.get(p.slot);
 if(g&&!inHall&&!state.opening&&mode==='idle'&&now-g.at<4800)gesture={kind:g.kind,age:(now-g.at)/1000};
 else gestures.delete(p.slot);
 if(state.phase==='finished'&&state.standings){gesture=reduceMotion?null:finalGesture(state,p.slot,now,finalStartedAt);heading=0}
 let reach=null,choreography=null;
 if(cardActive&&cardCue.slot===p.slot){
  const u=cardLocalProgress(cardCue.id,t-cardCue.start);
  if(u>=0&&u<1){
   if(cardCue.id===14)heading+=Math.PI*2*u;
   reach=cardReach(cardCue.id,u);
   choreography=cardBodyPose(cardCue.id,u);
   if(u>0&&u<.62){
    const wind=Math.sin(u/.62*Math.PI);
    choreography={...choreography,twist:wind*([10,13].includes(cardCue.id)?-.46:cardCue.id===14?.62:-.18)};
   }
   const accent=cardAction(cardCue.id,u,false,false),stunt=cardPerformance(cardCue.id,u);
   if(accent){gesture=null;choreography={...choreography,...accent}}
   if(stunt){choreography={...choreography,...stunt};gesture=null;if(reach)reach.weight*=stunt.clip==='drink'?1:.23;}
   if(reach){
    gesture=null;
    const other=state.players.find(q=>q.slot===cardCue.target);
    if(other){
     const dest=byId.get(u<.62?(cardCue.origins?.[other.slot]??other.node):other.node);
     if(dest){const dx=dest.x-point.x,dz=dest.z-point.z;if(Math.hypot(dx,dz)>.3)heading=Math.atan2(dx,dz);}
    }
   }
  }
 }
 if(cardReaction){
  gesture=null;reach=null;choreography=cardReaction;
  const direction=cardCue.directions?.[p.slot];
  if(direction)heading=Math.atan2(-direction.x,-direction.z);
 }
 if(!reach&&!cardReaction&&!reduceMotion&&connected&&!inHall&&!state.opening&&mode==='idle'&&m?.slot===p.slot&&now<m.moveAt){
  reach=diceReach(now-m.startedAt,m.moveAt-m.startedAt);
  if(reach){gesture=null;heading=n.yaw+Math.PI/2;}
 }
 if(!reach&&!reduceMotion&&connected&&!inHall&&!state.opening&&mode==='idle'&&crownCue?.slot===p.slot&&state.turn===crownCue.turn&&state.phase!=='finished'){
  const age=(t-crownCue.start)/1000;
  if(age>=0&&age<1.8){gesture=null;choreography=celebrationPose(age,true,0);}
 }
 if(landingReaction){gesture=null;reach=null;choreography=landingReaction;}
 actor.update({dt:frame.dt,mode,heading,gesture,choreography,speed:mode==='idle'?0:speed});
 if(reach){
  reachPoint.set(o.position.x+Math.sin(heading)*reach.distance+Math.cos(heading)*reach.side,o.position.y+reach.height,o.position.z+Math.cos(heading)*reach.distance-Math.sin(heading)*reach.side);
  actor.reach(reachPoint,reach.weight);
 }poseFrames.set(p.slot,frame);stats.visual.poseUpdates++;}else stats.visual.idleSkipped++;stats.visual.actors[p.slot].mode=mode;stats.visual.actors[p.slot].impact=cardReaction?.kind??landingReaction?.kind??null;stats.visual.actors[p.slot].impactStage=cardReaction?.stage??landingReaction?.stage??null;}else if(actor){
    // These four halls own actor poses. Do not carry a throttled board-idle
    // frame across their ownership boundary when returning to the board.
    poseFrames.delete(p.slot);
   }
  }
  if(m&&now<m.moveAt){const key=state.id+':'+m.turn;if(activeRoll!==key){if(activeRoll!==null){dice.reset();secondDie?.reset()}const n=byId.get(m.from);dice.start(m.value,new T.Vector3(n.x+Math.cos(n.yaw)*1.45,.44+((n.y??.34)-.34),n.z-Math.sin(n.yaw)*1.45));if(m.faces?.length===2){
    secondDie??=createBoardDice(T,scene);
    secondDie.start(m.faces[1],new T.Vector3(n.x-Math.cos(n.yaw)*1.45,.44+((n.y??.34)-.34),n.z+Math.sin(n.yaw)*1.45));
    secondDie.update(m.startedAt)
   }
   rollClock=m.startedAt;activeRoll=key;dice.update(rollClock);}dice.update(Math.max(rollClock,now));secondDie?.update(Math.max(rollClock,now));}
  else if(activeRoll!==null){dice.reset();secondDie?.reset();activeRoll=null;}
  const reveal=m&&!m.resumed&&now>=m.moveAt-700&&now<m.moveAt+950&&!inHall;stats.visual.rollNumber=reveal?{slot:m.slot,value:(m.total??m.value)}:null;
  for(const p of tokens.values())if(p.userData.rollNumber)p.userData.rollNumber.visible=false;
  if(reveal){const p=tokens.get(m.slot);if(p){let sprite=p.userData.rollNumber;if(!sprite){const c=document.createElement('canvas');c.width=c.height=128;const texture=new T.CanvasTexture(c);sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false}));sprite.renderOrder=1000;p.add(sprite);p.userData.rollNumber=sprite;sprite.userData.canvas=c;}
   if(sprite.userData.value!==(m.total??m.value)){const c=sprite.userData.canvas,g=c.getContext('2d');g.clearRect(0,0,128,128);const ink=g.createRadialGradient(47,29,4,64,64,59);ink.addColorStop(0,'#9563d0');ink.addColorStop(.63,'#512c85');ink.addColorStop(1,'#23143f');g.fillStyle=ink;g.strokeStyle='#ffda8c';g.lineWidth=6;g.beginPath();g.arc(64,64,49,0,Math.PI*2);g.fill();g.stroke();g.font='900 78px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff7d9';g.fillText(String((m.total??m.value)),64,66);sprite.material.map.needsUpdate=true;sprite.userData.value=(m.total??m.value);}
   const age=(now-m.moveAt+700)/1650,scale=.85+.25*Math.sin(Math.PI*Math.min(1,age*2));sprite.visible=true;sprite.position.set(0,p.userData.label.position.y+.7+(reduceMotion?0:age*.55),0);sprite.scale.setScalar(reduceMotion?1:scale);sprite.material.opacity=Math.min(1,age*8,(1-age)*5);}}
  const local=tokens.get(state.you);
  if(state.opening){
   const shot=openingShot(state.opening,now,state.players),{age,seat}=shot;
   stats.visual.presented=seat?.slot;
   if(!introCamera)introCamera={from:camera.position.clone(),target:controls.target.clone()};
   if(local&&age>=0){
    const u=Math.min(1,age/2600),e=reduceMotion?1:u*u*(3-2*u);
    const end=shot.end,group=openingGroupFrame(state.players.map(p=>tokens.get(p.slot)?.position).filter(Boolean),camera.aspect);
    const dest=seat?tokens.get(seat.slot)?.position:null;
    const center=new T.Vector3(group.x,0,group.z);
    const point=dest?dest.clone().lerp(center,end):center;
    const close=7+Math.max(0,1/Math.max(.4,camera.aspect)-1)*2;
    const distance=dest?close+(group.distance-close)*end:group.distance;
    const angle=.32+.55*u+.35*end;
    const height=dest?3.7+end*5:7.8;
    const goal=new T.Vector3(point.x+Math.sin(angle)*distance,height,point.z+Math.cos(angle)*distance);
    if(u<1){camera.position.copy(introCamera.from).lerp(goal,e);controls.target.copy(introCamera.target).lerp(new T.Vector3(point.x,1.25,point.z),e);}
    else{const blend=reduceMotion?1:1-Math.exp(-Math.min(.15,(t-(introCamera.prev??t))/1000)*7);
     camera.position.lerp(goal,blend);controls.target.lerp(new T.Vector3(point.x,1.25,point.z),blend);}
    introCamera.prev=t;
   }
  }else if(!state.opening&&!introDone){stopIntro();focus='active';manualGlide=null;reacquireAt=t;stats.visual.presented=null;}

  stats.visual.cameraIntro=introCamera?'playing':introDone?'done':'waiting';stats.visual.dieVisible=dice.root.visible;stats.visual.dieTop=dice.root.visible?dice.topValue():null;
  const eco=state.economy;
  // Use the same fresh cue as the card prop and character animation.
  // Camera shots do not replay after reconnect, or take over manual views.
  const cue=state.phase==='await-roll'||m&&now<m.moveAt?cardCue:state.phase==='property-action'?crownCue??landingCue:null;
  const kind=cue===cardCue&&cue?'card':cue===landingCue&&cue?'landing':'crown',eventKey=cue?kind+':'+cue.turn+':'+cue.serial:null;
  // A socket packet can arrive after the browser has sampled this frame's
  // timestamp. Never consume a shot on a negative age or while a fork owns the eye.
  if(m&&!inHall&&!manualDragging&&!controls.kpRouteActive&&eco?.branching){
   resetShot();manualGlide=null;focus='active';
  }
  if(!m&&eventKey&&eventKey!==observed&&t>=cue.start){
   if(connected&&!reduceMotion&&!manualDragging&&focus==='active'&&!inHall&&!state.opening&&controls.enabled&&!controls.kpRouteActive){
    const caster=tokens.get(cue.slot);
    if(caster){observed=eventKey;resetShot();manualGlide=null;cut={pos:camera.position.clone(),target:controls.target.clone(),start:cue.start,kind,slot:cue.slot,recipient:kind==='card'?(cue.target??cue.victims?.[0]):null,turn:state.turn,key:eventKey};}
   }
  }
  if(cut){
   const caster=tokens.get(cut.slot),recipient=cut.recipient!=null?tokens.get(cut.recipient):null;
   const distance=caster&&recipient?caster.position.distanceTo(recipient.position):0;
   const chase=cut.kind==='card'&&recipient;
   const shot=chase?targetedShot(cue?.id,t-cut.start,camera.aspect):boardEventShot({kind:cut.kind,elapsed:t-cut.start,distance,aspect:camera.aspect});
   if(!shot||!caster||!connected||cut.turn!==state.turn||eventKey!==cut.key||inHall||state.opening||!controls.enabled||controls.kpRouteActive||focus!=='active'||manualDragging)resetShot();
   else{
    eventGoal.copy(caster.position);
    const dx=cut.pos.x-cut.target.x,dz=cut.pos.z-cut.target.z,flat=Math.hypot(dx,dz);
    let nx=flat>.001?dx/flat:.6,nz=flat>.001?dz/flat:.8;
    if(chase){
     const source=byId.get(cue.origins?.[cut.slot])??caster.position,target=byId.get(cue.origins?.[cut.recipient])??recipient.position;
     const pair=combatPairFrame({dx:target.x-source.x,dz:target.z-source.z,viewX:nx,viewZ:nz,aspect:camera.aspect,progress:(t-cut.start)/shot.duration,distance:shot.distance});
     if(pair){
      eventGoal.lerp(recipient.position,shot.progress);nx=pair.nx;nz=pair.nz;
      // Keep the victim large, even across the longest skyways.
      shot.distance+=Math.min(distance*.09,4)*Math.sin(Math.PI*shot.progress);
      shot.elevation=pair.elevation;
     }
    }
    if(chase&&distance<.1)eventGoal.copy(recipient.position);
    eventGoal.y+=shot.targetY;
    const planar=shot.distance*Math.sqrt(1-shot.elevation**2);
    eventEye.set(eventGoal.x+nx*planar,eventGoal.y+shot.distance*shot.elevation,eventGoal.z+nz*planar);
    controls.target.copy(cut.target).lerp(eventGoal,shot.weight);camera.position.copy(cut.pos).lerp(eventEye,shot.weight);
    if(cut.kind==='landing'){
     const u=(t-cut.start)/shot.duration;
     camera.position.y+=.15*Math.sin(6*Math.PI*u)*(1-u)**2;
    }
    if(cut.kind==='card'&&!reduceMotion&&[10,13,14,16].includes(cue.id)){
     const hit=(t-cut.start-(CARD_MS*.62))/220;
     if(hit>0&&hit<1)camera.position.y+=.085*Math.sin(4*Math.PI*hit)*(1-hit)**2;
    }
    stats.visual.cameraFraming={phase:cut.kind,recipient:cut.recipient,distance:Math.round(camera.position.distanceTo(controls.target)*100)/100};
   }
  }
  function visiblePawn(p){if(!p)return false;camera.lookAt(controls.target);camera.updateMatrixWorld(true);followFeet.copy(p.position).project(camera);followHead.copy(p.position);followHead.y+=p.userData.label?.position.y??2.0;followHead.project(camera);return insideFollowFrame(followHead,followFeet);}
  if(connected&&!manualDragging&&eco?.branching&&!inHall&&!state.opening&&!controls.kpRouteActive&&focus!=='active'){
   const next=liveFollowMode(state,focus,{manualAge:t-manualAt});
   if(next!==focus){focus=next;manualGlide=null;reacquireAt=t;}
  }
  if(controls.kpRouteActive)manualGlide=null;
  if(manualGlide&&!inHall&&!state.opening&&!controls.kpRouteActive&&controls.enabled){
   const g=manualGlide,sample=inspectionGlide(t-g.at,g.distance,reduceMotion);
   controls.target.lerpVectors(g.fromTarget,g.target,sample.weight);camera.position.lerpVectors(g.fromEye,g.eye,sample.weight);
   if(sample.done)manualGlide=null;
  }
  const targetSlot=m&&focus==='active'?m.slot:followSlot(state,focus);stats.visual.followMode=focus;stats.visual.followSlot=targetSlot;stats.visual.cameraInspection=focus!=='active';stats.visual.cameraGlide=!!manualGlide;
  if(focus==='off')stats.visual.cameraFraming={phase:'inspection',distance:Math.round(camera.position.distanceTo(controls.target)*100)/100};
  const dt=Math.min(.1,Math.max(0,(t-followTime)/1000));followTime=t;
  if(targetSlot!==null&&!cut&&!inHall&&!manualDragging&&!manualGlide){
   const p=tokens.get(targetSlot);
   if(p){
    // The world-space fork selector temporarily owns the camera. Do not
    // keep applying a relative zoom underneath it.
    if(!controls.enabled||controls.kpRouteActive)return;
    if(eco?.branching){
     const f=m?.slot===targetSlot?m.fork:null,choosing=f&&!f.chosen&&now>=f.at&&now<f.until;
     const phase=choosing?'fork':m?.slot===targetSlot?(now<m.moveAt?'roll':'walk'):state.phase==='property-action'?'arrival':'idle';
     const profile=boardCameraFrame({aspect:camera.aspect,fov:camera.fov,phase}),ease=cameraEase(dt,reduceMotion);
     let x=p.position.x,z=p.position.z,y=p.position.y+profile.targetY;
     if(choosing&&f.paths){const a=byId.get(f.paths.main[0]),b=byId.get(f.paths.side[0]);if(a&&b){x=(2*x+a.x+b.x)/4;z=(2*z+a.z+b.z)/4;}}
     else if(phase==='walk'){
      const pause=f?Math.max(0,Math.min(now,f.until)-f.at):0;
      const next=byId.get(m.path[Math.floor((now-m.moveAt-(m.pausedMs||0)-pause)/m.stepMs)]);
      if(next){
       // A cross-map bridge used to lead the camera several screens ahead.
       const dx=next.x-x,dz=next.z-z,span=Math.hypot(dx,dz);
       const lead=Math.min(profile.lead,1.15/Math.max(.01,span));
       x+=dx*lead;z+=dz*lead;
       if(span>7)profile.distance+=Math.min(6,(span-7)*.22);
      }
     }
     followGoal.set(x,y,z);
     followOffset.copy(camera.position).sub(controls.target);
     const horizontal=Math.hypot(followOffset.x,followOffset.z),nx=horizontal>.001?followOffset.x/horizontal:.60,nz=horizontal>.001?followOffset.z/horizontal:.80;
     const planar=profile.distance*Math.sqrt(1-profile.elevation**2);
     followEye.set(x+nx*planar,y+profile.distance*profile.elevation,z+nz*planar);
     const tracking=phase==='roll'?Math.max(ease,1-Math.exp(-dt*12)):phase==='walk'?Math.max(ease,1-Math.exp(-dt*16)):ease;
     controls.target.lerp(followGoal,tracking);camera.position.lerp(followEye,tracking);
     const rescue=focus==='active'&&shouldRescueFollow({visible:visiblePawn(p),phase,age:t-reacquireAt,reduced:reduceMotion});if(rescue){const catchUp=reduceMotion||!m?1:1-Math.exp(-dt*19);
      controls.target.lerp(followGoal,catchUp);camera.position.lerp(followEye,catchUp);camera.lookAt(controls.target);camera.updateMatrixWorld(true);}
     stats.visual.cameraFraming={phase,distance:Math.round(camera.position.distanceTo(controls.target)*100)/100,visible:visiblePawn(p),rescued:rescue};
    }else{
     const dx=p.position.x-controls.target.x,dz=p.position.z-controls.target.z;
     controls.target.x+=dx;controls.target.z+=dz;camera.position.x+=dx;camera.position.z+=dz;
    }
   }
  }
 }
 function beginInspection(mode){
  resetShot();stopIntro();manualGlide=null;focus=mode;manualAt=performance.now();
 }
 function glideTo(target,eye){
  if(!state?.economy?.branching||reduceMotion){controls.target.copy(target);camera.position.copy(eye);controls.update();return;}
  manualGlide={at:performance.now(),fromTarget:controls.target.clone(),fromEye:camera.position.clone(),target,eye,distance:controls.target.distanceTo(target)};
 }
 function lookAtStop(n){
  if(!n||controls.kpRouteActive)return;
  beginInspection('off');
  const target=new T.Vector3(n.x,.8,n.z),profile=boardCameraFrame({aspect:camera.aspect,fov:camera.fov,phase:'idle'});
  const side=profile.distance;
  const eye=state?.economy?.branching?new T.Vector3(n.x+side*.42,.8+side*.69,n.z+side*.59):new T.Vector3(n.x+8,12,n.z+11);
  glideTo(target,eye);
 }
 function focusSelf(){
  if(controls.kpRouteActive)return;
  beginInspection('self');const p=tokens.get(state?.you);if(!p)return;
  const target=new T.Vector3(p.position.x,.8,p.position.z);
  if(state?.economy?.branching){
   const f=boardCameraFrame({aspect:camera.aspect,fov:camera.fov,phase:'idle'}),d=f.distance;
   glideTo(target,new T.Vector3(target.x+d*.42,target.y+d*.69,target.z+d*.59));
  }else glideTo(target,new T.Vector3(target.x+13,17,target.z+16));
 }
 function inspectOverview(){
  if(controls.kpRouteActive)return false;
  beginInspection('off');
  if(!state?.economy?.branching)return false;
  const scale=Math.max(1,1.12/camera.aspect);glideTo(new T.Vector3(0,-3.4,0),new T.Vector3(9*scale,65*scale,75*scale));return true;
 }
 function resumeFollow(){
  if(!state?.economy?.branching||state.opening||controls.kpRouteActive)return;
  resetShot();stopIntro();manualGlide=null;focus='active';manualAt=-Infinity;reacquireAt=performance.now();
 }
 function requestRoll(){if(!connected||!state||state.opening||state.phase!=='await-roll'||state.activeSlot!==state.you)return;socket.timeout(5000).emit('board:roll',{matchId:state.id,turn:state.turn},(err,result)=>{if(err||!result?.ok){stats.error=err?'Bağlantı zaman aşımı':result?.error||'Hamle uygulanamadı';onState(stats);}});}
 function loadSocket(){return typeof window.io==='function'?Promise.resolve():new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/socket.io/socket.io.js';s.onload=resolve;s.onerror=reject;document.head.append(s);});}
 loadSocket().then(()=>{if(closed)return;stats.transport='connecting';socket=window.io(room&&/^[A-F0-9]{16}$/.test(room)?'/arena-world-match-'+room:'/arena-world-lab',{auth:{token},forceNew:true,autoConnect:false,transports:['websocket','polling'],tryAllTransports:true});unbindConnection=bindBoardConnection(socket,{receive:ingest,lost,onConnect(){stats.transport='awaiting-state';stats.loadedSent=false;}});socket.on('board:chat',event=>{if(connected&&event&&typeof event.text==='string'&&typeof event.name==='string'){const kind=new Map([['👋','wave'],['👏','clap'],['🎉','cheer'],['💃','dance']]).get(event.text);
 if(kind)gestures.set(event.slot,{kind,at:event.at});
 stats.chatEvent=event;onState(stats);delete stats.chatEvent;}});socket.connect();function lost(stopped){
  if(closed)return;
  connected=stats.connected=false;manualGlide=null;manualDragging=false;resetShot();cardCue=null;crownCue=null;landingCue=null;stats.cardCue=null;stats.crownCue=null;stats.landingCue=null;
  stats.transport=stopped?'stopped':'reconnecting';stats.linkStopped=stopped;
  stats.error=stopped?'Maç bağlantısı kapandı.':'Yeniden bağlanılıyor…';
  onState(stats);
 }
  }).catch(()=>{if(!closed){stats.transport='load-error';stats.linkStopped=true;stats.error='Bağlantı yüklenemedi';onState(stats)}});
 return {stats,update,clock:localTime,requestRoll,requestReady(round,ready,done){if(!connected)return done({ok:false});socket.timeout(5000).emit('board:mini-ready',{round,ready},(err,result)=>done(err?{ok:false}:result));},sendChat(text,done){if(!connected)return done({ok:false,error:'Bağlantı yok.'});socket.timeout(5000).emit('board:chat',{text},(err,result)=>done(err?{ok:false,error:'Bağlantı zaman aşımı.'}:result));},getPawn:slot=>tokens.get(slot),getActor:slot=>actors.get(slot),requestReflex(id,attempt,done){if(!connected){done({ok:false});return;}socket.timeout(5000).emit('board:reflex-press',{id,attempt},(err,result)=>done(err?{ok:false}:result));},requestColor(id,question,choice,done){if(!connected){done({ok:false});return;}socket.timeout(5000).emit('board:color-choose',{id,question,choice},(err,result)=>done(err?{ok:false}:result));},requestLength(id,choice,done){if(!connected){done({ok:false});return;}socket.timeout(5000).emit('board:length-choose',{id,choice},(err,result)=>done(err?{ok:false}:result));},requestTiming(id,question,done){if(!connected){done({ok:false});return;}socket.timeout(5000).emit('board:timing-press',{id,question},(err,result)=>done(err?{ok:false}:result));},requestLuckMove(id,turn,x,z,done){if(!connected){done({ok:false});return;}socket.timeout(1000).emit('board:luck-move',{id,turn,x,z},(err,result)=>done(err?{ok:false}:result));},requestLuckChoose(id,turn,button,done){if(!connected){done({ok:false});return;}socket.timeout(3000).emit('board:luck-choose',{id,turn,button},(err,result)=>done(err?{ok:false}:result));},requestGlassInput(id,seq,x,z,run,jump,done){if(!connected){done({ok:false});return;}socket.timeout(1000).emit('board:glass-input',{id,seq,x,z,run,jump},(err,result)=>done(err?{ok:false}:result));},requestBalanceInput(id,seq,x,z,run,jump,done){if(!connected){done({ok:false});return;}socket.timeout(1000).emit('board:balance-input',{id,seq,x,z,run,jump},(err,result)=>done(err?{ok:false}:result));},requestFieldInput(kind,data){
  if(connected&&state?.[kind]&&['fishing','monster',...festival].includes(kind)) ((kind==='fishing'||games[kind])&&data.keys?socket:socket.volatile).timeout(1200).emit('board:'+kind+'-input',data,()=>{});
 },requestIceInput(id,seq,x,z,run,jump,push,done){if(!connected){done({ok:false});return;}socket.timeout(1000).emit('board:ice-input',{id,seq,x,z,run,jump,push},(err,result)=>done(err?{ok:false}:result));},requestProperty(action,extra,done){if(!connected||!state){done({ok:false,error:'OFFLINE'});return;}socket.timeout(5000).emit('board:property-action',{...extra,matchId:state.id,turn:state.turn,action},(err,result)=>done(err?{ok:false,error:'OFFLINE'}:result));},lookAt:lookAtStop,focus:focusSelf,overview:inspectOverview,resumeFollow,inspectZoom(){if(state?.economy?.branching&&!controls.kpRouteActive)beginInspection('off');},dispose(){controls.removeEventListener('start',manualCamera);controls.removeEventListener('end',endManualCamera);window.removeEventListener('blur',endManualCamera);controls.removeEventListener('start',resetShot);controls.removeEventListener('start',stopIntro);closed=true;unbindConnection?.();abort.abort();socket?.disconnect();dice.dispose();secondDie?.dispose();for(const actor of actors.values())actor.dispose();actors.clear();root.traverse(o=>{if(o.material){o.material.map?.dispose();o.material.dispose();}});sphere.dispose();body.dispose();base.dispose();root.removeFromParent();}};
}

'use strict';
const {compareIce,STEP:ICE_STEP,DURATION:ICE_DURATION,RADIUS:ICE_RADIUS,radiusAt:iceRadiusAt}=require('./arena-world-ice');
const {compareBalance,STEP:BALANCE_STEP,DURATION:BALANCE_DURATION,GRACE:BALANCE_GRACE,RADIUS:BALANCE_RADIUS}=require('./arena-world-balance');
const {compareGlass,ROWS:GLASS_ROWS,DURATION:GLASS_DURATION,STEP:GLASS_STEP,RESPAWN:GLASS_RESPAWN}=require('./arena-world-glass');
// Server-authoritative board pilot. No account writes, economy, winner or live lobby wiring.
// Caller must supply authenticated participant IDs and the trusted server clock.
// Timing constants are visual synchronization timings, not approved gameplay time limits.
const {randomInt,randomUUID}=require('node:crypto');
const {createRace,forks,jump}=require('./arena-world-crown');
const {routePath,skyways}=require('./crown-routes.cjs');
const {ATTEMPTS,PENALTY_MS}=require('./arena-world-reflex');
const {RANGES:TIMING_RANGES,WINDOW_MS:TIMING_WINDOW,PENALTY_MS:TIMING_PENALTY,compareTiming}=require('./arena-world-timing');
const VISUAL_TIMING=Object.freeze({dice:2250,reveal:700,step:1050});
const STOP_PRESENTATION=Object.freeze({quiet:2200,event:3200,purchase:2400});
function createBoardMatch({players,nodes,now=Date.now,random=randomInt,id=randomUUID(),crownRace=false,branching=false,economyEnabled=crownRace,maxRounds=crownRace?15:16,economyRandom=randomInt,stockRandom,offlineTurnMs=null,relaxedDecisions=false}={}){
 if(!Array.isArray(players)||players.length<2||players.length>8)throw Error('2–8 oyuncu gerekli.');
 const seats=players.map(p=>{
  if(!p||typeof p.id!=='string'||!p.id||!Number.isInteger(p.slot)||p.slot<0||p.slot>7)throw Error('Geçersiz oyuncu.');
  return {id:p.id,slot:p.slot,node:1,online:true};
 }).sort((a,b)=>a.slot-b.slot);
 if(new Set(seats.map(p=>p.id)).size!==seats.length||new Set(seats.map(p=>p.slot)).size!==seats.length)throw Error('Tekrarlanan oyuncu veya koltuk.');
 if(!Array.isArray(nodes)||nodes.length!==44)throw Error('44 durak gerekli.');
 const route=new Map(nodes.map(n=>[n.id,n.next]));let cursor=1;const seen=new Set();
 for(let i=0;i<44;i++){if(seen.has(cursor)||!route.has(cursor)||!Number.isInteger(cursor)||cursor<1||cursor>44)throw Error('Geçersiz rota.');seen.add(cursor);cursor=route.get(cursor);}
 if(cursor!==1||route.size!==44)throw Error('Rota kapalı değil.');
 if(economyEnabled&&!(crownRace?[10,15,20]:[12,16,20]).includes(maxRounds))throw Error('Invalid round count');
 if(offlineTurnMs!==null&&(!Number.isSafeInteger(offlineTurnMs)||offlineTurnMs<1000))throw Error('Invalid offline grace');
 const race=crownRace?createRace(seats,maxRounds,economyRandom,undefined,{branching,stockRandom}):null;
 const economy=race||(economyEnabled?require('./arena-world-economy').createEconomy({players:seats.map(p=>p.id),nodes,random:economyRandom}):null);
 let phase='await-roll',round=1,index=0,turn=1,revision=0,motion=null,last=null,lastMiniGame=null,offlineDeadline=null;
 const fail=error=>({ok:false,error});
 const first=race&&branching?economyRandom(0,seats.length):0;
 let order=seats.slice(first).concat(seats.slice(0,first)),walk=null;
 const current=()=>order[index];
 const slotFor=id=>seats.find(p=>p.id===id)?.slot??null;
 function publicEconomy(){if(race)return race.snapshot();if(!economy)return null;const e=economy.snapshot();const {active,offer}=e;return {revision:e.revision,players:e.players.map(({id,...a})=>({slot:slotFor(id),...a})),properties:e.properties.map(({owner,...p})=>({...p,ownerSlot:slotFor(owner)})),active:active?{turn:active.turn,node:active.node,slot:slotFor(active.id),upgraded:active.upgraded,due:active.due,creditorSlot:slotFor(active.creditor),buyOpen:active.buyOpen,arrivalDelta:active.arrivalDelta}:null,offer:offer?{id:offer.id,turn:offer.turn,fromSlot:slotFor(offer.from),toSlot:slotFor(offer.to),give:offer.give,take:offer.take}:null};}
 const decision=relaxedDecisions?{roll:60000,stop:45000,shop:60000,duel:20000,fork:60000}:{roll:30000,stop:20000,shop:35000,duel:7500,fork:branching?60000:5000};
 let phaseLimit=null,autoFinishMs=null;
 function stopPresentation(purchased=false){
  if(!branching)return STOP_PRESENTATION.event;
  if(purchased)return STOP_PRESENTATION.purchase;
  const a=race.snapshot().arrival;
  // Keep the presentation time for rewards, hazards, duels, shops and portals.
  return a?.tile==='safe'&&!a.transport&&!a.impact&&!a.contacts?.length&&!a.cashDelta&&!a.contractReward&&!a.item&&!a.crown
   ?STOP_PRESENTATION.quiet:STOP_PRESENTATION.event;
 }
 function resetOffline(purchased=false){
  autoFinishMs=null;
  if(race?.dueling()){offlineDeadline=phaseLimit=now()+decision.duel;return}
  if(race){
   let window=null;
   if(phase==='await-roll')window=decision.roll;
   else if(phase==='property-action'){
    if(race.needsChoice(current()))window=race.snapshot().offer?.shop?decision.shop:decision.stop;
    else window=autoFinishMs=stopPresentation(purchased);
   }
   phaseLimit=window===null?null:now()+window;
   offlineDeadline=phaseLimit===null||current().online?phaseLimit:Math.min(phaseLimit,now()+4500);return
  }
 offlineDeadline=offlineTurnMs!==null&&!current().online&&['await-roll','property-action'].includes(phase)?now()+offlineTurnMs:null;}
 function advance(){race?.reset();if(index===seats.length-1){phase='minigame-pending';}else{index++;turn++;phase='await-roll';}resetOffline();}
 function beginClock(){if(race)resetOffline()}
 function snapshot(){
  const active=['await-roll','moving','property-action'].includes(phase)?current():null;
  return {id,revision,round,turn,phase,...(race?{rollOrder:order.map(p=>p.slot)}:{}),activeSlot:active?.slot??null,players:seats.map(({slot,node,online})=>({slot,node,online})),motion:motion?structuredClone(motion):null,last:last?{...last,path:[...last.path]}:null,serverTime:now(),offlineDeadline,...(race&&branching?{autoFinishMs:phase==='property-action'?autoFinishMs:null}:{}),lastMiniGame:lastMiniGame?structuredClone(lastMiniGame):null,...(economy?{economy:publicEconomy(),maxRounds,...(phase==='finished'?{standings:race?race.standings():economy.standings().map(({id,...row})=>({slot:slotFor(id),...row}))}:{})}:{})};
 }
 function tick(){
  if(offlineDeadline!==null&&now()>=offlineDeadline&&(race||!current().online)){
   if(phase==='await-roll'){startRoll();return true;}
   if(phase==='property-action'&&race?.dueling()){race.settleDuel();resetOffline();revision++;return true}
   if(phase==='property-action'&&race){if(walk?.waiting)resume();else advance();revision++;return true}
   if(phase==='property-action'){const r=economy.finishTurn(current().id,turn);if(r.ok){advance();revision++;return true;}}
  }
  if(phase!=='moving')return false;
  const fork=motion.fork;
  if(walk&&fork&&!fork.chosen&&now()>=fork.until){
   resolveFork(fork,false,fork.until);revision++;
   if(now()<motion.endsAt)return true;
  }
  if(now()<motion.endsAt)return false;
  const p=current();if(economy&&!race)economy.arrive(p.id,{turn,from:motion.from,path:motion.path});p.node=motion.path.at(-1);if(race){
   race.arrive(p,motion.path,walk,!!walk?.waiting);
   if(!race.snapshot().offer?.checkpoint)walk=null;
  }last=motion;motion=null;revision++;
  if(economy){phase='property-action';resetOffline();}else advance();
  return true;
 }
 function roll(playerId,request){
  tick();
  // Never accept client-supplied value, path, node, time or completion.
  if(!request||typeof request!=='object'||Array.isArray(request)||Object.keys(request).length!==2||request.matchId!==id||request.turn!==turn)return fail('STALE_OR_INVALID_TURN');
  if(phase!=='await-roll')return fail('PHASE_LOCKED');
  if(current().id!==playerId)return fail('NOT_YOUR_TURN');
  if(!current().online)return fail('OFFLINE');
  return startRoll();
 }
 // Split only the committed prefix. An earlier fork may replace the entire suffix.
 function resume(){
  const {remaining}=walk,p=current(),from=p.node;
  race.resume();walk.waiting=false;
  if(remaining.length){walk.visited.add(p.node);walk.from=p.node;}
  if(!remaining.length){
   race.arrive(p,[],walk);walk=null;resetOffline();return;
  }
  const at=now();
  motion={slot:p.slot,turn,from,path:remaining,value:last.value,total:last.total,
   resumed:true,startedAt:at,moveAt:at,stepMs:last.stepMs,endsAt:at+remaining.length*last.stepMs};
  phase='moving';offlineDeadline=phaseLimit=autoFinishMs=null;
  queueFork(0);
 }
 function resolveFork(f,side,t){
  f.chosen=true;motion.endsAt-=f.until-t;f.until=t;
  if(side)motion.path.splice(f.index,motion.path.length-f.index,...f.paths.side);
  const pause=motion.pausedMs??0;
  motion.pausedMs=pause+t-f.at;
  queueFork(f.index+1);
  if(motion.fork===f)motion.pausedMs=pause;
 }
 function queueFork(start){
  const {path,from,stepMs,moveAt}=motion;
  const crowns=walk?race.snapshot().crowns:[];
  for(let index=start;index<=path.length;index++){
   if(index&&crowns.includes(path[index-1])&&!walk.visited.has(path[index-1])){
    walk.waiting=true;walk.remaining=path.splice(index);
    motion.endsAt-=walk.remaining.length*stepMs;
    path.slice(0,-1).forEach(n=>walk.visited.add(n));
    walk.from=from;
    break;
   }
   if(index===path.length||!current().online)continue;
   const node=index?path[index-1]:from;
   if(!forks.includes(node)||!branching&&skyways.has(node))continue;
   const at=moveAt+index*stepMs+(motion.pausedMs||0);
   motion.fork={node,index,at,until:at+decision.fork,...(branching?{paths:{main:path.slice(index),side:routePath(node,path.length-index,true)},crossing:skyways.get(node)}:{})};
   motion.endsAt+=decision.fork;break;
  }
 }
 function startRoll(){
  const rolled=race?.roll(current(),random);const value=rolled?.value??random(1,7);if(!Number.isInteger(value)||value<1||value>6)throw Error('Invalid server random source');
  const path=rolled?.path??[];let n=current().node;if(!race)for(let i=0;i<value;i++){n=route.get(n);path.push(n);}
  const startedAt=now(),moveAt=startedAt+VISUAL_TIMING.dice+VISUAL_TIMING.reveal;
  motion={...rolled,slot:current().slot,turn,from:current().node,value,path,startedAt,moveAt,stepMs:race?650:VISUAL_TIMING.step,endsAt:moveAt+path.length*(race?650:VISUAL_TIMING.step)};
  walk=race&&branching?{visited:new Set(),from:current().node}:null;
  if(race&&(walk||current().online)&&!race.snapshot().fast){
   queueFork(0);
  }
  phase='moving';offlineDeadline=null;revision++;
  return {ok:true,state:snapshot()};
 }
 function setOnline(playerId,online){const p=seats.find(p=>p.id===playerId);if(!p||typeof online!=='boolean')return false;if(p.online!==online){
  // An expired offline decision belongs to the server even if a reconnect
  // reaches this handler just before the next transport timer.
  if(online&&p===current()&&offlineDeadline!==null&&now()>=offlineDeadline)tick();
  p.online=online;if(p===current()){
   if(!online&&phase==='moving'&&motion.fork&&!motion.fork.chosen){
    const f=motion.fork,deadline=Math.max(f.at,now())+4500;
    if(deadline<f.until){motion.endsAt-=f.until-deadline;f.until=deadline}
   }
   if(!race)resetOffline();
   else if(!race.dueling()&&offlineDeadline!==null)offlineDeadline=online?phaseLimit:Math.min(offlineDeadline,now()+4500);
  }revision++;}return true;}
 // Only the future trusted minigame service may call this. No client event is exposed.
 function propertyAction(playerId,request){
  if(race){
   tick();
   if(!request||request.matchId!==id||request.turn!==turn)return fail('STALE_OR_INVALID_TURN');
   const actor=seats.find(p=>p.id===playerId);
   if(!actor?.online)return fail('OFFLINE');
   if(phase==='property-action'&&race.dueling()){
    if(request.action!=='duel'||!race.play(actor.slot,request.move))return fail('INVALID_ACTION');
    if(!race.dueling())resetOffline();revision++;return {ok:true}
   }
   if(actor!==current())return fail('NOT_YOUR_TURN');
   if(phase==='moving'&&request.action==='fork'){
    const f=motion.fork,t=now();
    if(!f||f.chosen||(motion.pausedMs!==undefined&&request.index!==f.index)||(request.index!==undefined&&request.index!==f.index)||typeof request.fast!=='boolean'||t<f.at||t>=f.until)return fail('INVALID_ACTION');
    if(walk){resolveFork(f,request.fast,t);revision++;return {ok:true}}
    f.chosen=true;motion.endsAt-=f.until-t;f.until=t;
    if(request.fast){if(branching)motion.path.splice(f.index,motion.path.length-f.index,...f.paths.side);else for(let i=f.index;i<motion.path.length;i++)motion.path[i]=jump(motion.path[i]+3);}
    if(branching){
     const pause=motion.pausedMs??0;
     motion.pausedMs=pause+t-f.at;queueFork(f.index+1);
     if(motion.fork===f)motion.pausedMs=pause;
    }
    revision++;return {ok:true}
   }
   if(phase==='await-roll'){if(!race.use(current(),request))return fail('INVALID_ACTION')}
   else if(phase==='property-action'){
    if(walk?.waiting){
     if(request.checkpoint!==race.snapshot().serial)return fail('STALE_OR_INVALID_TURN');
     if(request.action!=='finish'&&(request.action!=='crown'||!race.purchase(current(),request)))return fail('INVALID_ACTION');
     resume();
    }else if(request.checkpoint!=null)return fail('STALE_OR_INVALID_TURN');
    else if(request.action==='finish')advance();
    else {
     if(!race.purchase(current(),request))return fail('INVALID_ACTION');
     // A real decision retains its deadline; a completed purchase should not
     // leave the room waiting for the former shop/crown decision window.
     if(branching&&!race.needsChoice(current()))resetOffline(request.action!=='transfer');
    }
   }else return fail('PHASE_LOCKED');
   revision++;return {ok:true};
  }
  if(!economy||phase!=='property-action')return fail('PHASE_LOCKED');
  if(!request||request.matchId!==id||request.turn!==turn||typeof request.action!=='string')return fail('STALE_OR_INVALID_TURN');
  const actor=seats.find(p=>p.id===playerId);if(!actor?.online)return fail('OFFLINE');
  const {action,node,offerId,accept,toSlot,give,take}=request;let result;
  if(action==='respond'){result=economy.respond(playerId,turn,offerId,accept);}
  else{
   if(current().id!==playerId)return fail('NOT_YOUR_TURN');
   switch(action){
    case 'buy':result=economy.buy(playerId,turn);break;
    case 'upgrade':result=economy.upgrade(playerId,turn,node);break;
    case 'sellBuilding':result=economy.sellBuilding(playerId,turn,node);break;
    case 'sellCity':result=economy.sellCity(playerId,turn,node);break;
    case 'propose':result=economy.propose(playerId,turn,seats.find(p=>p.slot===toSlot)?.id,give,take);break;
    case 'finish':result=economy.finishTurn(playerId,turn);if(result.ok)advance();break;
    default:return fail('INVALID_ACTION');
   }
  }
  if(result.ok||result.error==='OFFER_CHANGED')revision++;
  return result;
 }
 function nextRound(completedRound,ranking,qualifiedCount){
  if(phase!=='minigame-pending'||completedRound!==round)return false;
  if(economy){if(race){
   if(!Array.isArray(ranking)||ranking.length!==seats.length||new Set(ranking).size!==seats.length||ranking.some(id=>!seats.some(s=>s.id===id))||!Number.isInteger(qualifiedCount)||qualifiedCount<0||qualifiedCount>seats.length)return false;
   race.settle(ranking,qualifiedCount);
   order=ranking.map(id=>seats.find(p=>p.id===id));
  }else if(!economy.rewardRound(round,ranking,qualifiedCount).ok)return false;if(round===maxRounds){phase='finished';revision++;return true;}}
  round++;turn++;index=0;phase='await-roll';resetOffline();revision++;return true;
 }
 // Trusted reflex completion: ranking contains seats, never user-supplied timing or money.
 // Only split exact ties after the original engine scores have been checked.
 // Rotate priority across sparse seats. Reconnects never change an announced result.
 function ranked(kind,rows){
  if(!race||!branching)return rows;
  const keys={
   reflex:['ms','hits'],color:['correct','totalMs'],length:['correct','totalMs'],
   timing:['totalErrorMs','answered'],glass:['finishMs','bestRow','bestMs'],
   balance:['eliminatedMs','distanceMm'],ice:['eliminatedMs','kills','distanceMm']
  }[kind];
  if(!keys)return rows;
  const priority=slot=>(seats.findIndex(p=>p.slot===slot)+seats.length-(first+round-1)%seats.length)%seats.length;
  const result=[];
  for(let i=0;i<rows.length;){
   let end=i+1;
   while(end<rows.length&&keys.every(key=>rows[i][key]===rows[end][key]))end++;
   result.push(...rows.slice(i,end).sort((a,b)=>priority(a.slot)-priority(b.slot)));
   i=end;
  }
  return result.map((p,i)=>({...p,rank:i+1,...(['ice','balance'].includes(kind)?{status:i===0?'winner':p.eliminatedMs===null?'survivor':'eliminated'}:{})}));
 }
 function completeReflex(completedRound,ranking){
  if(phase!=='minigame-pending'||completedRound!==round||!Array.isArray(ranking)||ranking.length!==seats.length)return false;
  if(new Set(ranking.map(p=>p?.slot)).size!==seats.length||ranking.some(p=>!p||!seats.some(s=>s.slot===p.slot)||!Array.isArray(p.attempts)||p.attempts.length!==ATTEMPTS||p.attempts.some(a=>!a||!['hit','early','missed'].includes(a.status)||!Number.isFinite(a.ms)||(a.status==='hit'?(a.ms<0||a.ms>=PENALTY_MS):a.ms!==PENALTY_MS))))return false;
  const valid=ranking.every(p=>{const hits=p.attempts.filter(a=>a.status==='hit').length;return p.hits===hits&&p.ms===p.attempts.reduce((s,a)=>s+a.ms,0)&&p.status===(hits?'hit':p.attempts.some(a=>a.status==='early')?'early':'missed');});
  if(!valid||ranking.some((p,i)=>i>0&&(p.ms<ranking[i-1].ms||(p.ms===ranking[i-1].ms&&p.slot<ranking[i-1].slot))))return false;
  const qualified=ranking.filter(p=>p.hits>0).length;
  ranking=ranked('reflex',ranking);
  const rows=ranking.map((p,i)=>({slot:p.slot,status:p.status,ms:p.ms,hits:p.hits,attempts:p.attempts.map(a=>({...a})),rank:i+1,reward:economy&&i<qualified?(race?race.reward(i):[60,45,30,15][i]||0):0}));
  if(!nextRound(completedRound,ranking.map(p=>seats.find(s=>s.slot===p.slot).id),qualified))return false;
  lastMiniGame={kind:'reflex',round:completedRound,ranking:rows};return true;
 }
 // Ten private questions: correctness first, then total server-measured response time.
 function completeColor(completedRound,ranking){
  if(phase!=='minigame-pending'||completedRound!==round||!Array.isArray(ranking)||ranking.length!==seats.length)return false;
  if(new Set(ranking.map(p=>p?.slot)).size!==seats.length||ranking.some(p=>!p||!seats.some(s=>s.slot===p.slot)||!Array.isArray(p.answers)||p.answers.length!==10))return false;
  for(const p of ranking){for(const a of p.answers){if(!a||!['hit','wrong','early','miss'].includes(a.status)||!Number.isFinite(a.ms))return false;if(a.status==='miss'){if(a.choice!==null||a.ms!==4000)return false;}else{if(!Number.isInteger(a.choice)||a.choice<0||a.choice>8)return false;if(a.status==='early'?a.ms!==4000:a.ms<120||a.ms>=4000)return false;}}
   if(p.correct!==p.answers.filter(a=>a.status==='hit').length||p.totalMs!==p.answers.reduce((n,a)=>n+a.ms,0))return false;}
  if(ranking.some((p,i)=>i>0&&(p.correct>ranking[i-1].correct||(p.correct===ranking[i-1].correct&&(p.totalMs<ranking[i-1].totalMs||(p.totalMs===ranking[i-1].totalMs&&p.slot<ranking[i-1].slot))))))return false;
  const qualified=ranking.filter(p=>p.correct>0).length;
  ranking=ranked('color',ranking);
  const rows=ranking.map((p,i)=>({slot:p.slot,correct:p.correct,totalMs:p.totalMs,rank:race&&branching?i+1:ranking.findIndex(q=>q.correct===p.correct&&q.totalMs===p.totalMs)+1,reward:economy&&i<qualified?(race?race.reward(i):[60,45,30,15][i]||0):0}));
  if(!nextRound(completedRound,ranking.map(p=>seats.find(s=>s.slot===p.slot).id),qualified))return false;
  lastMiniGame={kind:'color',round:completedRound,ranking:rows};return true;
 }
 function completeLength(completedRound,ranking){
  if(phase!=='minigame-pending'||completedRound!==round||!Array.isArray(ranking)||ranking.length!==seats.length)return false;
  if(new Set(ranking.map(p=>p?.slot)).size!==seats.length||ranking.some(p=>!p||!seats.some(s=>s.slot===p.slot)||!Array.isArray(p.answers)||p.answers.length!==3))return false;
  for(const p of ranking){for(const a of p.answers){if(!a||!['hit','wrong','early','miss'].includes(a.status)||!Number.isFinite(a.ms))return false;if(a.status==='miss'){if(a.choice!==null||a.ms!==5000)return false;}else{if(!Number.isInteger(a.choice)||a.choice<0||a.choice>3)return false;if(a.status==='early'?a.ms!==5000:a.ms<120||a.ms>=5000)return false;}}
   if(p.correct!==p.answers.filter(a=>a.status==='hit').length||p.totalMs!==p.answers.reduce((n,a)=>n+a.ms,0))return false;}
  if(ranking.some((p,i)=>i>0&&(p.correct>ranking[i-1].correct||(p.correct===ranking[i-1].correct&&(p.totalMs<ranking[i-1].totalMs||(p.totalMs===ranking[i-1].totalMs&&p.slot<ranking[i-1].slot))))))return false;
  const qualified=ranking.filter(p=>p.correct>0).length;
  ranking=ranked('length',ranking);
  const rows=ranking.map((p,i)=>({slot:p.slot,correct:p.correct,totalMs:p.totalMs,rank:race&&branching?i+1:ranking.findIndex(q=>q.correct===p.correct&&q.totalMs===p.totalMs)+1,reward:economy&&i<qualified?(race?race.reward(i):[60,45,30,15][i]||0):0}));
  if(!nextRound(completedRound,ranking.map(p=>seats.find(s=>s.slot===p.slot).id),qualified))return false;
  lastMiniGame={kind:'length',round:completedRound,ranking:rows};return true;
 }
 function completeTiming(completedRound,ranking){
  if(phase!=='minigame-pending'||completedRound!==round||!Array.isArray(ranking)||ranking.length!==seats.length)return false;
  if(new Set(ranking.map(p=>p?.slot)).size!==seats.length||ranking.some(p=>!p||!seats.some(s=>s.slot===p.slot)||!Array.isArray(p.attempts)||p.attempts.length!==TIMING_RANGES.length))return false;
  for(const p of ranking){for(const [i,a] of p.attempts.entries()){const [lo,hi]=TIMING_RANGES[i];if(!a||!Number.isInteger(a.targetMs)||a.targetMs<lo||a.targetMs>hi||a.targetMs%10!==0||a.targetMs!==ranking[0].attempts[i]?.targetMs)return false;
   if(a.status==='miss'){if(a.elapsedMs!==null||a.errorMs!==TIMING_PENALTY)return false;}else if(a.status!=='press'||!Number.isInteger(a.elapsedMs)||a.elapsedMs<0||a.elapsedMs>=TIMING_WINDOW||a.errorMs!==Math.abs(a.elapsedMs-a.targetMs))return false;}
   if(p.totalErrorMs!==p.attempts.reduce((n,a)=>n+a.errorMs,0)||p.answered!==p.attempts.filter(a=>a.status==='press').length)return false;}
  if(ranking.some((p,i)=>i>0&&compareTiming(ranking[i-1],p)>0))return false;
  const qualified=ranking.filter(p=>p.answered>0).length;
  ranking=ranked('timing',ranking);
  const rows=ranking.map((p,i)=>({slot:p.slot,totalErrorMs:p.totalErrorMs,answered:p.answered,rank:race&&branching?i+1:ranking.findIndex(q=>q.totalErrorMs===p.totalErrorMs)+1,reward:economy&&i<qualified?(race?race.reward(i):[60,45,30,15][i]||0):0}));
  if(!nextRound(completedRound,ranking.map(p=>seats.find(s=>s.slot===p.slot).id),qualified))return false;
  lastMiniGame={kind:'timing',round:completedRound,ranking:rows};return true;
 }
 // Only the trusted elimination engine can complete the match.
 function completeLuck(completedRound,ranking){
  if(phase!=='minigame-pending'||completedRound!==round||!Array.isArray(ranking)||ranking.length!==seats.length)return false;
  if(new Set(ranking.map(p=>p?.slot)).size!==seats.length||ranking.some((p,i)=>!p||!seats.some(s=>s.slot===p.slot)||p.rank!==i+1))return false;
  if(ranking[0].status!=='winner'||ranking[0].eliminatedTurn!==null)return false;
  for(let i=1;i<ranking.length;i++){const p=ranking[i];if(!['red','timeout'].includes(p.status)||!Number.isSafeInteger(p.eliminatedTurn)||p.eliminatedTurn<1||(i>1&&p.eliminatedTurn>=ranking[i-1].eliminatedTurn))return false;}
  const rows=ranking.map((p,i)=>({slot:p.slot,rank:i+1,status:p.status,eliminatedTurn:p.eliminatedTurn,reward:economy?(race?race.reward(i):[60,45,30,15][i]||0):0}));
  if(!nextRound(completedRound,ranking.map(p=>seats.find(s=>s.slot===p.slot).id),ranking.length))return false;
  lastMiniGame={kind:'luck',round:completedRound,ranking:rows};return true;
 }
 function completeGlass(completedRound,ranking){
  if(phase!=='minigame-pending'||completedRound!==round||!Array.isArray(ranking)||ranking.length!==seats.length)return false;
  if(new Set(ranking.map(p=>p?.slot)).size!==seats.length||ranking.some((p,i)=>!p||!seats.some(s=>s.slot===p.slot)||p.rank!==i+1))return false;
  for(const p of ranking){if(!Number.isInteger(p.bestRow)||p.bestRow< -1||p.bestRow>GLASS_ROWS||!Number.isInteger(p.bestMs)||p.bestMs<0||p.bestMs>GLASS_DURATION||p.bestMs%GLASS_STEP!==0||!Number.isInteger(p.falls)||p.falls<0||p.falls>Math.ceil(GLASS_DURATION/GLASS_RESPAWN))return false;
   if(p.finishMs===null?p.bestRow===GLASS_ROWS:!Number.isInteger(p.finishMs)||p.finishMs!==p.bestMs||p.bestRow!==GLASS_ROWS)return false;}
  if(ranking.some((p,i)=>i>0&&compareGlass(ranking[i-1],p)>0))return false;
  ranking=ranked('glass',ranking);
  const rows=ranking.map((p,i)=>({...p,reward:economy?(race?race.reward(i):[60,45,30,15][i]||0):0}));
  if(!nextRound(completedRound,ranking.map(p=>seats.find(s=>s.slot===p.slot).id),ranking.length))return false;
  lastMiniGame={kind:'glass',round:completedRound,ranking:rows};return true;
 }
 function completeBalance(completedRound,ranking){
  if(phase!=='minigame-pending'||completedRound!==round||!Array.isArray(ranking)||ranking.length!==seats.length)return false;
  if(new Set(ranking.map(p=>p?.slot)).size!==seats.length||ranking.some((p,i)=>!p||!seats.some(s=>s.slot===p.slot)||p.rank!==i+1))return false;
  for(const [i,p] of ranking.entries()){
   if(!Number.isSafeInteger(p.distanceMm)||p.distanceMm<0||p.distanceMm>Math.ceil((BALANCE_RADIUS+10)*1000))return false;
   if(p.eliminatedMs!==null&&(!Number.isInteger(p.eliminatedMs)||p.eliminatedMs<BALANCE_GRACE||p.eliminatedMs>BALANCE_DURATION||p.eliminatedMs%BALANCE_STEP!==0||p.distanceMm<Math.floor(BALANCE_RADIUS*1000)))return false;
   if(p.eliminatedMs===null&&p.distanceMm>Math.round(BALANCE_RADIUS*1000)+5000)return false;
   if(p.status!==(i===0?'winner':p.eliminatedMs===null?'survivor':'eliminated'))return false;
   if(i>0&&compareBalance(ranking[i-1],p)>0)return false;
  }
  ranking=ranked('balance',ranking);
  const rows=ranking.map((p,i)=>({...p,reward:economy?(race?race.reward(i):[60,45,30,15][i]||0):0}));
  if(!nextRound(completedRound,ranking.map(p=>seats.find(s=>s.slot===p.slot).id),ranking.length))return false;
  lastMiniGame={kind:'balance',round:completedRound,ranking:rows};return true;
 }
 function completeIce(completedRound,ranking){
  if(phase!=='minigame-pending'||completedRound!==round||!Array.isArray(ranking)||ranking.length!==seats.length)return false;
  const slots=new Set(seats.map(p=>p.slot));
  if(new Set(ranking.map(p=>p?.slot)).size!==seats.length||ranking.some((p,i)=>!p||!slots.has(p.slot)||p.rank!==i+1))return false;
  for(const [i,p] of ranking.entries()){
   if(!Number.isSafeInteger(p.kills)||p.kills<0||p.kills>=seats.length||!Number.isSafeInteger(p.distanceMm)||p.distanceMm<0||p.distanceMm>Math.ceil((ICE_RADIUS+9)*1000))return false;
   if(p.eliminatedMs===null){if(p.eliminatedBy!==null)return false;}
   else if(!Number.isInteger(p.eliminatedMs)||p.eliminatedMs<0||p.eliminatedMs>ICE_DURATION||p.eliminatedMs%ICE_STEP!==0||p.distanceMm<Math.floor(iceRadiusAt(p.eliminatedMs)*1000)||p.eliminatedBy!==null&&(!slots.has(p.eliminatedBy)||p.eliminatedBy===p.slot))return false;
   if(p.kills!==ranking.filter(q=>q.eliminatedBy===p.slot).length)return false;
   if(p.status!==(i===0?'winner':p.eliminatedMs===null?'survivor':'eliminated')||i>0&&compareIce(ranking[i-1],p)>0)return false;
  }
  ranking=ranked('ice',ranking);
  const rows=ranking.map((p,i)=>({...p,reward:economy?(race?race.reward(i):[60,45,30,15][i]||0):0}));
  if(!nextRound(completedRound,ranking.map(p=>seats.find(s=>s.slot===p.slot).id),ranking.length))return false;
  lastMiniGame={kind:'ice',round:completedRound,ranking:rows};return true;
 }
 function completeField(kind,completedRound,ranking){
  if(phase!=='minigame-pending'||completedRound!==round||!Array.isArray(ranking)||ranking.length!==seats.length)return false;
  const slots=new Set(seats.map(p=>p.slot));
  if(new Set(ranking.map(p=>p?.slot)).size!==seats.length||ranking.some((p,i)=>!p||!slots.has(p.slot)||p.rank!==i+1))return false;
  if(ranking.some((p,i)=>!Number.isSafeInteger(p.score)||p.score<0||p.score>100000||i>0&&ranking[i-1].score<p.score))return false;
  const rows=ranking.map((p,i)=>({...p,reward:economy?(race?race.reward(i):[60,45,30,15][i]||0):0}));
  if(!nextRound(completedRound,ranking.map(p=>seats.find(s=>s.slot===p.slot).id),ranking.length))return false;
  lastMiniGame={kind,round:completedRound,ranking:rows};return true;
 }
 const festivalFinish=Object.fromEntries(Object.keys(require('./public/party-lab/festival').games).map(k=>['complete'+k[0].toUpperCase()+k.slice(1),(r,rows)=>completeField(k,r,rows)]));
 return {...festivalFinish,ranked,completeFishing:(r,rows)=>completeField('fishing',r,rows),completeMonster:(r,rows)=>completeField('monster',r,rows),phaseInfo:()=>({phase,revision,round,players:seats.map(({slot,online})=>({slot,online}))}),beginClock,snapshot,roll,tick,setOnline,nextRound,propertyAction,completeReflex,completeColor,completeLength,completeTiming,completeLuck,completeGlass,completeBalance,completeIce};
}
module.exports={createBoardMatch,VISUAL_TIMING,STOP_PRESENTATION};

'use strict';
// One transport per trusted match; the default namespace remains reserved for isolated QA.
const {createReflex}=require('./arena-world-reflex');
const {createColorGame}=require('./arena-world-color');
const {createLengthGame}=require('./arena-world-length');
const {createTimingGame}=require('./arena-world-timing');
const {createLuckGame}=require('./arena-world-luck');
const {createGlassGame}=require('./arena-world-glass');
const {createBalanceGame}=require('./arena-world-balance');
const {createIceGame}=require('./arena-world-ice');
function attachBoardSync(io,{match,authorize,appearances={},intervalMs=75,reflexEnabled=false,reflexOptions={},reflexAutoAdvance=false,resultHoldMs=7000,colorEnabled=false,colorOptions={},lengthEnabled=false,lengthOptions={},timingEnabled=false,timingOptions={},luckEnabled=false,luckOptions={},glassEnabled=false,glassOptions={},balanceEnabled=false,balanceOptions={},iceEnabled=false,iceOptions={},fishingEnabled=false,fishingOptions={},monsterEnabled=false,monsterOptions={},miniGameOrder=null,namespace='/arena-world-lab',names={},onCloseSocket=null,openingEnabled=false,requireMiniReady=false,autoStartReadyTimeout=false,gateNow=Date.now,chatEnabled=false,canChat=async()=>true,onFinished=()=>{},...flags}){
 if(!match||typeof authorize!=='function')throw Error('Trusted match and authorization required');
 const ns=io.of(namespace),connections=new Map(),chatAt=new Map();
 let active=null,reflexRound=0,resultSince=null,intro=null,closed=false;
 // Trusted constructors, allowed input verbs and finish handlers share one registry.
 // Each engine still validates its own sequence numbers, phase and payload.
 const festival=require('./public/party-lab/festival');
 const halls=new Map([
  ...Object.keys(festival.games).map(k=>[k,opts=>festival.create(k,opts),flags[k+'Enabled']??flags.festivalEnabled??false,flags[k+'Options']??flags.festivalOptions??{},['input'],'stream']),
  ['reflex',createReflex,reflexEnabled,reflexOptions,['press'],'accepted'],
  ['color',createColorGame,colorEnabled,colorOptions,['choose'],'accepted'],
  ['length',createLengthGame,lengthEnabled,lengthOptions,['choose'],'accepted'],
  ['timing',createTimingGame,timingEnabled,timingOptions,['press'],'private'],
  ['luck',createLuckGame,luckEnabled,luckOptions,['move','choose']],
  ['glass',createGlassGame,glassEnabled,glassOptions,['input']],
  ['balance',createBalanceGame,balanceEnabled,balanceOptions,['input']],
  ['fishing',require('./arena-world-fishing').createFishingGame,fishingEnabled,fishingOptions,['input'],'stream'],
  ['monster',require('./arena-world-monster').createMonsterGame,monsterEnabled,monsterOptions,['input'],'stream'],
  ['ice',createIceGame,iceEnabled,iceOptions,['input']]
 ].map(([kind,create,on,options,verbs,policy])=>[kind,{
  kind,create,on,options,verbs,policy,finish:'complete'+kind[0].toUpperCase()+kind.slice(1)
 }]));
 const emptyHalls=Object.fromEntries([...halls.keys()].map(k=>[k,null]));
 const enabled=[...halls.keys()].filter(k=>halls.get(k).on),order=miniGameOrder??enabled;
 if(!Array.isArray(order)||(enabled.length&&!order.length)||order.some(k=>!enabled.includes(k)))throw Error('Invalid minigame order');
 if(reflexAutoAdvance&&(!enabled.length||enabled.some(k=>typeof match[halls.get(k).finish]!=='function')||!Number.isFinite(resultHoldMs)||resultHoldMs<0))throw Error('Invalid minigame loop');
 // Appearance comes only from the trusted match creator, never socket payloads.
 const roster=new Map(match.snapshot().players.map(p=>{const raw=appearances[p.slot];if(!raw||!['gece','golge'].includes(raw.character))return [p.slot,null];const copy=JSON.stringify({character:raw.character,saved:raw.saved===true,look:raw.look??null,preview:raw.preview??null});if(copy.length>16384)throw Error('Appearance snapshot too large');return [p.slot,JSON.parse(copy)];}));
 // One clock per match. Slow or absent clients cannot hold a room indefinitely.
 const loaded=new Set(), expected=match.snapshot().players.length;
 // Opening and readiness updates can share the same board revision.
 let streamSequence=0;
 let finishedNotified=false;
 let opening=openingEnabled?{deadline:gateNow()+32000,start:null,duration:4200+expected*1050}:null;
 const info=()=>match.phaseInfo?.()??match.snapshot();
 const stateFor=(s,state=match.snapshot())=>{const packet={...state,streamSequence:++streamSequence,opening:opening?{...opening,loaded:loaded.size}:null,intro:intro?{kind:intro.kind,round:intro.round,ready:[...intro.ready],expiresAt:intro.expiresAt,launchAt:intro.launchAt,offlineGraceUntil:intro.offlineGraceUntil,autoStartAtDeadline:autoStartReadyTimeout,serverTime:gateNow()}:null,...emptyHalls,you:s.data.boardSeat.slot,players:state.players.map(p=>({...p,name:typeof names[p.slot]==='string'?names[p.slot].slice(0,40):undefined,appearance:roster.get(p.slot)}))};
  if(active){
   const {kind,game}=active;
   // Never reuse a private puzzle snapshot across seats, including reconnects.
   const view=game.snapshot(s.data.boardSeat.slot);
   packet[kind]={...(['highway','rubble'].includes(kind)?festival.pack(view):view),round:reflexRound,prizes:state.economy?.rewards,previewRewards:reflexAutoAdvance&&!!state.economy};
   if(kind==='reflex')packet[kind].autoAdvance=reflexAutoAdvance;
  }
  if(state.economy?.branching){
   for(const kind of enabled){
    const game=packet[kind];
    if(game?.phase!=='results'||!game.ranking)continue;
    if(match.ranked)game.ranking=match.ranked(kind,game.ranking);
    const people=state.economy.players;
    game.awards=game.ranking.map((row,i)=>{
     const p=people.find(q=>q.slot===row.slot);
     const qualified=kind==='reflex'?row.hits>0:kind==='timing'?row.answered>0:['color','length'].includes(kind)?row.correct>0:true;
     if(!qualified)return {slot:p.slot,ka:0};
     const b=require('./crown-vitality.cjs').bonus(p,i,people,state.round);
     return {slot:p.slot,ka:state.economy.rewards[i],bonus:b.card!=null?state.economy.catalog[b.card].name:b.heal?'+'+b.heal+' ♥':'+'+b.cash+' KA'};
    });
   }
  }
  return packet;
 };
 const send=s=>s.emit('board:state',stateFor(s));
 const broadcast=()=>{
  if(closed||!connections.size)return;
  const shared=match.snapshot();
  for(const s of connections.values())if(s.connected)s.emit('board:state',stateFor(s,shared));
 };
 ns.use(async(s,next)=>{try{if(closed)return next(Error('UNAUTHORIZED'));const seat=await authorize(s);if(closed||!seat||typeof seat.id!=='string'||!Number.isInteger(seat.slot))return next(Error('UNAUTHORIZED'));s.data.boardSeat=seat;next();}catch{next(Error('UNAUTHORIZED'));}});
 const clearSeatInput=slot=>active?.game.clearInput?.(slot);
 ns.on('connection',s=>{
  if(closed){s.disconnect(false);return;}
  const seat=s.data.boardSeat,old=connections.get(seat.id);
  const current=()=>!closed&&s.connected&&connections.get(seat.id)===s;
  // Replace stale socket before disconnect, preserving authoritative seat.
  connections.set(seat.id,s);if(old&&old!==s){clearSeatInput(seat.slot);old.disconnect(false);}
  if(!match.setOnline(seat.id,true)){connections.delete(seat.id);s.disconnect(false);return;}
  active?.game.setOnline?.(seat.slot,true);
  broadcast();
  // Allow realtime movement rates while bounding abusive input per connection.
  if(typeof s.use==='function'){let windowAt=Date.now(),commands=0;s.use((packet,next)=>{const t=Date.now();if(t-windowAt>=1000){windowAt=t;commands=0;}if(++commands>90){const ack=packet.at(-1);if(typeof ack==='function')ack({ok:false,error:'RATE_LIMIT'});return;}next();});}
  s.on('board:mini-ready',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(!requireMiniReady||!current()||!intro||request?.round!==intro.round||typeof request.ready!=='boolean'||info().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});
   if(intro.launchAt!==null&&gateNow()>=Math.min(intro.launchAt,intro.expiresAt))return ack({ok:false,error:'COUNTDOWN'});
   if(intro.ready.has(seat.slot)===request.ready)return ack({ok:true});
   if(request.ready)intro.ready.add(seat.slot);else intro.ready.delete(seat.slot);intro.launchAt=null;ack({ok:true});broadcast();
  });
  s.on('board:chat',async(request,ack)=>{
   if(typeof ack!=='function')return;
   const t=gateNow(),value=typeof request?.text==='string'?request.text.trim():'';
   if(!chatEnabled||!current()||!value||Array.from(value).length>160||/[\u0000-\u001f\u007f]/.test(value)||t-(chatAt.get(seat.id)??-Infinity)<1000)return ack({ok:false,error:'Mesajı kısalt veya biraz bekle.'});
   if(info().phase==='minigame-pending'&&!intro)return ack({ok:false,error:'Mini oyun sırasında sohbet kapalı.'});
   chatAt.set(seat.id,t);
   try{if(!await canChat(seat.id))return ack({ok:false,error:'Sohbet yetkin kapalı.'});}catch{return ack({ok:false,error:'Sohbet yetkisi doğrulanamadı.'});}
   if(!current())return ack({ok:false,error:'Bağlantı kesildi.'});
   if(info().phase==='minigame-pending'&&!intro)return ack({ok:false,error:'Mini oyun sırasında sohbet kapalı.'});
   const event={style:require('./public/party-lab/city-speech').normalizeStyle(appearances[seat.slot]?.chatStyle),slot:seat.slot,name:String(names[seat.slot]||'Oyuncu').slice(0,40),text:value,at:t};
   for(const peer of connections.values())if(peer.connected)peer.emit('board:chat',event);ack({ok:true});
  });
  s.on('board:state-request',ack=>{if(typeof ack==='function')ack(current()?stateFor(s):{ok:false,error:'STALE_CONNECTION'});});
  s.on('board:loaded',(_,ack)=>{
   if(!current()){if(typeof ack==='function')ack({ok:false,error:'STALE_CONNECTION'});return;}
   if(opening&&!loaded.has(seat.slot)){
    loaded.add(seat.slot);
    if(loaded.size===expected&&opening.start===null)opening.start=gateNow()+400;
    broadcast();
   }
   if(typeof ack==='function')ack({ok:true});
  });
  s.on('board:roll',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(!current())return ack({ok:false,error:'STALE_CONNECTION'});
   if(opening)return ack({ok:false,error:'OPENING'});
   const before=info().revision,result=match.roll(seat.id,request);
   ack(result.ok?{ok:true}:result);if(info().revision!==before)broadcast();
  });
  s.on('board:property-action',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(!current())return ack({ok:false,error:'STALE_CONNECTION'});
   if(opening)return ack({ok:false,error:'OPENING'});
   const before=info().revision,result=match.propertyAction(seat.id,request);
   ack(result);if(info().revision!==before)broadcast();
  });
  for(const spec of halls.values())for(const verb of spec.verbs){
   s.on('board:'+spec.kind+'-'+verb,(request,ack)=>{
    if(typeof ack!=='function')return;
    if(!current()||active?.kind!==spec.kind||info().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});
    const {game}=active;
    // Fixed-step halls broadcast at the simulation cadence, never per input.
    if(spec.policy==='stream')return ack(game.input(seat.slot,request));
    const before=spec.policy==='accepted'?null:game.snapshot().revision;
    const result=game[verb](seat.slot,request);
    ack(result);
    if(spec.policy==='accepted'){if(result.ok)broadcast();return;}
    if(spec.policy==='private'&&!result.ok)return;
    if(game.snapshot().revision!==before)broadcast();
    else if(spec.policy==='private')send(s);
   });
  }
  s.on('disconnect',()=>{if(connections.get(seat.id)!==s)return;connections.delete(seat.id);clearSeatInput(seat.slot);active?.game.setOnline?.(seat.slot,false);if(intro){intro.ready.delete(seat.slot);if(gateNow()<Math.min(intro.expiresAt,intro.launchAt??Infinity))intro.launchAt=null;intro.offlineGraceUntil=Math.min(intro.expiresAt,Math.max(intro.offlineGraceUntil,gateNow()+30000));}match.setOnline(seat.id,false);broadcast();});
 });
 const timer=setInterval(()=>{
 let unlocked=false;
 if(opening){
  if(opening.start===null&&gateNow()>=opening.deadline){opening.start=gateNow()+400;broadcast();}
  if(opening.start===null||gateNow()<opening.start+opening.duration)return;
  opening=null;match.beginClock?.();unlocked=true;
 }
 let changed=match.tick()||unlocked;const state=info();
 if(intro&&state.phase!=='minigame-pending'){intro=null;changed=true;}
 if(requireMiniReady&&enabled.length&&state.phase==='minigame-pending'&&reflexRound!==state.round){
  if(!intro){intro={round:state.round,kind:order[(state.round-1)%order.length],ready:new Set(),expiresAt:gateNow()+90000,launchAt:null,offlineGraceUntil:gateNow()+30000};changed=true;}
  const online=state.players.filter(p=>p.online),offline=state.players.some(p=>!p.online);
  const expired=gateNow()>=intro.expiresAt;
  const all=online.length>0&&(expired?(autoStartReadyTimeout||online.some(p=>intro.ready.has(p.slot))):online.every(p=>intro.ready.has(p.slot))&&(!offline||gateNow()>=intro.offlineGraceUntil));
  if(all&&intro.launchAt===null){intro.launchAt=gateNow()+3000;changed=true;}
  if(!all&&intro.launchAt!==null&&(online.length===0||gateNow()<intro.launchAt)){intro.launchAt=null;changed=true;}
 }
 if(enabled.length&&state.phase==='minigame-pending'&&reflexRound!==state.round&&(!requireMiniReady||intro?.launchAt!=null&&gateNow()>=intro.launchAt)){
  const spec=halls.get(order[(state.round-1)%order.length]);
  const game=spec.create({...spec.options,slots:state.players.map(p=>p.slot)});
  for(const p of state.players)if(!p.online)game.setOnline?.(p.slot,false);
  active={kind:spec.kind,game,clock:spec.options.now??Date.now,finish:spec.finish};
  intro=null;reflexRound=state.round;resultSince=null;changed=true;
 }
 if(active&&state.phase!=='minigame-pending'){active=null;resultSince=null;changed=true;}
 if(active?.game.tick())changed=true;
 if(reflexAutoAdvance&&active&&active.game.snapshot().phase==='results'){
  const {clock,finish,game,kind}=active;
  resultSince??=clock();
  if(clock()-resultSince>=resultHoldMs&&match[finish](reflexRound,kind==='reflex'?game.snapshot().ranking:game.result())){
   active=null;resultSince=null;changed=true;
  }
 }
 if(changed)broadcast();
 if(!finishedNotified&&info().phase==='finished'){finishedNotified=true;onFinished();}
 },intervalMs);timer.unref?.();
 return {publish:broadcast,disconnectWhere(predicate){for(const s of [...connections.values()])if(predicate(s,s.data.boardSeat))s.disconnect(false);},close(){if(closed)return;closed=true;clearInterval(timer);for(const s of [...connections.values()]){if(onCloseSocket)onCloseSocket(s);s.disconnect(false);}connections.clear();ns.removeAllListeners?.('connection');}};
}
module.exports={attachBoardSync};

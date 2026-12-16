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
function attachBoardSync(io,{match,authorize,appearances={},intervalMs=75,reflexEnabled=false,reflexOptions={},reflexAutoAdvance=false,resultHoldMs=7000,colorEnabled=false,colorOptions={},lengthEnabled=false,lengthOptions={},timingEnabled=false,timingOptions={},luckEnabled=false,luckOptions={},glassEnabled=false,glassOptions={},balanceEnabled=false,balanceOptions={},iceEnabled=false,iceOptions={},miniGameOrder=null,namespace='/arena-world-lab',names={},onCloseSocket=null,openingEnabled=false,requireMiniReady=false,gateNow=Date.now,chatEnabled=false,canChat=async()=>true,onFinished=()=>{}}){
 if(!match||typeof authorize!=='function')throw Error('Trusted match and authorization required');
 const ns=io.of(namespace),connections=new Map();let reflex=null,color=null,length=null,timing=null,luck=null,glass=null,balance=null,ice=null,reflexRound=0,resultSince=null,intro=null;const chatAt=new Map();const enabled=[...(reflexEnabled?['reflex']:[]),...(colorEnabled?['color']:[]),...(lengthEnabled?['length']:[]),...(timingEnabled?['timing']:[]),...(luckEnabled?['luck']:[]),...(glassEnabled?['glass']:[]),...(balanceEnabled?['balance']:[]),...(iceEnabled?['ice']:[])];const order=miniGameOrder??enabled;if(!Array.isArray(order)||(enabled.length&&!order.length)||order.some(k=>!enabled.includes(k)))throw Error('Invalid minigame order');const reflexNow=reflexOptions.now??Date.now;if(reflexAutoAdvance&&(!enabled.length||enabled.some(k=>typeof match[({reflex:'completeReflex',color:'completeColor',length:'completeLength',timing:'completeTiming',luck:'completeLuck',glass:'completeGlass',balance:'completeBalance',ice:'completeIce'})[k]]!=='function')||!Number.isFinite(resultHoldMs)||resultHoldMs<0))throw Error('Invalid minigame loop');
 // Appearance comes only from the trusted match creator, never socket payloads.
 const roster=new Map(match.snapshot().players.map(p=>{const raw=appearances[p.slot];if(!raw||!['gece','golge'].includes(raw.character))return [p.slot,null];const copy=JSON.stringify({character:raw.character,saved:raw.saved===true,look:raw.look??null,preview:raw.preview??null});if(copy.length>16384)throw Error('Appearance snapshot too large');return [p.slot,JSON.parse(copy)];}));
 // One clock per match. Slow or absent clients cannot hold a room indefinitely.
 const loaded=new Set(), expected=match.snapshot().players.length;
 // Opening and readiness updates can share the same board revision.
 let streamSequence=0;
 let finishedNotified=false;
 let opening=openingEnabled?{deadline:gateNow()+32000,start:null,duration:4200+expected*1050}:null;
 const info=()=>match.phaseInfo?.()??match.snapshot();
 const stateFor=(s,state=match.snapshot())=>{const packet={...state,streamSequence:++streamSequence,opening:opening?{...opening,loaded:loaded.size}:null,intro:intro?{kind:intro.kind,round:intro.round,ready:[...intro.ready],expiresAt:intro.expiresAt,launchAt:intro.launchAt,offlineGraceUntil:intro.offlineGraceUntil,serverTime:gateNow()}:null,reflex:reflex?{...reflex.snapshot(),autoAdvance:reflexAutoAdvance,round:reflexRound,prizes:state.economy?.rewards,previewRewards:reflexAutoAdvance&&!!state.economy}:null,color:color?{...color.snapshot(s.data.boardSeat.slot),round:reflexRound,prizes:state.economy?.rewards,previewRewards:reflexAutoAdvance&&!!state.economy}:null,length:length?{...length.snapshot(s.data.boardSeat.slot),round:reflexRound,prizes:state.economy?.rewards,previewRewards:reflexAutoAdvance&&!!state.economy}:null,timing:timing?{...timing.snapshot(s.data.boardSeat.slot),round:reflexRound,prizes:state.economy?.rewards,previewRewards:reflexAutoAdvance&&!!state.economy}:null,luck:luck?{...luck.snapshot(),round:reflexRound,prizes:state.economy?.rewards,previewRewards:reflexAutoAdvance&&!!state.economy}:null,glass:glass?{...glass.snapshot(),round:reflexRound,prizes:state.economy?.rewards,previewRewards:reflexAutoAdvance&&!!state.economy}:null,balance:balance?{...balance.snapshot(),round:reflexRound,prizes:state.economy?.rewards,previewRewards:reflexAutoAdvance&&!!state.economy}:null,ice:ice?{...ice.snapshot(),round:reflexRound,prizes:state.economy?.rewards,previewRewards:reflexAutoAdvance&&!!state.economy}:null,you:s.data.boardSeat.slot,players:state.players.map(p=>({...p,name:typeof names[p.slot]==='string'?names[p.slot].slice(0,40):undefined,appearance:roster.get(p.slot)}))};
  if(state.economy?.branching){
   for(const kind of enabled){
    const game=packet[kind];
    if(game?.phase!=='results'||!game.ranking)continue;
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
  if(!connections.size)return;
  const shared=match.snapshot();
  for(const s of connections.values())if(s.connected)s.emit('board:state',stateFor(s,shared));
 };
 ns.use(async(s,next)=>{try{const seat=await authorize(s);if(!seat||typeof seat.id!=='string'||!Number.isInteger(seat.slot))return next(Error('UNAUTHORIZED'));s.data.boardSeat=seat;next();}catch{next(Error('UNAUTHORIZED'));}});
 const clearSeatInput=slot=>{for(const game of [luck,glass,balance,ice])game?.clearInput(slot)};
 ns.on('connection',s=>{
  const seat=s.data.boardSeat,old=connections.get(seat.id);
  // Replace stale socket before disconnect, preserving authoritative seat.
  connections.set(seat.id,s);if(old&&old!==s){clearSeatInput(seat.slot);old.disconnect(false);}
  if(!match.setOnline(seat.id,true)){connections.delete(seat.id);s.disconnect(false);return;}
  broadcast();
  // Allow realtime movement rates while bounding abusive input per connection.
  if(typeof s.use==='function'){let windowAt=Date.now(),commands=0;s.use((packet,next)=>{const t=Date.now();if(t-windowAt>=1000){windowAt=t;commands=0;}if(++commands>90){const ack=packet.at(-1);if(typeof ack==='function')ack({ok:false,error:'RATE_LIMIT'});return;}next();});}
  s.on('board:mini-ready',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(!requireMiniReady||connections.get(seat.id)!==s||!intro||request?.round!==intro.round||typeof request.ready!=='boolean'||info().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});
   if(intro.launchAt!==null&&gateNow()>=intro.expiresAt)return ack({ok:false,error:'COUNTDOWN'});
   if(intro.ready.has(seat.slot)===request.ready)return ack({ok:true});
   if(request.ready)intro.ready.add(seat.slot);else intro.ready.delete(seat.slot);intro.launchAt=null;ack({ok:true});broadcast();
  });
  s.on('board:chat',async(request,ack)=>{
   if(typeof ack!=='function')return;
   const t=gateNow(),value=typeof request?.text==='string'?request.text.trim():'';
   if(!chatEnabled||connections.get(seat.id)!==s||!value||Array.from(value).length>160||/[\u0000-\u001f\u007f]/.test(value)||t-(chatAt.get(seat.id)??-Infinity)<1000)return ack({ok:false,error:'Mesajı kısalt veya biraz bekle.'});
   if(info().phase==='minigame-pending'&&!intro)return ack({ok:false,error:'Mini oyun sırasında sohbet kapalı.'});
   chatAt.set(seat.id,t);
   try{if(!await canChat(seat.id))return ack({ok:false,error:'Sohbet yetkin kapalı.'});}catch{return ack({ok:false,error:'Sohbet yetkisi doğrulanamadı.'});}
   if(connections.get(seat.id)!==s||!s.connected)return ack({ok:false,error:'Bağlantı kesildi.'});
   const event={style:require('./public/party-lab/city-speech').normalizeStyle(appearances[seat.slot]?.chatStyle),slot:seat.slot,name:String(names[seat.slot]||'Oyuncu').slice(0,40),text:value,at:t};
   for(const peer of connections.values())if(peer.connected)peer.emit('board:chat',event);ack({ok:true});
  });
  s.on('board:state-request',ack=>{if(connections.get(seat.id)===s&&typeof ack==='function')ack(stateFor(s));});
  s.on('board:loaded',(_,ack)=>{
   if(connections.get(seat.id)!==s)return;
   if(opening&&!loaded.has(seat.slot)){
    loaded.add(seat.slot);
    if(loaded.size===expected&&opening.start===null)opening.start=gateNow()+400;
    broadcast();
   }
   if(typeof ack==='function')ack({ok:true});
  });
  s.on('board:roll',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(connections.get(seat.id)!==s)return ack({ok:false,error:'STALE_CONNECTION'});
   if(opening)return ack({ok:false,error:'OPENING'});
   const before=info().revision,result=match.roll(seat.id,request);
   ack(result.ok?{ok:true}:result);if(info().revision!==before)broadcast();
  });
  s.on('board:property-action',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(connections.get(seat.id)!==s)return ack({ok:false,error:'STALE_CONNECTION'});
   if(opening)return ack({ok:false,error:'OPENING'});
   const before=info().revision,result=match.propertyAction(seat.id,request);
   ack(result);if(info().revision!==before)broadcast();
  });
  s.on('board:reflex-press',(request,ack)=>{if(typeof ack!=='function')return;if(connections.get(seat.id)!==s||!reflex||info().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});const result=reflex.press(seat.slot,request);ack(result);if(result.ok)broadcast();});
  s.on('board:color-choose',(request,ack)=>{if(typeof ack!=='function')return;if(connections.get(seat.id)!==s||!color||info().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});const result=color.choose(seat.slot,request);ack(result);if(result.ok)broadcast();});
  s.on('board:length-choose',(request,ack)=>{if(typeof ack!=='function')return;if(connections.get(seat.id)!==s||!length||info().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});const result=length.choose(seat.slot,request);ack(result);if(result.ok)broadcast();});
  s.on('board:timing-press',(request,ack)=>{if(typeof ack!=='function')return;if(connections.get(seat.id)!==s||!timing||info().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});const before=timing.snapshot().revision,result=timing.press(seat.slot,request);ack(result);if(result.ok){if(timing.snapshot().revision!==before)broadcast();else send(s);}});
  for(const [event,method] of [['board:luck-move','move'],['board:luck-choose','choose']])s.on(event,(request,ack)=>{if(typeof ack!=='function')return;if(connections.get(seat.id)!==s||!luck||info().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});const before=luck.snapshot().revision,result=luck[method](seat.slot,request);ack(result);if(luck.snapshot().revision!==before)broadcast();});
  s.on('board:glass-input',(request,ack)=>{if(typeof ack!=='function')return;if(connections.get(seat.id)!==s||!glass||info().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});const before=glass.snapshot().revision,result=glass.input(seat.slot,request);ack(result);if(glass.snapshot().revision!==before)broadcast();});
  s.on('board:balance-input',(request,ack)=>{if(typeof ack!=='function')return;if(connections.get(seat.id)!==s||!balance||info().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});const before=balance.snapshot().revision,result=balance.input(seat.slot,request);ack(result);if(balance.snapshot().revision!==before)broadcast();});
  s.on('board:ice-input',(request,ack)=>{if(typeof ack!=='function')return;if(connections.get(seat.id)!==s||!ice||info().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});const before=ice.snapshot().revision,result=ice.input(seat.slot,request);ack(result);if(ice.snapshot().revision!==before)broadcast();});
  s.on('disconnect',()=>{if(connections.get(seat.id)!==s)return;connections.delete(seat.id);clearSeatInput(seat.slot);if(intro){intro.ready.delete(seat.slot);if(gateNow()<intro.expiresAt)intro.launchAt=null;intro.offlineGraceUntil=Math.min(intro.expiresAt,Math.max(intro.offlineGraceUntil,gateNow()+30000));}match.setOnline(seat.id,false);broadcast();});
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
  const all=online.length>0&&(expired?online.some(p=>intro.ready.has(p.slot)):online.every(p=>intro.ready.has(p.slot))&&(!offline||gateNow()>=intro.offlineGraceUntil));
  if(all&&intro.launchAt===null){intro.launchAt=gateNow()+3000;changed=true;}
  if(!all&&intro.launchAt!==null){intro.launchAt=null;changed=true;}
 }
 if(enabled.length&&state.phase==='minigame-pending'&&reflexRound!==state.round&&(!requireMiniReady||intro?.launchAt!=null&&gateNow()>=intro.launchAt)){const kind=order[(state.round-1)%order.length],slots=state.players.map(p=>p.slot);intro=null;reflex=kind==='reflex'?createReflex({...reflexOptions,slots}):null;color=kind==='color'?createColorGame({...colorOptions,slots}):null;length=kind==='length'?createLengthGame({...lengthOptions,slots}):null;timing=kind==='timing'?createTimingGame({...timingOptions,slots}):null;luck=kind==='luck'?createLuckGame({...luckOptions,slots}):null;glass=kind==='glass'?createGlassGame({...glassOptions,slots}):null;balance=kind==='balance'?createBalanceGame({...balanceOptions,slots}):null;ice=kind==='ice'?createIceGame({...iceOptions,slots}):null;reflexRound=state.round;resultSince=null;changed=true;}if((reflex||color||length||timing||luck||glass||balance||ice)&&state.phase!=='minigame-pending'){reflex=null;color=null;length=null;timing=null;luck=null;glass=null;balance=null;ice=null;resultSince=null;changed=true;}if(reflex?.tick()||color?.tick()||length?.tick()||timing?.tick()||luck?.tick()||glass?.tick()||balance?.tick()||ice?.tick())changed=true;
 const mini=reflex||color||length||timing||luck||glass||balance||ice;if(reflexAutoAdvance&&mini?.snapshot().phase==='results'){
  const clock=ice?(iceOptions.now??Date.now):balance?(balanceOptions.now??Date.now):glass?(glassOptions.now??Date.now):luck?(luckOptions.now??Date.now):timing?(timingOptions.now??Date.now):length?(lengthOptions.now??Date.now):color?(colorOptions.now??Date.now):reflexNow;resultSince??=clock();
  if(clock()-resultSince>=resultHoldMs&&(ice?match.completeIce(reflexRound,ice.result()):balance?match.completeBalance(reflexRound,balance.result()):glass?match.completeGlass(reflexRound,glass.result()):luck?match.completeLuck(reflexRound,luck.result()):timing?match.completeTiming(reflexRound,timing.result()):length?match.completeLength(reflexRound,length.result()):color?match.completeColor(reflexRound,color.result()):match.completeReflex(reflexRound,reflex.snapshot().ranking))){reflex=null;color=null;length=null;timing=null;luck=null;glass=null;balance=null;ice=null;resultSince=null;changed=true;}
 }
 if(changed)broadcast();
 if(!finishedNotified&&info().phase==='finished'){finishedNotified=true;onFinished();}
 },intervalMs);timer.unref?.();
 return {publish:broadcast,disconnectWhere(predicate){for(const s of [...connections.values()])if(predicate(s,s.data.boardSeat))s.disconnect(false);},close(){clearInterval(timer);for(const s of [...connections.values()]){if(onCloseSocket)onCloseSocket(s);s.disconnect(false);}connections.clear();ns.removeAllListeners?.('connection');}};
}
module.exports={attachBoardSync};

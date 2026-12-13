'use strict';
// Isolated transport for a trusted, pre-created match. Not registered by production server.
const {createReflex}=require('./arena-world-reflex');
function attachBoardSync(io,{match,authorize,appearances={},intervalMs=75,reflexEnabled=false,reflexOptions={},reflexAutoAdvance=false,resultHoldMs=7000}){
 if(!match||typeof authorize!=='function')throw Error('Trusted match and authorization required');
 const ns=io.of('/arena-world-lab'),connections=new Map();let reflex=null,reflexRound=0,resultSince=null;const reflexNow=reflexOptions.now??Date.now;if(reflexAutoAdvance&&(!reflexEnabled||typeof match.completeReflex!=='function'||!Number.isFinite(resultHoldMs)||resultHoldMs<0))throw Error('Invalid reflex loop');
 // Appearance comes only from the trusted match creator, never socket payloads.
 const roster=new Map(match.snapshot().players.map(p=>{const raw=appearances[p.slot];if(!raw||!['gece','golge'].includes(raw.character))return [p.slot,null];const copy=JSON.stringify({character:raw.character,saved:raw.saved===true,look:raw.look??null,preview:raw.preview??null});if(copy.length>16384)throw Error('Appearance snapshot too large');return [p.slot,JSON.parse(copy)];}));
 const stateFor=s=>{const state=match.snapshot();return {...state,reflex:reflex?{...reflex.snapshot(),autoAdvance:reflexAutoAdvance,round:reflexRound,previewRewards:reflexAutoAdvance&&!!state.economy}:null,you:s.data.boardSeat.slot,players:state.players.map(p=>({...p,appearance:roster.get(p.slot)}))};};
 const send=s=>s.emit('board:state',stateFor(s));
 const broadcast=()=>{for(const s of connections.values())if(s.connected)send(s);};
 ns.use(async(s,next)=>{try{const seat=await authorize(s);if(!seat||typeof seat.id!=='string'||!Number.isInteger(seat.slot))return next(Error('UNAUTHORIZED'));s.data.boardSeat=seat;next();}catch{next(Error('UNAUTHORIZED'));}});
 ns.on('connection',s=>{
  const seat=s.data.boardSeat,old=connections.get(seat.id);
  // Replace stale socket before disconnect, preserving authoritative seat.
  connections.set(seat.id,s);if(old&&old!==s)old.disconnect(true);
  if(!match.setOnline(seat.id,true)){connections.delete(seat.id);s.disconnect(true);return;}
  broadcast();
  s.on('board:state-request',ack=>{if(connections.get(seat.id)===s&&typeof ack==='function')ack(stateFor(s));});
  s.on('board:roll',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(connections.get(seat.id)!==s)return ack({ok:false,error:'STALE_CONNECTION'});
   const before=match.snapshot().revision,result=match.roll(seat.id,request);
   ack(result.ok?{ok:true}:result);if(match.snapshot().revision!==before)broadcast();
  });
  s.on('board:property-action',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(connections.get(seat.id)!==s)return ack({ok:false,error:'STALE_CONNECTION'});
   const before=match.snapshot().revision,result=match.propertyAction(seat.id,request);
   ack(result);if(match.snapshot().revision!==before)broadcast();
  });
  s.on('board:reflex-press',(request,ack)=>{if(typeof ack!=='function')return;if(connections.get(seat.id)!==s||!reflex||match.snapshot().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});const result=reflex.press(seat.slot,request);ack(result);if(result.ok)broadcast();});
  s.on('disconnect',()=>{if(connections.get(seat.id)!==s)return;connections.delete(seat.id);match.setOnline(seat.id,false);broadcast();});
 });
 const timer=setInterval(()=>{let changed=match.tick();const state=match.snapshot();if(reflexEnabled&&state.phase==='minigame-pending'&&reflexRound!==state.round){reflex=createReflex({...reflexOptions,slots:state.players.map(p=>p.slot)});reflexRound=state.round;resultSince=null;changed=true;}if(reflex&&state.phase!=='minigame-pending'){reflex=null;resultSince=null;changed=true;}if(reflex?.tick())changed=true;
 if(reflexAutoAdvance&&reflex?.snapshot().phase==='results'){
  resultSince??=reflexNow();
  if(reflexNow()-resultSince>=resultHoldMs&&match.completeReflex(reflexRound,reflex.snapshot().ranking)){
   reflex=null;resultSince=null;changed=true;
  }
 }
 if(changed)broadcast();},intervalMs);timer.unref?.();
 return {publish:broadcast,close(){clearInterval(timer);for(const s of connections.values())s.disconnect(true);connections.clear();}};
}
module.exports={attachBoardSync};

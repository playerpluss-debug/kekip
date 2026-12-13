'use strict';
// Isolated transport for a trusted, pre-created match. Not registered by production server.
const {createReflex}=require('./arena-world-reflex');
const {createColorGame}=require('./arena-world-color');
function attachBoardSync(io,{match,authorize,appearances={},intervalMs=75,reflexEnabled=false,reflexOptions={},reflexAutoAdvance=false,resultHoldMs=7000,colorEnabled=false,colorOptions={},miniGameOrder=null}){
 if(!match||typeof authorize!=='function')throw Error('Trusted match and authorization required');
 const ns=io.of('/arena-world-lab'),connections=new Map();let reflex=null,color=null,reflexRound=0,resultSince=null;const order=miniGameOrder??(colorEnabled?(reflexEnabled?['reflex','color']:['color']):['reflex']);if(!Array.isArray(order)||!order.length||order.some(k=>k==='color'?!colorEnabled:k==='reflex'?!reflexEnabled:true)&&(reflexEnabled||colorEnabled))throw Error('Invalid minigame order');const reflexNow=reflexOptions.now??Date.now;if(reflexAutoAdvance&&(!(reflexEnabled||colorEnabled)||(reflexEnabled&&typeof match.completeReflex!=='function')||(colorEnabled&&typeof match.completeColor!=='function')||!Number.isFinite(resultHoldMs)||resultHoldMs<0))throw Error('Invalid reflex loop');
 // Appearance comes only from the trusted match creator, never socket payloads.
 const roster=new Map(match.snapshot().players.map(p=>{const raw=appearances[p.slot];if(!raw||!['gece','golge'].includes(raw.character))return [p.slot,null];const copy=JSON.stringify({character:raw.character,saved:raw.saved===true,look:raw.look??null,preview:raw.preview??null});if(copy.length>16384)throw Error('Appearance snapshot too large');return [p.slot,JSON.parse(copy)];}));
 const stateFor=s=>{const state=match.snapshot();return {...state,reflex:reflex?{...reflex.snapshot(),autoAdvance:reflexAutoAdvance,round:reflexRound,previewRewards:reflexAutoAdvance&&!!state.economy}:null,color:color?{...color.snapshot(s.data.boardSeat.slot),round:reflexRound,previewRewards:reflexAutoAdvance&&!!state.economy}:null,you:s.data.boardSeat.slot,players:state.players.map(p=>({...p,appearance:roster.get(p.slot)}))};};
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
  s.on('board:color-choose',(request,ack)=>{if(typeof ack!=='function')return;if(connections.get(seat.id)!==s||!color||match.snapshot().phase!=='minigame-pending')return ack({ok:false,error:'PHASE_LOCKED'});const result=color.choose(seat.slot,request);ack(result);if(result.ok)broadcast();});
  s.on('disconnect',()=>{if(connections.get(seat.id)!==s)return;connections.delete(seat.id);match.setOnline(seat.id,false);broadcast();});
 });
 const timer=setInterval(()=>{let changed=match.tick();const state=match.snapshot();if((reflexEnabled||colorEnabled)&&state.phase==='minigame-pending'&&reflexRound!==state.round){const kind=order[(state.round-1)%order.length],slots=state.players.map(p=>p.slot);reflex=kind==='reflex'?createReflex({...reflexOptions,slots}):null;color=kind==='color'?createColorGame({...colorOptions,slots}):null;reflexRound=state.round;resultSince=null;changed=true;}if((reflex||color)&&state.phase!=='minigame-pending'){reflex=null;color=null;resultSince=null;changed=true;}if(reflex?.tick()||color?.tick())changed=true;
 const mini=reflex||color;if(reflexAutoAdvance&&mini?.snapshot().phase==='results'){
  const clock=color?(colorOptions.now??Date.now):reflexNow;resultSince??=clock();
  if(clock()-resultSince>=resultHoldMs&&(color?match.completeColor(reflexRound,color.snapshot().ranking):match.completeReflex(reflexRound,reflex.snapshot().ranking))){reflex=null;color=null;resultSince=null;changed=true;}
 }
 if(changed)broadcast();},intervalMs);timer.unref?.();
 return {publish:broadcast,close(){clearInterval(timer);for(const s of connections.values())s.disconnect(true);connections.clear();}};
}
module.exports={attachBoardSync};

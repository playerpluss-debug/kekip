'use strict';
// Isolated transport for a trusted, pre-created match. Not registered by production server.
function attachBoardSync(io,{match,authorize,intervalMs=75}){
 if(!match||typeof authorize!=='function')throw Error('Trusted match and authorization required');
 const ns=io.of('/arena-world-lab'),connections=new Map();
 const send=(s)=>s.emit('board:state',{...match.snapshot(),you:s.data.boardSeat.slot});
 const broadcast=()=>{for(const s of connections.values())if(s.connected)send(s);};
 ns.use(async(s,next)=>{try{const seat=await authorize(s);if(!seat||typeof seat.id!=='string'||!Number.isInteger(seat.slot))return next(Error('UNAUTHORIZED'));s.data.boardSeat=seat;next();}catch{next(Error('UNAUTHORIZED'));}});
 ns.on('connection',s=>{
  const seat=s.data.boardSeat,old=connections.get(seat.id);
  // Replace stale socket before disconnect, preserving authoritative seat.
  connections.set(seat.id,s);if(old&&old!==s)old.disconnect(true);
  if(!match.setOnline(seat.id,true)){connections.delete(seat.id);s.disconnect(true);return;}
  broadcast();
  s.on('board:state-request',ack=>{if(connections.get(seat.id)===s&&typeof ack==='function')ack({...match.snapshot(),you:seat.slot});});
  s.on('board:roll',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(connections.get(seat.id)!==s)return ack({ok:false,error:'STALE_CONNECTION'});
   const before=match.snapshot().revision,result=match.roll(seat.id,request);
   ack(result.ok?{ok:true}:result);if(match.snapshot().revision!==before)broadcast();
  });
  s.on('disconnect',()=>{if(connections.get(seat.id)!==s)return;connections.delete(seat.id);match.setOnline(seat.id,false);broadcast();});
 });
 const timer=setInterval(()=>{if(match.tick())broadcast();},intervalMs);timer.unref?.();
 return {close(){clearInterval(timer);for(const s of connections.values())s.disconnect(true);connections.clear();}};
}
module.exports={attachBoardSync};

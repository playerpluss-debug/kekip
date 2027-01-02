/* City Multiplayer 05: bounded reconnect and adaptive input cadence. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CityMotionClient=api;})(globalThis,()=>{
 const VERSION=1;
 // Absolute motion, never deltas from a volatile frame. Only wardrobe
 // and identity fields depend on the previous reliable roster.
 function compactPlayers(players){
  return players.map(p=>[p.id,p.x,p.y,p.dir,p.yaw,p.mode,p.phase,p.avatar22,p.seat,p.jump,p.emote,p.fishing]);
 }
 function expand(snapshot,previous){
  if(!Array.isArray(snapshot?.poses))return snapshot;
  if(!previous||previous.scene!==snapshot.scene||previous.self!==snapshot.self||
    previous.players.length!==snapshot.poses.length)return null;
  const players=[];
  for(const row of snapshot.poses){
   const base=previous.players[players.length];
   if(!Array.isArray(row)||row.length!==12||base.id!==row[0])return null;
   const [id,x,y,dir,yaw,mode,phase,avatar22,seat,jump,emote,fishing]=row;
   const {name,character,look22,lookRevision,look3d,look3dRevision}=base;
   players.push({id,x,y,dir,yaw,mode,phase,avatar22,name,character,look22,lookRevision,look3d,look3dRevision,
    ...(seat&&{seat}),...(jump&&{jump}),...(emote&&{emote}),...(fishing&&{fishing})});
  }
  const {poses,...state}=snapshot;
  return {...state,players};
 }
 function create({io,onState=()=>{},onStatus=()=>{},onChat=()=>{},schedule=setInterval,unschedule=clearInterval,now=()=>performance.now(),scope='public'}={}){
  if(typeof io!=='function')throw Error('Socket.IO bulunamadı.');
  let receivedAt=0,socket=null,timer=null,seq=0,status='offline',state=null,input={x:0,y:0,run:false},lastSent=-Infinity,lastInput=null,generation=0,visualYaw=null;
  const sent=new Map();
  let lastAck=null;
  let ackMs=0,jitter=0,interval=0,stale=0;
  const zero=()=>({x:0,y:0,run:false});
  function report(next,message=''){status=next;onStatus({status:next,message});}
  function stopTimer(){if(timer!==null){unschedule(timer);timer=null;}}
  function resetTransport(){generation++;sent.clear();lastAck=null;ackMs=jitter=interval=0;stopTimer();state=null;input=zero();receivedAt=0;lastSent=-Infinity;lastInput=null;visualYaw=null;}
  function valid(v,s){return v?.version===VERSION&&v.self===s.id&&(globalThis.IslandLand?.isScene(v.scene)||['city','forest','shop-interior','fish-shop-interior','game-center-interior','butcher-interior','grocery-interior','cafe-interior'].includes(v.scene))&&Number.isSafeInteger(v.ack)&&Array.isArray(v.players)&&v.players.length<=24&&v.players.some(p=>p.id===v.self)&&v.players.every(p=>typeof p.id==='string'&&Number.isFinite(p.x)&&Number.isFinite(p.y));}
  function accept(v,s){v=expand(v,state);if(socket!==s||!valid(v,s))return false;
   if(state&&v.ack<state.ack){stale++;return false;}
   const t=now();
   if(state){
    const gap=t-receivedAt;
    if(interval)jitter+=(Math.abs(gap-interval)-jitter)*.125;
    interval=interval?interval+(gap-interval)*.125:gap;
   }
   if(state&&state.scene!==v.scene){sent.clear();lastAck=null;ackMs=0;}
   if(sent.has(v.ack)){
    lastAck=sent.get(v.ack);
    const elapsed=Math.max(0,t-lastAck.t);
    ackMs=ackMs?ackMs+(elapsed-ackMs)*.2:elapsed;
    for(const id of sent.keys()){if(id>v.ack)break;sent.delete(id);}
   }
   state=v;receivedAt=t;onState(v);return true;}
  function predict(target,world){
   if(!lastAck||!state||target.seat||target.fishing||target.emote||target.id!==state.self)return target;
   const t=now(),age=t-receivedAt;
   if(age>250||(!sent.size&&target.mode==='idle'))return target;
   // Acknowledgements include the scheduling delay to the next tick.
   // Reconstruct at most 320 ms of local travel using the world collision
   // solver. Only a copy is advanced. Server snapshots stay authoritative.
   let from=Math.max(t-320,receivedAt-Math.min(260,Math.max(0,ackMs-25)));
   const out={x:target.x,y:target.y,mode:target.mode};
   let frame=target.mode==='idle'?null:lastAck;
   function advance(until){
    if(frame&&until>from){
     const d=(frame.run?4.2:2.45)*(until-from)/1000;
     if(frame.x||frame.y)world.move(out,frame.x*d,frame.y*d);
    }
    from=Math.max(from,until);
   }
   for(const pending of sent.values()){
    advance(Math.min(t,pending.t));frame=pending;
   }
   advance(t);
   return out;
  }
  function send(force=false){
   if(!socket?.connected||status!=='online')return;
   const t=now(),moving=!!(input.x||input.y),dirty=!lastInput||input.x!==lastInput.x||input.y!==lastInput.y||input.run!==lastInput.run||(visualYaw!==null&&Math.abs(Math.atan2(Math.sin(visualYaw-(lastInput.visualYaw??0)),Math.cos(visualYaw-(lastInput.visualYaw??0))))>.05);
   const interval=dirty?50:moving?100:1000;
   if(!force&&t-lastSent<interval)return;
   sent.set(seq,{t,...input});
   if(sent.size>64)sent.delete(sent.keys().next().value);
   lastSent=t;lastInput={...input,...(visualYaw===null?{}:{visualYaw})};socket.emit('city:input',{seq:seq++,...lastInput});
  }
  function setInput(x=0,y=0,run=false){
   if(status!=='online'||!Number.isFinite(x)||!Number.isFinite(y))return;
   const n=Math.max(1,Math.hypot(x,y)),next={x:x/n,y:y/n,run:!!run};
   const wasMoving=!!(input.x||input.y),moving=!!(next.x||next.y);
   const changed=next.x!==input.x||next.y!==input.y||next.run!==input.run;input=next;
   // Stop immediately; cap analog changes while retaining periodic heartbeat.
   if(changed&&((!moving&&wasMoving)||(moving&&now()-lastSent>=50)||(!wasMoving&&moving&&now()-lastSent>=30)))send(true);
  }
  function setFacing(angle){if(Number.isFinite(angle))visualYaw=Math.atan2(Math.sin(angle),Math.cos(angle));}
  function jump(variant,onResult=()=>{}){
   const s=socket;if(!s?.connected||status!=='online'||!['idle','walk','run'].includes(variant))return false;
   const epoch=generation;s.timeout(5000).emit('city:jump',{variant},(error,result)=>{if(socket===s&&epoch===generation&&status==='online')onResult(!error&&result?.ok===true);});return true;
  }
  function emote(kind,onResult=()=>{}){
   const s=socket;if(!s?.connected||status!=='online'||!['wave','clap','cheer','dance'].includes(kind))return false;
   const epoch=generation;
   s.timeout(5000).emit('city:emote',{kind,...(visualYaw===null?{}:{visualYaw})},(error,result)=>{if(socket===s&&epoch===generation&&status==='online')onResult(!error&&result?.ok===true,result?.error||'Hareket gönderilemedi.');});
   return true;
  }
  function chat(kind,text='',onResult=()=>{},channel='nearby',target=null){
   const s=socket;if(!s?.connected||status!=='online'||!['message','typing'].includes(kind)||!['nearby','general','private'].includes(channel)||(kind==='typing'&&channel!=='nearby')||(channel==='private'&&(typeof target!=='string'||!target)))return false;
   const epoch=generation;
   if(kind==='typing'){s.volatile.emit('city:chat',{kind,channel});return true;}
   s.timeout(5000).emit('city:chat',{kind,text,channel,target},(error,result)=>{
    if(socket!==s||generation!==epoch||status!=='online')return;
    onResult(!error&&result?.ok===true,result?.error||'Mesaj gönderilemedi.');
   });return true;
  }
  function setCharacter(character,onResult=()=>{}){
   const s=socket;if(!s?.connected||status!=='online'||!['gece','golge'].includes(character))return false;
   setInput(0,0,false);const epoch=generation;
   s.timeout(8000).emit('city:character',{character},(error,result)=>{
    if(socket!==s||generation!==epoch||status!=='online')return;
    if(error||!result?.ok||!accept(result.state,s)){onResult(false,result?.error||'Karakter geçişi başarısız.');return;}
    onResult(true);
   });return true;
  }
  function seat(id,onResult=()=>{}){
   const s=socket;if(!s?.connected||status!=='online'||(id!==null&&(typeof id!=='string'||id.length>100)))return false;
   setInput(0,0,false);const epoch=generation;
   s.timeout(5000).emit('city:seat',{id},(error,result)=>{
    if(socket!==s||generation!==epoch||status!=='online')return;
    if(error||!result?.ok||!accept(result.state,s)){onResult(false,result?.error||'Oturma işlemi başarısız.');return;}onResult(true);
   });return true;
  }
  function shop(action,onResult=()=>{}){
   const s=socket;if(!s?.connected||status!=='online'||!['enter','fish-enter','games-enter','butcher-enter','grocery-enter','cafe-enter','exit'].includes(action))return false;
   setInput(0,0,false);const epoch=generation;
   s.timeout(5000).emit('city:shop',{action},(error,result)=>{
    if(socket!==s||generation!==epoch||status!=='online')return;
    if(error||!result?.ok||!accept(result.state,s)){onResult(false,result?.error||'Mağaza geçişi başarısız.');return;}
    onResult(true);
   });return true;
  }
  function close(next='offline',message=''){
   const old=socket;socket=null;resetTransport();
   if(old){if(old.connected)old.emit('city:leave');old.disconnect();}
   report(next,message);
  }
  function disconnect(){close();}
  function connect(){
   if(socket)return;
   report('connecting');
   const s=io('/city-motion',{autoConnect:false,reconnection:true,reconnectionAttempts:6,reconnectionDelay:800,reconnectionDelayMax:5000,randomizationFactor:.5,timeout:10000});socket=s;
   s.on('connect',()=>{
    if(socket!==s)return;resetTransport();seq=0;const epoch=generation;
    s.timeout(5000).emit('city:join',{version:VERSION,compact:1,scope:scope==='party'?'party':'public'},(error,result)=>{
     if(socket!==s||epoch!==generation||!s.connected)return;
     if(error||!result?.ok||!accept(result.state,s)){close('error',result?.error||'Şehir bağlantısı kurulamadı.');return;}
     report('online');send(true);timer=schedule(()=>send(),50);
    });
   });
   s.on('city:outfits',rows=>{if(socket===s)globalThis.CityResidents?.dress(rows)});
   s.on('city:residents',v=>{if(socket===s&&v.self===s.id&&state?.scene===v.scene)globalThis.CityResidents?.frame(v)});
   s.on('city:residentReply',v=>{if(socket===s&&state?.scene===v.scene&&status==='online'){globalThis.CityResidents?.relation(v);onChat(v)}});
   s.on('city:market',action=>{if(socket===s)globalThis.CityMarket?.notice(action)});
   s.on('city:farm',event=>{if(socket===s&&status==='online')globalThis.CityFarm?.event(event)});
   s.on('city:state',v=>{if(status==='online')accept(v,s);});
   s.on('city:chat',v=>{
    if(socket!==s||status!=='online'||!state||!v||typeof v.sender!=='string'||!['message','typing'].includes(v.kind))return;
    const channel=v.channel??'nearby';
    if(!['nearby','general','private'].includes(channel))return;
    if(channel==='nearby'&&(v.scene!==state.scene||!state.players.some(p=>p.id===v.sender)))return;
    if(channel==='private'&&(typeof v.target!=='string'||(v.target!==state.self&&v.sender!==state.self)))return;
    if(v.kind==='typing'&&channel!=='nearby')return;
    if(v.kind==='message'&&(typeof v.text!=='string'||Array.from(v.text).length>160||!v.text.trim()))return;
    onChat({...v,channel});
   });
   s.on('city:admin-notice',v=>{if(socket===s&&status==='online'&&['announcement','warning'].includes(v?.kind)&&typeof v.text==='string'&&v.text.trim()&&Array.from(v.text).length<=240)onChat({kind:'admin-notice',noticeKind:v.kind,text:v.text});});
   s.on('city:chat-remove',v=>{if(socket===s&&status==='online'&&typeof v?.messageId==='string'&&/^[a-f0-9-]{36}$/i.test(v.messageId))onChat({kind:'remove',messageId:v.messageId});});
   s.on('city:ended',v=>{if(socket===s)close('ended',v?.message||'Şehir oturumu sona erdi.');});
   s.on('connect_error',e=>{if(socket!==s)return;if(s.active){resetTransport();report('reconnecting','Şehre yeniden bağlanılıyor…');}else close('error',e?.message||'Bağlantı kurulamadı.');});
   s.on('disconnect',()=>{if(socket!==s)return;if(s.active){resetTransport();report('reconnecting','Bağlantı kesildi. Yeniden bağlanılıyor…');}else close('ended','Şehir bağlantısı sona erdi.');});
   s.io.on('reconnect_failed',()=>{if(socket===s)close('error','Yeniden bağlantı kurulamadı. Tekrar deneyebilirsin.');});
   s.connect();
  }
  function islands(request){
   return new Promise((resolve,reject)=>{
    if(!socket?.connected||status!=='online')return reject(Error('Şehre bağlanmayı bekle.'));
    socket.timeout(12000).emit('city:islands',request,(error,result)=>{
     if(error||result?.error)reject(Error(result?.error||'Bağlantı zaman aşımına uğradı.'));else resolve(result);
    });
   });
  }
  return {predict,get metrics(){return {ackMs,jitter,interval,stale,pending:sent.size,seq}},get ackDelay(){return ackMs},get sampleAge(){return Math.max(0,now()-receivedAt)},resident(req,done){if(status==='online')socket?.timeout(4000).emit('city:resident',req,(err,ok)=>done(!err&&ok));},islands,suspend(){if(globalThis.IslandLand?.isScene(state?.scene))socket?.emit('city:suspend');disconnect();},connect,disconnect,setInput,setFacing,setCharacter,shop,seat,chat,emote,jump,get state(){return state;},get status(){return status;}};
 }
 return {VERSION,create,compactPlayers,expand};
});

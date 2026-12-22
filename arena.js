'use strict';

const {createLegacyRoomClock}=require('./legacy-room-clock');
const {randomInt,randomUUID}=require('node:crypto');
const {performance}=require('node:perf_hooks');
const {openRound,advanceRound,visibleRound,registerPress,settleRound,gameOptions,gameModes,buildPlaylist,huntStats,huntGame,changeGame,conflictGame,memoryGame,memoryStartDigits,matchRoundCount,memoryGraceMs}=require('./arena-games');
const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codePattern=/^[A-Z2-9]{5}$/;
const roomLimit=150;
const reconnectMs=90_000;
const resultsMs=9000;
const defaultGames=[...gameModes];
// Lobby-only preview cosmetics. Never grant inventory, alter account data or accept URLs.
const irisIds=['default','sapphire','emerald','amber','amethyst','moonlight','hazel','chestnut','turquoise','graphite','rose'];
const eyeIds=['default','almond','round','lifted','softAlmond','open','gentleLift'];
const browIds=['default','soft','straight','arch','bold','natural','feather','softarch'];
const hairIds=['bunsNatural','longNatural','ponyNatural','bobNatural'];
const dyeIds=['original','black','espresso','chestnut','copper','honey','blonde','silver','plum','pink','blue'];
function cleanLobbyPreview(character,value){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const face=value.face;const cleanFace=face&&irisIds.includes(face.iris)&&eyeIds.includes(face.shape)&&browIds.includes(face.brow)?{iris:face.iris,shape:face.shape,brow:face.brow}:null;
 const hair=value.hair;let cleanHair=null;
 if(hair?.style==='none')cleanHair={style:'none',color:'original'};
 else if(character==='gece'&&hairIds.includes(hair?.style)&&dyeIds.includes(hair.color)&&Array.isArray(hair.fit)&&hair.fit.length===5&&hair.fit.every((n,i)=>typeof n==='number'&&Number.isFinite(n)&&(i<3?n>=.75&&n<=1.35:Math.abs(n)<=.35)))cleanHair={style:hair.style,color:hair.color,fit:[...hair.fit]};
 return {face:cleanFace,hair:cleanHair,faceCore:character==='gece'&&(value.faceCore===true||!!cleanFace||!!(cleanHair&&cleanHair.style!=='none'))};
}
const defaultSettings=visibility=>({visibility,rounds:matchRoundCount(defaultGames),games:[...defaultGames]});

function attachArena(io,accounts,{isDraining=()=>false,now=()=>Math.round(performance.timeOrigin+performance.now()),random=randomInt,schedule=setInterval,cancel=clearInterval}={}){
 const clock=createLegacyRoomClock({schedule,cancel});
 const namespace=io.of('/arena'),rooms=clock.map(),membership=new Map(),pending=clock.map();
 const fail=(ack,error)=>ack({ok:false,error});
 const member=(account,socket)=>({id:account.id,username:account.username,socketId:socket?.id||null,ready:false,slot:null,cityLook:null,cityLookError:false,until:socket?null:now()+reconnectMs,total:0,last:0,reaction:null,played:0,fastest:null,bestError:null,early:0,wrong:0,missed:0,modeRounds:[]});
 function makeRoom(players,settings,party=false,cityLobby=false){
  if(rooms.size>=roomLimit)throw Error('Şu anda yeni lobi açılamıyor.');
  let code;
  do{code=Array.from({length:5},()=>chars[random(chars.length)]).join('');}while(rooms.has(code));
  players.forEach((p,i)=>p.slot=i);const room={code,players,host:players[0].id,settings,party,cityLobby,phase:'lobby',number:0,round:null,playlist:[],deadline:0,memoryTurns:0,forfeits:[]};
  rooms.set(code,room);
  for(const player of players)membership.set(player.id,room);
  return room;
 }
 function state(room,player,t){
  const result=room.lastResult;
  const challenge=room.phase==='round'?visibleRound(room.round,player.id,t):null;
  if([memoryGame,conflictGame,changeGame,huntGame].includes(challenge?.game)&&challenge.phase==='lit')challenge.matchToken=room.matchId;
  return {
   code:room.code,phase:room.phase,settings:room.settings,cityLobby:room.cityLobby,game:room.round?.game||null,availableGames:gameOptions,party:room.party,number:room.number,deadline:room.deadline,
   serverTime:t,
   results:result?{id:result.id,games:result.games,standings:result.standings,cancelled:result.cancelled}:null,
   cardMatchId:result?.cards.has(player.id)?result.id:null,
   host:room.players.find(p=>p.id===room.host)?.username,you:player.username,
   players:room.players.map(p=>({username:p.username,online:!!p.socketId,slot:p.slot,ready:!!p.ready,cityLook:room.cityLobby?p.cityLook:null,cityLookError:room.cityLobby&&p.cityLookError,total:p.total,last:p.last,reaction:p.reaction,answered:room.phase==='round'&&room.round.presses.has(p.id)})),
   ...(room.phase==='round'&&room.round.game===huntGame?{huntRace:room.players.map(p=>({username:p.username,...huntStats(room.round,p.id)}))}:{}),
   challenge,colorAnswer:room.phase==='summary'&&room.round.game==='color'?{colorImage:room.round.colorImage,odd:room.round.odd}:null,
   lengthAnswer:room.phase==='summary'&&room.round.game==='length'?{targetImage:room.round.targetImage,lengthImage:room.round.lengthImage,odd:room.round.odd}:null,
   cupsAnswer:room.phase==='summary'&&room.round.game==='cups'?room.round.odd:null,
   changeAnswer:room.phase==='summary'&&room.round.game===changeGame?{before:room.round.before,after:room.round.after,odd:room.round.odd,kind:room.round.changeKind}:null,
   ...(room.phase==='summary'&&room.round.game===memoryGame?{memorySummary:{
    number:room.round.answer,digits:room.round.digits,
    entries:room.memoryEntries
   }}:{}),
   timingTarget:room.phase==='summary'&&room.round.game==='timing'?room.round.targetMs:null
  };
 }
 function publish(room,t=now()){
  for(const player of room.players)namespace.sockets.get(player.socketId)?.emit('arena:state',state(room,player,t));
 }
 async function loadCityLook(room,player){
  if(!room.cityLobby||typeof accounts.database!=='function')return;
  try{const db=await accounts.database(),appearance=await require('./wardrobe').readSaved(db,player.id),character=appearance?.character==='golge'?'golge':'gece';const outfit=await require('./home-wardrobe').read(db,{id:player.id,username:player.username},character);if(rooms.get(room.code)!==room||!room.players.includes(player))return;player.cityLook={character,look:outfit.look,saved:outfit.saved,preview:player.cityLook?.character===character?player.cityLook.preview||null:null};player.cityLookError=false;publish(room);}catch(error){if(rooms.get(room.code)===room&&room.players.includes(player)){player.cityLookError=true;publish(room);}console.warn('Arena City look unavailable:',error.message);}
 }
 function remove(room,player){
  const forfeiting=!['lobby','countdown','final'].includes(room.phase)&&room.settings.games.includes(memoryGame);
  if(forfeiting)room.forfeits.push(player);
  room.players=room.players.filter(p=>p!==player);
  membership.delete(player.id);
  if(!room.players.length){if(forfeiting)finish(room,now());rooms.delete(room.code);return;}
  if(room.host===player.id)room.host=room.players.find(p=>p.socketId)?.id||room.players[0].id;
  if(room.phase==='countdown'){returnToLobby(room,now());return;}
  if(room.phase!=='lobby'&&room.phase!=='final'&&room.players.length<2){finish(room,now(),!forfeiting);return;}
  publish(room);
 }
 function nextRound(room,t){
  const game=room.playlist[room.number];
  if(game===memoryGame)room.memoryTurns++;
  room.round=openRound(t,random,game,memoryStartDigits+room.memoryTurns-1);
  room.number++;
  room.phase='round';
  room.deadline=0;
  publish(room,t);
 }
 // Persist compact, server-derived round metrics without changing existing reward eligibility.
 function roundMetrics(game,result,number){
  const m={game,number,kind:result.kind,points:result.points};
  if(Number.isFinite(result.ms)&&result.ms>=0)m.ms=result.ms;
  if(Number.isFinite(result.errorMs))m.errorMs=Math.abs(result.errorMs);
  for(const key of ['hits','wrong','misses','perfect','great','outer','bestCombo','matches'])if(Number.isSafeInteger(result[key])&&result[key]>=0)m[key]=result[key];
  if(Array.isArray(result.answers))m.answers=result.answers.map(a=>({kind:a.kind,points:a.points,...(Number.isFinite(a.ms)?{ms:a.ms}:{})}));
  return m;
 }
 function finish(room,t,cancelled=false){
  room.phase='final';room.deadline=t+resultsMs;
  const sorted=[...room.players].sort((a,b)=>b.total-a.total||a.username.localeCompare(b.username));
  const standings=sorted.map(player=>({
   username:player.username,rank:sorted.findIndex(other=>other.total===player.total)+1,total:player.total,
   hits:player.played,fastest:player.fastest,bestError:player.bestError,early:player.early,wrong:player.wrong,missed:player.missed
  }));
  for(const player of room.forfeits)standings.push({
   username:player.username,rank:sorted.length+1,total:player.total,forfeit:true,
   hits:player.played,fastest:player.fastest,bestError:player.bestError,early:player.early,wrong:player.wrong,missed:player.missed
  });
  const result={id:room.matchId,games:[...room.settings.games],standings,cards:new Set(),cancelled};
  room.lastResult=result;
  const requiredHits=Math.min(4,room.settings.rounds);
  const eligible=room.players.filter(player=>player.played>=requiredHits);
  const canAward=!cancelled&&eligible.length+room.forfeits.filter(player=>player.played>=requiredHits).length>=2;
  const rows=[];
  if(canAward){
   const uniqueWinner=sorted.filter(player=>player.total===sorted[0]?.total).length===1?sorted[0]:null;
   rows.push(...eligible.map(player=>({accountId:player.id,result:{
    complete:true,win:uniqueWinner===player,score:player.total,rounds:player.played,modes:[...room.settings.games],statsVersion:1,modeRounds:player.modeRounds.slice()
   }})));
  }
  // Fully settled matches count for detailed statistics even without rewards.
  // Keep complete=false for these rows: existing KC, XP, rankings and cards use it.
  if(!cancelled){
   const rewarded=new Set(rows.map(row=>row.accountId));
   for(const player of room.players){
    if(rewarded.has(player.id)||player.modeRounds.length!==room.settings.rounds)continue;
    rows.push({accountId:player.id,result:{
     complete:false,statsOnly:true,finished:true,win:false,score:player.total,rounds:player.played,modes:[...room.settings.games],statsVersion:1,modeRounds:player.modeRounds.slice()
    }});
   }
  }
  for(const player of room.forfeits)rows.push({accountId:player.id,result:{
   complete:false,forfeit:true,win:false,score:player.total,rounds:player.played,modes:[...room.settings.games],statsVersion:1,modeRounds:player.modeRounds.slice()
  }});
  if(rows.length){
   pending.set(result.id,{room,result,rows,nextAttempt:t,expires:t+300_000,busy:false});
  }
  publish(room,t);
 }
 function returnToLobby(room,t){
  room.phase='lobby';room.deadline=0;room.number=0;room.round=null;room.playlist=[];room.matchId=null;room.memoryTurns=0;room.forfeits=[];room.memoryEntries=[];
  for(const player of room.players)Object.assign(player,{ready:false,total:0,last:0,reaction:null,played:0,fastest:null,bestError:null,early:0,wrong:0,missed:0,modeRounds:[]});
  publish(room,t);
 }
 function saveRewards(t){
  for(const [matchId,record] of pending){
   if(record.busy||record.nextAttempt>t)continue;
   if(t>=record.expires){pending.delete(matchId);continue;}
   record.busy=true;
   Promise.resolve().then(()=>accounts.recordGameResults('arena',matchId,record.rows,null,true)).then(result=>{
    pending.delete(matchId);
    for(const id of result?.cards||[]){
     record.result.cards.add(id);
     const player=record.room.players.find(member=>member.id===id);
     namespace.sockets.get(player?.socketId)?.emit('arena:card',{matchId});
    }
   }).catch(error=>{
    record.busy=false;record.nextAttempt=now()+5000;
    console.error('Arena match rewards:',error.code||error.message);
   });
  }
 }
 function update(){
  const t=now();
  for(const room of rooms.values()){
   for(const player of room.players)if(!player.socketId&&player.until<=t)remove(room,player);
   if(!rooms.has(room.code))continue;
   if(room.phase==='countdown'){
    if(room.players.length<2||room.players.some(p=>!p.socketId||!p.ready))returnToLobby(room,t);
    else if(t>=room.deadline)nextRound(room,t);
   }else if(room.phase==='round'){
    if(advanceRound(room.round,t))publish(room,t);
    const litAt=room.round.litAt;
    if(room.round.game===huntGame?room.round.phase==='hunt_done':room.round.game===conflictGame?room.round.phase==='conflict_done':litAt!==null&&(t>=litAt+room.round.responseWindow+(room.round.game===memoryGame?memoryGraceMs:0)||
      (t>=litAt+200&&room.players.every(player=>room.round.presses.has(player.id))))){
     const results=settleRound(room.round,room.players.map(player=>player.id));
     for(const player of room.players){
      const result=results.get(player.id);
      player.last=result.points;
      player.reaction=result;
      player.total+=result.points;
      player.modeRounds.push(roundMetrics(room.round.game,result,room.number));
      if(room.round.game==='timing'&&Number.isFinite(result.errorMs))player.bestError=player.bestError===null?result.errorMs:Math.min(player.bestError,result.errorMs);
      if(result.kind==='hit'){
       player.played++;
       if(Number.isFinite(result.ms)&&room.round.game!=='timing')player.fastest=player.fastest===null?result.ms:Math.min(player.fastest,result.ms);
      }else if(result.kind==='early')player.early++;
      else if(result.kind==='wrong')player.wrong++;
      else player.missed++;
     }
     if(room.round.game===memoryGame)room.memoryEntries=[...room.players,...room.forfeits].map(player=>({
      username:player.username,answer:room.round.presses.get(player.id)?.answer??null,
      points:results.get(player.id)?.points??0
     }));
     room.phase='summary';room.deadline=t+([conflictGame,huntGame].includes(room.round.game)?6000:room.round.game===changeGame?5000:3500);publish(room,t);
    }
   }else if(room.phase==='summary'&&t>=room.deadline){
    if(room.number<room.settings.rounds)nextRound(room,t);
    else finish(room,t);
   }else if(room.phase==='final'&&t>=room.deadline){
    returnToLobby(room,t);
   }
  }
  saveRewards(t);
 }
 clock.configure(update,40);
 namespace.use(async(socket,next)=>{
  try{
   const account=await accounts.socketAccount(socket);
   if(!account)return next(Error('Arena için hesabına giriş yap.'));
   socket.data.account=account;
   socket.data.session=accounts.sessionToken({get:key=>socket.request.headers[key.toLowerCase()]});
   next();
  }catch{next(Error('Arena için hesabına giriş yap.'));}
 });
 namespace.on('connection',socket=>{
  const account=socket.data.account;
  let bucket=0,requests=0,lastFastLog=-Infinity;
  function bind(event,handler){
   socket.on('arena:'+event,(data,ack)=>{
    if(typeof ack!=='function')return;
    if(isDraining())return fail(ack,'Sunucu yeniden başlatılıyor.');
    const t=now();
    if(t>=bucket){bucket=t+1000;requests=0;}
    if(++requests>15)return fail(ack,'Çok hızlı işlem yaptın.');
    if(!data||typeof data!=='object'||Array.isArray(data))return fail(ack,'Geçersiz istek.');
    const room=membership.get(account.id),player=room?.players.find(p=>p.id===account.id);
    try{handler(data,ack,room,player,t);}catch(error){fail(ack,error.message);}
   });
  }
  function resumeSeat(room,player,ack,t){if(!player)return fail(ack,'Kayıtlı lobi yok.');if(player.socketId&&player.socketId!==socket.id)return fail(ack,'Lobi başka bir sekmede açık.');if(!player.socketId&&player.until<=t){remove(room,player);return fail(ack,'Lobi koruma süresi doldu.');}player.socketId=socket.id;player.until=null;ack({ok:true,code:room.code});publish(room);if(room.cityLobby&&!player.cityLook)void loadCityLook(room,player);}
  const switchable=(room,p)=>room?.phase==='lobby'&&p&&!p.socketId;
  bind('resume',(data,ack,room,player,t)=>{if(data.city===true&&room&&!room.cityLobby)return fail(ack,'Mevcut oda City lobisi değil.');resumeSeat(room,player,ack,t);});
  bind('city-rooms',(_data,ack)=>ack({ok:true,rooms:[...rooms.values()].reverse().filter(room=>room.cityLobby&&!room.party&&room.phase==='lobby'&&room.settings.visibility==='public'&&room.players.length<8&&!room.players.some(p=>p.id===account.id)&&room.players.some(p=>p.id===room.host&&p.socketId)).slice(0,50).map(room=>({code:room.code,host:room.players.find(p=>p.id===room.host).username,players:room.players.length,capacity:8}))}));
  bind('create',(data,ack,existing,player)=>{
   if(existing&&!switchable(existing,player))return fail(ack,'Önce mevcut lobiden ayrıl.');
   if(existing)remove(existing,player);
   const settings=defaultSettings(data.visibility==='public'?'public':'private');
   const room=makeRoom([member(account,socket)],settings,false,data.city===true);
   ack({ok:true,code:room.code});publish(room);void loadCityLook(room,room.players[0]);
  });
  bind('join',(data,ack,existing,player,t)=>{
   if(typeof data.code!=='string'||!codePattern.test(data.code))return fail(ack,'Oda kodu geçersiz.');
   const room=rooms.get(data.code);
   if(data.city===true&&room&&!room.cityLobby)return fail(ack,'Bu oda City lobisi değil.');
   if(room&&room===existing)return resumeSeat(room,player,ack,t);
   if(!room||room.party||room.phase!=='lobby'||room.players.length>=8)return fail(ack,'Lobi kapanmış, dolmuş veya başlamış.');
   if(existing&&!switchable(existing,player))return fail(ack,'Önce mevcut lobiden ayrıl.');
   if(existing)remove(existing,player);
   const joined=member(account,socket);joined.slot=Array.from({length:8},(_,i)=>i).find(i=>!room.players.some(p=>p.slot===i));room.players.push(joined);membership.set(account.id,room);
   ack({ok:true,code:room.code});publish(room);void loadCityLook(room,joined);
  });
  bind('games',(data,ack,room,player)=>{
   if(!player||player.socketId!==socket.id||room.host!==player.id||room.phase!=='lobby')
    return fail(ack,'Oyunları yalnızca oda sahibi lobide değiştirebilir.');
   const games=data.games;
   if(!Array.isArray(games)||!games.length||games.length>gameModes.length||
      new Set(games).size!==games.length||games.some(game=>!gameModes.includes(game)))
    return fail(ack,'En az bir geçerli mini oyun seç.');
   room.settings.games=gameModes.filter(game=>games.includes(game));
   room.settings.rounds=matchRoundCount(room.settings.games);
   if(room.cityLobby)for(const p of room.players)p.ready=false;
   ack({ok:true});publish(room);
  });
  // Release this connection only after actual gameplay begins; the next scene resumes the same seat.
  bind('city-handoff',(_data,ack,room,player,t)=>{
   if(!room?.cityLobby||!['round','summary','final'].includes(room.phase)||player?.socketId!==socket.id)return fail(ack,'Oyun sahnesi henüz hazır değil.');
   player.socketId=null;player.until=t+reconnectMs;ack({ok:true});publish(room,t);
  });
  bind('city-preview',(data,ack,room,player)=>{
   if(!room?.cityLobby||room.phase!=='lobby'||player?.socketId!==socket.id||!player.cityLook)return fail(ack,'Karakter henüz hazır değil.');
   const preview=cleanLobbyPreview(player.cityLook.character,data);
   if(!preview)return fail(ack,'Görünüm geçersiz.');
   if(JSON.stringify(player.cityLook.preview)!==JSON.stringify(preview)){player.cityLook={...player.cityLook,preview};ack({ok:true});publish(room);}else ack({ok:true});
  });
  bind('ready',(data,ack,room,player)=>{
   if(!room?.cityLobby||room.phase!=='lobby'||player?.socketId!==socket.id||typeof data.ready!=='boolean')return fail(ack,'Hazır durumu yalnızca Arena lobisinde değiştirilebilir.');
   player.ready=data.ready;ack({ok:true});publish(room);
  });
  bind('start',(_data,ack,room,player,t)=>{
   if(!player||player.socketId!==socket.id||room.host!==player.id||room.phase!=='lobby')return fail(ack,'Maçı oda sahibi başlatabilir.');
   if(room.players.length<2||room.players.some(p=>!p.socketId))return fail(ack,'En az iki oyuncu çevrimiçi olmalı.');
   if(room.cityLobby&&room.players.some(p=>!p.ready))return fail(ack,'Tüm oyuncular hazır olmalı.');
   room.playlist=buildPlaylist(room.settings.games,room.settings.rounds,random);
   room.matchId=randomUUID();
   ack({ok:true});if(room.cityLobby){room.phase='countdown';room.deadline=t+3000;publish(room,t);}else nextRound(room,t);
  });
  bind('action',(data,ack,room,player,t)=>{
   if(!player||player.socketId!==socket.id||room.phase!=='round'||data.round!==room.number)
    return fail(ack,'Bu tur artık geçerli değil.');
   let press;
   if(room.round.game===huntGame){
    if(Object.keys(data).some(key=>!['round','choice','matchToken','targetToken','aim'].includes(key))||data.matchToken!==room.matchId||typeof data.targetToken!=='string')return fail(ack,'Geçersiz veya eski hedef.');
    press=registerPress(room.round,player.id,t,data.choice,data.targetToken,data.aim);
   }else if(room.round.game===changeGame){
    if(Object.keys(data).some(key=>!['round','choice','matchToken','changeToken'].includes(key))||data.matchToken!==room.matchId||typeof data.changeToken!=='string'||data.changeToken!==room.round.changeToken)return fail(ack,'Geçersiz veya eski tur cevabı.');
    press=registerPress(room.round,player.id,t,data.choice);
   }else if(room.round.game===conflictGame){
    if(Object.keys(data).some(key=>!['round','question','choice','matchToken','questionToken'].includes(key))||data.matchToken!==room.matchId||!Number.isInteger(data.question)||typeof data.questionToken!=='string'||data.questionToken!==room.round.conflictQuestions[room.round.conflictIndex].token)return fail(ack,'Geçersiz veya eski soru cevabı.');
    press=registerPress(room.round,player.id,t,data.choice,data.question);
   }else if(room.round.game===memoryGame){
    if(Object.keys(data).some(key=>!['round','answer','matchToken'].includes(key))||typeof data.matchToken!=='string'||data.matchToken!==room.matchId)return fail(ack,'Geçersiz veya eski tur cevabı.');
    press=registerPress(room.round,player.id,t,data.answer,()=>{
     if(t-lastFastLog<1000)return;
     lastFastLog=t;
     console.warn('Arena Sayı Hafızası: çok erken cevap reddedildi.',room.number);
    });
   }else if(room.round.game==='reflex'){
     if(Object.keys(data).some(key=>key!=='round'&&key!=='signal')||!(data.signal===null||typeof data.signal==='string'))return fail(ack,'Geçersiz refleks girdisi.');
     press=registerPress(room.round,player.id,t,data.signal);
     }else if(room.round.game==='timing'){
      if(Object.keys(data).some(key=>key!=='round'))return fail(ack,'Geçersiz zamanlama girdisi.');
      press=registerPress(room.round,player.id,t);
     }else if(['cups','color','length'].includes(room.round.game)){
     if(Object.keys(data).some(key=>key!=='round'&&key!=='choice'))return fail(ack,'Geçersiz cevap.');
     press=registerPress(room.round,player.id,t,data.choice);
    }else press=registerPress(room.round,player.id,t,data.choice,data.reactionMs);
   if(!press)return fail(ack,'Bu turda yeni bir tıklama yapılamaz.');
   ack({ok:true,press});publish(room,t);
  });
  bind('leave',(_data,ack,room,player)=>{
   if(!player||player.socketId&&player.socketId!==socket.id)return fail(ack,'Bu sekmede açık lobi yok.');
   remove(room,player);ack({ok:true});
  });
  socket.on('disconnect',()=>{
   const room=membership.get(account.id),player=room?.players.find(p=>p.id===account.id);
   if(player?.socketId===socket.id){player.socketId=null;player.ready=false;player.until=now()+reconnectMs;if(room.phase==='countdown')returnToLobby(room,now());else publish(room);}
  });
 });
 function disconnectAccount(id){
  const room=membership.get(id),player=room?.players.find(p=>p.id===id);
  if(player)remove(room,player);
  for(const socket of namespace.sockets.values())if(socket.data.account.id===id)socket.disconnect(true);
 }
 return {
  publicRooms(accountId){
   return [...rooms.values()].reverse().filter(room=>!room.party&&room.phase==='lobby'&&
    room.settings.visibility==='public'&&room.players.length<8&&!room.players.some(p=>p.id===accountId)&&
    room.players.some(p=>p.id===room.host&&p.socketId)).slice(0,50).map(room=>({
     code:room.code,game:'arena',host:room.players.find(p=>p.id===room.host).username,players:room.players.length,capacity:8,...(room.cityLobby?{cityLobby:true}:{})
    }));
  },
  motionRoom(id){const r=membership.get(id);return r&&rooms.get(r.code)===r&&['lobby','summary'].includes(r.phase)&&r.players.some(p=>p.id===id&&p.socketId)?r.code:null;},
  motionScoreboard(id){const r=membership.get(id);if(!r||rooms.get(r.code)!==r||!['lobby','summary'].includes(r.phase)||!r.players.some(p=>p.id===id&&p.socketId))return null;
   const sorted=[...r.players].sort((a,b)=>b.total-a.total||a.username.localeCompare(b.username));
   return {phase:r.phase,round:r.number,rounds:r.settings.rounds,game:r.phase==='summary'?r.round?.game||null:null,players:sorted.map(p=>({name:p.username,rank:sorted.findIndex(other=>other.total===p.total)+1,total:p.total,last:r.phase==='summary'?p.last:0,online:!!p.socketId}))};
  },
  voiceRoom(code,id){
   const room=membership.get(id);
   return room?.code===code&&room.phase==='lobby'&&room.players.some(p=>p.id===id&&p.socketId)?code:null;
  },
  reserveParty(members){
   if(members.length<2||members.length>8||members.some(p=>membership.has(p.id)))throw Error('Parti üyeleri mevcut Arena lobilerinden ayrılmalı.');
   const room=makeRoom(members.map(account=>member(account,null)),defaultSettings('private'),true);
   return '/arena.html?partyRoom='+room.code;
  },
  disconnectAccount,
  disconnectSession(token){
   if(!token)return;
   for(const socket of namespace.sockets.values())if(socket.data.session===token){
    const room=membership.get(socket.data.account.id),player=room?.players.find(p=>p.socketId===socket.id);
    if(player)remove(room,player);
    socket.disconnect(true);
   }
  },
  close(){clock.close();}
 };
}

module.exports={attachArena,cleanLobbyPreview};

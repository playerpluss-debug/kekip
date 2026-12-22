'use strict';

const {createLegacyRoomClock}=require('./legacy-room-clock');
const { randomInt, randomUUID } = require('node:crypto');
const game = require('./late-answer-game');
const CODE = /^[A-Z2-9]{5}$/;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_ROOMS = 120;
const IDLE_MS = 60 * 60_000;

function payload(value, allowed) {
  return value && Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).every(k => allowed.includes(k));
}

function signalPayload(data) {
  if (!payload(data, ['to','kind','description','candidate']) ||
      typeof data.to !== 'string' || !/^[a-z0-9_]{3,24}$/.test(data.to)) return null;
  if (data.kind === 'description' && data.candidate === undefined &&
      payload(data.description, ['type','sdp']) && ['offer','answer'].includes(data.description.type) &&
      typeof data.description.sdp === 'string' && data.description.sdp.length <= 12_000 &&
      /^m=audio /m.test(data.description.sdp) && !/^m=(?!audio )/m.test(data.description.sdp)) {
    return {kind:data.kind, description:{type:data.description.type,sdp:data.description.sdp}};
  }
  if (data.kind === 'candidate' && data.description === undefined &&
      payload(data.candidate, ['candidate','sdpMid','sdpMLineIndex','usernameFragment']) &&
      typeof data.candidate.candidate === 'string' && data.candidate.candidate.length <= 2048 &&
      (data.candidate.sdpMid == null || (typeof data.candidate.sdpMid === 'string' && data.candidate.sdpMid.length <= 80)) &&
      (data.candidate.sdpMLineIndex == null || (Number.isInteger(data.candidate.sdpMLineIndex) && data.candidate.sdpMLineIndex >= 0 && data.candidate.sdpMLineIndex <= 16)) &&
      (data.candidate.usernameFragment == null || (typeof data.candidate.usernameFragment === 'string' && data.candidate.usernameFragment.length <= 256))) {
    return {kind:data.kind,candidate:{candidate:data.candidate.candidate,sdpMid:data.candidate.sdpMid,
      sdpMLineIndex:data.candidate.sdpMLineIndex,usernameFragment:data.candidate.usernameFragment}};
  }
  return null;
}

function voiceConfig(env) {
  const iceServers = [{urls:'stun:stun.l.google.com:19302'}];
  const hasTurn = /^turns?:\S{1,512}$/i.test(env.TURN_URL || '') &&
    Boolean(env.TURN_USERNAME && env.TURN_CREDENTIAL);
  if (hasTurn) iceServers.push({urls:env.TURN_URL,username:env.TURN_USERNAME,credential:env.TURN_CREDENTIAL});
  return {iceServers,hasTurn};
}

function budget(map,key,max,now,windowMs=1000) {
  const prior=map.get(key);
  if (!prior || prior.until <= now) {
    map.set(key,{until:now+windowMs,count:1});
    return true;
  }
  if (prior.count >= max) return false;
  prior.count++;
  return true;
}

function attachLateAnswer(io, accounts, {
  now=Date.now, schedule=setInterval, cancel=clearInterval, rng=randomInt, uuid=randomUUID, env=process.env,
  logger=console, isDraining=()=>false
}={}) {
  const nsp=io.of('/late-answer');
  const clock=createLegacyRoomClock({schedule,cancel});
  const rooms=clock.map(), members=new Map();
  const voice=voiceConfig(env);
  const fail=(ack,error)=>ack({ok:false,error});
  const find=(room,id)=>room.players.find(p=>p.id===id&&!p.left);
  const current=socket=>{
    const room=members.get(socket.data.account.id);
    return room && find(room,socket.data.account.id)?.socketId===socket.id ? room : null;
  };
  function code() {
    for(let i=0;i<64;i++){
      const value=Array.from({length:5},()=>ALPHABET[rng(ALPHABET.length)]).join('');
      if(!rooms.has(value))return value;
    }
    return null;
  }
  function broadcast(room,t=now()) {
    for(const player of room.players)if(player.online&&!player.left)
      nsp.sockets.get(player.socketId)?.emit('late:state',game.snapshot(room,player.id,t));
  }
  function reconcilePause(room,t) {
    if(!['prepare','intro','answer'].includes(room.phase)){room.pausedRemaining=null;return;}
    const player=find(room,room.order[room.turn]),reader=game.reader(room);
    const ready=player?.online&&reader?.online;
    if(!ready&&room.deadline!==null){room.pausedRemaining=Math.max(1,room.deadline-t);room.deadline=null;}
    if(ready&&room.pausedRemaining!=null){room.deadline=t+room.pausedRemaining;room.pausedRemaining=null;}
  }
  function persist(room,t) {
    if(room.phase!=='final'||room.persisted||room.saving||room.retryAt>t)return;
    room.saving=true;
    room.finalRows??=game.rows(room);
    const result=room.finalRows;
    Promise.resolve().then(()=>accounts.recordGameResults('late_answer',room.matchId,result,null,true)).then(()=>{
      room.persisted=true;
      room.savingError=false;
      for(const row of result)if(row.result.complete){
        const player=find(room,row.accountId);
        nsp.sockets.get(player?.socketId)?.emit('late:recorded',{matchId:room.matchId});
      }
    }).catch(e=>{
      room.retryAt=now()+5000;
      room.savingError=true;
      logger.error('Late Answer match recording:',e.code||e.message);
    }).finally(()=>{room.saving=false;broadcast(room);});
  }
  function remove(room,id,t,reason) {
    const player=find(room,id);
    if(!player)return;
    const socket=nsp.sockets.get(player.socketId);
    members.delete(id);
    if(room.phase==='final')room.finalRows??=game.rows(room);
    game.removePlayer(room,id,t);
    reconcilePause(room,t);
    socket?.emit('late:left',{reason});
    broadcast(room,t);
    persist(room,t);
    if(!room.players.some(p=>!p.left)&&(!room.matchId||room.persisted))rooms.delete(room.code);
  }
  function reserve(room,player,t) {
    player.online=false;
    player.socketId=null;
    player.microphone=false;
    player.until=t+game.RESUME_MS;
    reconcilePause(room,t);
    broadcast(room,t);
  }
  function sweep() {
    const t=now();
    for(const room of rooms.values()){
      if((room.phase==='lobby'||room.phase==='turn_ready'||(room.phase==='final'&&room.persisted))&&t-room.touched>IDLE_MS){
        for(const p of [...room.players])remove(room,p.id,t,'Oda hareketsizlik nedeniyle kapandı.');
        continue;
      }
      for(const p of [...room.players])if(!p.left&&!p.online&&p.until<=t)
        remove(room,p.id,t,'Yeniden bağlanma süresi doldu.');
      if(game.advance(room,t)){reconcilePause(room,t);broadcast(room,t);}
      persist(room,t);
      if(room.persisted&&!room.players.some(p=>!p.left))rooms.delete(room.code);
    }
  }
  clock.configure(sweep,200);
  nsp.use(async(socket,next)=>{
    try{socket.data.account=await accounts.socketAccount(socket);socket.data.session=accounts.sessionToken({get:k=>socket.request.headers[k.toLowerCase()]});next();}
    catch{next(new Error('Bu oyun için KEKIP hesabına giriş yap.'));}
  });
  nsp.on('connection',socket=>{
    const who=socket.data.account, rates=new Map();
    const makePlayer=()=>({id:who.id,username:who.username,socketId:socket.id,online:true,ready:false,
      microphone:false,until:null,session:socket.data.session});
    function bind(event,keys,handler,{roomOnly=false,signal=false}={}){
      socket.on('late:'+event,(data,ack)=>{
        if(typeof ack!=='function')return;
        if(isDraining())return fail(ack,'Sunucu yeniden başlatılıyor.');
        const t=now(),room=current(socket);
        const description=signal&&data?.kind==='description';
        const limitKey=signal?(description?'voice-description':'voice-candidate'):event;
        if(!budget(rates,limitKey,signal?(description?18:80):12,t)||
           (room&&!budget(room.rates,signal?limitKey:'events',signal?(description?145:420):80,t)))
          return fail(ack,'Çok hızlı işlem yaptın. Biraz bekle.');
        if(!payload(data,keys))return fail(ack,'Geçersiz istek.');
        if(roomOnly&&!room)return fail(ack,'Önce bir odaya katıl.');
        if(room){room.touched=t;if(game.advance(room,t)){reconcilePause(room,t);broadcast(room,t);persist(room,t);}}
        handler(data,ack,room,t);
      });
    }
    bind('list',[],(_,ack)=>ack({ok:true,rooms:[...rooms.values()].filter(r=>r.phase==='lobby'&&
      r.settings.visibility==='public'&&r.players.length<game.MAX_PLAYERS)
      .slice(0,50).map(r=>({code:r.code,host:find(r,r.host)?.username,players:r.players.length,settings:r.settings}))}));
    function resumeSeat(room,p,ack,t){if(!p)return fail(ack,'Oda oturumu bulunamadı.');if(p.online&&p.socketId!==socket.id)return fail(ack,'Bu oda başka sekmede açık.');if(!p.online&&p.until<=t){remove(room,who.id,t,'Yeniden bağlanma süresi doldu.');return fail(ack,'Oda koruma süresi doldu.');}if(p.socketId!==socket.id)Object.assign(p,makePlayer(),{ready:p.ready});room.touched=t;reconcilePause(room,t);ack({ok:true,code:room.code,voice});broadcast(room,t);}
    function canSwitch(room){return room?.phase==='lobby'&&!find(room,who.id)?.online;}
    bind('create',['questions','seconds','visibility'],(data,ack,_,t)=>{
      const settings=game.validateSettings(data);
      if(!settings)return fail(ack,'Oda ayarları geçersiz.');
      const prior=members.get(who.id);if(prior&&!canSwitch(prior))return fail(ack,'Bu hesap zaten bir Gecikmeli Cevap odasında.');
      const key=rooms.size<MAX_ROOMS?code():null;
      if(!key)return fail(ack,'Şu anda yeni oda açılamıyor.');
      if(prior)remove(prior,who.id,t,'Odadan ayrıldın.');
      const room=game.createRoom(key,makePlayer(),settings);
      Object.assign(room,{rates:new Map(),touched:t,chatId:uuid(),retryAt:0,kicked:new Set()});
      rooms.set(key,room);members.set(who.id,room);
      ack({ok:true,code:key,voice});broadcast(room,t);
    });
    bind('join',['code'],(data,ack,_,t)=>{
      if(typeof data.code!=='string'||!CODE.test(data.code))return fail(ack,'Oda kodu geçersiz.');
      const prior=members.get(who.id),room=rooms.get(data.code);
      if(room&&room===prior)return resumeSeat(room,find(room,who.id),ack,t);
      if(prior&&!canSwitch(prior))return fail(ack,'Bu hesap zaten bir Gecikmeli Cevap odasında.');
      if(!room||room.party||room.phase!=='lobby'||room.players.length>=game.MAX_PLAYERS||room.kicked.has(who.id))
        return fail(ack,'Odaya katılınamıyor. Oda kapanmış, başlamış veya dolu olabilir.');
      if(prior)remove(prior,who.id,t,'Odadan ayrıldın.');
      room.players.push(makePlayer());room.touched=t;members.set(who.id,room);
      ack({ok:true,code:room.code,voice});broadcast(room,t);
    });
    bind('resume',['code'],(data,ack,_,t)=>{
      const room=members.get(who.id);
      if(typeof data.code!=='string'||room?.code!==data.code)return fail(ack,'Oda oturumu bulunamadı.');
      const p=find(room,who.id);
      return resumeSeat(room,p,ack,t);
    });
    bind('sync',[],(_,ack,room,t)=>ack({ok:true,state:game.snapshot(room,who.id,t)}),{roomOnly:true});
    bind('leave',[],(_,ack,room,t)=>{const prior=room||members.get(who.id),p=prior&&find(prior,who.id);if(!p||p.online&&p.socketId!==socket.id)return fail(ack,'Bu sekmede açık oda yok.');ack({ok:true});remove(prior,who.id,t,'Odadan ayrıldın.');});
    bind('settings',['questions','seconds','visibility'],(data,ack,room,t)=>{
      const settings=game.validateSettings(data);
      if(!settings||room.phase!=='lobby'||room.host!==who.id||(room.party&&settings.visibility!=='private'))return fail(ack,'Oda ayarları değiştirilemedi.');
      room.settings=settings;ack({ok:true});broadcast(room,t);
    },{roomOnly:true});
    bind('ready',['ready'],(data,ack,room,t)=>{
      if(room.phase!=='lobby'||typeof data.ready!=='boolean')return fail(ack,'Hazır durumu geçersiz.');
      find(room,who.id).ready=data.ready;ack({ok:true});broadcast(room,t);
    },{roomOnly:true});
    bind('start',[],(_,ack,room,t)=>{
      if(room.host!==who.id||!game.canStart(room))
        return fail(ack,'Başlamak için en az 2 oyuncu hazır olmalı.');
      game.start(room,t,uuid(),rng);
      ack({ok:true});broadcast(room,t);
    },{roomOnly:true});
    bind('turn-ready',['sequence'],(data,ack,room,t)=>{
      if(!game.readyTurn(room,who.id,data.sequence,t))return fail(ack,'Hazırım düğmesini yalnızca sıradaki yarışmacı kullanabilir.');
      reconcilePause(room,t);ack({ok:true});broadcast(room,t);
    },{roomOnly:true});
    bind('vote',['correct','sequence'],(data,ack,room,t)=>{
      if(!game.vote(room,who.id,data,t))return fail(ack,'Bu işlemi yalnızca soruyu okuyan oyuncu, süre dolmadan yapabilir.');
      reconcilePause(room,t);ack({ok:true});broadcast(room,t);
    },{roomOnly:true});
    bind('microphone',['enabled'],(data,ack,room,t)=>{
      if(typeof data.enabled!=='boolean')return fail(ack,'Mikrofon durumu geçersiz.');
      find(room,who.id).microphone=data.enabled;ack({ok:true});broadcast(room,t);
    },{roomOnly:true});
    bind('kick',['username'],(data,ack,room,t)=>{
      const target=room.players.find(p=>!p.left&&p.username===data.username);
      if(room.host!==who.id||!target||target.id===who.id)return fail(ack,'Oyuncu çıkarılamadı.');
      room.kicked.add(target.id);ack({ok:true});remove(room,target.id,t,'Oda sahibi seni odadan çıkardı.');
    },{roomOnly:true});
    bind('rematch',[],(_,ack,room,t)=>{
      if(room.host!==who.id||room.phase!=='final'||!room.persisted)return fail(ack,'Maç kaydı tamamlanınca yeniden oynayabilirsin.');
      const players=room.players.filter(p=>!p.left);
      const recentQuestions=[...(room.recentQuestions||[]),...room.deck.slice(0,room.cursor).map(q=>q.question)].slice(-120);
      Object.assign(room,game.createRoom(room.code,players[0],room.settings),{players,host:who.id,recentQuestions,
        finalRows:null,pausedRemaining:null,retryAt:0,savingError:false});
      for(const player of players)player.ready=false;
      ack({ok:true});broadcast(room,t);
    },{roomOnly:true});
    bind('signal',['to','kind','description','candidate'],(data,ack,room)=>{
      const message=signalPayload(data);
      const target=room.players.find(p=>p.online&&!p.left&&p.username===data.to&&p.id!==who.id);
      if(!message||!target)return fail(ack,'Ses bağlantısı isteği geçersiz.');
      nsp.sockets.get(target.socketId)?.emit('late:signal',{from:who.username,...message});ack({ok:true});
    },{roomOnly:true,signal:true});
    socket.on('disconnect',()=>{
      const room=current(socket);
      if(room){const t=now();game.advance(room,t);reserve(room,find(room,who.id),t);persist(room,t);}
    });
  });

  return {
    publicRooms(accountId){
      return [...rooms.values()].reverse().filter(room=>{
        const host=find(room,room.host);
        return !room.party&&room.phase==='lobby'&&room.settings.visibility==='public'&&
          room.players.length<game.MAX_PLAYERS&&host?.online&&
          !room.players.some(player=>player.id===accountId)&&!room.kicked.has(accountId);
      }).slice(0,50).map(room=>({
        code:room.code,game:'late_answer',host:find(room,room.host).username,
        players:room.players.length,capacity:game.MAX_PLAYERS
      }));
    },
    checkpoint(){
      return [...rooms.values()].map(room=>{
        const {rates,saving,kicked,turnStart,players,...state}=room;
        return {...state,kicked:[...kicked],
          turnStart:turnStart?[...turnStart]:null,players:players.map(({session,socketId,online,microphone,...player})=>player)};
      });
    },
    restoreCheckpoint(entries,capturedAt){
      if(!Array.isArray(entries)||!Number.isFinite(capturedAt))return;
      const t=now();
      for(const saved of entries.slice(0,MAX_ROOMS)){
        if(!saved||!CODE.test(saved.code)||!Array.isArray(saved.players)||!saved.players.length||
           saved.players.length>game.MAX_PLAYERS||rooms.has(saved.code)||saved.players.some(p=>!p?.id||(!p.left&&members.has(p.id))))continue;
        const {votes,usedQuestions,kicked,turnStart,players,...state}=saved;
        const room={...state,kicked:new Set(kicked||[]),
          turnStart:turnStart?new Map(turnStart):null,rates:new Map(),saving:false,retryAt:0,touched:t,
          players:players.map(p=>({...p,online:false,microphone:false,socketId:null,session:null,until:t+game.RESUME_MS}))};
        game.migrateCheckpoint(room,rng);
        if(Number.isFinite(room.deadline))room.deadline=t+Math.max(1,room.deadline-capturedAt);
        reconcilePause(room,t);
        rooms.set(room.code,room);
        for(const p of room.players)if(!p.left)members.set(p.id,room);
        persist(room,t);
      }
    },
    reserveParty(accounts){
      sweep();
      const error=message=>{throw Object.assign(new Error(message),{status:409});};
      if(accounts.length<game.MIN_PLAYERS||accounts.length>game.MAX_PLAYERS||accounts.some(a=>members.has(a.id)))
        error('En az bir parti üyesi başka bir Gecikmeli Cevap odasında.');
      const key=rooms.size<MAX_ROOMS?code():null;
      if(!key)error('Şu anda yeni oda açılamıyor.');
      const t=now(), players=accounts.map(a=>({id:a.id,username:a.username,socketId:null,
        online:false,ready:false,microphone:false,until:t+game.RESUME_MS,session:null}));
      const room=game.createRoom(key,players[0],game.DEFAULT_SETTINGS);
      room.players=players;
      Object.assign(room,{party:true,rates:new Map(),touched:t,chatId:uuid(),retryAt:0,kicked:new Set()});
      rooms.set(key,room);
      for(const a of accounts)members.set(a.id,room);
      return '/late-answer.html?partyRoom='+key;
    },
    inviteOpen(code,sender,recipient){
      const room=rooms.get(code);
      return Boolean(room?.phase==='lobby'&&!room.party&&room.players.length<game.MAX_PLAYERS&&find(room,sender)?.online&&
        !find(room,recipient)&&!room.kicked.has(recipient)&&!members.has(recipient));
    },
    motionRoom(id){const r=members.get(id);return r&&rooms.get(r.code)===r&&require('./public/party-lab/game-motion-policy-683').phaseAllowed('late_answer',r.phase)&&find(r,id)?.online?r.code:null;},
    // Public phase metadata only; no question decks or answer keys.
    motionBroadcast(id){
      const r=members.get(id);
      if(!r||rooms.get(r.code)!==r||!find(r,id)?.online||!['lobby','turn_ready','summary'].includes(r.phase))return null;
      const t=now(),s=game.snapshot(r,id,t);
      return {phase:s.phase,turn:s.turn,turns:s.turns,sequence:s.sequence,contestant:s.contestant,reader:s.reader,
        remaining:Number.isFinite(s.deadline)?Math.max(0,Math.ceil((s.deadline-t)/1000)):null,
        correct:s.phase==='summary'&&s.last?.kind==='turn'?s.last.correct:null,cancelled:s.phase==='summary'&&s.last?.kind==='cancelled'};
    },
    chatRoom(code,id){
      const room=rooms.get(code);
      return room&&find(room,id)?.online?room.chatId:null;
    },
    disconnectAccount(id){
      const room=members.get(id);
      if(room)remove(room,id,now(),'Hesap erişimi kapatıldı.');
      for(const socket of [...nsp.sockets.values()])if(socket.data.account?.id===id)socket.disconnect(true);
    },
    disconnectSession(token){
      if(!token)return;
      for(const [id,room] of [...members]){
        const p=find(room,id);
        if(p?.session!==token)continue;
        remove(room,id,now(),'Oturum sona erdi.');
      }
      for(const socket of [...nsp.sockets.values()])if(socket.data.session===token)socket.disconnect(true);
    },
    close(){clock.close();}
  };
}

module.exports = {attachLateAnswer,signalPayload,voiceConfig};

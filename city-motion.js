'use strict';
const {compactPlayers}=require('./public/party-lab/city-motion-client');
const {createCityRooms,VERSION}=require('./city-motion-core');
const {performance}=require('node:perf_hooks');
const {normalizeStyle}=require('./public/party-lab/city-speech');
const {clock}=require('./public/party-lab/motion-smooth-693');
function attachCityMotion(io,accounts,parties,{isDraining=()=>false,publicCity=false,cityAccessEnabled=false,moderation=null,readAppearance=async a=>require('./wardrobe').readSaved(await accounts.database(),a.id),readLook22=async(a,ch)=>(await require('./avatar22-wardrobe').read(await accounts.database(),a.id,ch)).active,readLook3d=async(a,ch)=>{const data=await require('./home-wardrobe').read(await accounts.database(),a,ch);return data.saved?data.look:null;},readChatStyle=async a=>{const db=await accounts.database();const q=await db.query("SELECT item_id FROM kekip_cosmetic_equipped WHERE account_id=$1 AND slot='chat'",[a.id]);return q.rows[0]?.item_id;},now=()=>performance.now(),schedule=setInterval,unschedule=clearInterval}={}){
 const ns=io.of('/city-motion');
 // Browser background timers may be throttled for a minute; keep the party slot
 // while stopping stale movement after 1.5s in the authoritative simulation.
 const rooms=createCityRooms({now,sessionIdleMs:120000,maxPlayers:publicCity?24:8,roomFor:(id,scope)=>{if(scope==='public'&&publicCity)return 'city:public';const party=parties.motionRoom(id);return party?'party:'+party:null;} ,keepAlive:(id,key)=>{if(key==='city:public')return;const party=parties.motionRoom(id);if(party&&key==='party:'+party)parties.motionRoom(id,true);}});
 const islands=require('./city-islands').create({rooms,database:()=>accounts.database(),cityAccessEnabled});
 const residents=require('./city-residents');
 const world=publicCity&&residents.config.max?residents.create():null;
 const social=world&&require('./city-resident-chat').chat(world,rooms,accounts,now);
 const outfits=residents.cast.map(({id,name,look3d,alternate,character})=>({id,name,look3d,character,look3dRevision:2,
  ...(process.env.NODE_ENV==='development'&&process.env.CITY_NPC_DEBUG==='1'?{alternate}:{})}));
 const epoch=now();
 const sessions=new WeakMap(),resumes=new Map();
 const resumeTTL=60000,resumeLimit=64;
 function clearResumes(predicate){for(const [id,r] of resumes)if(predicate(r,id))resumes.delete(id);}
 function remember(session,id){const p=rooms.detach(id);if(!p)return;resumes.delete(session.account);resumes.set(session.account,{p,token:session.token,expires:now()+resumeTTL});while(resumes.size>resumeLimit)resumes.delete(resumes.keys().next().value);}
 ns.use(async(s,next)=>{
  try{
   if(isDraining())throw Error();
   const a=await accounts.socketAccount(s);if(!a?.onboarded||(!publicCity&&!parties.motionRoom(a.id)))throw Error();
   const token=accounts.sessionToken({get:k=>s.request.headers[k.toLowerCase()]});if(!token)throw Error();
   const appearance=await readAppearance(a);
   const character=appearance?.character==='golge'?'golge':'gece';
   let look22={};try{look22=await readLook22(a,character);}catch{/* Preview storage must not prevent legacy city access. */}
   let look3d=null;try{look3d=await readLook3d(a,character);}catch{/* Optional 3D wardrobe must not block city access. */}
   let chatStyle='default';try{chatStyle=normalizeStyle(await readChatStyle(a));}catch{/* Speech remains available with the default theme. */}
   if(isDraining()||(!publicCity&&!parties.motionRoom(a.id)))throw Error();
   sessions.set(s,{account:a.id,accountRecord:a,name:a.username,token,character,look22,look3d,chatStyle,joined:false,scope:null,scene:null,lastSnapshot:-Infinity,lastRoster:null,wasActive:false,lastMotion:null});
   next();
  }catch{next(Error(publicCity?'Şehre katılmak için KEKIP hesabına giriş yap.':'Şehre katılmak için giriş yap ve bir KEKIP partisine katıl.'));}
 });
 const fail=(ack,error)=>{if(typeof ack==='function')ack({ok:false,error});};
 ns.on('connection',s=>{
  const session=sessions.get(s);if(!session){s.disconnect();return;}
  islands.bind(s,session);
  s.on('city:suspend',()=>{if(cityAccessEnabled&&session.joined&&rooms.islandMember(s.id)?.visit){remember(session,s.id);session.joined=false;islands.departed(session.account);}});
  s.on('city:join',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(isDraining())return fail(ack,'Sunucu yeniden başlatılıyor.');
   if(request?.version!==VERSION)return fail(ack,'Şehir sürümü güncel değil.');
   if(session.joined)return fail(ack,'Zaten şehirde bağlısın.');
   try{const scope=publicCity&&request.scope!=='party'?'public':'party';const saved=resumes.get(session.account);const resume=saved?.token===session.token&&saved.expires>now()?saved.p:null;const state=rooms.join(s.id,session.account,session.name,session.character,session.look22,{scope,resume:resume?.visit?null:resume,look3d:session.look3d});resumes.delete(session.account);session.compact=request.compact===1;session.joined=true;session.scope=scope;session.scene=state.scene;session.lastSnapshot=-Infinity;session.lastRoster=null;session.wasActive=false;session.lastMotion=null;ack({ok:true,state});
   if(world&&scope==='public'){session.residentStamp=null;s.emit('city:outfits',outfits)}
   if(cityAccessEnabled&&resume?.visit&&scope==='public')void islands.handle(s.id,{op:'go',id:resume.visit.id},resume).catch(()=>{});
   }
   catch(e){fail(ack,e.message);}
  });
  s.on('city:character',async(request,ack)=>{
   if(typeof ack!=='function')return;
   const ch=request?.character;
   if(!session.joined||isDraining()||!['gece','golge'].includes(ch))return fail(ack,'Karakter geçişi şu anda kullanılamıyor.');
   if(session.characterChange||now()-(session.lastCharacterChange??-Infinity)<500)return fail(ack,'Karakter geçişi bekleniyor.');
   session.characterChange=true;session.lastCharacterChange=now();
   try{
    const [look22,look3d]=await Promise.all([readLook22(session.accountRecord,ch),readLook3d(session.accountRecord,ch)]);
    if(!session.joined||isDraining()||!rooms.switchCharacter(s.id,ch,look22,look3d))return fail(ack,'Önce mevcut etkileşimi tamamla.');
    session.character=ch;session.look22=look22;session.look3d=look3d;
    const state=rooms.view(s.id);if(!state)return fail(ack,'Şehir bağlantısı yok.');
    ack({ok:true,state});s.emit('city:state',state);
   }catch(error){fail(ack,'Karakter görünümü yüklenemedi. Tekrar dene.');}
   finally{session.characterChange=false;}
  });
  s.on('city:input',input=>{if(session.joined&&!isDraining())rooms.input(s.id,input);});
  s.on('city:jump',(request,ack)=>{
   if(!session.joined||isDraining()||!rooms.jump(s.id,request?.variant))return fail(ack,'Zıplama şu anda kullanılamıyor.');
   if(typeof ack==='function')ack({ok:true});
  });
  s.on('city:emote',(request,ack)=>{
   if(!session.joined||isDraining()||!rooms.emote(s.id,request?.kind,request?.visualYaw))return fail(ack,'Hareket şu anda kullanılamıyor.');
   if(typeof ack==='function')ack({ok:true});
  });
  s.on('city:resident',(req,ack)=>{
   if(typeof ack!=='function')return;
   if(!social||!session.joined||session.scope!=='public'||isDraining())return ack(false);
   social.action(s,session,req,ack);
  });
  s.on('city:chat',async(request,ack)=>{
   if(!session.joined||isDraining())return fail(ack,'Şehir bağlantısı yok.');
   const kind=request?.kind,t=now(),channel=request?.channel??'nearby';
   if(!['nearby','general','private'].includes(channel)||(kind==='typing'&&channel!=='nearby'))return fail(ack,'Geçersiz sohbet kanalı.');
   if(kind!=='message'&&kind!=='typing')return fail(ack,'Geçersiz mesaj.');
   let text='';
   if(kind==='message'){
    if(typeof request.text!=='string'||request.text.length>640)return fail(ack,'Mesaj en fazla 160 karakter olabilir.');
    text=request.text.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').replace(/\s+/g,' ').trim();
    if(!text||Array.from(text).length>160)return fail(ack,'Mesaj en fazla 160 karakter olabilir.');
    if(t-(session.lastChat??-Infinity)<800)return fail(ack,'Biraz daha yavaş mesaj gönder.');
   }else if(t-(session.lastTyping??-Infinity)<1000)return fail(ack,'Yazıyor bildirimi bekliyor.');
   if(moderation){
    const attempt=kind==='message'?'lastChatAttempt':'lastTypingAttempt';
    if(t-(session[attempt]??-Infinity)<(kind==='message'?800:1000))return fail(ack,'Biraz daha yavaş mesaj gönder.');
    session[attempt]=t;
    if(!session.chatCheck){const check=moderation.muted(session.account);session.chatCheck=check;check.finally(()=>{if(session.chatCheck===check)session.chatCheck=null;}).catch(()=>{});}
    try{if(await session.chatCheck)return fail(ack,'City sohbet gönderme yetkin geçici olarak kapatıldı.');}
    catch{return fail(ack,'Sohbet yetkisi doğrulanamadı. Tekrar dene.');}
    if(!session.joined||isDraining())return fail(ack,'Şehir bağlantısı yok.');
   }
   const audience=rooms.chatAudience(s.id,8,channel,request.target);
   if(!audience)return fail(ack,channel==='private'?'Oyuncu artık çevrimiçi değil.':'Şehir bağlantısı yok.');
   if(kind==='message')session.lastChat=now();else session.lastTyping=now();
   const isAdmin=kind==='message'&&accounts.adminAccessStatus?.({username:session.name})?.isAdmin===true;
   const event={kind,text,channel,...(isAdmin?{admin:true}:{}),...(kind==='message'&&channel==='nearby'?{style:session.chatStyle}:{}),sender:audience.sender,senderName:audience.senderName,scene:audience.scene,target:audience.target,targetName:audience.targetName};
   const recipients=audience.recipients.filter(id=>sessions.get(ns.sockets.get(id))?.joined);const messageId=moderation?.record(event,session,recipients);if(messageId)event.messageId=messageId;
   for(const id of recipients){ns.sockets.get(id)?.emit('city:chat',event);}
   if(social&&session.scope==='public'&&channel==='nearby'&&kind==='message')void social.send(s,session,text).catch(()=>{});
   if(typeof ack==='function')ack({ok:true});
  });
  s.on('city:seat',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(!session.joined||isDraining()||!rooms.seat(s.id,request?.id))return fail(ack,'Oturma alanına yaklaş veya boş bir yer seç.');
   const state=rooms.view(s.id);ack({ok:true,state});s.emit('city:state',state);
  });
  s.on('city:shop',(request,ack)=>{
   if(typeof ack!=='function')return;
   if(!session.joined||isDraining()||!rooms.shop(s.id,request?.action))return fail(ack,'Mağaza kapısına yaklaş.');
   const state=rooms.view(s.id);session.scene=state.scene;ack({ok:true,state});s.emit('city:state',state);
  });
  s.on('city:leave',()=>{if(!session.joined)return;rooms.leave(s.id);session.joined=false;session.scene=null;resumes.delete(session.account);islands.departed(session.account);});
  s.on('disconnect',reason=>{if(session.joined&&!isDraining()&&['transport close','transport error','ping timeout'].includes(reason))remember(session,s.id);else rooms.leave(s.id);session.joined=false;islands.departed(session.account);});
 });
 let last=now(),lastAudit=last;
 function tick(){
  const t=now();clearResumes(r=>r.expires<=t);for(const dt of clock(t-last))rooms.tick(dt);last=t;
  if(t-lastAudit>=5000){lastAudit=t;void islands.audit().catch(()=>{});}
  const hour=(8+(t-epoch)/30000)%24;
  if(world&&rooms.size)world.step(t,rooms.islandMembers().filter(p=>p.scope==='public'),hour);
  const residentFrame=new Map(),frameCache=new Map(),sceneMeta=new Map();
  for(const s of ns.sockets.values()){
   const session=sessions.get(s);if(!session?.joined)continue;
   const state=rooms.view(s.id,frameCache);
   if(!state||isDraining()){
    rooms.leave(s.id);session.joined=false;session.scene=null;s.emit('city:ended',{message:'Şehir oturumu sona erdi.'});continue;
   }
   if(world&&session.scope==='public'){
    const p=rooms.islandMember(s.id);
    if(session.target&&session.until>t&&!residents.near(world.all.find(n=>n.id===session.target),p)){
     session.until=0;session.group=false;session.ticket={};
    }
    if(session.residentStamp==null||t-session.residentStamp>=residents.config.step||session.scene!==state.scene){
     session.residentStamp=t;
     if(['city','cafe-interior'].includes(state.scene))s.volatile.emit('city:residents',{scene:state.scene,self:s.id,hour,players:world.snapshot(p,t,residentFrame)});
    }
   }
   // Every snapshot is complete. Region changes are reliable, motion frames may be dropped.
   const changed=session.scene!==state.scene;session.scene=state.scene;
   let meta=sceneMeta.get(state.players);if(!meta){meta={roster:JSON.stringify(state.players.map(p=>[p.id,p.name,p.character,p.lookRevision,p.look3dRevision])),active:state.players.some(p=>p.mode!=='idle'||p.fishing||p.emote||p.jump),motion:JSON.stringify(state.players.map(p=>[p.id,p.mode,p.fishing?.phase||null,p.emote?.kind||null,p.jump?.id||null,p.seat?.id||null,p.mode==='idle'?p.yaw:null]))};sceneMeta.set(state.players,meta);}
   const {roster,active,motion}=meta,rosterChanged=roster!==session.lastRoster,motionChanged=motion!==session.lastMotion;
   const stopped=session.wasActive&&!active;
   // Full snapshots stay compatible. Idle scenes need only 5 Hz; moving
   // or fishing players retain the original 20 Hz. Membership is reliable.
   if(!changed&&!rosterChanged&&!motionChanged&&!stopped&&!active&&t-session.lastSnapshot<200)continue;
   session.lastSnapshot=t;session.lastRoster=roster;session.wasActive=active;session.lastMotion=motion;
   // Individual walk/run/idle transitions must arrive even while another player is moving.
   const reliable=changed||rosterChanged||motionChanged||stopped;
   if(session.compact&&!reliable&&t-session.fullAt<2000){
    meta.poses??=compactPlayers(state.players);
    const {players,...header}=state;
    s.volatile.emit('city:state',{...header,poses:meta.poses});
   }else{
    session.fullAt=t;
    (reliable?s:s.volatile).emit('city:state',state);
   }
  }
 }
 const timer=schedule(tick,50);timer?.unref?.();
 function disconnectWhere(predicate){for(const s of [...ns.sockets.values()]){const session=sessions.get(s);if(session&&predicate(session)){rooms.leave(s.id);session.joined=false;s.disconnect(false);}}}
 function updateLook(account,ch,selection){
  for(const s of ns.sockets.values()){const session=sessions.get(s);if(session?.account===account&&session.character===ch)session.look22=selection;}
  return rooms.updateLook(account,ch,selection);
 }
 function updateLook3d(account,ch,look){
  for(const s of ns.sockets.values()){const session=sessions.get(s);if(session?.account===account&&session.character===ch)session.look3d=look;}
  return rooms.updateLook3d(account,ch,look);
 }
 function fishingPosition(account,token){
  const p=rooms.fishingPosition(account);if(!p)return null;
  const socket=ns.sockets.get(p.id),session=socket&&sessions.get(socket);
  if(!session?.joined||session.token!==token)return {denied:true};
  return p;
 }
 function beginFishing(account,token,id,target,rod,ttl){const p=fishingPosition(account,token);return !!p&&!p.denied&&rooms.beginFishing(account,id,target,rod,ttl);}
 function updateFishing(account,token,id,phase,ttl,rod,fish){const p=fishingPosition(account,token);return !!p&&!p.denied&&rooms.updateFishing(account,id,phase,ttl,rod,fish);}
 function updateChatStyle(account,id){for(const s of ns.sockets.values()){const session=sessions.get(s);if(session?.account===account)session.chatStyle=normalizeStyle(id);}}
 function moderationPlayers(){const result=[];for(const s of ns.sockets.values()){const session=sessions.get(s);if(session?.joined&&session.scope==='public'&&rooms.view(s.id))result.push({username:session.name,character:session.character,scene:session.scene});}return result.sort((a,b)=>a.username.localeCompare(b.username));}
 function moderationRemove(messageId,recipients){for(const id of recipients){const s=ns.sockets.get(id);if(sessions.get(s)?.joined)s.emit('city:chat-remove',{messageId});}}
 function moderationKick(account){let found=false;for(const s of [...ns.sockets.values()]){const session=sessions.get(s);if(session?.joined&&session.scope==='public'&&session.account===account){found=true;rooms.leave(s.id);session.joined=false;session.scene=null;resumes.delete(account);s.emit('city:ended',{message:'Yönetici tarafından şehir oturumun sonlandırıldı.'});s.disconnect(false);}}return found;}
 function moderationNotice(notice,account=null){if(!['announcement','warning'].includes(notice?.kind)||typeof notice.text!=='string'||!notice.text||Array.from(notice.text).length>240||(notice.kind==='warning'&&!account)||(notice.kind==='announcement'&&account!==null))return 0;let delivered=0;for(const s of ns.sockets.values()){const session=sessions.get(s);if(!session?.joined||session.scope!=='public'||(account!==null&&session.account!==account)||!rooms.view(s.id))continue;s.emit('city:admin-notice',{kind:notice.kind,text:notice.text});delivered++;}return delivered;}
 return {moderationNotice,moderationPlayers,moderationRemove,moderationKick,updateLook,updateLook3d,updateChatStyle,fishingPosition,beginFishing,updateFishing,disconnectAccount:id=>{clearResumes((_r,key)=>key===id);disconnectWhere(s=>s.account===id);},disconnectSession:token=>{if(token){clearResumes(r=>r.token===token);disconnectWhere(s=>s.token===token);}},close(){unschedule(timer);resumes.clear();disconnectWhere(()=>true);},get size(){return rooms.size;}};
}
module.exports={attachCityMotion};

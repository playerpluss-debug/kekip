'use strict';
const {createRooms}=require('./party-motion-core');
const {clock}=require('./public/party-lab/motion-smooth-693');
const Wire806=require('./public/party-lab/motion-wire-806');const {performance}=require('node:perf_hooks');
const E=require('./public/party-lab/party-engine-600.js'),M=require('./public/party-lab/party-map-610.js'),G=require('./public/party-lab/party-game-650.js');
function attach(io,accounts,parties,{namespace='/party-motion',mapId='plaza',maxPlayers=8,isDraining=()=>false,readAppearance=async a=>require('./wardrobe').readSaved(await accounts.database(),a.id)}={}){
 const ns=io.of(namespace),rooms=createRooms(E,M,{mapId,maxPlayers,roomFor:id=>parties.motionRoom(id),keepAlive:(id,key)=>{if(parties.motionRoom(id)===key)parties.motionRoom(id,true);}});
 function withScoreboard(s,view){if(['late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery'].includes(mapId)&&typeof parties.motionBroadcast==='function')return {...view,broadcast:parties.motionBroadcast(s.data.motionAccount.id)};if(mapId!=='arena_championship'||typeof parties.motionScoreboard!=='function')return view;return {...view,scoreboard:parties.motionScoreboard(s.data.motionAccount.id)};}
 ns.use(async(s,next)=>{try{if(isDraining())throw Error();const a=await accounts.socketAccount(s);if(!a?.onboarded)throw Error();const appearance=await readAppearance(a);s.data.motionAccount=a;s.data.motionSession=accounts.sessionToken({get:k=>s.request.headers[k.toLowerCase()]});s.data.motionLook=G.appearance(appearance)?.look||null;next();}catch{next(Error('KEKIP hesabına giriş yap ve karakterini seç.'));}});
 const wireBySocket=new WeakMap(),cosmetics808=new WeakMap(),compatPlayers808=[new WeakMap(),new WeakMap(),new WeakMap()];
 function compatibleView808(s,view){const version=cosmetics808.get(s)||0;if(version===8084)return view;const cache=compatPlayers808[version===8082?2:version===808?1:0];let players=cache.get(view.players);if(!players){players=view.players.map(p=>{if(!p.look)return p;const dropHair=p.look.character==='golge'&&['golge_hair_original','golge_hair_short'].includes(p.look.selection?.av_hair)&&Object.hasOwn(p.look,'hairColor');if(!Object.hasOwn(p.look,'eyeColor')&&!dropHair)return p;const {character,eyeColor,selection}=p.look,oldGece=character==='gece'&&['purple','blue','green','gold'].includes(eyeColor),oldGolge=character==='golge'&&version===808&&['sharp','round','almond','relaxed','sleepy','cheerful'].some(k=>selection?.av_eye==='golge_eyes_'+k);const look={...p.look};if(!(version===8082||oldGece||oldGolge))delete look.eyeColor;if(dropHair)delete look.hairColor;return {...p,look};});cache.set(view.players,players);}return {...view,players};}
 let tickMs=null,tickIntervalMs=null;
 ns.on('connection',s=>{
   let lastProbe=-Infinity,lastResync=-Infinity;
   s.on('motion:resync',()=>{const wire=wireBySocket.get(s),now=performance.now();if(!wire||!s.data.motionJoined||now-lastResync<500)return;lastResync=now;wire.forceFull();});
   s.on('motion:probe',ack=>{
     if(typeof ack!=='function'||!s.data.motionJoined)return;
     const now=performance.now();
     if(now-lastProbe<3000)return;
     lastProbe=now;
     ack({tickMs,tickIntervalMs});
   });
   s.on('motion:join',(b,ack)=>{if(typeof ack!=='function')return;try{if(isDraining())throw Error('Sunucu yeniden başlatılıyor.');const view=rooms.join(s.id,s.data.motionAccount.id,s.data.motionAccount.username,s.data.motionLook);s.data.motionJoined=true;if(b?.cosmetics===808||b?.cosmetics===8082||b?.cosmetics===8084)cosmetics808.set(s,b.cosmetics);else cosmetics808.delete(s);if(b?.wire===Wire806.VERSION)wireBySocket.set(s,Wire806.encodeFactory());else wireBySocket.delete(s);ack(compatibleView808(s,withScoreboard(s,view)));}catch(e){ack({error:e.message});}});s.on('motion:input',b=>{try{rooms.input(s.id,b);}catch{rooms.leave(s.id);}});s.on('motion:social',(b,ack)=>{if(typeof ack!=='function')return;try{ack(rooms.action(s.id,b));}catch(e){ack({error:e.message});}});s.on('motion:leave',()=>{rooms.leave(s.id);s.data.motionJoined=false;wireBySocket.delete(s);});s.on('disconnect',()=>{rooms.leave(s.id);wireBySocket.delete(s);});});
 let lastTick=performance.now();const timer=setInterval(()=>{const t=performance.now();tickIntervalMs=t-lastTick;for(const dt of clock(tickIntervalMs))rooms.tick(dt);lastTick=t;const roomSnapshots=new Map();for(const s of ns.sockets.values()){const view=rooms.view(s.id,roomSnapshots);if(view){const full=compatibleView808(s,withScoreboard(s,view)),wire=wireBySocket.get(s);if(wire){const {packet,reliable}=wire.encode(full);(reliable?s:s.volatile).emit('motion:state',packet);}else s.volatile.emit('motion:state',full);}else if(s.data.motionJoined){s.data.motionJoined=false;wireBySocket.delete(s);s.emit('motion:ended',{message:'Parti oturumu sona erdi. Yeniden bağlan.'});}}tickMs=performance.now()-t;},50);timer.unref?.();
 function updateAppearance(id,appearance){const look=G.appearance(appearance)?.look;if(!look)return;for(const s of ns.sockets.values())if(s.data.motionAccount?.id===id){s.data.motionLook=look;rooms.setLook(s.id,look);}}
 return {updateAppearance,close(){clearInterval(timer);for(const s of ns.sockets.values())s.disconnect(true);},disconnectAccount(id){for(const s of ns.sockets.values())if(s.data.motionAccount?.id===id)s.disconnect(true);},disconnectSession(token){if(!token)return;for(const s of ns.sockets.values())if(s.data.motionSession===token)s.disconnect(false);}};
}
module.exports={attach};

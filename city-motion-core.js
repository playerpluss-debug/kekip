'use strict';
// KEKIP City 19.6.1 — independent authoritative party-scoped city simulation.
const Land=require('./public/party-lab/city-island-land');
const World=require('./public/party-lab/city-world-1301');
const Regions=require('./public/party-lab/city-regions-1601');
const Avatar22=require('./public/party-lab/city-avatar-22-adapter');
const Cosmetics22=require('./public/party-lab/avatar-cosmetics-22');
function sanitizeLook(ch,selection){return Object.freeze(Object.fromEntries(Object.entries(Cosmetics22.resolve(ch,selection)).map(([slot,item])=>[slot,item.id])));}
const EMOTES=Object.freeze({wave:2400,clap:2400,cheer:1800,dance:4800});
const JUMP_MS=1020; // Same action clock as avatar30-motion.mjs JUMP.duration.
const VERSION=1, SPEED=Object.freeze({walk:2.45,run:4.2});
function createCityRooms({roomFor,now=Date.now,keepAlive=()=>{},maxPlayers=8,sessionIdleMs=15000}={}){
 if(typeof roomFor!=='function'||!Number.isSafeInteger(maxPlayers)||maxPlayers<1||maxPlayers>24||!Number.isSafeInteger(sessionIdleMs)||sessionIdleMs<15000||sessionIdleMs>120000)throw Error('Invalid city configuration');
 const rooms=new Map(),members=new Map(),accounts=new Map();
 const partySpawn=[{x:17,y:16},{x:17.75,y:16},{x:17,y:16.75},{x:17.75,y:16.75},{x:16.25,y:16},{x:16.25,y:16.75},{x:17,y:15.25},{x:17.75,y:15.25}].filter(q=>World.free(q.x,q.y));
 let publicSpawn=null;
 function getPublicSpawn(){
  if(publicSpawn)return publicSpawn;
  // Walkable flood fill from the established spawn, using the same collision
  // movement as the authority. Keep the original party spawn order.
  const origin=partySpawn[0];if(!origin)return [];
  const queue=[{i:0,j:0}],seen=new Set(['0,0']),spots=partySpawn.slice(),step=.75;
  for(let n=0;n<queue.length&&n<400&&spots.length<96;n++){
   const {i,j}=queue[n],p={x:origin.x+i*step,y:origin.y+j*step};
   if(!spots.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<.5))spots.push(p);
   for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const u=i+di,v=j+dj,key=u+','+v;
    if(Math.abs(u)>10||Math.abs(v)>10||seen.has(key))continue;
    const q={x:origin.x+u*step,y:origin.y+v*step},probe={...p};
    if(!World.free(q.x,q.y))continue;
    World.move(probe,di*step,dj*step);
    if(Math.hypot(probe.x-q.x,probe.y-q.y)>1e-7)continue;
    seen.add(key);queue.push({i:u,j:v});
   }
  }
  return publicSpawn=spots;
 }
 function leave(id){
  const p=members.get(id);if(!p)return false;
  members.delete(id);accounts.delete(p.account);const room=rooms.get(p.key);
  room?.delete(id);if(room&&!room.size)rooms.delete(p.key);return true;
 }
 function detach(id){const p=members.get(id);if(!p)return null;leave(id);p.fishing=null;p.seat=null;p.jump=null;p.input={x:0,y:0,run:false};return p;}
 const rosterKey=Symbol('tick roster');
 function view(id,frameCache=null){
  const p=members.get(id);if(!p)return null;
  const room=rooms.get(p.key),scene=p.regions.current;
  let scenes=frameCache?.get(room);
  if(frameCache&&!scenes){scenes=new Map();frameCache.set(room,scenes);}
  let players=scenes?.get(scene);
  if(!players){
   players=[...room.values()].filter(a=>a.regions.current===scene).map(a=>({id:a.id,name:a.name,x:a.x,y:a.y,dir:a.dir,yaw:a.visualYaw??a.yaw,mode:a.mode,phase:a.phase,character:a.character,look22:a.look22,lookRevision:a.lookRevision,look3d:a.look3d,look3dRevision:a.look3dRevision,...(a.seat?{seat:a.seat}:{}),...(a.jump&&a.jump.until>now()?{jump:{id:a.jump.id,variant:a.jump.variant,age:Math.max(0,(now()-a.jump.since)/1000)}}:{}),...(a.emote&&a.emote.until>now()?{emote:{kind:a.emote.kind,yaw:a.emote.yaw,age:Math.max(0,(now()-a.emote.since)/1000)}}:{}),...(a.fishing&&a.fishing.phase!=='preparing'?{fishing:{id:a.fishing.id,phase:a.fishing.phase,age:Math.max(0,(now()-a.fishing.since)/1000),direction:a.fishing.direction,cast:a.fishing.cast,rod:a.fishing.rod,...(a.fishing.fish?{fish:a.fishing.fish}:{})}}:{}),avatar22:a.avatar22?{dir:a.avatar22.dir,angle:a.avatar22.angle,phase:a.avatar22.phase,walk:a.avatar22.walk,run:a.avatar22.run}:null}));
   scenes?.set(scene,players);
  }
  let chatRoster=scenes?.get(rosterKey);
  if(!chatRoster){
   chatRoster=[...room.values()].filter(a=>roomFor(a.account,a.scope)===a.key).map(a=>({id:a.id,name:a.name}));
   scenes?.set(rosterKey,chatRoster);
  }
  return {version:VERSION,self:id,scene,ack:p.seq,players,chatRoster};
 }
 function join(id,account,name,character='gece',selection={},options={}){
  const scope=options.scope==='public'?'public':'party',key=roomFor(account,scope);if(!key)throw Error('Önce bir KEKIP partisine katıl.');
  if(members.has(id)||accounts.has(account))throw Error('Bu hesap şehirde zaten bağlı.');
  let room=rooms.get(key);if(room?.size>=(scope==='party'?Math.min(8,maxPlayers):maxPlayers))throw Error('Şehir odası dolu.');
  const resume=options.resume,restored=resume?.account===account&&resume.key===key&&resume.scope===scope&&resume.regions?.facade.free(resume.x,resume.y)?resume:null;
  const regions=restored?.regions||Regions.create(World),spawn=scope==='public'?getPublicSpawn():partySpawn;
  const occupied=[...(room?.values()||[])].filter(a=>a.regions.current==='city');
  const spot=restored?{x:restored.x,y:restored.y}:spawn.find(q=>!occupied.some(a=>Math.hypot(a.x-q.x,a.y-q.y)<.5))||spawn[0];
  if(!spot)throw Error('Şehir başlangıç noktası bulunamadı.');
  const p={id,account,key,scope,name:String(name||'Oyuncu').slice(0,32),character:character==='golge'?'golge':'gece',regions,...spot,seq:-1,seen:now(),last:-Infinity,input:{x:0,y:0,run:false},dir:'front',yaw:Number.isFinite(restored?.yaw)?restored.yaw:0,mode:'idle',phase:0,avatar22:null,look22:sanitizeLook(character==='golge'?'golge':'gece',selection),lookRevision:0,look3d:options.look3d??null,look3dRevision:0};
  if(!room){room=new Map();rooms.set(key,room);}
  room.set(id,p);members.set(id,p);accounts.set(account,id);return view(id);
 }
 // Change appearance without replacing the authenticated room member.
 function switchCharacter(id,ch,selection,look3d){
  const p=members.get(id),t=now();
  if(!p||roomFor(p.account,p.scope)!==p.key||!['gece','golge'].includes(ch)||p.fishing||p.seat||(p.jump&&p.jump.until>t))return false;
  if(p.character===ch)return true;
  const look=sanitizeLook(ch,selection);
  p.character=ch;p.look22=look;p.look3d=look3d??null;p.lookRevision++;p.look3dRevision++;
  p.input={x:0,y:0,run:false};p.mode='idle';p.phase=0;p.avatar22=null;p.emote=null;p.jump=null;
  return true;
 }
 function updateLook(account,ch,selection){
  const p=members.get(accounts.get(account));if(!p||p.character!==ch)return false;
  const look=sanitizeLook(ch,selection);
  if(JSON.stringify(look)===JSON.stringify(p.look22))return false;
  p.look22=look;p.lookRevision++;return true;
 }
 // This method is called only by the authenticated server, never a socket payload.
 function updateLook3d(account,ch,look){
  const p=members.get(accounts.get(account));if(!p||p.character!==ch)return false;
  const next=look??null;if(JSON.stringify(next)===JSON.stringify(p.look3d))return false;
  p.look3d=next;p.look3dRevision++;return true;
 }
 function input(id,b){
  const p=members.get(id);if(!p)return false;
  if(roomFor(p.account,p.scope)!==p.key){leave(id);return false;}
  if(!b||!Number.isSafeInteger(b.seq)||b.seq<0||b.seq<=p.seq||!Number.isFinite(b.x)||!Number.isFinite(b.y)||Math.abs(b.x)>1||Math.abs(b.y)>1||typeof b.run!=='boolean')return false;
  const t=now(),limited=t-p.last<30;
  if(limited&&(b.x!==0||b.y!==0||(!p.input.x&&!p.input.y)))return false;
  if(!limited)p.last=t;
  const length=Math.max(1,Math.hypot(b.x,b.y));p.input={x:b.x/length,y:b.y/length,run:b.run};if(Number.isFinite(b.visualYaw)&&Math.abs(b.visualYaw)<=Math.PI*2)p.visualYaw=Math.atan2(Math.sin(b.visualYaw),Math.cos(b.visualYaw));if(p.input.x||p.input.y){p.emote=null;p.seat=null;}p.seq=b.seq;p.seen=t;keepAlive(p.account,p.key);return true;
 }
 // Resolve every chat channel against current authenticated room membership.
 function chatAudience(id,radius=8,channel='nearby',target=null){
  const p=members.get(id);if(!p||roomFor(p.account,p.scope)!==p.key||!['nearby','general','private'].includes(channel))return null;
  const scene=p.regions.current,room=rooms.get(p.key);
  const eligible=[...room.values()].filter(a=>roomFor(a.account,a.scope)===a.key);
  const peer=channel==='private'?eligible.find(a=>a.id===target&&a.id!==id):null;
  if(channel==='private'&&!peer)return null;
  const recipients=eligible.filter(a=>channel==='general'||(channel==='private'?(a.id===id||a.id===peer.id):(a.regions.current===scene&&Math.hypot(a.x-p.x,a.y-p.y)<=radius))).map(a=>a.id);
  return {scene,recipients,sender:p.id,senderName:p.name,target:peer?.id||null,targetName:peer?.name||null};
 }
 function jump(id,variant){
  const p=members.get(id),t=now();
  if(!p||roomFor(p.account,p.scope)!==p.key||!['idle','walk','run'].includes(variant)||p.seat||p.fishing||(p.emote&&p.emote.until>t)||(p.jump&&p.jump.until>t))return false;
  // Presentation only: jump cannot change position, collision or movement speed.
  p.jump={id:(p.jumpSeq??0)+1,variant,since:t,until:t+JUMP_MS};p.jumpSeq=p.jump.id;return true;
 }
 function emote(id,kind,visualYaw){
  const p=members.get(id),t=now();
  if(!p||roomFor(p.account,p.scope)!==p.key||!Object.hasOwn(EMOTES,kind)||p.fishing||p.seat||(p.jump&&p.jump.until>t)||(p.emote&&p.emote.until>t)||p.mode!=='idle'||p.input.x||p.input.y||t-(p.lastEmote??-Infinity)<800)return false;
  if(Number.isFinite(visualYaw)&&Math.abs(visualYaw)<=Math.PI*2)p.visualYaw=Math.atan2(Math.sin(visualYaw),Math.cos(visualYaw));p.lastEmote=t;p.emote={kind,yaw:p.visualYaw??p.yaw,since:t,until:t+EMOTES[kind]};return true;
 }
 function fishingPosition(account){const p=members.get(accounts.get(account));return p&&roomFor(account,p.scope)===p.key?{id:p.id,scene:p.regions.current,x:p.x,y:p.y,fishingId:p.fishing?.id??null}:null;}
 function beginFishing(account,id,target,rod,ttl=60000){const p=members.get(accounts.get(account));if(!p||roomFor(account,p.scope)!==p.key||p.regions.current!=='city'||p.fishing||p.seat)return false;const actual=World.fishingShoreTarget(p);if(!actual||actual.waterBody!==target.waterBody)return false;p.emote=null;p.jump=null;p.input={x:0,y:0,run:false};p.mode='idle';p.fishing={id,phase:rod?'cast':'preparing',since:now(),until:now()+ttl,direction:actual.direction,cast:actual.cast,rod:rod||'bamboo_rod'};return true;}
 function updateFishing(account,id,phase,ttl=60000,rod=null,fish=null){const p=members.get(accounts.get(account));if(!p||roomFor(account,p.scope)!==p.key||p.fishing?.id!==id||p.regions.current!=='city')return false;if(phase==='cancel'){p.fishing=null;return true;}if(!['cast','idle','reel','failed'].includes(phase))return false;if(phase==='cast'){if(p.fishing.phase!=='preparing')return false;p.fishing.rod=['bamboo_rod','river_rod','ocean_rod'].includes(rod)?rod:'bamboo_rod';}if(phase==='reel'&&fish)p.fishing.fish=fish;p.fishing.phase=phase;p.fishing.since=now();p.fishing.until=now()+ttl;return true;}
 function seat(id,targetId){
  const p=members.get(id);if(!p||roomFor(p.account,p.scope)!==p.key||p.fishing)return false;
  if(targetId===null){p.seat=null;return true;}
  if(typeof targetId!=='string'||targetId.length>100)return false;
  const w=p.regions.facade,scene=p.regions.current,station=scene==='shop-interior',target=station?w.stations?.find(v=>v.id===targetId&&v.kind==='lounge'):w.objects.find(v=>v.id===targetId&&v.kind==='bench'&&v.action==='sit');
  if(!target)return false;
  const entry=station?{x:target.x,y:target.y}:target.entry;
  if(!entry||Math.hypot(p.x-entry.x,p.y-entry.y)>(station ? .85 : 1.3)||!w.free(entry.x,entry.y))return false;
  const probe={x:p.x,y:p.y};w.move(probe,entry.x-probe.x,entry.y-probe.y);if(Math.hypot(probe.x-entry.x,probe.y-entry.y)>1e-5)return false;
  if([...rooms.get(p.key).values()].some(a=>a!==p&&a.regions.current===scene&&a.seat?.id===targetId))return false;
  const direction=station?target.direction:target.seatStyle==='coast'?({east:'front-right',south:'front-left',north:'back-right',west:'back-left'})[target.facing]||'front-right':({east:'right',west:'back',south:'front',north:'left'})[target.facing]||'front';
  p.x=entry.x;p.y=entry.y;p.seat={id:targetId,direction,station};p.emote=null;p.jump=null;p.input={x:0,y:0,run:false};p.mode='idle';p.phase=0;return true;
 }
 function shop(id,action){
  const p=members.get(id);if(!p||roomFor(p.account,p.scope)!==p.key||p.fishing)return false;
  if(action==='enter'||action==='fish-enter'||action==='games-enter'||action==='butcher-enter'||action==='grocery-enter'||action==='cafe-enter'){
   if(p.regions.current!=='city')return false;
   const w=p.regions.facade,target=w.nearby(p);
   if(target?.action!==(action==='cafe-enter'?'cafeShop':action==='grocery-enter'?'groceryShop':action==='butcher-enter'?'butcherShop':action==='games-enter'?'games':action==='fish-enter'?'fishShop':'shop'))return false;
   const entry=w.interactionApproach(p,target);
   if(!entry||!w.free(entry.x,entry.y))return false;
   if(!p.regions.requestShop(entry,action==='cafe-enter'?'cafe-interior':action==='grocery-enter'?'grocery-interior':action==='butcher-enter'?'butcher-interior':action==='games-enter'?'game-center-interior':action==='fish-enter'?'fish-shop-interior':'shop-interior'))return false;
  }else if(action==='exit'){
   if(!['shop-interior','fish-shop-interior','game-center-interior','butcher-interior','grocery-interior','cafe-interior'].includes(p.regions.current)||Math.hypot(p.x-8,p.y-12.8)>.95||!p.regions.requestShopExit())return false;
  }else return false;
  if(!p.regions.advance(p,now(),false))return false;
  p.emote=null;p.seat=null;p.jump=null;p.input={x:0,y:0,run:false};p.mode='idle';p.phase=0;p.avatar22=null;
  return true;
 }
 function tick(dt){
  if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(.05,dt);const t=now();
  for(const p of members.values()){
   if(roomFor(p.account,p.scope)!==p.key||t-p.seen>sessionIdleMs){leave(p.id);continue;}
   if(p.emote&&t>=p.emote.until)p.emote=null;
   if(p.jump&&t>=p.jump.until)p.jump=null;
   if(p.fishing&&t>=p.fishing.until)p.fishing=null;
   if(p.fishing?.phase==='cast'&&t-p.fishing.since>=1650){p.fishing.phase='idle';p.fishing.since+=1650;}
   if(p.seat){p.input={x:0,y:0,run:false};p.mode='idle';p.phase=0;continue;}
   if(p.fishing){p.input={x:0,y:0,run:false};p.mode='idle';p.phase=0;continue;}
   if(t-p.seen>1500)p.input={x:0,y:0,run:false};
   const {x,y,run}=p.input,speed=run?SPEED.run:SPEED.walk,ox=p.x,oy=p.y;
   p.regions.facade.move(p,x*speed*dt,y*speed*dt);
   const dx=p.x-ox,dy=p.y-oy,d=Math.hypot(dx,dy);
   p.mode=d<1e-6?'idle':run?'run':'walk';
   const a=p.regions.facade.project(0,0),b=p.regions.facade.project(dx,dy);
   p.avatar22=Avatar22.advance(p.avatar22,{dx:b.x-a.x,dy:b.y-a.y,dt,run});
   if(d>=1e-6){
    const sx=dx-dy,sy=dx+dy;
    // Match the native 3D city adapter: positive screen X, depth .28.
    const target=Math.atan2(b.x-a.x,(b.y-a.y)/.28),delta=Math.atan2(Math.sin(target-p.yaw),Math.cos(target-p.yaw));p.yaw+=Math.sign(delta)*Math.min(Math.abs(delta),10*dt);p.yaw=Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw));
    p.dir=Math.abs(sx)>Math.abs(sy)?sx>0?'right':'left':sy>0?'front':'back';
    p.phase=(p.phase+dt*(run?1/.82:1/1.12)*Math.min(1,d/(speed*dt)))%1;
    if(p.regions.advance(p,t,true)){p.mode='idle';p.phase=0;p.avatar22=null;p.jump=null;}
   }
  }
 }
 function travel(id,visit,spot=Land.back){
  const p=members.get(id);if(!p)return false;
  const target=visit?'island:'+visit.id+(visit.cabin?':cabin':''):'city';
  if(!p.regions.sync(target,p,spot.x,spot.y,now()))return false;
  Object.assign(p,{visit,emote:null,seat:null,jump:null,input:{x:0,y:0,run:false},mode:'idle',phase:0,avatar22:null});
  return true;
 }
 return {travel,islandMembers:()=>Array.from(members.values()),islandMember:id=>members.get(id),join,input,tick,view,leave,detach,switchCharacter,updateLook,updateLook3d,shop,seat,chatAudience,emote,jump,fishingPosition,beginFishing,updateFishing,removeAccount(account){return leave(accounts.get(account));},get size(){return members.size;}};
}
module.exports={VERSION,SPEED,createCityRooms};

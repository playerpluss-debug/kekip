'use strict';
const Social=require('./public/party-lab/party-social-620'),Objects=require('./public/party-lab/party-objects-630');
function createRooms(E,M,{now=Date.now,roomFor,keepAlive=()=>{},stale=1500,mapId='plaza',maxPlayers=8}){
 if(!Number.isSafeInteger(maxPlayers)||maxPlayers<1||maxPlayers>8)throw Error('Geçersiz sahne kapasitesi');
 const rooms=new Map(),members=new Map(),accounts=new Map(),map=M.maps.find(m=>m.id===mapId);if(!map)throw Error('Sahne haritası bulunamadı');
 function leave(id){const p=members.get(id);if(!p)return;members.delete(id);accounts.delete(p.account);p.room.social.cancel(id);p.room.objects.removePlayer(id);p.room.engine.remove(id);p.room.people.delete(id);if(!p.room.people.size)rooms.delete(p.key);}
 function join(id,account,name,look){const key=roomFor(account);if(!key)throw Error('Önce bir KEKIP partisine katıl.');if(members.has(id))throw Error('Zaten bağlısın.');if(accounts.has(account))throw Error('Hesap başka sekmede bağlı.');let room=rooms.get(key);if(!room){room={engine:E.create(map),people:new Map()};room.social=Social.create(room.engine,{range:180,blocked:id=>room.objects?.busy(id)||false,allowObjection:()=>map.id==='court_grand_hall',allowPaddle:()=>map.id==='auction_royal_gallery',allowDance:id=>{if(map.id!=='microphone_neon_live')return false;const z=map.zones.find(z=>z.id==='center'),a=room.engine.get(id);return !!z&&a.x>=z.x&&a.x<=z.x+z.w&&a.y>=z.y&&a.y<=z.y+z.h;}});room.objects=Objects.create(room.engine,map,{blocked:id=>room.social.busy(id)||room.social.pending(id)});rooms.set(key,room);}if(room.people.size>=maxPlayers)throw Error('Parti dolu.');const dedicated=map.spawn.length>=maxPlayers,occupied=room.engine.ordered(),spawn=dedicated?(map.spawn.find(s=>occupied.every(a=>Math.hypot(a.x-s.x,a.y-s.y)>=60))||map.spawn.reduce((best,s)=>Math.min(...occupied.map(a=>Math.hypot(a.x-s.x,a.y-s.y)))>Math.min(...occupied.map(a=>Math.hypot(a.x-best.x,a.y-best.y)))?s:best,map.spawn[0])):map.spawn[room.people.size%map.spawn.length];room.engine.add({id,name,character:look?.character==='golge'?'golge':'gece',look,x:spawn.x+(dedicated?0:(room.people.size%4)*30),y:spawn.y});const p={id,account,key,room,seq:-1,ackAge:null,seen:now(),last:-Infinity,lastAction:-Infinity};members.set(id,p);accounts.set(account,id);room.people.set(id,p);return snapshot(p);}
 function roomSnapshot(room){
  const {social,objects}=room;
  const {invite}=social.state();
  const {items,scores}=objects.state();
  const players=room.engine.ordered().map(a=>{const f=social.frame(a),e=social.effect(a.id);return {id:a.id,name:a.name,character:a.character,look:a.look,x:a.x,y:a.y,dir:f.dir,mode:f.mode,phase:f.phase,age:f.age,emote:f.emote,emoteAge:f.emoteAge,effect:e?{kind:e.kind,icon:e.icon,label:e.label,progress:e.progress,partner:e.partner}:null,canAct:social.can(a.id),holding:room.objects.effect(a.id)?.id||null};});
  return {players,invite,items:items.map(({id,kind,name,x,y,owner,on,remaining})=>({id,kind,name,x,y,owner,on,remaining})),scores};
 }
 function snapshot(p,{players,invite,items,scores}=roomSnapshot(p.room)){
  return {
   self:p.id,players,
   invite:invite&&(invite.from===p.id||invite.to===p.id)?{from:invite.from,to:invite.to,kind:invite.kind,remaining:invite.remaining}:null,
   objects:items,
   nearby:p.room.objects.nearby(p.id).map(({id,available,distance})=>({id,available,distance})),
   tokens:scores[p.id]||0,ack:p.seq,ackAge:p.ackAge
  };
 }
 function view(id,roomSnapshots){
  const p=members.get(id);
  if(!p)return null;
  if(!roomSnapshots)return snapshot(p);
  if(!roomSnapshots.has(p.room))roomSnapshots.set(p.room,roomSnapshot(p.room));
  return snapshot(p,roomSnapshots.get(p.room));
 }
 function action(id,b){const p=members.get(id);if(!p||roomFor(p.account)!==p.key)throw Error('Parti üyeliği sona erdi.');if(!b||typeof b!=='object')throw Error('Geçersiz hareket.');const t=now();if(t-p.lastAction<160)throw Error('Biraz bekle.');p.lastAction=t;const s=p.room.social;switch(b.action){case 'solo':s.solo(id,b.kind);break;case 'request':if(typeof b.target!=='string'||!p.room.people.has(b.target))throw Error('Oyuncu bu odada değil.');s.request(id,b.target,b.kind);break;case 'respond':if(typeof b.accept!=='boolean')throw Error('Geçersiz yanıt.');if(!s.respond(id,b.accept)&&b.accept)throw Error('Davet artık geçerli değil.');break;case 'cancel':s.cancel(id);break;case 'objectUse':if(typeof b.target!=='string'||b.target.length>32)throw Error('Geçersiz nesne.');p.room.objects.use(id,b.target);break;case 'objectLeave':p.room.objects.leave(id);break;default:throw Error('Geçersiz hareket.');}return {ok:true};}
 function input(id,b){const p=members.get(id);if(!p||roomFor(p.account)!==p.key){leave(id);throw Error('Parti üyeliği sona erdi.');}if(!b||!Number.isSafeInteger(b.seq)||b.seq<0||b.seq<=p.seq||!Number.isFinite(b.x)||!Number.isFinite(b.y)||Math.abs(b.x)>1||Math.abs(b.y)>1||typeof b.run!=='boolean')return false;const t=now(),limited=t-p.last<30;
  if(limited){
   const prior=p.room.engine.get(id).input;
   // Stop an active movement immediately without opening the rate limit for new movement.
   if(b.x!==0||b.y!==0||(!prior.x&&!prior.y))return false;
  }else p.last=t;
  p.seen=t;p.seq=b.seq;p.ackAge=p.room.engine.get(id).age;keepAlive(p.account,p.key);p.room.engine.input(id,b.x,b.y,b.run);return true;}
 function tick(dt){const t=now();for(const p of [...members.values()]){if(roomFor(p.account)!==p.key||t-p.seen>15000){leave(p.id);continue;}if(t-p.seen>stale)p.room.engine.input(p.id);}for(const room of rooms.values()){room.social.tick(dt);room.objects.tick(dt);room.engine.step(dt);}}
 function setLook(id,look){const p=members.get(id);if(!p||!['gece','golge'].includes(look?.character))return false;const actor=p.room.engine.get(id);actor.character=look.character;p.room.engine.setLook(id,look);return true;}
 return {join,leave,input,action,tick,setLook,view,removeAccount:id=>{const socket=accounts.get(id);if(socket)leave(socket);}};
}
module.exports={createRooms};

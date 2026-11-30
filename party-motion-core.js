'use strict';
function createRooms(E,M,{now=Date.now,roomFor,keepAlive=()=>{},stale=1500}){
 const rooms=new Map(),members=new Map(),accounts=new Map(),map=M.maps[0];
 function leave(id){const p=members.get(id);if(!p)return;members.delete(id);accounts.delete(p.account);p.room.engine.remove(id);p.room.people.delete(id);if(!p.room.people.size)rooms.delete(p.key);}
 function join(id,account,name,look){const key=roomFor(account);if(!key)throw Error('Önce bir KEKIP partisine katıl.');if(members.has(id))throw Error('Zaten bağlısın.');if(accounts.has(account))throw Error('Hesap başka sekmede bağlı.');let room=rooms.get(key);if(!room){room={engine:E.create(map),people:new Map()};rooms.set(key,room);}if(room.people.size>=8)throw Error('Parti dolu.');const spawn=map.spawn[room.people.size%map.spawn.length];room.engine.add({id,name,character:look?.character==='golge'?'golge':'gece',look,x:spawn.x+(room.people.size%4)*30,y:spawn.y});const p={id,account,key,room,seq:-1,seen:now(),last:-Infinity};members.set(id,p);accounts.set(account,id);room.people.set(id,p);return snapshot(p);}
 function snapshot(p){return {self:p.id,players:p.room.engine.ordered().map(a=>({id:a.id,name:a.name,character:a.character,look:a.look,x:a.x,y:a.y,dir:a.dir,mode:a.mode,phase:a.phase,age:a.age})),ack:p.seq};}
 function input(id,b){const p=members.get(id);if(!p||roomFor(p.account)!==p.key){leave(id);throw Error('Parti üyeliği sona erdi.');}if(!b||!Number.isSafeInteger(b.seq)||b.seq<0||b.seq<=p.seq||!Number.isFinite(b.x)||!Number.isFinite(b.y)||Math.abs(b.x)>1||Math.abs(b.y)>1||typeof b.run!=='boolean')return false;const t=now();if(t-p.last<30)return false;p.last=t;p.seen=t;p.seq=b.seq;keepAlive(p.account,p.key);p.room.engine.input(id,b.x,b.y,b.run);return true;}
 function tick(dt){const t=now();for(const p of [...members.values()]){if(roomFor(p.account)!==p.key||t-p.seen>15000){leave(p.id);continue;}if(t-p.seen>stale)p.room.engine.input(p.id);}for(const room of rooms.values())room.engine.step(dt);}
 return {join,leave,input,tick,view:id=>members.has(id)?snapshot(members.get(id)):null,removeAccount:id=>{const socket=accounts.get(id);if(socket)leave(socket);}};
}
module.exports={createRooms};

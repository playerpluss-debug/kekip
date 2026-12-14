'use strict';
const {randomBytes}=require('node:crypto');
const RETURN_MS=90000;
const MAX_ROOMS=24,IDLE_MS=30*60*1000,FINISHED_MS=10*60*1000;
// Process-local private lobby registry. No client account IDs, balances or results are trusted.
function createArenaLobby({now=Date.now,inLobby=null,code=()=>randomBytes(8).toString('hex').toUpperCase(),maxRooms=MAX_ROOMS,onStart=()=>null,onClose=()=>{}}={}){
 const rooms=new Map(),memberships=new Map();
 const fail=error=>({ok:false,error});
 const valid=a=>a&&typeof a.id==='string'&&a.id.length>0&&typeof a.username==='string'&&a.username.length>0;
 const view=r=>({code:r.code,phase:r.phase,maxRounds:r.maxRounds,hostSlot:r.players.get(r.host)?.slot??null,players:[...r.players.values()].map(p=>({slot:p.slot,name:p.name,ready:p.ready,online:p.online,character:p.character,...(p.appearance?{appearance:p.appearance}:{})})).sort((a,b)=>a.slot-b.slot)});
 function get(id){return rooms.get(memberships.get(id))}
 function state(id){const r=get(id);return r?{...view(r),you:r.players.get(id).slot}:null}
 function result(id){return {ok:true,room:state(id)}}
 function remove(r){rooms.delete(r.code);for(const id of r.players.keys())memberships.delete(id);onClose(r.code,r.match);}
 function presence(p,online){
  p.online=online;
  if(online)delete p.awaySince;
  else {p.ready=false;p.awaySince??=now()}
 }
 function successor(r){
  return [...r.players.values()].sort((a,b)=>Number(b.online)-Number(a.online)||a.slot-b.slot)[0]
 }
 function sweep(){
  const t=now();
  for(const r of rooms.values()){
   if(r.phase==='playing'){
    const status=r.match?.phaseInfo?.()??r.match?.snapshot?.();
    if(status?.phase!=='finished')continue;
    r.phase='finished';r.touched=t;
    // Board sockets and lobby sockets have separate lifetimes.
    if(inLobby)for(const p of r.players.values())presence(p,inLobby(p.id));
   }
   if(t-r.touched>=(r.phase==='waiting'?IDLE_MS:FINISHED_MS)){remove(r);continue}
   if(r.phase==='waiting'){
    for(const p of r.players.values())if(!p.online&&t-p.awaySince>=RETURN_MS){
     r.players.delete(p.id);memberships.delete(p.id);
    }
    if(!r.players.size){remove(r);continue}
   }
   const host=r.players.get(r.host);
   if(!host||(!host.online&&t-host.awaySince>=RETURN_MS))r.host=successor(r).id;
  }
 }
 function add(r,a){let slot=0;const used=new Set([...r.players.values()].map(p=>p.slot));while(used.has(slot))slot++;r.players.set(a.id,{id:a.id,slot,name:a.username.slice(0,40),ready:false,online:true,character:a.character==='golge'?'golge':'gece',appearance:a.appearance||null});memberships.set(a.id,r.code);r.touched=now();}
 function create(a,maxRounds=10){sweep();if(!valid(a))return fail('ACCOUNT_REQUIRED');if(get(a.id))return fail('ALREADY_IN_ROOM');if(![5,10,15,12,16,20].includes(maxRounds))return fail('INVALID_ROUNDS');if(rooms.size>=maxRooms)return fail('ROOM_LIMIT');let c;for(let i=0;i<5;i++){const n=code();if(/^[A-F0-9]{16}$/.test(n)&&!rooms.has(n)){c=n;break;}}if(!c)return fail('CODE_UNAVAILABLE');const r={code:c,host:a.id,phase:'waiting',maxRounds,players:new Map(),touched:now(),match:null};rooms.set(c,r);add(r,a);return result(a.id);}
 function join(a,c){sweep();if(!valid(a))return fail('ACCOUNT_REQUIRED');if(typeof c!=='string'||!/^[A-F0-9]{16}$/.test(c))return fail('INVALID_CODE');const current=get(a.id);if(current){if(current.code!==c)return fail('ALREADY_IN_ROOM');return reconnect(a);}const r=rooms.get(c);if(!r||r.phase!=='waiting')return fail('ROOM_UNAVAILABLE');if(r.players.size>=8)return fail('ROOM_FULL');add(r,a);return result(a.id);}
 function reconnect(a){if(!valid(a))return fail('ACCOUNT_REQUIRED');const r=get(a.id);if(!r)return fail('NO_ROOM');const p=r.players.get(a.id);presence(p,true);p.name=a.username.slice(0,40);r.touched=now();return result(a.id);}
 function ready(id,flag,character,appearance=null){const r=get(id),p=r?.players.get(id);if(!p||r.phase!=='waiting'||!p.online)return fail('PHASE_LOCKED');if(typeof flag!=='boolean'||!['gece','golge'].includes(character))return fail('INVALID_READY');p.ready=flag;p.character=character;if(appearance?.character===character)p.appearance=appearance;else if(p.appearance?.character!==character)p.appearance=null;r.touched=now();return result(id);}
 function terminate(c){const r=rooms.get(c);if(!r)return false;remove(r);return true;}
 function disconnect(id){const r=get(id),p=r?.players.get(id);if(!p)return;if(r.phase!=='playing'){presence(p,false);r.touched=now();}}
 function leave(id){const r=get(id);if(!r)return fail('NO_ROOM');if(r.phase==='playing')return fail('MATCH_RUNNING');r.players.delete(id);memberships.delete(id);if(!r.players.size){remove(r);return {ok:true,room:null};}if(r.host===id)r.host=successor(r).id;r.touched=now();return {ok:true,room:null};}
 function start(id){const r=get(id);if(!r||r.phase!=='waiting'||r.host!==id)return fail('HOST_ONLY');if(r.players.size<2||[...r.players.values()].some(p=>!p.online||!p.ready))return fail('NOT_READY');const seats=[...r.players.values()].map(({id,slot,character,name,appearance})=>({id,slot,character,name,...(appearance?{appearance}:{})}));try{r.match=onStart({code:r.code,maxRounds:r.maxRounds,seats});if(!r.match)return fail('START_FAILED');}catch{return fail('START_FAILED');}r.phase='playing';r.touched=now();return result(id);}
 function authorize(id,c){const r=get(id);if(!r||r.code!==c||!['playing','finished'].includes(r.phase))return null;const p=r.players.get(id);return {id:p.id,slot:p.slot};}
 function rematch(id,online){
  sweep();const r=get(id);if(!r||r.phase!=='finished'||r.host!==id)return fail('HOST_ONLY');
  onClose(r.code,r.match);r.match=null;r.phase='waiting';r.touched=now();
  for(const p of r.players.values()){p.ready=false;delete p.awaySince;presence(p,online(p.id))}
  return result(id);
 }
 return {rematch,create,join,reconnect,ready,leave,disconnect,start,authorize,state,sweep,terminate,room:code=>rooms.has(code)?view(rooms.get(code)):null,close(){for(const r of [...rooms.values()])remove(r)}};
}
module.exports={createArenaLobby,MAX_ROOMS,IDLE_MS,FINISHED_MS};

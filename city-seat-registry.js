'use strict';
// 19.3.2 — server-side social seat registry. World layouts supplied by trusted server only.
function createSeatRegistry(layout,{getPlayer,canSit=()=>true,range=1.8}={}){
 if(!Array.isArray(layout)||typeof getPlayer!=='function'||!Number.isFinite(range)||range<=0)throw Error('Invalid seat configuration');
 const slots=new Map(),owners=new Map(),held=new Map();let revision=0;
 for(const s of layout){if(!s||typeof s.id!=='string'||!s.id||s.id.length>100||slots.has(s.id)||!Number.isFinite(s.x)||!Number.isFinite(s.y)||!['north','south','east','west'].includes(s.facing))throw Error('Invalid seat');slots.set(s.id,Object.freeze({id:s.id,x:s.x,y:s.y,facing:s.facing}));}
 function release(id){const key=held.get(id);if(key===undefined)return false;held.delete(id);owners.delete(key);revision++;return true;}
 function claim(id,key){const p=getPlayer(id),s=slots.get(key);if(!p||!s||!Number.isFinite(p.x)||!Number.isFinite(p.y))return {ok:false,reason:'invalid'};
 if(held.get(id)===key)return {ok:true,seat:s,revision};
 if(held.has(id))return {ok:false,reason:'already-seated'};
 if(owners.has(key))return {ok:false,reason:'occupied'};
 if(!canSit(id,p)||Math.hypot(p.x-s.x,p.y-s.y)>range)return {ok:false,reason:'unavailable'};
 owners.set(key,id);held.set(id,key);revision++;return {ok:true,seat:s,revision};}
 function reconcile(){for(const [id,key] of held){const p=getPlayer(id),s=slots.get(key);if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.moving||Math.hypot(p.x-s.x,p.y-s.y)>range)release(id);}}
 function snapshot(){return {revision,seats:[...slots.values()].map(s=>({...s,owner:owners.get(s.id)??null}))};}
 return {claim,release,reconcile,snapshot,seatOf:id=>slots.get(held.get(id))??null};
}
module.exports={createSeatRegistry};

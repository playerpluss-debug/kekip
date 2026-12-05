'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CitySeatSync=api;})(globalThis,()=>{
 function createReplica(){
  let epoch=null,revision=-1,seats=new Map();
  function reset(session){if(typeof session!=='string'||!session||session.length>100)throw Error('Invalid seat session');epoch=session;revision=-1;seats.clear();}
  function apply(packet){
   if(!packet||packet.session!==epoch||epoch===null||!Number.isSafeInteger(packet.revision)||packet.revision<0||packet.revision<=revision||!Array.isArray(packet.seats)||packet.seats.length>2048)return false;
   const next=new Map(),owners=new Set();
   for(const s of packet.seats){
    if(!s||typeof s.id!=='string'||!s.id||s.id.length>100||next.has(s.id)||!Number.isFinite(s.x)||!Number.isFinite(s.y)||!['north','south','east','west'].includes(s.facing)||(s.owner!==null&&(typeof s.owner!=='string'||!s.owner||s.owner.length>200||owners.has(s.owner))))return false;
    if(s.owner!==null)owners.add(s.owner);
    next.set(s.id,Object.freeze({id:s.id,x:s.x,y:s.y,facing:s.facing,owner:s.owner}));
   }
   seats=next;revision=packet.revision;return true;
  }
  function status(id,self){const s=seats.get(id);return !s?'unknown':s.owner===null?'free':s.owner===self?'mine':'occupied';}
  return {reset,apply,status,snapshot:()=>({session:epoch,revision,seats:[...seats.values()]}),seatOf:id=>[...seats.values()].find(s=>s.owner===id)||null};
 }
 function createPublisher(registry,session,send){
  if(!registry||typeof registry.snapshot!=='function'||typeof send!=='function'||typeof session!=='string'||!session||session.length>100)throw Error('Invalid publisher');
  let last=-1;
  function packet(){return {session,...registry.snapshot()};}
  function publish(){const p=packet();if(p.revision===last)return false;send(p);last=p.revision;return true;}
  return {publish,packet};
 }
 return Object.freeze({createReplica,createPublisher});
});

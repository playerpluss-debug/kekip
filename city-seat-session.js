'use strict';
// Isolated transport adapter. Caller supplies authenticated room membership and world positions.
const {createSeatRegistry}=require('./city-seat-registry');
const {createPublisher}=require('./public/party-lab/city-seat-sync');
function createCitySeatSession({session,layout,getPlayer,canSit,range,broadcast}){
 if(typeof broadcast!=='function')throw Error('Missing broadcast');
 const registry=createSeatRegistry(layout,{getPlayer,canSit,range});
 const publisher=createPublisher(registry,session,broadcast);
 function command(id,message){
  if(typeof id!=='string'||!id||!getPlayer(id))return {ok:false,reason:'not-member'};
  if(!message||message.session!==session)return {ok:false,reason:'wrong-session'};
  if(message.action==='sit'&&typeof message.seat==='string'&&message.seat.length<=100){
   const result=registry.claim(id,message.seat);publisher.publish();return result;
  }
  if(message.action==='stand'){registry.release(id);publisher.publish();return {ok:true};}
  return {ok:false,reason:'invalid-command'};
 }
 return {command,join(id){return getPlayer(id)?publisher.packet():null;},leave(id){const changed=registry.release(id);if(changed)publisher.publish();return changed;},tick(){registry.reconcile();return publisher.publish();},snapshot:publisher.packet};
}
module.exports={createCitySeatSession};

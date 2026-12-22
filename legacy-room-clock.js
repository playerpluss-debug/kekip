'use strict';

// Archived games have no periodic work without rooms. Watch their room maps
// (and Arena's pending reward map) to arm the original cadence only when needed.
function createLegacyRoomClock({schedule=setInterval,cancel=clearInterval}={}){
 const maps=[];
 let callback=null,interval=0,handle,armed=false,closed=false,generation=0;
 const hasWork=()=>maps.some(map=>map.size>0);
 function stop(){
  if(!armed)return;
  armed=false;generation++;
  cancel(handle);handle=undefined;
 }
 function sync(){
  if(closed||!callback||!hasWork()){stop();return;}
  if(armed)return;
  armed=true;const epoch=++generation;
  try{
   handle=schedule(()=>{
    if(closed||!armed||epoch!==generation)return;
    if(!hasWork()){stop();return;}
    callback();
   },interval);
   handle?.unref?.();
  }catch(error){armed=false;throw error;}
 }
 class WatchedMap extends Map{
  set(key,value){super.set(key,value);sync();return this;}
  delete(key){const removed=super.delete(key);if(removed)sync();return removed;}
  clear(){if(this.size){super.clear();sync();}}
 }
 return{
  map(){const map=new WatchedMap();maps.push(map);return map;},
  configure(fn,ms){
   if(callback||closed)throw Error('Legacy room clock already configured or closed');
   if(typeof fn!=='function'||!Number.isFinite(ms)||ms<=0)throw TypeError('Invalid legacy room clock');
   callback=fn;interval=ms;sync();
  },
  close(){closed=true;stop();}
 };
}
module.exports={createLegacyRoomClock};

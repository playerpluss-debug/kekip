'use strict';
// Repeatable virtual clock. Loss is at the application snapshot layer,
// including a 400 ms gap. No wall-clock timings or live packets.
const {createCityRooms}=require('../city-motion-core');
const {create}=require('../public/party-lab/city-motion-client');
const {reconcile}=require('../public/party-lab/city-motion-view');
const world=require('../public/party-lab/city-world-1301');
const assert=require('node:assert/strict');
function trial(rtt,loss,replay){
 let now=0,heartbeat,serial=0,correction=0,max=0,lastInput=0,lastState=0;
 const rooms=createCityRooms({roomFor:()=>1,now:()=>now}),events=new Map(),queue=[];
 const local={x:0,y:0};
 const later=(fn,input=false)=>{
  const jitter=(serial++*13%23)-11;
  let at=now+Math.max(0,rtt/2+jitter);
  if(input)lastInput=at=Math.max(at,lastInput);else lastState=at=Math.max(at,lastState);
  queue.push({at,fn});
 };
 const socket={id:'p',io:{on(){}},connected:true,on:(k,fn)=>events.set(k,fn),timeout(){return this;},
  connect(){events.get('connect')();},emit(k,data,cb){
   if(k==='city:join'){
    const state=rooms.join('p','qa','Test');
    Object.assign(local,{x:state.players[0].x,y:state.players[0].y});
    cb(null,{ok:true,state});
   }
   if(k==='city:input')later(()=>rooms.input('p',data),true);
  }};
 const client=create({io:()=>socket,now:()=>now,schedule:fn=>{heartbeat=fn;return 1}});
 client.connect();
 for(now=0;now<12500;now+=10){
  for(let j=0;j<queue.length;)if(queue[j].at<=now)queue.splice(j,1)[0].fn();else j++;
  const phase=Math.floor(now/1250)%4;
  const x=now<10000?[1,0,-1,0][phase]:0,y=now<10000?[0,1,0,-1][phase]:0;
  client.setInput(x,y,true);
  if(now%50===0){
   heartbeat();rooms.tick(.05);
   const frame=rooms.view('p');
   if((now/50*37+11)%100>=loss&&(now<4100||now>=4500))later(()=>events.get('city:state')(frame));
  }
  world.move(local,x*.042,y*.042);
  const self=client.state.players[0],px=local.x,py=local.y;
  reconcile(local,replay?client.predict(self,world):self,world,.01,!!(x||y),client.sampleAge);
  const d=Math.hypot(px-local.x,py-local.y);
  correction+=d;max=Math.max(max,d);
 }
 const server=rooms.view('p').players[0],end=Math.hypot(server.x-local.x,server.y-local.y);
 assert.ok(end<.01,'did not converge '+end);
 return {sum:+correction.toFixed(3),max:+max.toFixed(3),end:+end.toFixed(5)};
}
for(const delay of [0,30,50,100,150,200,300,500])for(const loss of [0,1,3,5]){
 console.log(JSON.stringify({delay,loss,plain:trial(delay,loss,false),replay:trial(delay,loss,true)}));
}

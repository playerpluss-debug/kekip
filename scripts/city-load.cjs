// In-process authority + residents. No transport, database or production traffic.
const {compactPlayers}=require('../public/party-lab/city-motion-client');
const {createCityRooms}=require('../city-motion-core');
const {create}=require('../city-residents');
const {performance}=require('node:perf_hooks');
for(const n of [1,2,5,10,16,24])for(const dense of [false,true]){
 let t=100000,bytes=0;
 const world=create(),rooms=createCityRooms({now:()=>t,roomFor:()=>1,maxPlayers:24});
 for(let i=0;i<n;i++){
  rooms.join('p'+i,'u'+i,'test','gece',{},{scope:'public'});
  const a=rooms.islandMember('p'+i),b=world.all[i%world.all.length];
  if(dense){a.x=17+(i%5)*.1;a.y=16+Math.floor(i/5)*.1;}
  else{a.x=b.x;a.y=b.y;}
 }
 const ticks=[],npc=[];
 for(let k=0;k<240;k++){
  t+=50;
  let poses;const start=performance.now(),cache=new Map(),rows=new Map();
  if(k%2===0)for(let i=0;i<n;i++)rooms.input('p'+i,{seq:k,x:k%40<20?1:-1,y:0,run:true});
  rooms.tick(.05);
  const a=performance.now();
  world.step(t,rooms.islandMembers(),12);
  npc.push(performance.now()-a);
  for(const p of rooms.islandMembers()){
   let packet=rooms.view(p.id,cache);
   if(process.env.COMPACT&&k%40!==0){
    const {players,...header}=packet;
    poses??=compactPlayers(players);
    packet={...header,poses};
   }
   bytes+=Buffer.byteLength(JSON.stringify(packet));
   if(k%3===0)bytes+=Buffer.byteLength(JSON.stringify(world.snapshot(p,t,rows)));
  }
  ticks.push(performance.now()-start);
 }
 const p95=a=>+a.sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1].toFixed(3);
 console.log(JSON.stringify({n,dense,p95ms:p95(ticks),npcStepP95ms:p95(npc),jsonBytesPerSecond:Math.round(bytes/12)}));
}

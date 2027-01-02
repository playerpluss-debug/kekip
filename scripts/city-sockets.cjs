'use strict';
// Real loopback Socket.IO, no accounts or external traffic. Check mixed
// clients and deliberately discard some volatile motion updates.
const {attachCityMotion}=require('../city-motion');
const {expand}=require('../public/party-lab/city-motion-client');
const assert=require('node:assert/strict');
const sleep=require('node:timers/promises').setTimeout;
async function trial(n){
 const server=require('node:http').createServer(),io=require('socket.io')(server);
 const engine=attachCityMotion(io,{
  socketAccount:async s=>({id:s.handshake.auth.name,username:s.handshake.auth.name,onboarded:true}),
  sessionToken:()=> 'local'
 },{},{publicCity:true,readAppearance:async()=>null});
 const clients=[];
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const rows=await Promise.all(Array.from({length:n},async(_,i)=>{
   const s=require('socket.io-client').io('http://127.0.0.1:'+server.address().port+'/city-motion',
    {auth:{name:'local'+i},forceNew:true,transports:['websocket']});
   clients.push(s);
   const row={bytes:0,compact:0,full:0,dropped:0,invalid:0};
   const ack=await s.timeout(10000).emitWithAck('city:join',{version:1,compact:i===1?0:1});
   assert.ok(ack.ok,ack.error);row.state=ack.state;
   s.on('city:state',packet=>{
    row.bytes+=Buffer.byteLength(JSON.stringify(packet));
    if(packet.poses){
     row.compact++;
     if(row.compact%20===0){row.dropped++;return;}
    }else row.full++;
    const next=expand(packet,row.state);
    if(!next||next.ack<row.state.ack||!next.players.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))row.invalid++;
    else row.state=next;
   });
   return row;
  }));
  const start=performance.now();
  for(let seq=0;seq<35;seq++){
   for(const s of clients)s.emit('city:input',{x:seq===34?0:seq<17?1:-1,y:0,seq,run:true});
   await sleep(100);
  }
  await sleep(700);
  const elapsed=performance.now()-start;
  for(const [i,row] of rows.entries()){
   assert.equal(row.invalid,0);assert.equal(row.state.players.length,n);
   assert.equal(row.state.ack,34);assert.ok(row.full);
   if(i===1)assert.equal(row.compact,0);else assert.ok(row.compact>0);
  }
  const sum=k=>rows.reduce((s,r)=>s+r[k],0);
  console.log(JSON.stringify({n,ms:Math.round(elapsed),compact:sum('compact'),full:sum('full'),dropped:sum('dropped'),invalid:sum('invalid'),stateBytes:sum('bytes')}));
 }finally{clients.forEach(s=>s.disconnect());engine.close();io.close();}
}
(async()=>{for(const n of [1,2,5,10,16,24])await trial(n);})();

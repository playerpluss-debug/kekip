const {test}=require('node:test'),assert=require('node:assert/strict');
const {createServer}=require('node:http'),{Server}=require('socket.io'),{io:connect}=require('socket.io-client');
const {attachBoardSync}=require('../arena-world-sync');
const {createBoardMatch}=require('../arena-world-turns');
for(const count of [2,4,6,8])test('KEKIPOLY network · '+count+' seats, fork, reconnect and replay',async t=>{
 const players=Array.from({length:count},(_,slot)=>({id:String(slot),slot,node:1}));
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 let time=1000;
 const match=createBoardMatch({players,nodes,now:()=>time,economyRandom:lo=>lo,random:()=>6,crownRace:true,branching:true});
 const server=createServer(),io=new Server(server);
 const sync=attachBoardSync(io,{match,authorize:s=>players[s.handshake.auth.slot]});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const clients=[];
 t.after(()=>{for(const c of clients)c.disconnect();sync.close();io.close();server.close()});
 function join(slot){
  const c=connect('http://127.0.0.1:'+server.address().port+'/arena-world-lab',{auth:{slot},transports:['websocket'],reconnection:false});
  clients[slot]=c;
  return new Promise((resolve,reject)=>{c.once('board:state',resolve);c.once('connect_error',reject)});
 }
 const snapshots=await Promise.all(players.map(p=>join(p.slot)));
 const {id:matchId,turn}=snapshots[0];
 assert.deepEqual(snapshots.map(s=>s.you),players.map(p=>p.slot));
 const roll={matchId,turn};
 const call=(i,e,data)=>clients[i].timeout(2500).emitWithAck('board:'+e,data);
 assert.equal((await call(1,'roll',roll)).ok,false);
 assert.equal((await call(0,'roll',roll)).ok,true);
 time=match.snapshot().motion.fork.at+1;
 const action={...roll,action:'fork',fast:true,index:0};
 assert.ok((await call(0,'property-action',action)).ok);
 assert.equal((await call(0,'property-action',action)).ok,false);
 const states=await Promise.all(clients.map(c=>c.timeout(2500).emitWithAck('board:state-request')));
 for(const s of states)assert.deepEqual(s.motion.path,match.snapshot().motion.path);
 clients[0].disconnect();const next=await join(0);
 assert.equal(next.id,matchId);assert.deepEqual(next.motion.path,states[0].motion.path);
});

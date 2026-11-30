'use strict';
// Real localhost Socket.IO transport, test accounts only. No production database access.
const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const {Server}=require('socket.io'),{io:connect}=require('socket.io-client'),{attach}=require('../party-motion');
test('real socket transport: authenticate, join, move, isolate, disconnect',async()=>{
 const server=http.createServer(),io=new Server(server),membership=new Map([['a','r1'],['b','r1'],['c','r2']]);
 const accounts={socketAccount:async s=>{const id=s.handshake.auth.id;return membership.has(id)?{id,username:id,onboarded:true}:null;},sessionToken:()=>null};
 const parties={motionRoom:id=>membership.get(id)||null};
 const service=attach(io,accounts,parties,{readAppearance:async()=>({character:'gece',items:{}})});
 const clients=[];const wait=(s,event,check=()=>true)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>{s.off(event,fn);reject(Error('timeout '+event));},5000);function fn(d){if(!check(d))return;clearTimeout(timer);s.off(event,fn);resolve(d);}s.on(event,fn);});
 try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/party-motion';
 async function open(id){const s=connect(url,{autoConnect:false,forceNew:true,auth:{id},transports:['websocket'],reconnection:false});clients.push(s);const ready=wait(s,'connect');s.connect();await ready;return s;}
 async function join(s){return new Promise((r,j)=>s.timeout(5000).emit('motion:join',{},(e,d)=>e?j(e):r(d)));}
 const denied=connect(url,{autoConnect:false,forceNew:true,auth:{id:'unauthorized'},transports:['websocket'],reconnection:false});clients.push(denied);const failure=wait(denied,'connect_error');denied.connect();assert.match((await failure).message,/KEKIP/);
 const a=await open('a'),b=await open('b'),c=await open('c');const av=await join(a),bv=await join(b),cv=await join(c);
 assert.equal(bv.players.length,2);assert.equal(cv.players.length,1);const duplicate=await open('a');assert.ok((await join(duplicate)).error);duplicate.disconnect();service.disconnectSession(null);assert.equal(a.connected,true);const start=av.players.find(p=>p.id===av.self).x;
 const moved=wait(b,'motion:state',d=>d.players.some(p=>p.id===av.self&&p.x>start));a.emit('motion:input',{seq:0,x:1,y:0,run:false});await moved;
 const ended=wait(b,'motion:ended');membership.delete('b');await ended;const alone=await wait(a,'motion:state',d=>d.players.length===1);assert.equal(alone.players.length,1);
 }finally{for(const s of clients)s.disconnect();service.close();await new Promise(r=>io.close(r));}
});

'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const {Server}=require('socket.io'),{io:connect}=require('socket.io-client');
const {attachCityMotion}=require('../city-motion'),{VERSION}=require('../city-motion-core');
test('City real transport: party isolation, version, duplicate, movement, session revocation and reconnect',async()=>{
 const httpServer=http.createServer(),io=new Server(httpServer);
 const members=new Map([['a','party1'],['b','party1'],['c','party2']]);
 const accounts={socketAccount:async s=>members.has(s.handshake.auth.id)?{id:s.handshake.auth.id,username:s.handshake.auth.id,onboarded:true}:null,sessionToken:req=>req.get('x-qa-token')};
 const parties={motionRoom:id=>members.get(id)||null};
 const wardrobe=require('../home-wardrobe'),initial={...wardrobe.defaults(),hair:{style:'longNatural',color:'original'},face:{iris:'sapphire',shape:'almond',brow:'arch'}},changed={...initial,hair:{style:'bobNatural',color:'silver'},face:{iris:'amethyst',shape:'open',brow:'soft'}};
 const service=attachCityMotion(io,accounts,parties,{readAppearance:async a=>({character:a.id==='b'?'golge':'gece'}),readLook22:async()=>({}),readLook3d:async a=>a.id==='a'?initial:null});
 const clients=[];
 const wait=(s,event,predicate=()=>true)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{s.off(event,handler);reject(Error('timeout '+event));},6000);
  function handler(data){if(!predicate(data))return;clearTimeout(timer);s.off(event,handler);resolve(data);}
  s.on(event,handler);
 });
 try{
  await new Promise(r=>httpServer.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+httpServer.address().port+'/city-motion';
  function client(id,token='token-'+id){const s=connect(url,{autoConnect:false,forceNew:true,auth:{id},extraHeaders:{'x-qa-token':token},transports:['websocket'],reconnection:false});clients.push(s);return s;}
  async function open(id){const s=client(id);const ready=wait(s,'connect');s.connect();await ready;return s;}
  const join=(s,version=VERSION)=>new Promise((r,j)=>s.timeout(5000).emit('city:join',{version},(e,d)=>e?j(e):r(d)));
  const denied=client('unknown');const rejected=wait(denied,'connect_error');denied.connect();assert.match((await rejected).message,/KEKIP/);
  const noToken=client('a','');const missing=wait(noToken,'connect_error');noToken.connect();await missing;
  const a=await open('a'),b=await open('b'),c=await open('c');
  assert.equal((await join(a,VERSION+1)).ok,false);
  const av=await join(a),bv=await join(b),cv=await join(c);
  assert.equal(av.ok,true);assert.equal(bv.ok,true);assert.equal(cv.ok,true);
  assert.equal(bv.state.players.length,2);assert.equal(cv.state.players.length,1);
  assert.equal(bv.state.players.find(p=>p.id===bv.state.self).character,'golge');
  const remote=bv.state.players.find(p=>p.id===av.state.self);assert.deepEqual(remote.look3d,initial);assert.equal(remote.look3dRevision,0);
  assert.equal(cv.state.players.some(p=>p.id===av.state.self),false);
  assert.equal(service.updateLook3d('a','golge',changed),false);
  const updated=wait(b,'city:state',d=>d.players.some(p=>p.id===av.state.self&&p.look3dRevision===1));
  assert.equal(service.updateLook3d('a','gece',changed),true);
  assert.deepEqual((await updated).players.find(p=>p.id===av.state.self).look3d,changed);
  assert.equal(service.updateLook3d('a','gece',changed),false);
  const dup=await open('a');assert.equal((await join(dup)).ok,false);dup.disconnect();
  const start=av.state.players.find(p=>p.id===av.state.self);
  const moved=wait(b,'city:state',d=>d.players.some(p=>p.id===start.id&&Math.hypot(p.x-start.x,p.y-start.y)>.01));
  a.emit('city:input',{seq:0,x:1,y:0,run:false});await moved;
  a.emit('city:input',{seq:1,x:0,y:0,run:false});
  const idle=await wait(a,'city:state',d=>d.ack===1&&d.players.find(p=>p.id===d.self)?.mode==='idle');
  assert.equal(idle.players.length,2);
  const leave=wait(b,'disconnect');const alone=wait(a,'city:state',d=>d.players.length===1);
  service.disconnectSession('token-b');await leave;await alone;
  const rejoin=await open('b');assert.equal((await join(rejoin)).state.players.length,2);
  const ended=wait(rejoin,'city:ended');members.delete('b');await ended;
  assert.equal((await wait(a,'city:state',d=>d.players.length===1)).players.length,1);
 }finally{for(const s of clients)s.disconnect();service.close();await new Promise(r=>io.close(r));}
});

test('public city: no party required, private scope isolated, reconnect preserves position',async()=>{
 const httpServer=http.createServer(),io=new Server(httpServer);
 const accounts={socketAccount:async s=>['a','b','c'].includes(s.handshake.auth.id)?{id:s.handshake.auth.id,username:s.handshake.auth.id,onboarded:true}:null,sessionToken:req=>req.get('x-qa-token')};
 const parties={motionRoom:id=>id==='c'?'private':null};
 const service=attachCityMotion(io,accounts,parties,{publicCity:true,readAppearance:async()=>({character:'gece'}),readLook22:async()=>({})});
 const clients=[];
 const wait=(s,event,predicate=()=>true)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{s.off(event,handler);reject(Error('timeout '+event));},6000);
  function handler(data){if(!predicate(data))return;clearTimeout(timer);s.off(event,handler);resolve(data);}
  s.on(event,handler);
 });
 try{
  await new Promise(r=>httpServer.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+httpServer.address().port+'/city-motion';
  async function open(id){const s=connect(url,{autoConnect:false,forceNew:true,auth:{id},extraHeaders:{'x-qa-token':'token-'+id},transports:['websocket'],reconnection:false});clients.push(s);const ready=wait(s,'connect');s.connect();await ready;return s;}
  const join=(s,scope='public')=>new Promise((r,j)=>s.timeout(5000).emit('city:join',{version:VERSION,scope},(e,d)=>e?j(e):r(d)));
  const a=await open('a'),b=await open('b'),c=await open('c');
  const av=await join(a);assert.equal(av.ok,true);assert.equal((await join(b)).state.players.length,2);
  assert.equal((await join(c,'party')).state.players.length,1);
  const start=av.state.players.find(p=>p.id===av.state.self);
  const moved=wait(a,'city:state',d=>d.players.some(p=>p.id===d.self&&Math.hypot(p.x-start.x,p.y-start.y)>.05));
  a.emit('city:input',{seq:0,x:1,y:0,run:false});await moved;
  const stopped=wait(a,'city:state',d=>d.ack===1&&d.players.find(p=>p.id===d.self)?.mode==='idle');
  a.emit('city:input',{seq:1,x:0,y:0,run:false});
  const position=(await stopped).players.find(p=>p.id===a.id);
  const gone=wait(b,'city:state',d=>d.players.length===1);
  a.io.engine.close();await gone;
  const resumed=await open('a'),joined=await join(resumed);assert.equal(joined.ok,true);
  const self=joined.state.players.find(p=>p.id===joined.state.self);
  assert.equal(self.x,position.x);assert.equal(self.y,position.y);assert.equal(self.mode,'idle');
  assert.equal(joined.state.players.length,2);
 }finally{for(const s of clients)s.disconnect();service.close();await new Promise(r=>io.close(r));}
});

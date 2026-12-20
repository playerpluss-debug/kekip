'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const {Server}=require('socket.io'),{io:client}=require('socket.io-client');
const {attachArenaWorldLive}=require('../arena-world-live');
test('private live rooms isolate matches, authorize roster and reconnect', {timeout:30000},async()=>{
 let now=10000;const server=http.createServer(),io=new Server(server);const sockets=[];
 const accounts={socketAccount:async s=>{const id=s.handshake.auth.user;if(!['a','b','c','d','e'].includes(id))throw Error('unauthorized');return {id,username:'Oyuncu '+id,onboarded:true}},sessionToken:r=>r.get('cookie')};
 const service=attachArenaWorldLive(io,accounts,{now:()=>now,readChatStyle:async a=>a.id==='a'?'chat_neon_prism':'default'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const open=(ns,user)=>new Promise((resolve,reject)=>{const s=client(base+ns,{forceNew:true,reconnection:false,auth:{user},timeout:4000});sockets.push(s);s.on('arena:state',r=>s.lobby=r);s.on('board:state',r=>s.board=r);s.once('connect',()=>resolve(s));s.once('connect_error',reject);});
 const cmd=(s,event,body)=>{now+=300;return new Promise((resolve,reject)=>s.timeout(4000).emit(event,body,(err,r)=>err?reject(err):resolve(r)))};
 const board=s=>new Promise((resolve,reject)=>s.timeout(4000).emit('board:state-request',(err,r)=>err?reject(err):resolve(r)));
 try{
  await assert.rejects(open('/arena-world-lobby','unknown'));
  const [a,b,c,d,e]=await Promise.all(['a','b','c','d','e'].map(id=>open('/arena-world-lobby',id)));
  const r1=(await cmd(a,'arena:create',{maxRounds:10})).room,r2=(await cmd(c,'arena:create',{maxRounds:15})).room;
  assert.notEqual(r1.code,r2.code);assert.equal((await cmd(b,'arena:join',{code:r1.code})).ok,true);assert.equal((await cmd(d,'arena:join',{code:r2.code})).ok,true);
  const messages=[];b.on('arena:chat',v=>messages.push(v));c.on('arena:chat',()=>messages.push('leak'));
  assert.ok((await cmd(a,'arena:chat',{text:'Merhaba'})).ok);
  assert.ok(!(await cmd(a,'arena:chat',{text:'Tekrar'})).ok);
  await new Promise(r=>setTimeout(r,50));assert.deepEqual(messages.map(m=>m.text),['Merhaba']);
  assert.equal((await cmd(b,'arena:start',{})).error,'HOST_ONLY');
  for(const [s,ch] of [[a,'gece'],[b,'golge'],[c,'golge'],[d,'gece']])assert.equal((await cmd(s,'arena:ready',{ready:true,character:ch})).ok,true);
  assert.equal((await cmd(a,'arena:start',{})).ok,true);assert.equal((await cmd(c,'arena:start',{})).ok,true);
  await assert.rejects(open('/arena-world-match-'+r1.code,'e'));await assert.rejects(open('/arena-world-match-'+r2.code,'a'));
  const [ma,mb,mc,md]=await Promise.all([[r1,'a'],[r1,'b'],[r2,'c'],[r2,'d']].map(([r,u])=>open('/arena-world-match-'+r.code,u)));
  const x=await board(ma),y=await board(mc);assert.notEqual(x.id,y.id);assert.equal(x.maxRounds,10);assert.equal(y.maxRounds,15);assert.deepEqual(x.players.map(p=>p.name),['Oyuncu a','Oyuncu b']);assert.equal(x.players[1].appearance.character,'golge');
  assert.equal((await cmd([ma,mb][x.activeSlot],'board:roll',{matchId:x.id,turn:x.turn})).error,'OPENING');
  const chat=new Promise(resolve=>mb.once('board:chat',resolve));
  assert.ok((await cmd(ma,'board:chat',{text:'Selam',style:'chat_gold'})).ok);
  assert.equal((await chat).style,'chat_neon_prism');
  await cmd(ma,'board:loaded',{});await cmd(mb,'board:loaded',{});
  const openingState=await board(ma),opening=openingState.opening;
  const unlocked=[ma,mb].map(socket=>new Promise(resolve=>{
   function seen(s){if(!s.opening){socket.off('board:state',seen);resolve(s)}}
   socket.on('board:state',seen);
  }));
  assert.equal(opening.loaded,2);now=opening.start+opening.duration+1;
  await new Promise(resolve=>setTimeout(resolve,160));
  assert.equal((await board(ma)).opening,null);
  for(const state of await Promise.all(unlocked)){
   assert.ok(state.streamSequence>openingState.streamSequence);
   assert.equal(state.turn,openingState.turn);
   assert.equal(state.activeSlot,openingState.activeSlot);
   assert.deepEqual(state.economy.crowns,openingState.economy.crowns);
  }
  assert.equal((await cmd([mb,ma][x.activeSlot],'board:roll',{matchId:x.id,turn:x.turn})).ok,false);assert.equal((await cmd([ma,mb][x.activeSlot],'board:roll',{matchId:x.id,turn:x.turn})).ok,true);assert.equal((await board(mc)).phase,'await-roll');
  ma.disconnect();const ma2=await open('/arena-world-match-'+r1.code,'a');assert.equal((await board(ma2)).id,x.id);assert.equal((await board(ma2)).you,0);
  service.disconnectAccount('a');await new Promise(r=>setTimeout(r,100));assert.equal(ma2.connected,false);assert.equal(mc.connected,true);assert.equal(md.connected,true);assert.equal(e.connected,true);
 }finally{for(const s of sockets)s.disconnect();service.close();await new Promise(r=>io.close(r));}
});

for(const [count,maxRounds] of [[2,20],[4,10],[6,15],[8,15]])test('production lobby and board reconnect across '+count+' real Socket.IO seats and '+maxRounds+' rounds', {timeout:30000},async()=>{
 let now=10000;const server=http.createServer(),io=new Server(server),sockets=[];
 const ids=Array.from({length:count},(_,i)=>'player'+i);
 const accounts={socketAccount:async s=>ids.includes(s.handshake.auth.user)?{id:s.handshake.auth.user,username:s.handshake.auth.user,onboarded:true}:null};
 const service=attachArenaWorldLive(io,accounts,{now:()=>now,readAppearance:async()=>null,readChatStyle:async()=>null});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const connect=(ns,user)=>new Promise((resolve,reject)=>{
  const s=client(base+ns,{forceNew:true,reconnection:false,auth:{user},timeout:4000});
  sockets.push(s);s.once('connect',()=>resolve(s));s.once('connect_error',reject);
 });
 const call=(s,event,...args)=>new Promise((resolve,reject)=>s.timeout(4000).emit(event,...args,(err,r)=>err?reject(err):resolve(r)));
 const cmd=(s,event,body)=>{now+=300;return call(s,event,body)};
 const board=s=>call(s,'board:state-request');
 try{
  const lobby=await Promise.all(ids.map(id=>connect('/arena-world-lobby',id)));
  const room=(await cmd(lobby[0],'arena:create',{maxRounds})).room;
  assert.ok(room?.code);
  for(const s of lobby.slice(1))assert.ok((await cmd(s,'arena:join',{code:room.code})).ok);
  for(const s of lobby)assert.ok((await cmd(s,'arena:ready',{ready:true,character:'gece'})).ok);
  assert.ok((await cmd(lobby[0],'arena:start',{})).ok);
  const ns='/arena-world-match-'+room.code;
  const playing=await Promise.all(ids.map(id=>connect(ns,id)));
  for(const s of playing)assert.ok((await call(s,'board:loaded',{})).ok);
  const opening=await board(playing[0]);assert.equal(opening.opening.loaded,count);
  assert.equal(opening.maxRounds,maxRounds);
  assert.equal(opening.players.filter(p=>p.online).length,count);
  const start=opening.opening.start+opening.opening.duration;
  now=start+1;
  // Wait for the real transport interval rather than assuming a fixed socket delay.
  let state;
  for(let tries=0;tries<30;tries++){
   state=await board(playing[0]);if(!state.opening)break;
   await new Promise(r=>setTimeout(r,25));
  }
  assert.equal(state.opening,null);
  const slot=state.activeSlot,old=playing[slot];
  const disconnected=new Promise(resolve=>old.once('disconnect',resolve));
  const replacement=await connect(ns,ids[slot]);
  await disconnected;
  const restored=await board(replacement);
  assert.equal(restored.id,state.id);assert.equal(restored.you,slot);assert.equal(restored.turn,state.turn);
  assert.equal(restored.players.filter(p=>p.online).length,count);
  const other=playing[(slot+1)%count];
  assert.equal((await call(other,'board:roll',{matchId:state.id,turn:state.turn})).ok,false);
  assert.equal((await call(replacement,'board:roll',{matchId:state.id,turn:state.turn})).ok,true);
  assert.equal((await call(replacement,'board:roll',{matchId:state.id,turn:state.turn})).ok,false);
 }finally{for(const s of sockets)s.disconnect();service.close();await new Promise(r=>io.close(r));}
});

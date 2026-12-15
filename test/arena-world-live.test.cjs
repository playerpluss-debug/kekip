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
  const r1=(await cmd(a,'arena:create',{maxRounds:12})).room,r2=(await cmd(c,'arena:create',{maxRounds:16})).room;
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
  const x=await board(ma),y=await board(mc);assert.notEqual(x.id,y.id);assert.equal(x.maxRounds,12);assert.equal(y.maxRounds,16);assert.deepEqual(x.players.map(p=>p.name),['Oyuncu a','Oyuncu b']);assert.equal(x.players[1].appearance.character,'golge');
  assert.equal((await cmd(ma,'board:roll',{matchId:x.id,turn:x.turn})).error,'OPENING');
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
  assert.equal((await cmd(mb,'board:roll',{matchId:x.id,turn:x.turn})).ok,false);assert.equal((await cmd(ma,'board:roll',{matchId:x.id,turn:x.turn})).ok,true);assert.equal((await board(mc)).phase,'await-roll');
  ma.disconnect();const ma2=await open('/arena-world-match-'+r1.code,'a');assert.equal((await board(ma2)).id,x.id);assert.equal((await board(ma2)).you,0);
  service.disconnectAccount('a');await new Promise(r=>setTimeout(r,100));assert.equal(ma2.connected,false);assert.equal(mc.connected,true);assert.equal(md.connected,true);assert.equal(e.connected,true);
 }finally{for(const s of sockets)s.disconnect();service.close();await new Promise(r=>io.close(r));}
});

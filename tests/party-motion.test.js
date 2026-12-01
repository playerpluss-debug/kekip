'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createPartyService}=require('../party'),{createRooms}=require('../party-motion-core');
const E=require('../public/party-lab/party-engine-600'),M=require('../public/party-lab/party-map-610');
test('actual movement engine and existing party membership across timeout, leave, isolation',async()=>{
 let t=100000,serial=0;const id=()=>('00000000-0000-4000-8000-'+String(++serial).padStart(12,'0'));
 const P=createPartyService({},{now:()=>t,id});
 const a={id:'a',username:'gece'},b={id:'b',username:'golge'},c={id:'c',username:'other'};
 const db={query:async(_sql,params)=>({rows:params[1]==='golge'?[b]:params[1]==='gece'?[a]:[]})};
 await P.run(db,a,'create',{username:a.username});await P.run(db,c,'create',{username:c.username});
 await P.run(db,a,'invite',{username:a.username,target:b.username});
 const inv=(await P.run(db,b,'state')).invites[0];await P.run(db,b,'accept',{username:b.username,id:inv.id});
 const R=createRooms(E,M,{now:()=>t,roomFor:id=>P.motionRoom(id),keepAlive:(id,key)=>{if(P.motionRoom(id)===key)P.motionRoom(id,true);}});
 const A=R.join('sa',a.id,a.username,null),B=R.join('sb',b.id,b.username,null);R.join('sc',c.id,c.username,null);
 assert.equal(A.players.length,1);assert.equal(B.players.length,2);assert.equal(R.view('sc').players.length,1);
 assert.throws(()=>R.join('other',a.id,a.username,null));assert.throws(()=>R.join('stranger','z','stranger',null));
 const start=R.view('sa').players.find(p=>p.id==='sa').x;
 for(let i=0;i<500;i++){t+=50;assert.equal(R.input('sa',{seq:i,x:i<10?1:0,y:0,run:false}),true);R.input('sb',{seq:i,x:0,y:0,run:false});R.tick(.05);}
 assert.ok(P.voiceRoom(a.id));assert.ok(P.voiceRoom(b.id));assert.equal(R.view('sa').players.length,2);
 assert.equal(R.view('sa').players.find(p=>p.id==='sa').x,start+62.5);
 assert.equal(R.input('sa',{seq:499,x:1,y:0,run:false}),false);
 assert.equal(R.input('sa',{seq:501,x:Infinity,y:0,run:false}),false);
 await P.run(db,b,'leave',{username:b.username});t+=50;R.tick(.05);assert.equal(R.view('sb'),null);assert.equal(R.view('sa').players.length,1);
 t+=50;assert.equal(R.input('sa',{seq:502,x:1,y:0,run:false}),true);R.tick(.05);t+=1600;R.tick(.05);
 const stopped=R.view('sa').players.find(p=>p.id==='sa');assert.equal(stopped.mode,'idle');
 t+=16000;R.tick(.05);assert.equal(R.view('sa'),null);
});
test('neutral input stops movement inside the rate limit without admitting new movement',()=>{
 let t=100000;
 const rooms=createRooms(E,M,{now:()=>t,roomFor:()=> 'room'});
 const start=rooms.join('socket','owner','Gece',null).players[0].x;
 const send=(seq,x,y=0,run=false)=>rooms.input('socket',{seq,x,y,run});

 assert.equal(send(0,1),true);
 t+=10;
 assert.equal(send(1,-1),false);
 assert.equal(send(2,0,0,true),true);
 assert.equal(send(1,-1),false);
 assert.equal(send(3,0),false);
 rooms.tick(.05);
 assert.equal(rooms.view('socket').ack,2);
 assert.equal(rooms.view('socket').players[0].x,start);
 assert.equal(rooms.view('socket').players[0].mode,'idle');

 t+=19;
 assert.equal(send(4,1),false);
 t++;
 assert.equal(send(4,1),true);
 rooms.tick(.05);
 assert.ok(rooms.view('socket').players[0].x>start);
});

test('tick views share public room state and preserve player-specific fields',()=>{
 const rooms=createRooms(E,M,{now:()=>100000,roomFor:id=>id==='outside'?'other':'party'});
 for(const id of ['a','b','c','outside'])rooms.join(id,id,id,null);
 rooms.input('a',{seq:7,x:0,y:0,run:false});
 rooms.action('a',{action:'request',target:'c',kind:'highfive'});
 const batch=new Map();
 const a=rooms.view('a',batch),b=rooms.view('b',batch),outside=rooms.view('outside',batch);
 assert.strictEqual(a.players,b.players);
 assert.strictEqual(a.objects,b.objects);
 assert.deepEqual(a,rooms.view('a'));
 assert.deepEqual(b,rooms.view('b'));
 assert.notStrictEqual(a.nearby,b.nearby);
 assert.equal(a.invite?.to,'c');
 assert.deepEqual(rooms.view('c',batch).invite,a.invite);
 assert.equal(b.invite,null);
 assert.equal(outside.invite,null);
 assert.equal(a.ack,7);
 assert.equal(b.ack,-1);
 assert.deepEqual(outside.players.map(player=>player.id),['outside']);
 rooms.leave('c');
 assert.equal(rooms.view('a',new Map()).players.length,2);
});

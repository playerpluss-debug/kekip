'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {attachArena}=require('../arena');

function harness(){
 let time=1000,update;
 const namespace={sockets:new Map(),use(handler){this.auth=handler;},on(_event,handler){this.connect=handler;}};
 const records=[];
 attachArena({of:name=>{assert.equal(name,'/arena');return namespace;}},{
  socketAccount:async socket=>({id:socket.user,username:socket.user}),
  sessionToken:()=>null,
  recordGameResults:async(...args)=>{records.push(args);return {cards:args[2].filter(row=>row.result.complete).map(row=>row.accountId)};}
 },{now:()=>time,random:()=>0,schedule:handler=>{update=handler;return null;}});
 async function connect(user,id=user){
  const events=new Map(),out=[];
  const socket={
   id,user,data:{},request:{headers:{}},
   on:(event,handler)=>events.set(event,handler),
   emit:(event,data)=>out.push({event,data:structuredClone(data)})
  };
  await new Promise((resolve,reject)=>namespace.auth(socket,e=>e?reject(e):resolve()));
  namespace.sockets.set(id,socket);
  namespace.connect(socket);
  return {
   out,
   latest:()=>out.findLast(item=>item.event==='arena:state')?.data,
   send:(event,payload={})=>new Promise(resolve=>events.get('arena:'+event)(payload,resolve)),
   disconnect:()=>{namespace.sockets.delete(id);events.get('disconnect')();}
  };
 }
 return {connect,records,now:()=>time,tick(t){time=t;update();},move(t){time=t;}};
}

async function setUp(h,count){
 const players=await Promise.all(Array.from({length:count},(_,i)=>h.connect('p'+i)));
 const code=(await players[0].send('create')).code;
 for(const player of players.slice(1))assert.equal((await player.send('join',{code})).ok,true);
 assert.deepEqual(players[0].latest().settings.games,['reflex','color','length','cups','timing']);
 assert.equal(players[0].latest().settings.rounds,6);
 assert.equal(players[0].latest().settings.memoryRounds,7);
 return {players,code};
}

for(const count of [2,4])test(count+'-player complete memory game, private answer phase and reconnect',async()=>{
 const h=harness(),{players,code}=await setUp(h,count);
 const host=players[0];
 const settings={games:['number_memory'],memoryRounds:5,memoryAnswerSeconds:20};
 assert.equal((await players[1].send('games',settings)).ok,false);
 for(const invalid of [null,7.5,'7'])assert.equal((await host.send('games',{...settings,memoryRounds:invalid})).ok,false);
 assert.equal((await host.send('games',settings)).ok,true);
 assert.equal((await players[1].send('start')).ok,false);
 assert.equal((await host.send('start')).ok,true);
 const secondTab=await h.connect('p1','other-tab');
 assert.equal((await secondTab.send('join',{code})).ok,false);
 for(let number=1;number<=5;number++){
  const digits=number+2,secret='0'.repeat(digits);
  const prep=host.latest().challenge;
  assert.equal(prep.digits,digits);
  assert.equal(prep.number,undefined);
  assert.equal((await host.send('action',{round:number,answer:secret})).ok,false);
  h.tick(prep.startsAt);
  const preview=host.latest().challenge;
  for(const player of players)assert.equal(player.latest().challenge.number,secret);
  assert.equal((await host.send('action',{round:number,answer:secret})).ok,false);
  h.tick(preview.previewEndsAt);
  const phase=host.latest().challenge;
  assert.equal(phase.endsAt-phase.answerStartsAt,20_000);
  for(const player of players){
   assert.equal(player.latest().challenge.number,undefined);
   assert.equal(player.latest().memorySummary,undefined);
  }
  h.tick(phase.answerStartsAt+1500);
  assert.equal((await host.send('action',{round:number,answer:secret,score:1000})).ok,false);
  assert.equal((await host.send('action',{round:number,answer:{length:digits}})).ok,false);
  assert.deepEqual(await players[1].send('action',{round:number,answer:secret}),{ok:true,press:{kind:'answer'}});
  if(number===2){
   players[1].disconnect();
   players[1]=await h.connect('p1','returning-tab');
   assert.equal((await players[1].send('resume')).ok,true);
   const resumed=players[1].latest().challenge;
   assert.equal(resumed.endsAt,phase.endsAt);
   assert.equal(resumed.number,undefined);
   assert.deepEqual(resumed.press,{kind:'answer'});
  }
  assert.equal((await players[1].send('action',{round:number,answer:secret})).ok,false);
  for(const [i,player] of players.entries()){
   if(i===1)continue;
   assert.deepEqual(await player.send('action',{round:number,answer:secret}),{ok:true,press:{kind:'answer'}});
  }
  h.tick(h.now()+40);
  const summary=host.latest();
  assert.equal(summary.phase,'summary');
  assert.equal(summary.challenge,null);
  assert.equal(summary.memorySummary.number,secret);
  assert.deepEqual(summary.memorySummary.entries.map(entry=>entry.answer),Array(count).fill(secret));
  assert.ok(summary.players.every(player=>player.total===summary.players[0].total));
  h.tick(summary.deadline);
 }
 assert.equal(host.latest().phase,'final');
 assert.equal(host.latest().memorySummary,undefined);
 assert.ok(host.latest().results.standings.every(row=>row.rank===1));
 await new Promise(setImmediate);
 assert.equal(h.records.length,1);
 const [game,id,rows,transaction,cards]=h.records[0];
 assert.equal(game,'arena');
 assert.equal(id,host.latest().results.id);
 assert.equal(rows.length,count);
 assert.equal(transaction,null);
 assert.equal(cards,true);
 assert.ok(rows.every(row=>row.result.complete&&!row.result.win&&row.result.rounds===5));
 assert.ok(host.out.some(event=>event.event==='arena:card'));
});

test('leaving an active memory match records a forfeit without paying a reward for it',async()=>{
 const h=harness(),{players:[host,guest]}=await setUp(h,2);
 assert.equal((await host.send('games',{games:['number_memory']})).ok,true);
 assert.equal(host.latest().settings.rounds,7);
 await host.send('start');
 await guest.send('leave');
 const final=host.latest();
 assert.equal(final.phase,'final');
 assert.equal(final.results.cancelled,false);
 assert.deepEqual(final.results.standings.map(p=>[p.username,p.rank,!!p.forfeit]),[['p0',1,false],['p1',2,true]]);
 h.tick(h.now());
 await new Promise(setImmediate);
 assert.equal(h.records.length,1);
 assert.deepEqual(h.records[0][2].map(row=>[row.accountId,row.result.complete,row.result.forfeit,row.result.win]),[['p1',false,true,false]]);
});

test('answer cutoff is absolute even before the update loop, and the socket event budget is shared',async()=>{
 const h=harness(),{players:[host,guest]}=await setUp(h,2);
 await host.send('games',{games:['number_memory']});
 await host.send('start');
 h.tick(host.latest().challenge.startsAt);
 h.tick(host.latest().challenge.previewEndsAt);
 const {acceptUntil}=host.latest().challenge;
 h.move(acceptUntil);
 assert.equal((await host.send('action',{round:1,answer:'000'})).ok,false);
 for(let i=0;i<15;i++)assert.equal((await guest.send('resume')).ok,true);
 assert.match((await guest.send('action',{round:1,answer:'000'})).error,/Çok hızlı/);
 h.tick(acceptUntil);
 assert.equal(host.latest().phase,'summary');
 assert.deepEqual(host.latest().memorySummary.entries.map(entry=>entry.answer),[null,null]);
});

test('expired reserved seat cannot erase the other player’s eligible result',async()=>{
 const h=harness(),{players:[host,guest]}=await setUp(h,2);
 await host.send('games',{games:['number_memory']});
 await host.send('start');
 for(let number=1;number<=4;number++){
  h.tick(host.latest().challenge.startsAt);
  const preview=host.latest().challenge;
  h.tick(preview.previewEndsAt);
  h.tick(h.now()+900);
  for(const player of [host,guest])
   assert.equal((await player.send('action',{round:number,answer:preview.number})).ok,true);
  h.tick(h.now()+40);
  h.tick(host.latest().deadline);
 }
 guest.disconnect();
 h.tick(h.now()+90_000);
 await new Promise(setImmediate);
 assert.deepEqual(h.records[0][2].map(row=>[row.accountId,row.result.complete,!!row.result.forfeit,row.result.win]),[
  ['p0',true,false,true],['p1',false,true,false]
 ]);
 const returned=await h.connect('p1','late-return');
 assert.equal((await returned.send('resume')).ok,false);
});

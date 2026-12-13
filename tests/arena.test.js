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
 assert.deepEqual(players[0].latest().settings.games,['reflex','color','length','cups','timing','number_memory','color_conflict','change_detect','target_hunt']);
 assert.equal(players[0].latest().settings.rounds,11);
 return {players,code};
}

for(const count of [2,4])test(count+'-player complete memory game, private answer phase and reconnect',async()=>{
 const h=harness(),{players,code}=await setUp(h,count);
 const host=players[0];
 const settings={games:['number_memory']};
 assert.equal((await players[1].send('games',settings)).ok,false);
 assert.equal((await host.send('games',settings)).ok,true);
 assert.equal((await players[1].send('start')).ok,false);
 assert.equal((await host.send('start')).ok,true);
 const secondTab=await h.connect('p1','other-tab');
 assert.equal((await secondTab.send('join',{code})).ok,false);
 for(let number=1;number<=3;number++){
  const digits=number+6;
  const prep=host.latest().challenge;
  assert.equal(prep.digits,digits);
  assert.equal(prep.number,undefined);
  assert.equal((await host.send('action',{round:number,answer:'0'.repeat(digits)})).ok,false);
  h.tick(prep.startsAt);
  const preview=host.latest().challenge,secret=preview.number;
  assert.equal(preview.previewEndsAt-preview.previewStartsAt,3000);
  for(const player of players)assert.equal(player.latest().challenge.number,secret);
  assert.equal((await host.send('action',{round:number,answer:secret})).ok,false);
  h.tick(preview.previewEndsAt);
  const phase=host.latest().challenge,matchToken=phase.matchToken;
  assert.equal(typeof matchToken,'string');
  assert.equal(phase.endsAt-phase.answerStartsAt,10_000);
  for(const player of players){
   assert.equal(player.latest().challenge.number,undefined);
   assert.equal(player.latest().memorySummary,undefined);
  }
  h.tick(phase.answerStartsAt+1500);
  assert.equal((await host.send('action',{round:number,answer:secret,matchToken,score:1000})).ok,false);
  assert.equal((await host.send('action',{round:number,answer:{length:digits},matchToken})).ok,false);
  assert.deepEqual(await players[1].send('action',{round:number,answer:secret,matchToken}),{ok:true,press:{kind:'answer'}});
  if(number===2){
   players[1].disconnect();
   players[1]=await h.connect('p1','returning-tab');
   assert.equal((await players[1].send('resume')).ok,true);
   const resumed=players[1].latest().challenge;
   assert.equal(resumed.endsAt,phase.endsAt);
   assert.equal(resumed.number,undefined);
   assert.deepEqual(resumed.press,{kind:'answer'});
  }
  assert.equal((await players[1].send('action',{round:number,answer:secret,matchToken})).ok,false);
  for(const [i,player] of players.entries()){
   if(i===1)continue;
   assert.deepEqual(await player.send('action',{round:number,answer:secret,matchToken}),{ok:true,press:{kind:'answer'}});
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
 assert.ok(rows.every(row=>row.result.complete&&!row.result.win&&row.result.rounds===3));
 assert.ok(host.out.some(event=>event.event==='arena:card'));
});

test('leaving an active memory match records a forfeit without paying a reward for it',async()=>{
 const h=harness(),{players:[host,guest]}=await setUp(h,2);
 assert.equal((await host.send('games',{games:['number_memory']})).ok,true);
 assert.equal(host.latest().settings.rounds,3);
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
 const {acceptUntil,matchToken}=host.latest().challenge;
 h.move(acceptUntil);
 assert.equal((await host.send('action',{round:1,answer:'0000000',matchToken})).ok,false);
 for(let i=0;i<15;i++)assert.equal((await guest.send('resume')).ok,true);
 assert.match((await guest.send('action',{round:1,answer:'0000000',matchToken})).error,/Çok hızlı/);
 h.tick(acceptUntil);
 assert.equal(host.latest().phase,'summary');
 assert.deepEqual(host.latest().memorySummary.entries.map(entry=>entry.answer),[null,null]);
});

test('expired reserved seat cannot erase the other player’s eligible result',async()=>{
 const h=harness(),{players:[host,guest]}=await setUp(h,2);
 await host.send('games',{games:['number_memory']});
 await host.send('start');
 for(let number=1;number<=3;number++){
  h.tick(host.latest().challenge.startsAt);
  const preview=host.latest().challenge;
  h.tick(preview.previewEndsAt);
  h.tick(h.now()+1500);
  for(const player of [host,guest])
   assert.equal((await player.send('action',{round:number,answer:preview.number,matchToken:host.latest().challenge.matchToken})).ok,true);
  h.tick(h.now()+40);
  if(number<3)h.tick(host.latest().deadline);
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

test('cups streaming shares a timeline, rejects forged input and keeps equal scores for correct players',async()=>{
 const h=harness(),{players}=await setUp(h,2),[a,b]=players;
 assert.equal((await a.send('games',{games:['cups']})).ok,true);
 assert.equal((await a.send('start')).ok,true);
 const prepare=a.latest().challenge;
 h.tick(prepare.startsAt);
 const preview=a.latest().challenge;
 assert.equal(preview.ballSlot,b.latest().challenge.ballSlot);
 assert.equal((await a.send('action',{round:1,choice:0})).ok,false);
 h.tick(preview.previewEndsAt);
 const mix=a.latest().challenge;
 assert.ok(mix.swaps.length>=2&&mix.swaps.length<10);
 assert.deepEqual(a.latest().challenge.swaps,b.latest().challenge.swaps);
 h.tick(mix.mixStartsAt);
 assert.equal(a.latest().challenge.ballSlot,undefined);
 let next=mix.mixStartsAt,slot=preview.ballSlot;
 for(let i=0;i<10;i++){
  const swap=a.latest().challenge.swaps[i];
  assert.ok(swap);
  if(slot===swap.from)slot=swap.to;else if(slot===swap.to)slot=swap.from;
  next+=swap.duration;
  if(i<9)h.tick(next);
 }
 h.tick(next+180);
 const lit=a.latest().challenge;
 assert.equal(lit.phase,'lit');
 assert.equal(lit.swaps,undefined);
 assert.equal(a.latest().cupsAnswer,null);
 assert.equal((await a.send('action',{round:1,choice:slot,reactionMs:0})).ok,false);
 h.move(lit.answerStartsAt+100);
 assert.equal((await a.send('action',{round:1,choice:slot})).ok,true);
 assert.equal((await a.send('action',{round:1,choice:slot})).ok,false);
 h.move(lit.answerStartsAt+200);
 assert.equal((await b.send('action',{round:1,choice:slot})).ok,true);
 h.tick(lit.answerStartsAt+240);
 const result=a.latest();
 assert.equal(result.phase,'summary');
 assert.equal(result.cupsAnswer,slot);
 assert.deepEqual(result.players.map(p=>p.last),[100,100]);
});

test('reflex expert shares green signal and rejects client timing',async()=>{
 const h=harness(),{players}=await setUp(h,2),[a,b]=players;
 assert.equal((await a.send('games',{games:['reflex']})).ok,true);
 assert.equal((await a.send('start')).ok,true);
 const prep=a.latest().challenge;
 assert.equal(prep.signalToken,undefined);
 h.tick(prep.startsAt);
 assert.equal(a.latest().challenge.signal,'idle');
 assert.equal((await a.send('action',{round:1,signal:'guess'})).ok,false);
 h.tick(prep.startsAt+1400);
 const green=a.latest().challenge;
 assert.equal(green.phase,'lit');assert.equal(green.signalToken,b.latest().challenge.signalToken);
 h.move(green.answerStartsAt+180);
 assert.equal((await a.send('action',{round:1,signal:green.signalToken,reactionMs:0})).ok,false);
 assert.deepEqual((await a.send('action',{round:1,signal:green.signalToken})).press,{kind:'hit',ms:180});
 h.move(green.answerStartsAt+260);
 assert.deepEqual((await b.send('action',{round:1,signal:green.signalToken})).press,{kind:'hit',ms:260});
 h.tick(green.answerStartsAt+300);
 assert.equal(a.latest().phase,'summary');
 assert.deepEqual(a.latest().players.map(p=>p.last),[100,94]);
 assert.equal(a.latest().players[0].reaction.grade,'S');
 assert.equal(a.latest().players[1].reaction.grade,'A');
});

test('expert color shares nine colors, rejects forged timing and scores ninth tile',async()=>{
 const h=harness(),{players}=await setUp(h,2),[a,b]=players;
 assert.equal((await a.send('games',{games:['color']})).ok,true);
 assert.equal((await a.send('start')).ok,true);
 const prep=a.latest().challenge;
 assert.equal(prep.colors,undefined);assert.equal(prep.colorImage,undefined);
 h.tick(prep.startsAt);
 const c=a.latest().challenge;
 assert.equal(c.colors,undefined);assert.match(c.colorImage,/^data:image\/png;base64,/);assert.equal(c.colorImage,b.latest().challenge.colorImage);
 assert.equal(c.endsAt-c.answerStartsAt,4000);
 assert.equal(a.latest().colorAnswer,null);
 h.move(c.answerStartsAt+200);
 assert.equal((await a.send('action',{round:1,choice:0,reactionMs:0})).ok,false);
 assert.equal((await a.send('action',{round:1,choice:9})).ok,false);
 assert.equal((await a.send('action',{round:1,choice:0})).ok,true);
 assert.equal((await a.send('action',{round:1,choice:8})).ok,false);
 h.move(c.answerStartsAt+300);
 assert.equal((await b.send('action',{round:1,choice:8})).ok,true);
 h.tick(c.answerStartsAt+350);
 assert.equal(a.latest().phase,'summary');assert.equal(a.latest().colorAnswer.odd,0);
 assert.deepEqual(a.latest().players.map(p=>p.last),[100,0]);
});

test('length shares visual panels only and refuses client-provided timing',async()=>{
 const h=harness(),{players}=await setUp(h,2),[a,b]=players;
 assert.equal((await a.send('games',{games:['length']})).ok,true);
 assert.equal((await a.send('start')).ok,true);
 const prep=a.latest().challenge;assert.equal(prep.targetImage,undefined);
 h.tick(prep.startsAt);const preview=a.latest().challenge;
 assert.match(preview.targetImage,/^data:image\/png;base64,/);
 assert.equal(preview.target,undefined);assert.equal(preview.lengthImage,undefined);
 h.tick(preview.previewEndsAt);const active=a.latest().challenge;
 assert.equal(active.targetImage,undefined);assert.equal(active.lengths,undefined);
 assert.match(active.lengthImage,/^data:image\/png;base64,/);
 assert.equal(active.lengthImage,b.latest().challenge.lengthImage);
 h.move(active.answerStartsAt+200);
 assert.equal((await a.send('action',{round:1,choice:3,reactionMs:0})).ok,false);
 assert.equal((await a.send('action',{round:1,choice:4})).ok,false);
 assert.equal((await a.send('action',{round:1,choice:3})).ok,true);
 assert.equal((await a.send('action',{round:1,choice:0})).ok,false);
 h.move(active.answerStartsAt+300);assert.equal((await b.send('action',{round:1,choice:0})).ok,true);
 h.tick(active.answerStartsAt+350);
 assert.equal(a.latest().phase,'summary');assert.equal(a.latest().lengthAnswer.odd,3);
 assert.deepEqual(a.latest().players.map(p=>p.last),[100,0]);
});

test('timing rejects client timing, reveals signed accuracy only in summary and does not award points for a distant stop',async()=>{
 const h=harness(),{players}=await setUp(h,2),[a,b]=players;
 assert.equal((await a.send('games',{games:['timing']})).ok,true);
 assert.equal((await a.send('start')).ok,true);
 h.tick(a.latest().challenge.startsAt);const preview=a.latest().challenge;
 assert.equal(preview.targetMs,3000);
 assert.equal((await a.send('action',{round:1})).ok,false);
 h.tick(preview.previewEndsAt);const c=a.latest().challenge;
 assert.equal(c.targetMs,undefined);assert.equal(c.endsAt-c.startedAt,10000);
 h.move(c.startedAt+500);
 assert.equal((await a.send('action',{round:1,reactionMs:3000})).ok,false);
 assert.equal((await a.send('action',{round:1,choice:0})).ok,false);
 assert.deepEqual(await a.send('action',{round:1}),{ok:true,press:{kind:'answer'}});
 assert.equal(a.latest().timingTarget,null);
 h.move(c.startedAt+3100);
 assert.equal((await a.send('action',{round:1})).ok,false);
 assert.deepEqual(await b.send('action',{round:1}),{ok:true,press:{kind:'answer'}});
 h.tick(c.startedAt+3150);
 assert.equal(a.latest().phase,'summary');
 assert.equal(a.latest().timingTarget,3000);
 assert.deepEqual(a.latest().players.map(p=>p.last),[0,95]);
 assert.deepEqual(a.latest().players.map(p=>p.reaction.grade),['F','A']);
});

test('memory requires current match token and rejects non-ASCII trailing line breaks',async()=>{
 const h=harness(),{players:[a,b]}=await setUp(h,2);
 await a.send('games',{games:['number_memory']});await a.send('start');
 h.tick(a.latest().challenge.startsAt);const preview=a.latest().challenge;
 assert.equal(preview.matchToken,undefined);
 h.tick(preview.previewEndsAt);const c=a.latest().challenge;
 h.move(c.earliestAnswerAt);
 assert.equal((await a.send('action',{round:1,answer:preview.number})).ok,false);
 assert.equal((await a.send('action',{round:1,answer:preview.number,matchToken:'old-match'})).ok,false);
 assert.equal((await a.send('action',{round:1,answer:preview.number.slice(0,-1)+'\n',matchToken:c.matchToken})).ok,false);
 assert.deepEqual(await a.send('action',{round:1,answer:preview.number,matchToken:c.matchToken}),{ok:true,press:{kind:'answer'}});
 assert.equal((await a.send('action',{round:1,answer:preview.number,matchToken:c.matchToken})).ok,false);
});

test('all six arena modes complete one mixed match, keep totals and record rewards once',async()=>{
 const h=harness(),{players:[a,b]}=await setUp(h,2);
 const games=['reflex','color','length','cups','timing','number_memory'];
 assert.equal((await a.send('games',{games})).ok,true);
 assert.equal(a.latest().settings.rounds,8);
 assert.equal((await a.send('start')).ok,true);
 const counts={},memoryDigits=[],totals=[0,0];
 for(let round=1;round<=8;round++){
  const prep=a.latest().challenge,game=prep.game;
  assert.equal(a.latest().number,round);
  counts[game]=(counts[game]||0)+1;
  h.tick(prep.startsAt);
  let c=a.latest().challenge,target,choice,secret;
  if(game==='reflex'){
   h.tick(prep.startsAt+1400);c=a.latest().challenge;
  }else if(game==='cups'){
   let slot=c.ballSlot;
   h.tick(c.previewEndsAt);c=a.latest().challenge;
   let next=c.mixStartsAt;h.tick(next);
   for(let i=0;i<10;i++){
    const swap=a.latest().challenge.swaps[i];assert.ok(swap);
    if(slot===swap.from)slot=swap.to;else if(slot===swap.to)slot=swap.from;
    next+=swap.duration;if(i<9)h.tick(next);
   }
   h.tick(next+180);c=a.latest().challenge;choice=slot;
  }else if(game==='length'||game==='timing'||game==='number_memory'){
   if(game==='timing')target=c.targetMs;
   if(game==='number_memory'){secret=c.number;memoryDigits.push(c.digits);}
   h.tick(c.previewEndsAt);c=a.latest().challenge;
   if(game==='length')choice=3;
  }else if(game==='color')choice=0;
  assert.equal(c.phase,'lit');assert.equal(b.latest().challenge.phase,'lit');
  const start=c.answerStartsAt??c.startedAt;
  const when=game==='timing'?target:game==='number_memory'?1500:game==='reflex'?180:200;
  h.move(start+when);
  const payload=game==='reflex'?{round,signal:c.signalToken}:game==='timing'?{round}:game==='number_memory'?{round,answer:secret,matchToken:c.matchToken}:{round,choice};
  assert.equal((await a.send('action',payload)).ok,true);
  assert.equal((await b.send('action',game==='color'?{round,choice:8}:payload)).ok,true);
  assert.equal((await a.send('action',payload)).ok,false);
  h.tick(start+Math.max(when+40,240));
  const s=a.latest();assert.equal(s.phase,'summary');
  assert.equal(s.players[0].reaction.kind,'hit');
  assert.equal(s.players[1].reaction.kind,game==='color'?'wrong':'hit');
  for(let i=0;i<2;i++){totals[i]+=s.players[i].last;assert.equal(s.players[i].total,totals[i]);}
  h.tick(s.deadline);
 }
 assert.deepEqual(memoryDigits,[7,8,9]);
 assert.equal(counts.number_memory,3);
 for(const game of games.filter(g=>g!=='number_memory'))assert.equal(counts[game],1);
 const final=a.latest();assert.equal(final.phase,'final');
 assert.deepEqual(final.results.standings.map(x=>[x.username,x.rank,x.total,x.hits]),[['p0',1,totals[0],8],['p1',2,totals[1],7]]);
 await new Promise(setImmediate);
 assert.equal(h.records.length,1);
 const [game,id,rows,transaction,cards]=h.records[0];
 assert.equal(game,'arena');assert.equal(id,final.results.id);assert.equal(transaction,null);assert.equal(cards,true);
 assert.deepEqual(rows.map(x=>[x.accountId,x.result.complete,x.result.win,x.result.rounds]),[['p0',true,true,8],['p1',true,false,7]]);
 assert.ok(rows.every(x=>JSON.stringify(x.result.modes)===JSON.stringify(games)));
 h.tick(final.deadline);await new Promise(setImmediate);
 assert.equal(a.latest().phase,'lobby');assert.equal(a.latest().settings.rounds,8);
 assert.ok(a.latest().players.every(x=>x.total===0));assert.equal(h.records.length,1);
});

test('color conflict five questions share deadlines, reject old question and settle only after fifth',async()=>{
 const h=harness(),{players:[a,b]}=await setUp(h,2);
 assert.equal((await a.send('games',{games:['color_conflict']})).ok,true);
 assert.equal((await a.send('start')).ok,true);
 h.tick(a.latest().challenge.startsAt);
 for(let question=1;question<=5;question++){
  const c=a.latest().challenge;
  assert.equal(c.question,question);assert.deepEqual(c.options,b.latest().challenge.options);
  assert.equal(c.correct,undefined);assert.equal(c.phase,'lit');assert.equal(c.questionToken,b.latest().challenge.questionToken);
  const color=c.mode==='shape'?c.shapeColor:c.mode==='word'?c.word:c.ink;
  const choice=c.options.indexOf(color),payload={round:1,question,choice,matchToken:c.matchToken,questionToken:c.questionToken};
  h.move(c.answerStartsAt+200);
  assert.equal((await a.send('action',{...payload,question:question-1})).ok,false);
  assert.equal((await a.send('action',{...payload,matchToken:'old'})).ok,false);
  assert.equal((await a.send('action',{...payload,questionToken:'old'})).ok,false);
  assert.deepEqual(await a.send('action',payload),{ok:true,press:{kind:'answer'}});
  assert.equal((await a.send('action',payload)).ok,false);
  assert.equal((await b.send('action',{...payload,choice:(choice+1)%c.options.length})).ok,true);
  h.tick(c.answerStartsAt+300);assert.equal(a.latest().phase,'round');
  h.tick(c.endsAt);
  if(question<5){assert.equal(a.latest().challenge.phase,'conflict_wait');h.tick(a.latest().challenge.nextAt);}
 }
 const s=a.latest();assert.equal(s.phase,'summary');
 assert.deepEqual(s.players.map(p=>p.last),[100,0]);
 assert.equal(s.players[0].reaction.hits,5);assert.equal(s.players[1].reaction.hits,0);
 assert.equal(s.players[0].reaction.answers.length,5);
 assert.equal(s.deadline-h.now(),6000);
 assert.ok(s.players[0].reaction.answers.every(a=>a.kind==='hit'&&a.selected===a.correct&&a.ms===200&&a.points===20));
 assert.equal(s.players[0].reaction.kind,'hit');
});

test('color conflict reconnect preserves the submitted question and cannot reuse its token on the next question',async()=>{
 const h=harness(),{players:[a,b]}=await setUp(h,2);
 await a.send('games',{games:['color_conflict']});await a.send('start');
 h.tick(a.latest().challenge.startsAt);
 const c=a.latest().challenge,choice=c.options.indexOf(c.mode==='shape'?c.shapeColor:c.mode==='word'?c.word:c.ink);
 const payload={round:1,question:1,choice,matchToken:c.matchToken,questionToken:c.questionToken};
 h.move(c.answerStartsAt+200);
 assert.equal((await b.send('action',payload)).ok,true);
 b.disconnect();const resumed=await h.connect('p1','new-tab');
 assert.equal((await resumed.send('resume')).ok,true);
 assert.deepEqual(resumed.latest().challenge.press,{kind:'answer'});
 assert.equal(resumed.latest().challenge.endsAt,c.endsAt);
 assert.equal((await resumed.send('action',payload)).ok,false);
 h.tick(c.endsAt);h.tick(a.latest().challenge.nextAt);
 const next=a.latest().challenge;
 assert.equal(resumed.latest().challenge.press,null);
 assert.notEqual(next.questionToken,c.questionToken);
 h.move(next.answerStartsAt+200);
 assert.equal((await resumed.send('action',{...payload,question:2})).ok,false);
 assert.equal((await resumed.send('action',{...payload,question:2,questionToken:next.questionToken})).ok,true);
});

test('all seven arena modes complete one mixed match, keep totals and record rewards once',async()=>{
 const h=harness(),{players:[a,b]}=await setUp(h,2);
 const games=['reflex','color','length','cups','timing','number_memory','color_conflict'];
 assert.equal((await a.send('games',{games})).ok,true);
 assert.equal(a.latest().settings.rounds,9);
 assert.equal((await a.send('start')).ok,true);
 const counts={},memoryDigits=[],totals=[0,0];
 for(let round=1;round<=9;round++){
  const prep=a.latest().challenge,game=prep.game;
  assert.equal(a.latest().number,round);
  counts[game]=(counts[game]||0)+1;
  h.tick(prep.startsAt);
  let c=a.latest().challenge,target,choice,secret;
  if(game==='color_conflict'){
   for(let question=1;question<=5;question++){
    const c=a.latest().challenge;
    assert.equal(c.question,question);assert.equal(b.latest().challenge.questionToken,c.questionToken);
    const color=c.mode==='shape'?c.shapeColor:c.mode==='word'?c.word:c.ink;
    const payload={round,question,choice:c.options.indexOf(color),matchToken:c.matchToken,questionToken:c.questionToken};
    h.move(c.answerStartsAt+200);
    assert.equal((await a.send('action',payload)).ok,true);assert.equal((await b.send('action',payload)).ok,true);
    h.tick(c.endsAt);if(question<5)h.tick(a.latest().challenge.nextAt);
   }
   const s=a.latest();assert.equal(s.phase,'summary');assert.deepEqual(s.players.map(p=>p.last),[100,100]);
   for(let i=0;i<2;i++){totals[i]+=s.players[i].last;assert.equal(s.players[i].total,totals[i]);}
   h.tick(s.deadline);continue;
  }else if(game==='reflex'){
   h.tick(prep.startsAt+1400);c=a.latest().challenge;
  }else if(game==='cups'){
   let slot=c.ballSlot;
   h.tick(c.previewEndsAt);c=a.latest().challenge;
   let next=c.mixStartsAt;h.tick(next);
   for(let i=0;i<10;i++){
    const swap=a.latest().challenge.swaps[i];assert.ok(swap);
    if(slot===swap.from)slot=swap.to;else if(slot===swap.to)slot=swap.from;
    next+=swap.duration;if(i<9)h.tick(next);
   }
   h.tick(next+180);c=a.latest().challenge;choice=slot;
  }else if(game==='length'||game==='timing'||game==='number_memory'){
   if(game==='timing')target=c.targetMs;
   if(game==='number_memory'){secret=c.number;memoryDigits.push(c.digits);}
   h.tick(c.previewEndsAt);c=a.latest().challenge;
   if(game==='length')choice=3;
  }else if(game==='color')choice=0;
  assert.equal(c.phase,'lit');assert.equal(b.latest().challenge.phase,'lit');
  const start=c.answerStartsAt??c.startedAt;
  const when=game==='timing'?target:game==='number_memory'?1500:game==='reflex'?180:200;
  h.move(start+when);
  const payload=game==='reflex'?{round,signal:c.signalToken}:game==='timing'?{round}:game==='number_memory'?{round,answer:secret,matchToken:c.matchToken}:{round,choice};
  assert.equal((await a.send('action',payload)).ok,true);
  assert.equal((await b.send('action',game==='color'?{round,choice:8}:payload)).ok,true);
  assert.equal((await a.send('action',payload)).ok,false);
  h.tick(start+Math.max(when+40,240));
  const s=a.latest();assert.equal(s.phase,'summary');
  assert.equal(s.players[0].reaction.kind,'hit');
  assert.equal(s.players[1].reaction.kind,game==='color'?'wrong':'hit');
  for(let i=0;i<2;i++){totals[i]+=s.players[i].last;assert.equal(s.players[i].total,totals[i]);}
  h.tick(s.deadline);
 }
 assert.deepEqual(memoryDigits,[7,8,9]);
 assert.equal(counts.number_memory,3);
 for(const game of games.filter(g=>g!=='number_memory'))assert.equal(counts[game],1);
 const final=a.latest();assert.equal(final.phase,'final');
 assert.deepEqual(final.results.standings.map(x=>[x.username,x.rank,x.total,x.hits]),[['p0',1,totals[0],9],['p1',2,totals[1],8]]);
 await new Promise(setImmediate);
 assert.equal(h.records.length,1);
 const [game,id,rows,transaction,cards]=h.records[0];
 assert.equal(game,'arena');assert.equal(id,final.results.id);assert.equal(transaction,null);assert.equal(cards,true);
 assert.deepEqual(rows.map(x=>[x.accountId,x.result.complete,x.result.win,x.result.rounds]),[['p0',true,true,9],['p1',true,false,8]]);
 assert.ok(rows.every(x=>JSON.stringify(x.result.modes)===JSON.stringify(games)));
 h.tick(final.deadline);await new Promise(setImmediate);
 assert.equal(a.latest().phase,'lobby');assert.equal(a.latest().settings.rounds,9);
 assert.ok(a.latest().players.every(x=>x.total===0));assert.equal(h.records.length,1);
});

test('new arena lobbies select all nine games by default and the host may deselect memory',async()=>{
 const h=harness(),{players:[host,guest]}=await setUp(h,2);
 assert.deepEqual(guest.latest().settings.games,host.latest().availableGames.map(g=>g.id));
 assert.equal(guest.latest().settings.rounds,11);
 const games=host.latest().settings.games.filter(g=>g!=='number_memory');
 assert.equal((await host.send('games',{games})).ok,true);
 assert.deepEqual(guest.latest().settings.games,games);
 assert.equal(guest.latest().settings.rounds,8);
 assert.equal((await host.send('games',{games:host.latest().availableGames.map(g=>g.id)})).ok,true);
 assert.equal(guest.latest().settings.rounds,11);
});

test('change detect two players see identical boards with no answer leak until summary',async()=>{
 const h=harness(),{players:[a,b]}=await setUp(h,2);
 await a.send('games',{games:['change_detect']});await a.send('start');
 h.tick(a.latest().challenge.startsAt);
 const first=a.latest().challenge;assert.deepEqual(first.objects,b.latest().challenge.objects);
 assert.equal(first.odd,undefined);assert.equal(a.latest().changeAnswer,null);
 h.tick(first.previewEndsAt);assert.equal(a.latest().challenge.phase,'change_gap');assert.equal(a.latest().challenge.objects,undefined);
 h.tick(a.latest().challenge.gapEndsAt);
 const c=a.latest().challenge,choice=c.objects.findIndex((item,i)=>JSON.stringify(item)!==JSON.stringify(first.objects[i]));
 assert.deepEqual(c.objects,b.latest().challenge.objects);assert.equal(c.before,undefined);
 const payload={round:1,choice,matchToken:c.matchToken,changeToken:c.changeToken};
 h.move(c.answerStartsAt+200);
 assert.equal((await a.send('action',{...payload,changeToken:'old'})).ok,false);
 assert.equal((await a.send('action',payload)).ok,true);
 assert.equal((await a.send('action',payload)).ok,false);
 assert.equal((await b.send('action',{...payload,choice:(choice+1)%6})).ok,true);
 h.tick(c.answerStartsAt+240);
 const s=a.latest();assert.equal(s.phase,'summary');assert.equal(s.changeAnswer.odd,choice);assert.equal(s.deadline-s.serverTime,5000);assert.ok(['object','color','direction'].includes(s.changeAnswer.kind));
 assert.deepEqual(s.players.map(p=>p.last),[100,0]);
});

test('all nine arena modes complete one mixed match, keep totals and record rewards once',async()=>{
 const h=harness(),{players:[a,b]}=await setUp(h,2);
 const games=['reflex','color','length','cups','timing','number_memory','color_conflict','change_detect','target_hunt'];
 assert.equal((await a.send('games',{games})).ok,true);
 assert.equal(a.latest().settings.rounds,11);
 assert.equal((await a.send('start')).ok,true);
 const counts={},memoryDigits=[],totals=[0,0];
 for(let round=1;round<=11;round++){
  const prep=a.latest().challenge,game=prep.game;
  assert.equal(a.latest().number,round);
  counts[game]=(counts[game]||0)+1;
  h.tick(prep.startsAt);
  let c=a.latest().challenge,target,choice,secret;
  if(game==='target_hunt'){
   const start=c.answerStartsAt,end=c.endsAt;
   for(let j=0;j<30;j++){
    h.move(start+200+j*200);
    for(const player of [a,b]){const c=player.latest().challenge;assert.equal((await player.send('action',{round,choice:'target',aim:{x:0,y:0},matchToken:c.matchToken,targetToken:c.targetToken})).ok,true);}
   }
   h.tick(end);
   const s=a.latest();assert.equal(s.phase,'summary');assert.deepEqual(s.players.map(p=>p.last),[100,100]);
   for(let i=0;i<2;i++){totals[i]+=s.players[i].last;assert.equal(s.players[i].total,totals[i]);}
   h.tick(s.deadline);continue;
  }else if(game==='change_detect'){
   const first=c.objects;
   h.tick(c.previewEndsAt);assert.equal(a.latest().challenge.objects,undefined);
   h.tick(a.latest().challenge.gapEndsAt);c=a.latest().challenge;
   const choice=c.objects.findIndex((x,i)=>JSON.stringify(x)!==JSON.stringify(first[i]));
   const payload={round,choice,matchToken:c.matchToken,changeToken:c.changeToken};
   h.move(c.answerStartsAt+200);
   assert.equal((await a.send('action',payload)).ok,true);assert.equal((await b.send('action',payload)).ok,true);
   assert.equal((await a.send('action',payload)).ok,false);
   h.tick(c.answerStartsAt+240);
   const s=a.latest();assert.equal(s.phase,'summary');assert.deepEqual(s.players.map(p=>p.last),[100,100]);
   for(let i=0;i<2;i++){totals[i]+=s.players[i].last;assert.equal(s.players[i].total,totals[i]);}
   h.tick(s.deadline);continue;
  }else if(game==='color_conflict'){
   for(let question=1;question<=5;question++){
    const c=a.latest().challenge;
    assert.equal(c.question,question);assert.equal(b.latest().challenge.questionToken,c.questionToken);
    const color=c.mode==='shape'?c.shapeColor:c.mode==='word'?c.word:c.ink;
    const payload={round,question,choice:c.options.indexOf(color),matchToken:c.matchToken,questionToken:c.questionToken};
    h.move(c.answerStartsAt+200);
    assert.equal((await a.send('action',payload)).ok,true);assert.equal((await b.send('action',payload)).ok,true);
    h.tick(c.endsAt);if(question<5)h.tick(a.latest().challenge.nextAt);
   }
   const s=a.latest();assert.equal(s.phase,'summary');assert.deepEqual(s.players.map(p=>p.last),[100,100]);
   for(let i=0;i<2;i++){totals[i]+=s.players[i].last;assert.equal(s.players[i].total,totals[i]);}
   h.tick(s.deadline);continue;
  }else if(game==='reflex'){
   h.tick(prep.startsAt+1400);c=a.latest().challenge;
  }else if(game==='cups'){
   let slot=c.ballSlot;
   h.tick(c.previewEndsAt);c=a.latest().challenge;
   let next=c.mixStartsAt;h.tick(next);
   for(let i=0;i<10;i++){
    const swap=a.latest().challenge.swaps[i];assert.ok(swap);
    if(slot===swap.from)slot=swap.to;else if(slot===swap.to)slot=swap.from;
    next+=swap.duration;if(i<9)h.tick(next);
   }
   h.tick(next+180);c=a.latest().challenge;choice=slot;
  }else if(game==='length'||game==='timing'||game==='number_memory'){
   if(game==='timing')target=c.targetMs;
   if(game==='number_memory'){secret=c.number;memoryDigits.push(c.digits);}
   h.tick(c.previewEndsAt);c=a.latest().challenge;
   if(game==='length')choice=3;
  }else if(game==='color')choice=0;
  assert.equal(c.phase,'lit');assert.equal(b.latest().challenge.phase,'lit');
  const start=c.answerStartsAt??c.startedAt;
  const when=game==='timing'?target:game==='number_memory'?1500:game==='reflex'?180:200;
  h.move(start+when);
  const payload=game==='reflex'?{round,signal:c.signalToken}:game==='timing'?{round}:game==='number_memory'?{round,answer:secret,matchToken:c.matchToken}:{round,choice};
  assert.equal((await a.send('action',payload)).ok,true);
  assert.equal((await b.send('action',game==='color'?{round,choice:8}:payload)).ok,true);
  assert.equal((await a.send('action',payload)).ok,false);
  h.tick(start+Math.max(when+40,240));
  const s=a.latest();assert.equal(s.phase,'summary');
  assert.equal(s.players[0].reaction.kind,'hit');
  assert.equal(s.players[1].reaction.kind,game==='color'?'wrong':'hit');
  for(let i=0;i<2;i++){totals[i]+=s.players[i].last;assert.equal(s.players[i].total,totals[i]);}
  h.tick(s.deadline);
 }
 assert.deepEqual(memoryDigits,[7,8,9]);
 assert.equal(counts.number_memory,3);
 for(const game of games.filter(g=>g!=='number_memory'))assert.equal(counts[game],1);
 const final=a.latest();assert.equal(final.phase,'final');
 assert.deepEqual(final.results.standings.map(x=>[x.username,x.rank,x.total,x.hits]),[['p0',1,totals[0],11],['p1',2,totals[1],10]]);
 await new Promise(setImmediate);
 assert.equal(h.records.length,1);
 const [game,id,rows,transaction,cards]=h.records[0];
 assert.equal(game,'arena');assert.equal(id,final.results.id);assert.equal(transaction,null);assert.equal(cards,true);
 assert.deepEqual(rows.map(x=>[x.accountId,x.result.complete,x.result.win,x.result.rounds]),[['p0',true,true,11],['p1',true,false,10]]);
 assert.ok(rows.every(x=>x.result.statsVersion===1&&x.result.modeRounds.length===11));
 for(const {result} of rows){
  assert.deepEqual(result.modeRounds.map(x=>x.number),Array.from({length:11},(_,i)=>i+1));
  assert.equal(result.modeRounds.reduce((n,x)=>n+x.points,0),result.score);
  assert.equal(result.modeRounds.filter(x=>x.game==='number_memory').length,3);
  const hunt=result.modeRounds.find(x=>x.game==='target_hunt');assert.equal(hunt.hits,30);assert.equal(hunt.perfect,30);assert.equal(hunt.bestCombo,30);
  assert.ok(result.modeRounds.every(x=>!Object.hasOwn(x,'targetToken')&&!Object.hasOwn(x,'answer')));
 }
 assert.ok(rows.every(x=>JSON.stringify(x.result.modes)===JSON.stringify(games)));
 h.tick(final.deadline);await new Promise(setImmediate);
 assert.equal(a.latest().phase,'lobby');assert.equal(a.latest().settings.rounds,11);
 assert.ok(a.latest().players.every(x=>x.total===0));assert.equal(h.records.length,1);
});

test('change detect resume restores locked answer and rejects expired or stale submissions',async()=>{
 const h=harness(),{players:[a,b]}=await setUp(h,2);
 await a.send('games',{games:['change_detect']});await a.send('start');
 h.tick(a.latest().challenge.startsAt);const first=a.latest().challenge;
 h.tick(first.previewEndsAt);h.tick(a.latest().challenge.gapEndsAt);
 const c=a.latest().challenge,choice=c.objects.findIndex((x,i)=>JSON.stringify(x)!==JSON.stringify(first.objects[i]));
 const payload={round:1,choice,matchToken:c.matchToken,changeToken:c.changeToken};
 h.move(c.answerStartsAt+200);assert.equal((await b.send('action',payload)).ok,true);
 b.disconnect();const resumed=await h.connect('p1','return-change');
 assert.equal((await resumed.send('resume')).ok,true);
 assert.deepEqual(resumed.latest().challenge.press,{kind:'answer',choice});
 assert.equal(resumed.latest().challenge.endsAt,c.endsAt);
 assert.equal((await resumed.send('action',payload)).ok,false);
 h.move(c.endsAt);assert.equal((await a.send('action',payload)).ok,false);
 h.tick(c.endsAt);const s=a.latest();assert.equal(s.phase,'summary');
 assert.deepEqual(s.players.map(x=>x.last),[0,100]);
 h.tick(s.deadline);assert.equal(a.latest().number,2);
 assert.equal((await resumed.send('action',payload)).ok,false);
});

test('target rush independent progress, score stream, reconnect and stale tokens',async()=>{
 const h=harness(),{players:[a,b]}=await setUp(h,2);await a.send('games',{games:['target_hunt']});await a.send('start');h.tick(a.latest().challenge.startsAt);
 const first=a.latest().challenge;assert.deepEqual(first.target,b.latest().challenge.target);
 const payload={round:1,choice:'target',aim:{x:0,y:0},matchToken:first.matchToken,targetToken:first.targetToken};
 h.move(first.answerStartsAt+200);
 assert.equal((await a.send('action',{...payload,targetToken:'old'})).ok,false);
 assert.equal((await a.send('action',payload)).ok,true);assert.equal((await a.send('action',payload)).ok,false);
 assert.equal(a.latest().challenge.hits,1);assert.equal(b.latest().challenge.hits,0);
 assert.deepEqual(b.latest().huntRace.map(x=>x.points),[5,0]);assert.equal(b.latest().challenge.targetToken,first.targetToken);
 a.disconnect();const resumed=await h.connect('p0','rush-return');assert.equal((await resumed.send('resume')).ok,true);
 assert.equal(resumed.latest().challenge.hits,1);assert.equal(resumed.latest().challenge.endsAt,first.endsAt);assert.equal((await resumed.send('action',payload)).ok,false);
 for(let i=1;i<5;i++){h.move(first.answerStartsAt+200+i*200);const c=resumed.latest().challenge;assert.equal((await resumed.send('action',{...payload,targetToken:c.targetToken})).ok,true);}
 assert.equal(resumed.latest().challenge.combo,5);
 h.move(first.endsAt);const c=resumed.latest().challenge;assert.equal((await resumed.send('action',{...payload,targetToken:c.targetToken})).ok,false);
 h.tick(first.endsAt);assert.equal(resumed.latest().phase,'summary');assert.deepEqual(resumed.latest().players.map(x=>x.last),[26,0]);assert.equal(resumed.latest().players[0].reaction.bestCombo,5);
});

test('target rush blank shots advance only the shooter and update live wrong count',async()=>{
 const h=harness(),{players:[a,b]}=await setUp(h,2);await a.send('games',{games:['target_hunt']});await a.send('start');h.tick(a.latest().challenge.startsAt);
 const c=a.latest().challenge;h.move(c.answerStartsAt+200);
 const payload={round:1,choice:'miss',targetToken:c.targetToken,matchToken:c.matchToken,aim:{x:50,y:50}};
 assert.equal((await a.send('action',payload)).ok,true);assert.equal((await a.send('action',payload)).ok,false);
 const d=a.latest().challenge;assert.equal(d.points,0);assert.equal(d.wrong,1);assert.equal(d.misses,1);assert.notEqual(d.targetToken,c.targetToken);
 assert.equal(b.latest().challenge.targetToken,c.targetToken);assert.equal(b.latest().huntRace[0].wrong,1);
});

test('fully settled unrewarded arena match retains metrics without cards',async()=>{
 const h=harness(),{players:[host,guest]}=await setUp(h,2);
 await host.send('games',{games:['number_memory']});
 await host.send('start');
 for(let number=1;number<=3;number++){
  h.tick(host.latest().challenge.startsAt);
  h.tick(host.latest().challenge.previewEndsAt);
  h.tick(host.latest().challenge.acceptUntil);
  assert.equal(host.latest().phase,'summary');
  h.tick(host.latest().deadline);
 }
 await new Promise(setImmediate);
 assert.equal(host.latest().phase,'final');
 assert.equal(h.records.length,1);
 const rows=h.records[0][2];
 assert.equal(rows.length,2);
 for(const {result} of rows){
  assert.equal(result.complete,false);
  assert.equal(result.statsOnly,true);
  assert.equal(result.finished,true);
  assert.equal(result.win,false);
  assert.equal(result.modeRounds.length,3);
  assert.equal(result.rounds,0);
 }
 for(const player of [host,guest])assert.ok(!player.out.some(e=>e.event==='arena:card'));
});

test('City Arena reserves eight stable seats and requires server-confirmed readiness',async()=>{
 const h=harness(),players=await Promise.all(Array.from({length:9},(_,i)=>h.connect('city'+i))),host=players[0];
 const code=(await host.send('create',{city:true})).code;
 assert.equal(host.latest().cityLobby,true);
 assert.equal(host.latest().players[0].slot,0);
 for(let i=1;i<8;i++)assert.equal((await players[i].send('join',{code})).ok,true);
 assert.equal((await players[8].send('join',{code})).ok,false);
 assert.deepEqual(host.latest().players.map(p=>p.slot),[0,1,2,3,4,5,6,7]);
 assert.equal((await players[3].send('leave')).ok,true);
 assert.equal((await players[8].send('join',{code})).ok,true);
 assert.equal(host.latest().players.find(p=>p.username==='city8').slot,3);
 assert.equal((await host.send('start')).ok,false);
 for(const p of players.filter((_,i)=>i!==3))assert.equal((await p.send('ready',{ready:true})).ok,true);
 assert.ok(host.latest().players.every(p=>p.ready));
 assert.equal((await players[1].send('start')).ok,false);
 assert.equal((await players[2].send('ready',{ready:false})).ok,true);
 assert.equal((await host.send('start')).ok,false);
 assert.equal((await players[2].send('ready',{ready:true})).ok,true);
 assert.equal((await host.send('start')).ok,true);
 assert.equal(host.latest().phase,'countdown');
 assert.equal(host.latest().deadline,h.now()+3000);
 assert.equal(host.latest().challenge,null);
 assert.equal((await host.send('ready',{ready:false})).ok,false);
 assert.equal((await host.send('action',{round:1})).ok,false);
 h.tick(host.latest().deadline-1);assert.equal(host.latest().phase,'countdown');
 h.tick(host.latest().deadline);assert.equal(host.latest().phase,'round');
 assert.equal(host.latest().number,1);
});

test('City lobby cosmetic preview accepts only known bounded appearance values',()=>{
 const {cleanLobbyPreview}=require('../arena');
 const good={hair:{style:'bunsNatural',color:'plum',fit:[1,1,1,0,0]},face:{iris:'amethyst',shape:'almond',brow:'natural'}};
 assert.deepEqual(cleanLobbyPreview('gece',good),{hair:good.hair,face:good.face,faceCore:true});
 assert.equal(cleanLobbyPreview('golge',good).hair,null);
 assert.equal(cleanLobbyPreview('gece',{hair:{...good.hair,fit:[100,1,1,0,0]}}).hair,null);
 assert.equal(cleanLobbyPreview('gece',{hair:{style:'https://example.com/hair.glb',color:'plum',fit:[1,1,1,0,0]}}).hair,null);
 assert.equal(cleanLobbyPreview('golge',{face:{iris:'fake',shape:'almond',brow:'natural'}}).face,null);
 assert.equal(cleanLobbyPreview('gece',null),null);
});

test('City Arena cancels countdown on disconnect without match results',async()=>{
 const h=harness(),a=await h.connect('cityA'),b=await h.connect('cityB');
 const code=(await a.send('create',{city:true})).code;await b.send('join',{code});
 await a.send('ready',{ready:true});await b.send('ready',{ready:true});await a.send('start');
 assert.equal(a.latest().phase,'countdown');b.disconnect();
 assert.equal(a.latest().phase,'lobby');assert.equal(a.latest().number,0);assert.equal(a.latest().results,null);
 assert.ok(a.latest().players.every(p=>!p.ready));h.tick(h.now()+4000);assert.equal(a.latest().phase,'lobby');
});

test('City terminal lists and joins only City rooms, then resumes the same fixed seat',async()=>{
 const h=harness(),host=await h.connect('cityHost'),guest=await h.connect('cityGuest');
 const legacy=(await host.send('create',{visibility:'public'})).code;
 assert.deepEqual((await guest.send('city-rooms')).rooms,[]);
 assert.equal((await guest.send('join',{city:true,code:legacy})).ok,false);
 assert.equal((await host.send('resume',{city:true})).ok,false);
 await host.send('leave');
 const code=(await host.send('create',{city:true,visibility:'public'})).code;
 assert.deepEqual((await guest.send('city-rooms')).rooms,[{code,host:'cityHost',players:1,capacity:8}]);
 assert.equal((await guest.send('join',{city:true,code})).ok,true);
 assert.deepEqual((await guest.send('city-rooms')).rooms,[]);
 const slot=guest.latest().players.find(p=>p.username==='cityGuest').slot;
 guest.disconnect();const resumed=await h.connect('cityGuest','guest-return');
 assert.equal((await resumed.send('resume',{city:true})).ok,true);
 assert.equal(resumed.latest().players.find(p=>p.username==='cityGuest').slot,slot);
 assert.equal((await resumed.send('leave')).ok,true);
 assert.equal(host.latest().players.length,1);
});

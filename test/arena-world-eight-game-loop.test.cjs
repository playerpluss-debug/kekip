'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createBoardMatch}=require('../arena-world-turns'),{attachBoardSync}=require('../arena-world-sync');
const LEGACY=['reflex','color','length','timing','luck','glass','balance','ice'];
const {ORDER:LIVE}=require('../arena-world-live');
// Exercise the actual transport callbacks and game engines without network or GPU timing.
function mockNetwork(){
 let connect,auth;const ns={use(fn){auth=fn},on(event,fn){if(event==='connection')connect=fn}};
 return {io:{of(name){assert.equal(name,'/arena-world-lab');return ns}},async open(seat){
  const handlers=new Map(),socket={connected:true,data:{},handshake:{auth:{seat}},state:null,chats:[],on(k,f){handlers.set(k,f)},emit(k,v){if(k==='board:state')this.state=v;else if(k==='board:chat')this.chats.push(v)},disconnect(){this.connected=false;handlers.get('disconnect')?.()},request(k,v){return new Promise(resolve=>handlers.get(k)(v,resolve))}};
  await new Promise((resolve,reject)=>auth(socket,e=>e?reject(e):resolve()));connect(socket);return socket;
 }};
}
const wait=()=>new Promise(r=>setTimeout(r,7));
async function until(fn,label,advance=()=>{}){for(let i=0;i<180;i++){if(fn())return;advance();await wait();}throw Error('Blocked: '+label);}
for(const ORDER of [LEGACY,LIVE])for(const count of [2,3,4,6,8])test(count+' seats rotate '+ORDER.length+' real engines twice and settle each exactly once',async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let now=1000;
 const seats=Array.from({length:count},(_,slot)=>({id:'player'+slot,slot}));const match=createBoardMatch({players:seats,nodes,now:()=>now,random:()=>1,economyEnabled:true,crownRace:ORDER===LIVE,maxRounds:ORDER===LIVE?15:16});
 const net=mockNetwork(),options={now:()=>now};
 const transport=attachBoardSync(net.io,{match,authorize:s=>s.handshake.auth.seat,intervalMs:2,resultHoldMs:7000,reflexAutoAdvance:true,miniGameOrder:ORDER,...Object.fromEntries(ORDER.flatMap(k=>[[k+'Enabled',true],[k+'Options',options]]))});
 try{
  const clients=await Promise.all(seats.map(p=>net.open(p)));const first=clients[0],seen=[];
  for(let round=1;round<=(ORDER===LIVE?15:16);round++){
   for(let i=0;i<count;i++){
    const before=match.snapshot(),slot=before.activeSlot;assert.equal(before.round,round);
    assert.equal((await clients[(slot+1)%count].request('board:roll',{matchId:before.id,turn:before.turn})).ok,false);
    assert.equal((await clients[slot].request('board:roll',{matchId:before.id,turn:before.turn})).ok,true);
    now=match.snapshot().motion.endsAt;await until(()=>match.snapshot().phase==='property-action','arrival '+round);
    const duel=match.snapshot().economy.duel;
    if(duel)for(const player of duel.slots)assert.ok((await clients[player].request('board:property-action',{matchId:before.id,turn:before.turn,action:'duel',move:0})).ok);
    assert.equal((await clients[slot].request('board:property-action',{matchId:before.id,turn:before.turn,action:'finish'})).ok,true);
   }
   const kind=ORDER[(round-1)%ORDER.length];await until(()=>!!first.state?.[kind],'start '+kind);
   assert.equal(ORDER.filter(k=>first.state[k]).length,1);
   // Let real deadlines finish the games; no forged result or direct completion calls.
   await until(()=>first.state?.[kind]?.phase==='results','results '+kind,()=>{now+=10000});
   assert.ok(first.state[kind].ranking.length===count);await wait();
   const before=match.snapshot().economy.players.map(p=>p.cash);now+=7001;
   await until(()=>match.snapshot().lastMiniGame?.round===round,'settlement '+kind);
   const after=match.snapshot(),result=after.lastMiniGame;assert.equal(result.kind,kind);
   for(const p of after.economy.players){const row=result.ranking.find(q=>q.slot===p.slot);assert.equal(p.cash-before[p.slot],row.reward);}
   const cash=after.economy.players.map(p=>p.cash);now+=10000;await wait();assert.deepEqual(match.snapshot().economy.players.map(p=>p.cash),cash);
   assert.ok(ORDER.every(k=>!first.state[k]));seen.push(kind);
  }
  assert.deepEqual(seen,[...ORDER,...ORDER,...(ORDER===LIVE?[ORDER[0]]:[])]);assert.equal(match.snapshot().phase,'finished');assert.equal(match.snapshot().standings.length,count);
 }finally{transport.close()}
});

test('live-ready gate keeps engine unstarted until all connected players are ready; chat is match-only and rate limited',async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let now=1000;
 const seats=[{id:'a',slot:0},{id:'b',slot:1}];const match=createBoardMatch({players:seats,nodes,now:()=>now,random:()=>1,economyEnabled:true,maxRounds:12});
 const net=mockNetwork(),transport=attachBoardSync(net.io,{match,authorize:s=>s.handshake.auth.seat,intervalMs:2,reflexEnabled:true,reflexOptions:{now:()=>now},requireMiniReady:true,gateNow:()=>now,chatEnabled:true,names:{0:'A',1:'B'}});
 try{
  const [a,b]=await Promise.all(seats.map(p=>net.open(p)));
  assert.equal((await a.request('board:chat',{text:'Merhaba'})).ok,true);assert.equal(b.chats[0].text,'Merhaba');assert.equal(b.chats[0].name,'A');
  assert.equal((await a.request('board:chat',{text:'Spam'})).ok,false);
  assert.equal((await b.request('board:chat',{text:'x'.repeat(161)})).ok,false);
  for(const client of [a,b]){const before=match.snapshot();assert.equal((await client.request('board:roll',{matchId:before.id,turn:before.turn})).ok,true);now=match.snapshot().motion.endsAt;await until(()=>match.snapshot().phase==='property-action','arrival');assert.equal((await client.request('board:property-action',{matchId:before.id,turn:before.turn,action:'finish'})).ok,true);}
  await until(()=>!!a.state?.intro,'intro');assert.equal(a.state.reflex,null);
  assert.equal((await a.request('board:mini-ready',{round:2,ready:true})).ok,false);
  assert.equal((await a.request('board:mini-ready',{round:1,ready:true})).ok,true);now+=60000;await wait();assert.equal(a.state.reflex,null);
  assert.equal((await b.request('board:mini-ready',{round:1,ready:true})).ok,true);await until(()=>a.state.intro?.launchAt!=null,'countdown');assert.equal(a.state.reflex,null);const deadline=a.state.intro.launchAt;now+=900;
  await b.request('board:mini-ready',{round:1,ready:true});await wait();assert.equal(a.state.intro.launchAt,deadline);
  now=deadline-1;await wait();assert.equal(a.state.reflex,null);now++;
  assert.equal((await b.request('board:mini-ready',{round:1,ready:false})).error,'COUNTDOWN');
  await until(()=>!!a.state.reflex,'launch');assert.equal(a.state.intro,null);assert.equal((await b.request('board:chat',{text:'Hall'})).ok,false);
 }finally{transport.close()}
});
test('ready deadline waits for one human and locks the final countdown',async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let now=1000;
 const seats=[{id:'a',slot:0},{id:'b',slot:1}];const match=createBoardMatch({players:seats,nodes,now:()=>now,random:()=>1,economyEnabled:true,maxRounds:12});
 const net=mockNetwork(),transport=attachBoardSync(net.io,{match,authorize:s=>s.handshake.auth.seat,intervalMs:2,reflexEnabled:true,reflexOptions:{now:()=>now},requireMiniReady:true,gateNow:()=>now,chatEnabled:true,names:{0:'A',1:'B'}});
 try{
  const [a,b]=await Promise.all(seats.map(p=>net.open(p)));
  for(const client of [a,b]){const before=match.snapshot();assert.equal((await client.request('board:roll',{matchId:before.id,turn:before.turn})).ok,true);now=match.snapshot().motion.endsAt;await until(()=>match.snapshot().phase==='property-action','arrival');assert.equal((await client.request('board:property-action',{matchId:before.id,turn:before.turn,action:'finish'})).ok,true);}
  await until(()=>a.state?.intro,'intro');
  now=a.state.intro.expiresAt+10;await wait();assert.equal(a.state.intro.launchAt,null);
  assert.ok((await a.request('board:mini-ready',{round:1,ready:true})).ok);
  await until(()=>a.state.intro.launchAt!==null,'AFK countdown');
  const at=a.state.intro.launchAt;assert.equal(at,now+3000);
  assert.equal((await a.request('board:mini-ready',{round:1,ready:false})).ok,false);
  b.disconnect();now=at;await until(()=>!!a.state.reflex,'AFK launch');
 }finally{transport.close()}
});

test('production ready timeout advances when nobody clicks, reconnect cannot reset the deadline',async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let now=1000;
 const seats=[{id:'a',slot:0},{id:'b',slot:1}],match=createBoardMatch({players:seats,nodes,now:()=>now,random:()=>1,economyEnabled:true,maxRounds:12});
 const net=mockNetwork(),transport=attachBoardSync(net.io,{match,authorize:s=>s.handshake.auth.seat,intervalMs:2,colorEnabled:true,colorOptions:{now:()=>now},requireMiniReady:true,autoStartReadyTimeout:true,gateNow:()=>now});
 try{
  const [a,b]=await Promise.all(seats.map(p=>net.open(p)));
  for(const client of [a,b]){const before=match.snapshot();assert.equal((await client.request('board:roll',{matchId:before.id,turn:before.turn})).ok,true);now=match.snapshot().motion.endsAt;await until(()=>match.snapshot().phase==='property-action','arrival');assert.equal((await client.request('board:property-action',{matchId:before.id,turn:before.turn,action:'finish'})).ok,true);}
  await until(()=>a.state?.intro,'intro');const end=a.state.intro.expiresAt;assert.equal(a.state.intro.autoStartAtDeadline,true);
  now=end-1;await wait();assert.equal(a.state.intro.launchAt,null);
  b.disconnect();const b2=await net.open(seats[1]);assert.equal(b2.state.intro.expiresAt,end);
  now=end;await until(()=>a.state.intro?.launchAt!==null,'automatic countdown');const launch=a.state.intro.launchAt;
  assert.equal(launch,end+3000);assert.equal((await a.request('board:mini-ready',{round:1,ready:true})).ok,false);
  b2.disconnect();now=launch;await until(()=>!!a.state.color,'automatic launch');assert.equal(a.state.intro,null);
  for(const retired of ['reflex','length','timing'])assert.equal(a.state[retired],null);
 }finally{transport.close()}
});

test('a disconnected luck seat receives short grace through the live transport, with no expired-turn resurrection',async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let now=1000;
 const seats=[{id:'a',slot:0},{id:'b',slot:1},{id:'c',slot:2}];
 const match=createBoardMatch({players:seats,nodes,now:()=>now,random:()=>1,economyEnabled:true,maxRounds:12});
 const net=mockNetwork(),transport=attachBoardSync(net.io,{match,authorize:s=>s.handshake.auth.seat,intervalMs:2,luckEnabled:true,luckOptions:{now:()=>now,random:()=>0,turnMs:30000,offlineTurnMs:4500}});
 try{
  const clients=await Promise.all(seats.map(p=>net.open(p))),a=clients[0];
  for(const client of clients){
   const before=match.snapshot();assert.ok((await client.request('board:roll',{matchId:before.id,turn:before.turn})).ok);
   now=match.snapshot().motion.endsAt;await until(()=>match.snapshot().phase==='property-action','arrival');
   assert.ok((await client.request('board:property-action',{matchId:before.id,turn:before.turn,action:'finish'})).ok);
  }
  await until(()=>a.state?.luck?.phase==='choose','luck launch');
  const first=a.state.luck,slot=first.activeSlot;assert.equal(slot,1);
  clients[slot].disconnect();assert.equal(a.state.luck.endsAt,now+4500);
  now+=1000;const renewed=await net.open(seats[slot]);assert.equal(a.state.luck.endsAt,first.endsAt);
  renewed.disconnect();now=a.state.luck.endsAt;
  await net.open(seats[slot]);assert.equal(a.state.luck.phase,'reveal');assert.equal(a.state.luck.last.kind,'timeout');
 }finally{transport.close();}
});

test('production branching settlement matches the preview for seven real engines and never pays the same round twice',async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let now=1000;
 const seats=Array.from({length:4},(_,slot)=>({id:'p'+slot,slot}));
 const match=createBoardMatch({players:seats,nodes,now:()=>now,random:()=>1,economyRandom:lo=>lo,crownRace:true,branching:true,economyEnabled:true,maxRounds:10});
 const net=mockNetwork(),transport=attachBoardSync(net.io,{match,authorize:s=>s.handshake.auth.seat,intervalMs:2,resultHoldMs:7000,reflexAutoAdvance:true,miniGameOrder:LIVE,...Object.fromEntries(LIVE.flatMap(k=>[[k+'Enabled',true],[k+'Options',{now:()=>now}]]))});
 try{
  const clients=await Promise.all(seats.map(p=>net.open(p))),first=clients[0];
  for(let round=1;round<=10;round++){
   for(let i=0;i<seats.length;i++){
    const before=match.snapshot(),client=clients[before.activeSlot],req={matchId:before.id,turn:before.turn};
    assert.equal(before.round,round);assert.ok((await client.request('board:roll',req)).ok);
    now=match.snapshot().motion.endsAt;await until(()=>match.snapshot().phase==='property-action','arrival');
    const pause=match.snapshot().economy;
    if(pause.offer.checkpoint)assert.ok((await client.request('board:property-action',{...req,action:'finish',checkpoint:pause.serial})).ok);
    const duel=match.snapshot().economy.duel;
    if(duel)for(const slot of duel.slots)assert.ok((await clients[slot].request('board:property-action',{...req,action:'duel',move:0})).ok);
    assert.ok((await client.request('board:property-action',{...req,action:'finish'})).ok);
   }
   const kind=LIVE[(round-1)%LIVE.length];
   await until(()=>!!first.state?.[kind],'hall launch');
   await until(()=>first.state[kind]?.phase==='results','hall results',()=>{now+=10000});
   const awards=first.state[kind].awards;assert.equal(awards.length,seats.length);
   const before=match.snapshot().economy.players;
   await wait();now+=7001;await until(()=>match.snapshot().lastMiniGame?.round===round,'settlement');
   const state=match.snapshot(),after=state.economy.players;
   for(const p of after){
    const award=awards.find(a=>a.slot===p.slot),old=before.find(a=>a.slot===p.slot),score=state.lastMiniGame.ranking.find(a=>a.slot===p.slot);
    assert.equal(score.reward,award.ka);assert.equal(p.bonus??null,award.bonus??null);
    const cashBonus=/^\+(\d+) KA$/.exec(award.bonus??'');
    assert.equal(p.cash-old.cash,award.ka+(cashBonus?Number(cashBonus[1]):0));
   }
   const snapshot=match.snapshot();
   assert.equal(match.nextRound(round,seats.map(s=>s.id),seats.length),false);
   assert.deepEqual(match.snapshot().economy,snapshot.economy);
  }
  assert.equal(match.snapshot().phase,'finished');
 }finally{transport.close();}
});

test('a disconnect at the exact ready-countdown deadline cannot cancel the committed launch for remaining seats',async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let now=1000;
 const seats=[{id:'a',slot:0},{id:'b',slot:1}],match=createBoardMatch({players:seats,nodes,now:()=>now,random:()=>1,economyEnabled:true,maxRounds:12});
 const net=mockNetwork(),transport=attachBoardSync(net.io,{match,authorize:s=>s.handshake.auth.seat,intervalMs:2,colorEnabled:true,colorOptions:{now:()=>now},requireMiniReady:true,autoStartReadyTimeout:true,gateNow:()=>now});
 try{
  const clients=await Promise.all(seats.map(p=>net.open(p))),[a,b]=clients;
  for(const client of clients){
   const before=match.snapshot(),req={matchId:before.id,turn:before.turn};
   assert.ok((await client.request('board:roll',req)).ok);
   now=match.snapshot().motion.endsAt;await until(()=>match.snapshot().phase==='property-action','arrival');
   assert.ok((await client.request('board:property-action',{...req,action:'finish'})).ok);
  }
  await until(()=>!!a.state.intro,'ready intro');
  for(const client of clients)assert.ok((await client.request('board:mini-ready',{round:1,ready:true})).ok);
  await until(()=>a.state.intro?.launchAt!==null,'countdown');
  now=a.state.intro.launchAt;b.disconnect();
  await until(()=>!!a.state.color,'committed launch');
  assert.equal(a.state.intro,null);assert.equal(a.state.color.phase,'prepare');
 }finally{transport.close();}
});

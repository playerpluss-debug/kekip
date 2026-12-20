const {Server}=require('socket.io'),{io}=require('socket.io-client'),http=require('node:http');
const test=require('node:test'),assert=require('node:assert/strict');
const {attachBoardSync}=require('../arena-world-sync'),{createBoardMatch}=require('../arena-world-turns');
const festival=require('../public/party-lab/festival').games;const {ORDER:games}=require('../arena-world-live');
for(const [size,maxRounds,branching=false] of [[2,20,true],[2,10],[3,10],[4,10],[6,15],[8,10],[8,10,true]])test((branching?"Crown ":"")+size+' clients play '+maxRounds+' rounds over localhost with accelerated server time',{timeout:90000},async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 const server=http.createServer(),net=new Server(server),clients=[];
 let time=1000;const now=()=>time,players=Array.from({length:size},(_,slot)=>({slot,id:'p'+slot}));
 const match=createBoardMatch({players,nodes,now,crownRace:true,branching,maxRounds});
 let finished=0;
 const sync=attachBoardSync(net,{intervalMs:5,match,gateNow:now,onFinished:()=>finished++,authorize:s=>players[s.handshake.auth.slot],requireMiniReady:true,reflexAutoAdvance:true,miniGameOrder:games,...Object.fromEntries(games.flatMap(k=>[[k+'Enabled',true],[k+'Options',{now}]]))});
 const wait=async(check,step=0)=>{for(let i=0;i<250;i++){if(check())return;time+=step;await new Promise(r=>setTimeout(r,6))}throw Error(JSON.stringify([match.snapshot().phase,match.snapshot().round,clients[0]?.state?.intro]))};
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const open=async slot=>{const c=io('http://127.0.0.1:'+server.address().port+'/arena-world-lab',{auth:{slot},transports:['websocket'],forceNew:true});clients[slot]=c;c.on('board:state',s=>c.state=s);await wait(()=>!!c.state)};
  await Promise.all(players.map(p=>open(p.slot)));
  const send=(slot,k,v)=>clients[slot].timeout(3500).emitWithAck('board:'+k,v);
  for(let round=1;round<=maxRounds;round++){
   for(let i=0;i<size;i++){
    const s=match.snapshot(),slot=s.activeSlot,req={turn:s.turn,matchId:s.id};
    if(round>1)assert.deepEqual(s.rollOrder,s.lastMiniGame.ranking.map(p=>p.slot));
    assert.equal(s.economy.chaos,round>maxRounds-(maxRounds===5?1:maxRounds===10?2:3));
    if(branching&&round===1){assert.ok((await send(slot,"property-action",{...req,action:"use",item:9})).ok);assert.equal((await send(slot,"property-action",{...req,action:"use",item:9})).ok,false)}
    const rolls=await Promise.all([send(slot,'roll',req),send(slot,'roll',req)]);assert.equal(rolls.filter(r=>r.ok).length,1);
    while(match.snapshot().motion){
    if(branching){let f;while((f=match.snapshot().motion.fork)&&!f.chosen){time=f.at+50;assert.ok((await send(slot,"property-action",{...req,action:"fork",index:f.index,fast:slot%2===0})).ok)}}
    time=match.snapshot().motion.endsAt;await wait(()=>clients[slot].state.phase==='property-action');
    const pause=match.snapshot().economy;
    if(pause.offer.checkpoint){
     const action=pause.players.find(p=>p.slot===slot).cash>=pause.price?'crown':'finish';
     const body={...req,action,checkpoint:pause.serial};
     assert.ok((await send(slot,'property-action',body)).ok);
     assert.equal((await send(slot,'property-action',body)).ok,false);
    }
    }
    const e=match.snapshot().economy;
    if(e.duel){
     const [a,b]=e.duel.slots;
     assert.ok((await send(a,'property-action',{...req,action:'duel',move:0})).ok);
     assert.ok((await send(b,'property-action',{...req,action:'duel',move:1})).ok);
    }
    if(e.offer.buy&&e.players.find(p=>p.slot===slot).cash>=e.price){
     const buy=j=>send(j,'property-action',{...req,action:'crown'});
     assert.deepEqual((await Promise.all([buy(slot),buy((slot+1)%size),buy(slot)])).map(r=>r.ok),[true,false,false]);
    }
    assert.ok((await send(slot,'property-action',{...req,action:'finish'})).ok);
   }
   await wait(()=>clients[0].state.intro?.round===round);
   if(round===1){clients[1].disconnect();await wait(()=>!clients[0].state.players[1].online);await open(1)}
   await Promise.all(players.map(p=>send(p.slot,'mini-ready',{round,ready:true})));
   const k=games[(round-1)%games.length];await wait(()=>!!clients[0].state[k],3500);
   if(round===2){clients[1].disconnect();await wait(()=>!clients[0].state.players[1].online);await open(1)}
   // Drive a live input from each eligible seat before advancing the remaining deadlines.
   const phase=festival[k]?'play':({color:'lit',luck:'choose',glass:'race',balance:'play',ice:'play',monster:'play',fishing:'play'})[k];
   await wait(()=>clients.every(c=>c.state[k]?.phase===phase),150);
   const {id,attempt,question,turn,activeSlot}=clients[0].state[k];
   time+=200;
   if(k==='luck'){
    assert.ok((await send(activeSlot,'luck-move',{id,turn,x:0,z:-1})).ok);
    const witness=(activeSlot+1)%size;
    clients[activeSlot].disconnect();await wait(()=>clients[witness].state.players.find(p=>p.slot===activeSlot).online===false);
    const ledger=clients[witness].state.economy;const before=clients[witness].state.luck;await open(activeSlot);
    time+=500;await new Promise(r=>setTimeout(r,40));
    const recovered=await clients[activeSlot].timeout(3500).emitWithAck('board:state-request');
    if(branching)assert.deepEqual(recovered.economy,ledger);
    assert.deepEqual(recovered.luck.position,before.position);assert.equal(recovered.luck.endsAt,before.endsAt);
   }else{
    const [event,body]=festival[k]?[k+'-input',{id,seq:1,x:0,z:-1,keys:1}]:{
     monster:['monster-input',{id,seq:1,x:0,z:-1,keys:1}],fishing:['fishing-input',{id,aim:Math.PI,seq:1,x:0,z:-1,keys:1}],reflex:['reflex-press',{id,attempt}],color:['color-choose',{id,question,choice:0}],
     length:['length-choose',{id,choice:1}],timing:['timing-press',{id,question}]
    }[k]||[k+'-input',{id,seq:1,x:0,z:-1,run:true,jump:k!=='ice',...(k==='ice'?{push:true}:{})}];
    const responses=await Promise.all(players.map(p=>send(p.slot,event,body)));
    for(const r of responses)assert.ok(r.ok,k+' '+JSON.stringify(r));
    if(k==='fishing'){
     time+=100;
     await wait(()=>clients.every(c=>c.state.fishing?.events.some(e=>e.type==='cast')));
     assert.equal((await send(0,event,{...body,seq:2,score:999})).ok,false);
    }
    if(festival[k]||k==='fishing'||k==='monster'){
     const before=clients[0].state[k],slot=before.boss??1,witness=(slot+1)%size;
     assert.equal((await send(slot,event,body)).ok,false);
     clients[slot].disconnect();
     await wait(()=>clients[witness].state.players.find(p=>p.slot===slot).online===false);
     time+=450;await open(slot);
     const after=clients[slot].state[k];
     assert.equal(after.id,before.id);assert.equal(after.endsAt,before.endsAt);
     assert.equal(after.boss,before.boss);
     assert.equal((await send(slot,event,body)).ok,false);
     assert.ok((await send(slot,event,{...body,seq:2,keys:0})).ok);
    }
   }
   await wait(()=>clients[0].state.lastMiniGame?.round===round,10000);
   assert.equal(clients[0].state.lastMiniGame.kind,k);
   if(k==='fishing'){
    const rows=clients[0].state.lastMiniGame.ranking;
    assert.equal(rows.length,size);
    rows.forEach((row,i)=>{
     assert.equal(row.rank,i+1);
     assert.equal(row.reward,require('../arena-world-crown').raceReward(i,size,round>maxRounds-(maxRounds===10?2:3)));
    });
   }
  }
  await wait(()=>clients.every(c=>c.state.phase==='finished')&&finished===1);for(const c of clients)assert.deepEqual(c.state.standings,match.snapshot().standings);
  await new Promise(r=>setTimeout(r,30));assert.equal(finished,1);
 }finally{clients.forEach(c=>c.disconnect());sync.close();await new Promise(r=>net.close(r))}
});

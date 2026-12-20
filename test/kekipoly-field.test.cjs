const test=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public/party-lab/kekipoly-field');
function setup(kind,n=2){
 let time=0,seq=0;
 const g=create(kind,{id:'test',slots:Array.from({length:n},(_,i)=>i),now:()=>time,random:()=>.25});
 const advance=ms=>{time+=ms;g.tick();return g.snapshot()};
 const send=(slot,keys,x=0,z=0)=>g.input(slot,{id:'test',seq:++seq,x,z,keys});
 return {g,advance,send}
}
for(const n of [2,3,4,6,8])for(const kind of ['monster','fishing'])test(kind+' '+n+' seats: role, reconnect, validation and settlement',()=>{
 const {g,send,advance}=setup(kind,n);
 assert.equal(send(0,1).ok,false);
 let s=advance(3000);const i=s.boss??0;
 assert.equal(send(i,1).ok,true);
 for(const data of [{seq:2},{seq:3,x:Infinity},{seq:4,score:1},{seq:5,id:'stale'},{seq:6,keys:32}])
  assert.equal(g.input(i,{id:'test',seq:2,x:0,z:0,keys:0,...data}).ok,false);
 g.setOnline(i,false);assert.equal(send(i,1).ok,false);advance(500);g.setOnline(i,true);
 assert.ok(send(i,0).ok);
 if(kind==='monster'){
  const roles=new Set([i]);
  while(s.swapAt<s.endsAt){s=advance(s.swapAt-g.snapshot().serverTime);roles.add(s.boss)}
  assert.equal(roles.size,n)
 }
 advance(125000);const result=g.result();assert.equal(result.length,n);
 assert.equal(send(0,1).ok,false);advance(1000);assert.deepEqual(g.result(),result);
 assert.ok(result.every((r,j)=>r.rank===j+1&&(!j||result[j-1].score>=r.score)))
});
function castAt(g,s,slot,f,seq=1){
 const p=s.players[slot];
 assert.ok(g.input(slot,{id:s.id,seq,x:0,z:0,keys:1,aim:Math.atan2(f.x-p.x,f.z-p.z)}).ok)
}
// Fixed seed and public positions only. Advance through the entire cast, including the fuse.
for(const [type,elapsed,slot,value,effect] of [
 [0,0,0,10,'bank'],[1,150,1,20,'bank'],[2,0,0,35,'bank'],[3,17500,1,50,'rare'],
 [4,45300,0,80,'surge'],[5,35450,0,0,'junk'],[6,17550,0,0,'blast'],[7,35000,0,0,'junk']
])test('automatic hook and payout for type '+type,()=>{
 const {g,advance}=setup('fishing');
 let s=advance(3000+elapsed);
 assert.equal(s.endsAt-s.startsAt,55000);
 castAt(g,s,slot,s.fish.find(f=>f?.type===type));
 const events=new Set();let attached=false,drag=0;
 for(let i=0;i<53;i++){
  if(type===4&&i>5&&i<22)g.input(slot,{id:s.id,seq:i,keys:0,x:0,z:.36});
  s=advance(50);s.events.forEach(e=>events.add(e.type));
  const p=s.players[slot];
  if(p.fish>=0){
   assert.equal(s.fish[p.fish].owner,slot);assert.equal(s.fish[p.fish].type,type);attached=true;
   drag=Math.max(drag,Math.abs(p.x+1.4))
  }
 }
 assert.ok(attached&&events.has(effect));assert.equal(s.players[slot].score,value);
 assert.equal(s.players[slot].count,+!!value);
 if(type===4)assert.ok(drag>.5);
 if(type===6){
  assert.ok(events.has('alarm')&&events.has('splash')&&events.has('return'));
  assert.ok(!s.players[slot].out&&s.players[slot].guard>s.serverTime)
 }
});
test('two casts at one fish award once; a miss returns fast',()=>{
 const {g,advance}=setup('fishing');const s=advance(3000),f=s.fish.find(f=>f?.type===0);
 for(const slot of [0,1])castAt(g,s,slot,f);
 const r=advance(850);
 assert.equal(r.events.filter(e=>e.type==='bite').length,1);
 assert.ok(r.events.some(e=>e.type==='miss'));
 assert.equal(r.players.reduce((sum,p)=>sum+p.score,0),10);
 assert.ok(r.players.every(p=>p.mode==='walk'))
});
test('tug interrupts a reel, releases ownership and protects against repeated hits',()=>{
 const {g,advance}=setup('fishing');let s=advance(3000);
 castAt(g,s,0,s.fish.find(f=>f?.type===2));s=advance(200);
 assert.equal(s.players[0].mode,'reel');
 castAt(g,s,1,s.players[0]);s=advance(100);
 const guard=s.players[0].guard;
 assert.ok(guard>s.serverTime&&s.players[0].stun>s.serverTime);
 assert.ok(!s.fish.some(f=>f?.owner===0));
 s=advance(600);assert.ok(s.players[0].x>0);
 castAt(g,s,1,s.players[0],2);s=advance(250);
 assert.equal(s.players[0].guard,guard);assert.ok(s.players.every(p=>!p.score))
});
test('invalid angles, obsolete actions and forged ownership are rejected; unplug releases fish',()=>{
 const {g,advance}=setup('fishing');let s=advance(3000);
 for(const fields of [{aim:NaN},{aim:4},{keys:2},{owner:0},{score:50,aim:0}]){
  assert.equal(g.input(0,{id:s.id,seq:1,x:0,z:0,keys:1,...fields}).ok,false)
 }
 castAt(g,s,0,s.fish.find(f=>f?.type===2));s=advance(200);
 assert.ok(s.fish.some(f=>f?.owner===0));g.setOnline(0,false);
 assert.ok(!g.snapshot().fish.some(f=>f?.owner===0));
 g.setOnline(0,true);assert.equal(advance(500).players[0].score,0)
});
test('unopposed giant drag can cause a fall and a protected return',()=>{
 const {g,advance}=setup('fishing');let s=advance(48300);
 castAt(g,s,0,s.fish.find(f=>f?.type===4));
 s=advance(1200);assert.ok(s.players[0].out);
 s=advance(1000);assert.ok(!s.players[0].out&&s.players[0].guard>s.serverTime)
});
test('jump telegraph, damage, collapse, capture and guarded respawn',()=>{
 const {advance,send}=setup('monster');advance(3000);
 send(0,8,1,0);let s=advance(50);assert.equal(s.attack.k,3);
 assert.ok(s.hp.every(h=>h===2));s=advance(1100);assert.ok(s.hp.includes(0));
 advance(600);send(0,1,1,0);s=advance(550);assert.ok(s.players[1].out);assert.ok(s.players[0].score>0);
 s=advance(1700);assert.equal(s.players[1].out,0);assert.ok(s.players[1].guard>s.serverTime)
});
test('stomp and roar have distinct windups and cannot be chained during cooldown',()=>{
 for(const k of [1,2]){
  const {advance,send}=setup('monster');advance(3000);send(0,1<<k);
  const s=advance(50);assert.equal(s.attack.k,k);
  send(0,0);advance(900);send(0,1<<k);assert.equal(advance(50).attack,null);
 }
});
test('throw consumes one nearby vehicle and refuses remote interaction',()=>{
 const {advance,send}=setup('monster');advance(3000);send(0,16);
 assert.equal(advance(100).attack,null);
 for(let i=0;i<4;i++){send(0,0,1);advance(200)}
 send(0,16);const s=advance(100);assert.equal(s.attack.k,4);
 assert.equal(s.vehicles.filter(v=>!v).length,1);
 assert.ok(advance(1100).events.some(e=>e.type==='blast'))
});
test('a crystal pays once while unavailable and disconnect releases movement',()=>{
 const {advance,send,g}=setup('monster');advance(3000);
 advance(800);send(1,0,0,1);const s=advance(50);assert.equal(s.players[1].crystals,1);
 assert.equal(advance(500).players[1].crystals,1);
 send(1,2,0,1);advance(150);g.setOnline(1,false);
 const p=advance(100).players[1];g.setOnline(1,true);assert.equal(advance(500).players[1].z,p.z)
});
test('offline giant keeps playing without taking rewards and hands the role back on reconnect',()=>{
 const {g,advance,send}=setup('monster');
 advance(3000);g.setOnline(0,false);
 const before=advance(100);assert.equal(before.attack.k,3);assert.equal(send(0,1).ok,false);
 const mid=advance(2650);assert.equal(mid.players[0].score,0);assert.equal(mid.boss,0);
 g.setOnline(0,true);assert.equal(send(0,0).ok,true);
 assert.equal(advance(100).swapAt,before.swapAt)
});
test('practice opponent completes both objectives with only public information',async()=>{
 const {training}=await import('../public/party-lab/kekipoly-field-hall.mjs');
 for(const kind of ['monster','fishing']){
  let t=0;
  const {game,bot}=training(kind,{now:()=>t,random:()=>.25});
  for(;t<=120000;t+=100){game.tick();bot(t)}
  const p=game.result().find(v=>v.slot===1);
  assert.ok(p.score>0);assert.ok(kind==='monster'?p.crystals>0:p.count>0)
 }
});
test('a last-step guard parries the giant without awarding capture points',()=>{
 const {advance,send}=setup('monster');advance(4600);send(0,0,1,0);advance(200);
 send(0,8,1,0);const a=advance(50).attack;
 advance(a.end-a.begin-30);assert.ok(send(1,4).ok);
 const r=advance(50);
 assert.ok(r.events.some(e=>e.type==='block'&&e.slot===1));
 assert.equal(r.players[1].out,0);assert.equal(r.players[0].count,0);
 assert.ok(r.players[0].stun>r.serverTime)
});
test('a runner cannot chain the shield or refresh it on another player’s role change',()=>{
 const {advance,send}=setup('monster',8);advance(5000);
 send(7,4);const s=advance(50),p=s.players[7];
 assert.equal(p.cd[2]-s.serverTime,16000);assert.equal(p.guard-s.serverTime,850);
 send(7,0);advance(8000);send(7,4);
 assert.equal(advance(50).players[7].guard,p.guard);
 send(7,0);const changed=advance(5000);
 assert.notEqual(changed.boss,s.boss);assert.equal(changed.players[7].cd[2],p.cd[2]);
 advance(3000);send(7,4);assert.ok(advance(50).players[7].guard>p.guard);
});

const test=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public/party-lab/kekipoly-field');
function setup(kind,n=2){
 let time=0,seq=0;
 const g=create(kind,{id:'test',slots:Array.from({length:n},(_,i)=>i),now:()=>time,random:()=>.25});
 const advance=ms=>{time+=ms;g.tick();return g.snapshot()};
 const send=(slot,keys,x=0,z=0)=>g.input(slot,{id:'test',seq:++seq,x,z,keys});
 return {g,advance,send}
}
for(const n of [2,3,4,8])for(const kind of ['monster','fishing'])test(kind+' '+n+' seats: role, reconnect, validation and settlement',()=>{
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
test('cast, slack and excessive tension release a fish, controlled reeling only pays at a bucket',()=>{
 for(const mode of ['slack','snap','bank']){
  const {advance,send}=setup('fishing');let s=advance(3000),fight=false,carry=false;
  for(let i=0;i<400;i++){
   const p=s.players[0];
   if(p.mode==='walk'&&fight)break;
   if(p.mode==='fight')fight=true;
   if(p.mode==='carry')carry=true;
   assert.equal(p.score,0);
   const keys=p.mode==='walk'||p.mode==='aim'&&p.charge<.55||p.mode==='fight'&&(mode==='snap'||mode==='bank'&&p.tension<.63)?1:0;
   send(0,keys,p.mode==='fight'?(mode==='snap'?-p.pull:p.pull):p.mode==='carry'&&p.x>-2.7?-1:0,p.mode==='carry'?1:0);
   s=advance(100)
  }
  assert.ok(fight);assert.equal(carry,mode==='bank');assert.equal(s.players[0].count,Number(carry));
  if(carry)assert.ok(s.players[0].score>0)
 }
});
test('shove has immunity and cooldown; stale movement expires',()=>{
 const {advance,send}=setup('fishing');advance(3000);send(0,0,1);advance(200);send(0,4);let s=advance(50);
 assert.ok(s.players[1].stun>s.serverTime);const cd=s.players[0].cd[2];send(0,0);advance(50);send(0,4);
 assert.equal(advance(2000).players[0].cd[2],cd);assert.equal(advance(100).players[0].speed,0)
});
test('jump telegraph, damage, collapse, capture and guarded respawn',()=>{
 const {advance,send}=setup('monster');advance(3000);
 send(0,8,1,0);let s=advance(50);assert.equal(s.attack.k,3);
 assert.ok(s.hp.every(h=>h===2));s=advance(1000);assert.ok(s.hp.includes(0));
 advance(600);send(0,1,1,0);s=advance(450);assert.ok(s.players[1].out);assert.ok(s.players[0].score>0);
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

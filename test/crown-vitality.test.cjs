const test=require('node:test'),assert=require('node:assert/strict');
const {createRace}=require('../arena-world-crown'),{createBoardMatch}=require('../arena-world-turns');
const {skyways,routePath,distances}=require('../crown-routes.cjs');
const setup=(n=2)=>{
 const seats=Array.from({length:n},(_,slot)=>({slot,id:String(slot),node:1}));
 const r=createRace(seats,10,lo=>lo,65,{branching:true,stockRandom:lo=>lo}),read=()=>r.snapshot();
 function buy(p,id){
  p.node=({0:28,1:5,2:20,3:5,4:20,5:5,6:8,7:28,8:5,9:5,10:36,11:36,12:8,13:20,14:36,15:8,16:28,17:20})[id];r.arrive(p,[p.node]);assert.ok(r.purchase(p,{action:'shop',item:id}));r.reset();p.node=1;
 }
 const use=(p,item,extra={})=>r.use(p,{action:'use',item,...extra});
 return {r,seats,read,buy,use};
};
test('every skyway matches the rendered arc and consumes exactly one walking step',async()=>{
 const {crownNodes,crownRouteBetweenStops,skyways:client}=await import('../public/party-lab/crown-routes.mjs');
 assert.deepEqual(client,skyways);
 for(const [from,{to,damage}] of skyways){
  const a=crownNodes[from-1],b=crownNodes[to-1];
  assert.equal(distances(from).get(to),1);assert.equal(routePath(from,1,true)[0],to);
  for(const t of [0,1]){const v=crownRouteBetweenStops(a,b,t),goal=t?b:a;assert.ok(Math.hypot(v.x-goal.x,v.z-goal.z,v.y-goal.y)<1e-6)}
  const {seats:[p],r,read}=setup();p.node=from;r.roll(p,()=>1);p.node=to;r.arrive(p,[to]);
  assert.equal(read().players[0].hp,100-damage);
 }
});
test('multiple junctions are server timed, replay resistant and bounded after disconnect',async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 let now=0;const m=createBoardMatch({players:setup().seats,nodes,crownRace:true,branching:true,economyRandom:lo=>lo,random:()=>6,now:()=>now});
 const req={turn:1,matchId:m.snapshot().id};m.roll('0',req);
 const pick=index=>m.propertyAction('0',{...req,action:'fork',fast:true,index}).ok;
 let f=m.snapshot().motion.fork;now=f.at+18000;assert.ok(pick(0));
 f=m.snapshot().motion.fork;assert.equal(f.node,5);assert.equal(f.index,2);now=f.at+1000;assert.equal(pick(0),false);assert.ok(pick(2));
 const {motion}=m.snapshot();assert.equal(motion.path.length,6);assert.equal(motion.path[2],20);assert.equal(motion.fork.node,22);
 m.setOnline('0',false);const end=m.snapshot().motion;assert.ok(end.fork.until-end.fork.at<=4500);
 now=end.endsAt;m.tick();assert.equal(m.snapshot().economy.players[0].hp,85);
});
test('attacks respect range, shield, health and one item per turn',()=>{
 const {seats:[a,b],r,buy,read,use}=setup();
 buy(b,4);assert.ok(use(b,4));r.reset();buy(a,10);
 assert.equal(use(a,10,{toSlot:0}),false);assert.ok(use(a,10,{toSlot:1}));assert.equal(read().players[1].hp,100);assert.equal(read().players[1].shield,false);
 assert.equal(read().players[0].damage,0);
 assert.equal(use(a,9),false);r.reset();r.settle(['0','1'],2);buy(a,10);assert.ok(use(a,10,{toSlot:1}));assert.equal(read().players[1].hp,68);
 assert.equal(read().players[0].damage,32);
 r.reset();buy(b,12);assert.ok(use(b,12));assert.equal(read().players[1].hp,100);
 const {seats:[x,y],buy:shop,use:cast}=setup();shop(x,14);y.node=25;assert.equal(cast(x,14),false);y.node=2;assert.ok(cast(x,14));
});
test('mine cannot stack, hits once on pass, expires after three rounds',()=>{
 const {seats:[a,b],buy,use,r,read}=setup();buy(a,11);assert.ok(use(a,11,{offset:2}));r.reset();
 buy(b,11);assert.equal(use(b,11,{offset:2}),false);b.node=4;r.arrive(b,[2,3,4]);assert.equal(read().players[1].hp,74);assert.equal(read().traps.length,0);
 assert.equal(read().players[0].damage,26);
 r.reset();assert.ok(use(b,11,{offset:1}));for(let i=0;i<3;i++)r.settle(['0','1'],0);assert.equal(read().traps.length,0);
});
test('defeat keeps crowns and inventory, caps cash loss and prevents consecutive focus',()=>{
 const {seats,r,read,buy,use}=setup(5),victim=seats[4];victim.node=2;
 for(let i=0;i<4;i++){
  if(i===2){buy(seats[i],10);assert.equal(use(seats[i],10,{toSlot:4}),false);r.settle(seats.map(p=>p.id),0)}
  else buy(seats[i],10);
  assert.ok(use(seats[i],10,{toSlot:4}));r.reset();
 }
 const q=read().players[4];assert.equal(victim.node,1);assert.equal(q.hp,100);assert.equal(q.cash,17);assert.deepEqual(q.items,[9]);assert.ok(q.protected);
 assert.equal(read().players[3].damage,4);assert.equal(read().players[3].knockouts,1);
 r.settle(seats.map(p=>p.id),0);assert.ok(read().players[4].protected);
 r.settle(seats.map(p=>p.id),0);assert.equal(read().players[4].protected,false);
});
test('full shop needs matching replacement and payment, winner reward respects capacity',()=>{
 const {seats:[a],r,read,buy}=setup();buy(a,8);buy(a,8);a.node=20;r.arrive(a,[20]);
 const req={action:'shop',item:4,replace:1};assert.equal(r.purchase(a,req),false);assert.ok(r.purchase(a,{...req,previous:8}));assert.equal(read().players[0].cash,0);
 r.settle(['0','1'],2);assert.deepEqual(read().players[0].items,[9,4,8]);assert.equal(read().players[0].bonus,'+1 KA');
});
test('central gates pay a single crossing bonus per round, even across different routes',()=>{
 const {seats:[a],r,read}=setup();
 function cross(from,to){
  a.node=from;r.roll(a,lo=>lo);a.node=to;r.arrive(a,[to]);
  const paid=read().event.includes('Yıldız Kapısı');r.reset();return paid;
 }
 assert.equal(cross(5,20),true);
 assert.equal(cross(13,39),false);
 r.settle(['0','1'],0);
 assert.equal(cross(13,39),true);
});
test('spring boot respects forks, a single collateral collision and shields',()=>{
 const {r,seats:[a,b,c,d],buy,use,read}=setup(4);
 buy(a,16);buy(c,4);use(c,4);r.reset();
 b.node=4;
 assert.equal(use(a,16,{toSlot:0}),false);
 assert.ok(use(a,16,{toSlot:1}));
 assert.equal(b.node,1);assert.equal(read().collision,2);
 assert.deepEqual(read().players.map(p=>p.hp),[100,84,100,100]);
 assert.equal(read().players[2].shield,false);
 assert.equal(use(a,16,{toSlot:1}),false);
 r.reset();assert.equal(read().collision,undefined);
 buy(d,16);b.node=3;c.node=2;
 assert.ok(use(d,16,{toSlot:1}));
 assert.equal(b.node,2);assert.equal(read().players[2].hp,92);
 assert.equal(read().players[3].damage,24);
});
test('frost cape clears ice and absorbs a kick without displacement',()=>{
 const {r,seats:[a,b,c],buy,use,read}=setup(3);
 buy(a,2);buy(b,17);buy(c,16);b.node=2;
 assert.ok(use(a,2,{toSlot:1}));r.reset();assert.ok(read().players[1].ice);
 assert.ok(use(b,17));r.reset();assert.equal(read().players[1].ice,false);
 assert.ok(use(c,16,{toSlot:1}));assert.equal(b.node,2);
 assert.equal(read().players[1].hp,100);assert.equal(read().players[1].shield,false);
});

const test=require('node:test'),assert=require('node:assert/strict');
const {createRace,compare}=require('../arena-world-crown');
const {createBoardMatch}=require('../arena-world-turns');
const seats=()=>[0,1].map(slot=>({slot,id:String(slot),node:1}));
const low=lo=>lo;
test('crown purchase requires funds, changes location and cannot repeat',()=>{
 const players=seats(),r=createRace(players,12,low);
 players[0].node=10;r.arrive(players[0],[10]);const buy=()=>r.purchase(players[0],{action:'crown'});
 assert.equal(buy(),false);r.reset();for(let i=0;i<4;i++)r.settle(['0','1'],2);r.arrive(players[0],[10]);
 assert.ok(buy());assert.equal(buy(),false);assert.equal(r.snapshot().players[0].crowns,1);
 assert.ok(!r.snapshot().crowns.includes(10));assert.equal(r.snapshot().players[0].cash,68-r.snapshot().price);
 for(let i=5;i<9;i++)r.settle(['0','1'],2);
 assert.equal(r.snapshot().chaos,false);r.settle(['0','1'],2);
 assert.equal(r.snapshot().crowns.length,2);assert.equal(r.reward(0),18);
 assert.equal(compare({crowns:2,cash:0},{crowns:1,cash:999}),-1);
 assert.equal(compare({crowns:2,cash:1,wins:0},{crowns:2,cash:1,wins:1}),1);
});
test('shop, shield, ice, trap, alternate route, portal and all item ids',()=>{
 for(let i=0;i<10;i++){
  const [a,b]=seats(),r=createRace([a,b],16,low);
  const shop=(p,item)=>{p.node=5;r.arrive(p,[5]);assert.ok(r.purchase(p,{action:'shop',item}));assert.ok(!r.purchase(p,{action:'shop',item}));r.reset()};
  shop(b,4);assert.ok(r.use(b,{action:'use',item:4}));r.reset();
  shop(a,i);a.node=1;b.node=1;
  if([2,3,5].includes(i))assert.ok(!r.use(a,{action:'use',item:i,toSlot:0}));
  assert.ok(r.use(a,{action:'use',item:i,toSlot:1,offset:1}));
  assert.ok(!r.use(a,{action:'use',item:9}));
  if([2,3,5].includes(i))assert.equal(r.snapshot().players[1].shield,false);
  if(i===8){b.node=2;r.arrive(b,[2]);assert.equal(r.snapshot().traps.length,0);assert.equal(r.snapshot().players[1].shield,false)}
  r.reset();r.use(a,{action:'route',fast:true});assert.equal(r.roll(a,low).path[0],5);
  a.node=12;r.arrive(a,[12]);assert.equal(a.node,23);
 }
});
test('server deadlines, out-of-turn and stale actions, reconnect',async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 let now=0;const m=createBoardMatch({players:seats(),nodes,crownRace:true,random:low,now:()=>now});
 const req={matchId:m.snapshot().id,turn:1};
 m.beginClock();assert.ok(!m.roll('1',req).ok);assert.ok(!m.propertyAction('1',{...req,action:'use',item:9}).ok);
 now=35001;m.tick();assert.deepEqual(m.snapshot().motion.path,[2]);assert.ok(!m.roll('0',req).ok);
 assert.ok(!m.propertyAction('0',{...req,action:'use',item:9}).ok);
 now=m.snapshot().motion.endsAt;m.tick();m.setOnline('0',false);now+=6001;m.tick();m.setOnline('0',true);
 assert.equal(m.snapshot().activeSlot,1);assert.ok(!m.propertyAction('0',{...req,action:'finish'}).ok)
});
test('rematch preserves seats and clears readiness',()=>{
 const {createArenaLobby}=require('../arena-world-lobby');let phase='playing',closed=0;
 const l=createArenaLobby({onStart:()=>({snapshot:()=>({phase})}),onClose:()=>closed++});
 const code=l.create({id:'a',username:'A'}).room.code;l.join({id:'b',username:'B'},code);
 for(const id of ['a','b'])l.ready(id,true,'gece');
 assert.ok(l.start('a').ok);assert.ok(!l.rematch('a',()=>true).ok);phase='finished';
 assert.ok(!l.rematch('b',()=>true).ok);const r=l.rematch('a',()=>true).room;
 assert.equal(r.code,code);assert.equal(closed,1);assert.ok(r.players.every(p=>!p.ready));assert.equal(r.phase,'waiting')
});
test('Three stage uses finite matrices and supports podium and disposal',async t=>{
 try{require.resolve('three')}catch{return t.skip('Optional Three.js QA dependency')}
 global.matchMedia=()=>({matches:false});
 const T=await import('three'),{raceStage}=await import('../public/party-lab/crown-stage.mjs'),{nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 const scene=new T.Scene(),stage=raceStage(T,scene,nodes),race=createRace(seats(),12,low);
 const camera=new T.PerspectiveCamera(),pawns=[new T.Group(),new T.Group()];
 for(const phase of ['await-roll','finished']){
  stage.state({phase,economy:race.snapshot(),standings:race.standings()});stage.update(performance.now()+2000,{getPawn:i=>pawns[i]},camera,{target:new T.Vector3()});
  scene.updateMatrixWorld();scene.traverse(o=>{assert.ok(o.matrixWorld.elements.every(Number.isFinite));if(o.instanceMatrix)assert.ok(o.instanceMatrix.array.every(Number.isFinite))})
 }
 stage.dispose();assert.equal(scene.children.length,0)
});
test('balanced bags have no adjacent repeats, including across cycles',()=>{
 const {schedule,ORDER}=require('../arena-world-live');
 assert.deepEqual(ORDER,['color','luck','glass','balance','ice','fishing','monster','convoy','fuse','market','rubble','coop','highway','polarity','stalls','jets','vault','swap','den']);
 for(let i=0;i<50;i++){
  const order=schedule(57);assert.equal(order.length,57);
  for(let j=0;j<57;j+=ORDER.length)assert.deepEqual(new Set(order.slice(j,j+ORDER.length)),new Set(ORDER));
  assert.ok(order.every((x,k)=>x!==order[k-1]))
 }
});
test('reconnecting never extends the original turn deadline',async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 let now=100;const m=createBoardMatch({players:seats(),nodes,crownRace:true,random:low,now:()=>now});
 m.beginClock();const end=m.snapshot().offlineDeadline;
 now=end-1200;m.setOnline('0',false);assert.equal(m.snapshot().offlineDeadline,end);
 now+=500;m.setOnline('0',true);assert.equal(m.snapshot().offlineDeadline,end);
 now=end;m.tick();assert.equal(m.snapshot().phase,'moving')
});
test('a junction accepts exactly one timed choice from the moving seat',async()=>{
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 let now=0;const m=createBoardMatch({players:seats(),nodes,crownRace:true,random:()=>3,now:()=>now});
 const req={matchId:m.snapshot().id,turn:1};
 m.roll('0',req);const f=m.snapshot().motion.fork;
 const pick=id=>m.propertyAction(id,{...req,action:'fork',fast:true}).ok;
 assert.equal(pick('0'),false);now=f.at+200;assert.equal(pick('1'),false);assert.ok(pick('0'));assert.equal(pick('0'),false);
 assert.deepEqual(m.snapshot().motion.path,[5,6,7]);now=m.snapshot().motion.endsAt;m.tick();
 const duel=(id,move)=>m.propertyAction(id,{...req,action:'duel',move}).ok;
 assert.ok(duel('0',0));assert.equal(duel('0',2),false);
 assert.deepEqual(m.snapshot().economy.duel,{slots:[0,1],ready:[0]});
 assert.ok(duel('1',2));assert.equal(m.snapshot().economy.players[0].cash,26)
});
test('duel timeout credits a sole participant once and leaves both idle players unchanged',()=>{
 const ps=seats(),r=createRace(ps,10,low);ps[0].node=7;r.arrive(ps[0],[7]);r.settleDuel();
 assert.equal(r.snapshot().players[0].cash,20);r.arrive(ps[0],[7]);r.play(1,2);r.settleDuel();r.settleDuel();assert.equal(r.snapshot().players[1].cash,26)
});
async function inspectFinalPodium(t,count,width,height){
 try{require.resolve('three')}catch{t.skip('Optional Three.js QA dependency');return;}
 const T=await import('three'),{createFinalPodium}=await import('../public/party-lab/crown-podium.mjs');
 const previous=global.document;global.document={getElementById:()=>null};t.after(()=>{global.document=previous});
 const players=Array.from({length:count},(_,slot)=>({slot,id:String(slot),node:1})),race=createRace(players,10,low),standings=race.standings();
 assert.equal(standings.filter(p=>p.rank===1).length,count);
 const scene=new T.Scene(),pawns=players.map((_,i)=>{const p=new T.Group();p.position.set(i,0,-2);p.userData.label=new T.Group();p.userData.label.position.y=2.2;p.add(p.userData.label);scene.add(p);return p});
 const old=pawns.map(p=>p.position.clone()),podium=createFinalPodium(T,true);let drawn=false;
 const renderer={domElement:{getBoundingClientRect:()=>({width,height,left:0,top:0})},render(world,camera){
  drawn=true;world.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const positions=pawns.map(p=>p.getWorldPosition(new T.Vector3()));
  assert.equal(new Set(positions.map(p=>p.x+':'+p.z)).size,count);
  for(const [i,p] of pawns.entries()){
   assert.ok(positions[i].y>=1.3);assert.equal(p.userData.label.visible,false);
   const crown=p.parent.getObjectByName('Final champion crown');assert.ok(crown?.visible);
   for(const x of [-.7,.7])for(const y of [0,2.8]){
    const v=positions[i].clone().add(new T.Vector3(x,y,0)).project(camera);
    assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1,JSON.stringify(v));
   }
  }
  assert.equal(world.getObjectByName('Final confetti').visible,false);
 }};
 try{assert.equal(podium.render(renderer,{getPawn:i=>pawns[i]},100,{id:'test',ranking:standings}),true);assert.ok(drawn);
  for(const [i,p] of pawns.entries()){assert.equal(p.parent,scene);assert.ok(p.position.equals(old[i]));assert.equal(p.userData.label.visible,true);}
 }finally{podium.dispose();}
}
test('all tied champions have an elevated podium position and no nameplate over the crown',async t=>{await inspectFinalPodium(t,2,1100,760)});
test('A missing host cannot lock a rematch and old board seats survive until rematch',()=>{
 const {createArenaLobby}=require('../arena-world-lobby');
 let t=0,phase='playing',closed=0;
 const online=new Set(['b','c']);
 const l=createArenaLobby({now:()=>t,inLobby:id=>online.has(id),onStart:()=>({phaseInfo:()=>({phase})}),onClose:()=>closed++});
 const account=id=>({id,username:id});
 const code=l.create(account('a'),15).room.code;
 for(const id of ['b','c'])l.join(account(id),code);
 for(const id of ['a','b','c'])l.ready(id,true,'gece');
 assert.ok(l.start('a').ok);l.disconnect('a');t+=120000;l.sweep();
 assert.equal(l.state('b').hostSlot,0);
 phase='finished';l.sweep();t+=89999;l.sweep();
 assert.equal(l.rematch('b',id=>online.has(id)).error,'HOST_ONLY');
 t++;l.sweep();assert.equal(l.state('b').hostSlot,1);
 assert.equal(l.authorize('a',code).slot,0);
 assert.ok(l.rematch('b',id=>online.has(id)).ok);assert.equal(closed,1);
 assert.equal(l.authorize('a',code),null);
 t+=89999;l.sweep();assert.equal(l.state('b').players.length,3);
 t++;l.sweep();assert.equal(l.state('a'),null);
 for(const id of ['b','c'])l.ready(id,true,'golge');
 phase='playing';assert.ok(l.start('b').ok);
 assert.equal(l.authorize('c',code).slot,2)
});
test('Rejoining during the grace period keeps the seat and cancels expiry',()=>{
 const {createArenaLobby}=require('../arena-world-lobby');let t=0;
 const l=createArenaLobby({now:()=>t}),a={id:'a',username:'A'};
 const code=l.create(a).room.code;l.join({id:'b',username:'B'},code);
 l.ready('a',true,'gece');l.disconnect('a');t=89000;l.reconnect(a);t=100000;l.sweep();
 assert.equal(l.state('a').hostSlot,0);assert.equal(l.state('a').players[0].ready,false);
 l.disconnect('a');t+=90000;l.sweep();assert.equal(l.state('b').hostSlot,1);
 assert.equal(l.join(a,code).room.you,0);assert.equal(l.state('a').hostSlot,1)
});

test('Eight tied champions fit a portrait podium without animated confetti in reduced motion',async t=>{await inspectFinalPodium(t,8,390,844)});

test('Disconnect cancels pending motion and jump or push without resetting physics or sequence',()=>{
 for(const [kind,create] of [['glass',require('../arena-world-glass').createGlassGame],['balance',require('../arena-world-balance').createBalanceGame],['ice',require('../arena-world-ice').createIceGame]]){
  let time=0;const make=()=>create({slots:[0,1],now:()=>time,random:()=>0,id:kind}),g=make(),control=make();
  time=3000;g.tick();control.tick();const input={id:kind,seq:1,x:0,z:1,run:true,jump:kind!=='ice',...(kind==='ice'?{push:true}:{})};
  assert.ok(g.input(0,input).ok);g.clearInput(0);time+=100;g.tick();control.tick();
  const read=x=>x.snapshot().players[0];const p=read(g),q=read(control);
  for(const k of ['x','y','z','grounded','status','speed','pushAt'])assert.equal(p[k],q[k],kind+' '+k);
  assert.equal(p.inputSeq,1);assert.equal(g.input(0,input).ok,false);
  assert.ok(g.input(0,{...input,seq:2}).ok);
 }
});


test('branched Crown map has exclusive playable stops and a remote-weighted crown draw',async()=>{
 const g=require('../crown-routes.cjs'),client=await import('../public/party-lab/crown-routes.mjs');
 assert.deepEqual(client.junctions,g.junctions);assert.equal(g.distances(1).size,44);
 for(const j of g.junctions){const length=j.main.length+1;assert.deepEqual(g.routePath(j.fork,length),[...j.main,j.join]);assert.deepEqual(g.routePath(j.fork,length,true),[...j.side,j.join]);assert.ok(j.side.every(n=>!g.routePath(j.fork,length).includes(n)));}
 const players=[{node:1},{node:1}],remote=g.chooseCrown(players,[],null,(a,b)=>a);
 assert.ok(g.distances(1).get(remote)>=7);assert.notEqual(remote,1);
 const unrestricted=g.chooseCrown(players,[],null,(a,b)=>b===100?99:a);assert.notEqual(unrestricted,1);
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');let now=0;
 const m=createBoardMatch({players:seats(),nodes,crownRace:true,branching:true,maxRounds:10,random:()=>3,economyRandom:low,now:()=>now});
 const req={matchId:m.snapshot().id,turn:1};assert.ok(m.roll('0',req).ok);let f=m.snapshot().motion.fork;
 assert.deepEqual(f.paths,{main:[2,3,6],side:[4,5,6]});now=f.at+1;assert.ok(m.propertyAction('0',{...req,action:'fork',fast:true}).ok);
 assert.deepEqual(m.snapshot().motion.path,[4,5,6]);assert.ok(!m.propertyAction('0',{...req,action:'fork',fast:true}).ok);
});


test('arrival reports original portal landing, authoritative balance and resets once per turn',()=>{
 const ps=seats(),r=createRace(ps,10,low);ps[0].node=2;r.arrive(ps[0],[2]);let a=r.snapshot().arrival;
 assert.equal(a.tile,'gain');assert.equal(a.cashDelta,3);assert.equal(a.slot,0);assert.equal(a.node,2);
 r.reset();assert.equal(r.snapshot().arrival,null);ps[0].node=12;r.arrive(ps[0],[12]);a=r.snapshot().arrival;assert.equal(a.tile,'portal');assert.equal(a.node,12);assert.equal(a.to,23);assert.equal(ps[0].node,23);
});

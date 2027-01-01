const test=require('node:test'),assert=require('node:assert/strict');
const {createRace}=require('../arena-world-crown');
const {distances,chooseCrown}=require('../crown-routes.cjs');
const low=a=>a;
function setup(){
 const seats=[{id:0,slot:0,node:1},{id:1,slot:1,node:1}];
 return {seats,race:createRace(seats,10,low,65,{branching:true})};
}
test('Routes remain reachable through all seasons and reject invented destinations',()=>{
 const {race,seats}=setup(),p=seats[0];
 for(let i=1;i<=10;i++){
  const links=race.snapshot().links;
  assert.equal(links.some(l=>l.from===30),i%2===1);
  for(let n=1;n<=44;n++)assert.equal(distances(n,links).size,44);
  p.node=3;race.arrive(p,[3]);
  const before=race.snapshot().players[0].cash;
  assert.ok(race.purchase(p,{action:'transfer',to:99,cost:-200}));
  assert.equal(p.node,24);assert.equal(race.snapshot().players[0].cash,before-6);
  assert.equal(race.purchase(p,{action:'transfer'}),false);
  race.reset();race.settle([0,1],2);
 }
});
test('A buyer cannot receive an immediate crown through a live link',()=>{
 const {race,seats}=setup(),links=race.snapshot().links;
 seats[0].node=3;
 const d=distances(3,links);
 for(let i=0;i<100;i++){
  const n=chooseCrown(seats,[],17,(a,b)=>a+i%(b-a),links,[0]);
  assert.ok(d.get(n)>2);assert.notEqual(n,17);
 }
});
test('Podium restores original parents, transforms and hidden spectators even on render failure',async()=>{
 const T=await import('three'),{createPodium}=await import('../public/party-lab/crown-podium.mjs');
 const podium=createPodium(T,false),parent=new T.Group(),pawn=new T.Group();
 parent.add(pawn);pawn.visible=false;pawn.position.set(1,2,3);
 const renderer={domElement:{width:390,height:840},render(){assert.notEqual(pawn.parent,parent);throw Error('render interrupted')}};
 assert.throws(()=>podium.render(renderer,{getPawn:()=>pawn},100,{id:1,phase:'results',ranking:[{slot:0}]}),/render interrupted/);
 assert.equal(pawn.parent,parent);assert.equal(pawn.visible,false);assert.deepEqual(pawn.position.toArray(),[1,2,3]);podium.dispose();
});
test('Two portals charge only one successful attack and never stack',()=>{
 const seats=[0,1].map(slot=>({slot,node:1}));
 const race=createRace(seats,10,(a,b)=>b===20?11:a,65,{branching:true});
 const [p,q]=seats;
 assert(race.use(p,{action:'use',item:9}));race.reset();
 for(let i=0;i<2;i++){
  p.node=12;race.arrive(p,[12]);race.reset();
  assert.equal(race.snapshot().players[0].tpPower,true);
 }
 assert(!race.use(p,{action:'use',item:10,toSlot:7}));
 q.node=p.node;
 assert(race.use(p,{action:'use',item:10,toSlot:1}));
 const [a,b]=race.snapshot().players;
 assert.equal(a.tpPower,false);assert.equal(b.hp,36);
});

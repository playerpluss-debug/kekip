const test=require('node:test'),assert=require('node:assert/strict');
const {createRace}=require('../arena-world-crown');
function setup(){
 const seats=[{slot:0,id:'a',node:1},{slot:1,id:'b',node:1}];
 const r=createRace(seats,10,a=>a,65,{branching:true});
 function walk(path){seats[0].node=path.at(-1);r.arrive(seats[0],path);return r.snapshot().players[0]}
 return {r,walk,seats};
}
test('Each branch has a server-priced mission and pays only once across both lanes',()=>{
 for(const q of setup().r.snapshot().contracts)for(const lane of q.lanes){
  const {r,walk}=setup();
  assert.equal(walk(lane.steps).contractKA,lane.reward);
  r.reset();assert.equal(walk(q.lanes[0].steps).contractKA,lane.reward);
  assert.equal(r.snapshot().players[1].contractKA,0);
 }
});
test('Contracts survive turn resets, but not missed steps or transfers',()=>{
 const {r,walk,seats}=setup();
 assert.equal(walk([23]).contract.next,1);r.reset();
 assert.equal(walk([24]).contract.next,2);r.reset();
 assert.equal(walk([25]).contractKA,3);
 r.reset();walk([16]);assert.ok(r.purchase(seats[0],{action:'transfer'}));
 assert.equal(r.snapshot().players[0].contract,null);
 r.reset();assert.equal(walk([18]).contractKA,3);
 r.reset();walk([9]);r.reset();assert.equal(walk([11]).contractKA,3);
});
test('All bridge ramps join at ground level and cover identical client and server paths',async()=>{
 const server=require('../crown-routes.cjs'),client=await import('../public/party-lab/crown-routes.mjs');
 for(let n=1;n<=44;n++){
  assert.equal(server.distances(n).size,44);
  for(const side of [true,false])assert.deepEqual(client.routePath(n,12,side),server.routePath(n,12,side));
 }
 for(const {points,fork} of client.crownRoadLanes()){
  assert.equal(points[0].y,.34);assert.equal(points.at(-1).y,.34);
  if([8,15,22,29].includes(fork))assert.ok(points[32].y>1.1);
 }
});
test('Ice travel has one receipt and skips the duel waypoint',async()=>{
 const {r,walk,seats}=setup();
 walk([16]);
 assert.equal(r.purchase(seats[0],{action:'transfer',to:17}),true);
 const {arrival,duel}=r.snapshot();
 assert.equal(arrival.to,18);assert.equal(duel,null);
 const {landingSummary}=await import('../public/party-lab/crown-arrival.mjs');
 assert.equal(landingSummary(arrival).name,'Buz kaydırağı');
 assert.equal(r.purchase(seats[0],{action:'transfer'}),false);
});

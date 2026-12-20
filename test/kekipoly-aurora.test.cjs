const test=require('node:test'),assert=require('node:assert/strict');
const {createGlassGame,TILES}=require('../arena-world-glass');
const {distances,skyways}=require('../crown-routes.cjs');
function race(lane=0){
 let clock=0,seq=0;
 const game=createGlassGame({slots:[0,1],id:'x',now:()=>clock,random:()=>lane});
 const send=(extra={})=>game.input(0,{id:'x',seq:++seq,x:0,z:0,run:false,jump:true,...extra});
 const read=()=>game.snapshot().players[0];
 const wait=ms=>{clock+=ms;game.tick();return read()};
 return {game,send,wait,read};
}
test('glass tap never accepts a position, skipped row or invalid lane',()=>{
 const {send,wait,game}=race();
 for(const extra of [{lane:3},{lane:-1},{lane:.5},{lane:0,row:2},{lane:0,jump:false},{lane:0,target:1},{lane:NaN}])assert.equal(send(extra).ok,false);
 assert.equal(game.snapshot().tiles.length,24);
 assert.equal(TILES.length,24);
 for(const lane of [0,1,2])assert.equal(send({lane}).ok,false);
 assert.ok(send().ok);const p=wait(1300);assert.equal(p.row,-1);assert.ok(p.grounded);
 assert.ok(game.snapshot().tiles.every(t=>t.state==='unknown'));
});
test('late air input buffers once, early presses expire, disconnect clears intent',()=>{
 for(const [ms,disconnect,expected] of [[1100,false,false],[250,false,true],[1100,true,true]]){
  const {game,send,wait}=race();send();wait(ms);send();if(disconnect)game.clearInput(0);
  const p=wait(1450-ms);assert.equal(p.grounded,expected);assert.equal(p.row,-1);
 }
});
test('edge grace permits a late jump but walking cannot cross a gap',()=>{
 for(const rescue of [true,false]){
  const {send,wait}=race();send({jump:false,z:-1});wait(350);send({jump:false,z:-1});
  const edge=wait(300);assert.equal(edge.grounded,false);assert.equal(edge.status,'racing');
  if(rescue)send({z:-1});
  const p=wait(350);assert.equal(p.status,rescue?'racing':'falling');if(rescue)assert.ok(p.y>0);
 }
});
test('new paths match the server graph from all 44 possible origins',async()=>{
 const client=await import('../public/party-lab/crown-routes.mjs');
 assert.deepEqual(client.skyways,skyways);
 for(let i=1;i<=44;i++){
  const d=distances(i);assert.equal(d.size,44);assert.deepEqual(client.distances(i),d);
  for(const [from,{to}] of skyways)assert.ok(d.get(to)<=d.get(from)+1);
 }
});
test('local practice contains every engine and runs without a server',async()=>{
 const engines=await import('../public/party-lab/kekipoly-practice-engines.mjs');
 for(const kind of ['glass','balance','ice','reflex','length','timing','color','luck']){
  let t=0;const game=engines[kind]({slots:[0,1],now:()=>t});
  for(let i=0;i<300&&game.snapshot(0).phase!=='results';i++){t+=1000;game.tick()}
  assert.equal(game.snapshot(0).phase,'results',kind);
 }
});

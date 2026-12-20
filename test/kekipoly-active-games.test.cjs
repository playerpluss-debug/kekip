'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {ORDER,schedule}=require('../arena-world-live');
const fs=require('node:fs');
test('live and practice expose the same nineteen active games, with no adjacent duplicate',async()=>{
 const {practiceGames,activeGames,isActiveGame}=await import('../public/party-lab/kekipoly-active-games.mjs');
 assert.deepEqual(ORDER,['color','luck','glass','balance','ice','fishing','monster','convoy','fuse','market','rubble','coop','highway','polarity','stalls','jets','vault','swap','den']);
 assert.deepEqual(activeGames,ORDER);assert.deepEqual(Object.keys(practiceGames),ORDER);
 for(const retired of ['reflex','length','timing','__proto__','constructor',''])assert.equal(isActiveGame(retired),false);
 for(const rounds of [5,10,15,12,16,19,20,38])for(let i=0;i<50;i++){
  const seq=schedule(rounds);assert.equal(seq.length,rounds);
  assert.ok(seq.every((kind,index)=>ORDER.includes(kind)&&kind!==seq[index-1]));
  for(let j=0;j<rounds;j+=ORDER.length){
   const bag=seq.slice(j,j+ORDER.length);assert.equal(new Set(bag).size,bag.length);
   if(bag.length===ORDER.length)assert.deepEqual(new Set(bag),new Set(ORDER));
  }
 }
});
test('practice entry and direct training share the active-pool guard; board boot has recovery',()=>{
 const start=fs.readFileSync('public/party-lab/kekipoly-start.mjs','utf8'),train=fs.readFileSync('public/party-lab/kekipoly-practice.mjs','utf8');
 assert.match(start,/const names=practiceGames/);assert.match(start,/!Object.hasOwn\(names,kind\)/);
 assert.match(train,/if\(!isActiveGame\(kind\)\)throw/);
 assert.match(start,/WebGL desteğini/);assert.match(start,/Lobiye dön/);
});

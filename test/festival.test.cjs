const test=require('node:test'),assert=require('node:assert/strict')
const {games,create}=require('../public/party-lab/festival')
const {ORDER,schedule}=require('../arena-world-live')
const {createBoardMatch}=require('../arena-world-turns')
const kinds=Object.keys(games)
test('live and practice agree, shuffle bag spans consecutive rounds',async()=>{
 const {activeGames}=await import('../public/party-lab/kekipoly-active-games.mjs')
 assert.deepEqual(new Set(ORDER),new Set(activeGames));assert.equal(ORDER.length,19)
 const a=schedule(38);assert.notEqual(a[18],a[19])
 for(let i of [0,19])assert.equal(new Set(a.slice(i,i+19)).size,19)
})
function board(n){
 const players=Array.from({length:n},(_,slot)=>({slot,id:'p'+slot})),nodes=Array.from({length:44},(_,i)=>({id:i+1,next:(i+1)%44+1}))
 let time=0
 const m=createBoardMatch({players,nodes,crownRace:true,branching:true,offlineTurnMs:1000,now:()=>time})
 m.beginClock()
 for(let i=0;i<150&&m.phaseInfo().phase!=='minigame-pending';i++){time+=130000;m.tick()}
 assert.equal(m.phaseInfo().phase,'minigame-pending');return m
}
for(const k of kinds)for(const n of [2,4,8])test(k+' '+n+' seats, sequence, reconnect, final standings, single payout',()=>{
 let t=0,seed=637
 const slots=Array.from({length:n},(_,i)=>i),g=create(k,{slots,id:'round',now:()=>t,random:()=>((seed=seed*16807%2147483647)/2147483647)})
 const data={id:'round',seq:1,x:1,z:0,keys:1}
 assert(!g.input(0,data).ok);t=3000;g.tick()
 for(const bad of [{score:1},{x:NaN},{keys:8},{id:'bad'},{seq:0}])assert(!g.input(0,{...data,...bad}).ok)
 assert(g.input(0,data).ok);assert(!g.input(0,data).ok)
 g.setOnline(0,false);assert(!g.input(0,data).ok);g.setOnline(0,true);assert(g.input(0,data).ok)
 for(let j=2;j<=520&&!g.result();j++){
 for(let i=0;i<n;i++)g.input(i,{...data,seq:j,x:Math.sin(i+j*.1),z:Math.cos(j*.12-i),keys:j%2?7:0})
 t+=200;g.tick()
 if(j%30===0)for(const p of g.snapshot().players)assert([p.x,p.z,p.y,p.score].every(Number.isFinite))
 }
 const rows=g.result();assert.equal(rows.length,n);assert.deepEqual(rows.map(o=>o.rank),slots.map(i=>i+1))
 const m=board(n),finish=m['complete'+k[0].toUpperCase()+k.slice(1)]
 assert(finish(1,rows));const after=m.snapshot().economy
 assert(!finish(1,rows));assert.deepEqual(m.snapshot().economy,after)
 assert.equal(m.snapshot().lastMiniGame.kind,k);assert.deepEqual(g.result(),rows)
})

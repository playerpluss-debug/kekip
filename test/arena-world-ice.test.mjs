import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-ice.js';
import boardEngine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createIceGame,compareIce,radiusAt,STEP,COUNTDOWN,DURATION,SHRINK,COOLDOWN,RADIUS,MIN_RADIUS,BODY}=engine;
function setup(slots=[0,1]){
 let t=0;const g=createIceGame({slots,now:()=>t,random:()=>0,id:'ice'}),seq=Object.fromEntries(slots.map(i=>[i,0]));
 const read=i=>g.snapshot().players.find(p=>p.slot===i),tick=(ms=STEP)=>{t+=ms;g.tick();};
 const input=(i,x=0,z=0,run=false,push=false,jump=false)=>g.input(i,{id:'ice',seq:++seq[i],x,z,run,push,jump});
 return {g,read,tick,input};
}
test('three second countdown and server-only inputs',()=>{const h=setup();assert.equal(h.g.snapshot().phase,'countdown');assert.equal(h.input(0,1).ok,false);h.tick(COUNTDOWN);assert.equal(h.g.snapshot().phase,'play');assert.equal(h.g.input(0,{id:'ice',seq:99,x:0,z:0,run:false,push:false,jump:false,target:1}).ok,false);assert.equal(h.input(0,2).ok,false);assert.equal(h.input(0).ok,true);assert.equal(h.g.input(0,{id:'ice',seq:3,x:0,z:0,run:false,push:false,jump:false}).ok,false);});
test('ice preserves momentum after release and reverses gradually',()=>{const h=setup();h.tick(COUNTDOWN);for(let i=0;i<24;i++){h.input(0,0,1,true);h.tick();}const before=h.read(0);h.input(0);h.tick(250);const after=h.read(0);assert.ok(after.z>before.z+.5);assert.ok(after.vz>before.vz*.75);h.input(0,0,-1,true);h.tick();assert.ok(h.read(0).vz>0);});
test('missed push lunges and server enforces three second cooldown',()=>{const h=setup();h.tick(COUNTDOWN);h.input(0,0,1,false,true);h.tick();const a=h.read(0);assert.equal(a.pushTarget,null);assert.ok(a.speed>2);assert.equal(a.pushReadyAt-a.pushAt,COOLDOWN);for(let i=0;i<25;i++){h.input(0,0,0,false,true);h.tick();}assert.equal(h.read(0).pushAt,a.pushAt);h.tick(COOLDOWN);h.input(0,0,0,false,true);h.tick();assert.ok(h.read(0).pushAt>a.pushAt);});
test('forward push transfers momentum and assigns elimination credit',()=>{const h=setup();h.tick(COUNTDOWN);for(let i=0;i<160;i++){const a=h.read(0),b=h.read(1);if(Math.hypot(a.x-b.x,a.z-b.z)<1.6){h.input(0,-1,0,false,true);h.tick();break;}h.input(0,-1,0,true);h.tick();}assert.equal(h.read(0).pushTarget,1);assert.ok(h.read(1).vx< -5);for(let i=0;i<300&&h.g.snapshot().phase==='play';i++){h.input(0);h.input(1);h.tick();}const r=h.g.result();assert.equal(r[0].slot,0);assert.equal(r[0].kills,1);assert.equal(r[1].eliminatedBy,0);});
test('jump preserves inertia and does not allow aerial pushes',()=>{const h=setup();h.tick(COUNTDOWN);h.input(0,0,1,true,false,true);h.tick();assert.equal(h.read(0).grounded,false);assert.ok(h.read(0).y>0);h.input(0,0,0,false,true);h.tick();assert.equal(h.read(0).pushAt,null);for(let i=0;i<40;i++)h.tick();assert.equal(h.read(0).grounded,true);});
test('head-on collisions exchange momentum and separate players',()=>{const h=setup();h.tick(COUNTDOWN);let min=Infinity,rebound=false;for(let i=0;i<70;i++){h.input(0,-1,0,true);h.input(1,1,0,true);h.tick();const a=h.read(0),b=h.read(1);min=Math.min(min,Math.hypot(a.x-b.x,a.z-b.z));if(a.vx>0&&b.vx<0)rebound=true;}assert.ok(min>=2*BODY-.01);assert.ok(min<2*BODY+.05);assert.ok(rebound);});
test('rink shrinks only during final 25 seconds; timeout uses centre distance',()=>{const h=setup();h.tick(COUNTDOWN+DURATION-SHRINK);assert.equal(h.g.snapshot().radius,RADIUS);h.tick(SHRINK/2);assert.equal(h.g.snapshot().radius,(RADIUS+MIN_RADIUS)/2);h.tick(SHRINK/2);assert.equal(h.g.snapshot().radius,MIN_RADIUS);assert.equal(h.g.snapshot().phase,'results');assert.ok(h.g.result().every(p=>p.eliminatedMs===null));assert.ok(compareIce(...h.g.result())<=0);});
test('unassisted fall never grants a kill',()=>{const h=setup();h.tick(COUNTDOWN);for(let i=0;i<150&&h.g.snapshot().phase==='play';i++){h.input(0,1,0,true);h.tick();}const r=h.g.result();assert.equal(r[0].slot,1);assert.equal(r[0].kills,0);assert.equal(r[1].eliminatedBy,null);});
test('eight-player physics remains bounded and finite',()=>{const h=setup([0,1,2,3,4,5,6,7]);h.tick(COUNTDOWN);for(let i=0;i<1200&&h.g.snapshot().phase==='play';i++){for(const p of h.g.snapshot().players)if(p.status==='active')h.input(p.slot,Math.cos(i*.03+p.slot),Math.sin(i*.03+p.slot),i%2===0,i%120===0,i%85===0);h.tick();for(const p of h.g.snapshot().players){assert.ok([p.x,p.y,p.z,p.speed].every(Number.isFinite));assert.ok(p.speed<=12.0001);}}});
test('survivor kills outrank centre proximity; elimination time outranks kills',()=>{assert.ok(compareIce({slot:0,kills:1,eliminatedMs:null,distanceMm:5000},{slot:1,kills:0,eliminatedMs:null,distanceMm:20})<0);assert.ok(compareIce({slot:0,kills:0,eliminatedMs:5000,distanceMm:8500},{slot:1,kills:2,eliminatedMs:4000,distanceMm:8500})<0);});
test('board validates credit totals and pays once',()=>{let t=1000;const m=boardEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1},{id:'c',slot:2}],nodes,now:()=>t,random:()=>1,economyEnabled:true,id:'board'});
 for(const [i,id] of ['a','b','c'].entries()){assert.equal(m.roll(id,{matchId:'board',turn:i+1}).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(id,{matchId:'board',turn:i+1,action:'finish'}).ok,true);}
 const r=[{slot:0,rank:1,kills:1,eliminatedMs:null,eliminatedBy:null,distanceMm:1400,status:'winner'},{slot:1,rank:2,kills:0,eliminatedMs:50000,eliminatedBy:0,distanceMm:8500,status:'eliminated'},{slot:2,rank:3,kills:0,eliminatedMs:25000,eliminatedBy:null,distanceMm:8500,status:'eliminated'}];
 assert.equal(m.completeIce(1,[{...r[0],kills:2},r[1],r[2]]),false);assert.equal(m.completeIce(1,r),true);assert.equal(m.completeIce(1,r),false);assert.equal(m.snapshot().lastMiniGame.kind,'ice');assert.deepEqual(m.snapshot().economy.players.map(p=>p.cash),[660,645,630]);});
test('facing simultaneous shoves rebound and spend both cooldowns',()=>{
 const h=setup();h.tick(COUNTDOWN);
 for(let i=0;i<50&&h.read(0).x-h.read(1).x>1.55;i++){
  h.input(0,-1,0,true);h.input(1,1,0,true);h.tick();
 }
 h.input(0,-1,0,false,true);h.input(1,1,0,false,true);h.tick();
 const a=h.read(0),b=h.read(1);
 assert.ok(a.clashAt>0);assert.equal(a.clashAt,b.clashAt);
 assert.ok(a.vx>0&&b.vx<0);
 for(const q of [a,b]){assert.equal(q.pushReadyAt,q.clashAt+COOLDOWN);assert.equal(q.pushTarget,null)}
});
test('Snowball flies across the rink, transfers momentum and does not restart cooldown',()=>{
 const h=setup();h.tick(COUNTDOWN);h.input(0,0,0,false,true);h.tick();
 assert.equal(h.g.snapshot().balls.length,1);
 const ready=h.read(0).pushReadyAt;
 h.tick(450);assert.equal(h.g.snapshot().balls.length,0);
 assert.equal(h.read(0).pushTarget,1);assert(h.read(1).vx< -5);
 assert.equal(h.read(0).pushReadyAt,ready);
});

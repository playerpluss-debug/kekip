import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-balance.js';
import boardEngine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createBalanceGame,compareBalance,STEP,COUNTDOWN,DURATION,GRACE,RADIUS,BODY}=engine;
function setup(slots=[0,1]){
 let t=0;const g=createBalanceGame({slots,now:()=>t,random:()=>0,id:'balance'}),seq=Object.fromEntries(slots.map(i=>[i,0]));
 const read=i=>g.snapshot().players.find(p=>p.slot===i);
 const tick=(ms=STEP)=>{t+=ms;g.tick();};
 const input=(i,x=0,z=0,run=false,jump=false)=>g.input(i,{id:'balance',seq:++seq[i],x,z,run,jump});
 return {g,read,tick,input};
}
test('countdown rejects input, start and grace protect the disk',()=>{const h=setup();assert.equal(h.g.snapshot().phase,'countdown');assert.equal(h.input(0,1).ok,false);h.tick(COUNTDOWN-STEP);assert.equal(h.g.snapshot().phase,'countdown');h.tick();assert.equal(h.g.snapshot().phase,'play');for(let i=0;i<GRACE/STEP-1;i++){h.input(0,1,0,true);h.tick();}assert.equal(h.read(0).status,'active');assert.ok(Math.hypot(h.read(0).x,h.read(0).z)<=RADIUS);});
test('two-axis tilt responds to actual player distribution',()=>{const h=setup();h.tick(COUNTDOWN);for(let i=0;i<100;i++){h.input(0,.35,.35);h.input(1,.35,.35);h.tick();}const s=h.g.snapshot();assert.ok(s.downhillX>.02);assert.ok(s.downhillZ>.02);assert.equal(s.stage,'normal');});
test('jump has an authoritative arc and returns to ground',()=>{const h=setup();h.tick(COUNTDOWN+GRACE);assert.equal(h.input(0,0,0,false,true).ok,true);h.tick();assert.equal(h.read(0).grounded,false);assert.ok(h.read(0).y>0);for(let i=0;i<40;i++){h.input(0);h.tick();}assert.equal(h.read(0).grounded,true);assert.equal(h.read(0).y,0);});
test('head-on collisions transfer momentum and block overlap',()=>{const h=setup();h.tick(COUNTDOWN);let min=Infinity;for(let i=0;i<52;i++){h.input(0,-1,0,true);h.input(1,1,0,true);h.tick();min=Math.min(min,Math.hypot(h.read(0).x-h.read(1).x,h.read(0).z-h.read(1).z));}assert.ok(min>=2*BODY-.01);assert.ok(min<2*BODY+.05);assert.ok(h.read(0).x>h.read(1).x);});
test('falling off eliminates and last survivor wins',()=>{const h=setup();h.tick(COUNTDOWN+GRACE);for(let i=0;i<200&&h.g.snapshot().phase!=='results';i++){h.input(0,1,0,true);h.input(1,0,0);h.tick();}assert.equal(h.g.snapshot().phase,'results');const r=h.g.result();assert.equal(r[0].slot,1);assert.equal(r[0].eliminatedMs,null);assert.equal(r[1].slot,0);assert.ok(r[1].eliminatedMs>=GRACE);assert.equal(h.input(0).ok,false);});
test('controlled players can survive final twenty seconds and timeout ranks closest to centre',()=>{const h=setup();h.tick(COUNTDOWN);for(let i=0;i<DURATION/STEP;i++){const s=h.g.snapshot();assert.equal(s.phase,'play');for(const p of s.players){const target=p.slot===0?1.7:-1.7;let x=(target-p.x)*.6-s.downhillX*1.25,z=-p.z*.6-s.downhillZ*1.25;const len=Math.max(1,Math.hypot(x,z));assert.equal(h.input(p.slot,x/len,z/len,true).ok,true);}h.tick();if(i+1===(DURATION-20000)/STEP)assert.equal(h.g.snapshot().stage,'final');}assert.equal(h.g.snapshot().phase,'results');const r=h.g.result();assert.equal(r.length,2);assert.equal(r[0].rank,1);assert.ok(r.every(p=>p.eliminatedMs===null));assert.ok(r[0].distanceMm<=r[1].distanceMm);assert.ok(compareBalance(r[0],r[1])<=0);});
test('rejects forged coordinates, replay and nonparticipants',()=>{const h=setup();h.tick(COUNTDOWN);assert.equal(h.g.input(0,{id:'balance',seq:1,x:0,z:0,run:false,jump:false,y:100}).ok,false);assert.equal(h.input(0,2).ok,false);assert.equal(h.input(0).ok,true);assert.equal(h.g.input(0,{id:'balance',seq:2,x:0,z:0,run:false,jump:false}).ok,false);assert.equal(h.g.input(7,{id:'balance',seq:1,x:0,z:0,run:false,jump:false}).ok,false);});
test('eight player physics remains finite and tilt is bounded',()=>{const h=setup([0,1,2,3,4,5,6,7]);h.tick(COUNTDOWN);for(let i=0;i<1000&&h.g.snapshot().phase!=='results';i++){for(let j=0;j<8;j++){const p=h.read(j);if(p.status==='active')h.input(j,Math.cos(i*.03+j),Math.sin(i*.03+j),i%2===0,i%80===0);}h.tick();const s=h.g.snapshot();assert.ok(Math.hypot(s.downhillX,s.downhillZ)<=.680001);for(const p of s.players)assert.ok([p.x,p.y,p.z,p.speed].every(Number.isFinite));}});
test('board validates rankings and settles rewards only once',()=>{let t=1000;const m=boardEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1},{id:'c',slot:2}],nodes,now:()=>t,random:()=>1,economyEnabled:true,id:'board'});
 for(const [i,id] of ['a','b','c'].entries()){assert.equal(m.roll(id,{matchId:'board',turn:i+1}).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(id,{matchId:'board',turn:i+1,action:'finish'}).ok,true);}
 const ranking=[{slot:0,rank:1,eliminatedMs:null,distanceMm:1400,status:'winner'},{slot:1,rank:2,eliminatedMs:50000,distanceMm:7300,status:'eliminated'},{slot:2,rank:3,eliminatedMs:25000,distanceMm:7400,status:'eliminated'}];
 assert.equal(m.completeBalance(1,[ranking[0],{...ranking[2],rank:2},{...ranking[1],rank:3}]),false);assert.equal(m.completeBalance(1,ranking),true);assert.equal(m.completeBalance(1,ranking),false);assert.equal(m.snapshot().round,2);assert.equal(m.snapshot().lastMiniGame.kind,'balance');assert.deepEqual(m.snapshot().economy.players.map(p=>p.cash),[660,645,630]);});

test('downhill slip is bounded, observable during movement',()=>{const h=setup();h.tick(COUNTDOWN);let peak=0;for(let i=0;i<160&&h.g.snapshot().phase==='play';i++){for(const p of h.g.snapshot().players)if(p.status==='active'){const x=p.x<4?.55:0;h.input(p.slot,x,.38,false);}h.tick();for(const p of h.g.snapshot().players){assert.ok(p.slip>=0&&p.slip<=1);peak=Math.max(peak,p.slip);}}assert.ok(peak>.1);});
test('landing wave reaches a grounded neighbour and cannot repeat before cooldown',()=>{
 const h=setup();h.tick(COUNTDOWN+GRACE);
 for(let i=0;i<18;i++){h.input(0,-1,0,true);h.input(1,1,0,true);h.tick()}
 for(let i=0;i<20;i++){h.input(0);h.input(1);h.tick()}
 h.input(0,0,0,false,true);h.tick(700);
 const first=h.read(0).waveAt;
 assert.ok(Number.isFinite(first));assert.equal(h.read(1).staggerAt,first);
 h.input(0,0,0,false,true);h.tick(750);assert.equal(h.read(0).waveAt,first);
});

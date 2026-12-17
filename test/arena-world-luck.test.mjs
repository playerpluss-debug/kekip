import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-luck.js';
import boardEngine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createLuckGame,BUTTONS,TURN_MS,REVEAL_MS,REACH}=engine;
function setup(slots=[0,1,2]){
 let t=0;const game=createLuckGame({slots,id:'luck',now:()=>t,random:()=>0});
 const advance=ms=>{t+=ms;return game.tick();},state=()=>game.snapshot(),request=extra=>({id:'luck',turn:state().turn,...extra});
 const choose=(slot,button)=>game.choose(slot,request({button}));
 function walk(button){const slot=state().activeSlot,b=BUTTONS[button];for(let i=0;i<50;i++){const p=state().position,dx=b.x-p.x,dz=b.z+1.15-p.z;if(Math.hypot(dx,dz)<.10)break;const len=Math.max(.5,Math.hypot(dx,dz));assert.equal(game.move(slot,request({x:dx/len,z:dz/len})).ok,true);advance(100);}assert.ok(Math.hypot(state().position.x-b.x,state().position.z-b.z)<=REACH);}
 return {game,state,advance,request,choose,walk};
}
test('five neutral buttons, shuffled order, server distance and one choice per turn',()=>{
 const h=setup(),s=h.state(),slot=s.activeSlot;assert.deepEqual(s.order,[1,2,0]);assert.equal(s.buttons.length,5);assert.ok(s.buttons.every(b=>b.state==='available'));assert.equal(s.trap,undefined);
 assert.equal(h.choose(slot,2).error,'TOO_FAR');assert.equal(h.choose(0,2).ok,false);assert.equal(h.game.move(0,h.request({x:0,z:-1})).ok,false);
 assert.equal(h.game.move(slot,h.request({x:2,z:0})).ok,false);assert.equal(h.game.move(slot,h.request({x:0,z:0,position:{x:0,z:-2.6}})).ok,false);
 h.walk(2);assert.equal(h.choose(slot,2).ok,true);assert.equal(h.choose(slot,0).ok,false);assert.equal(h.state().buttons[2].state,'safe');assert.equal(h.state().last.kind,'safe');
 h.advance(REVEAL_MS);assert.equal(h.state().activeSlot,2);assert.equal(h.state().buttons[2].state,'safe');assert.equal(h.choose(2,2).ok,false);assert.equal(h.game.choose(2,{id:'luck',turn:1,button:0}).ok,false);
});
test('red eliminates, reset occurs only after reveal, final ranking reverses elimination',()=>{
 const h=setup();h.walk(2);h.choose(1,2);h.advance(REVEAL_MS);h.walk(0);assert.equal(h.choose(2,0).ok,true);assert.equal(h.state().buttons[0].state,'red');assert.equal(h.state().players.find(p=>p.slot===2).status,'eliminated');h.advance(REVEAL_MS);
 assert.equal(h.state().cycle,2);assert.ok(h.state().buttons.every(b=>b.state==='available'));assert.equal(h.state().activeSlot,0);h.walk(0);h.choose(0,0);h.advance(REVEAL_MS);
 assert.equal(h.state().phase,'results');assert.deepEqual(h.game.result(),[{slot:1,rank:1,status:'winner',eliminatedTurn:null},{slot:0,rank:2,status:'red',eliminatedTurn:3},{slot:2,rank:3,status:'red',eliminatedTurn:2}]);assert.equal(h.choose(1,0).ok,false);
});
test('timeout eliminates without rerolling undiscovered trap; input expires',()=>{
 const h=setup();h.walk(2);h.choose(1,2);h.advance(REVEAL_MS);const slot=h.state().activeSlot;h.game.move(slot,h.request({x:1,z:0}));for(let i=0;i<4;i++)h.advance(100);const p=h.state().position;h.advance(1000);assert.deepEqual(h.state().position,p);h.advance(TURN_MS);assert.equal(h.state().last.kind,'timeout');h.advance(REVEAL_MS);assert.equal(h.state().cycle,1);assert.equal(h.state().buttons[2].state,'safe');assert.equal(h.state().activeSlot,0);
});
test('all safe choices leave the last available button fatal',()=>{
 const h=setup();for(const b of [1,2,3,4]){h.walk(b);assert.equal(h.choose(h.state().activeSlot,b).ok,true);h.advance(REVEAL_MS);}
 assert.equal(h.state().buttons.filter(b=>b.state==='available').length,1);h.walk(0);h.choose(h.state().activeSlot,0);assert.equal(h.state().last.kind,'red');
});
test('board ranking rejects invalid elimination order and settles exactly once',()=>{
 let t=1000;const m=boardEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1},{id:'c',slot:2}],nodes,now:()=>t,random:()=>1,economyEnabled:true,id:'board'});
 for(const [i,id] of ['a','b','c'].entries()){assert.equal(m.roll(id,{matchId:'board',turn:i+1}).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(id,{matchId:'board',turn:i+1,action:'finish'}).ok,true);}
 const rank=[{slot:0,rank:1,status:'winner',eliminatedTurn:null},{slot:1,rank:2,status:'red',eliminatedTurn:5},{slot:2,rank:3,status:'timeout',eliminatedTurn:2}];
 assert.equal(m.completeLuck(1,[rank[0],rank[1],{...rank[2],eliminatedTurn:6}]),false);assert.equal(m.completeLuck(1,rank),true);assert.equal(m.completeLuck(1,rank),false);assert.equal(m.snapshot().round,2);assert.equal(m.snapshot().lastMiniGame.kind,'luck');assert.deepEqual(m.snapshot().economy.players.map(p=>p.cash),[660,645,630]);
});

test('local luck pose clock starts on the first rendered frame and samples a skipped reaction',async()=>{
 const {createLuckVisualClock}=await import('../public/party-lab/arena-world-luck-reactions.mjs');
 const clock=createLuckVisualClock();
 assert.equal(clock.sample(80000,'reveal'),16);
 assert.equal(clock.sample(82000,'reveal'),1130);
 assert.ok(clock.sample(83000,'reveal')>=1580);
 clock.reset();assert.equal(clock.sample(100000,'results'),16);
 clock.reset();assert.equal(clock.sample(0,'reveal'),16);
 assert.equal(clock.sample(664,'reveal'),696);
});

test('delayed server ticks consume the same valid movement interval and stop at input expiry',()=>{
 const regular=setup(),delayed=setup();
 for(const h of [regular,delayed])assert.ok(h.game.move(h.state().activeSlot,h.request({x:1,z:0})).ok);
 for(let i=0;i<16;i++)regular.advance(25);
 delayed.advance(1000);
 assert.ok(Math.abs(regular.state().position.x-delayed.state().position.x)<1e-9);
 assert.ok(Math.abs(delayed.state().position.x-2)<1e-9);
 const stopped=delayed.state().position;delayed.advance(1000);assert.deepEqual(delayed.state().position,stopped);
});

test('offline luck turns have a bounded grace, timely return restores the original window',()=>{
 let t=0;const g=createLuckGame({slots:[0,1,2],random:()=>0,now:()=>t,turnMs:30000,offlineTurnMs:4500});
 const {activeSlot}=g.snapshot();assert.equal(activeSlot,1);g.setOnline(activeSlot,false);
 assert.equal(g.snapshot().endsAt,4500);
 t=4499;g.setOnline(activeSlot,true);assert.equal(g.snapshot().endsAt,30000);
 g.setOnline(activeSlot,false);assert.equal(g.snapshot().endsAt,8999);
 t=8999;g.setOnline(activeSlot,true);
 assert.equal(g.snapshot().phase,'reveal');assert.equal(g.snapshot().last.kind,'timeout');
 assert.equal(g.choose(activeSlot,{id:g.snapshot().id,turn:1,button:0}).ok,false);
 g.setOnline(2,false);t+=REVEAL_MS;g.tick();
 assert.equal(g.snapshot().activeSlot,2);assert.equal(g.snapshot().endsAt,t+4500);
 t+=4500;g.tick();t+=REVEAL_MS;g.tick();
 assert.equal(g.snapshot().phase,'results');assert.deepEqual(g.result().map(p=>p.slot),[0,2,1]);
});
test('offline grace never extends a nearly expired online luck turn; lab remains unchanged',()=>{
 let t=0;const config={slots:[0,1],random:()=>0,now:()=>t,turnMs:30000};
 const g=createLuckGame({...config,offlineTurnMs:4500}),lab=createLuckGame(config);
 t=29000;g.setOnline(g.snapshot().activeSlot,false);lab.setOnline(lab.snapshot().activeSlot,false);
 assert.equal(g.snapshot().endsAt,30000);assert.equal(lab.snapshot().endsAt,30000);
 t=30000;g.setOnline(g.snapshot().activeSlot,true);assert.equal(g.snapshot().phase,'reveal');
 assert.equal(lab.snapshot().phase,'choose');lab.tick();assert.equal(lab.snapshot().phase,'reveal');
});

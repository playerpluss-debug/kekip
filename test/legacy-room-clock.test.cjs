'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createLegacyRoomClock}=require('../legacy-room-clock');
function harness(){
 const active=new Set(),history=[];
 return{active,history,schedule(fn,ms){const token={fn,ms,unref(){this.unrefed=true;}};active.add(token);history.push(token);return token;},cancel(token){active.delete(token);}};
}
test('old game idle clock sleeps, wakes, stops, and ignores stale callbacks',()=>{
 const h=harness(),c=createLegacyRoomClock(h),rooms=c.map();let ticks=0;
 c.configure(()=>ticks++,200);assert.equal(h.active.size,0);
 assert.equal(rooms.set('a',{}),rooms);assert.equal(h.active.size,1);
 const first=h.history[0];assert.equal(first.ms,200);assert.equal(first.unrefed,true);first.fn();assert.equal(ticks,1);
 rooms.set('b',{});rooms.delete('a');assert.equal(h.active.size,1);
 assert.equal(rooms.delete('b'),true);assert.equal(h.active.size,0);
 rooms.set('c',{});assert.equal(h.active.size,1);first.fn();assert.equal(ticks,1);
 h.history[1].fn();assert.equal(ticks,2);c.close();c.close();assert.equal(h.active.size,0);
 rooms.set('d',{});assert.equal(h.active.size,0);h.history[1].fn();assert.equal(ticks,2);
});
test('restored rooms and reward retries keep the clock awake independently',()=>{
 const h=harness(),c=createLegacyRoomClock(h),rooms=c.map(),pending=c.map();let ticks=0;
 rooms.set('restored',{});c.configure(()=>ticks++,40);
 assert.equal(h.active.size,1);pending.set('reward',{});rooms.clear();
 assert.equal(h.active.size,1);h.history[0].fn();assert.equal(ticks,1);
 pending.delete('reward');assert.equal(h.active.size,0);
 pending.set('new',{});assert.equal(h.active.size,1);pending.clear();assert.equal(h.active.size,0);
});
const services=[
 ['arena','attachArena',40],['late-answer','attachLateAnswer',200],['mikrofon-sende','attachMicrophone',200],
 ['mahkeme','attachCourt',200],['acik-artirma','attachAuction',200],['ayni-kafadayiz','attachMinds',200],
 ['gizli-gorev','attachSecret',1000],['kim-soyledi','attachWho',1000],['is-gorusmesi','attachInterview',1000],
 ['hikaye-kaosu','attachStory',1000],['kaderin','attachLife',1000],['hayatta-kalma-konseyi','attachSurvival',1000]
];
test('all twelve archived services allocate no idle timer and wake on actual party reservation',()=>{
 for(const [name,method,ms] of services){
  const h=harness(),namespace={sockets:new Map(),use(){},on(){}};let now=1000;
  const backend=require('../'+name)[method]({of:()=>namespace},{},{schedule:h.schedule,cancel:h.cancel,now:()=>now});
  assert.equal(h.active.size,0,name);
  const members=Array.from({length:4},(_,i)=>({id:'id'+i,username:'QA'+i}));
  assert.equal(typeof backend.reserveParty(members),'string',name);
  assert.equal(h.active.size,1,name);assert.equal(h.history[0].ms,ms,name);
  now+=7200000;h.history[0].fn();assert.equal(h.active.size,0,name+' expired room');
  backend.reserveParty(members);assert.equal(h.active.size,1,name+' reactivated');
  backend.close();assert.equal(h.active.size,0,name);
 }
});

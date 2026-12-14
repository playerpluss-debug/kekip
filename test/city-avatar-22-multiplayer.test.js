'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createCityRooms}=require('../city-motion-core');
const world=require('../public/party-lab/city-world-1301');
const view=require('../public/party-lab/city-motion-view');
const api=require('../public/party-lab/city-avatar-22-adapter');
const core=require('../public/party-lab/avatar-core-shared');
test('authoritative city snapshots preserve legacy directions and seed eight-way remote avatars',()=>{
 let now=0;const rooms=createCityRooms({roomFor:id=>id===3?'other':'party',now:()=>now});
 rooms.join('a',1,'A','gece');rooms.join('b',2,'B','golge');rooms.join('c',3,'C','gece');
 const v=view.createView(api);v.accept(rooms.view('a'));let samples=0,diagonal=false;
 for(let i=0;i<240;i++){
  now+=50;const d=i<80?[1,0]:i<160?[0,1]:[0,0];
  rooms.input('b',{seq:i,x:d[0],y:d[1],run:i>80});rooms.tick(.05);
  const snapshot=rooms.view('a'),remote=snapshot.players.find(p=>p.id==='b');
  assert.equal(snapshot.version,1);assert.equal(snapshot.players.length,2);
  assert.ok(['front','back','left','right'].includes(remote.dir));
  assert.ok(core.directions.includes(remote.avatar22.dir));
  if(remote.avatar22.dir.includes('-'))diagonal=true;
  v.accept(snapshot);
  for(let k=0;k<3;k++){
   const actors=v.step(1/60,world);assert.equal(actors.length,1);
   const a=actors[0];assert.equal(a.state.character,'golge');
   assert.ok(Number.isFinite(a.motion22.phase));assert.ok(core.directions.includes(a.motion22.dir));
   samples++;
  }
 }
 assert.ok(diagonal);assert.equal(samples,720);
 rooms.leave('b');v.accept(rooms.view('a'));assert.equal(v.step(.016,world).length,0);
});
test('legacy snapshots, invalid optional pose and scene changes reset remote state safely',()=>{
 const v=view.createView(api);
 const make=(scene,extra)=>({scene,self:'a',players:[{id:'a',x:17,y:16},{id:'b',x:17.75,y:16,mode:'idle',character:'gece',...extra}]});
 v.accept(make('city',{}));let a=v.step(.016,world)[0];
 assert.ok(Number.isFinite(a.motion22.phase));
 v.accept(make('forest',{avatar22:{dir:'invalid',angle:NaN,phase:9,walk:2,run:2}}));
 const b=v.step(.016,world)[0];assert.ok(a!==b);assert.ok(Number.isFinite(b.motion22.phase));
 v.clear();assert.equal(v.step(.016,world).length,0);
});

test('cosmetics remain server-owned, character-scoped and party-isolated',()=>{
 const rooms=createCityRooms({roomFor:id=>id===3?'other':'party',now:()=>100});
 rooms.join('a',1,'A','gece',{'hair':'g22-hair-test','hat':'22-eye-test'});
 rooms.join('b',2,'B','golge',{hair:'s22-hair-test'});
 rooms.join('c',3,'C','gece',{eye:'22-eye-test'});
 const get=(self,id)=>rooms.view(self).players.find(p=>p.id===id);
 assert.deepEqual(get('a','a').look22,{hair:'g22-hair-test'});
 assert.deepEqual(get('a','b').look22,{hair:'s22-hair-test'});
 assert.equal(get('a','c'),undefined);
 assert.equal(rooms.updateLook(2,'gece',{hair:'g22-hair-test'}),false);
 assert.equal(rooms.updateLook(2,'golge',{hair:'s22-hair-test'}),false);
 assert.equal(rooms.updateLook(2,'golge',{hair:'s22-hair-test',eye:'22-eye-test',hat:'bad'}),true);
 assert.deepEqual(get('a','b').look22,{hair:'s22-hair-test',eye:'22-eye-test'});
 assert.equal(get('a','b').lookRevision,1);
 assert.equal(get('b','b').lookRevision,1);
 rooms.input('b',{seq:0,x:0,y:0,run:false,look22:{hat:'22-hat-test'}});
 assert.equal(get('a','b').lookRevision,1);
 assert.equal(get('a','b').look22.hat,undefined);
 assert.equal(rooms.updateLook(2,'golge',{}),true);
 assert.deepEqual(get('a','b').look22,{});
 assert.equal(get('a','b').lookRevision,2);
 rooms.leave('b');assert.equal(rooms.updateLook(2,'golge',{}),false);
});

test('background city sessions retain their slot without continuing stale movement and expire at a bounded deadline',()=>{
 let now=0,party='party';
 const rooms=createCityRooms({roomFor:()=>party,now:()=>now,sessionIdleMs:120000});
 rooms.join('a',1,'A','gece');rooms.join('b',2,'B','gece');
 assert.equal(rooms.input('a',{seq:0,x:1,y:0,run:false}),true);
 now=50;rooms.tick(.05);
 const before=rooms.view('a').players.find(p=>p.id==='a');
 now=1600;rooms.tick(.05);
 const stopped=rooms.view('a').players.find(p=>p.id==='a');
 assert.equal(stopped.mode,'idle');assert.equal(stopped.x,before.x);assert.equal(stopped.y,before.y);
 now=61000;rooms.tick(.05);
 assert.equal(rooms.size,2);assert.equal(rooms.view('a').players.length,2);
 assert.equal(rooms.input('a',{seq:1,x:0,y:0,run:false}),true);
 now=120001;rooms.tick(.05);
 assert.equal(rooms.size,1);assert.equal(rooms.view('b'),null);assert.ok(rooms.view('a'));
 party='another-party';now+=50;rooms.tick(.05);
 assert.equal(rooms.size,0);
});

 test('native remote budget is bounded, visible and stable during near ties',()=>{
 const remote=(id,x,character='gece')=>({id,x,y:0,motion22:{},state:{character}});
 const a=remote('a',2),b=remote('b',3,'golge'),c=remote('c',2.9),far=remote('far',.5);
 const p={x:0,y:0},visible=o=>o.id!=='far';
 const ids=xs=>xs.map(x=>x.id).sort(); // Membership, not priority order, is the contract.
 assert.deepEqual(ids(view.chooseNativeRemotes([a,b,c,far],p,new Set(['a','b']),visible)),['a','b']);
 c.x=.1;assert.deepEqual(ids(view.chooseNativeRemotes([a,b,c,far],p,new Set(['a','b']),visible)),['a','c']);
 assert.deepEqual(ids(view.chooseNativeRemotes([a,b,c],p,new Set(['a','b']),o=>o.id!=='a')),['b','c']);
 assert.equal(view.chooseNativeRemotes([a,b,c],p,new Set(),()=>true,24).length,2);
 });

test('native remote loads wait for local first frame and run sequentially',()=>{
 const a={id:'a'},b={id:'b'},candidates=[a,b],started=new Set(),states=new Map();
 const status=id=>states.get(id)||'loading';
 assert.equal(view.nextNativeRemote(candidates,started,status,false),null);
 assert.equal(view.nextNativeRemote(candidates,started,status,true),a);
 started.add('a');assert.equal(view.nextNativeRemote(candidates,started,status,true),null);
 states.set('a','ready');assert.equal(view.nextNativeRemote(candidates,started,status,true),b);
 started.add('b');states.set('b','error');assert.equal(view.nextNativeRemote(candidates,started,status,true),null);
});

test('native remotes keep visible yaw and animate between network updates; emotes freeze facing',()=>{
 const v=view.createView(api);
 const state={scene:'city',self:'a',players:[{id:'a',x:17,y:16},{id:'b',x:17.75,y:16,mode:'run',character:'gece',yaw:Math.PI/2,phase:.2,avatar22:{dir:'right',angle:-Math.PI/2,phase:.2,walk:0,run:1}}]};
 v.accept(state);const a=v.step(.016,world)[0];assert.equal(a.nativeMotion.yaw,Math.PI/2);
 const first=a.nativeMotion.phase;for(let i=0;i<10;i++)v.step(.016,world);assert.notEqual(a.nativeMotion.phase,first);assert.equal(a.nativeMotion.mode,'run');
 const b={...state.players[1],mode:'idle',yaw:-Math.PI/2,emote:{kind:'wave',yaw:Math.PI/2,age:.1}};v.accept({...state,players:[state.players[0],b]});v.step(.016,world);assert.equal(a.nativeMotion.mode,'idle');assert.equal(a.nativeMotion.yaw,Math.PI/2);
 let now=100;const rooms=createCityRooms({roomFor:()=> 'party',now:()=>now});rooms.join('a',1,'A');rooms.join('b',2,'B');assert.ok(rooms.input('b',{seq:1,x:0,y:0,run:false,visualYaw:Math.PI/2}));
 assert.equal(rooms.view('a').players.find(p=>p.id==='b').yaw,Math.PI/2);assert.ok(rooms.emote('b','wave',Math.PI/2));assert.equal(rooms.view('a').players.find(p=>p.id==='b').emote.yaw,Math.PI/2);
});

test('normal and running jumps replicate between snapshots without changing collision or position',()=>{
 let now=100;const rooms=createCityRooms({roomFor:()=> 'party',now:()=>now});rooms.join('a',1,'A');rooms.join('b',2,'B');
 const get=()=>rooms.view('a').players.find(p=>p.id==='b'),before=get(),v=view.createView(api);
 assert.equal(rooms.jump('b','invalid'),false);assert.equal(rooms.jump('unknown','idle'),false);
 assert.equal(rooms.jump('b','idle'),true);assert.equal(rooms.jump('b','run'),false);
 assert.equal(rooms.emote('b','wave'),false);
 assert.deepEqual(get().jump,{id:1,variant:'idle',age:0});assert.equal(get().x,before.x);assert.equal(get().y,before.y);
 v.accept(rooms.view('a'));const a=v.step(.05,world)[0];assert.equal(a.nativeMotion.jump.variant,'idle');
 for(let i=0;i<6;i++)v.step(.05,world);assert.ok(a.nativeMotion.jump.age>.3);
 now+=200;v.accept(rooms.view('a'));v.step(.016,world);assert.ok(a.nativeMotion.jump.age>.3,'snapshot must not rewind jump');
 now+=820;rooms.tick(.05);assert.equal(get().jump,undefined);v.accept(rooms.view('a'));v.step(.016,world);assert.equal(a.nativeMotion.jump,null);
 rooms.input('b',{seq:1,x:1,y:0,run:true});rooms.tick(.05);assert.equal(rooms.jump('b','run'),true);assert.equal(get().jump.variant,'run');assert.equal(get().jump.id,2);
 v.accept(rooms.view('a'));v.step(.05,world);assert.equal(a.nativeMotion.jump.variant,'run');
 now+=1021;rooms.tick(.05);v.accept(rooms.view('a'));v.step(.016,world);assert.equal(a.nativeMotion.jump,null);
});

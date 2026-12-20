'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {attachArenaWorldLive}=require('../arena-world-live');
const {attachBoardSync}=require('../arena-world-sync');
const {createBoardMatch}=require('../arena-world-turns');
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}};
function network(){
 const namespaces=new Map();
 const io={of(name){
  if(!namespaces.has(name)){
   let authorize,connect;
   namespaces.set(name,{use(fn){authorize=fn},on(event,fn){assert.equal(event,'connection');connect=fn},removeAllListeners(){connect=null},async open(account){
    const handlers=new Map(),socket={data:{},connected:true,account,state:null,chats:[],on(k,fn){handlers.set(k,fn)},emit(k,v){if(k.endsWith(':state'))this.state=v;if(k.endsWith(':chat'))this.chats.push(v)},disconnect(){this.connected=false;handlers.get('disconnect')?.()},request(k,...args){return new Promise(resolve=>handlers.get(k)(...args,resolve))}};
    await new Promise((resolve,reject)=>authorize(socket,error=>error?reject(error):resolve()));
    connect?.(socket);return socket;
   }});
  }
  return namespaces.get(name);
 }};
 return io;
}
const account=(id)=>({id,username:id,onboarded:true});
const accounts={socketAccount:async s=>s.account};
const lobbyName='/arena-world-lobby';
for(const command of ['create','join','ready'])test('replaced lobby socket cannot apply delayed '+command+' after wardrobe lookup',async()=>{
 const io=network(),entered=deferred(),release=deferred();let pause=false,now=1000;
 const live=attachArenaWorldLive(io,accounts,{now:()=>now,readAppearance:async(a,ch)=>{if(pause&&a.id==='a'){entered.resolve();await release.promise;}return {character:ch,saved:false}},readChatStyle:async()=>null});
 try{
  const ns=io.of(lobbyName),a=await ns.open(account('a')),b=await ns.open(account('b'));
  assert.equal((await b.request('arena:create',{maxRounds:15})).ok,true);
  const body={code:b.state.code,maxRounds:15,character:'gece',ready:true};
  if(command==='ready'){assert.equal((await a.request('arena:join',body)).ok,true);now+=300;}
  pause=true;
  const pending=a.request('arena:'+command,body);await entered.promise;
  const next=await ns.open(account('a'));assert.equal(a.connected,false);
  release.resolve();assert.deepEqual(await pending,{ok:false,error:'STALE_CONNECTION'});
  if(command==='ready')assert.equal(next.state.players.find(p=>p.slot===next.state.you).ready,false);
  else assert.equal(next.state,null);
 }finally{release.resolve();live.close();}
});
test('closed lobby rejects in-flight authentication',async()=>{
 const entered=deferred(),release=deferred(),io=network();
 const live=attachArenaWorldLive(io,{socketAccount:async s=>{entered.resolve();await release.promise;return s.account;}});
 const pending=io.of(lobbyName).open(account('a'));await entered.promise;
 live.close();release.resolve();await assert.rejects(pending,/ACCOUNT_REQUIRED/);
});
async function realMatch(){
 const {nodes}=await import('../public/party-lab/arena-world-layout.mjs');
 return createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1}],nodes,now:()=>1000,random:()=>1,economyEnabled:true,crownRace:true,maxRounds:15});
}
test('board namespace rejects authorization completed after the match closes',async()=>{
 const match=await realMatch(),entered=deferred(),release=deferred(),io=network();
 const transport=attachBoardSync(io,{match,authorize:async s=>{entered.resolve();await release.promise;return s.account;}});
 const pending=io.of('/arena-world-lab').open({id:'a',slot:0});await entered.promise;
 transport.close();release.resolve();await assert.rejects(pending,/UNAUTHORIZED/);transport.close();
});
test('replaced board socket cannot fetch state, mark loaded, or mutate the current turn',async()=>{
 const io=network(),match=await realMatch(),transport=attachBoardSync(io,{match,authorize:s=>s.account,openingEnabled:true});
 try{
  const ns=io.of('/arena-world-lab'),old=await ns.open({id:'a',slot:0}),next=await ns.open({id:'a',slot:0});
  const stale={ok:false,error:'STALE_CONNECTION'};
  assert.deepEqual(await old.request('board:state-request'),stale);
  assert.deepEqual(await old.request('board:loaded',{}),stale);
  assert.deepEqual(await old.request('board:roll',{matchId:match.snapshot().id,turn:match.snapshot().turn}),stale);
  assert.equal((await next.request('board:state-request')).opening.loaded,0);
  assert.equal((await next.request('board:loaded',{})).ok,true);
  assert.equal((await next.request('board:state-request')).opening.loaded,1);
 }finally{transport.close();}
});
test('chat checked before the mini game launch is rejected if the phase changes during moderation',async()=>{
 let phase='await-roll';
 const match={snapshot:()=>({phase,players:[{slot:0},{slot:1}]}),setOnline:()=>true,tick:()=>false};
 const io=network(),entered=deferred(),release=deferred();
 const transport=attachBoardSync(io,{match,authorize:s=>s.account,chatEnabled:true,canChat:async()=>{entered.resolve();await release.promise;return true}});
 try{
  const ns=io.of('/arena-world-lab'),a=await ns.open({id:'a',slot:0}),b=await ns.open({id:'b',slot:1});
  const pending=a.request('board:chat',{text:'Merhaba'});await entered.promise;
  phase='minigame-pending';release.resolve();assert.equal((await pending).ok,false);assert.deepEqual(b.chats,[]);
 }finally{release.resolve();transport.close();}
});

'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../public/party-lab/city-motion-client');
function fake(){
 const handlers=new Map(),manager=new Map(),sent=[];let time=0,tick=null,join=null;
 const s={id:'one',connected:false,active:true,io:{on:(k,f)=>manager.set(k,f)},on:(k,f)=>handlers.set(k,f),timeout(){return this;},emit(k,v,ack){sent.push([k,v]);if(k==='city:join')join=ack;},connect(){},disconnect(){this.connected=false;this.active=false;}};
 const statuses=[];const c=create({io:(_n,o)=>{assert.equal(o.reconnection,true);assert.equal(o.reconnectionAttempts,6);return s;},now:()=>time,schedule:f=>{tick=f;return 1;},unschedule:()=>{tick=null;},onStatus:e=>statuses.push(e.status)});
 function connected(id='one'){s.id=id;s.connected=true;s.active=true;handlers.get('connect')();join(null,{ok:true,state:{version:1,self:id,scene:'city',ack:-1,players:[{id,x:17,y:16}]}});}
 function advance(ms){time+=ms;tick?.();}
 return {s,c,statuses,sent,handlers,manager,connected,advance};
}
test('idle heartbeat is slower; motion starts and stops immediately; analog changes capped',()=>{
 const f=fake();f.c.connect();f.connected();const inputs=()=>f.sent.filter(x=>x[0]==='city:input');
 assert.equal(inputs().length,1);
 for(let i=0;i<9;i++)f.advance(100);assert.equal(inputs().length,1);f.advance(100);assert.equal(inputs().length,2);
 f.advance(50);f.c.setInput(1,0);assert.equal(inputs().length,3);
 for(let i=0;i<20;i++)f.c.setInput(1,i/20);assert.equal(inputs().length,3);
 f.advance(100);assert.equal(inputs().length,4);f.c.setInput(0,0);assert.equal(inputs().length,5);
 assert.equal(inputs().at(-1)[1].x,0);f.c.disconnect();f.advance(2000);assert.equal(inputs().length,5);
});
test('transient loss clears state, rejoins with fresh sequence and no stale motion',()=>{
 const f=fake();f.c.connect();f.connected();f.c.setInput(1,0,true);
 f.s.connected=false;f.handlers.get('disconnect')('transport close');assert.equal(f.c.status,'reconnecting');assert.equal(f.c.state,null);
 f.c.setInput(1,1,true);f.connected('two');assert.equal(f.c.status,'online');
 assert.deepEqual(f.sent.filter(x=>x[0]==='city:input').at(-1)[1],{seq:0,x:0,y:0,run:false});
 f.s.active=false;f.s.connected=false;f.handlers.get('disconnect')('io server disconnect');assert.equal(f.c.status,'ended');
});
test('retry exhaustion ends reconnect cleanly',()=>{const f=fake();f.c.connect();f.handlers.get('connect_error')(Error('network'));assert.equal(f.c.status,'reconnecting');f.manager.get('reconnect_failed')();assert.equal(f.c.status,'error');});
test('ack timings are scoped to one connection and older acknowledgements cannot rewind state',()=>{
 const f=fake();f.c.connect();f.connected();f.advance(90);
 const state={...f.c.state,ack:0};
 f.handlers.get('city:state')(state);
 assert.equal(f.c.metrics.ackMs,90);
 f.handlers.get('city:state')({...state,ack:-1});
 assert.equal(f.c.state,state);assert.equal(f.c.metrics.stale,1);
 f.c.disconnect();assert.equal(f.c.metrics.pending,0);assert.equal(f.c.metrics.ackMs,0);
});
test('prediction replays pending turns with collision and never mutates the last snapshot',()=>{
 const f=fake();f.c.connect();f.connected();f.advance(50);
 f.c.setInput(1,0,true);f.advance(50);f.c.setInput(0,1,true);f.advance(50);
 const target={id:'one',x:0,y:0,mode:'run'};
 f.handlers.get('city:state')({...f.c.state,ack:1,players:[target]});
 const world={move(p,x,y){p.x=Math.min(.04,p.x+x);p.y+=y}};
 const next=f.c.predict(target,world);
 assert.equal(next.x,.04);assert.ok(Math.abs(next.y-.21)<.001);
 assert.equal(target.x,0);assert.equal(target.y,0);
 f.advance(300);assert.equal(f.c.predict(target,world),target);
 f.c.disconnect();assert.equal(f.c.predict(target,world),target);
});

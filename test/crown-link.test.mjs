import {test} from 'node:test';
import assert from 'node:assert/strict';
import {connectionNotice,bindBoardConnection,updateHallConnection} from '../public/party-lab/crown-link.mjs';
test('Transient network loss recovers without reloading or stealing another session',t=>{
 const button={},heading={},body={};let opens=0,reloads=0,late;
 const dialog={setAttribute(){},querySelector:k=>({button,h2:heading,p:body})[k],
 showModal(){opens++;this.open=true},close(){this.open=false},remove(){this.removed=true}};
 t.mock.method(globalThis,'setTimeout',fn=>{late=fn;return 123});
 const view=connectionNotice({createElement:()=>dialog,body:{append(){}},location:{reload(){reloads++}}});
 view.update({connected:false});assert.equal(button.hidden,true);
 late();view.update({connected:false});assert.equal(button.hidden,false);
 view.update({connected:true});assert.equal(dialog.open,false);
 view.update({connected:false,linkStopped:true});assert.equal(button.hidden,false);
 assert.equal(reloads,0);button.onclick();assert.equal(reloads,1);
 view.dispose();view.update({connected:false});assert.equal(opens,2);assert.ok(dialog.removed);
});

function fakeSocket(){
 const handlers=new Map(),requests=[];
 return {connected:true,active:true,requests,on(name,fn){handlers.set(name,fn)},fire(name,value){handlers.get(name)?.(value)},timeout(ms){assert.equal(ms,5000);return {emit(name,ack){assert.equal(name,'board:state-request');requests.push(ack)}}}};
}
test('Board state recovery retries invalid snapshots and ignores a previous transport acknowledgement',()=>{
 const socket=fakeSocket(),accepted=[],loss=[];
 const dispose=bindBoardConnection(socket,{receive:s=>{if(!s?.valid)return false;accepted.push(s.id);return true},lost:stopped=>loss.push(stopped)});
 socket.fire('connect');assert.equal(socket.requests.length,1);
 socket.requests[0](null,{ok:false});assert.equal(socket.requests.length,2);
 socket.connected=false;socket.fire('disconnect','transport close');
 socket.connected=true;socket.fire('connect');assert.equal(socket.requests.length,3);
 socket.requests[1](null,{valid:true,id:'old'});assert.deepEqual(accepted,[]);
 socket.fire('board:state',{valid:true,id:'fresh'});socket.requests[2](Error('timeout'));
 assert.deepEqual(accepted,['fresh']);assert.deepEqual(loss,[false]);assert.equal(socket.requests.length,3);
 socket.connected=false;socket.active=false;socket.fire('disconnect','io server disconnect');assert.deepEqual(loss,[false,true]);
 dispose();socket.fire('connect');assert.equal(socket.requests.length,3);
});
test('Board state recovery stops after two missing responses without taking over a second session',()=>{
 const socket=fakeSocket(),loss=[];
 bindBoardConnection(socket,{receive:()=>false,lost:v=>loss.push(v)});
 socket.fire('connect');socket.requests[0](Error('timeout'));socket.requests[1](Error('timeout'));
 assert.deepEqual(loss,[true]);assert.equal(socket.requests.length,2);
});

test('All eight hall input gates receive disconnect and fresh reconnect snapshots',()=>{
 const calls=Array.from({length:8},()=>[]);
 const halls=calls.map(log=>({update:s=>log.push([s.connected,s.ice?.id])}));
 const snapshot={connected:true,ice:{id:'match-ice'}};
 updateHallConnection(snapshot,halls);
 updateHallConnection({...snapshot,connected:false},halls);
 updateHallConnection({...snapshot,connected:true},halls);
 for(const log of calls)assert.deepEqual(log,[[true,'match-ice'],[false,'match-ice'],[true,'match-ice']]);
});

test('Opening recovery rejects late replies with the same board revision and stops after unlock',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const socket=fakeSocket(),seen=[];
 const close=bindBoardConnection(socket,{receive:s=>{seen.push(s.streamSequence);return true},lost:()=>assert.fail('lost')});
 const first={revision:3,streamSequence:5,serverTime:1000,opening:{start:1000,duration:6300}};
 socket.fire('connect');socket.fire('board:state',first);
 t.mock.timers.tick(6949);assert.equal(socket.requests.length,1);
 t.mock.timers.tick(1);assert.equal(socket.requests.length,2);
 socket.requests[1](null,{...first,streamSequence:7,opening:null});
 socket.requests[0](null,{...first,streamSequence:6});
 socket.fire('board:state',first);
 t.mock.timers.tick(30000);assert.equal(socket.requests.length,2);
 assert.deepEqual(seen,[5,7]);close();
});

test('Opening retry is bounded by disconnect and cannot replace the new connection',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const socket=fakeSocket(),seen=[];
 const close=bindBoardConnection(socket,{receive:s=>{seen.push(s.streamSequence);return true},lost:()=>{}});
 socket.fire('connect');
 socket.requests[0](null,{serverTime:0,streamSequence:1,opening:{start:null,deadline:32000}});
 t.mock.timers.tick(32650);socket.requests[1](Error('timeout'));
 t.mock.timers.tick(3000);assert.equal(socket.requests.length,3);
 socket.fire('disconnect','transport close');socket.fire('connect');
 socket.requests[3](null,{streamSequence:3,opening:null});
 socket.requests[2](null,{streamSequence:4,opening:{start:0,duration:4000},serverTime:1});
 t.mock.timers.tick(60000);assert.deepEqual(seen,[1,3]);assert.equal(socket.requests.length,4);close();
});

test('Returning to a visible tab restores the current snapshot without a new connection',()=>{
 const socket=fakeSocket(),doc=new EventTarget(),win=new EventTarget(),seen=[];
 doc.visibilityState='visible';
 const close=bindBoardConnection(socket,{doc,win,receive:s=>{seen.push(s.streamSequence);return true},lost:()=>assert.fail('lost')});
 socket.fire('connect');socket.requests[0](null,{streamSequence:1});
 doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));assert.equal(socket.requests.length,1);
 doc.visibilityState='visible';doc.dispatchEvent(new Event('visibilitychange'));
 win.dispatchEvent(new Event('online'));assert.equal(socket.requests.length,2);
 socket.fire('board:state',{streamSequence:3});socket.requests[1](null,{streamSequence:2});
 assert.deepEqual(seen,[1,3]);
 win.dispatchEvent(new Event('pageshow'));assert.equal(socket.requests.length,3);
 close();win.dispatchEvent(new Event('online'));assert.equal(socket.requests.length,3);
 socket.requests[2](null,{streamSequence:4});assert.deepEqual(seen,[1,3]);
});

test('Opening watchdog survives a newer snapshot while a refresh acknowledgement is pending',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const socket=fakeSocket(),close=bindBoardConnection(socket,{receive:()=>true,lost:()=>assert.fail('lost')});
 socket.fire('connect');socket.requests[0](null,{streamSequence:1,serverTime:0,opening:{start:null,deadline:1000}});
 t.mock.timers.tick(1650);assert.equal(socket.requests.length,2);
 socket.fire('board:state',{streamSequence:3,serverTime:1000,opening:{start:null,deadline:1000}});
 t.mock.timers.tick(1500);assert.equal(socket.requests.length,2);
 socket.requests[1](null,{streamSequence:2,opening:null});
 t.mock.timers.tick(3000);assert.equal(socket.requests.length,3);close();
});

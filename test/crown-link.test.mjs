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

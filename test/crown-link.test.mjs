import {test} from 'node:test';
import assert from 'node:assert/strict';
import {connectionNotice} from '../public/party-lab/crown-link.mjs';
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

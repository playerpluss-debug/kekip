'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../public/party-lab/motion-assets-691');
const prefix=(ch,i)=> (i===0?'window.AVATAR_DOCS=window.AVATAR_DOCS||{};':'')+'window.AVATAR_DOCS["'+ch+'"]'+(i===0?'=':'+=');
const part=(ch,i,value)=>prefix(ch,i)+JSON.stringify(value)+';';
test('asset source assembly accepts only the expected JSON string envelope',()=>{
 assert.equal(A.parsePart('gece',0,part('gece',0,'hello\\world')),'hello\\world');
 assert.equal(A.parsePart('golge',1,part('golge',1,'x\ny')),'x\ny');
 assert.throws(()=>A.parsePart('gece',0,part('gece',1,'bad')));
 assert.throws(()=>A.parsePart('gece',1,part('gece',1,'bad')+'alert(1);'));
 assert.throws(()=>A.parsePart('gece',1,prefix('gece',1)+'123;'));
});
test('compact transform retains embedded assets byte for byte',()=>{
 const payload='AQID/'.repeat(1500),source="const data='"+payload+"';const color='old';";
 assert.equal(A.transform(source,s=>s.replace("'old'","'new'")),source.replace("'old'","'new'"));
 assert.throws(()=>A.transform(source,s=>s.replace(/__KEKIP_ASSET_803_0__/g,'')));
});
test('loader assembles ordered parts despite out of order responses and retries after errors',async()=>{
 let calls=0,fail=true;const waits=[];const w={MotionStore691:{apply:(_ch,s)=>s},fetch:async url=>{calls++;const n=url.includes('part3')?2:url.includes('part2')?1:0;const s=part('gece',n,String(n).repeat(500));if(fail&&n===1)throw Error('network');return {ok:true,text:async()=>s};}};
 const loader=A.create(w,{timeoutMs:1000});await assert.rejects(loader.load('gece'));fail=false;
 const first=loader.load('gece');assert.equal(loader.load('gece'),first);assert.equal(await first,'0'.repeat(500)+'1'.repeat(500)+'2'.repeat(500));assert.equal(calls,6);
});
test('detached runtime health-check and iframe fallback with mock canvases',async()=>{
 const src=fs.readFileSync(path.join(__dirname,'../public/party-lab/party-avatar-600.js'),'utf8'),makeCanvas=()=>({width:640,height:540,getContext:()=>({getImageData:()=>({data:[1,2,3,255]})})});
 const native={ready:true,options:()=>[{id:'hair',values:[{value:0,label:'default'}]}],render:()=>makeCanvas(),restore:()=>true};
 const source='<html><body><canvas id="scene"></canvas><script>window.avatarAdapter={ready:true,options(){return [{id:"hair",values:[{value:0,label:"default"}]}]},render(){return document.querySelector("#scene")},restore(){return true}};</script></body></html>';
 const win={MotionAssets691:{load:async()=>source,transform:A.transform}},host={appends:0,append(){this.appends++}},doc={createElement:()=>({contentWindow:{avatarAdapter:native},remove(){}})},HeadCore={bind:(_ch,a)=>a};
 class Parser{parseFromString(){const c=makeCanvas();return {querySelector:()=>c,body:{replaceChildren(){}}};}}
 new Function('window','document','DOMParser','HeadCore',src)(win,doc,Parser,HeadCore);
 const a=await win.PartyAvatar600.create('gece',host);assert.equal(a.backend,'detached');assert.equal(host.appends,0);a.dispose();
 const b=await win.PartyAvatar600.create('gece',host,{legacy:true});assert.equal(b.backend,'iframe');assert.equal(host.appends,1);b.dispose();
 assert.throws(()=>win.PartyAvatar600.splitSource('<script src="bad.js"></script>'));
});

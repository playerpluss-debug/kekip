'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const P=require('../public/party-lab/party-pose-661');
test('seated pose retains fixed avatar center even with asymmetric hair',()=>{
 const a=P.seated({l:100,r:400,t:20,b:450},.42,.55,320),b=P.seated({l:60,r:400,t:20,b:450},.42,.55,320);
 assert.ok(Math.abs(a.x+(320-100)*.42)<1e-9);
 assert.ok(Math.abs(b.x+(320-60)*.42)<1e-9);
 assert.ok(Math.abs(a.x-b.x-40*.42)<1e-9);
 assert.equal(a.top,b.top);
});
test('seated draw keeps upper and lower pieces contiguous and anchored',()=>{
 const calls=[],im={width:640,height:540},b={l:100,r:400,t:20,b:450};
 assert.equal(P.draw({drawImage(...args){calls.push(args)}},im,b,0,0,.42),true);
 assert.equal(calls.length,2);assert.equal(calls[0][5],calls[1][5]);
 assert.ok(Math.abs(calls[0][6]+calls[0][8]-calls[1][6])<1e-9);
 assert.ok(Math.abs(calls[1][6]+calls[1][8])<1e-9);
 assert.equal(P.draw({},im,null,0,0,.42),false);
});
test('ear overlay requires visible skin instead of hair or transparent pixels',()=>{
 const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/party-lab/jewelry-566.js'),'utf8'),sandbox);
 const {visibleEar}=sandbox.window.Jewelry566,a=new Uint8ClampedArray(20*20*4);
 for(let i=0;i<a.length;i+=4)a.set([210,160,130,255],i);
 assert.equal(visibleEar(a,20,20,10,10,6),true);
 for(let i=0;i<a.length;i+=4)a.set([45,35,40,255],i);
 assert.equal(visibleEar(a,20,20,10,10,6),false);
 a.fill(0);assert.equal(visibleEar(a,20,20,10,10,6),false);
});
test('changed browser scripts parse',()=>{
 for(const file of ['game-680.js','golge-head-567.js','accessory-core.js','jewelry-566.js','party-pose-661.js'])assert.doesNotThrow(()=>new vm.Script(fs.readFileSync(path.join(__dirname,'../public/party-lab',file),'utf8')));
});

'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../public/wardrobe-studio.js'),'utf8');
test('wardrobe script parses',()=>assert.doesNotThrow(()=>new Function(source)));
test('preview fit stays inside canvas',()=>{assert.match(source,/Math\.min\(\(motionCanvas\.width-16\)\/frame\.width,\(motionCanvas\.height-16\)\/frame\.height\)/);for(const [w,h] of [[480,660],[800,200],[200,800],[400,550]]){const k=Math.min(384/w,534/h);assert.ok(w*k<=384.001&&h*k<=534.001);}});
test('pressed state avoids redundant DOM writes',()=>{const fn=new Function(source.match(/function setPressed\(node,value\)\{[^}]+\}/)[0]+';return setPressed')();let writes=0;const n={v:'true',getAttribute(){return this.v},setAttribute(k,v){this.v=v;writes++}};fn(n,true);fn(n,false);fn(n,false);assert.equal(writes,1);});
test('preview cleanup hooks remain present',()=>{for(const x of ['motionRequest?.abort()','motionAvatar?.dispose()','cancelAnimationFrame(motionFrame)'])assert.ok(source.includes(x));});

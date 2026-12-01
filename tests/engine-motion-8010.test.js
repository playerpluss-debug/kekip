'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),E=require('../public/party-lab/party-engine-600');
const make=()=>{const e=E.create({width:960,height:540});e.add({id:'a',character:'gece',x:480,y:270});return e;};
test('movement begins on first simulation step',()=>{const e=make();e.input('a',1,0);e.step(.016);assert.equal(e.get('a').x,482);assert.equal(e.get('a').mode,'walk');});
test('diagonal input is normalized',()=>{const e=make();e.input('a',1,1);e.step(.04);assert.ok(Math.abs(Math.hypot(e.get('a').x-480,e.get('a').y-270)-5)<1e-8);});
test('run and release',()=>{const e=make();e.input('a',1,0,true);e.step(.04);assert.equal(e.get('a').x,489);e.input('a');e.step(.04);assert.equal(e.get('a').x,489);assert.equal(e.get('a').mode,'idle');});
test('long frame capped and map bounds respected',()=>{const e=make();e.input('a',1,0,true);e.step(5);assert.equal(e.get('a').x,491.25);for(let i=0;i<100;i++)e.step(.05);assert.equal(e.get('a').x,918);});
test('invalid input rejected and actor removal works',()=>{const e=make();assert.throws(()=>e.input('a',NaN,0));e.remove('a');assert.equal(e.ordered().length,0);assert.throws(()=>e.get('a'));});

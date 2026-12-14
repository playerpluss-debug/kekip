'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),guide=require('../public/party-lab/city-guide-model'),npcs=require('../public/party-lab/city-npcs');
test('guide is not a player avatar',()=>{assert.equal(npcs.sites.length,1);assert.equal(npcs.sites[0].character,'city-guide')});
test('raster bounds ignore transparent pixels and align model feet',()=>{const a=new Uint8ClampedArray(4*5*5);a[(1*5+2)*4+3]=255;a[(4*5+3)*4+3]=255;assert.deepEqual(guide.alphaBounds(a,5,5),{left:2,right:3,top:1,bottom:4});assert.equal(guide.alphaBounds(new Uint8Array(100),5,5),null);assert.deepEqual(guide.rasterMetrics([{top:1,bottom:4},{top:2,bottom:5}]),{height:5,bottom:5})});
test('cached idle loop remains in bounds and honors reduced motion',()=>{for(let t=-1000;t<20000;t+=37){const i=guide.idleIndex(t);assert.ok(i>=0&&i<guide.POSES);assert.equal(guide.idleIndex(t,true),4)}assert.equal(guide.idleIndex(0),guide.idleIndex(guide.PERIOD))});

test('guide uses four distinct categories and sixteen complete illustrated cards',()=>{assert.deepEqual(npcs.topics.map(t=>t.label),['Başlangıç','Ev ve Tarz','Sosyallik','Şehir İpuçları']);for(const t of npcs.topics){assert.equal(t.cards.length,4);assert.ok(t.cards.every(c=>c.length>=3&&c.slice(0,3).every(v=>typeof v==='string'&&v.length>0)));assert.ok(t.tip)}assert.equal(npcs.sites[0].topics,npcs.topics)});

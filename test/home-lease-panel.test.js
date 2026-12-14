'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),panel=require('../public/party-lab/home-lease-panel');
test('remaining lease uses server clock and elapsed time',()=>{assert.equal(panel.remaining('2026-12-21T12:00:00Z','2026-12-14T12:00:00Z',1000),604799000);assert.equal(panel.remaining('2026-12-21T12:00:00Z','2026-12-21T12:00:01Z',0),0)});
test('remaining time labels',()=>{assert.equal(panel.format(604800000),'7 gün 0 sa');assert.equal(panel.format(61000),'1 dk 1 sn');assert.equal(panel.format(0),'0 sn')});

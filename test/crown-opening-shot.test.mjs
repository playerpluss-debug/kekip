import test from 'node:test';
import assert from 'node:assert/strict';
import {openingShot,openingGroupFrame} from '../public/party-lab/crown-opening-shot.mjs';
test('opening keeps original seat presentation intervals and closes on the team',()=>{
 const p=[{slot:3},{slot:7}],o={start:1000,duration:6300};
 assert.equal(openingShot({...o,start:null},1000,p).stage,'loading');
 assert.equal(openingShot(o,3599,p).stage,'panorama');
 assert.equal(openingShot(o,3600,p).seat.slot,3);
 assert.equal(openingShot(o,4650,p).seat.slot,7);
 assert.equal(openingShot(o,5700,p).stage,'team');
 assert.equal(openingShot(o,7300,p).end,1);
});
test('team frame centers the entire formation and provides portrait clearance',()=>{
 const p=[{x:-3,z:2},{x:3,z:6}],wide=openingGroupFrame(p,1.6),mobile=openingGroupFrame(p,.5);
 assert.equal(wide.x,0);assert.equal(wide.z,4);assert.ok(wide.distance>=12);assert.ok(mobile.distance>wide.distance);
});

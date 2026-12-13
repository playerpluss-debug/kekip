import test from 'node:test';
import assert from 'node:assert/strict';
import {ARMOR_PLATES,samplePlate} from '../public/party-lab/avatar-premium-armor.mjs';
test('armor has seven distinct fitted front and rear plates',()=>{
 assert.equal(ARMOR_PLATES.length,7);
 assert.equal(ARMOR_PLATES.filter(p=>p.side===1).length,5);
 assert.equal(ARMOR_PLATES.filter(p=>p.side===-1).length,2);
 for(const p of ARMOR_PLATES){
  const {points,segments,rings}=samplePlate(p);
  assert.equal(points.length,segments*(rings+1));
  assert.ok(points.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)&&Math.abs(q.x)<=1&&q.y>=0&&q.y<=1&&q.lift>0));
  assert.ok(points[0].lift>points.at(-1).lift);
 }
});

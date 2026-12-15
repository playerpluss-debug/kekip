import test from 'node:test';
import assert from 'node:assert/strict';
import {balanceCameraFrame,balanceFallAge,balanceEdgeRisk} from '../public/party-lab/arena-world-balance.mjs';
test('balance camera preserves a full disk width across portrait and landscape frames',()=>{
 for(const aspect of [.35,.4,.56,.84,.85,1,1.77,2.4]){
  const f=balanceCameraFrame(aspect);
  assert.equal(f.mobile,aspect<.85);
  assert.ok(f.distance>=19.5);
  assert.ok(f.distance*Math.tan(f.fov*Math.PI/360)*Math.min(1,aspect)>=8.65-1e-9);
 }
 assert.ok(balanceCameraFrame(.4).distance>balanceCameraFrame(1.77).distance);
 assert.ok(Number.isFinite(balanceCameraFrame(NaN).distance));
});
test('balance warning and detached fall remain tied to public slope and time',()=>{
 assert.equal(balanceEdgeRisk(0,0,0),0);
 assert.ok(balanceEdgeRisk(Math.PI/2,.5,0)>.9);
 assert.equal(balanceEdgeRisk(-Math.PI/2,.5,0),0);
 assert.equal(balanceFallAge(2000,1000,1500),0);
 assert.equal(balanceFallAge(3000,1000,1500),.5);
 assert.equal(balanceFallAge(9000,1000,1500),2);
});

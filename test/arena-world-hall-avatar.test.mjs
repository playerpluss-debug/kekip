import test from 'node:test';
import assert from 'node:assert/strict';
import {hallAvatarScale,createHallAvatarFitting} from '../public/party-lab/arena-world-hall-avatar.mjs';
test('hall scale targets console proportions with bounded changes',()=>{
 assert.equal(hallAvatarScale(1),1.8);assert.equal(hallAvatarScale(1.9),1);assert.equal(hallAvatarScale(3),.85);assert.equal(hallAvatarScale(0),1);assert.equal(hallAvatarScale(NaN),1);
});
const vector=(x,y=x,z=x)=>({x,y,z,clone(){return vector(this.x,this.y,this.z)},copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this},set(x,y,z){return this.copy({x,y,z})},multiplyScalar(n){return this.set(this.x*n,this.y*n,this.z*n)}});
test('fitting is applied only once per actor and original scale and label are restored',()=>{
 const T={Box3:class{setFromObject(){return {max:{y:1.2},min:{y:0}}}}};
 const root={scale:vector(.94),updateWorldMatrix(){}},label={position:{y:1.95},scale:vector(.6)},pawn={userData:{label}};let restored=0;
 const actor={root,restoreReach(){restored++}},f=createHallAvatarFitting(T);
 f.fit(0,pawn,actor);const scaled=root.scale.x;assert.ok(scaled>.94);assert.equal(f.heights()[0].height,1.9);assert.equal(label.scale.x,.42);f.fit(0,pawn,actor);assert.equal(root.scale.x,scaled);f.clear();assert.equal(root.scale.x,.94);assert.equal(label.position.y,1.95);assert.equal(label.scale.x,.6);assert.equal(restored,1);assert.equal(f.heights().length,0);
});

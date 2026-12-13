'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {cleanFrame,permission,MAX_PLAYERS}=require('../home-live');
const frame={kind:'gece',action:'walk',x:1.234,z:0,yaw:.5,accountId:'forged'};
test('movement frames contain only validated public pose fields',()=>{assert.equal(cleanFrame(frame).x,1.23);assert.equal(Object.hasOwn(cleanFrame(frame),'accountId'),false);for(const p of [{x:100},{z:NaN},{kind:'other'},{action:'buy'}])assert.equal(cleanFrame({...frame,...p}),null);assert.equal(MAX_PLAYERS,4)});
test('host room derives from authenticated identity',async()=>{assert.deepEqual(await permission({}, {id:'a'},null),{hostId:'a',inviteId:null})});
test('guest requires accepted friendship and unexpired invitation scoped to guest',async()=>{const id='a'.repeat(32);await assert.rejects(permission({query:async(sql,args)=>{assert.match(sql,/i\.guest_id=\$2/);assert.match(sql,/i\.status='accepted'/);assert.match(sql,/i\.expires_at>now\(\)/);assert.deepEqual(args,[id,'guest']);return {rows:[]}}},{id:'guest'},id),{status:403})});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createPresetStore,decodePresets,PRESET_KEY} from '../public/party-lab/avatar-premium-presets.mjs';
import {collectionLook,emptyLook} from '../public/party-lab/avatar-premium-wardrobe.mjs';
function memory(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};}
test('three local slots per character survive new store instance',()=>{
 const storage=memory(),s=createPresetStore(storage);
 s.save('gece',0,collectionLook('gece','neon'));s.save('golge',0,collectionLook('golge','street'));
 const other=createPresetStore(storage);assert.equal(other.read().gece[0].look.top,'neon');assert.equal(other.read().golge[0].look.top,'street');
 other.remove('gece',0);assert.equal(other.read().gece[0],null);assert.equal(other.read().golge[0].look.top,'street');
});
test('invalid entries cannot cross character or become purchases',()=>{
 const storage=memory(),s=createPresetStore(storage);
 assert.throws(()=>s.save('gece',3,collectionLook('gece','neon')));
 assert.throws(()=>s.save('gece',0,collectionLook('golge','street')));
 assert.throws(()=>s.save('gece',0,emptyLook()));
 storage.setItem(PRESET_KEY,JSON.stringify({version:1,gece:[{look:{top:'guardian',bottom:'moonlight'},owned:true}]}));
 const entry=s.read().gece[0];assert.equal(entry.look.top,'none');assert.equal(entry.look.bottom,'moonlight');assert.equal(entry.owned,undefined);
 assert.deepEqual(decodePresets('broken').gece,[null,null,null]);
});

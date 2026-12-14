import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {emptyLook,validLook} from '../public/party-lab/avatar-premium-wardrobe.mjs';
import {fittingPreset,fittingOptions,prepareFitting} from '../public/party-lab/avatar-new-collection-fitting.mjs';
const require=createRequire(import.meta.url),server=require('../home-wardrobe');
test('mixed preview separates old and new pieces, with independent gloves',()=>{
 const rose={...fittingPreset('gece','rose'),top:'neon',bottom:'moonlight'};
 const a=prepareFitting('gece',rose,'longNatural');assert.equal(a.legacy.top,'neon');assert.equal(a.legacy.bottom,'moonlight');assert.ok(a.drafts[0].slots.includes('skirt'));assert.ok(!a.drafts[0].slots.includes('top'));
 const pilot={...fittingPreset('golge','aviator'),top:'street',gloves:'none'};assert.equal(prepareFitting('golge',pilot,'naturalLayers').legacy.top,'street');assert.ok(!prepareFitting('golge',pilot,'naturalLayers').drafts[0].slots.includes('gloves'));assert.ok(prepareFitting('golge',{...pilot,gloves:'aviator'},'naturalLayers').drafts[0].slots.includes('gloves'));
 assert.deepEqual(fittingOptions('gece','gloves'),[]);assert.deepEqual(fittingOptions('golge','gloves'),['aviator']);assert.throws(()=>prepareFitting('gece',{...rose,gloves:'aviator'},'longNatural'));
});
test('old account records remain identical and optional gloves require ownership',()=>{
 const old=server.defaults();old.items.top='guardian';const owned=['avatar.golge.guardian.top'];assert.deepEqual(server.cleanLook('golge',old,owned),old);
 const extended={...old,items:{...old.items,gloves:'none'}};assert.deepEqual(server.cleanLook('golge',extended,owned),old);assert.equal(validLook('golge',{...emptyLook(),gloves:'none'}),true);
 const equipped={...old,items:{...old.items,gloves:'aviator'}};assert.throws(()=>server.cleanLook('golge',equipped,owned),e=>e.status===403);assert.deepEqual(server.cleanLook('golge',equipped,[...owned,'avatar.golge.aviator.gloves']),equipped);assert.equal(validLook('golge',{...emptyLook(),gloves:'aviator'}),true);
 assert.throws(()=>server.cleanLook('gece',{...server.defaults(),items:{...server.defaults().items,top:'rose'}},[]),e=>e.status===403);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareCityWardrobe,mountCityPremiumWardrobe} from '../public/party-lab/city-premium-wardrobe.mjs';
import {emptyLook,collectionLook} from '../public/party-lab/avatar-premium-wardrobe.mjs';
import {lookToProductIds} from '../public/party-lab/avatar-premium-catalog.mjs';
test('local preview is not ownership; approved owned items work and new collections require ownership',()=>{
 const look={...emptyLook(),top:'moonlight'},ids=lookToProductIds('gece',look);
 assert.equal(prepareCityWardrobe('gece',look).reason,'missing-ownership');
 assert.equal(prepareCityWardrobe('gece',look,{ownedIds:ids}).ok,true);
 const draft={...emptyLook(),top:'rose'};assert.equal(prepareCityWardrobe('gece',draft).reason,'missing-ownership');assert.equal(prepareCityWardrobe('gece',draft,{ownedIds:['avatar.gece.rose.top']}).ok,true);
 assert.equal(prepareCityWardrobe('gece',look,{preview:true}).ok,true);
 assert.equal(prepareCityWardrobe('golge',look,{preview:true}).reason,'invalid-look');
});
test('city preview must not silently remove incompatible accessories',()=>{
 const look={...emptyLook(),hat:'moonlight'};
 assert.equal(prepareCityWardrobe('gece',look,{hairId:'bunsNatural',preview:true}).reason,'incompatible-headwear');
 assert.equal(prepareCityWardrobe('gece',look,{hairId:'longNatural',preview:true}).ok,true);
 assert.equal(prepareCityWardrobe('gece',collectionLook('gece','moonlight'),{hairId:'longNatural',preview:true}).reason,'incompatible-headwear');
});
test('adapter skips aborted or missing character rigs',()=>{
 const look={...emptyLook(),top:'moonlight'};
 const signal=AbortSignal.abort();
 assert.equal(mountCityPremiumWardrobe({actor:{character:'gece',model:{},faceCoreActive:true},character:'gece',look,preview:true,signal}),null);
 assert.equal(mountCityPremiumWardrobe({actor:{character:'gece',model:{}},character:'gece',look,preview:true}),null);
});

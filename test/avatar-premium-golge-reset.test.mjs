import test from 'node:test';
import assert from 'node:assert/strict';
import {HAIR_CATALOG,hairAssetUrl} from '../public/party-lab/avatar-quaternius-hair.mjs';
import {validateHairLook} from '../public/party-lab/city-hair-selection.mjs';
test('Gölge hair collection is empty and retired saved styles are rejected',()=>{
 assert.equal(Object.values(HAIR_CATALOG).filter(h=>h.character==='golge').length,0);
 assert.equal(Object.values(HAIR_CATALOG).filter(h=>h.character==='gece'&&!h.archived).length,4);
 for(const style of ['messyNatural','curtainNatural','shortNatural','manBunNatural','wolfNatural','partedNatural','parted']){
  assert.throws(()=>hairAssetUrl(style));
  assert.equal(validateHairLook('golge',{style,color:'original',fit:[1,1,1,0,0]}),null);
 }
 assert.deepEqual(validateHairLook('golge',{style:'none'}),{style:'none',color:'original'});
});

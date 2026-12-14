import test from 'node:test';
import assert from 'node:assert/strict';
import {HAIR_CATALOG,hairAssetUrl} from '../public/party-lab/avatar-quaternius-hair.mjs';
import {validateHairLook} from '../public/party-lab/city-hair-selection.mjs';
test('Gölge has three approved replacement hairstyles and retired saved styles are rejected',()=>{
 const active=Object.entries(HAIR_CATALOG).filter(([,h])=>h.character==='golge'&&!h.archived);assert.deepEqual(active.map(([id])=>id).sort(),['naturalLayers','shortCurls','sideSweep']);for(const [style,h] of active){assert.equal(h.visualApproved,true);assert.deepEqual(validateHairLook('golge',{style,color:'original',fit:[1,1,1,0,0]}),{style,color:'original',fit:[1,1,1,0,0]});}
 assert.equal(Object.values(HAIR_CATALOG).filter(h=>h.character==='gece'&&!h.archived).length,4);
 for(const style of ['messyNatural','curtainNatural','shortNatural','manBunNatural','wolfNatural','partedNatural','parted']){
  assert.throws(()=>hairAssetUrl(style));
  assert.equal(validateHairLook('golge',{style,color:'original',fit:[1,1,1,0,0]}),null);
 }
 assert.deepEqual(validateHairLook('golge',{style:'none'}),{style:'none',color:'original'});
});

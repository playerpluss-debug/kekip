import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyLook,validLook,collectionLook,optionsFor} from '../public/party-lab/avatar-premium-wardrobe.mjs';
test('character collections cannot cross equip',()=>{
 assert.deepEqual(optionsFor('gece','top'),['koi', 'moth', 'peach', 'kite', 'lyre', 'siren', 'clover', 'cipher', 'sundae', 'quill', 'prism', 'bee', 'ember', 'pearl', 'cloud','lotus','sprint','noir','orbit','marina','poppy','slalom','opera','match','orchid','koiMantle', 'mothMantle', 'peachMantle', 'kiteMantle', 'lyreMantle', 'sirenMantle', 'cloverMantle', 'cipherMantle', 'sundaeMantle', 'quillMantle', 'prismMantle', 'beeMantle', 'emberMantle', 'pearlMantle', 'cloudMantle','meadow','moonlight','neon','rose']);
 assert.deepEqual(optionsFor('golge','top'),['wax', 'bamboo', 'cassette', 'frost', 'ramen', 'crane', 'shark', 'brass', 'carbon', 'hazel', 'jack', 'tide', 'owl', 'tram', 'meteor','dojo','circuit','denim','regent','grove','rally','tundra','pulse','riviera','eclipse','waxMantle', 'bambooMantle', 'cassetteMantle', 'frostMantle', 'ramenMantle', 'craneMantle', 'sharkMantle', 'brassMantle', 'carbonMantle', 'hazelMantle','harbor','guardian','street','aviator']);
 assert.equal(validLook('gece',{...emptyLook(),top:'guardian'}),false);
 assert.equal(validLook('golge',{...emptyLook(),neck:'moonlight'}),false);
 assert.throws(()=>collectionLook('golge','neon'));
});
test('independent collection parts can mix and be removed',()=>{
 const look={...emptyLook(),top:'neon',bottom:'moonlight',shoes:'neon',neck:'moonlight'};
 assert.equal(validLook('gece',look),true);
 assert.equal(validLook('gece',{...look,neck:'none'}),true);
 assert.equal(validLook('gece',{...look,skirt:'neon'}),false);
 assert.equal(validLook('gece',{...look,unknown:'none'}),false);
});
test('full collection preset only activates supported slots',()=>{
 assert.equal(collectionLook('gece','moonlight').skirt,'moonlight');
 assert.equal(collectionLook('gece','neon').neck,'neon');
 assert.equal(collectionLook('golge','guardian').earrings,'guardian');
 assert.equal(collectionLook('golge','street').skirt,'none');
});

test('head accessories are independent and character scoped',()=>{
 assert.deepEqual(optionsFor('gece','hat'),['moonlight','neon']);
 assert.deepEqual(optionsFor('golge','hat'),['guardian','street']);
 assert.equal(validLook('gece',{...emptyLook(),earrings:'moonlight',clip:'neon',glasses:'neon'}),true);
 assert.equal(validLook('golge',{...emptyLook(),hat:'moonlight'}),false);
});

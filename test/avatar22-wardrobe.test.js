'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const wardrobe=require('../avatar22-wardrobe');
const cosmetics=require('../public/party-lab/avatar-cosmetics-22');
function memoryDb(){
 const rows=new Map();
 const key=(id,ch,slot)=>JSON.stringify([id,ch,slot]);
 return {async query(sql,args=[]){
  const [id,ch,slot,name,selection]=args;
  if(sql.startsWith('CREATE TABLE'))return {rows:[]};
  if(sql.startsWith('INSERT INTO')){rows.set(key(id,ch,slot),{slot,name,selection:JSON.parse(selection)});return {rows:[]};}
  if(sql.startsWith('DELETE FROM')){rows.delete(key(id,ch,slot));return {rows:[]};}
  if(sql.startsWith('SELECT selection')){const row=rows.get(key(id,ch,slot));return {rows:row?[row]:[]};}
  if(sql.startsWith('SELECT slot'))return {rows:[...rows.entries()].filter(([k])=>{const [a,b]=JSON.parse(k);return a===id&&b===ch;}).map(([,v])=>v).sort((a,b)=>a.slot-b.slot)};
  throw Error('Unexpected SQL');
 }};
}
test('preview outfits validate character, slot and known catalog membership',()=>{
 const look=cosmetics.sample('gece');
 assert.deepEqual(wardrobe.validate('gece',look),look);
 assert.deepEqual(wardrobe.validate('golge',{}),{});
 for(const bad of [{hair:'s22-hair-test'},{hat:'22-eye-test'},{unknown:'22-eye-test'},{eye:null}]){
  assert.throws(()=>wardrobe.validate('gece',bad));
 }
 assert.throws(()=>wardrobe.validate('invalid',{}));
});
test('preview wardrobe isolates accounts, characters and active looks from saved slots',async()=>{
 const db=memoryDb(),a='account-a',b='account-b',look=cosmetics.sample('gece'),male=cosmetics.sample('golge');
 await wardrobe.ensureSchema(db);
 let state=await wardrobe.action(db,a,'avatar22-slot-save',{character:'gece',slot:1,name:'Gece kombinim',selection:look});
 assert.deepEqual(state.active,{});assert.equal(state.slots.length,1);
 assert.deepEqual((await wardrobe.read(db,b,'gece')).slots,[]);
 assert.deepEqual((await wardrobe.read(db,a,'golge')).slots,[]);
 state=await wardrobe.action(db,a,'avatar22-slot-equip',{character:'gece',slot:1});
 assert.deepEqual(state.active,look);
 await wardrobe.action(db,a,'avatar22-save',{character:'golge',selection:male});
 assert.deepEqual((await wardrobe.read(db,a,'golge')).active,male);
 assert.deepEqual((await wardrobe.read(db,a,'gece')).active,look);
 await wardrobe.action(db,a,'avatar22-slot-delete',{character:'gece',slot:1});
 state=await wardrobe.read(db,a,'gece');assert.equal(state.slots.length,0);assert.deepEqual(state.active,look);
 await assert.rejects(wardrobe.action(db,b,'avatar22-slot-equip',{character:'gece',slot:1}));
 await assert.rejects(wardrobe.action(db,a,'avatar22-slot-save',{character:'gece',slot:6,name:'X',selection:{}}));
 await assert.rejects(wardrobe.action(db,a,'avatar22-slot-save',{character:'gece',slot:1,name:' ',selection:{}}));
});

test('saved outfits remain equipable after a preview catalog item is retired',async()=>{
 const db=memoryDb(),id='account-old',ch='gece',look=cosmetics.sample(ch);
 const retired={...look,hair:'retired-preview-hair'};
 await db.query('INSERT INTO test',[id,ch,1,'Eski kombin',JSON.stringify(retired)]);
 const expected=Object.fromEntries(Object.entries(cosmetics.resolve(ch,retired)).map(([k,v])=>[k,v.id]));
 const state=await wardrobe.action(db,id,'avatar22-slot-equip',{character:ch,slot:1});
 assert.deepEqual(state.active,expected);
 assert.deepEqual(state.slots[0].selection,expected);
 await assert.rejects(wardrobe.action(db,id,'avatar22-save',{character:ch,selection:retired}));
});

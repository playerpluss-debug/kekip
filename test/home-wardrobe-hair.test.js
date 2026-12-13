'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {defaults,cleanLook,read,save}=require('../home-wardrobe');
const product='avatar.golge.hair.naturalLayers';
const look=()=>({...defaults(),hair:{style:'naturalLayers',color:'silver'}});
test('approved account hair preserves legacy outfits and checks ownership',()=>{
 assert.deepEqual(cleanLook('golge',defaults(),[]),defaults());
 assert.deepEqual(cleanLook('gece',defaults(),[]),defaults());
 assert.deepEqual(cleanLook('golge',look(),[product]),look());
 assert.throws(()=>cleanLook('golge',look(),[]),e=>e.status===403);
 assert.throws(()=>cleanLook('gece',look(),[product]),e=>e.status===400);
 assert.throws(()=>cleanLook('golge',{...look(),hair:{style:'naturalLayers',color:'invalid'}},[product]),e=>e.status===400);
 const bald={...defaults(),hair:{style:'none',color:'original'}};
 assert.deepEqual(cleanLook('golge',bald,[]),bald);
});
test('account wardrobe persists style and dye alongside existing clothing',async()=>{
 const account={id:'qa-account',username:'qa_player'};
 let saved;
 const db={async query(sql,args){
  assert.equal(args[0],account.id);
  if(sql.includes('SELECT item_id'))return {rows:[{item_id:product}]};
  if(sql.includes('INSERT INTO kekip_home_wardrobe')){saved=JSON.parse(args[2]);return {rows:[]};}
  if(sql.includes('SELECT look'))return {rows:saved?[{look:saved}]:[]};
  throw Error('Unexpected query');
 }};
 const draft=look();draft.colors.top='navy';
 assert.deepEqual((await save(db,account,{username:account.username,character:'golge',look:draft})).look,draft);
 assert.deepEqual((await read(db,account,'golge')).look,draft);
 await assert.rejects(()=>save(db,account,{username:'other',character:'golge',look:draft}),e=>e.status===409);
});

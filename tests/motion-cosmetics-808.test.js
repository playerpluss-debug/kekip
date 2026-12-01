'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const C=require('../public/party-lab/catalog-561'),S=require('../public/party-lab/cosmetic-standard-570'),G=require('../public/party-lab/party-game-650');
const chest=require('../chest-collections.json');
const palette={gold:'#eab308',brown:'#85502e',blue:'#3085d6',green:'#32b66b',purple:'#9254dc',pink:'#e66ba5',red:'#c62b41',grey:'#aab2bf',teal:'#20c4c5',black:'#242329'};
test('all released avatar products have unique motion catalog IDs and a valid mapping',()=>{
 for(const ch of ['gece','golge']){
  const official=require('../'+ch+'-catalog.json'),ids=new Set([...official.items,...chest[ch].items].map(i=>i.id));
  assert.deepEqual(new Set(C.catalog[ch].map(i=>i.id)),ids);
  assert.equal(C.catalog[ch].length,ids.size);
  for(const i of C.catalog[ch])assert.equal(S.readLook(S.snapshot(ch,{[i.slot]:i.id})).selection[i.slot],i.id);
 }
});
test('Golge independent iris layers accept every wardrobe color and reset when changing looks',()=>{
 for(const item of C.catalog.golge.filter(i=>i.patch?.eye567)){
  for(const [color,hex] of Object.entries(palette)){
   const a=G.appearance({character:'golge',items:{av_eye:item.id},eyeColor:color});
   assert.equal(a.look.eyeColor,color);assert.equal(a.unsupported.length,0);
   let tint=null;const binding=S.bind('golge',{resolve(){},apply(){},render(){},setEyeTint(v){tint=v;}});
   binding.apply(a.look);assert.equal(tint,hex);
   binding.apply(S.snapshot('golge',{av_eye:'golge_eyes_original'}));assert.equal(tint,null);
  }
 }
});
test('native eye colors are preserved and chest or mythic palettes are not overwritten',()=>{
 const original=G.appearance({character:'golge',items:{av_eye:'golge_eyes_original'},eyeColor:'blue'});assert.equal(original.look.eyeColor,'blue');assert.equal(original.unsupported.length,0);
 const chestEye=G.appearance({character:'golge',items:{av_eye:'golge_chest_buzul_gozleri'},eyeColor:'pink'});assert.equal(chestEye.look.eyeColor,undefined);assert.equal(chestEye.unsupported.length,0);
 const mythic=G.appearance({character:'golge',setId:'golge_chest_karanlik_hukumdar_set',eyeColor:'pink'});assert.deepEqual(mythic.look.selection,{av_set:'golge_chest_karanlik_hukumdar_set'});assert.equal(mythic.look.eyeColor,undefined);
 assert.equal(S.supportsEyeColor('golge','invalid',{av_eye:'golge_eyes_round'}),false);
});

test('extended palettes map all standard iris colors to native masks or independent eye layers',()=>{
 const colors=['gold','brown','blue','green','purple','pink','red','grey','teal','black'];
 const gece={purple:0,blue:1,green:2,gold:3,brown:4,pink:5,red:6,grey:7,teal:8,black:9};
 for(const ch of ['gece','golge'])for(const item of C.catalog[ch].filter(i=>i.slot==='av_eye'&&i.source==='Mağaza'))for(const color of colors){
  const a=G.appearance({character:ch,items:{av_eye:item.id},eyeColor:color});assert.equal(a.look.eyeColor,color);assert.equal(a.unsupported.length,0);
  let applied=null;const b=S.bind(ch,{resolve(){},apply(_,v){applied=v;},render(){},setEyeTint(){}});b.apply(a.look);
  if(ch==='gece')assert.equal(applied.eyeColors,gece[color]);
  else if(item.id==='golge_eyes_original')assert.equal(applied.eye,'iris_'+color);
  else if(item.id==='golge_eyes_star')assert.equal(applied.eye,'iris_star_'+color);
  else assert.ok(applied.eye567);
 }
});

/* Avatar 22 cosmetic contract. Preview items only; no economy or inventory writes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPCosmetics22=api;})(globalThis,()=>{
 'use strict';
 const slots=Object.freeze(['hair','eye','brow','top','bottom','shoes','hat','glasses','ear','neck','wrist']);
 const items=Object.freeze([
  {id:'g22-hair-test',slot:'hair',character:'gece',color:'#463050',light:'#836494',style:'long'},
  {id:'s22-hair-test',slot:'hair',character:'golge',color:'#342d48',light:'#67577d',style:'short'},
  {id:'22-eye-test',slot:'eye',character:'both',color:'#579a9d'},
  {id:'22-brow-test',slot:'brow',character:'both',color:'#50364c'},
  {id:'22-top-test',slot:'top',character:'both',color:'#7655ac',dark:'#42315f'},
  {id:'22-bottom-test',slot:'bottom',character:'both',color:'#3b4565'},
  {id:'22-shoes-test',slot:'shoes',character:'both',color:'#a79ac0',dark:'#51466b'},
  {id:'22-hat-test',slot:'hat',character:'both',color:'#634380',light:'#a37bd0'},
  {id:'22-glasses-test',slot:'glasses',character:'both',color:'#c6a1e8'},
  {id:'22-ear-test',slot:'ear',character:'both',color:'#e9bd6e'},
  {id:'22-neck-test',slot:'neck',character:'both',color:'#e9bd6e'},
  {id:'22-wrist-test',slot:'wrist',character:'both',color:'#bc94ed'}
 ].map(Object.freeze));
 const byId=new Map(items.map(i=>[i.id,i]));
 function resolve(character,selection={}){
  if(!['gece','golge'].includes(character))throw RangeError('Invalid character');
  const out={};
  for(const slot of slots){
   const item=byId.get(selection?.[slot]);
   if(item&&item.slot===slot&&(item.character===character||item.character==='both'))out[slot]=item;
  }
  return Object.freeze(out);
 }
 function sample(character){return Object.freeze(Object.fromEntries(items.filter(i=>i.character===character||i.character==='both').map(i=>[i.slot,i.id])));}
 function palette(base,look){return {...base,eye:look.eye?.color||base.eye,brow:look.brow?.color||'#654650',suit:look.top?.color||base.suit,suitDark:look.top?.dark||base.suitDark,bottom:look.bottom?.color||base.suitDark,shoe:look.shoes?.color||'#81788c',shoeDark:look.shoes?.dark||'#4d455d'};}
 return Object.freeze({slots,items,resolve,sample,palette});
});

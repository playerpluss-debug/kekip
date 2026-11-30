'use strict';
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./motion-registry'):root.MotionRegistry);if(typeof module==='object'&&module.exports)module.exports=api;else root.LifeWardrobe=api;})(typeof globalThis!=='undefined'?globalThis:this,function(registry){
 const base={gece:{hairStyles:1,hairColors:0,eyeStyles:0,eyeColors:0,browStyles:0,faceMoods:0,topStyles:0,topFit:0,sleeveCuts:0,shirts:0,outerStyles:0,outerColors:0,zipModes:0,bottomStyles:0,bottomFit:0,legCuts:0,shorts:0,shoeStyles:0,shoeColors:0,bagStyles:0,bagColors:0,braceletStyles:0,clothModes:1},golge:{hair:'short',top:false,bottom:false,shoe:false,eye:false,brow:false,pin:false}};
 // Deliberately approximate motion equivalents, not identical shop artwork.
 const maps={gece:{
  av_hair:{gece_hair_bob:{hairStyles:1},gece_hair_wave:{hairStyles:2},gece_hair_short:{hairStyles:1}},
  av_eye:{gece_eye_original:{eyeStyles:0},gece_eye_star:{eyeStyles:1}},
  av_brow:{gece_brow_original:{browStyles:0},gece_brow_thin:{browStyles:1},gece_brow_thick:{browStyles:2}},
  av_expression:{gece_mouth_original:{faceMoods:0},gece_mouth_happy:{faceMoods:1}},
  av_bottom:{gece_bottom_sport:{bottomStyles:1},gece_bottom_cargo:{bottomStyles:2,shorts:2}},
  av_shoes:{gece_shoe_classic:{shoeStyles:0},gece_shoe_boots:{shoeStyles:2}},
  av_wrist:{gece_wrist_studs:{braceletStyles:1},gece_wrist_cuff:{braceletStyles:2}}
 },golge:{
  av_hair:{golge_hair_short:{hair:'short'},golge_retro_hair_curtain:{hair:'curtain'}},
  av_eye:{golge_eyes_original:{eye:false}},av_brow:{golge_eyebrows_original:{brow:false}},
  av_expression:{golge_expression_original:{}},av_top:{golge_top_default:{top:false}},
  av_bottom:{golge_bottom_default:{bottom:false}},av_shoes:{golge_shoes_default:{shoe:false}}
 }};
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const colorMap={gece:{hairColor:{original:0,brown:1},eyeColor:{purple:0,blue:1,green:2,gold:3}},golge:{hairColor:{original:null},eyeColor:{gold:null}}};
 function project(appearance,packs={version:1,packs:[]}){
  const character=appearance?.character;if(!own(base,character))throw Error('Kayıtlı karakter bulunamadı.');
  const look={...base[character]},items=[],unsupported=[];const set=appearance.setId;
  if(set){unsupported.push({slot:'set',id:String(set),reason:'Mitik setin hareketli çizimi yok.'});}
  if(!set)for(const [slot,id] of Object.entries(appearance.items||{})){
   if(typeof id!=='string'||!id)continue;const table=own(maps[character],slot)?maps[character][slot]:null;
   const supported=!!table&&own(table,id);items.push({slot,id,supported});
   if(supported)Object.assign(look,table[id]);else unsupported.push({slot,id,reason:'Hareketli karşılığı yok.'});
  }
  if(!set)for(const [field,key] of Object.entries({hairColor:'hairColors',eyeColor:'eyeColors'})){
   const value=appearance[field];if(typeof value!=='string')continue;const table=colorMap[character][field];
   if(own(table,value)){if(table[value]!==null)look[key]=table[value];}else unsupported.push({slot:field,id:value,reason:'Hareketli renk karşılığı yok.'});
  }
  const motionPack=registry.match(appearance,packs);if(motionPack)look.motionPack=motionPack;return {character,look,items,unsupported,motionPack};
 }
 return {project};
});

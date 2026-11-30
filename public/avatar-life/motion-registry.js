'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MotionRegistry=api;})(globalThis,function(){
 const dirs=['front','back','left','right'];
 const clips=[...['idle','walk','run'].flatMap(m=>dirs.map(d=>m+'-'+d)),...['dance','clap','cheer','sad','surprise','jump']];
 const slots=['av_hair','av_eye','av_brow','av_expression','av_top','av_bottom','av_shoes','av_ear','av_wrist','av_glasses','av_neck'];
 const required=slots.slice(0,7),id=/^[a-z][a-z0-9_-]{2,29}$/,product=/^[a-z][a-z0-9_-]{1,99}$/;
 function signature(a){if(!a||!['gece','golge'].includes(a.character))throw Error('Geçersiz karakter.');const c=a.character;
  if(a.setId!=null){if(typeof a.setId!=='string'||!product.test(a.setId))throw Error('Geçersiz set.');return JSON.stringify([c,'set',a.setId]);}
  if(!a.items||typeof a.items!=='object'||Array.isArray(a.items)||typeof a.hairColor!=='string'||!product.test(a.hairColor)||typeof a.eyeColor!=='string'||!product.test(a.eyeColor)||typeof a.expressionBrows!=='boolean')throw Error('Kombin alanları eksik.');
  if(Object.keys(a.items).some(k=>!slots.includes(k)))throw Error('Bilinmeyen kategori.');
  const v=slots.map(k=>{const s=a.items[k]??null;if(s===null&&!required.includes(k))return null;if(typeof s!=='string'||!product.test(s)||!s.startsWith(c+'_'))throw Error('Geçersiz ürün: '+k);return s;});
  if(c==='gece'&&(v[9]||v[10]))throw Error('Gece için geçersiz kategori.');return JSON.stringify([c,...v,a.hairColor,a.eyeColor,a.expressionBrows]);
 }
 function validate(r){if(!r||r.version!==1||!Array.isArray(r.packs)||r.packs.length>100)throw Error('Paket listesi geçersiz.');const ids=new Set(),keys=new Set();return r.packs.map(p=>{if(!p||typeof p.id!=='string'||!id.test(p.id)||ids.has(p.id))throw Error('Paket kimliği geçersiz veya tekrarlı.');const key=signature(p.appearance);if(keys.has(key))throw Error('Aynı kombin iki kez tanımlanmış.');ids.add(p.id);keys.add(key);return {id:p.id,appearance:p.appearance,key};});}
 function match(a,r){let key;try{key=signature(a);}catch{return null;}return validate(r).find(p=>p.key===key)?.id||null;}
 return {clips,slots,signature,validate,match,width:320,height:270,cols:4,rows:18};
});

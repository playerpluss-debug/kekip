'use strict';
(function(root,factory){const c=typeof module==='object'&&module.exports?require('./catalog-561.js'):root.Catalog561;const api=factory(c);if(typeof module==='object'&&module.exports)module.exports=api;else root.CosmeticStandard570=api;})(globalThis,C=>{
 const SCHEMA='kekip.cosmetic-pack/1',LOOK='kekip.avatar-look/1';
 const directions=Object.freeze(['front','right','back','left']),motions=Object.freeze(['idle','walk','run']),poses=Object.freeze(['stand','sit','desk','rest']);
 const geceEyeColors=Object.freeze({purple:0,blue:1,green:2,gold:3,brown:4,pink:5,red:6,grey:7,teal:8,black:9});
 const extraGeceHairColors=Object.freeze([
  Object.freeze(["black","Siyah","#24242a"]),
  Object.freeze(["hazel","Kumral","#a17b52"]),
  Object.freeze(["blonde","Sarışın","#dfbf77"]),
  Object.freeze(["red","Kızıl","#a63c29"]),
  Object.freeze(["burgundy","Bordo","#72233e"]),
  Object.freeze(["pink","Pembe","#df86b1"]),
  Object.freeze(["blue","Mavi","#4169b5"]),
  Object.freeze(["teal","Turkuaz","#399b9c"])
 ]);
 const extraGeceHairStart=5;
 const geceHairColors=Object.freeze({purple:0,brown:1,platinum:2,...Object.fromEntries(extraGeceHairColors.map(([key],i)=>[key,extraGeceHairStart+i]))});
 const golgeEyeColors=Object.freeze({gold:'#eab308',brown:'#85502e',blue:'#3085d6',green:'#32b66b',purple:'#9254dc',pink:'#e66ba5',red:'#c62b41',grey:'#aab2bf',teal:'#20c4c5',black:'#242329'});
 function supportsEyeColor(ch,color,selection){if(typeof color!=='string')return false;if(ch==='gece')return own(geceEyeColors,color);return ch==='golge'&&own(golgeEyeColors,color)&&C.catalog.golge.some(i=>i.id===selection?.av_eye&&i.slot==='av_eye'&&i.status==='approx'&&!i.id.includes('_chest_')&&!i.id.includes('_retro_')&&(!!i.patch?.eye567||i.id==='golge_eyes_original'||i.id==='golge_eyes_star'));}
 const golgeHairColors=Object.freeze({black:'#242329',brown:'#493021',lightbrown:'#98704b',blonde:'#d5b46c',platinum:'#e6e3dc',silver:'#a9aab6',red:'#a3382b',burgundy:'#722541',blue:'#355eaa',teal:'#328c90',pink:'#cc6eaa'});
 function supportsHairColor(ch,color,selection){
  if(typeof color!=='string')return false;
  if(ch==='gece')return own(geceHairColors,color);
  if(ch!=='golge'||!own(golgeHairColors,color))return false;
  return C.catalog.golge.some(item=>item.id===selection?.av_hair&&item.slot==='av_hair'&&item.status==='approx'&&(Boolean(item.patch?.hair567)||['golge_hair_original','golge_hair_short'].includes(item.id)));
 }
 const customizable=id=>typeof id==='string'&&!/^(?:gece|golge)_(?:chest|retro)_/.test(id);
 const order=Object.freeze(['av_hair','av_eye','av_brow','av_expression','av_top','av_bottom','av_shoes','av_glasses','av_ear','av_neck','av_wrist','av_set']);
 const slots={gece:{av_hair:['hairStyles','hairColors'],av_eye:['eyeStyles','eyeColors'],av_brow:['browStyles'],av_expression:['faceMoods'],av_top:['topStyles','topFit','sleeveCuts','shirts','outerStyles','outerColors','zipModes'],av_bottom:['bottomStyles','bottomFit','legCuts','shorts'],av_shoes:['shoeStyles','shoeColors'],av_ear:['ear566'],av_wrist:['braceletStyles']},golge:{av_hair:['hair','hair567'],av_eye:['eye','eye567'],av_brow:['brow','brow567'],av_expression:['expression567'],av_top:['top'],av_bottom:['bottom'],av_shoes:['shoe'],av_glasses:['glasses566'],av_ear:['ear566'],av_neck:['neck566'],av_wrist:['wristStyle']}};
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
 const check=(ok,msg)=>{if(!ok)throw new Error(msg);};
 const domains={};for(const [ch,rows] of Object.entries(C.catalog)){domains[ch]={};for(const item of rows)for(const [key,value] of Object.entries(item.patch||{}))(domains[ch][key]??=new Set()).add(value);}
 const character=ch=>{check(own(slots,ch),'Geçersiz karakter');return ch;};
 function validateItem(ch,item){character(ch);check(record(item),'Ürün nesnesi geçersiz');check(typeof item.id==='string'&&new RegExp('^'+ch+'_[a-z0-9_]{1,80}$').test(item.id),'Ürün kimliği geçersiz');check(typeof item.name==='string'&&item.name.trim().length>0&&item.name.length<=100,'Ürün adı geçersiz');check(order.includes(item.slot),'Kategori geçersiz');const fields=item.slot==='av_set'?Object.values(slots[ch]).flat():slots[ch][item.slot];check(fields,'Karakter için kategori desteklenmiyor');check(record(item.patch)&&Object.keys(item.patch).length>0,'Katman eşleştirmesi eksik');for(const [k,v] of Object.entries(item.patch)){check(fields.includes(k),'Kategori dışı alan: '+k);check(own(domains[ch],k)&&domains[ch][k].has(v),'Mevcut adaptörde kayıtlı olmayan değer: '+k);}
 check(item.slot!=='av_set'||(item.completeSet===true&&item.rarity==='mythic'),'Mitik set tek parça ve mythic olmalı');check(item.slot==='av_set'||(!item.completeSet&&item.rarity!=='mythic'),'Mitik ürün set olmalı');check(item.rarity==null||['rare','epic','legendary','mythic'].includes(item.rarity),'Nadirlik geçersiz');check(item.source==null||['Mağaza','Sandık','Neon Arcade','Test koleksiyonu'].includes(item.source),'Kaynak geçersiz');if(item.slot==='av_set'){for(const slot of ['av_hair','av_eye','av_top','av_bottom','av_shoes'])check(slots[ch][slot].some(k=>own(item.patch,k)),'Tam set için eksik kategori: '+slot);}
 return {id:item.id,name:item.name.trim(),slot:item.slot,source:item.source||'Test koleksiyonu',rarity:item.rarity||null,status:'approx',patch:{...item.patch},note:'5.7 · Yerel koleksiyon; mevcut hareketli kalıpların yeniden kullanımı. Özgün çizim doğrulanmadı.',version:'5.7',newCandidate:true,completeSet:item.slot==='av_set'};
 }
 function register(pack){check(record(pack)&&pack.schema===SCHEMA,'Koleksiyon şeması geçersiz');const ch=character(pack.character);check(Array.isArray(pack.items)&&pack.items.length>0&&pack.items.length<=100,'1–100 ürün gerekli');const seen=new Set(C.catalog[ch].map(x=>x.id));const normalized=pack.items.map(item=>{const n=validateItem(ch,item);check(!seen.has(n.id),'Tekrarlanan kimlik: '+n.id);seen.add(n.id);return n;});C.catalog[ch].push(...normalized);return normalized.map(x=>x.id);}
 function resolve(ch,selection){character(ch);check(record(selection),'Kombin nesnesi geçersiz');const keys=Object.keys(selection);check(keys.every(k=>order.includes(k)),'Bilinmeyen kombin kategorisi');check(!own(selection,'av_set')||keys.length===1,'Mitik set başka ürünle birleştirilemez');const normalized={},patch={};for(const slot of order){if(!own(selection,slot))continue;const id=selection[slot];const item=C.catalog[ch].find(i=>i.id===id&&i.slot===slot&&i.status==='approx');check(item,'Geçersiz ürün: '+String(id));normalized[slot]=id;Object.assign(patch,item.patch);}return {selection:normalized,patch,overlays:Object.fromEntries(Object.entries(patch).filter(([k])=>k.endsWith('566'))),native:Object.fromEntries(Object.entries(patch).filter(([k])=>!k.endsWith('566')))};}
 function snapshot(ch,selection,eyeColor,hairColor){
  const look={schema:LOOK,character:ch,selection:resolve(ch,selection).selection};
  if(eyeColor!==undefined){check(supportsEyeColor(ch,eyeColor,selection)&&own(selection,'av_eye')&&customizable(selection.av_eye),'Göz rengi bu kombinle kullanılamaz');look.eyeColor=eyeColor;}
  if(hairColor!==undefined){check(supportsHairColor(ch,hairColor,selection)&&own(selection,'av_hair')&&customizable(selection.av_hair),'Saç rengi bu kombinle kullanılamaz');look.hairColor=hairColor;}
  return look;
 }
 function readLook(data){check(record(data)&&data.schema===LOOK,'Kombin şeması geçersiz');return snapshot(data.character,data.selection,data.eyeColor,data.hairColor);}
 function support(ch){character(ch);return {directions:[...directions],motions:[...motions],poses:{stand:'existing',sit:'approximate',desk:'approximate',rest:'approximate'},emotes:{clap:'front-only'},quality:'approximate',notes:'Gece yan oturuşu mevcut kare; diğer pozlar ve bağlantılar yaklaşık. Görsel test gerekli.'};}
 function frameState(input){check(record(input),'Kare durumu geçersiz');check(directions.includes(input.dir)&&motions.includes(input.mode)&&poses.includes(input.pose),'Yön, hareket veya poz geçersiz');for(const key of ['phase','age','emoteAge'])check(typeof input[key]==='number'&&Number.isFinite(input[key])&&input[key]>=0,'Geçersiz zaman: '+key);check(input.phase<=1,'Faz 0–1 olmalı');check(input.emote===null||input.emote==='clap','Emote geçersiz');return {dir:input.dir,mode:input.pose==='stand'&&input.emote===null?input.mode:'idle',pose:input.pose,phase:input.pose==='stand'?input.phase:0,age:input.age,emote:input.pose==='stand'&&input.dir==='front'?input.emote:null,emoteAge:input.emoteAge};}
 function bind(ch,adapter){character(ch);check(adapter&&typeof adapter.resolve==='function'&&typeof adapter.apply==='function'&&typeof adapter.render==='function','Adaptör geçersiz');let current=null;return {apply(look){const data=readLook(look);check(data.character===ch,'Karakter uyuşmuyor');const r=resolve(ch,data.selection);if(ch==='gece'&&data.eyeColor!==undefined){r.native.eyeColors=geceEyeColors[data.eyeColor];r.patch.eyeColors=r.native.eyeColors;}if(ch==='gece'&&data.hairColor!==undefined){r.native.hairColors=geceHairColors[data.hairColor];r.patch.hairColors=r.native.hairColors;}if(ch==='golge'&&data.eyeColor!==undefined&&!r.native.eye567){r.native.eye=(r.native.eye==='star'?'iris_star_':'iris_')+data.eyeColor;r.patch.eye=r.native.eye;}adapter.resolve({},r.native);adapter.apply({},r.native);if(ch==='golge'){adapter.setHairTint?.(data.hairColor===undefined?null:golgeHairColors[data.hairColor]);adapter.setEyeTint?.(data.eyeColor===undefined?null:golgeEyeColors[data.eyeColor]);}current=data;return {...r,selection:{...r.selection}};},render(input){check(current,'Önce kombin uygula');const state=frameState(input);check(state.pose==='stand','Etkileşim pozları için ayrı sahne adaptörü gerekir');return adapter.render(state);},snapshot(){return current?snapshot(ch,current.selection,current.eyeColor,current.hairColor):null;},support:()=>support(ch)};}
 return Object.freeze({SCHEMA,LOOK,directions,motions,poses,order,register,resolve,snapshot,readLook,supportsEyeColor,supportsHairColor,extraGeceHairColors,extraGeceHairStart,support,frameState,bind});
});

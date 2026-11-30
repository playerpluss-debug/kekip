'use strict';
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./kozmetik-core.js'):root.KozmetikCore);if(typeof module==='object'&&module.exports)module.exports=api;else root.HeadCore=api;})(globalThis,K=>{
 const schemas={gece:[['hairStyles','Saç modeli'],['hairColors','Saç rengi'],['eyeStyles','Göz modeli'],['eyeColors','Göz rengi'],['browStyles','Kaş modeli'],['faceMoods','Yüz ifadesi']],golge:[['hair','Saç modeli'],['eye','Göz rengi'],['brow','Kaş tonu'],['hair567','Yeni saç modeli'],['eye567','Göz biçimi'],['brow567','Kaş biçimi'],['expression567','Yüz ifadesi']]};
 const accessories={gece:[['bagStyles','Çanta modeli'],['bagColors','Çanta rengi'],['braceletStyles','Bileklik modeli']],golge:[['pin','Yaka rozeti'],['wristStyle','Bilek aksesuarı']]};
 const clothing={gece:[['topStyles','Üst model'],['topFit','Üst kalıp'],['sleeveCuts','Kol boyu'],['shirts','Üst renk'],['outerStyles','Dış giyim'],['outerColors','Dış renk'],['zipModes','Fermuar'],['bottomStyles','Alt model'],['bottomFit','Alt kalıp'],['legCuts','Paça modeli'],['shorts','Alt renk'],['shoeStyles','Ayakkabı modeli'],['shoeColors','Ayakkabı rengi']],golge:[['top','Üst model / renk'],['bottom','Alt model / renk'],['shoe','Ayakkabı model / renk']]};
 const layers={gece:{face:['eyeStyles','eyeColors','browStyles','faceMoods'],hair:['hairStyles','hairColors']},golge:{face:['eye','brow','eye567','brow567','expression567'],hair:['hair','hair567']}};
 function commitLook664(adapter,next,previous){
 try{if(!adapter.restore(next))throw Error('Kombin uygulanamadı');}
 catch(error){if(previous){try{if(!adapter.restore(previous))throw Error('Geri yükleme başarısız');}catch{throw Error('Kombin geri yüklenemedi; karakteri yeniden yükle.');}}throw error;}
 return next;
}
 function bind(ch,adapter){if(!schemas[ch])throw Error('Karakter geçersiz');const options=Object.fromEntries(adapter.options().map(x=>[x.id,x.values]));const fields=[...schemas[ch],...clothing[ch],...accessories[ch]].map(([id,label])=>({id,label,values:options[id]}));if(fields.some(f=>!f.values?.length))throw Error('Yüz seçeneği eksik');let key='',current=null,applied=null;
  function resolve(body={},head={}){const look=K.resolve(ch,body);for(const [id,v] of Object.entries(head)){if(!fields.some(f=>f.id===id)||!options[id].some(x=>x.value===v))throw Error('Geçersiz baş katmanı: '+id);look[id]=v;}return look;}
  function restore(look){const next=JSON.stringify(look);if(next!==key){try{commitLook664(adapter,look,applied);key=next;applied={...look};}catch(e){key='';applied=null;throw e;}}return look;}
  function apply(body,head){const next=resolve(body,head);restore(next);current=next;return {...current};}
  function render(s){if(!current)throw Error('Kombin seçilmedi');restore(current);return adapter.render(s);}
  // A reversible, per-pixel replacement layer. Includes erased pixels (alpha=0).
  // The native adapter remains the normal animation renderer. This is an inspection
  // contract, not a claim that precomposed source sprites are independent artwork.
  function capture(look,s){restore(look);const c=adapter.render(s);if(!c)throw Error('Kare hazır değil');return c.getContext('2d').getImageData(0,0,c.width,c.height);}
  function delta(from,to){let n=0;const changed=[];for(let i=0;i<to.data.length;i+=4){if(from.data[i]!==to.data[i]||from.data[i+1]!==to.data[i+1]||from.data[i+2]!==to.data[i+2]||from.data[i+3]!==to.data[i+3]){changed.push(i/4);n++;}}const pixels=new Uint32Array(changed),rgba=new Uint8ClampedArray(n*4);for(let j=0;j<n;j++)rgba.set(to.data.subarray(pixels[j]*4,pixels[j]*4+4),j*4);return {pixels,rgba,count:n};}
  function inspect(s){if(!current)throw Error('Kombin seçilmedi');const fixed={...s,emote:null,emoteAge:0};const look={...current};const bald={...look};const defaults=K.resolve(ch);for(const id of [...layers[ch].face,...layers[ch].hair])bald[id]=defaults[id];if(ch==='gece')bald.hairStyles=0;else {bald.hair='none';bald.hair567=false;}
   const face={...bald};for(const id of layers[ch].face)face[id]=look[id];
   try{const base=capture(bald,fixed),f=capture(face,fixed),full=capture(look,fixed),faceLayer=delta(base,f),hairLayer=delta(f,full);const rebuilt=new Uint8ClampedArray(base.data);for(const p of [faceLayer,hairLayer])for(let i=0;i<p.count;i++)rebuilt.set(p.rgba.subarray(i*4,i*4+4),p.pixels[i]*4);const exact=rebuilt.every((x,i)=>x===full.data[i]);return {base,face:f,full,faceLayer,hairLayer,exact};}finally{restore(current);}}
  function inspectClothes(s){if(!current)throw Error('Kombin seçilmedi');const fixed={...s,emote:null,emoteAge:0},look={...current},baseLook={...look},defaults=K.resolve(ch);for(const [id] of clothing[ch])baseLook[id]=defaults[id];const groups=ch==='gece'?[clothing[ch].slice(0,7),clothing[ch].slice(7,11),clothing[ch].slice(11)]:clothing[ch].map(x=>[x]);try{const base=capture(baseLook,fixed),temp={...baseLook},patches=[];let prev=base;for(const group of groups){for(const [id] of group)temp[id]=look[id];const next=capture(temp,fixed);patches.push(delta(prev,next));prev=next;}const full=capture(look,fixed),rebuilt=new Uint8ClampedArray(base.data);for(const p of patches)for(let i=0;i<p.count;i++)rebuilt.set(p.rgba.subarray(i*4,i*4+4),p.pixels[i]*4);return {base,full,patches,exact:rebuilt.every((x,i)=>x===full.data[i])};}finally{restore(current);}}
  return {fields,apply,render,inspect,inspectClothes,clothingIds:clothing[ch].map(x=>x[0]),accessoryIds:accessories[ch].map(x=>x[0]),duration:n=>adapter.duration(n),resolve};
 }
 return {bind,schemas,layers};
});

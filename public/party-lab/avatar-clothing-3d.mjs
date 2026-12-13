// First 3D wardrobe release: reversible recoloring of original skinned clothing.
// No skeleton, geometry, skin weights, animation, face or hair mutations.
export const CLOTHING_COLORS=Object.freeze({
 original:{label:'Orijinal',hex:null},ivory:{label:'Kırık beyaz',hex:'#e9e4dc'},black:{label:'Gece siyahı',hex:'#24232c'},lavender:{label:'Lavanta',hex:'#ae97d8'},plum:{label:'Mürdüm',hex:'#654578'},sage:{label:'Adaçayı',hex:'#779686'},navy:{label:'Lacivert',hex:'#344a6c'},rose:{label:'Gül kurusu',hex:'#bd788b'},sand:{label:'Kum',hex:'#bca389'},denim:{label:'Denim mavisi',hex:'#537da8'}
});
export const CLOTHING_SLOTS=Object.freeze({top:'Üst',bottom:'Alt',shoes:'Ayakkabı'});
const PROFILES={gece:{top:['Top_continuous_sleeves'],bottom:['Pants_continuous_hips_legs'],shoes:['Shoe_L','Shoe_R']},golge:{top:['Base_tee'],bottom:['Base_shorts'],shoes:['L_shoe','R_shoe']}};
const defaults=()=>({top:'original',bottom:'original',shoes:'original'});
 // Free color combinations; not premium items or ownership grants.
 export const BASE_CLOTHING_PRESETS=Object.freeze({
  gece:Object.freeze([
   Object.freeze({id:'lavender',label:'Lavanta',colors:Object.freeze({top:'lavender',bottom:'plum',shoes:'ivory'})}),
   Object.freeze({id:'rose',label:'Gül & Kum',colors:Object.freeze({top:'rose',bottom:'sand',shoes:'ivory'})}),
   Object.freeze({id:'night',label:'Gece Mavisi',colors:Object.freeze({top:'navy',bottom:'black',shoes:'denim'})})
  ]),
  golge:Object.freeze([
   Object.freeze({id:'urban',label:'Şehir',colors:Object.freeze({top:'black',bottom:'denim',shoes:'ivory'})}),
   Object.freeze({id:'forest',label:'Adaçayı',colors:Object.freeze({top:'sage',bottom:'sand',shoes:'black'})}),
   Object.freeze({id:'midnight',label:'Gece',colors:Object.freeze({top:'plum',bottom:'black',shoes:'navy'})})
  ])
 });
 export function applyBaseClothingPreset(control,ch,id){
  const preset=BASE_CLOTHING_PRESETS[ch]?.find(p=>p.id===id);
  if(!preset)throw Error('Geçersiz hazır kombin.');
  const slots=control.available(),before=control.look;
  if(!Object.keys(CLOTHING_SLOTS).every(slot=>slots.includes(slot)))throw Error('Kombin için üç temel parça gerekli.');
  try{for(const slot of slots)control.set(slot,preset.colors[slot]);}
  catch(error){for(const slot of slots)try{control.set(slot,before[slot]);}catch{}throw error;}
  return control.look;
 }

const valid=(ch,look)=>['gece','golge'].includes(ch)&&look&&Object.keys(CLOTHING_SLOTS).every(k=>typeof look[k]==='string'&&Object.hasOwn(CLOTHING_COLORS,look[k]));
const KEY='kekip.city.clothing.v1';
export function readClothing(ch,storage){
 try{const look=JSON.parse((storage??globalThis.localStorage).getItem(KEY)||'{}')?.[ch];return valid(ch,look)?Object.fromEntries(Object.keys(CLOTHING_SLOTS).map(k=>[k,look[k]])):defaults();}catch{return defaults();}
}
export function saveClothing(ch,look,storage){
 if(!valid(ch,look))throw Error('Geçersiz kıyafet seçimi.');
 const target=storage??globalThis.localStorage,all={gece:readClothing('gece',target),golge:readClothing('golge',target)};
 all[ch]=Object.fromEntries(Object.keys(CLOTHING_SLOTS).map(k=>[k,look[k]]));target.setItem(KEY,JSON.stringify(all));return {...all[ch]};
}
function referenceGray(mesh){
 const a=mesh.geometry?.getAttribute('color');if(!a||!a.count||a.itemSize<3)return 1;
 let total=0,n=0;
 const stride=Math.max(1,Math.floor(a.count/4096));
 for(let i=0;i<a.count;i+=stride){const v=.2126*a.getX(i)+.7152*a.getY(i)+.0722*a.getZ(i);if(Number.isFinite(v)){total+=v;n++;}}
 return Math.max(.06,n?total/n:1);
}
export function bindClothing(model,ch){
 if(!Object.hasOwn(PROFILES,ch)||!model?.getObjectByName)throw Error('Karakter modeli bulunamadı.');
 const groups={},owned=new Set();let current=defaults(),disposed=false;
 for(const [slot,names] of Object.entries(PROFILES[ch])){
  const list=[],seen=new Set();
  for(const name of names){
   const root=model.getObjectByName(name);if(!root)continue;
   root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||seen.has(mesh)||!mesh.geometry?.getAttribute('skinIndex')||!mesh.geometry?.getAttribute('skinWeight'))return;
    const materials=[].concat(mesh.material??[]);
    const eligible=materials.map(m=>!!m?.color&&typeof m.clone==='function'&&!/skin|rubber sole/i.test(m.name??'')&&(slot!=='shoes'||(ch==='gece'&&/^Shoe_[LR]$/.test(mesh.name))||/dark base shoes/i.test(m.name??'')));
    if(!eligible.some(Boolean))return;seen.add(mesh);list.push({mesh,original:mesh.material,materials,eligible,gray:referenceGray(mesh)});
   });
  }
  groups[slot]=list;
 }
 function set(slot,id){
  if(disposed||!Object.hasOwn(groups,slot)||!Object.hasOwn(CLOTHING_COLORS,id))throw Error('Geçersiz kıyafet seçimi.');
  if(id===current[slot])return;
  if(!groups[slot].length)throw Error('Bu parça henüz desteklenmiyor.');
  const made=[],plans=[];
  try{
   for(const b of groups[slot]){
    const next=id==='original'?b.original:b.materials.map((m,i)=>{
     if(!b.eligible[i])return m;
     const copy=m.clone();made.push(copy);copy.color.set(CLOTHING_COLORS[id].hex);
     copy.userData={...copy.userData,kekipClothingColor:true};
     const hook=m.onBeforeCompile,key=m.customProgramCacheKey.call(m);
     if(copy.vertexColors&&b.mesh.geometry.getAttribute('color')){
      const gray=b.gray.toFixed(6);
      copy.onBeforeCompile=function(shader,renderer){
       hook?.call(this,shader,renderer);
       shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#if defined( USE_COLOR_ALPHA )
 diffuseColor.a *= vColor.a;
 diffuseColor.rgb *= clamp(dot(vColor.rgb,vec3(0.2126,0.7152,0.0722)) / ${gray},0.45,1.4);
 #elif defined( USE_COLOR )
 diffuseColor.rgb *= clamp(dot(vColor.rgb,vec3(0.2126,0.7152,0.0722)) / ${gray},0.45,1.4);
 #endif`);
      };
      copy.customProgramCacheKey=()=>key+'|kekip-clothing-gray-'+gray;
     }else{copy.onBeforeCompile=hook;copy.customProgramCacheKey=()=>key;}
     copy.needsUpdate=true;return copy;
    });
    plans.push({b,next:Array.isArray(b.original)||id==='original'?next:next[0]});
   }
  }catch(error){for(const m of made)m.dispose();throw error;}
  for(const {b,next} of plans){for(const m of [].concat(b.mesh.material??[]))if(owned.delete(m))m.dispose();b.mesh.material=next;}
  for(const m of made)owned.add(m);current[slot]=id;
 }
 return Object.freeze({set,available:()=>Object.keys(groups).filter(k=>groups[k].length),get look(){return {...current};},dispose(){
  if(disposed)return;for(const slot of Object.keys(groups))for(const b of groups[slot])b.mesh.material=b.original;
  for(const m of owned)m.dispose();owned.clear();disposed=true;
 }});
}
export function mountCityClothing(actor,ch,look=readClothing(ch)){
 if(!valid(ch,look)||!actor?.model||Object.values(look).every(id=>id==='original'))return null;
 const ctrl=bindClothing(actor.model,ch);
 try{for(const slot of ctrl.available())ctrl.set(slot,look[slot]);return ctrl;}catch(error){ctrl.dispose();throw error;}
}

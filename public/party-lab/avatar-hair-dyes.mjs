// Shared hair dye palette. Original bypasses dye, including baked colors.
// The shader changes only hair albedo, keeping alpha, UV, normals and lighting.
export const HAIR_DYES=Object.freeze(Object.fromEntries([["original","Orijinal","#76506b"],["black","Siyah","#242129"],["espresso","Koyu kahve","#493024"],["chestnut","Kestane","#895439"],["copper","Bakır","#ba6840"],["honey","Bal sarısı","#c8a16a"],["blonde","Açık sarı","#e1c990"],["silver","Gümüş","#c5c5d1"],["plum","Mor","#8857a8"],["pink","Pudra pembe","#d58fab"],["blue","Gece mavisi","#526b9e"]].map(([id,label,hex])=>[id,Object.freeze({label,hex})])));
export function hairDyeReference(material,geometry,authored=false){
 const base=material.color||{r:1,g:1,b:1};
 const attr=material.vertexColors?geometry?.getAttribute('color'):null;
 const samples=[];
 if(attr?.count){
  const step=Math.max(1,Math.floor(attr.count/256));
  for(let i=0;i<attr.count;i+=step) samples.push(.2126*base.r*attr.getX(i)+.7152*base.g*attr.getY(i)+.0722*base.b*attr.getZ(i));
 }else samples.push(.2126*base.r+.7152*base.g+.0722*base.b);
 samples.sort((a,b)=>a-b);
 return Math.max(.035,samples[Math.floor(samples.length/2)]*(material.map?(authored?.85:.7):1));
}
export function attachHairDye(T,group,{authored=false}={}){
 const entries=new Map();
 group?.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of [].concat(o.material||[])){
   if(!m?.isMeshStandardMaterial||entries.has(m))continue;
   const uniform={hairDyeEnabled:{value:0},hairDyeTarget:{value:new T.Color(1,1,1)},hairDyeReference:{value:hairDyeReference(m,o.geometry,authored)}};
   const before=m.onBeforeCompile,baseKey=m.customProgramCacheKey();
   m.onBeforeCompile=function(shader,renderer){
    before?.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniform);
    shader.fragmentShader='uniform float hairDyeEnabled;\nuniform vec3 hairDyeTarget;\nuniform float hairDyeReference;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(hairDyeEnabled > 0.5){
  float hairLuma=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
  float hairShade=clamp(hairLuma/max(hairDyeReference,0.001),0.22,1.75);
  diffuseColor.rgb=clamp(hairDyeTarget*hairShade,0.0,1.0);
 }`);
   };
   m.customProgramCacheKey=()=>baseKey+'|kekip-hair-dye-v1';
   m.needsUpdate=true;entries.set(m,uniform);
  }
 });
 return Object.freeze({set(id){
  if(!Object.hasOwn(HAIR_DYES,id))throw Error('Geçersiz saç rengi.');
  for(const u of entries.values()){
   u.hairDyeEnabled.value=id==='original'?0:1;
   if(id!=='original')u.hairDyeTarget.value.set(HAIR_DYES[id].hex);
  }
 },get materialCount(){return entries.size;}});
}

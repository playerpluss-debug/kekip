// Bind-space body regions. Keep the production skeleton, joint weights and
// animation tracks. A full-coverage garment replaces its region entirely.
// Partial cuts share one continuous surface across the cuff (no depth bias).
import {resolvePremiumGarment} from './avatar-premium-garment-resolver.mjs?v=1';
const regions={
 gece:{top:['Top_continuous_sleeves'],bottom:['Pants_continuous_hips_legs'],arms:['Arm_hand_L','Arm_hand_R'],shoes:['Shoe_L','Shoe_R']},
 golge:{top:['Base_tee'],bottom:['Base_shorts'],arms:['L_arm','R_arm'],legs:['L_lower_leg','R_lower_leg'],shoes:['L_shoe','R_shoe']}
};
const smooth=(a,b,t)=>{const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x)};
export function bodyLayers(T,model,ch){
 const restore=[],underwear=neutralCuts(ch);
 function replace(name,kind,cut){
  const mesh=resolvePremiumGarment(model,name),original=mesh.geometry,material=mesh.material;
  const g=original.clone(),p=g.attributes.position,n=g.attributes.normal;
  const cloth=new T.MeshStandardMaterial({roughness:.87,side:T.DoubleSide});
  restore.push(()=>{mesh.geometry=original;mesh.material=material;g.dispose();cloth.dispose()});
  const gece=ch==='gece',skin=gece?new T.Color(.82,.56,.49):new T.Color(0xf8c3a9);
  // Positive distance means fabric. Negative values reveal the fitted body.
  const field=new Float32Array(p.count),base=new Float32Array(p.count),bind=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   bind.set([x,y,z],3*i);
   const d=cut.mask(x,y,z),cover=smooth(-.007,.005,d);
   field[i]=d;
   base[i]=underwear[kind]?.mask(x,y,z)??-1;
   const fold=.0022*Math.sin(112*y+14*x+9*z)*Math.cos(37*y-11*z);
   let dx=0,dz=0;
   if(kind==='bottom'){
    const mid=(gece?.071:.089)*smooth(.48,.34,y/(gece?1:1.19))*Math.max(-1,Math.min(1,x/.022));
    const knee=gece?1:smooth(.317,.36,y);
    const fit=(gece?.13:.19)*(1-cover)*knee;
    dx=(mid-x)*fit;dz=-z*fit;
   }else if(kind==='top'){
    const fit=(1-cover)*.085*smooth(.57,.66,y/(gece?1:1.19));
    dx=-x*fit;dz=-z*fit;
   }
   const puff=cover*((cut.ease?.(x,y,z)??0)+(cut.folds?fold:0));
   p.setXYZ(i,x+dx+n.getX(i)*puff,y+n.getY(i)*puff*.25,z+dz+n.getZ(i)*puff);
  }
  g.setAttribute('baseEdge',new T.BufferAttribute(base,1));
  g.setAttribute('tailorPoint',new T.BufferAttribute(bind,3));
  g.setAttribute('tailorEdge',new T.BufferAttribute(field,1));
  g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
  const pattern=cut.pattern||'vec3 fabric=vec3(.16,.13,.21);';
  cloth.customProgramCacheKey=()=>ch+kind+pattern;
  cloth.onBeforeCompile=s=>{
   const shared='varying vec3 vTailor; varying float vEdge; varying float vBase;\n';
   s.vertexShader=shared+'attribute vec3 tailorPoint; attribute float tailorEdge; attribute float baseEdge;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTailor=tailorPoint;vEdge=tailorEdge;vBase=baseEdge;');
   s.fragmentShader=shared+s.fragmentShader.replace('#include <color_fragment>',`
    vec3 q=vTailor;
    float ax=abs(q.x);
    float edge=vEdge;
    ${pattern}
    vec3 body=vec3(${skin.toArray().join(',')});
    float baseAA=max(.0004,fwidth(vBase)*.52);
    vec3 lining=mix(vec3(.21,.18,.26),vec3(.085,.069,.11),smoothstep(.001,.012,vBase));
    body=mix(body,lining,smoothstep(-baseAA,baseAA,vBase));
    float aa=max(.0004,fwidth(edge)*.52);
    diffuseColor.rgb=mix(body,fabric,smoothstep(-aa,aa,edge));`);
  };
  mesh.geometry=g;mesh.material=cloth;
 }
 const dispose=()=>{while(restore.length)restore.pop()()};
 return {dispose,apply(cuts){try{for(const [kind,cut] of Object.entries(cuts))for(const name of regions[ch][kind]||[])replace(name,kind,cut)}catch(e){dispose();throw e}}};
}
// Resolve only exposed regions. The untouched original meshes are the normal
// starter clothes. The neutral surface can be selected independently for
// either region without introducing any user-facing or persisted undress ID.
export const exposedRegion=Object.freeze({mask:()=>-1});
export function mountBaseBody(T,model,ch,slots=['top','bottom']){
 const layer=bodyLayers(T,model,ch);
 layer.apply(Object.fromEntries(slots.filter(k=>k==='top'||k==='bottom').map(k=>[k,exposedRegion])));
 return layer;
}
// Internal base only. Outfit defaults and saved IDs never expose a new slot.
export function neutralCuts(ch){
 const scale=ch==='gece'?1:1.19;
 return {top:{mask:(x,y)=>Math.min(y/scale-.548,.824-y/scale,.112-Math.abs(x)/scale)},
 bottom:{mask:(x,y)=>y/scale-.465}};
}

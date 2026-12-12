// Shared Gece skin palette, derived from the original visible body.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const clamp=x=>Math.max(0,Math.min(1,x));
const bodyPattern=/^(?:Neck|Arm_hand_[LR])$/;
const facePattern=/^(?:head_neck_implicit|ear_[LR]|Golge_lid_(?:upper|lower)_[LR])$/;
// Bounded histogram median: 12-bit precision, no sorting or per-vertex arrays.
const BINS=4096;
function weight(r,g,b){return smooth(.22,.43,r)*smooth(.10,.26,g)*smooth(.065,.19,b)*(1-smooth(.02,.12,g-r))*(1-smooth(.03,.15,b-r));}
function sample(meshes,face=false){
 const hist=[new Uint32Array(BINS),new Uint32Array(BINS),new Uint32Array(BINS)];let count=0;
 const bin=x=>Math.round(clamp(x)*(BINS-1));
 for(const mesh of meshes){const c=mesh.geometry.getAttribute('color');if(!c)continue;
  const tint=mesh.material.color,rr=tint?.r??1,gg=tint?.g??1,bb=tint?.b??1;
  for(let i=0;i<c.count;i++){
   const r=c.getX(i)*rr,g=c.getY(i)*gg,b=c.getZ(i)*bb;
   if(face?weight(r,g,b)<.8:Math.max(r,g,b)<.12)continue;
   hist[0][bin(r)]++;hist[1][bin(g)]++;hist[2][bin(b)]++;count++;
  }
 }
 if(count<20)throw Error('Insufficient skin palette samples');
 return hist.map(h=>{let n=0;for(let i=0;i<BINS;i++){n+=h[i];if(n>Math.floor(count/2))return i/(BINS-1);}return 1;});
}
export function unifyGeceSkin(T,model,candidate){
 const body=[],face=[];
 model.traverse(o=>{if(o.isMesh&&bodyPattern.test(o.name)&&o.geometry?.getAttribute('color')&&!Array.isArray(o.material))body.push(o);});
 candidate.traverse(o=>{if(o.isMesh&&facePattern.test(o.name)&&o.geometry?.getAttribute('color')&&!Array.isArray(o.material))face.push(o);});
 if(body.length<3||face.length<7)throw Error('Missing skin surfaces');
 const target=sample(body),headBase=sample(face.filter(o=>o.name==='head_neck_implicit'),true),changes=[];
 try{
 for(const mesh of [...body,...face]){
  const isFace=face.includes(mesh),oldGeometry=mesh.geometry,oldMaterial=mesh.material,geo=oldGeometry.clone(),c=geo.getAttribute('color');
  const base=isFace?headBase:target,ir=1/Math.max(.05,base[0]),ig=1/Math.max(.05,base[1]),ib=1/Math.max(.05,base[2]);
  const tint=oldMaterial.color,rr=tint?.r??1,gg=tint?.g??1,bb=tint?.b??1;
  for(let i=0;i<c.count;i++){
   const r=c.getX(i)*rr,g=c.getY(i)*gg,b=c.getZ(i)*bb,w=isFace?weight(r,g,b):1;
   const light=(r*ir+g*ig+b*ib)/3,shade=1+Math.max(-.30,Math.min(.20,light-1))*(isFace?.24:.32),inv=1-w;
   c.setXYZ(i,clamp(r*inv+target[0]*shade*w),clamp(g*inv+target[1]*shade*w),clamp(b*inv+target[2]*shade*w));
  }
  c.needsUpdate=true;
  if(!geo.getAttribute('normal'))geo.computeVertexNormals();
  const material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.94,metalness:0,side:oldMaterial.side,transparent:oldMaterial.transparent,opacity:oldMaterial.opacity,alphaTest:oldMaterial.alphaTest,depthWrite:oldMaterial.depthWrite});
  // Identical response for every exposed skin surface; tone mapping still applies.
  material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight = mix(outgoingLight, diffuseColor.rgb * 0.86, 0.68);\n#include <opaque_fragment>');};
  material.customProgramCacheKey=()=> 'gece-unified-skin-v41';
  changes.push({mesh,oldGeometry,oldMaterial,geo,material});mesh.geometry=geo;mesh.material=material;
 }
 }catch(error){for(const x of changes){x.mesh.geometry=x.oldGeometry;x.mesh.material=x.oldMaterial;x.geo.dispose();x.material.dispose();}throw error;}
 let restored=false;
 return Object.freeze({report:{target,headBase,body:body.map(o=>o.name),face:face.map(o=>o.name)},restore(){if(restored)return;restored=true;for(const x of changes){x.mesh.geometry=x.oldGeometry;x.mesh.material=x.oldMaterial;x.geo.dispose();x.material.dispose();}}});
}

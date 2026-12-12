// Shared Gece skin palette, derived from the original visible body.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const clamp=x=>Math.max(0,Math.min(1,x));
const bodyPattern=/^(?:Neck|Arm_hand_[LR])$/;
const facePattern=/^(?:head_neck_implicit|ear_[LR]|Golge_lid_(?:upper|lower)_[LR])$/;
function median(values){values.sort((a,b)=>a-b);return values[Math.floor(values.length/2)];}
function effective(mesh,c,i){const m=mesh.material.color;return [c.getX(i)*(m?.r??1),c.getY(i)*(m?.g??1),c.getZ(i)*(m?.b??1)];}
function weight([r,g,b]){return smooth(.22,.43,r)*smooth(.10,.26,g)*smooth(.065,.19,b)*(1-smooth(.02,.12,g-r))*(1-smooth(.03,.15,b-r));}
function sample(meshes,face=false){
 const channels=[[],[],[]];
 for(const mesh of meshes){const c=mesh.geometry.getAttribute('color');if(!c)continue;
  for(let i=0;i<c.count;i++){const rgb=effective(mesh,c,i);if(face&&weight(rgb)<.8)continue;if(!face&&Math.max(...rgb)<.12)continue;for(let j=0;j<3;j++)channels[j].push(rgb[j]);}
 }
 if(channels[0].length<20)throw Error('Insufficient skin palette samples');
 return channels.map(median);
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
  const base=isFace?headBase:target;
  for(let i=0;i<c.count;i++){
   const rgb=effective(mesh,c,i),w=isFace?weight(rgb):1;
   // Retain freckles, lip/brow pigment and subtle original vertex shading.
   const light=rgb.reduce((s,v,j)=>s+v/Math.max(.05,base[j]),0)/3;
   const shade=1+Math.max(-.30,Math.min(.20,light-1))*(isFace?.24:.32);
   const next=rgb.map((v,j)=>clamp(v*(1-w)+target[j]*shade*w));
   c.setXYZ(i,...next);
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

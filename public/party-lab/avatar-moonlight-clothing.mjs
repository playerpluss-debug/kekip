// Moonlight collection, first authored silhouette prototype.
// Retains the source skin indices, weights, bind matrices and animations.
// Only the explicitly named garments are modified; changes are reversible.
const PARTS=Object.freeze({
 Top_continuous_sleeves:'tunic',
 Pants_continuous_hips_legs:'trousers',
 Shoe_L:'shoe',Shoe_R:'shoe'
});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function moonlightVertex(part,x,y,z){
 // Normalized local garment coordinates. Keep openings and joints near their
 // original position, and use smooth changes rather than abrupt extrusion.
 if(part==='tunic'){
  const body=1-smooth(.47,.73,Math.abs(x));
  const waist=Math.exp(-((y-.38)**2)/.022)*body;
  const hem=(1-smooth(.06,.24,y))*body;
  const cuff=smooth(.69,1,Math.abs(x));
  return [x*(1-.14*waist+.27*hem),y-.13*hem,z*(1-.09*waist+.31*hem+.11*cuff)];
 }
 if(part==='trousers'){
  const taper=Math.sin(Math.PI*y)**2;
  return [x*(1-.035*taper),y,z*(1+.025*taper)];
 }
 return [x*(1+.035*Math.sin(Math.PI*y)**2),y,z];
}
export function moonlightShade(part,x,y,z){
 // Continuous vertex palette for inexpensive contrast at city resolution.
 const edge=part==='tunic'?(y<.085||Math.abs(x)>.89):part==='trousers'?y<.065:y>.73;
 const accent=part==='tunic'&&z>.15&&Math.abs(Math.abs(x)-(.13+.12*y))<.038;
 if(edge||accent)return 'silver';
 if(part==='tunic'&&z>.1&&Math.abs(x)<.15&&y>.68)return 'lavender';
 return part==='tunic'?'plum':part==='trousers'?'midnight':'boot';
}
export function mountMoonlightClothing(T,model,{slots=['top','bottom','shoes']}={}){
 const plans=[],colors=Object.fromEntries(Object.entries({silver:0xcbd6ec,lavender:0xbba3eb,plum:0x59396f,midnight:0x2c2441,boot:0x423552}).map(([k,v])=>[k,new T.Color(v)]));
 let disposed=false;
 const destroy=()=>{for(const p of plans){p.geometry.dispose();p.material.dispose();}};
 try{
  for(const [name,part] of Object.entries(PARTS)){
   if(!slots.includes(part==='tunic'?'top':part==='trousers'?'bottom':'shoes'))continue;
   const mesh=model.getObjectByName(name);
   if(!mesh?.isSkinnedMesh)throw Error('Moonlight garment missing: '+name);
   const original=mesh.geometry,attr=original.getAttribute('position');
   if(!attr||!original.getAttribute('skinIndex')||!original.getAttribute('skinWeight'))throw Error('Garment skin data missing: '+name);
   if(original.morphAttributes.position?.length)throw Error('Garment morph targets require a dedicated fit: '+name);
   const geometry=original.clone(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:part==='shoe'?.56:.76,metalness:part==='shoe'?.12:.05});
   plans.push({mesh,original,originalMaterial:mesh.material,geometry,material});
   geometry.computeBoundingBox();
   const b=geometry.boundingBox,c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),p=geometry.getAttribute('position');
   if(Math.min(s.x,s.y,s.z)<1e-7)throw Error('Invalid garment extent: '+name);
   const rgb=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){
    const x=(attr.getX(i)-c.x)/(s.x*.5),y=clamp((attr.getY(i)-b.min.y)/s.y),z=(attr.getZ(i)-c.z)/(s.z*.5);
    const [a,d,e]=moonlightVertex(part,x,y,z);
    p.setXYZ(i,c.x+a*s.x*.5,b.min.y+d*s.y,c.z+e*s.z*.5);
    const color=colors[part==='tunic'?'plum':part==='trousers'?'midnight':'boot'].clone();
    // The raised trim owns crisp lines. Avoid jagged vertex-classified stripes.
    if(part==='tunic'){const belt=Math.exp(-((y-.21)**2)/.0018)*(1-smooth(.45,.75,Math.abs(x)));color.lerp(colors.midnight,belt*.40);color.lerp(colors.lavender,.12*smooth(.45,.9,y));}
    if(part==='trousers'){const seam=Math.exp(-((Math.abs(x)-.78)**2)/.006);color.lerp(colors.plum,.25*seam);color.lerp(colors.boot,.24*smooth(.83,.99,y));}
    rgb.set([color.r,color.g,color.b],i*3);
   }
   p.needsUpdate=true;geometry.setAttribute('color',new T.BufferAttribute(rgb,3));
   geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  }
 }catch(error){destroy();throw error;}
 for(const p of plans){p.mesh.geometry=p.geometry;p.mesh.material=p.material;}
 return Object.freeze({parts:Object.keys(PARTS),dispose(){
  if(disposed)return;disposed=true;
  for(const p of plans){if(p.mesh.geometry===p.geometry)p.mesh.geometry=p.original;if(p.mesh.material===p.material)p.mesh.material=p.originalMaterial;}
  destroy();
 }});
}

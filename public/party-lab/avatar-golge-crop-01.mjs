// Gölge clean-slate prototype 01. Preview only, not a catalog item.
// A single sculpted crown with directional relief and tailored short sides.
// All geometry is generated in the approved head shell's local coordinates.
import {measureHead} from './avatar-head-measurements.mjs?v=2';
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function surfaceSampler(T,shell,center,radius){
 const pos=shell.geometry.attributes.position,idx=shell.geometry.index;
 const points=Array.from({length:pos.count},(_,i)=>shell.getVertexPosition(i,new T.Vector3()).clone());
 const tris=[],n=idx?idx.count:points.length;
 for(let i=0;i+2<n;i+=3){
  const p=[0,1,2].map(j=>points[idx?idx.getX(i+j):i+j]);
  if(p.some(v=>!v))continue;
  const box=new T.Box3().setFromPoints(p);
  tris.push({p,box,c:box.getCenter(new T.Vector3())});
 }
 function partition(list){
  const box=new T.Box3();for(const t of list)box.union(t.box);
  if(list.length<=16)return {box,list};
  const size=box.getSize(new T.Vector3()),axis=size.x>=size.y&&size.x>=size.z?'x':size.y>=size.z?'y':'z';
  list.sort((a,b)=>a.c[axis]-b.c[axis]);const mid=list.length>>1;
  return {box,left:partition(list.slice(0,mid)),right:partition(list.slice(mid))};
 }
 if(!tris.length)throw Error('Kafa yüzeyi boş.');
 const tree=partition(tris),ray=new T.Ray(),hit=new T.Vector3(),bound=new T.Vector3();
 return dir=>{
  const origin=center.clone().addScaledVector(dir,radius*4);
  ray.set(origin,dir.clone().negate());
  let nearest=Infinity,result=null;
  function visit(node){
   if(!ray.intersectBox(node.box,bound))return;
   if(!node.box.containsPoint(origin)&&origin.distanceToSquared(bound)>nearest)return;
   if(node.list){for(const t of node.list){
    if(!ray.intersectTriangle(...t.p,false,hit))continue;
    const d=origin.distanceToSquared(hit);if(d<nearest){nearest=d;result=hit.clone();}
   }}else{visit(node.left);visit(node.right);}
  }
  visit(tree);if(!result)throw Error('Saç kökü kafa yüzeyine oturtulamadı.');
  return result;
 };
}
export function buildGolgeCrop(T,model){
 const m=measureHead(T,model,'golge'),h=m.rise;
 const center=new T.Vector3(m.center.x,m.middle.y+h*.24,m.center.z);
 const rx=m.size.x*.5,rz=m.size.z*.5,front=m.middle.z>=m.center.z?1:-1;
 const sample=surfaceSampler(T,m.shell,center,Math.max(h,rx,rz));
 const base=new T.Color(0x35251f),tip=new T.Color(0x72503b);
 const xyz=[],rgb=[],indices=[],uv=[];const opacity=[];
 const direction=(a,p)=>new T.Vector3(rx*Math.sin(p)*Math.cos(a),h*.76*Math.cos(p),front*rz*Math.sin(p)*Math.sin(a)).normalize();
 function vertex(v,c,alpha=1){xyz.push(v.x,v.y,v.z);rgb.push(c.r,c.g,c.b,alpha);opacity.push(alpha);return xyz.length/3-1;}
 function grid(rows,cols,fn){
  const start=xyz.length/3;
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){fn(j/rows,k/cols);uv.push(k/cols,j/rows);}
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
   const a=start+j*(cols+1)+k,b=a+cols+1;
   indices.push(a,b,a+1,a+1,b,b+1);
  }
 }
 // A smooth, continuous hairline with rounded temples, a flatter nape,
 // and a directional sculpt rather than a stack of separate parallel tubes.
 const hairline=a=>{
  const f=Math.sin(a),side=Math.cos(a);
  const front=Math.max(0,f),back=Math.max(0,-f);
  // Broader temple recession and a short sideburn in front of the ear.
  // Keep the back perimeter level instead of producing two hanging lobes.
  const temple=Math.exp(-((front-.67)**2)/.065)*smooth(.20,.45,front);
  const sideburn=Math.exp(-((f-.40)**2)/.065);
  const earClearance=.055*Math.exp(-(f*f)/.11);
  const fringe=.030*Math.sin(3*a+.8)*front**4+.012*Math.sin(7*a-.3)*front**6;
  return 1.70+.70*smooth(.02,.88,back)+.085*sideburn-.055*temple-earClearance
    -.28*front+fringe+.028*side*front*front;
 };
 const fadeTone=new T.Color(0x6d5243);
 grid(52,144,(v,u)=>{
  const a=u*TAU,f=Math.sin(a),fore=Math.max(0,f),back=Math.max(0,-f);
  const d=direction(a,Math.max(.001,hairline(a)*v));
  const q=sample(d),nx=(q.x-center.x)/rx,nz=(q.z-center.z)*front/rz;
  const crown=(1-smooth(.60,.93,v))*smooth(.05,.76,d.y);
  const frontWeight=smooth(-.55,.78,nz);
  // Coherent curved channels follow one swept direction. Height varies
  // over the entire crown, without overlapping disconnected accent meshes.
  const part=nx+.37*nz+.24*nz*nz;
  const phase=TAU*(2.65*part+.10*Math.sin(4*nz+2*nx));
  const broad=(.5+.5*Math.cos(phase))**2;
  const fine=(.5+.5*Math.cos(phase*5+.6*Math.sin(5*nz)))**2;
  const sweepMass=Math.exp(-((nx+.25-.18*nz)**2)/.34);
  const crownVolume=crown*(.050+.092*frontWeight*sweepMass+.046*broad+.006*fine);
  const hairEdge=.009+.018*(1-smooth(.32,.95,v));
  const relief=(1-crown)*.0025*(.5+.5*Math.cos(28*a+7*v+.5*Math.sin(8*a)));
  q.addScaledVector(d,h*(hairEdge+crownVolume+relief));
  const sideFade=1-smooth(.55,.92,fore);
  const fade=smooth(.56,1,v)*sideFade;
  const c=base.clone().lerp(tip,.09+.115*broad*crown+.033*fine+.065*frontWeight*crown);
  const stubble=.5+.5*Math.cos(83*a+79*v)*Math.cos(137*a-91*v);
  c.lerp(fadeTone,fade*(.19+.08*stubble));
  // Only the last band is blended: actual underlying skin remains visible.
  // Front fringe retains a crisp silhouette; temples and nape fade into skin.
  const edgeStart=.72+.24*smooth(.55,.92,fore);
  const alpha=1-smooth(edgeStart,1,v);
  vertex(q,c,alpha);
 });
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,4));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 // Ensure outward-facing triangles even when the face points toward -Z.
 for(let k=0;k<indices.length;k+=3){
  const a=new T.Vector3().fromArray(xyz,indices[k]*3),b=new T.Vector3().fromArray(xyz,indices[k+1]*3),c=new T.Vector3().fromArray(xyz,indices[k+2]*3);
  if(b.sub(a).cross(c.sub(a)).dot(a.clone().sub(center))<0)[indices[k+1],indices[k+2]]=[indices[k+2],indices[k+1]];
 }
 // Keep opaque crown writing depth; draw only the feathered boundary as a
 // transparent second pass, so the rest of the mesh remains fully opaque.
 const opaque=[],feather=[];
 for(let i=0;i<indices.length;i+=3){const tri=indices.slice(i,i+3);(tri.every(k=>opacity[k]===1)?opaque:feather).push(...tri);}
 geometry.setIndex([...opaque,...feather]);geometry.addGroup(0,opaque.length,0);geometry.addGroup(opaque.length,feather.length,1);
 geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0,side:T.FrontSide});
 // Generate a deterministic, scalp-anchored short-stubble mask. Unlike
 // alphaHash this does not flicker as the camera moves. Mipmaps suppress
 // shimmer at distance. The texture affects only the transparent edge pass.
 const W=512,H=256,texels=new Uint8Array(W*H*4);
 const hash=(x,y,salt)=>{let z=Math.imul(x+salt,374761393)^Math.imul(y+salt,668265263);z=Math.imul(z^(z>>>13),1274126177);return ((z^(z>>>16))>>>0)/4294967296;};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=(x+.5)/W,v=(y+.5)/H,fore=Math.max(0,Math.sin(u*TAU));
  const start=.72+.24*smooth(.55,.92,fore);
  const mix=smooth(start+.015,Math.min(.999,start+.095),v)*(1-smooth(.60,.95,fore));
  const gx=x/4,gy=y/6,cx=Math.floor(gx),cy=Math.floor(gy);
  let grain=0;
  for(let iy=-1;iy<=1;iy++)for(let ix=-1;ix<=1;ix++){
   const cellX=cx+ix,cellY=cy+iy,wrapped=(cellX+128)%128;
   const px=cellX+.18+.64*hash(wrapped,cellY,11),py=cellY+.18+.64*hash(wrapped,cellY,29);
   const dx=gx-px+.16*(gy-py),dy=gy-py;
   const dist=Math.sqrt((dx/.24)**2+(dy/.39)**2);
   grain=Math.max(grain,(1-smooth(.55,1.2,dist))*(.75+.25*hash(wrapped,cellY,43)));
  }
  const alpha=1-mix*(.36-.36*grain);
  const k=(y*W+x)*4;texels[k]=texels[k+1]=texels[k+2]=Math.round(255*alpha);texels[k+3]=255;
 }
 const stubbleMask=new T.DataTexture(texels,W,H,T.RGBAFormat);
 stubbleMask.wrapS=T.RepeatWrapping;stubbleMask.magFilter=T.LinearFilter;
 stubbleMask.minFilter=T.LinearMipmapLinearFilter;stubbleMask.generateMipmaps=true;stubbleMask.needsUpdate=true;
 const edgeMaterial=material.clone();edgeMaterial.transparent=true;edgeMaterial.depthWrite=false;edgeMaterial.alphaTest=.015;edgeMaterial.alphaMap=stubbleMask;
 const mesh=new T.Mesh(geometry,[material,edgeMaterial]);mesh.name='Golge_Crop_01';
 const group=new T.Group();group.name='Golge_Crop_01_HeadAttachment';
 group.matrix.copy(m.matrix);group.matrixAutoUpdate=false;group.add(mesh);m.head.add(group);
 let disposed=false;
 return {group,fit(){},setScalpVisible(){},setColor(){},
  clear(){if(disposed)return;disposed=true;group.removeFromParent();geometry.dispose();material.dispose();edgeMaterial.dispose();stubbleMask.dispose();},
  dispose(){this.clear();}};
}

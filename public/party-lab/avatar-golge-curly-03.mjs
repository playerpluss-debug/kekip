// Gölge clean-slate prototype 03. Preview only, not a catalog item.
// Model 03: irregular, compact curly top with short sides.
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
export function buildGolgeCurly(T,model){
 const m=measureHead(T,model,'golge'),h=m.rise;
 const center=new T.Vector3(m.center.x,m.middle.y+h*.24,m.center.z);
 const rx=m.size.x*.5,rz=m.size.z*.5,front=m.middle.z>=m.center.z?1:-1;
 const sample=surfaceSampler(T,m.shell,center,Math.max(h,rx,rz));
 const base=new T.Color(0x3b2923),tip=new T.Color(0x77543e);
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
 // Irregular sculpted curls distributed in staggered rows on the crown.
 // Each lobe has its own width and swirl, rather than parallel comb grooves.
 const hash=(i,j)=>{const n=Math.sin(i*127.1+j*311.7+43.91)*43758.5453;return n-Math.floor(n);};
 const curls=[];
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
  const x=i*.29+(hash(i,j)-.5)*.13+(j%2)*.08;
  const z=j*.28+(hash(i+12,j)-.5)*.12;
  if(x*x+z*z>.96)continue;
  curls.push({x,z,r:.18+.035*hash(i+5,j),height:.075+.055*hash(i,j+12),turn:TAU*hash(i+24,j+7)});
 }
 const hairline=a=>{
  const f=Math.sin(a),fore=Math.max(0,f),rear=Math.max(0,-f);
  return 1.61+.59*smooth(.03,.94,rear)-.21*fore
   +(.018*Math.sin(9*a+.7)+.012*Math.cos(13*a))*fore**3;
 };
 const sideTone=new T.Color(0x755347);
 grid(64,160,(v,u)=>{
  const a=u*TAU,fore=Math.max(0,Math.sin(a));
  const d=direction(a,Math.max(.001,hairline(a)*v));
  const q=sample(d),nx=(q.x-center.x)/rx,nz=(q.z-center.z)*front/rz;
  const crown=(1-smooth(.54,.88,v))*smooth(.02,.60,d.y);
  let lobe=0,texture=0;
  for(const curl of curls){
   const x=nx-curl.x,z=nz-curl.z,r=Math.hypot(x,z)/curl.r;
   if(r>1.75)continue;
   const phi=Math.atan2(z,x);
   const w=Math.exp(-r*r*1.6);
   const ring=.5+.5*Math.cos(7.5*r-1.15*phi+curl.turn);
   const swirl=smooth(.14,.55,r)*(1-smooth(1.1,1.7,r));
   lobe+=w*curl.height*(.88+.12*ring*swirl);
   texture+=w*ring*swirl;
  }
  const depth=.014+crown*(.034+Math.min(.23,lobe)*1.12)+.012*(1-smooth(.32,.90,v));
  q.addScaledVector(d,h*depth);
  const edge=.76+.20*smooth(.56,.95,fore);
  const alpha=1-smooth(edge,1,v);
  const c=base.clone().lerp(tip,.06+.13*Math.min(1,texture)*crown);
  c.lerp(sideTone,.18*smooth(.61,1,v)*(1-fore));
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
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0,side:T.FrontSide});
 const edgeMaterial=material.clone();edgeMaterial.transparent=true;edgeMaterial.depthWrite=false;edgeMaterial.alphaTest=.015;
 const mesh=new T.Mesh(geometry,[material,edgeMaterial]);mesh.name='Golge_Curly_03';
 const group=new T.Group();group.name='Golge_Curly_03_HeadAttachment';
 group.matrix.copy(m.matrix);group.matrixAutoUpdate=false;group.add(mesh);m.head.add(group);
 let disposed=false;
 return {group,fit(){},setScalpVisible(){},setColor(){},
  clear(){if(disposed)return;disposed=true;group.removeFromParent();geometry.dispose();material.dispose();edgeMaterial.dispose();},
  dispose(){this.clear();}};
}

// Gölge clean-slate prototype 01. Preview only, not a catalog item.
// A close cropped root layer and individually sculpted tapered locks.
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
 const xyz=[],rgb=[],indices=[];
 const direction=(a,p)=>new T.Vector3(rx*Math.sin(p)*Math.cos(a),h*.76*Math.cos(p),front*rz*Math.sin(p)*Math.sin(a)).normalize();
 const point=(d,lift)=>sample(d).addScaledVector(d,h*lift);
 function vertex(v,c){xyz.push(v.x,v.y,v.z);rgb.push(c.r,c.g,c.b);return xyz.length/3-1;}
 function grid(rows,cols,fn){
  const start=xyz.length/3;
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++)fn(j/rows,k/cols);
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
   const a=start+j*(cols+1)+k,b=a+cols+1;
   indices.push(a,b,a+1,a+1,b,b+1);
  }
 }
 // Root layer hugs the skin instead of forming a thick helmet.
 grid(40,128,(v,u)=>{
  const a=u*TAU,fore=Math.max(0,Math.sin(a)),rear=Math.max(0,-Math.sin(a));
  const side=Math.abs(Math.cos(a));
  const edge=1.37+1.01*smooth(.15,.95,rear)+.36*side-.14*fore
   +.016*Math.sin(a*3+.7)*fore+.003*Math.sin(a*13);
  const d=direction(a,Math.max(.001,edge*v));
  // Positive clearance at every vertex; the previous negative rim intersected the skin.
  // Finer sampling limits chords cutting through the curved head surface.
  const grainPhase=TAU*(10*u+.53*v+.28*Math.sin(TAU*u));
  const strandRelief=.0035*(.5+.5*Math.cos(grainPhase))**2;
  const depth=.014+.014*(1-smooth(.35,.91,v))+strandRelief*(1-smooth(.88,1,v));
  const fade=smooth(.68,1,v)*(1-.9*fore);
  const rearGrain=(.5+.5*Math.cos(grainPhase*1.7))*.65+(.5+.5*Math.sin(a*61+v*37))*.35;
  const c=base.clone().lerp(tip,.07+.10*rearGrain);
  c.lerp(new T.Color(0x98755f),fade*.28);
  vertex(point(d,depth),c);
 });
 // Sculpt swept, overlapping lenticular locks with tapered ends and distinct
 // cross-section. Each lock follows the actual scalp, not an inflated cap.
 const count=12;
 for(let i=0;i<count;i++){
  const x=-.82+1.64*i/(count-1)+.042*Math.sin(i*2.7);
  const stagger=.09*Math.sin(i*2.4),width=.145+.044*Math.sin(i*1.7);
  grid(30,16,(t,u)=>{
   const cross=2*u-1, taper=Math.pow(Math.sin(Math.PI*t),.55);
   const w=width*(.035+.965*taper)*(1+.12*Math.sin(5*t+i));
   const sweep=(.12+.075*Math.sin(i*1.2))*Math.sin(Math.PI*t)+(.14+.04*Math.cos(i))*t*t;
   const nx=clamp(x+sweep+cross*w,-.96,.96);
   const nz=(-.70+(1.52+.085*Math.cos(i*1.6))*t+stagger)*Math.sqrt(1-nx*nx);
   const ny=Math.sqrt(Math.max(.001,1-nx*nx-nz*nz));
   const d=new T.Vector3(nx*rx,ny*h*.76,nz*rz*front).normalize();
   const crest=Math.pow(Math.max(0,1-cross*cross),.72);
   // Embed both tapered ends and lateral seams into the root layer.
   const lift=.010+taper*(.010+crest*(.042+.043*t+.016*Math.sin(i*1.3)));
   const grain=.5+.5*Math.cos(23*cross+4*t+i*.8);
   const c=base.clone().lerp(tip,.085+.085*crest+.045*t+.045*grain);
   vertex(point(d,lift),c);
  });
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 // Ensure outward-facing triangles even when the face points toward -Z.
 for(let k=0;k<indices.length;k+=3){
  const a=new T.Vector3().fromArray(xyz,indices[k]*3),b=new T.Vector3().fromArray(xyz,indices[k+1]*3),c=new T.Vector3().fromArray(xyz,indices[k+2]*3);
  if(b.sub(a).cross(c.sub(a)).dot(a.clone().sub(center))<0)[indices[k+1],indices[k+2]]=[indices[k+2],indices[k+1]];
 }
 geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,metalness:0,side:T.FrontSide});
 const mesh=new T.Mesh(geometry,material);mesh.name='Golge_Crop_01';
 const group=new T.Group();group.name='Golge_Crop_01_HeadAttachment';
 group.matrix.copy(m.matrix);group.matrixAutoUpdate=false;group.add(mesh);m.head.add(group);
 let disposed=false;
 return {group,fit(){},setScalpVisible(){},setColor(){},
  clear(){if(disposed)return;disposed=true;group.removeFromParent();geometry.dispose();material.dispose();},
  dispose(){this.clear();}};
}

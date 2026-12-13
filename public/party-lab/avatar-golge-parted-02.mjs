// Gölge clean-slate prototype 02. Preview only, not a catalog item.
// Model 02: longer, side-parted fringe with full sides; no fade/stubble.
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
export function buildGolgeParted(T,model){
 const m=measureHead(T,model,'golge'),h=m.rise;
 const center=new T.Vector3(m.center.x,m.middle.y+h*.24,m.center.z);
 const rx=m.size.x*.5,rz=m.size.z*.5,front=m.middle.z>=m.center.z?1:-1;
 const sample=surfaceSampler(T,m.shell,center,Math.max(h,rx,rz));
 const base=new T.Color(0x242020),tip=new T.Color(0x51403b);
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
 // Low, asymmetric fringe with a short exposed part above the left brow.
 const hairline=a=>{
  const f=Math.sin(a),x=Math.cos(a),fore=Math.max(0,f),rear=Math.max(0,-f);
  // Swept diagonal fringe, with a narrow asymmetric separation and smooth
  // temple arc. Keep the perimeter above the eyebrows.
  const partNotch=Math.exp(-((x+.36)**2)/.024)*smooth(.50,.95,fore);
  const fringe=fore*(.045+.24*smooth(-.48,.68,x));
  const temple=.065*Math.exp(-((f-.13)**2)/.19);
  return 1.67+.68*smooth(.02,.93,rear)-.25*fore+fringe-.26*partNotch-temple
    +.028*Math.sin(5*a+.8)*fore**3;
 };
 grid(64,160,(v,u)=>{
  const a=u*TAU,fore=Math.max(0,Math.sin(a));
  const d=direction(a,Math.max(.001,hairline(a)*v));
  const q=sample(d),nx=(q.x-center.x)/rx,nz=(q.z-center.z)*front/rz;
  // Full, curved strands split at a diagonal part. The longer fringe
  // sweeps across the forehead, while the other section sweeps outward.
  const partX=-.36+.25*nz,offset=nx-partX;
  const side=Math.tanh(offset*8);
  const frontPhase=TAU*(2.85*Math.abs(offset)+side*(.52*nz+.46*nz*nz)+.10*Math.sin(4*nz+side));
  const backPhase=TAU*(3.0*nx+.45*nz+.20*nx*nz+.10*Math.sin(4*nx-2*nz));
  const blend=smooth(-.65,.16,nz);
  const phase=backPhase+(frontPhase-backPhase)*blend;
  const lock=(.5+.5*Math.cos(phase))**2;
  const fine=(.5+.5*Math.cos(phase*4+.7*Math.sin(6*nz)))**2;
  const partGroove=Math.exp(-(offset*offset)/.008)*smooth(-.20,.70,nz);
  const fringeMass=smooth(-.35,.78,nz)*smooth(-.37,.48,nx)*fore;
  const body=(1-smooth(.64,.98,v))*(.30+.70*smooth(-.05,.67,d.y));
  const depth=.012+body*(.045+(.018+.020*blend)*lock+.160*fringeMass+.030*smooth(-.1,.7,d.y))-.027*partGroove*body+.005*fine*body;
  q.addScaledVector(d,h*depth);
  // Tiny edge taper rather than a broad fade: model 02 has full-length sides.
  const alpha=1-smooth(.82+.14*smooth(.5,.9,fore),1,v);
  const c=base.clone().lerp(tip,.13+.15*lock+.04*fine+.09*fringeMass);
  c.multiplyScalar(1-.20*partGroove*body);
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
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:0,side:T.FrontSide});
 const edgeMaterial=material.clone();edgeMaterial.transparent=true;edgeMaterial.depthWrite=false;edgeMaterial.alphaTest=.015;
 const mesh=new T.Mesh(geometry,[material,edgeMaterial]);mesh.name='Golge_Parted_02';
 const group=new T.Group();group.name='Golge_Parted_02_HeadAttachment';
 group.matrix.copy(m.matrix);group.matrixAutoUpdate=false;group.add(mesh);m.head.add(group);
 let disposed=false;
 return {group,fit(){},setScalpVisible(){},setColor(){},
  clear(){if(disposed)return;disposed=true;group.removeFromParent();geometry.dispose();material.dispose();edgeMaterial.dispose();},
  dispose(){this.clear();}};
}

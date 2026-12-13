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
 // A smooth, continuous hairline with rounded temples, a flatter nape,
 // and a directional sculpt rather than a stack of separate parallel tubes.
 const hairline=a=>{
  const f=Math.sin(a),side=Math.cos(a);
  const front=Math.max(0,f),back=Math.max(0,-f);
  const temple=Math.exp(-((front-.55)**2)/.09)*smooth(0,.26,front);
  const sideburn=Math.exp(-((front-.12)**2)/.012)*smooth(-.20,.05,f);
  return 1.43+.69*smooth(.04,.78,back)+.11*sideburn-.19*temple
    -.05*front+.037*side*front*front+.007*Math.sin(a*9+.6);
 };
 const fadeTone=new T.Color(0x8b6c5b);
 grid(52,144,(v,u)=>{
  const a=u*TAU,f=Math.sin(a),fore=Math.max(0,f),back=Math.max(0,-f);
  const d=direction(a,Math.max(.001,hairline(a)*v));
  const q=sample(d),nx=(q.x-center.x)/rx,nz=(q.z-center.z)*front/rz;
  const crown=1-smooth(.61,.95,v);
  const frontWeight=smooth(-.52,.70,nz);
  const phase=TAU*(3.0*nx+.55*nz+.44*nz*nz+.12*Math.sin(4*nz+1.8*nx));
  const broad=(.5+.5*Math.cos(phase))**2;
  const fine=(.5+.5*Math.cos(phase*4+.7*Math.sin(5*nz)))**2;
  const crownVolume=crown*(.032+.048*frontWeight+.038*broad+.008*fine);
  const hairEdge=.016+.013*(1-smooth(.35,.94,v));
  const relief=(1-crown)*.004*(.5+.5*Math.cos(28*a+7*v+.5*Math.sin(8*a)));
  q.addScaledVector(d,h*(hairEdge+crownVolume+relief));
  const fade=smooth(.61,1,v)*(1-.95*fore);
  const c=base.clone().lerp(tip,.09+.12*broad*crown+.04*fine+.06*frontWeight*crown);
  c.lerp(fadeTone,fade*(.20+.11*(.5+.5*Math.cos(89*a+53*v))));
  vertex(q,c);
 });
 // Four short asymmetrical top accents, blended into the continuous sculpt.
 // The root/end profiles remain buried so there are no isolated sausage tips.
 for(let i=0;i<4;i++){
  const x=[-.56,-.29,.02,.33][i],length=[.93,1.12,1.26,1.12][i];
  const width=[.19,.20,.22,.17][i];
  grid(28,16,(t,u)=>{
   const cross=2*u-1,taper=Math.sin(Math.PI*t)**.85;
   const nx=clamp(x+.28*t*t+.10*Math.sin(Math.PI*t)+cross*width*taper,-.91,.91);
   const nz=(-.56+length*t)*Math.sqrt(1-nx*nx);
   const ny=Math.sqrt(Math.max(.002,1-nx*nx-nz*nz));
   const d=new T.Vector3(nx*rx,ny*h*.76,nz*rz*front).normalize();
   const crest=Math.max(0,1-cross*cross)**1.6;
   const lift=.018+taper*(.024+crest*(.10+.027*Math.sin(i+2*t)));
   const c=base.clone().lerp(tip,.10+.11*crest+.035*Math.cos(24*cross+4*t));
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

// Gölge Strand Sculpt 01: separate tapered 3D locks, not an inflated scalp.
// The thin scalp underlay only hides skin between the independently modeled locks.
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

export function buildGolgeStrandSculpt(T,model){
 const m=measureHead(T,model,'golge'),h=m.rise;
 const center=new T.Vector3(m.center.x,m.middle.y+h*.24,m.center.z);
 const rx=m.size.x*.5,rz=m.size.z*.5,front=m.middle.z>=m.center.z?1:-1;
 const sample=surfaceSampler(T,m.shell,center,Math.max(h,rx,rz));
 const group=new T.Group();group.name='Golge_StrandSculpt_01';
 group.matrix.copy(m.matrix);group.matrixAutoUpdate=false;
 const dark=new T.Color(0x292023),warm=new T.Color(0x65483c);
 const materials=[],geometries=[];
 const hairline=a=>{
  const f=Math.sin(a),fore=Math.max(0,f),rear=Math.max(0,-f);
  return 1.60+.68*smooth(.03,.90,rear)-.20*fore-.065*Math.exp(-(f*f)/.08);
 };
 function point(x,z){
  const a=Math.atan2(z,x),p=Math.max(.001,Math.hypot(x,z)*hairline(a));
  const d=new T.Vector3(rx*Math.sin(p)*Math.cos(a),h*.76*Math.cos(p),front*rz*Math.sin(p)*Math.sin(a)).normalize();
  return {q:sample(d),d};
 }
 function mesh(name,xyz,rgb,indices,roughness,transparent=false){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,4));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness:0,side:T.FrontSide,transparent,depthWrite:!transparent,alphaTest:transparent?.015:0});
  const item=new T.Mesh(geo,mat);item.name=name;group.add(item);materials.push(mat);geometries.push(geo);return item;
 }
 // Thin rooted underlay, without raised sculptural volume.
 {
  const xyz=[],rgb=[],idx=[],rows=32,cols=96;
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
   const a=k/cols*TAU,v=j/rows,{q,d}=point(v*Math.cos(a),v*Math.sin(a));
   q.addScaledVector(d,h*.006);
   const f=Math.max(0,Math.sin(a)),alpha=1-smooth(.84+.13*f,1,v);
   const c=dark.clone().lerp(warm,.05+.03*Math.cos(k*4.3+j*2.2));
   xyz.push(q.x,q.y,q.z);rgb.push(c.r,c.g,c.b,alpha);
  }
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
   const a=j*(cols+1)+k,b=a+cols+1;
   idx.push(a,b,a+1,a+1,b,b+1);
  }
  for(let i=0;i<idx.length;i+=3){
   const a=new T.Vector3().fromArray(xyz,idx[i]*3),b=new T.Vector3().fromArray(xyz,idx[i+1]*3),c=new T.Vector3().fromArray(xyz,idx[i+2]*3);
   if(b.sub(a).cross(c.sub(a)).dot(a.clone().sub(center))<0)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
  }
  const opaque=[],edge=[];for(let i=0;i<idx.length;i+=3){const tri=idx.slice(i,i+3);(tri.every(k=>rgb[k*4+3]===1)?opaque:edge).push(...tri);}
  mesh('Root_Underlay',xyz,rgb,opaque,.91);
  mesh('Root_Feather',xyz,rgb,edge,.93,true);
 }
 // Hand-shaped cubic paths, with a full oval cross section and tapered ends.
 // Front strands are wider and longer; back and temple strands are flatter.
 const xyz=[],rgb=[],idx=[],rings=24,sides=14;
 const cubic=(a,b,c,d,t)=>{const v=1-t;return v*v*v*a+3*v*v*t*b+3*v*t*t*c+t*t*t*d;};
 function lock(path,width,height,shade,phase){
  const points=[];
  for(let j=0;j<=rings;j++){
   const t=j/rings,x=cubic(...path.map(p=>p[0]),t),z=cubic(...path.map(p=>p[1]),t);
   const {q,d}=point(x,z);
   const envelope=Math.max(.025,smooth(0,.22,t)*(1-smooth(.64,1,t))**.62);
   // Roots are tucked under neighboring locks; tips narrow into the hairline.
   const lift=h*(.006+height*envelope*.38);
   points.push({q:q.addScaledVector(d,lift),d,envelope,t});
  }
  const start=xyz.length/3;
  for(let j=0;j<=rings;j++){
   const {q,d,envelope,t}=points[j];
   const tangent=points[Math.min(rings,j+1)].q.clone().sub(points[Math.max(0,j-1)].q).normalize();
   const normal=d.clone().addScaledVector(tangent,-d.dot(tangent)).normalize();
   const side=tangent.clone().cross(normal).normalize();
   for(let k=0;k<=sides;k++){
    const a=k/sides*TAU,top=Math.max(0,Math.sin(a));
    const groove=1+.095*top*Math.cos(5*a+.40*t+phase);
    const p=q.clone().addScaledVector(side,h*width*envelope*Math.cos(a))
     .addScaledVector(normal,h*height*envelope*Math.sin(a)*groove);
    const line=.5+.5*Math.cos(5*a+.40*t+phase);
    const c=dark.clone().lerp(warm,clamp(shade+.105*line*top+.055*Math.sin(Math.PI*t),.04,.48));
    xyz.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b,1);
   }
  }
  for(let j=0;j<rings;j++)for(let k=0;k<sides;k++){
   const a=start+j*(sides+1)+k,b=a+sides+1;
   idx.push(a,b,a+1,a+1,b,b+1);
  }
  for(let k=1;k<sides-1;k++){
   idx.push(start,start+k+1,start+k);
   const e=start+rings*(sides+1);idx.push(e,e+k,e+k+1);
  }
 }
 // Shorter, lower profile back locks run from the crown down toward the
 // nape. Their roots do not cross the long front lock roots.
 for(let i=0;i<13;i++){
  const a=Math.PI+(i+.5)/13*Math.PI;
  const length=.94+.028*Math.sin(i*1.8),ex=length*Math.cos(a),ez=length*Math.sin(a);
  const root=[.08+.29*Math.cos(a-.14),-.08+.24*Math.sin(a-.14)];
  const c1=[.44*Math.cos(a-.16),-.06+.40*Math.sin(a-.16)];
  const c2=[.77*Math.cos(a-.07),.77*Math.sin(a-.07)];
  lock([root,c1,c2,[ex,ez]],.083+.014*Math.sin(i*1.6),.033+.009*Math.cos(i*.8),.12+.025*Math.sin(i*1.7),i*.72);
 }
 // Temple and front under-layer, swept toward the same side as the fringe.
 for(let i=0;i<12;i++){
  const a=(i+.5)/12*Math.PI;
  const root=[-.10+.21*Math.cos(a-.32),.10+.19*Math.sin(a-.32)];
  const c1=[.36*Math.cos(a-.28),.35*Math.sin(a-.28)];
  const c2=[.72*Math.cos(a-.12),.72*Math.sin(a-.12)];
  const length=.94+.025*Math.sin(i*2.7);
  lock([root,c1,c2,[length*Math.cos(a),length*Math.sin(a)]],.084+.014*Math.sin(a),.034+.025*Math.sin(a),.15+.027*Math.cos(i*1.4),i*.9);
 }
 // Offset, staggered roots begin near the crown, not at the rear hairline.
 // Broader front pieces follow one sweep, with finer tapered tip accents.
 const topPaths=[
  [[-.51,-.23],[-.63,.01],[-.60,.45],[-.70,.64]],
  [[-.40,-.35],[-.49,.01],[-.36,.58],[-.42,.88]],
  [[-.28,-.41],[-.36,-.02],[-.14,.59],[-.13,.96]],
  [[-.14,-.46],[-.18,-.03],[.12,.50],[.17,.96]],
  [[.00,-.45],[.03,-.03],[.34,.46],[.43,.85]],
  [[.17,-.39],[.23,-.04],[.57,.30],[.70,.65]],
  [[.32,-.31],[.42,-.07],[.71,.18],[.91,.37]]
 ];
 topPaths.forEach((p,i)=>lock(p,.103+.012*Math.sin(i*1.9),.057+.023*Math.sin((i+1)*.52),.19+.025*(i%3),i*1.1));
 mesh('Independent_Tapered_Locks',xyz,rgb,idx,.78);
 m.head.add(group);
 let disposed=false;
 return {group,fit(){},setScalpVisible(){},setColor(){},clear(){if(disposed)return;disposed=true;group.removeFromParent();for(const g of geometries)g.dispose();for(const mat of materials)mat.dispose();},dispose(){this.clear();}};
}

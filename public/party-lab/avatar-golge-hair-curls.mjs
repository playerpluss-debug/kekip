// Hair-card prototype: alpha-cut textured ribbons instead of solid tubular locks.
// Original textures generated locally; no third-party models or paid dependencies.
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


// Short curls with individual spiral-shaped ribbon locks and a fitted
// textured undercut. No swept fringe, raised quiff, or repeated crop rows.
export function buildGolgeCurls(T,model){
 const m=measureHead(T,model,'golge'),h=m.rise;
 const center=new T.Vector3(m.center.x,m.middle.y+h*.24,m.center.z);
 const rx=m.size.x*.5,rz=m.size.z*.5,front=m.middle.z>=m.center.z?1:-1;
 const sample=surfaceSampler(T,m.shell,center,Math.max(h,rx,rz));
 const group=new T.Group();group.name='Golge_HairCards_Curls';group.matrix.copy(m.matrix);group.matrixAutoUpdate=false;
 const geometries=[],materials=[],textures=[];
 const dark=new T.Color(0x342923),warm=new T.Color(0x85664e);
 const hash=n=>{const v=Math.sin(n*127.1+91.7)*43758.5453;return v-Math.floor(v);};
 const line=a=>{const f=Math.sin(a),rear=Math.max(0,-f),fore=Math.max(0,f);return 1.56+.70*smooth(.08,.95,rear)-.23*fore+.025*Math.sin(a*7+.8)*fore;};
 function point(x,z){
  const a=Math.atan2(z,x),p=Math.max(.001,Math.min(2.66,Math.hypot(x,z)*line(a)));
  const d=new T.Vector3(rx*Math.sin(p)*Math.cos(a),h*.76*Math.cos(p),front*rz*Math.sin(p)*Math.sin(a)).normalize();
  return {q:sample(d),d};
 }
 // Staggered spiral distribution covers the crown, with shorter curls
 // near the temples and a few uneven curls at the front hairline.
 const locks=[];
 for(let i=0;i<112;i++){
  const a=i*2.39996323+.13*(hash(i+30)-.5);
  const r=.84*Math.sqrt((i+.4)/112);
  locks.push({x:r*Math.cos(a),z:r*Math.sin(a),size:.087+.026*hash(i+13),a:TAU*hash(i+92),hand:hash(i+63)>.45?1:-1,seed:i});
 }
 for(let i=0;i<14;i++){
  const x=-.66+i*.101,z=Math.sqrt(.87*.87-x*x)-.035*hash(i+180);
  locks.push({x,z,size:.084+.018*hash(i+184),a:TAU*hash(i+190),hand:i%2?1:-1,seed:150+i});
 }
 const envelope=(x,z)=>{
  const r=Math.hypot(x,z),edge=1-smooth(.66,1.04,r);
  let relief=0;
  for(const p of locks){const d=Math.hypot(x-p.x,z-p.z)/p.size;if(d<1.25)relief=Math.max(relief,.018*(1-smooth(.12,1.25,d)));}
  return .014+edge*(.080+.018*smooth(-.4,.7,z)+relief);
 };
 function texture(w,ht,fn){
  const data=new Uint8Array(w*ht*4);
  for(let j=0;j<ht;j++)for(let i=0;i<w;i++){const [v,a]=fn((i+.5)/w,(j+.5)/ht);const k=(j*w+i)*4;data[k]=data[k+1]=data[k+2]=Math.round(clamp(v,0,1)*255);data[k+3]=Math.round(clamp(a,0,1)*255);}
  const map=new T.DataTexture(data,w,ht,T.RGBAFormat);map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;textures.push(map);return map;
 }
 const scalpMap=texture(512,256,(u,v)=>{
  const x=u*192,y=v*112,k=Math.floor(x)+Math.floor(y)*193;
  const dot=Math.exp(-((x-Math.floor(x)-.5)**2+(y-Math.floor(y)-.5)**2)/.12);
  return [.80-.28*dot+.13*(hash(k+142)-.5)+.05*Math.sin(x*2+y*3),1];
 });
 scalpMap.wrapS=T.RepeatWrapping;
 const curlMap=texture(128,256,(u,t)=>{
  const edge=smooth(.015,.14,u)*smooth(.015,.14,1-u);
  const phase=u*46+.17*Math.sin(t*10)+.12*Math.sin(t*23);
  const fiber=.5+.5*Math.cos(TAU*phase);
  const strand=.5+.5*Math.cos(TAU*(phase*.43+.24*Math.sin(t*5)));
  const end=.91+.07*hash(Math.floor(u*46)+77);
  return [.66+.17*fiber+.10*strand+.05*Math.sin(t*7),edge*smooth(.0,.07,t)*(1-smooth(end-.06,end,t))];
 });
 function mesh(name,xyz,rgb,uv,idx,map,opts={}){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,4));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({vertexColors:true,map,roughness:.85,metalness:0,side:T.DoubleSide,...opts});
  const obj=new T.Mesh(g,mat);obj.name=name;group.add(obj);geometries.push(g);materials.push(mat);return obj;
 }
 function orient(xyz,idx){
  for(let i=0;i<idx.length;i+=3){
   const a=new T.Vector3().fromArray(xyz,idx[i]*3),b=new T.Vector3().fromArray(xyz,idx[i+1]*3),c=new T.Vector3().fromArray(xyz,idx[i+2]*3);
   if(b.sub(a).cross(c.sub(a)).dot(a.clone().sub(center))<0)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
  }
 }
 // Full scalp coverage and a short, textured taper below the curled top.
 {
  const xyz=[],rgb=[],uv=[],core=[],edge=[],rows=48,cols=144;
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
   const a=k/cols*TAU,v=j/rows,fore=Math.max(0,Math.sin(a)),rear=Math.max(0,-Math.sin(a));
   const limit=1+.095*smooth(.18,.95,rear)-.06*fore;
   const x=v*limit*Math.cos(a),z=v*limit*Math.sin(a),{q,d}=point(x,z);
   q.addScaledVector(d,h*envelope(x,z));
   const fade=smooth(.60,1,v)*(1-.88*fore);
   const color=dark.clone().lerp(warm,.15+.38*fade);
   const alpha=1-smooth(.77+.15*rear+.19*fore,1,v);
   xyz.push(q.x,q.y,q.z);rgb.push(color.r,color.g,color.b,alpha);uv.push(k/cols,v);
  }
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){const a=j*(cols+1)+k,b=a+cols+1;const dst=j/rows<.86?core:edge;dst.push(a,b,a+1,a+1,b,b+1);}
  orient(xyz,core);orient(xyz,edge);
  mesh('Curly_Scalp',xyz,rgb,uv,core,scalpMap);
  mesh('Short_Faded_Sides',xyz,rgb,uv,edge,scalpMap,{transparent:true,depthWrite:false,alphaTest:.025});
 }
 // Each curl is a tapered spiral ribbon with rounded relief. The curls
 // have different directions, radii and inner ends, rather than rows of
 // straight leaf-shaped cards. All roots sit on the continuous scalp.
 {
  const xyz=[],rgb=[],uv=[],idx=[],rows=26,cols=6;
  for(const p of locks){
   const start=xyz.length/3;
   const at=t=>{
    const a=p.a+p.hand*TAU*(.78+.35*hash(p.seed+519))*t;
    const r=p.size*(.98-.79*t);
    return [p.x+r*Math.cos(a),p.z+r*Math.sin(a)];
   };
   for(let j=0;j<=rows;j++){
    const t=j/rows,[x,z]=at(t),a=at(Math.max(0,t-.01)),b=at(Math.min(1,t+.01));
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
    const width=p.size*(.40+.08*hash(p.seed+72))*(.48+.52*smooth(0,.16,t))*(1-.58*smooth(.73,1,t));
    for(let k=0;k<=cols;k++){
     const u=k/cols,f=u*2-1;
     const px=x-dz/len*f*width,pz=z+dx/len*f*width,{q,d}=point(px,pz);
     const lift=(.014+.012*hash(p.seed+401))*smooth(0,.20,t)*(1-.60*smooth(.80,1,t));
     const ridge=.020*(1-f*f)*Math.sin(Math.PI*t)**.75;
     q.addScaledVector(d,h*(envelope(px,pz)+.008+lift+ridge));
     const color=dark.clone().lerp(warm,.16+.045*hash(p.seed+223)+.021*(1-f*f)+.012*Math.sin(t*4));
     xyz.push(q.x,q.y,q.z);rgb.push(color.r,color.g,color.b,1);uv.push(u,t);
    }
   }
   for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){const a=start+j*(cols+1)+k,b=a+cols+1;idx.push(a,b,a+1,a+1,b,b+1);}
  }
  orient(xyz,idx);
  const curls=mesh('Individual_Spiral_Curls',xyz,rgb,uv,idx,curlMap,{alphaTest:.23,roughness:.78});curls.material.alphaToCoverage=true;
 }
 group.userData.hairMethod='compact-spiral-curls';group.userData.cardCount=locks.length;
 m.head.add(group);
 let disposed=false;return {group,fit(){},setScalpVisible(){},setColor(){},clear(){if(disposed)return;disposed=true;group.removeFromParent();for(const g of geometries)g.dispose();for(const mat of materials)mat.dispose();for(const tex of textures)tex.dispose();},dispose(){this.clear();}};
}

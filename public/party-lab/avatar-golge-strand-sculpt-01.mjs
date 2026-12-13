// Gölge natural layers: approved C concept, adapted to the chibi head.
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
 const dark=new T.Color(0x292326),warm=new T.Color(0x624b43);
 const materials=[],geometries=[],textures=[];
 const hairline=a=>{
  const f=Math.sin(a),fore=Math.max(0,f),rear=Math.max(0,-f);
  const side=Math.cos(a);
  const opening=.40*Math.exp(-(side*side)/.12)*fore**4;
  return 1.80+.60*smooth(.02,.90,rear)-.22*fore-opening+.035*fore*side;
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
   const a=k/cols*TAU,v=j/rows;
   const f=Math.max(0,Math.sin(a)),rear=Math.max(0,-Math.sin(a));
   // Recess the front root underlay behind the visible locks. It must not
   // form a broad, painted-on strip across the forehead below their tips.
   const frontZone=smooth(.04,.72,f);
   const templeZone=Math.exp(-((Math.sin(a)-.18)**2)/.12)*(1-frontZone);
   // Keep the exposed forehead and temples free of the dark backing strip.
   // The actual visible locks define the front silhouette.
   const hairlineBreak=.004*Math.sin(13*a+.3);
   const limit=1-frontZone*(.13-hairlineBreak)-.045*templeZone;
   const r=v*limit,{q,d}=point(r*Math.cos(a),r*Math.sin(a));
   q.addScaledVector(d,h*(.004+.010*(1-smooth(.63,.93,v))*(1-.75*f)));
   // A short feather on the forehead, original gradual blend at the back.
   const alpha=1-smooth(.84+.135*frontZone+.075*templeZone,1,v);
   const grain=.5+.5*Math.cos(k*4.3+j*2.2)*Math.cos(k*2.7-j*3.1);
   const c=dark.clone().lerp(warm,.075+.095*grain*smooth(.60,1,v));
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
 const xyz=[],rgb=[],idx=[],uv=[],rings=30,sides=32;
 const cubic=(a,b,c,d,t)=>{const v=1-t;return v*v*v*a+3*v*v*t*b+3*v*t*t*c+t*t*t*d;};
 function lock(path,width,height,shade,phase,finish='blend'){
  const points=[];
  for(let j=0;j<=rings;j++){
   const t=j/rings,x=cubic(...path.map(p=>p[0]),t),z=cubic(...path.map(p=>p[1]),t);
   const {q,d}=point(x,z);
   const fringe=finish==='fringe',layer=finish==='layer';
   const envelope=Math.max(.012,smooth(0,layer?.20:.26,t)*(1-smooth(layer?.58:fringe?.72:.64,1,t))**(layer?.68:fringe?.60:.75));
   // Separate radial thickness and width: thinner at the ends, rather than
   // leaving a visibly pointed solid leaf sitting above the scalp.
   const thickness=envelope*(.55+.45*smooth(.10,.45,t))*(1-.50*smooth(.70,1,t));
   const rootSink=(layer?.014:.018)*(1-smooth(0,.24,t));
   // Keep exposed fringe tips just outside the scalp rather than cutting
   // through it, which creates black, jagged contact marks on the forehead.
   const tipSink=(fringe?0:layer?.013:.025)*smooth(.68,1,t);
   const tipClearance=fringe?.010*smooth(.78,1,t):0;
   const raised=layer?.025*Math.sin(Math.PI*t)**1.5:0;
   const lift=h*(.008+height*thickness*(layer?.49:.34)-rootSink-tipSink+tipClearance+raised);
   points.push({q:q.addScaledVector(d,lift),d,envelope,thickness,t});
  }
  const start=xyz.length/3;
  for(let j=0;j<=rings;j++){
   const {q,d,envelope,thickness,t}=points[j];
   const tangent=points[Math.min(rings,j+1)].q.clone().sub(points[Math.max(0,j-1)].q).normalize();
   const normal=d.clone().addScaledVector(tangent,-d.dot(tangent)).normalize();
   const side=tangent.clone().cross(normal).normalize();
   for(let k=0;k<=sides;k++){
    const a=k/sides*TAU,top=Math.max(0,Math.sin(a));
    const ridgePhase=12*a+.65*Math.sin(Math.PI*t)+phase;
    const line=.5+.5*Math.cos(ridgePhase);
    const groove=1+.040*top*Math.cos(ridgePhase)+.012*top*Math.cos(20*a-.32*t+phase);
    const p=q.clone().addScaledVector(side,h*width*envelope*Math.cos(a))
     .addScaledVector(normal,h*height*thickness*Math.sin(a)*groove);
    const lit=top*(.065*line+.025*(.5+.5*Math.cos(20*a-.32*t+phase)));
    const c=dark.clone().lerp(warm,clamp(shade+lit+.04*Math.sin(Math.PI*t),.04,.48));
    xyz.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b,1);uv.push(k/sides,t);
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
 // C: soft, middle-parted, medium-length layered hair.
 // Low nape layer, directed down with staggered ends.
 for(let i=0;i<19;i++){
  const a=Math.PI+.08+(i+.5)/19*(Math.PI-.16);
  const rootR=.18+.07*Math.sin(i*1.71),end=.96+.035*Math.sin(i*2.14);
  const bend=.12*Math.sin(i*.74);
  lock([[rootR*Math.cos(a-bend),-.10+rootR*Math.sin(a-bend)],
   [.42*Math.cos(a-bend),-.10+.38*Math.sin(a-bend)],
   [.73*Math.cos(a+.04),.77*Math.sin(a+.04)],
   [end*Math.cos(a),end*Math.sin(a)]],.084+.009*Math.sin(i*1.4),.029+.008*Math.cos(i*.8),.12+.025*Math.sin(i*1.7),i*.72);
 }
 // Separate side tiers, with swept tips at the temple and just behind the ear.
 // Endpoints stay within the fitted head domain.
 for(const sign of [-1,1])for(let i=0;i<9;i++){
  const z=.63-i*.155,root=[sign*(.32+.04*Math.sin(i)),z+.04],
   c1=[sign*.55,z+.09],c2=[sign*.80,z-.07],
   end=[sign*(.91-.09*Math.abs(z)),z-.17];
  const norm=Math.hypot(...end);if(norm>.995){end[0]*=.995/norm;end[1]*=.995/norm;}
  lock([root,c1,c2,end],.099+.014*Math.sin(i*1.9),.032+.009*Math.cos(i),.14+.025*Math.sin(i),i*.91+sign,'layer');
 }
 // Two sets of broad, overlapping S-curves start along a narrow part
 // and fan toward the temples. A longer pair forms the curtain fringe.
 // The part is intentionally slightly offset, not perfectly mirrored.
 const layers=[
  [[.045,.56],[.19,.79],[.39,.76],[.47,.83],.095,.068,'fringe'],
  [[.055,.42],[.26,.65],[.50,.68],[.64,.69],.116,.080,'fringe'],
  [[.065,.23],[.30,.52],[.68,.49],[.82,.47],.126,.085,'layer'],
  [[.075,.03],[.34,.29],[.78,.27],[.94,.15],.128,.078,'layer'],
  [[.080,-.18],[.35,.10],[.76,-.07],[.91,-.34],.123,.072,'layer'],
  [[.085,-.36],[.32,-.22],[.67,-.42],[.68,-.72],.113,.059,'layer'],
  [[.085,-.51],[.28,-.46],[.41,-.71],[.33,-.91],.101,.047,'layer']
 ];
 for(const sign of [-1,1])layers.forEach((p,i)=>{
  const path=p.slice(0,4).map(([x,z],j)=>[sign*x-.028*(1-j/3),z+(sign===1?.025:-.018)*j/3]);
  lock(path,p[4]*(sign===1?1.04:.98),p[5]*(sign===1?1.02:.96),.17+.019*(i%3),i*.93+sign,p[6]);
 });
 // Smaller, tapered overlay strands interrupt the broad silhouette and
 // follow the same direction, creating natural layered ends.
 for(const sign of [-1,1]){
  lock([[sign*.13,.64],[sign*.25,.73],[sign*.40,.80],[sign*.51,.80]],.057,.049,.21,sign*.8,'fringe');
  lock([[sign*.22,.25],[sign*.48,.48],[sign*.71,.43],[sign*.84,.34]],.066,.052,.20,sign*1.3,'layer');
  lock([[sign*.23,-.14],[sign*.43,.02],[sign*.70,-.16],[sign*.87,-.45]],.067,.044,.19,sign*2.4,'layer');
 }
 const locks=mesh('Independent_Tapered_Locks',xyz,rgb,idx,.79);
 // Each closed lock has its own longitudinal UV. A fine, periodic bump
 // texture follows the sweep of the lock without adding polygon spikes.
 locks.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const w=256,ht=128,data=new Uint8Array(w*ht*4);
 for(let y=0;y<ht;y++)for(let x=0;x<w;x++){
  const u=(x+.5)/w,t=(y+.5)/ht;
  const drift=.07*Math.sin(TAU*t)+.035*Math.sin(2*TAU*t+.4);
  const a=TAU*u;
  const primary=Math.cos(31*a+drift*TAU);
  const secondary=Math.cos(47*a+.17*Math.sin(TAU*t+.3));
  const irregular=Math.cos(13*a+.35*Math.sin(2*TAU*t));
  const ridge=(.5+.5*primary)**3;
  const value=clamp(.49+.13*(ridge-.35)+.032*secondary+.019*irregular,0,1);
  const k=(y*w+x)*4;data[k]=data[k+1]=data[k+2]=Math.round(value*255);data[k+3]=255;
 }
 const strandBump=new T.DataTexture(data,w,ht,T.RGBAFormat);
 strandBump.wrapS=T.RepeatWrapping;strandBump.wrapT=T.ClampToEdgeWrapping;
 strandBump.magFilter=T.LinearFilter;strandBump.minFilter=T.LinearMipmapLinearFilter;
 strandBump.generateMipmaps=true;strandBump.needsUpdate=true;
 locks.material.bumpMap=strandBump;locks.material.bumpScale=h*.005;
 locks.material.needsUpdate=true;textures.push(strandBump);
 // Weld duplicated ring seam normals, avoiding a bright artificial seam.
 const normals=locks.geometry.attributes.normal;
 for(let i=0;i<xyz.length/3;i+=(rings+1)*(sides+1))for(let j=0;j<=rings;j++){
  const a=i+j*(sides+1),b=a+sides;
  const n=new T.Vector3().fromBufferAttribute(normals,a).add(new T.Vector3().fromBufferAttribute(normals,b)).normalize();
  normals.setXYZ(a,n.x,n.y,n.z);normals.setXYZ(b,n.x,n.y,n.z);
 }
 normals.needsUpdate=true;
 m.head.add(group);
 let disposed=false;
 return {group,fit(){},setScalpVisible(){},setColor(){},clear(){if(disposed)return;disposed=true;group.removeFromParent();for(const g of geometries)g.dispose();for(const mat of materials)mat.dispose();for(const tex of textures)tex.dispose();},dispose(){this.clear();}};
}

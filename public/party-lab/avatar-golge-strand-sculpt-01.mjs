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
 const dark=new T.Color(0x342b28),warm=new T.Color(0x795a46);
 const materials=[],geometries=[],textures=[];
 const hairline=a=>{
  const f=Math.sin(a),fore=Math.max(0,f),rear=Math.max(0,-f);
  const side=Math.cos(a);
  const opening=.26*Math.exp(-((side+.045)**2)/.07)*fore**4;
  return 1.92+.60*smooth(.02,.90,rear)-.32*fore-opening+.025*fore*side;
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
  const xyz=[],rgb=[],idx=[],rows=48,cols=144;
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
   // Low root volume closes crown gaps without changing the perimeter.
   const x=r*Math.cos(a),z=r*Math.sin(a),partX=-.018+.026*z;
   const crownMask=(1-smooth(.52,.76,r))*smooth(.025,.10,Math.abs(x-partX));
   const grainPhase=TAU*(10*z-2.6*Math.abs(x-partX)+.13*Math.sin(8*x));
   const rootRelief=.028*crownMask*(.82+.18*Math.cos(grainPhase));
   q.addScaledVector(d,h*(.004+.010*(1-smooth(.63,.93,v))*(1-.75*f)+rootRelief));
   // A short feather on the forehead, original gradual blend at the back.
   const alpha=1-smooth(.84+.135*frontZone+.075*templeZone,1,v);
   const grain=.5+.5*Math.cos(k*4.3+j*2.2)*Math.cos(k*2.7-j*3.1);
   const c=dark.clone().lerp(warm,.075+.095*grain*smooth(.60,1,v)+.065*crownMask*(.5+.5*Math.cos(grainPhase)));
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
   const fringe=finish==='fringe',layer=finish==='layer',crown=finish==='crown';
   const rootRamp=crown?(.53+.47*smooth(0,.13,t)):smooth(0,layer?.16:.22,t);
   const envelope=Math.max(.012,rootRamp*(1-smooth(crown?.66:layer?.49:fringe?.48:.64,1,t))**(fringe?.94:.78));
   // Separate radial thickness and width: thinner at the ends, rather than
   // leaving a visibly pointed solid leaf sitting above the scalp.
   const thickness=envelope*(.65+.35*smooth(.10,.45,t))*(1-.66*smooth(.67,1,t));
   const rootSink=(crown?0:layer?.009:.018)*(1-smooth(0,.20,t));
   // Keep exposed fringe tips just outside the scalp rather than cutting
   // through it, which creates black, jagged contact marks on the forehead.
   const tipSink=(fringe?0:layer?.013:.025)*smooth(.68,1,t);
   const tipClearance=fringe?.010*smooth(.78,1,t):0;
   // Flatten the mass into wide, shallow overlapping locks, rather than tubes.
   const raised=(crown?.030:layer?.032:fringe?.044:.012)*Math.sin(Math.PI*t)**1.5;
   const flick=layer?.018*smooth(.68,.94,t)*(1-smooth(.94,1,t)):0;
   const lift=h*(.009+height*thickness*.31-rootSink-tipSink+tipClearance+raised+flick+(crown?.030*(1-smooth(.55,1,t)):0));
   points.push({q:q.addScaledVector(d,lift),d,envelope,thickness,t});
  }
  const start=xyz.length/3,fringe=finish==='fringe',layer=finish==='layer',crown=finish==='crown';
  for(let j=0;j<=rings;j++){
   const {q,d,envelope,thickness,t}=points[j];
   const tangent=points[Math.min(rings,j+1)].q.clone().sub(points[Math.max(0,j-1)].q).normalize();
   const normal=d.clone().addScaledVector(tangent,-d.dot(tangent)).normalize();
   const side=tangent.clone().cross(normal).normalize();
   for(let k=0;k<=sides;k++){
    const a=k/sides*TAU,top=Math.max(0,Math.sin(a));
    const ridgePhase=12*a+.65*Math.sin(Math.PI*t)+phase;
    const line=.5+.5*Math.cos(ridgePhase);
    const groove=1+.028*top*Math.cos(ridgePhase)+.009*top*Math.cos(20*a-.32*t+phase);
    const across=Math.cos(a),cap=Math.sin(a);
    const sheetWidth=width*(crown?1.18:layer?1.15:fringe?.91:1.14);
    const sheetDepth=height*(crown?.42:layer?.48:fringe?.52:.52);
    // Shallow camber and slightly offset edge on each sculpted sheet.
    const camber=top*.012*envelope*across*Math.sin(phase+t*2.1);
    const p=q.clone().addScaledVector(side,h*sheetWidth*envelope*across)
     .addScaledVector(normal,h*(sheetDepth*thickness*cap*groove+camber));
    const lit=top*(.085*line+.035*(.5+.5*Math.cos(20*a-.32*t+phase)));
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
 // C natural layers: compact crown, diagonally flowing medium-length locks.
 // Rear has a lower staggered layer and a second overlapping surface layer.
 for(let i=0;i<23;i++){
  const a=Math.PI+.06+(i+.5)/23*(Math.PI-.12);
  const rootR=.15+.07*Math.sin(i*1.71),end=.98+.055*Math.sin(i*2.14);
  const bend=.13*Math.sin(i*.74)+.14;
  lock([[rootR*Math.cos(a-bend),-.13+rootR*Math.sin(a-bend)],
   [.38*Math.cos(a-bend),-.13+.38*Math.sin(a-bend)],
   [.74*Math.cos(a-.15),.77*Math.sin(a-.15)],
   [end*Math.cos(a),end*Math.sin(a)]],.072+.009*Math.sin(i*1.4),.024+.008*Math.cos(i*.8),.13+.024*Math.sin(i*1.7),i*.72);
 }
 // Tiers beside the ears. A smooth arc turns toward the back; different
 // lengths avoid the parallel, chopped-off ends of the first version.
 for(const sign of [-1,1])for(let i=0;i<11;i++){
  const z=.65-i*.128,root=[sign*(.32+.06*Math.sin(i)),z+.07],
   c1=[sign*.55,z+.14],c2=[sign*.82,z-.035],
   end=[sign*(.96-.10*Math.abs(z)),z-.18-.04*Math.sin(i*1.6)];
  const norm=Math.hypot(...end);if(norm>1.025){end[0]*=1.025/norm;end[1]*=1.025/norm;}
  lock([root,c1,c2,end],.075+.012*Math.sin(i*1.9),.026+.008*Math.cos(i),.14+.028*Math.sin(i),i*.91+sign,'layer');
 }
 // C front: a softly lifted asymmetric curtain, with a narrow part and
 // staggered, outward curved tips. Avoid straight dangling rectangular ends.
 const layers=[
  [[.012,.43],[.08,.67],[.21,.82],[.34,.85],.075,.064,'fringe'],
  [[.026,.31],[.17,.58],[.43,.72],[.56,.72],.083,.069,'fringe'],
  [[.018,.13],[.24,.41],[.54,.55],[.76,.52],.100,.076,'layer'],
  [[.019,-.05],[.31,.28],[.67,.39],[.92,.29],.102,.075,'layer'],
  [[.025,-.22],[.35,.11],[.75,.11],[.99,-.09],.108,.071,'layer'],
  [[.018,-.38],[.35,-.02],[.71,-.20],[.91,-.44],.106,.064,'layer'],
  [[.026,-.52],[.29,-.25],[.60,-.48],[.72,-.75],.096,.059,'layer'],
  [[.015,-.64],[.23,-.45],[.38,-.73],[.37,-.96],.089,.049,'layer'],
  [[.023,-.69],[.13,-.61],[.20,-.86],[.12,-.99],.080,.043,'layer']
 ];
 for(const sign of [-1,1])layers.forEach((p,i)=>{
  const path=p.slice(0,4).map(([x,z],j)=>[sign*x-.023*(1-j/3),z+(sign===1?.025:-.035)*j/3]);
  lock(path,p[4]*(sign===1?1.04:.98),p[5]*(sign===1?1.02:.96),.18+.025*Math.sin(i*1.6),i*.93+sign,p[6]);
 });
 // Cover the exposed flat crown using short, interleaved surface locks.
 // These start near the curved part and merge into the main outer sheets.
 // The slight offsets keep the part organic rather than a bare straight stripe.
 for(const sign of [-1,1]){
  // Dense overlapping root sheets: staggered by half a row on each side.
  // Their proximal widths cover the visible flat underlay, and their ends
  // blend into the existing long outer locks. Preserve a narrow curved part.
  for(let i=0;i<13;i++){
   const z=.50-i*.086+(sign===1?.018:-.009);
   const part=-.018+.026*z+.010*Math.sin(4*z);
   const start=part+sign*(.018+.006*Math.sin(i*1.7+sign));
   const end=.48+.055*Math.sin(i*1.3+sign);
   lock([[start,z],[part+sign*.15,z+.035],[sign*.34,z+.13],
    [sign*end,z+.065]],.068+.008*Math.sin(i*1.9),.043+.005*Math.cos(i),
    .17+.020*Math.sin(i*1.7+sign),i*.83+sign,'crown');
  }
  // Two diagonal rear transition pieces cover the flat crown-to-nape join.
  lock([[sign*.045,-.54],[sign*.16,-.63],[sign*.27,-.72],[sign*.39,-.79]],.080,.043,.16,sign*2.8,'crown');
  lock([[sign*.075,-.65],[sign*.18,-.73],[sign*.24,-.83],[sign*.30,-.91]],.064,.039,.16,sign*3.6,'crown');
  lock([[sign*.045,.47],[sign*.105,.68],[sign*.24,.79],[sign*.38,.86]],.026,.034,.23,sign*.8,'fringe');
  lock([[sign*.10,.28],[sign*.27,.49],[sign*.50,.63],[sign*.67,.65]],.037,.036,.22,sign*1.1,'fringe');
  lock([[sign*.14,.07],[sign*.39,.30],[sign*.69,.41],[sign*.88,.31]],.046,.045,.23,sign*1.3,'layer');
  lock([[sign*.16,-.22],[sign*.44,.02],[sign*.73,-.13],[sign*.92,-.30]],.047,.041,.21,sign*2.4,'layer');
  lock([[sign*.14,-.45],[sign*.36,-.30],[sign*.60,-.53],[sign*.66,-.83]],.043,.037,.20,sign*3.1,'layer');
 }
 const locks=mesh('Independent_Tapered_Locks',xyz,rgb,idx,.79);
 // Each closed lock has its own longitudinal UV. A fine, periodic bump
 // texture follows the sweep of the lock without adding polygon spikes.
 locks.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const w=256,ht=128,data=new Uint8Array(w*ht*4),albedo=new Uint8Array(w*ht*4);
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
  const fiber=clamp(.84+.075*primary+.036*secondary+.027*irregular,0,1);
  albedo[k]=albedo[k+1]=albedo[k+2]=Math.round(fiber*255);albedo[k+3]=255;
 }
 const strandBump=new T.DataTexture(data,w,ht,T.RGBAFormat);
 strandBump.wrapS=T.RepeatWrapping;strandBump.wrapT=T.ClampToEdgeWrapping;
 strandBump.magFilter=T.LinearFilter;strandBump.minFilter=T.LinearMipmapLinearFilter;
 strandBump.generateMipmaps=true;strandBump.needsUpdate=true;
 const strandColor=new T.DataTexture(albedo,w,ht,T.RGBAFormat);
 strandColor.wrapS=T.RepeatWrapping;strandColor.wrapT=T.ClampToEdgeWrapping;
 strandColor.magFilter=T.LinearFilter;strandColor.minFilter=T.LinearMipmapLinearFilter;strandColor.generateMipmaps=true;strandColor.needsUpdate=true;
 locks.material.map=strandColor;locks.material.bumpMap=strandBump;locks.material.bumpScale=h*.0025;
 locks.material.needsUpdate=true;textures.push(strandBump,strandColor);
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

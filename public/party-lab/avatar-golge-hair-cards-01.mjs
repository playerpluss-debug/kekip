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


export function buildGolgeHairCards(T,model){
 const m=measureHead(T,model,'golge'),h=m.rise;
 const center=new T.Vector3(m.center.x,m.middle.y+h*.24,m.center.z);
 const rx=m.size.x*.5,rz=m.size.z*.5,front=m.middle.z>=m.center.z?1:-1;
 const sample=surfaceSampler(T,m.shell,center,Math.max(h,rx,rz));
 const group=new T.Group();group.name='Golge_HairCards_01';group.matrix.copy(m.matrix);group.matrixAutoUpdate=false;
 const geometries=[],materials=[],textures=[];
 let cardCount=0;
 const dark=new T.Color(0x302725),warm=new T.Color(0x8b6954);
 const hairline=a=>{
  const f=Math.sin(a),fore=Math.max(0,f),rear=Math.max(0,-f),side=Math.cos(a);
  return 1.85+.55*smooth(.02,.90,rear)-.34*fore-.18*Math.exp(-((side+.035)**2)/.045)*fore**4;
 };
 function point(x,z){
  const a=Math.atan2(z,x),p=Math.max(.001,Math.min(2.76,Math.hypot(x,z)*hairline(a)));
  const d=new T.Vector3(rx*Math.sin(p)*Math.cos(a),h*.76*Math.cos(p),front*rz*Math.sin(p)*Math.sin(a)).normalize();
  return {q:sample(d),d};
 }
 function makeTexture(w,ht,fn){
  const data=new Uint8Array(w*ht*4);
  for(let y=0;y<ht;y++)for(let x=0;x<w;x++){const [v,a]=fn((x+.5)/w,(y+.5)/ht);const k=(y*w+x)*4;data[k]=data[k+1]=data[k+2]=Math.round(clamp(v,0,1)*255);data[k+3]=Math.round(clamp(a,0,1)*255);}
  const tex=new T.DataTexture(data,w,ht,T.RGBAFormat);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;textures.push(tex);return tex;
 }
 const hash=n=>{const v=Math.sin(n*127.1+91.7)*43758.5453;return v-Math.floor(v);};
 // Individual fiber trajectories end at differing lengths. Transparency is
 // encoded in the texture itself, including the fine, irregular tip edge.
 const cardMap=makeTexture(256,512,(u,t)=>{
  const width=1-.44*smooth(.48,1,t),x=(u-.5)/width+.5;
  const flow=.026*Math.sin(t*5.2)+.014*Math.sin(t*11+.7);
  const k=(x+flow)*78,cell=Math.floor(k);let density=0,tone=0;
  for(let j=cell-2;j<=cell+2;j++){
   if(j<0||j>=78)continue;
   const pos=j+.16+.68*hash(j+3),end=.69+.31*hash(j+119),d=Math.abs(k-pos-.16*Math.sin(t*8+j));
   const hair=(1-smooth(.28,.66,d))*(1-smooth(end-.018,end+.018,t));
   density=Math.max(density,hair);tone=Math.max(tone,hair*(.20+.80*hash(j+271)));
  }
  const edge=smooth(.012,.09,x)*smooth(.012,.09,1-x);
  const core=(1-smooth(.66,.94,t))*edge*.98;
  // Tuck the root into the underlying hair, with a gradual emergence.
  const alpha=Math.max(core,density*edge)*smooth(.005,.075,t);
  const shine=.045*Math.sin(2*Math.PI*(t*.72+.1));
  return [.68+.23*tone+.048*Math.cos(k*6.283)+shine,alpha];
 });
 const napeMap=makeTexture(256,512,(u,t)=>{
  const width=1-.18*smooth(.60,1,t),x=(u-.5)/width+.5;
  const k=(x+.012*Math.sin(t*6))*108,cell=Math.floor(k);
  let density=0,tone=0;
  for(let j=cell-2;j<=cell+2;j++){
   if(j<0||j>=108)continue;
   const pos=j+.18+.64*hash(j+3),end=.85+.13*hash(j+119)+.012*Math.sin(j*.29);
   const d=Math.abs(k-pos-.09*Math.sin(t*9+j));
   const fiber=(1-smooth(.30,.72,d))*(1-smooth(end-.035,end+.025,t));
   density=Math.max(density,fiber);tone=Math.max(tone,fiber*(.20+.80*hash(j+271)));
  }
  const edge=smooth(.008,.065,x)*smooth(.008,.065,1-x);
  const core=(1-smooth(.82,.985,t))*edge;
  return [.72+.19*tone+.027*Math.cos(k*TAU),Math.max(core,density*edge)*smooth(.005,.075,t)*(1-smooth(.94,1,t))];
 });
 const rootMap=makeTexture(256,256,(u,t)=>{
  const a=u*TAU,flow=71*a+4*Math.sin(t*5+a);
  return [.76+.07*Math.cos(flow)+.035*Math.cos(113*a-3*t),1];
 });
 rootMap.wrapS=T.RepeatWrapping;
 function mesh(name,xyz,rgb,uv,idx,map,roughness,edge=false,feather=false){
  const g=new T.BufferGeometry();
  // Each material pass receives only the vertices its triangles use.
  // Preserve the original vertex order within each triangle, colors and UVs;
  // avoid duplicating the entire card collection in the nape draw call.
  const remap=new Int32Array(xyz.length/3);remap.fill(-1);
  const positions=[],colors=[],coords=[],indices=[];
  for(const old of idx){
   let next=remap[old];
   if(next===-1){
    next=positions.length/3;remap[old]=next;
    positions.push(xyz[old*3],xyz[old*3+1],xyz[old*3+2]);
    colors.push(rgb[old*4],rgb[old*4+1],rgb[old*4+2],rgb[old*4+3]);
    coords.push(uv[old*2],uv[old*2+1]);
   }
   indices.push(next);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  g.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({vertexColors:true,map,roughness,metalness:0,side:feather?T.FrontSide:T.DoubleSide,alphaTest:feather?.015:edge?.20:0,transparent:feather,depthWrite:!feather});
  const mesh=new T.Mesh(g,mat);mesh.name=name;group.add(mesh);geometries.push(g);materials.push(mat);return mesh;
 }
 // Close-fitted scalp coverage under the cards. It carries directional
 // strand texture, not a flat, glossy surface.
 {
  const xyz=[],rgb=[],uv=[],idx=[],rows=38,cols=128;
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
   const a=k/cols*TAU,v=j/rows,fore=Math.max(0,Math.sin(a));
   const rear=Math.max(0,-Math.sin(a));
   // Keep backing just behind visible locks; a feathered nape replaces
   // the previous opaque, horizontal cutoff.
   const napeCenter=smooth(.22,.95,rear);
   const limit=1-.16*smooth(.05,.72,fore)-.038*rear*Math.cos(a)**2+.128*napeCenter+.006*Math.sin(7*a+.3)*rear;
   const r=v*limit;
   const {q,d}=point(r*Math.cos(a),r*Math.sin(a));
   q.addScaledVector(d,h*.010);
   const c=dark.clone().lerp(warm,.15);
   const alpha=1-smooth(.82+.14*fore+.095*napeCenter,1,v);
   xyz.push(q.x,q.y,q.z);rgb.push(c.r,c.g,c.b,alpha);uv.push(k/cols,v);
  }
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){const a=j*(cols+1)+k,b=a+cols+1;idx.push(a,b,a+1,a+1,b,b+1);}
  const core=[],feather=[];
  for(let i=0;i<idx.length;i+=3){
   const tri=idx.slice(i,i+3);
   const a=new T.Vector3().fromArray(xyz,tri[0]*3),b=new T.Vector3().fromArray(xyz,tri[1]*3),c=new T.Vector3().fromArray(xyz,tri[2]*3);
   if(b.sub(a).cross(c.sub(a)).dot(a.clone().sub(center))<0)[tri[1],tri[2]]=[tri[2],tri[1]];
   (tri.every(k=>rgb[k*4+3]===1)?core:feather).push(...tri);
  }
  mesh('Textured_Scalp',xyz,rgb,uv,core,rootMap,.91);
  mesh('Scalp_Feathered_Nape',xyz,rgb,uv,feather,rootMap,.91,false,true);
 }
 const xyz=[],rgb=[],uv=[],idx=[],napeIdx=[],rows=28,cols=8;
 const cubic=(a,b,c,d,t)=>{const v=1-t;return v*v*v*a+3*v*v*t*b+3*v*t*t*c+t*t*t*d;};
 function card(path,width,lift,shade,phase,kind='outer'){
  cardCount++;
  const at=t=>[cubic(...path.map(p=>p[0]),t),cubic(...path.map(p=>p[1]),t)];
  const start=xyz.length/3;
  for(let j=0;j<=rows;j++){
   const t=j/rows,[x,z]=at(t),a=at(Math.max(0,t-.015)),b=at(Math.min(1,t+.015));
   const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
   const outer=kind==='outer',fringe=kind==='fringe',crown=kind==='crown',fill=kind==='napeFill',nape=kind==='nape'||fill;
   const root=smooth(0,.22,t),envelope=(.09+.91*root)*(1-(nape?.23:.43)*smooth(.49,1,t));
   const baseLift=.006+lift*Math.sin(Math.PI*t)**.85+(outer?.012:crown?.025:0)*smooth(0,.30,t)*(1-smooth(.72,1,t));
   const variation=.012*Math.sin(phase)*Math.sin(Math.PI*t);
   for(let k=0;k<=cols;k++){
    const u=k/cols,f=2*u-1,offset=f*width*envelope;
    let px=x-dz/len*offset,pz=z+dx/len*offset;
    // Keep lower rear ribbons inside a smooth fitted perimeter; the
    // two long hook-shaped side ends must not extend below the nape.
    if(nape){const angle=Math.atan2(pz,px),rear=Math.max(0,-Math.sin(angle));const maxR=fill?.90+.238*smooth(.20,.95,rear):.87+.135*smooth(.20,.96,rear);const rr=Math.hypot(px,pz);if(rr>maxR){px*=maxR/rr;pz*=maxR/rr;}}
    const {q,d}=point(px,pz);
    const camber=(outer?.028:fringe?.034:crown?.018:.012)*(1-f*f)*Math.sin(Math.PI*t);
    const tip=fringe?.026*smooth(.65,.92,t)*(1-.3*smooth(.92,1,t)):outer?.012*smooth(.68,.90,t)*(1-smooth(.90,1,t)):-.009*smooth(.76,1,t);
    const radial=baseLift+variation+camber+tip+.012*f*Math.sin(phase+t*3)*Math.sin(Math.PI*t);
    q.addScaledVector(d,h*(fill?Math.max(.009,radial*(1-.58*smooth(.50,.95,t))+.009):nape?Math.max(-.004,radial*(1-.76*smooth(.48,.94,t))-.008*smooth(.76,1,t)):radial));
    const c=dark.clone().lerp(warm,clamp(shade+.065*Math.sin(Math.PI*t)+.025*f+(nape?.045*smooth(.45,.95,t):0),.06,.40));
    xyz.push(q.x,q.y,q.z);rgb.push(c.r,c.g,c.b,1);uv.push(u,t);
   }
  }
  const target=kind==='nape'||kind==='napeFill'?napeIdx:idx;
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){const a=start+j*(cols+1)+k,b=a+cols+1;target.push(a,b,a+1,a+1,b,b+1);}
 }
 // Short, rounded nape: long rear layers end inside the feathered scalp,
 // while staggered shallow finishing cards soften the edge.
 for(let i=0;i<28;i++){
  const a=Math.PI+.05+(i+.5)/28*(Math.PI-.10),rear=-Math.sin(a);
  const r=.855+.140*smooth(.20,.96,rear)+.018*(hash(i+31)-.5),bend=.10+.10*hash(i+3);
  card([[.17*Math.cos(a),-.16+.16*Math.sin(a)],[.39*Math.cos(a-bend),-.13+.36*Math.sin(a-bend)],[.70*Math.cos(a-.07),.72*Math.sin(a-.07)],[r*Math.cos(a),r*Math.sin(a)]],.083+.017*hash(i+8),.027+.009*hash(i+16),.14+.045*hash(i+80),i*.73,'nape');
 }
 for(let i=0;i<16;i++){
  const a=Math.PI+.19+(i+.5)/16*(Math.PI-.38),rear=-Math.sin(a);
  const r=.88+.118*smooth(.20,.96,rear)+.009*Math.sin(i*1.9);
  card([[.54*Math.cos(a),.54*Math.sin(a)],[.67*Math.cos(a-.05),.67*Math.sin(a-.05)],[.79*Math.cos(a),.79*Math.sin(a)],[r*Math.cos(a),r*Math.sin(a)]],.055+.008*hash(i+183),.013,.16+.026*hash(i+65),i*.93,'nape');
 }
 // Fill the previously exposed central nape with a continuous overlap of
 // fitted short fibers. Extend the center to meet the side perimeter, not
 // the neck. The longer backing stays beneath these textured ribbons.
 for(let i=0;i<24;i++){
  const a=Math.PI+.27+(i+.5)/24*(Math.PI-.54),rear=-Math.sin(a);
  const r=.91+.222*smooth(.20,.96,rear)+.012*(hash(i+280)-.5);
  const bend=.035*Math.sin(i*.86);
  card([[.55*Math.cos(a+bend),.55*Math.sin(a+bend)],
   [.72*Math.cos(a+bend),.72*Math.sin(a+bend)],
   [(.91+.065*smooth(.20,.96,rear))*Math.cos(a),(.91+.065*smooth(.20,.96,rear))*Math.sin(a)],
   [r*Math.cos(a),r*Math.sin(a)]],
   .075+.014*hash(i+305),.019+.006*hash(i+311),.145+.026*hash(i+321),i*.73,'napeFill');
 }
 for(const sign of [-1,1]){
  for(let i=0;i<12;i++){
   const z=.62-i*.111+.028*(hash(i+sign*33)-.5);
   const end=[sign*(.86+.07*hash(i+4)),z-.18-.06*hash(i+7)];
   const isRear=z<-.12,maxR=isRear?.88:1.0;
   const len=Math.hypot(...end);if(len>maxR){end[0]*=maxR/len;end[1]*=maxR/len;}
   card([[sign*.28,z+.02],[sign*.51,z+.16],[sign*.76,z+.015],end],.097+.025*hash(i+7),.035+.015*hash(i+20),.15+.07*hash(i+9),i+sign,isRear?'nape':'base');
  }
  // Fan-shaped diagonal flow. The visible part ends behind the frontal
  // curtain; the rear crown follows a separate, irregular whorl.
  for(let i=0;i<14;i++){
   const z=.54-i*.070+.047*(hash(i+sign*27)-.5)+(sign===1?.023:-.012);
   const f=smooth(-.20,.53,z),part=-.049+.036*Math.sin(z*4.9);
   const sx=part+sign*(.008+.014*hash(i+sign*9)-.085*smooth(.02,.34,-z));
   const ex=sign*(.46+.44*(1-f)+.072*(hash(i+40)-.5));
   const ez=z+.25*f-.25*(1-f)+.065*(hash(i+77)-.5);
   const rootTurn=.10+.07*hash(i+82);
   card([[sx,z],[part+sign*rootTurn,z+.12+.065*Math.sin(i*1.13)],
    [sign*(.31+.28*(1-f)),ez+.17],[ex,ez]],
    .102+.028*hash(i+17),.057+.031*f+.017*hash(i+93),
    .18+.047*hash(i+99),i*.84+sign,'outer');
  }
  // Lower-volume rear crown paths turn down toward the nape, instead of
  // creating a full-length central zipper. Stagger their roots and tips.
  for(let i=0;i<8;i++){
   const z=-.08-i*.061,shift=.055*Math.sin(i*1.8+sign);
   const sx=-.038+sign*(.04+.026*i)+shift;
   const ex=sign*(.46+.041*i),ez=-.43-.047*i;
   card([[sx,z],[sx+sign*.16,z-.09],[ex*.82,ez+.12],[ex,ez]],
    .098+.022*hash(i+53),.046+.012*hash(i+71),.18+.025*hash(i+31),i*1.3+sign,'crown');
  }
  // Hand shaped front and temple waves, with alternating outward flicks.
  const accents=[
   [[.012,.41],[.075,.66],[.25,.79],[.29,.88],.062,.089],
   [[.043,.30],[.18,.58],[.39,.79],[.51,.85],.075,.095],
   [[.08,.20],[.31,.48],[.54,.68],[.72,.68],.089,.085],
   [[.20,.06],[.45,.30],[.68,.46],[.88,.38],.091,.073],
   [[.34,-.10],[.61,.05],[.81,.21],[.97,.12],.078,.065]
  ];
  accents.forEach((p,i)=>card(p.slice(0,4).map(([x,z],j)=>[sign*x-.026*(1-j/3)+(sign===1?.014:-.008)*j/3,z+(sign===1?.037:-.035)*j/3]),p[4],p[5],.225+i*.010,i+sign,'fringe'));
  // Fine connecting ribbons fill the transition beside the part and follow
  // the larger front waves rather than forming a second blunt fringe.
  card([[sign*.025-.028,.48],[sign*.09,.63],[sign*.18,.79],[sign*.25,.90]],.033,.072,.22,sign*2.1,'fringe');
  card([[sign*.07-.028,.22],[sign*.22,.40],[sign*.48,.57],[sign*.66,.65]],.045,.069,.21,sign*3.2,'fringe');
 }
  // Long, shallow off-axis crown overlays cover the rear meeting points.
 // They follow the whorl, with tapered ends instead of blunt cross seams.
 for(let i=0;i<7;i++){
  const x=-.12+i*.046,z=-.13+.025*Math.sin(i*1.7);
  card([[x,z],[x+.055,z-.11],[x+.15,z-.29],[x+.20,z-.52]],
    .061+.013*hash(i+191),.061+.008*hash(i+205),.18+.02*hash(i+63),i*.81,'crown');
 }
 const cards=mesh('Alpha_Textured_Hair_Cards',xyz,rgb,uv,idx,cardMap,.76,true);
 cards.material.alphaToCoverage=true;
 const napeCards=mesh('Soft_Nape_Hair_Cards',xyz,rgb,uv,napeIdx,napeMap,.82,true);
 napeCards.material.alphaToCoverage=true;
 group.userData.hairMethod='alpha-textured-curved-cards';group.userData.cardCount=cardCount;
 m.head.add(group);
 let disposed=false;
 return {group,fit(){},setScalpVisible(){},setColor(){},clear(){if(disposed)return;disposed=true;group.removeFromParent();for(const g of geometries)g.dispose();for(const mat of materials)mat.dispose();for(const tex of textures)tex.dispose();},dispose(){this.clear();}};
}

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
 const dark=new T.Color(0x372d2a),warm=new T.Color(0x94705a);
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
  const core=(1-smooth(.58,.94,t))*edge*.98;
  const alpha=Math.max(core,density*edge);
  const shine=.045*Math.sin(2*Math.PI*(t*.72+.1));
  return [.68+.23*tone+.048*Math.cos(k*6.283)+shine,alpha];
 });
 const rootMap=makeTexture(256,256,(u,t)=>{
  const a=u*TAU,flow=71*a+4*Math.sin(t*5+a);
  return [.76+.07*Math.cos(flow)+.035*Math.cos(113*a-3*t),1];
 });
 rootMap.wrapS=T.RepeatWrapping;
 function mesh(name,xyz,rgb,uv,idx,map,roughness,edge=false){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,4));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({vertexColors:true,map,roughness,metalness:0,side:T.DoubleSide,alphaTest:edge?.27:0,depthWrite:true});
  const mesh=new T.Mesh(g,mat);mesh.name=name;group.add(mesh);geometries.push(g);materials.push(mat);return mesh;
 }
 // Close-fitted scalp coverage under the cards. It carries directional
 // strand texture, not a flat, glossy surface.
 {
  const xyz=[],rgb=[],uv=[],idx=[],rows=38,cols=128;
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
   const a=k/cols*TAU,v=j/rows,fore=Math.max(0,Math.sin(a));
   const limit=1-.16*smooth(.05,.72,fore),r=v*limit;
   const {q,d}=point(r*Math.cos(a),r*Math.sin(a));
   q.addScaledVector(d,h*.010);
   const c=dark.clone().lerp(warm,.15);
   xyz.push(q.x,q.y,q.z);rgb.push(c.r,c.g,c.b,1-smooth(.92,1,v));uv.push(k/cols,v);
  }
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){const a=j*(cols+1)+k,b=a+cols+1;idx.push(a,b,a+1,a+1,b,b+1);}
  mesh('Textured_Scalp',xyz,rgb,uv,idx,rootMap,.91,true);
 }
 const xyz=[],rgb=[],uv=[],idx=[],rows=28,cols=8;
 const cubic=(a,b,c,d,t)=>{const v=1-t;return v*v*v*a+3*v*v*t*b+3*v*t*t*c+t*t*t*d;};
 function card(path,width,lift,shade,phase,kind='outer'){
  const at=t=>[cubic(...path.map(p=>p[0]),t),cubic(...path.map(p=>p[1]),t)];
  const start=xyz.length/3;
  for(let j=0;j<=rows;j++){
   const t=j/rows,[x,z]=at(t),a=at(Math.max(0,t-.015)),b=at(Math.min(1,t+.015));
   const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
   const root=smooth(0,.24,t),envelope=(.12+.88*root)*(1-.50*smooth(.55,1,t));
   const outer=kind==='outer',fringe=kind==='fringe';
   const baseLift=.006+lift*Math.sin(Math.PI*t)**.85+(outer?.012:0)*smooth(0,.30,t)*(1-smooth(.72,1,t));
   const variation=.012*Math.sin(phase)*Math.sin(Math.PI*t);
   for(let k=0;k<=cols;k++){
    const u=k/cols,f=2*u-1,offset=f*width*envelope;
    const {q,d}=point(x-dz/len*offset,z+dx/len*offset);
    const camber=(outer?.043:fringe?.034:.012)*(1-f*f)*Math.sin(Math.PI*t);
    const tip=fringe?.036*smooth(.65,.92,t)*(1-.3*smooth(.92,1,t)):outer?.020*smooth(.68,.90,t)*(1-smooth(.90,1,t)):-.009*smooth(.76,1,t);
    q.addScaledVector(d,h*(baseLift+variation+camber+tip+.012*f*Math.sin(phase+t*3)*Math.sin(Math.PI*t)));
    const c=dark.clone().lerp(warm,clamp(shade+.065*Math.sin(Math.PI*t)+.025*f,.06,.40));
    xyz.push(q.x,q.y,q.z);rgb.push(c.r,c.g,c.b,1);uv.push(u,t);
   }
  }
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){const a=start+j*(cols+1)+k,b=a+cols+1;idx.push(a,b,a+1,a+1,b,b+1);}
 }
 // Back: two interleaved tiers with unequal endpoints, avoiding one
 // hard horizontal edge or a single hanging strip at the nape.
 for(let i=0;i<28;i++){
  const a=Math.PI+.05+(i+.5)/28*(Math.PI-.10),r=.88+.105*hash(i+31),bend=.13+.17*hash(i+3);
  card([[.17*Math.cos(a),-.16+.16*Math.sin(a)],[.39*Math.cos(a-bend),-.13+.36*Math.sin(a-bend)],[.71*Math.cos(a-.12),.72*Math.sin(a-.12)],[r*Math.cos(a),r*Math.sin(a)]],.095+.024*hash(i+8),.032+.014*hash(i+16),.13+.08*hash(i+80),i*.73,'base');
 }
 for(const sign of [-1,1]){
  for(let i=0;i<12;i++){
   const z=.62-i*.111+.028*(hash(i+sign*33)-.5);
   const end=[sign*(.86+.07*hash(i+4)),z-.18-.06*hash(i+7)];
   const len=Math.hypot(...end);if(len>1.0){end[0]/=len;end[1]/=len;}
   card([[sign*.28,z+.02],[sign*.51,z+.16],[sign*.76,z+.015],end],.097+.025*hash(i+7),.035+.015*hash(i+20),.15+.07*hash(i+9),i+sign,'base');
  }
  // The middle part is offset and stops at the crown. Rear roots overlap
  // across it. Alternating wider/shorter curved ribbons break the comb pattern.
  for(let i=0;i<17;i++){
   const z=.55-i*.068+.031*(hash(i+sign*27)-.5)+(sign===1?.012:-.006);
   const f=smooth(-.18,.53,z),part=-.033+.025*Math.sin(z*5.3);
   const sx=part+sign*(.009+.016*hash(i+sign*9)-.095*smooth(.05,.50,-z));
   const ex=sign*(.42+.48*(1-f)+.055*(hash(i+40)-.5)),ez=z+.24*f-.18*(1-f)+.048*(hash(i+77)-.5);
   card([[sx,z],[part+sign*(.18+.055*hash(i+2)),z+.19],[sign*(.35+.24*(1-f)),ez+.095],[ex,ez]],.086+.026*hash(i+17),.058+.034*f+.012*hash(i+93),.18+.09*hash(i+99),i*.84+sign,'outer');
  }
  // Short crown cover cards bridge the back of the part; start staggered
  // underneath the longer layers, rather than meeting in a sawtooth line.
  for(let i=0;i<5;i++){
   const z=-.16-i*.103;
   card([[sign*-.035,z],[sign*.12,z+.01],[sign*.28,z-.08],[sign*.44,z-.21]],.082,.059,.19+.035*hash(i+53),i*1.3+sign,'outer');
  }
  // Hand shaped front and temple waves, with alternating outward flicks.
  const accents=[
   [[.015,.43],[.055,.64],[.22,.82],[.27,.91],.067,.094],
   [[.045,.32],[.18,.56],[.36,.81],[.48,.87],.081,.092],
   [[.08,.20],[.31,.48],[.54,.68],[.72,.68],.089,.085],
   [[.20,.06],[.45,.30],[.68,.46],[.88,.38],.091,.073],
   [[.34,-.10],[.61,.05],[.81,.21],[.97,.12],.078,.065]
  ];
  accents.forEach((p,i)=>card(p.slice(0,4).map(([x,z],j)=>[sign*x-.026*(1-j/3),z+(sign===1?.022:-.018)*j/3]),p[4],p[5],.24+i*.012,i+sign,'fringe'));
 }
 const cards=mesh('Alpha_Textured_Hair_Cards',xyz,rgb,uv,idx,cardMap,.72,true);
 cards.material.alphaToCoverage=true;
 group.userData.hairMethod='alpha-textured-curved-cards';group.userData.cardCount=106;
 m.head.add(group);
 let disposed=false;
 return {group,fit(){},setScalpVisible(){},setColor(){},clear(){if(disposed)return;disposed=true;group.removeFromParent();for(const g of geometries)g.dispose();for(const mat of materials)mat.dispose();for(const tex of textures)tex.dispose();},dispose(){this.clear();}};
}

import {measureHead} from './avatar-head-measurements.mjs?v=2';
// Original preview meshes, not adaptations of the downloaded hairstyles.
export const ORIGINAL_GOLGE_STYLES=Object.freeze({
 shortNatural:{label:'Fade',rows:36,segments:96},
 curtainNatural:{label:'Curtain',rows:44,segments:112}
});
const TAU=2*Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function hairSilhouette(id,a,v){
 const front=Math.sin(a),side=Math.abs(Math.cos(a)),back=Math.max(0,-front);
 if(id==='shortNatural'){
  const fore=Math.max(0,front),nape=smooth(.30,.98,back),temple=smooth(.55,.96,side);
  const limit=1.24+1.04*nape+.31*temple-.14*fore+.024*Math.sin(13*a+.6)+.014*Math.sin(27*a);
  const sweep=.30*smooth(.05,.72,v)*(1-.68*back)*(1-smooth(.77,1,v));
  const quiff=fore*(.65+.35*Math.cos(a-.65));
  return {phi:limit*v,angle:a+sweep,volume:.06*(1-smooth(.60,1,v))+.23*quiff*Math.sin(Math.PI*v)**1.3};
 }
 if(id==='curtainNatural'){
  const fore=Math.max(0,front),part=Math.exp(-Math.pow(Math.cos(a)/.19,2))*fore;
  const bang=Math.exp(-Math.pow((Math.abs(Math.cos(a))-.43)/.28,2))*fore;
  const nape=smooth(.22,.95,back),temple=smooth(.72,1,side);
  const irregular=(.055*Math.sin(a*9+.4)+.035*Math.cos(a*15))*fore;
  const limit=1.34+.98*nape+.16*temple+.36*bang-.30*part+irregular+.013*Math.sin(23*a);
  const sweep=Math.sign(Math.cos(a))*.23*Math.sin(Math.PI*v)*fore;
  return {phi:limit*v,angle:a-sweep,volume:.055+.14*bang*Math.sin(Math.PI*v)+.08*fore*Math.sin(Math.PI*v)};
 }
 throw Error('Unknown original Gölge hairstyle');
}
// Build one spatial index of the posed head. Each hair ray only tests the
// intersected leaf triangles rather than traversing the entire head mesh.
export function buildScalpRayIndex(T,shell){
 const geometry=shell.geometry,attr=geometry.getAttribute('position'),index=geometry.index;
 const vertices=Array.from({length:attr.count},(_,i)=>shell.getVertexPosition(i,new T.Vector3()).clone());
 const count=index?index.count:vertices.length,triangles=[];
 for(let i=0;i+2<count;i+=3){
  const a=vertices[index?index.getX(i):i],b=vertices[index?index.getX(i+1):i+1],c=vertices[index?index.getX(i+2):i+2];
  if(!a||!b||!c)continue;
  const box=new T.Box3().setFromPoints([a,b,c]);
  triangles.push({a,b,c,box,center:box.getCenter(new T.Vector3())});
 }
 function build(items){
  const box=new T.Box3();for(const t of items)box.union(t.box);
  if(items.length<=12)return {box,items};
  const size=box.getSize(new T.Vector3()),axis=size.x>=size.y&&size.x>=size.z?'x':size.y>=size.z?'y':'z';
  items.sort((a,b)=>a.center[axis]-b.center[axis]);
  const mid=items.length>>1;
  return {box,left:build(items.slice(0,mid)),right:build(items.slice(mid))};
 }
 const tree=build(triangles),ray=new T.Ray(),boxHit=new T.Vector3(),triHit=new T.Vector3(),bestHit=new T.Vector3();
 return {cast(origin,direction,target){
  ray.set(origin,direction);let best=Infinity;
  function visit(node){
   if(!ray.intersectBox(node.box,boxHit))return;
   if(!node.box.containsPoint(origin)&&boxHit.distanceToSquared(origin)>best)return;
   if(node.items){for(const {a,b,c} of node.items){if(!ray.intersectTriangle(a,b,c,false,triHit))continue;const d=triHit.distanceToSquared(origin);if(d<best){best=d;bestHit.copy(triHit);}}}
   else{visit(node.left);visit(node.right);}
  }
  visit(tree);return Number.isFinite(best)?target.copy(bestHit):null;
 },triangleCount:triangles.length};
}
export function createOriginalGolgeHair(T,model,id){
 const spec=ORIGINAL_GOLGE_STYLES[id];if(!spec)throw Error('Unknown original Gölge hairstyle');
 const m=measureHead(T,model,'golge'),h=m.rise,rx=m.size.x*.5,rz=m.size.z*.5;
 const center=new T.Vector3(m.center.x,m.middle.y+h*.23,m.center.z);
 const index=buildScalpRayIndex(T,m.shell);
 const direction=new T.Vector3(),origin=new T.Vector3(),point=new T.Vector3(),inward=new T.Vector3();
 function skull(a,phi){
  direction.set(rx*Math.sin(phi)*Math.cos(a),h*.77*Math.cos(phi),rz*Math.sin(phi)*Math.sin(a)).normalize();
  origin.copy(center).addScaledVector(direction,Math.max(rx,rz,h)*5);
  inward.copy(direction).negate();
  if(!index.cast(origin,inward,point))point.set(center.x+rx*.85*Math.sin(phi)*Math.cos(a),center.y+h*.77*Math.cos(phi),center.z+rz*.85*Math.sin(phi)*Math.sin(a));
  return point.clone();
 }
 const xyz=[],uv=[],rgb=[],indices=[];
 const dark=new T.Color(0x33272b),highlight=new T.Color(0x725047),root=new T.Color(0x51403c);
 {
  for(let j=0;j<=spec.rows;j++){
   const t=j/spec.rows;
   for(let k=0;k<=spec.segments;k++){
    const a=k/spec.segments*TAU,p=hairSilhouette(id,a,t),a2=p.angle,phi=Math.max(.0001,p.phi);
    const q=skull(a2,phi),front=Math.max(0,Math.sin(a)),side=Math.abs(Math.cos(a));
    // Sculpt broad connected locks; the individual finer grooves follow their flow.
    const nx=(q.x-center.x)/rx,nz=(q.z-center.z)/rz;
    const phase=id==='shortNatural'?TAU*(2.45*nx+.65*nz+.31*nz*nz):TAU*(2.25*Math.abs(nx)-.55*nz+.28*nz*nz+.18*nx);
    const ridge=(.5+.5*Math.cos(phase))**3,groove=(.5+.5*Math.cos(phase*4))**3;
    const fade=id==='shortNatural'?smooth(.55,.98,t)*(1-.86*front):smooth(.90,1,t)*(.65-.54*front);
    const crest=Math.sin(Math.PI*t)**.65;
    const depth=h*(.006+(p.volume+.057*ridge*crest)*(1-.965*fade)+.009*groove*crest*(1-fade));
    const n=q.clone().sub(center).normalize();q.addScaledVector(n,depth);
    // Curtain ends have their own tapered silhouette instead of a flat helmet edge.
    if(id==='curtainNatural')q.y-=h*.045*smooth(.85,1,t)*front*side*(.6+.4*ridge);
    xyz.push(q.x,q.y,q.z);uv.push(k/spec.segments,t);
    const color=dark.clone().lerp(highlight,.16+.28*ridge+.12*groove);
    color.lerp(root,fade*.34);
    // Use solid short hair with a tapered physical rim. Avoid alphaHash's
    // conspicuous random dots. A subtle fine-grain color variation creates
    // short stubble without modifying the skin.
    const stubble=(.5+.5*Math.sin(91*a+37*t)*Math.sin(61*a-29*t));
    color.multiplyScalar(1+fade*(stubble-.5)*.16);
    const edge=smooth(.975,1,t)*(1-.85*front);
    q.addScaledVector(n,-h*.004*edge);
    xyz[xyz.length-3]=q.x;xyz[xyz.length-2]=q.y;xyz[xyz.length-1]=q.z;
    rgb.push(color.r,color.g,color.b);
    if(j<spec.rows&&k<spec.segments){const a=j*(spec.segments+1)+k,b=a+spec.segments+1;indices.push(a,a+1,b,a+1,b+1,b);}
   }
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 // A small neutral texture retains the existing shared dye material contract.
 const map=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1,T.RGBAFormat);map.needsUpdate=true;
 const mat=new T.MeshStandardMaterial({color:0xffffff,map,vertexColors:true,roughness:.78,metalness:0,side:T.DoubleSide});
 const hair=new T.Mesh(geo,mat);hair.name='Golge_Original_'+id;hair.userData.kekipHairFit='golge-ortak-core-v1';
 const scene=new T.Group();scene.name='Golge_Original_Hair';scene.userData.kekipPivot=center.toArray();scene.add(hair);return scene;
}

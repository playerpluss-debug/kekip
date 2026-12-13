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
  const limit=1.24+.48*back+.16*side-.16*Math.max(0,front);
  const sweep=.38*smooth(.10,.85,v)*(1-.45*back);
  return {phi:limit*v,angle:a+sweep,volume:.085*(1-smooth(.58,1,v))+.10*Math.max(0,front)*Math.sin(Math.PI*v)};
 }
 if(id==='curtainNatural'){
  const fore=Math.max(0,front),part=Math.exp(-Math.pow(Math.cos(a)/.17,2))*fore;
  const bang=Math.exp(-Math.pow((Math.abs(Math.cos(a))-.43)/.26,2))*fore;
  const limit=1.32+.52*back+.36*bang-.36*part;
  const sweep=Math.sign(Math.cos(a))*.24*Math.sin(Math.PI*v)*fore;
  return {phi:limit*v,angle:a-sweep,volume:.075+.14*bang*Math.sin(Math.PI*v)+.07*fore*Math.sin(Math.PI*v)};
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
    const phase=id==='shortNatural'?a*12+2.4*t:a*10+Math.sin(a*2)*1.25-2.2*t;
    const ridge=(.5+.5*Math.cos(phase))**2,groove=(.5+.5*Math.cos(phase*3))**3;
    const fade=id==='shortNatural'?smooth(.59,1,t)*(1-.55*front):smooth(.91,1,t);
    const crest=Math.sin(Math.PI*t)**.65;
    const depth=h*(.012+(p.volume+.085*ridge*crest)*(1-.85*fade)+.010*groove*crest*(1-fade));
    const n=q.clone().sub(center).normalize();q.addScaledVector(n,depth);
    // Curtain ends have their own tapered silhouette instead of a flat helmet edge.
    if(id==='curtainNatural')q.y-=h*.045*smooth(.85,1,t)*front*side*(.6+.4*ridge);
    xyz.push(q.x,q.y,q.z);uv.push(k/spec.segments,t);
    const color=dark.clone().lerp(highlight,.13+.42*ridge+.10*groove);
    color.lerp(root,fade*.55);rgb.push(color.r,color.g,color.b);
    if(j<spec.rows&&k<spec.segments){const a=j*(spec.segments+1)+k,b=a+spec.segments+1;indices.push(a,a+1,b,a+1,b+1,b);}
   }
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 // A small neutral texture retains the existing shared dye material contract.
 const map=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1,T.RGBAFormat);map.needsUpdate=true;
 const mat=new T.MeshStandardMaterial({color:0xffffff,map,vertexColors:true,roughness:.83,metalness:0,side:T.DoubleSide});
 const hair=new T.Mesh(geo,mat);hair.name='Golge_Original_'+id;hair.userData.kekipHairFit='golge-ortak-core-v1';
 const scene=new T.Group();scene.name='Golge_Original_Hair';scene.userData.kekipPivot=center.toArray();scene.add(hair);return scene;
}

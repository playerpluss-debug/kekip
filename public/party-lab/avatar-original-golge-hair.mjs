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
export function createOriginalGolgeHair(T,model,id){
 const spec=ORIGINAL_GOLGE_STYLES[id];if(!spec)throw Error('Unknown original Gölge hairstyle');
 const m=measureHead(T,model,'golge'),h=m.rise,rx=m.size.x*.5,rz=m.size.z*.5;
 const center=new T.Vector3(m.center.x,m.middle.y+h*.23,m.center.z);
 const source=m.shell.geometry,positions=source.getAttribute('position'),posed=new Float32Array(positions.count*3),v=new T.Vector3();
 for(let i=0;i<positions.count;i++){m.shell.getVertexPosition(i,v);v.toArray(posed,i*3);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(posed,3));if(source.index)g.setIndex(source.index.clone());g.computeBoundingSphere();
 const dummy=new T.MeshBasicMaterial({side:T.DoubleSide}),probe=new T.Mesh(g,dummy),ray=new T.Raycaster();probe.updateMatrixWorld(true);
 const direction=new T.Vector3(),origin=new T.Vector3(),point=new T.Vector3();
 function skull(a,phi){
  direction.set(rx*Math.sin(phi)*Math.cos(a),h*.77*Math.cos(phi),rz*Math.sin(phi)*Math.sin(a)).normalize();
  origin.copy(center).addScaledVector(direction,Math.max(rx,rz,h)*5);
  ray.set(origin,direction.clone().negate());const hit=ray.intersectObject(probe,false)[0];
  if(hit)point.copy(hit.point);
  else point.set(center.x+rx*.85*Math.sin(phi)*Math.cos(a),center.y+h*.77*Math.cos(phi),center.z+rz*.85*Math.sin(phi)*Math.sin(a));
  return point.clone();
 }
 const xyz=[],uv=[],rgb=[],indices=[];
 const dark=new T.Color(0x33272b),highlight=new T.Color(0x725047),root=new T.Color(0x51403c);
 try{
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
 }finally{g.dispose();dummy.dispose();}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 // A small neutral texture retains the existing shared dye material contract.
 const map=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1,T.RGBAFormat);map.needsUpdate=true;
 const mat=new T.MeshStandardMaterial({color:0xffffff,map,vertexColors:true,roughness:.83,metalness:0,side:T.DoubleSide});
 const hair=new T.Mesh(geo,mat);hair.name='Golge_Original_'+id;hair.userData.kekipHairFit='golge-ortak-core-v1';
 const scene=new T.Group();scene.name='Golge_Original_Hair';scene.userData.kekipPivot=center.toArray();scene.add(hair);return scene;
}

import {attachHairDye,HAIR_DYES} from './avatar-hair-dyes.mjs?v=1';
export {HAIR_DYES};
// Quaternius CC0 hair pilot. Real mesh geometry; no changes to approved face or rig.
export const HAIR_CATALOG=Object.freeze({
 bunsNatural:{label:'Doğal çift topuz',character:'gece',file:'Gece_Cift_Topuz_Dogal.glb',assetVersion:'08f8d862d310',fitTag:'gece-natural-50-final-v1'},
 longNatural:{label:'Uzun dalgalı',character:'gece',file:'Gece_Uzun_Dalgali.glb',assetVersion:'4133d65fd944',fitTag:'gece-natural-50-final-v1'},
 ponyNatural:{label:'At kuyruğu',character:'gece',file:'Gece_At_Kuyrugu.glb',assetVersion:'98c15f38c318',fitTag:'gece-natural-50-final-v1'},
 bobNatural:{label:'Kısa bob',character:'gece',file:'Gece_Kisa_Bob.glb',assetVersion:'13d9fb745c0c',fitTag:'gece-natural-50-final-v1'},
 messyNatural:{label:'Dağınık katmanlı',character:'golge',file:'Golge_Daginik.glb',assetVersion:'29e3af60a124',fitTag:'golge-ortak-core-v1'},
 curtainNatural:{label:'Orta ayrım (Curtain)',character:'golge',file:'Golge_Orta_Ayrim.glb',assetVersion:'c61d6f018db9',fitTag:'golge-ortak-core-v1'},
 shortNatural:{label:'Modern kesim (Fade)',character:'golge',file:'Golge_Modern_Kisa.glb',assetVersion:'62ad38f2486e',fitTag:'golge-ortak-core-v1'},
 manBunNatural:{label:'Erkek topuzu (Man Bun)',character:'golge',file:'Golge_Topuz.glb',assetVersion:'2d5184f52e54',fitTag:'golge-ortak-core-v1'},
 wolfNatural:{label:'Kurt kesim (Wolf Cut)',character:'golge',file:'Golge_Kurt_Kesim.glb',assetVersion:'2ae50fa0421f',fitTag:'golge-ortak-core-v1'},
 partedNatural:{label:'Yandan ayrılmış (eski)',character:'golge',file:'Golge_Yandan_Ayrilmis.glb',assetVersion:'8fca24fc3923',fitTag:'golge-ortak-core-v1',archived:true},
 long:{label:'Uzun saç (eski)',character:'gece',file:'Hair_Long.glb',archived:true},
 buns:{label:'Çift topuz (eski)',character:'gece',file:'Hair_Buns.glb',archived:true},
 parted:{label:'Yandan ayrılmış (eski)',character:'golge',file:'Hair_SimpleParted.glb',archived:true}
});
// Conservative screenshot-based calibration; final scalp clearance needs visual approval.
export const HAIR_FIT_PRESETS=Object.freeze({
 long:Object.freeze({width:.99,height:.98,depth:1.01,lift:-.03,forward:-.01}),
 buns:Object.freeze({width:.99,height:.96,depth:1.01,lift:-.04,forward:-.02}),
 parted:Object.freeze({width:.99,height:.98,depth:1,lift:-.03,forward:0})
});
export function hairAssetUrl(id,base=import.meta.url){
 const item=Object.hasOwn(HAIR_CATALOG,id)?HAIR_CATALOG[id]:null;
 if(!item)throw Error('Geçersiz saç modeli.');
 const url=new URL('./quaternius-hair/'+item.file,base);
 if(item.assetVersion)url.searchParams.set('asset',item.assetVersion);
 return url;
}
const neutralFit=Object.freeze({width:1,height:1,depth:1,lift:0,forward:0});
export function defaultHairFit(id){return {...(HAIR_FIT_PRESETS[id]||neutralFit)};}
const source=Object.freeze({
 // Actual source head vertex envelopes, measured at matching eye-relative crown bands.
 gece:{eyeY:1.6560454965,top:1.7666438818,bands:[[-.08887842,.08887842,-.11289958,.11192332],[-.08887842,.08887842,-.11289958,.09089371],[-.07421009,.07421009,-.11182830,.08930658],[-.06970242,.06970242,-.10386593,.07380430],[-.05577068,.05577068,-.07087705,.05029076]]},
 golge:{eyeY:1.69857198,top:1.8100767136,bands:[[-.09063515,.09063515,-.10614301,.11516912],[-.09063515,.09063515,-.10614301,.09447611],[-.07396197,.07396197,-.10610291,.09296278],[-.07098388,.07098388,-.08688005,.08181658],[-.05877685,.05877685,-.06496155,.05792241]]}
});
const levels=[-.4,0,.25,.5,.75];
// Smooth interpolation avoids ridges where adjacent crown bands meet.
export function interpolateCrownBand(bands,t){
 if(t<=levels[0])return bands[0].slice();
 if(t>=levels.at(-1))return bands.at(-1).slice();
 const i=levels.findIndex(v=>v>=t),f=(t-levels[i-1])/(levels[i]-levels[i-1]),s=f*f*(3-2*f);
 return bands[i-1].map((v,k)=>v+(bands[i][k]-v)*s);
}
// Local adjustments preserve the original hairstyle and use the measured scalp envelope.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
// Temple/ear collar: use head-relative axes, protect front locks, free ends and crown.
export function bunEarWeight(side,t,frontness){
 return smooth(.54,.91,side)*smooth(-.95,-.48,t)*(1-smooth(.15,.65,t))*
 smooth(-1.30,-.70,frontness)*(1-smooth(.12,.63,frontness));
}
export function refineHairRegion(id,x,z,t,band){
 const [left,right,back,front]=band,halfDepth=(front-back)/2,midZ=(front+back)/2;
 const nz=(z-midZ)/halfDepth;
 let lift=0;
 if(id==='long'){
  // Lift the forward fringe near eye level; leave the long back and ends intact.
  lift=.20*smooth(.50,1.05,nz)*smooth(-.75,-.3,t)*(1-smooth(.25,.8,t));
  if(z>front){z-=(z-front)*.22*smooth(.05,.5,t);}
 }else if(id==='buns'){
  // Reduce only excess volume behind the measured crown, not the buns' attachment.
  if(z<back)z+=(back-z)*.18*smooth(-.35,.15,t);
  const midX=(left+right)/2,halfWidth=Math.max(.0001,(right-left)/2);
  const side=Math.abs(x-midX)/halfWidth;
  const ear=bunEarWeight(side,t,nz);
  // Do not pull the rim deeper than the measured lateral envelope.
  const excess=Math.max(0,Math.abs(x-midX)-halfWidth*1.015);
  x-=Math.sign(x-midX)*Math.min(excess*.62,halfWidth*.075)*ear;
  // Pull the back of the collar slightly forward, without moving the fringe.
  z+=Math.max(0,midZ-z)*.12*ear;
  lift+=.055*ear;
 }else if(id==='parted'){
  // Tuck the projecting rear lower edge, preserving the swept top.
  const nape=smooth(.25,.9,-nz)*(1-smooth(-.15,.40,t))*smooth(-1.7,-1.05,t);
  if(z<back)z+=(back-z)*(.32*(1-smooth(.1,.65,t))*smooth(-1.4,-.8,t)+.20*nape);
  // Round the low, rear hairline rather than moving the swept crown.
  lift=.12*nape;
 }
 return {x,z,lift};
}
// Hairline in eye-relative scalp coordinates. The front is deliberately high;
// the temples remain clear of the ears, and the nape tapers down at the back.
export function scalpHairline(frontness){
 return frontness>=0?.44+.30*smooth(0,1,frontness):.44-.64*smooth(0,1,-frontness);
}
export function clipScalpTriangle(vertices){
 const out=[];
 for(let i=0;i<3;i++){
  const a=vertices[i],b=vertices[(i+1)%3],inside=a.d>=0,next=b.d>=0;
  if(inside)out.push(a);
  if(inside!==next){
   const f=a.d/(a.d-b.d);
   out.push({p:a.p.map((v,k)=>v+(b.p[k]-v)*f),n:a.n.map((v,k)=>v+(b.n[k]-v)*f),d:0});
  }
 }
 return out;
}
const hairLook={
 long:{tint:0x9e8172,scalp:0x594238},
 buns:{tint:0x9e8172,scalp:0x594238},
 parted:{tint:0xa18a79,scalp:0x554339}
};
// Extend only the posterior temple of the bun base down onto the real skull.
// Keep the front temple and the ear-facing side of the hairline unchanged.
export function styleScalpHairline(id,frontness){
 const regular=scalpHairline(frontness);
 if(id!=='buns')return regular;
 const behindEar=smooth(-.98,-.72,frontness)*(1-smooth(-.40,-.08,frontness));
 return regular-.48*behindEar;
}
// A broader root collar than the old envelope-only fit. Actual scalp distance
// limits the correction, so the free bun and the front locks are not dragged.
export function bunCollarContact(gap,t,side,frontness){
 if(!Number.isFinite(gap)||gap<=.025)return 0;
 const region=smooth(.52,.80,side)*smooth(-.85,-.42,t)*(1-smooth(.28,.72,t))*
 smooth(-.97,-.63,frontness)*(1-smooth(-.12,.35,frontness));
 return Math.min(.24,Math.max(0,gap-.045))*.85*region*(1-smooth(.55,.95,gap));
}
function buildScalpGeometry(T,shell,eyeY,rise,center,size,id){
 const pos=shell.geometry.getAttribute('position'),idx=shell.geometry.index;
 const points=[],normals=[],data=[];
 const v=new T.Vector3(),n=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
 for(let i=0;i<pos.count;i++){
  shell.getVertexPosition(i,v);points.push(v.clone());normals.push(new T.Vector3());
 }
 const count=idx?idx.count:pos.count,at=i=>idx?idx.getX(i):i;
 for(let i=0;i+2<count;i+=3){
  const j=at(i),k=at(i+1),l=at(i+2);
  n.crossVectors(a.subVectors(points[k],points[j]),b.subVectors(points[l],points[j]));
  normals[j].add(n);normals[k].add(n);normals[l].add(n);
 }
 const offset=rise*.009;
 for(let i=0;i<points.length;i++){
  const p=points[i],x=(p.x-center.x)/(size.x/2),z=(p.z-center.z)/(size.z/2);
  const frontness=z/Math.max(.0001,Math.hypot(x,z));
  n.copy(normals[i]).normalize();
  // Degenerate triangles must not produce invalid positions.
  if(n.lengthSq()<.1)n.set(x,(p.y-eyeY)/rise,z).normalize();
  data.push({p:p.clone().addScaledVector(n,offset).toArray(),n:n.toArray(),d:(p.y-eyeY)/rise-styleScalpHairline(id,frontness)});
 }
 const vertices=[],normal=[],colors=[];
 for(let i=0;i+2<count;i+=3){
  const poly=clipScalpTriangle([data[at(i)],data[at(i+1)],data[at(i+2)]]);
  for(let j=1;j+1<poly.length;j++)for(const q of [poly[0],poly[j],poly[j+1]]){
   vertices.push(...q.p);normal.push(...n.fromArray(q.n).normalize().toArray());
   const shade=.73+.27*smooth(0,.32,q.d);colors.push(shade,shade,shade);
  }
 }
 if(!vertices.length)throw Error('Saç tabanı için kafa yüzeyi bulunamadı.');
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.computeBoundingSphere();return g;
}
// Contact corrections only affect vertices near the fitted scalp. Free locks,
// tips and the outer crown are deliberately excluded by a smooth distance mask.
export function rootContact(gap,t,frontness,id){
 if(gap<=0||!Number.isFinite(gap))return 0;
 const near=smooth(.012,.045,gap)*(1-smooth(.14,.32,gap));
 const region=smooth(-.35,.08,t)*(1-smooth(.70,1.12,t));
 const fringe=id==='long'?1-.7*smooth(.45,.9,frontness):1;
 return .55*near*region*fringe;
}
// Correct shallow clipping only: deeply embedded vertices may be intentional roots.
export function scalpClearance(gap,t,frontness,id){
 if(!Number.isFinite(gap)||gap>=.008||gap<=-.065)return 0;
 const region=smooth(-.25,.1,t)*(1-smooth(.8,1.15,t));
 const inner=smooth(-.065,-.025,gap);
 const fringe=id==='long'?1-.85*smooth(.45,.9,frontness):1;
 return Math.max(0,.008-gap)*region*inner*fringe;
}
// Exact triangle intersections accelerated by a local bounding-volume tree.
// No per-vertex full-mesh Raycaster traversal or intersection-list sorting.
function buildScalpRayQuery(T,geometry){
 const p=geometry.getAttribute('position'),idx=geometry.index;
 const at=i=>idx?idx.getX(i):i, count=idx?idx.count:p.count;
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3(),boxHit=new T.Vector3();
 const triangles=[];
 for(let i=0;i+2<count;i+=3){
  a.fromBufferAttribute(p,at(i));b.fromBufferAttribute(p,at(i+1));c.fromBufferAttribute(p,at(i+2));
  const bounds=new T.Box3().setFromPoints([a,b,c]);
  triangles.push({i,bounds,center:bounds.getCenter(new T.Vector3())});
 }
 function build(items){
  const bounds=new T.Box3();for(const q of items)bounds.union(q.bounds);
  if(items.length<=12)return {bounds,items};
  const s=bounds.getSize(new T.Vector3()),axis=s.x>=s.y&&s.x>=s.z?'x':s.y>=s.z?'y':'z';
  items.sort((a,b)=>a.center[axis]-b.center[axis]);
  const mid=items.length>>1;return {bounds,left:build(items.slice(0,mid)),right:build(items.slice(mid))};
 }
 const root=build(triangles),ray=new T.Ray();
 return (origin,direction)=>{
  ray.set(origin,direction);let best=Infinity;
  function visit(node){
   if(!ray.intersectBox(node.bounds,boxHit))return;
   if(!node.bounds.containsPoint(origin)&&boxHit.distanceToSquared(origin)>best*best)return;
   if(node.items){for(const q of node.items){
    a.fromBufferAttribute(p,at(q.i));b.fromBufferAttribute(p,at(q.i+1));c.fromBufferAttribute(p,at(q.i+2));
    if(ray.intersectTriangle(a,b,c,false,hit))best=Math.min(best,hit.distanceTo(origin));
   }}else{visit(node.left);visit(node.right);}
  }
  visit(root);return best;
 };
}
function refineScalpContact(T,g,cap,id,target,base,size,rise){
 const preset=defaultHairFit(id);
 const scale=new T.Vector3(base.x*preset.width,base.y*preset.height,base.z*preset.depth);
 const translation=target.clone().add(new T.Vector3(0,preset.lift*rise,preset.forward*size.z));
 const origin=target.clone().add(new T.Vector3(0,.28*rise,0));
 const query=buildScalpRayQuery(T,cap.geometry),v=new T.Vector3(),dir=new T.Vector3();
 const p=g.getAttribute('position'),old=g.getAttribute('color'),colors=new Float32Array(p.count*3);
 cap.updateMatrixWorld(true);
 let adjusted=0,intersections=0,cleared=0;
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).multiply(scale).add(translation);
  const t=(v.y-target.y)/rise;
  dir.copy(v).sub(origin);const distance=dir.length();
  let shade=1;
  if(distance>1e-6&&t>-.45&&t<1.35){
   dir.divideScalar(distance);
   const hitDistance=query(origin,dir);
   if(Number.isFinite(hitDistance)){
    const gap=(distance-hitDistance)/rise;
    const weight=rootContact(gap,t,dir.z,id);
    if(gap<0)intersections++;
    const collar=id==='buns'?bunCollarContact(gap,t,Math.abs(dir.x),dir.z):0;
    const inward=Math.min(Math.max(gap*weight,collar),Math.max(0,gap-.018));
    const outward=scalpClearance(gap,t,dir.z,id);
    if(inward>0||outward>0){
     v.addScaledVector(dir,(outward-inward)*rise);
     v.sub(translation).divide(scale);p.setXYZ(i,v.x,v.y,v.z);
     if(inward>0)adjusted++;
     if(outward>0)cleared++;
    }
    if(gap>=-.025)shade=1-.16*(1-smooth(.025,.28,Math.max(0,gap)))*smooth(-.42,.05,t);
   }
  }
  colors[i*3]=(old?old.getX(i):1)*shade;
  colors[i*3+1]=(old?old.getY(i):1)*shade;
  colors[i*3+2]=(old?old.getZ(i):1)*shade;
 }
 p.needsUpdate=true;g.setAttribute('color',new T.BufferAttribute(colors,3));
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 return {adjusted,intersections,cleared};
}
function styleHairMaterial(material,id){
 for(const m of [].concat(material)){
  if(m.color)m.color.multiply(new m.color.constructor(hairLook[id].tint));
  if('roughness' in m)m.roughness=.88;
  if('metalness' in m)m.metalness=0;
  if('clearcoat' in m)m.clearcoat=0;
  if('envMapIntensity' in m)m.envMapIntensity=.35;
  m.vertexColors=true;
  m.needsUpdate=true;
 }
}
export function disposeHairAsset(scene){
 const gs=new Set(),ms=new Set(),ts=new Set();
 scene?.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of [].concat(o.material??[])){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});
 gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());
}
function bindLegacyHair(T,model,character){
 const ref=source[character],root=character==='gece'?model.getObjectByName('Gece_Natural_50'):model;
 const shell=root?.getObjectByName('head_neck_implicit'),p=shell?.geometry?.getAttribute('position');
 const head=shell?.skeleton?.bones.find(b=>b.name==='head')||model.getObjectByName('head');
 if(!ref||!p||!head?.isBone)throw Error('Onaylı kafa veya kafa kemiği bulunamadı.');
 model.updateWorldMatrix(true,true);
 shell.skeleton?.update();
 const inv=shell.matrixWorld.clone().invert(),eyes=['eye_L','eye_R'].map(n=>root.getObjectByName(n));
 if(eyes.some(e=>!e?.isMesh))throw Error('Göz hizası bulunamadı.');
 const eyeY=eyes.reduce((sum,e)=>sum+new T.Box3().setFromObject(e,true).getCenter(new T.Vector3()).applyMatrix4(inv).y,0)/2;
 const v=new T.Vector3(),box=new T.Box3();
 let top=-Infinity;
 const read=i=>shell.getVertexPosition(i,v);
 for(let i=0;i<p.count;i++)top=Math.max(top,read(i).y);
 const eyeToTop=top-eyeY,sourceRise=ref.top-ref.eyeY;
 if(!Number.isFinite(eyeToTop)||eyeToTop<=.001)throw Error('Kafa yüksekliği geçersiz.');
 const crown=levels.map(()=>new T.Box3());
 for(let i=0;i<p.count;i++){read(i);const t=(v.y-eyeY)/eyeToTop;for(let k=0;k<levels.length;k++)if(t>=levels[k])crown[k].expandByPoint(v);}
 box.copy(crown[0]);const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>.001&&n<5)||crown.some(b=>b.isEmpty()))throw Error('Kafa ölçüleri geçersiz.');
 const targetBands=crown.map(b=>[b.min.x,b.max.x,b.min.z,b.max.z]);
 const target=new T.Vector3(center.x,eyeY,center.z),s0=ref.bands[0];
 const base=new T.Vector3(size.x/(s0[1]-s0[0])*1.025,eyeToTop/sourceRise*1.015,size.z/(s0[3]-s0[2])*1.025);
 const origin=new T.Vector3((s0[0]+s0[1])/2,ref.eyeY,(s0[2]+s0[3])/2);
 function fitGeometry(g,id){
  const a=g.getAttribute('position');
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i),t=(y-ref.eyeY)/sourceRise;
   const s=interpolateCrownBand(ref.bands,t),d=interpolateCrownBand(targetBands,t);
   const sx=(d[1]-d[0])/(s[1]-s[0])*1.025,sz=(d[3]-d[2])/(s[3]-s[2])*1.025;
   const xx=(x-(s[0]+s[1])/2)*sx+(d[0]+d[1])/2;
   const zz=(z-(s[2]+s[3])/2)*sz+(d[2]+d[3])/2;
   const regional=refineHairRegion(id,xx,zz,t,d);
   a.setXYZ(i,(regional.x-target.x)/base.x,y-origin.y+regional.lift*eyeToTop/base.y,(regional.z-target.z)/base.z);
  }
  a.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 }
 const group=new T.Group();group.name='Quaternius_Hair_Pilot';group.matrixAutoUpdate=false;
 group.matrix.copy(head.matrixWorld).invert().multiply(shell.matrixWorld);head.add(group);
 let asset=null,mesh=null,scalp=null,disposed=false,contactReport={adjusted:0,intersections:0,cleared:0};
 function clear(){contactReport={adjusted:0,intersections:0,cleared:0};if(scalp){scalp.removeFromParent();scalp.geometry.dispose();scalp.material.dispose();scalp=null;}if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh=null;}if(asset){disposeHairAsset(asset);asset=null;}}
 function fit({width=1,height=1,depth=1,lift=0,forward=0}={}){
  if(![width,height,depth].every(n=>Number.isFinite(n)&&n>=.75&&n<=1.35)||![lift,forward].every(n=>Number.isFinite(n)&&Math.abs(n)<=.35))throw Error('Saç ayarı geçersiz.');
  if(!mesh)return;
  mesh.scale.set(base.x*width,base.y*height,base.z*depth);
  mesh.position.copy(target).add(new T.Vector3(0,lift*eyeToTop,forward*size.z));
 }
 function mount(id,scene){
  if(disposed||HAIR_CATALOG[id]?.character!==character)throw Error('Bu saç karakterle uyumlu değil.');
  scene.updateMatrixWorld(true);const meshes=[];scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
  if(meshes.length!==1||meshes[0].isSkinnedMesh||!meshes[0].geometry?.getAttribute('position'))throw Error('Tek parça saç GLB dosyası gerekli.');
  const src=meshes[0],g=src.geometry.clone();
  g.applyMatrix4(src.matrixWorld);g.computeBoundingBox();
  const dim=g.boundingBox.getSize(new T.Vector3());
  if(![dim.x,dim.y,dim.z].every(n=>Number.isFinite(n)&&n>.03&&n<.5)){g.dispose();throw Error('Kaynak saç ölçüsü beklenen aralıkta değil.');}
  let scalpGeo;
  try{fitGeometry(g,id);scalpGeo=buildScalpGeometry(T,shell,eyeY,eyeToTop,center,size,id);}
  catch(error){g.dispose();scalpGeo?.dispose();throw error;}
  const cap=new T.Mesh(scalpGeo,new T.MeshStandardMaterial({color:hairLook[id].scalp,roughness:.95,metalness:0,vertexColors:true,side:T.DoubleSide}));
  let count;
  try{count=refineScalpContact(T,g,cap,id,target,base,size,eyeToTop);}
  catch(error){g.dispose();scalpGeo.dispose();cap.material.dispose();throw error;}
  cap.material.side=T.FrontSide;cap.material.needsUpdate=true;
  styleHairMaterial(src.material,id);
  const next=new T.Mesh(g,src.material);next.name='Hair_'+id;
  cap.name='Hair_Scalp_'+id;
  clear();contactReport=count;asset=scene;mesh=next;scalp=cap;group.add(cap,next);fit(defaultHairFit(id));
 }
 return Object.freeze({mount,clear,fit,group,get contactCount(){return contactReport.adjusted;},get contactReport(){return {...contactReport};},setScalpVisible(value){if(scalp)scalp.visible=!!value;},report:{size:size.toArray(),eyeY,eyeToTop,scale:base.toArray(),targetBands,sourceBands:ref.bands},dispose(){if(disposed)return;clear();group.removeFromParent();disposed=true;}});
}

// Authored hair: bind character-specific donor-local vertices directly to the approved head.
// No scalp scan, per-vertex fit, cloned geometry, secondary cap or normal recomputation.
export function bindQuaterniusHair(T,model,character){
 let legacy=null,active=null,ready=null,disposed=false,dye=null,dyeId='original';
 function setColor(id){if(!Object.hasOwn(HAIR_DYES,id))throw Error('Geçersiz saç rengi.');dyeId=id;dye?.set(id);}
 const zeroReport=()=>({adjusted:0,intersections:0,cleared:0});
 function clearReady(){
  if(!ready)return;
  ready.group.removeFromParent();disposeHairAsset(ready.scene);ready=null;
 }
 function clear(){
  clearReady();legacy?.clear();active=null;dye=null;
 }
 function fit(settings={}){
  if(disposed)return;
  if(!ready){if(active)legacy?.fit(settings);return;}
  const {width=1,height=1,depth=1,lift=0,forward=0}=settings;
  if(![width,height,depth].every(n=>Number.isFinite(n)&&n>=.75&&n<=1.35)||
     ![lift,forward].every(n=>Number.isFinite(n)&&Math.abs(n)<=.35))throw Error('Saç ayarı geçersiz.');
  const p=ready.pivot;
  ready.adjust.scale.set(width,height,depth);
  ready.adjust.position.set(p.x*(1-width),p.y*(1-height)+lift*.25,p.z*(1-depth)+forward*.42);
 }
 function mount(id,scene){
  if(disposed||HAIR_CATALOG[id]?.character!==character)throw Error('Bu saç karakterle uyumlu değil.');
  if(!HAIR_CATALOG[id].fitTag){
   const next=legacy||bindLegacyHair(T,model,character);
   try{next.mount(id,scene);}catch(error){if(!legacy)next.dispose();throw error;}
   legacy=next;clearReady();active=id;dye=attachHairDye(T,legacy.group);dye.set(dyeId);return;
  }
  const root=character==='gece'?model.getObjectByName('Gece_Natural_50'):model;
  const shell=root?.getObjectByName('head_neck_implicit');
  const head=model.getObjectByName('head');
  if(!shell?.isMesh||!head?.isBone)throw Error('Onaylı karakter kafa bağlantısı bulunamadı.');
  const meshes=[];scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
  const src=meshes[0],g=src?.geometry;
  if(meshes.length!==1||src.isSkinnedMesh||src.userData.kekipHairFit!==HAIR_CATALOG[id].fitTag||
     !g?.getAttribute('position')||!g?.getAttribute('uv')||!g.index||!src.material?.map)
     throw Error('Bu karaktere özel hazırlanmış saç GLB dosyası gerekli.');
  g.computeBoundingBox();const size=g.boundingBox.getSize(new T.Vector3());
  if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>.075&&n<1.2))throw Error('Final saç ölçüsü geçersiz.');
  model.updateWorldMatrix(true,true);
  const group=new T.Group();group.name=character+'_PreFitted_Hair';group.matrixAutoUpdate=false;
  group.matrix.copy(head.matrixWorld).invert().multiply(shell.matrixWorld);
  const adjust=new T.Group();adjust.name='Hair_Fit_Adjust';group.add(adjust);adjust.add(scene);
  const next={group,adjust,scene,pivot:Array.isArray(scene.userData.kekipPivot)?new T.Vector3(...scene.userData.kekipPivot):character==='gece'?new T.Vector3(0,1.28,-.04):new T.Vector3(0,.02,.005)};
  clearReady();legacy?.clear();head.add(group);ready=next;active=id;fit();dye=attachHairDye(T,group,{authored:true});dye.set(dyeId);
 }
 return Object.freeze({
  mount,clear,fit,setColor,
  get group(){return ready?ready?.group:legacy?.group;},
  get contactCount(){return ready?0:legacy?.contactCount||0;},
  get contactReport(){return ready?zeroReport():legacy?.contactReport||zeroReport();},
  get report(){return ready?{preFitted:true}:legacy?.report;},
  setScalpVisible(value){if(!ready)legacy?.setScalpVisible(value);},
  dispose(){if(disposed)return;clearReady();legacy?.dispose();legacy=null;active=null;dye=null;disposed=true;}
 });
}

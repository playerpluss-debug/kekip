// V79: opt-in GLB bridge. The city retains ownership of world position and collisions.
// The GLB clips encode direction on the root; do not apply an additional yaw.
export const GECE_MODEL_URL=new URL('./gece/Gece_V73_Uzak.glb?asset=e21343f17eb8bcb123865b5eccc11c41520ef3b9cadd27b77304516460c703d2',import.meta.url).href;
export const GECE_ASSET=Object.freeze({bytes:9199576,sha256:'e21343f17eb8bcb123865b5eccc11c41520ef3b9cadd27b77304516460c703d2',animations:288,bones:42});
export function validateGeceBytes(buffer){
 const v=new DataView(buffer);
 if(v.byteLength!==GECE_ASSET.bytes||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==v.byteLength||v.getUint32(16,true)!==0x4e4f534a)throw Error('Invalid Gece V73 GLB');
 const n=v.getUint32(12,true);
 if(n>v.byteLength-20)throw Error('Invalid JSON chunk');
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 if(json.animations?.length!==GECE_ASSET.animations||json.skins?.[0]?.joints?.length!==GECE_ASSET.bones)throw Error('Wrong Gece version');
 const names=new Set(json.animations.map(a=>a.name));
 for(const action of Object.keys(actions))for(let i=0;i<8;i++)if(!names.has(clipName(action,i*Math.PI/4)))throw Error('Missing directional clip '+action);
 if(!names.has('Gece_Idle_Gaze_Blink'))throw Error('Missing facial animation');
 return json;
}
// Loader is injected by the host so its Three.js version stays consistent.
// An absent or corrupt asset must not disable the existing city avatar.
export async function loadGeceCityActor({THREE,loader,url=GECE_MODEL_URL,signal,fetchImpl=globalThis.fetch,cryptoImpl=globalThis.crypto,...options}={}){
 if(!loader?.parseAsync||typeof fetchImpl!=='function'||!cryptoImpl?.subtle)throw Error('Gece loader requires GLTFLoader and secure SHA-256 support');
 const started=performance.now();
 const response=await fetchImpl(url,{signal});
 if(!response.ok)throw Error('Gece asset HTTP '+response.status);
 const buffer=await response.arrayBuffer();
 const bytesReady=performance.now();
 validateGeceBytes(buffer);
 const digest=Array.from(new Uint8Array(await cryptoImpl.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('');
 if(digest!==GECE_ASSET.sha256)throw Error('Gece asset hash mismatch');
 if(signal?.aborted)throw new Error('Gece loading cancelled');
 const verified=performance.now();
 // Only the verified V73 asset can enter this per-Three cache. Never share
 // mixers or scene nodes. GLTFLoader's plugin hook runs before track decoding.
 const plugin=options.commonFaceBody&&loader.register&&loader.unregister?cityClipPlugin(THREE):null;
 let gltf;
 if(plugin)loader.register(plugin);
 try{gltf=await loader.parseAsync(buffer,new URL('.',url).href);}
 finally{if(plugin)loader.unregister(plugin);}
 const parsed=performance.now();
 const geometryStages={};let stageStart=parsed;
 const profileStage=name=>{const t=performance.now();geometryStages[name]=t-stageStart;stageStart=t;};
 const actor=createGeceCityActor({THREE,gltf,...options,profileStage});
 profileStage('finalize');
 const loadTiming={fetchMs:bytesReady-started,verifyMs:verified-bytesReady,parseMs:parsed-verified,geometryMs:performance.now()-parsed,geometryStages:Object.freeze(geometryStages)};
 if(signal?.aborted){actor.dispose();throw new Error('Gece loading cancelled');}
 return withActorLoadTiming(actor,loadTiming);
}
// Actor factories deliberately return frozen facades. Add diagnostics to
// a fresh immutable facade, preserving existing methods and descriptors.
export function withActorLoadTiming(actor,timing){
 return Object.freeze(Object.create(Object.getPrototypeOf(actor),{
  ...Object.getOwnPropertyDescriptors(actor),
  loadTiming:{value:Object.freeze({...timing}),enumerable:true}
 }));
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=(x,n)=>((x%n)+n)%n;
const actions=Object.freeze({idle:'IdleBreath',walk:'Walk',run:'Run',jump:'Jump',runJump:'RunJump_Straight',sit:'SitDown',seated:'SeatedIdle',stand:'StandUp',carry:'CarryHold',pickup:'PickUp',putdown:'PutDown',cast:'FishCast',wait:'FishWait',reel:'FishReel',fishEnd:'FishEnd',wave:'Wave',clap:'Clap',cheer:'Cheer',dance:'Dance'});
const cityClips=new WeakMap();
const usedClips=new Set(['Gece_Idle_Gaze_Blink']);
for(const action of Object.keys(actions))for(let d=0;d<8;d++)usedClips.add(clipName(action,d*Math.PI/4));
function cityClipPlugin(THREE){
 let cache=cityClips.get(THREE);
 if(!cache)cityClips.set(THREE,cache=new Map());
 return parser=>({name:'KEKIP_city_clips',loadAnimation(index){
  const name=parser.json.animations[index].name;
  if(!usedClips.has(name))return Promise.resolve(null);
  if(!cache.has(name)){
   const task=parser.loadAnimation(index).catch(error=>{cache.delete(name);throw error;});
   cache.set(name,task);
  }
  return cache.get(name);
 }});
}
const loops=new Set(['idle','walk','run','seated','carry','wait']);
export function clipName(action,yaw){
 if(!Object.hasOwn(actions,action)||!Number.isFinite(yaw))throw new RangeError('Invalid Gece action or yaw');
 const d=wrap(Math.round(yaw*4/Math.PI),8)*45;
 return 'Body_'+actions[action]+'_'+String(d).padStart(3,'0');
}
// Exact nearest-neighbor search for immutable vertex positions within one repair pass.
// Order equal distances by original vertex index, just like the ascending scan.
export function createVertexNeighborSearch(position,indices){
 const points=Array.from(indices,j=>({j,x:position.getX(j),y:position.getY(j),z:position.getZ(j)}));
 const axes=['x','y','z'];
 function build(list,depth=0){
  if(!list.length)return null;
  const axis=axes[depth%3];list.sort((a,b)=>a[axis]-b[axis]||a.j-b.j);
  const mid=list.length>>1;return {point:list[mid],axis,left:build(list.slice(0,mid),depth+1),right:build(list.slice(mid+1),depth+1)};
 }
 const root=build(points);
 return (x,y,z,k=4)=>{
  const q={x,y,z},nearest=[];
  function visit(node){
   if(!node)return;
   const p=node.point,delta=q[node.axis]-p[node.axis],near=delta<0?node.left:node.right,far=delta<0?node.right:node.left;
   visit(near);
   const d=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2;
   if(nearest.length<k||d<nearest[k-1].d||d===nearest[k-1].d&&p.j<nearest[k-1].j){
    let i=nearest.length;while(i>0&&(d<nearest[i-1].d||d===nearest[i-1].d&&p.j<nearest[i-1].j))i--;
    nearest.splice(i,0,{j:p.j,d});if(nearest.length>k)nearest.pop();
   }
   if(nearest.length<k||delta*delta<=nearest[k-1].d)visit(far);
  }
  visit(root);return nearest;
 };
}
// Normalize each seam vertex once, preserving the original summation order
// and angular threshold; do not round intermediate normals.
// The original weighted radius passes use Math.hypot for accepted samples.
// Reject clearly outside points with a cheap squared-distance check first.
// A conservative floating-point margin preserves all boundary decisions.
export function boundedRadiusDistance(dx,dy,dz,radius){
 const squared=dx*dx+dy*dy+dz*dz,limit=radius*radius;
 return squared>limit*(1+1e-12)?Infinity:Math.hypot(dx,dy,dz)/radius;
}
// Immutable normal field for one repair pass. Preserve the old cell/vertex
// traversal order, the exact sqrt and each floating-point accumulation.
export function createWeightedNormalField(position,normal,weight,radius){
 const cells=new Map(),key=(x,y,z)=>x+':'+y+':'+z;
 const cell=(x,y,z)=>[Math.floor(x/radius),Math.floor(y/radius),Math.floor(z/radius)];
 for(let i=0;i<position.count;i++){
  if(weight.getX(i)<.65)continue;
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i),k=key(...cell(x,y,z));
  if(!cells.has(k))cells.set(k,[]);
  cells.get(k).push(x,y,z,normal.getX(i),normal.getY(i),normal.getZ(i));
 }
 for(const [k,v] of cells)cells.set(k,Float64Array.from(v));
 const neighborhoods=new Map(),samples=new Map(),r2=radius*radius;
 return (x,y,z)=>{
  const sampleKey=key(x,y,z),cached=samples.get(sampleKey);
  if(cached)return cached;
  const [cx,cy,cz]=cell(x,y,z),ck=key(cx,cy,cz);
  let buckets=neighborhoods.get(ck);
  if(!buckets){
   buckets=[];
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
    const bucket=cells.get(key(cx+a,cy+b,cz+c));if(bucket)buckets.push(bucket);
   }
   if(neighborhoods.size<4096)neighborhoods.set(ck,buckets);
  }
  let sx=0,sy=0,sz=0,total=0;
  for(const bucket of buckets)for(let i=0;i<bucket.length;i+=6){
   const dx=x-bucket[i],dy=y-bucket[i+1],dz=z-bucket[i+2],squared=dx*dx+dy*dy+dz*dz;
   if(squared>r2*(1+1e-12))continue;
   const d=Math.sqrt(squared)/radius;if(d>=1)continue;
   const w=(1-d)**2;sx+=bucket[i+3]*w;sy+=bucket[i+4]*w;sz+=bucket[i+5]*w;total+=w;
  }
  const result=[sx,sy,sz,total];
  if(samples.size<65536)samples.set(sampleKey,result);
  return result;
 };
}
// Packed immutable samples for lid seam color and nearest skin position.
// Retain original cell order and strict first-match tie behavior.
export function createWeightedLidField(position,color,weight,radius){
 const cells=new Map(),key=(x,y,z)=>x+':'+y+':'+z,cell=(x,y,z)=>[Math.floor(x/radius),Math.floor(y/radius),Math.floor(z/radius)];
 for(let i=0;i<position.count;i++){
  const r=color.getX(i),g=color.getY(i);
  if(weight.getX(i)<.7||r<.38||r-g<.025)continue;
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i),k=key(...cell(x,y,z));
  if(!cells.has(k))cells.set(k,[]);
  cells.get(k).push(x,y,z,r,g,color.getZ(i),i);
 }
 for(const [k,v] of cells)cells.set(k,Float64Array.from(v));
 const neighborhoods=new Map(),samples=new Map(),r2=radius*radius;
 return (x,y,z)=>{
  const sampleKey=key(x,y,z),cached=samples.get(sampleKey);if(cached)return cached;
  const [cx,cy,cz]=cell(x,y,z),ck=key(cx,cy,cz);
  let buckets=neighborhoods.get(ck);
  if(!buckets){
   buckets=[];
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const bucket=cells.get(key(cx+a,cy+b,cz+c));if(bucket)buckets.push(bucket);}
   if(neighborhoods.size<4096)neighborhoods.set(ck,buckets);
  }
  let r=0,g=0,b=0,total=0,best=Infinity,near=-1;
  for(const bucket of buckets)for(let i=0;i<bucket.length;i+=7){
   const dx=x-bucket[i],dy=y-bucket[i+1],dz=z-bucket[i+2],squared=dx*dx+dy*dy+dz*dz;
   if(squared>r2*(1+1e-12))continue;
   const d=Math.sqrt(squared);if(d>=radius)continue;
   if(d<best){best=d;near=bucket[i+6];}
   const w=(1-d/radius)**2;r+=bucket[i+3]*w;g+=bucket[i+4]*w;b+=bucket[i+5]*w;total+=w;
  }
  const result=[r,g,b,total,best,near];
  if(samples.size<32768)samples.set(sampleKey,result);
  return result;
 };
}
// Immutable packed palette; retain exact sample order and Math.hypot weights.
export function createSkinPaletteSampler(position,base,stride,indices,radius,palette){
 const bins=new Map(),key=(x,y,z)=>x+':'+y+':'+z,cell=(x,y,z)=>[Math.floor(x/radius),Math.floor(y/radius),Math.floor(z/radius)];
 for(const i of indices){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i),k=key(...cell(x,y,z)),j=i*stride;
  if(!bins.has(k))bins.set(k,[]);
  bins.get(k).push(x,y,z,base[j],base[j+1],base[j+2]);
 }
 for(const [k,v] of bins)bins.set(k,Float64Array.from(v));
 const neighborhoods=new Map(),samples=new Map();
 return q=>{
  const sampleKey=key(q.x,q.y,q.z),cached=samples.get(sampleKey);if(cached)return cached;
  const [x,y,z]=cell(q.x,q.y,q.z),ck=key(x,y,z);
  let buckets=neighborhoods.get(ck);
  if(!buckets){
   buckets=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const bucket=bins.get(key(x+a,y+b,z+c));if(bucket)buckets.push(bucket);}
   if(neighborhoods.size<4096)neighborhoods.set(ck,buckets);
  }
  let total=0,rr=0,gg=0,bb=0;
  for(const bucket of buckets)for(let i=0;i<bucket.length;i+=6){
   const d=boundedRadiusDistance(bucket[i]-q.x,bucket[i+1]-q.y,bucket[i+2]-q.z,radius);
   if(d>=1)continue;const w=(1-d)**2;total+=w;rr+=bucket[i+3]*w;gg+=bucket[i+4]*w;bb+=bucket[i+5]*w;
  }
  const result=total>1e-8?[rr/total,gg/total,bb/total]:palette;
  if(samples.size<32768)samples.set(sampleKey,result);
  return result;
 };
}
export function smoothSeamNormals(THREE,source,groups,target,threshold){
 for(const ids of groups.values()){
  if(ids.length<2)continue;
  const vectors=ids.map(i=>new THREE.Vector3().fromArray(source,i*3).normalize());
  for(let i=0;i<ids.length;i++){
   const v=vectors[i],sum=v.clone();
   for(let j=0;j<ids.length;j++){if(i!==j&&v.dot(vectors[j])>threshold)sum.add(vectors[j]);}
   sum.normalize();target.setXYZ(ids[i],sum.x,sum.y,sum.z);
  }
 }
}
export function createGeceCityActor({THREE,gltf,modelHeight=1.75,transition=.16,commonFaceBody=false,profileStage=()=>{}}){
 if(!THREE?.AnimationMixer||!gltf?.scene||!Array.isArray(gltf.animations)||!Number.isFinite(modelHeight)||modelHeight<=0)throw new TypeError('Invalid Gece GLB adapter');
 const model=gltf.scene,avatar=new THREE.Group(),clips=new Map(gltf.animations.filter(Boolean).map(c=>[c.name,c]));
 if(clips.size!==288&&!(commonFaceBody&&clips.size===usedClips.size))throw Error('Expected 288 distinct Gece clips');
 for(const name of Object.keys(actions))for(let d=0;d<8;d++)if(!clips.has(clipName(name,d*Math.PI/4)))throw Error('Missing Gece clip '+name);
 const facial=clips.get('Gece_Idle_Gaze_Blink');if(!facial)throw Error('Missing facial clip');
 const boneNames=new Set();model.traverse(o=>{if(o.isBone)boneNames.add(o.name);});
 if(boneNames.size!==42)throw Error('Expected 42 Gece bones');
 model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model,true),height=bounds.max.y-bounds.min.y;
 if(!Number.isFinite(height)||height<=0)throw Error('Invalid model height');
 const scale=modelHeight/height;
 const normalization=new THREE.Group();normalization.scale.setScalar(scale);normalization.position.y=-bounds.min.y*scale;normalization.add(model);avatar.add(normalization);
 const pelvis=model.getObjectByName('pelvis');if(!pelvis?.isBone)throw Error('Missing Gece pelvis');
 // The reference GLB contains baked vertex colors and KHR_materials_unlit.
 // Preserve those colors, but allow the city lights to affect the character.
 // V117: leave facial surfaces to their dedicated lighting passes.
 const dedicatedFace=/^Gece_(head_reference|ear_[LR]|[LR]_(upper|lower)_lid|fixed_eye_[LR]|LashBacking_[LR])$/;
 const materials=new Map();model.traverse(o=>{if(!o.isMesh||dedicatedFace.test(o.name))return;const convert=m=>{if(!m?.isMeshBasicMaterial||!o.geometry?.getAttribute('normal'))return m;if(!materials.has(m)){const lit=new THREE.MeshStandardMaterial({color:m.color,map:m.map,vertexColors:m.vertexColors,side:m.side,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,depthWrite:m.depthWrite,roughness:1,metalness:0});materials.set(m,lit);}return materials.get(m);};o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);});const retainedMaterials=new Set();model.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])retainedMaterials.add(m);});for(const m of materials.keys())if(!retainedMaterials.has(m))m.dispose();
 // V118: use the same diffuse response for exposed skin on face and body.
 // Limit body treatment to explicitly named skin surfaces; never infer clothing from hue.
 // V123: actual GLB mesh names confirmed by V122 material audit.
 const bodySkin=/^(?:Neck|Arm_hand_[LR]|Gece_(neck|torso_skin|body_skin|arm_[LR]|forearm_[LR]|hand_[LR]|leg_[LR]|foot_[LR]))$/i;
 const skinResponse='outgoingLight = mix(diffuseColor.rgb, outgoingLight * 0.72, clamp(vGeceSkinWeight * 0.65, 0.0, 0.65));';
 function applySkinResponse(mat){
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float geceSkinWeight; varying float vGeceSkinWeight;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGeceSkinWeight = geceSkinWeight;');
   shader.fragmentShader='varying float vGeceSkinWeight;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',skinResponse+'\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey=()=> 'gece-hybrid-skin-v118';
 }
 model.traverse(o=>{
  if(!o.isMesh||!bodySkin.test(o.name)||!o.material?.isMeshStandardMaterial)return;
  const c=o.geometry.getAttribute('color');if(!c||!o.geometry.getAttribute('normal'))return;
  const weights=new Float32Array(c.count);
  for(let i=0;i<c.count;i++){
   const r=c.getX(i),g=c.getY(i),b=c.getZ(i);
   const w=clamp((r-g-.02)/.10,0,1)*clamp((r-b-.02)/.10,0,1)*clamp((r-.25)/.30,0,1);
   weights[i]=w*w*(3-2*w);
  }
  o.geometry.setAttribute('geceSkinWeight',new THREE.BufferAttribute(weights,1));
  const material=o.material.clone();material.roughness=.94;material.metalness=0;
  applySkinResponse(material);o.material=material;
 });
 // Common Face Core replaces the entire legacy face. Do not execute the
 // expensive legacy repair pipeline for a head that will never be rendered.
 if(commonFaceBody){
 // V153: refine the neck silhouette and continuous clothing surface.
 // Preserve the neck attachment rings, garment openings, joint weights,
 // animation clips and any relative morph displacement.
 model.traverse(o=>{
  if(!o.isMesh||!['Neck','Top_continuous_sleeves','Pants_continuous_hips_legs'].includes(o.name))return;
  const g=o.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal');
  if(!p||!n||p.isInterleavedBufferAttribute||p.itemSize!==3)return;
  const morphs=g.morphAttributes.position||[];
  if(morphs.some(a=>a.isInterleavedBufferAttribute||a.count!==p.count||a.itemSize!==3))return;
  g.computeBoundingBox();const b=g.boundingBox,size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());
  if(size.y<=1e-8||size.length()<=1e-8)return;
  if(o.name==='Neck'){
   for(let i=0;i<p.count;i++){
    const h=clamp((p.getY(i)-b.min.y)/size.y,0,1);
    // Shape the middle only: both existing head/shirt attachments stay fixed.
    const taper=1-.095*Math.sin(Math.PI*h)**2;
    const x=center.x+(p.getX(i)-center.x)*taper,z=center.z+(p.getZ(i)-center.z)*taper;
    const dx=x-p.getX(i),dz=z-p.getZ(i);
    p.setXYZ(i,x,p.getY(i),z);
    if(!g.morphTargetsRelative)for(const a of morphs)a.setXYZ(i,a.getX(i)+dx,a.getY(i),a.getZ(i)+dz);
   }
   p.needsUpdate=true;for(const a of morphs)a.needsUpdate=true;
   g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  }
  // Smooth duplicate-position normal seams, but retain genuinely sharp
  // hems and sleeve edges by an angle guard.
  const eps=Math.max(1e-9,size.length()*.00002),groups=new Map();
  for(let i=0;i<p.count;i++){
   const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v/eps)).join(':');
   if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);
  }
  const normals=Float32Array.from(n.array);
  smoothSeamNormals(THREE,normals,groups,n,.60);
  n.needsUpdate=true;
 });

  const mixer=new THREE.AnimationMixer(model),active=new Map();
  let current=null,previous=null,elapsed=transition,previousTime=0,lastPhase=0,disposed=false;
  function setLayer(name,phase,weight){
   let a=active.get(name);if(!a){a=mixer.clipAction(clips.get(name));a.reset().setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.play();active.set(name,a);}
   a.enabled=true;a.paused=true;a.time=clamp(phase,0,1)*a.getClip().duration;a.setEffectiveWeight(weight);
  }
  function update({action='idle',yaw=0,phase=0,faceTime=0,dt=0,immediate=false}={}){
   if(disposed)throw Error('Gece actor disposed');
   if(![yaw,phase,faceTime,dt].every(Number.isFinite)||dt<0)throw RangeError('Invalid Gece frame');
   const name=clipName(action,yaw),p=loops.has(action)?wrap(phase,1):clamp(phase,0,1);
   if(name!==current){previous=current;previousTime=lastPhase;current=name;elapsed=0;}
   if(immediate){previous=null;elapsed=transition;}
   lastPhase=p;elapsed=Math.min(transition,elapsed+Math.min(.1,dt));
   const t=transition>0?elapsed/transition:1,w=previous&&transition>0?t*t*(3-2*t):1;
   const keep=new Set([current]);
   if(previous&&w<1){keep.add(previous);setLayer(previous,previousTime,1-w);}else previous=null;
   setLayer(current,p,w);
   for(const [n,a] of active)if(!keep.has(n)){a.stop();active.delete(n);}
   mixer.update(0);avatar.updateMatrixWorld(true);return {clip:current,phase:p,blend:w};
  }
  function dispose(){
   if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(model);avatar.removeFromParent();
   const gs=new Set(),ms=new Set(),ss=new Set(),ts=new Set();
   model.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.skeleton)ss.add(o.skeleton);for(const m of [].concat(o.material??[])){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});
   gs.forEach(x=>x.dispose());ms.forEach(x=>x.dispose());ss.forEach(x=>x.dispose());ts.forEach(x=>x.dispose());active.clear();
  }
  return Object.freeze({avatar,model,pelvis,update,dispose,character:'gece',modelHeight,commonFaceBody:true});
 }
 profileStage('body-and-bounds');
 // V98.3: baked skin highlights are stored as very bright linear vertex colors.
 // Correct only warm skin vertices of named facial meshes, once at load time.
 const skinMeshes=/^Gece_(head_reference|ear_[LR]|[LR]_(upper|lower)_lid)$/;
 model.traverse(o=>{
  if(!o.isMesh||!skinMeshes.test(o.name))return;
  const source=o.geometry.getAttribute('color');if(!source||source.itemSize<3)return;
  // Generate temporary normals on a clone; never alter the skinned source geometry.
  const temp=o.name==='Gece_head_reference'?o.geometry.clone():null;
  if(temp&&!temp.getAttribute('normal'))temp.computeVertexNormals();
  const normals=temp?.getAttribute('normal');
  const key=new THREE.Vector3(-.30,.82,.48).normalize();
  // Use a private floating-point attribute; preserve alpha and all non-color geometry.
  const data=new Float32Array(source.count*source.itemSize);
  for(let i=0;i<source.count;i++){
   // Experimental reference bake uses unusually bright RGB samples.
   // Blend toward sRGB-decoded values on skin only, preserving non-skin details.
   const rawR=source.getX(i),rawG=source.getY(i),rawB=source.getZ(i);
   const decode=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
   const mask=clamp((rawR-rawG-.025)/.12,0,1)*clamp((rawR-rawB-.025)/.12,0,1)*clamp((rawR-.40)/.25,0,1);
   const mix=.85*mask;
   const r=rawR+(decode(rawR)-rawR)*mix,g=rawG+(decode(rawG)-rawG)*mix,b=rawB+(decode(rawB)-rawB)*mix;
   const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
   const l=.2126*r+.7152*g+.0722*b;
   const skin=smooth((r-g-.025)/.10)*smooth((r-b-.025)/.12)*smooth((l-.35)/.25);
   const highlight=skin*smooth((l-.53)/.30);
   const j=i*source.itemSize;
   // Bounded soft shading baked in local space, restricted to skin.
   const facing=normals?clamp(normals.getX(i)*key.x+normals.getY(i)*key.y+normals.getZ(i)*key.z,-1,1):0;
   const volume=normals?1-skin*(.015+.12*(1-facing)/2):1;
   // Retain the original baked red variation and deepen existing warm midtones.
   // Do not infer cheek position from unknown mesh coordinates.
   const blush=skin*smooth((r-g-.10)/.18)*(1-smooth((l-.65)/.22));
   // Anchor bright facial skin to the measured warm neck/arm palette.
   // Preserve luminance variation and keep eyes, brows and neutral highlights outside the mask.
   const match=skin*.42;
   const peak=clamp(l/.65,.65,1.16);
   const rr=r*(1-.045*highlight)*volume+blush*.025;
   const gg=g*(1-.065*highlight)*volume-blush*.012;
   const bb=b*(1-.075*highlight)*volume+blush*.008;
   // Select only very bright reddish/pink baked head highlights missed by the warm skin mask.
   // Leave neutral white, green eyes, dark brows and all other meshes unchanged.
   const glare=o.name==='Gece_head_reference'?smooth((rawR-.91)/.07)*smooth((rawG-.76)/.17)*smooth((rawR-rawG-.035)/.08)*smooth((rawB-.72)/.18)*(1-smooth((rawG-rawB-.09)/.10)):0;
   const red=rr+(peak*.82-rr)*match,green=gg+(peak*.55-gg)*match,blue=bb+(peak*.47-bb)*match;
   data[j]=clamp(red*(1-.075*glare),0,1);
   data[j+1]=clamp(green*(1-.14*glare),0,1);
   data[j+2]=clamp(blue*(1-.20*glare),0,1);
   if(source.itemSize===4)data[j+3]=source.getW(i);
  }
  // V99: actual lighting for facial skin, with a continuous blend back to the
  // original unlit detail colors. Avoid a second full-strength baked shadow.
  o.geometry.setAttribute('color',new THREE.BufferAttribute(data,source.itemSize));
  if(!o.geometry.getAttribute('normal'))o.geometry.computeVertexNormals();
  const pos=o.geometry.getAttribute('position'),normal=o.geometry.getAttribute('normal');
  // Weld normals at coincident positions without welding skin weights or morphs.
  const groups=new Map(),keys=new Array(pos.count);
  for(let i=0;i<pos.count;i++){
   const k=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(x=>Math.round(x*100000)).join(':');
   keys[i]=k;let v=groups.get(k);if(!v){v=new THREE.Vector3();groups.set(k,v);}
   v.x+=normal.getX(i);v.y+=normal.getY(i);v.z+=normal.getZ(i);
  }
  for(const v of groups.values())v.normalize();
  for(let i=0;i<pos.count;i++){const v=groups.get(keys[i]);normal.setXYZ(i,v.x,v.y,v.z);}
  normal.needsUpdate=true;
  const weights=new Float32Array(source.count);
  for(let i=0;i<source.count;i++){
   const r=source.getX(i),g=source.getY(i),b=source.getZ(i);
   const warm=clamp((r-g-.02)/.10,0,1)*clamp((r-b-.02)/.10,0,1)*clamp((r-.35)/.35,0,1);
   // Smooth transitions at pale skin/detail boundaries; keep neutral eye whites unlit.
   weights[i]=warm*warm*(3-2*warm);
  }
  // V138: reduce abrupt baked forehead bands by spatially smoothing warm skin
  // pigment, including duplicate vertices at UV seams. Never blend dark details.
  if(o.name==='Gece_head_reference'){
   o.geometry.computeBoundingBox();
   const box=o.geometry.boundingBox,extent=box.getSize(new THREE.Vector3());
   const radius=extent.y*.045;
   if(radius>0){
    const cell=(x,y,z)=>[Math.floor(x/radius),Math.floor(y/radius),Math.floor(z/radius)];
    const bins=new Map(),key=(x,y,z)=>x+':'+y+':'+z;
    const base=Float32Array.from(data),originalWeights=Float32Array.from(weights);
    for(let i=0;i<pos.count;i++){
     if(weights[i]<.25)continue;
     const k=key(...cell(pos.getX(i),pos.getY(i),pos.getZ(i)));
     if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i);
    }
    for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
     const h=(y-box.min.y)/extent.y;
     const t=clamp((h-.58)/.16,0,1);
     const strength=.55*t*t*(3-2*t)*originalWeights[i];
     if(strength<=0)continue;
     const [cx,cy,cz]=cell(x,y,z);
     let total=0,rr=0,gg=0,bb=0,ww=0;
     for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
      for(const k of bins.get(key(cx+a,cy+b,cz+c))||[]){
       const d=boundedRadiusDistance(pos.getX(k)-x,pos.getY(k)-y,pos.getZ(k)-z,radius);
       if(d>=1)continue;
       const w=(1-d)**2*originalWeights[k],j=k*source.itemSize;
       total+=w;rr+=base[j]*w;gg+=base[j+1]*w;bb+=base[j+2]*w;ww+=originalWeights[k]*w;
      }
     }
     if(total>0){
      const j=i*source.itemSize;
      data[j]+=(rr/total-data[j])*strength;
      data[j+1]+=(gg/total-data[j+1])*strength;
      data[j+2]+=(bb/total-data[j+2])*strength;
      weights[i]+=(ww/total-weights[i])*strength;
     }
    }
    o.geometry.getAttribute('color').needsUpdate=true;
   }
  }
  o.geometry.setAttribute('geceSkinWeight',new THREE.BufferAttribute(weights,1));
  const old=o.material;
  // Eyelids need to retain their original baked shading during morph animation:
  // generated static normals do not track the original lid morph targets.
  if(!Array.isArray(old)&&(old?.isMeshBasicMaterial||old?.isMeshStandardMaterial)&&!/_[LR]_(upper|lower)_lid$/.test(o.name)){
   const lit=new THREE.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.94,metalness:0,side:old.side,transparent:old.transparent,opacity:old.opacity,alphaTest:old.alphaTest,depthWrite:old.depthWrite});
   lit.name='Gece hybrid skin lighting V99';
   applySkinResponse(lit);
   o.material=lit;
  }
  temp?.dispose();
 });
 profileStage('facial-color-and-normal-field');
 // V134: match pale lash backing to nearby actual dark lash pigment rather
 // than darkening the entire eyelid. Cache the correction before cosmetic masks.
 const lashSeamStats=[];
 // V101: suppress pale skin-colored seams on the actual lash backing meshes.
 // Preserve dark lash pigment and neutral eye whites; leave eye geometry untouched.
 model.traverse(o=>{
  if(!o.isMesh||!/^Gece_LashBacking_[LR]$/.test(o.name))return;
  const src=o.geometry.getAttribute('color');if(!src||src.itemSize<3)return;
  const out=new Float32Array(src.count*src.itemSize);
  const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
  for(let i=0;i<src.count;i++){
   const r=src.getX(i),g=src.getY(i),b=src.getZ(i),j=i*src.itemSize;
   const warm=smooth((r-g-.025)/.13)*smooth((r-b-.025)/.13);
   const pale=warm*smooth((r-.45)/.40);
   const amount=.48*pale;
   out[j]=r*(1-amount);out[j+1]=g*(1-amount*.92);out[j+2]=b*(1-amount*.83);
   if(src.itemSize===4)out[j+3]=src.getW(i);
  }
  const p=o.geometry.getAttribute('position');
  let corrected=0;
  if(p&&p.count===src.count){
   const dark=[];
   for(let i=0;i<src.count;i++)if(Math.max(src.getX(i),src.getY(i),src.getZ(i))<.19)dark.push(i);
   o.geometry.computeBoundingBox();
   const size=o.geometry.boundingBox.getSize(new THREE.Vector3());
   const reach=Math.max(size.x,size.y,size.z)*.12;
   const nearestDark=reach>0&&dark.length?createVertexNeighborSearch(p,dark):null;
   if(nearestDark)for(let i=0;i<src.count;i++){
    const r=src.getX(i),g=src.getY(i),b=src.getZ(i);
    const warm=smooth((r-g-.018)/.10)*smooth((r-b-.018)/.10)*smooth((r-.32)/.28);
    if(warm<.001)continue;
    const nearest=nearestDark(p.getX(i),p.getY(i),p.getZ(i),1)[0];
    if(!nearest||nearest.d>=reach*reach)continue;
    const best=nearest.d,near=nearest.j;
    const w=.70*warm*smooth(1-Math.sqrt(best)/reach),j=i*src.itemSize;
    if(w<=0)continue;
    for(let k=0;k<3;k++){const target=[src.getX(near),src.getY(near),src.getZ(near)][k];out[j+k]+=(target-out[j+k])*w;}
    corrected++;
   }
  }
  lashSeamStats.push({mesh:o.name,corrected,vertices:src.count});
  o.geometry.setAttribute('color',new THREE.BufferAttribute(out,src.itemSize));
 });
 function getLashSeamStats(){return lashSeamStats.map(x=>({...x}));}
 profileStage('lash-pigment');
 // V108: unify the new collar and its mixed-triangle rim with the head shader.
 // Preserve topology, original skin indices/weights and every facial morph.
 const faceShell=model.getObjectByName('Gece_head_reference');
 // V119: blend socket skin against nearby head samples in a common coordinate space.
 // Interpolate rather than copying a single vertex to avoid patchy color boundaries.
 model.updateMatrixWorld(true);
 const eyePatches=[];model.traverse(o=>{if(o.isMesh&&/^Gece_fixed_eye_[LR]$/.test(o.name))eyePatches.push(o);});
 // Keep immutable GLB pigments before any socket/skin repair.
 const rawEyePigments=new Map(eyePatches.map(eye=>{
  const c=eye.geometry.getAttribute('color');
  if(!c)return [eye,null];
  const data=new Float32Array(c.count*c.itemSize);
  for(let i=0;i<c.count;i++){const j=i*c.itemSize;data[j]=c.getX(i);data[j+1]=c.getY(i);data[j+2]=c.getZ(i);if(c.itemSize===4)data[j+3]=c.getW(i);}
  return [eye,{data,itemSize:c.itemSize,count:c.count,material:eye.material}];
 }));
 const collarTopology=[];
 const collarHeadPos=faceShell?.geometry.getAttribute('position'),collarHeadWeight=faceShell?.geometry.getAttribute('geceSkinWeight');
 const collarIndices=[];if(collarHeadPos&&collarHeadWeight)for(let j=0;j<collarHeadPos.count;j++)if(collarHeadWeight.getX(j)>=.25)collarIndices.push(j);
 const nearestCollar=collarHeadPos?createVertexNeighborSearch(collarHeadPos,collarIndices):null;
 for(const eye of eyePatches){
  const g=eye.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),idx=g.index;
  const hp=faceShell?.geometry.getAttribute('position'),hc=faceShell?.geometry.getAttribute('color'),hw=faceShell?.geometry.getAttribute('geceSkinWeight');
  if(!p||!c||!hp||!hc||!hw||!faceShell.material?.isMeshStandardMaterial)continue;
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const eyeToHead=faceShell.matrixWorld.clone().invert().multiply(eye.matrixWorld);
  const mask=new Float32Array(p.count),weights=new Float32Array(p.count),colors=new Float32Array(p.count*c.itemSize);
  for(let i=0;i<p.count;i++){
   const r=c.getX(i),gg=c.getY(i),b=c.getZ(i);
   // Pink perimeter only; neutral sclera, green iris and dark liner stay unlit.
   const w=smooth((r-.58)/.16)*smooth((r-gg-.018)/.045)*smooth((r-b-.018)/.045)*smooth((gg-.35)/.15);
   mask[i]=w;
   const k=i*c.itemSize;
   let rr=r,gr=gg,br=b,skinWeight=0;
   if(w>0){
    const point=new THREE.Vector3(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(eyeToHead);
    const nearest=nearestCollar(point.x,point.y,point.z);
    let total=0,sr=0,sg=0,sb=0,sw=0;
    for(const {j,d} of nearest){const q=1/Math.max(d,1e-8);total+=q;sr+=hc.getX(j)*q;sg+=hc.getY(j)*q;sb+=hc.getZ(j)*q;sw+=hw.getX(j)*q;}
    if(total>0){rr=sr/total;gr=sg/total;br=sb/total;skinWeight=sw/total;}
   }
   colors[k]=r+(rr-r)*w;colors[k+1]=gg+(gr-gg)*w;colors[k+2]=b+(br-b)*w;
   if(c.itemSize===4)colors[k+3]=c.getW(i);
   weights[i]=skinWeight*w;
  }
  g.setAttribute('color',new THREE.BufferAttribute(colors,c.itemSize));
  g.setAttribute('geceSkinWeight',new THREE.BufferAttribute(weights,1));
  if(!g.hasAttribute('normal'))g.computeVertexNormals();
  // Match the head's shader, not a separately lit standard material.
  const mat=faceShell.material.clone();mat.onBeforeCompile=faceShell.material.onBeforeCompile;
  mat.customProgramCacheKey=faceShell.material.customProgramCacheKey;mat.side=eye.material.side;
  eye.material=mat;
  // Rebuild the socket collar as a distinct draw group on the SAME skinned mesh.
  // No detached mesh means all joint weights and all morph channels stay intact.
  const inner=[],collar=[];
  for(let i=0;i<(idx?idx.count:p.count);i+=3){
   const t=[0,1,2].map(k=>idx?idx.getX(i+k):i+k);
   (t.every(v=>mask[v]>.65)?collar:inner).push(...t);
  }
  g.setIndex(inner.concat(collar));g.clearGroups();
  if(inner.length)g.addGroup(0,inner.length,0);
  if(collar.length)g.addGroup(inner.length,collar.length,0);
  // V139: retriangulate only pairs of adjacent skin-collar triangles.
  // Keep the boundary, vertex attributes, skinning and morph indices intact.
  const candidate=collar.slice(),edges=new Map(),used=new Set();
  const point=i=>new THREE.Vector3().fromBufferAttribute(p,i);
  const quality=(a,b,c)=>{
   const A=point(a),B=point(b),C=point(c);
   const u=B.clone().sub(A),v=C.clone().sub(A);
   return 2*Math.sqrt(3)*u.clone().cross(v).length()/Math.max(1e-15,u.lengthSq()+v.lengthSq()+B.distanceToSquared(C));
  };
  const normal=(a,b,c)=>point(b).sub(point(a)).cross(point(c).sub(point(a))).normalize();
  const edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a;
  // Include all mesh edges to prevent introducing a duplicate diagonal.
  const allEdges=new Set();
  for(const indices of [inner,collar])for(let i=0;i<indices.length;i+=3)
   for(let k=0;k<3;k++)allEdges.add(edgeKey(indices[i+k],indices[i+(k+1)%3]));
  for(let i=0;i<collar.length;i+=3)for(let k=0;k<3;k++){
   const a=collar[i+k],b=collar[i+(k+1)%3],c=collar[i+(k+2)%3],key=edgeKey(a,b);
   if(!edges.has(key))edges.set(key,[]);edges.get(key).push({i,a,b,c});
  }
  let flips=0;
  for(const pair of edges.values()){
   if(pair.length!==2)continue;
   const [u,v]=pair;
   if(used.has(u.i)||used.has(v.i)||u.a!==v.b||u.b!==v.a||u.c===v.c)continue;
   const {a,b,c}=u,d=v.c,newEdge=edgeKey(c,d);
   if(allEdges.has(newEdge))continue;
   const oldQ=Math.min(quality(a,b,c),quality(b,a,d));
   const newQ=Math.min(quality(c,a,d),quality(c,d,b));
   if(oldQ>=.48||newQ<oldQ+.12)continue;
   const n1=normal(a,b,c),n2=normal(b,a,d);
   if(n1.dot(n2)<.85||normal(c,a,d).dot(n1)<.85||normal(c,d,b).dot(n2)<.85)continue;
   candidate.splice(u.i,3,c,a,d);candidate.splice(v.i,3,c,d,b);
   used.add(u.i);used.add(v.i);allEdges.add(newEdge);flips++;
  }
  collarTopology.push({g,original:inner.concat(collar),candidate:inner.concat(candidate),mesh:eye.name,flips});
 }
 let collarTopologyEnabled=false;
 function setEyeCollarTopology(enabled=false){
  if(disposed)throw Error('Gece actor disposed');
  if(typeof enabled!=='boolean')throw TypeError('Expected boolean');
  if(enabled===collarTopologyEnabled)return enabled;
  for(const layer of collarTopology)layer.g.setIndex(enabled?layer.candidate:layer.original);
  collarTopologyEnabled=enabled;return enabled;
 }
 function getEyeCollarTopology(){return {enabled:collarTopologyEnabled,meshes:collarTopology.map(({mesh,flips})=>({mesh,flips}))};}
 profileStage('eye-collar-topology');
 // V145: coherent skin palette across scalp, lids, socket, ears and neck.
 // Preserve eye pigment and expression morphs; remove the independent baked lid shading.
 const skinRepair=[];
 if(faceShell){
  const hg=faceShell.geometry,hp=hg.getAttribute('position'),hc=hg.getAttribute('color'),hw=hg.getAttribute('geceSkinWeight');
  if(hp&&hc&&hw){
   const base=Float32Array.from(hc.array),inv=faceShell.matrixWorld.clone().invert();
   hg.computeBoundingBox();const box=hg.boundingBox,span=box.getSize(new THREE.Vector3()).length();
   const radius=span*.075,skin=[];
   for(let i=0;i<hp.count;i++){
    const j=i*hc.itemSize,r=base[j],g=base[j+1],b=base[j+2];
    if(r<.48||r-g<.045||r-b<.045)continue;
    skin.push(i);
   }
   const palette=[0,0,0];
   for(const i of skin)for(let k=0;k<3;k++)palette[k]+=base[i*hc.itemSize+k]/Math.max(1,skin.length);
   const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
   if(skin.length&&radius>0){
    const sample=createSkinPaletteSampler(hp,base,hc.itemSize,skin,radius,palette);
    // Flatten abrupt baked bands on scalp while retaining local facial detail.
    for(const i of skin){
     const q=new THREE.Vector3().fromBufferAttribute(hp,i),j=i*hc.itemSize,h=(q.y-box.min.y)/Math.max(1e-8,box.max.y-box.min.y);
     const w=.68*smooth((h-.52)/.26);
     if(w>0){const target=sample(q);for(let k=0;k<3;k++)hc.array[j+k]=base[j+k]*(1-w)+(.45*target[k]+.55*palette[k])*w;}
     hw.setX(i,Math.max(hw.getX(i),.92));
    }
    hc.needsUpdate=true;hw.needsUpdate=true;
    skinRepair.push({mesh:faceShell.name,vertices:skin.length});
    model.traverse(o=>{
     if(!o.isMesh||o===faceShell||!(/^Gece_[LR]_(upper|lower)_lid$/.test(o.name)||/^Gece_fixed_eye_[LR]$/.test(o.name)||/^Gece_ear_[LR]$/.test(o.name)||bodySkin.test(o.name)))return;
     const g=o.geometry,p=g.getAttribute('position'),c=g.getAttribute('color');if(!p||!c||p.count!==c.count)return;
     const lid=/_lid$/.test(o.name),eye=/fixed_eye/.test(o.name),neck=bodySkin.test(o.name),ear=/ear_/.test(o.name);
     const toHead=inv.clone().multiply(o.matrixWorld),out=new Float32Array(c.count*c.itemSize),weights=new Float32Array(c.count);let changed=0;
     // BufferAttribute.getX/Y/Z/W decodes normalized integer colors into [0,1].
     // Copying the underlying Uint8 array directly caused white neck and hands.
     for(let i=0;i<c.count;i++){const j=i*c.itemSize;out[j]=c.getX(i);out[j+1]=c.getY(i);out[j+2]=c.getZ(i);if(c.itemSize===4)out[j+3]=c.getW(i);}
     for(let i=0;i<c.count;i++){
      const r=c.getX(i),gg=c.getY(i),b=c.getZ(i),j=i*c.itemSize;
      // Lid and neck meshes are dedicated skin; eye patches are mixed pigment.
      const mask=lid||neck?1:smooth((r-.40)/.22)*smooth((r-gg-.015)/.07)*smooth((r-b-.015)/.07);
      if(mask<=.001)continue;
      const q=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(toHead),target=sample(q);
      const strength=mask*(lid?.98:eye?.96:neck?.90:ear?.48:.65);
      for(let k=0;k<3;k++)out[j+k]=clamp(out[j+k]*(1-strength)+target[k]*strength,0,1);
      weights[i]=mask;changed++;
     }
     if(!changed)return;
     g.setAttribute('color',new THREE.BufferAttribute(out,c.itemSize));
     g.setAttribute('geceSkinWeight',new THREE.BufferAttribute(weights,1));
     if(!g.hasAttribute('normal'))g.computeVertexNormals();
     const old=o.material;if(!Array.isArray(old)){
      const mat=faceShell.material.clone();mat.side=old.side;mat.onBeforeCompile=faceShell.material.onBeforeCompile;mat.customProgramCacheKey=faceShell.material.customProgramCacheKey;o.material=mat;
     }
     skinRepair.push({mesh:o.name,vertices:changed});
    });
   }
  }
 }
 function getSkinRepair(){return skinRepair.map(x=>({...x}));}
 profileStage('skin-palette');
 // V146: seam-aware local surface relaxation in the original mesh coordinate system.
 // Weld coincident vertices only for neighborhood construction, not for skinning or UVs.
 // Apply the same displacement to absolute morph endpoints; relative deltas stay intact.
 const surfaceRepair=[];
 model.traverse(o=>{
  if(!o.isMesh||!/^Gece_(head_reference|[LR]_(upper|lower)_lid|LashBacking_[LR])$/.test(o.name))return;
  const g=o.geometry,p=g.getAttribute('position'),c=g.getAttribute('color');
  if(!p||p.itemSize!==3||p.isInterleavedBufferAttribute||!c||c.count!==p.count)return;
  const head=o.name==='Gece_head_reference',lash=/LashBacking/.test(o.name);
  g.computeBoundingBox();const b=g.boundingBox,size=b.getSize(new THREE.Vector3());
  const extent=size.length();if(extent<1e-8)return;
  const precision=1/(extent*1e-5),nodes=[],lookup=new Map(),ids=new Int32Array(p.count);
  for(let i=0;i<p.count;i++){
   const q=new THREE.Vector3().fromBufferAttribute(p,i),key=[q.x,q.y,q.z].map(x=>Math.round(x*precision)).join(':');
   let j=lookup.get(key);if(j===undefined){j=nodes.length;lookup.set(key,j);nodes.push({q,indices:[],neighbors:new Set(),boundary:false});}
   ids[i]=j;nodes[j].indices.push(i);
  }
  const idx=g.index,edgeCounts=new Map();
  for(let i=0;i<(idx?idx.count:p.count);i+=3){
   const a=[0,1,2].map(k=>ids[idx?idx.getX(i+k):i+k]);
   for(let k=0;k<3;k++){
    const u=a[k],v=a[(k+1)%3];if(u===v)continue;
    nodes[u].neighbors.add(v);nodes[v].neighbors.add(u);
    const key=u<v?u+':'+v:v+':'+u;edgeCounts.set(key,(edgeCounts.get(key)||0)+1);
   }
  }
  for(const [key,n] of edgeCounts)if(n===1)for(const k of key.split(':'))nodes[Number(k)].boundary=true;
  const delta=nodes.map(()=>new THREE.Vector3());let changed=0,maxDelta=0;
  for(let i=0;i<nodes.length;i++){
   const node=nodes[i];if(node.boundary||node.neighbors.size<3)continue;
   const j=node.indices[0],r=c.getX(j),gg=c.getY(j),blue=c.getZ(j);
   const h=(node.q.y-b.min.y)/Math.max(size.y,1e-8);
   // Exclude brows, eyes, lips and all non-skin details on the head shell.
   if(head&&(r<.48||r-gg<.045||r-blue<.045||h<.16||h>.85))continue;
   const mean=new THREE.Vector3();let total=0;
   for(const k of node.neighbors){const q=nodes[k].q,d=q.distanceTo(node.q);if(d<1e-8||d>extent*.12)continue;const w=1/d;mean.addScaledVector(q,w);total+=w;}
   if(!total)continue;mean.multiplyScalar(1/total).sub(node.q);
   const strength=head?.18:lash?.22:.28,limit=extent*(head?.0025:.012);
   mean.multiplyScalar(strength);if(mean.length()>limit)mean.setLength(limit);
   if(mean.lengthSq()<1e-16)continue;
   delta[i].copy(mean);changed+=node.indices.length;maxDelta=Math.max(maxDelta,mean.length());
  }
  if(!changed)return;
  const morphs=(g.morphAttributes.position||[]);
  if(morphs.some(a=>a.isInterleavedBufferAttribute||a.count!==p.count||a.itemSize!==3))return;
  for(let i=0;i<p.count;i++){
   const d=delta[ids[i]];p.setXYZ(i,p.getX(i)+d.x,p.getY(i)+d.y,p.getZ(i)+d.z);
   if(!g.morphTargetsRelative)for(const a of morphs)a.setXYZ(i,a.getX(i)+d.x,a.getY(i)+d.y,a.getZ(i)+d.z);
  }
  p.needsUpdate=true;for(const a of morphs)a.needsUpdate=true;
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  surfaceRepair.push({mesh:o.name,vertices:changed,maxDelta});
 });
 function getSurfaceRepair(){return surfaceRepair.map(x=>({...x}));}
 profileStage('surface-relaxation');
 // V149: remove split-normal seams left by local surface relaxation and
 // flatten the baked forehead band without touching brows, iris or mouth.
 if(faceShell){
  const g=faceShell.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),c=g.getAttribute('color'),w=g.getAttribute('geceSkinWeight');
  if(p&&n&&c&&w){
   g.computeBoundingBox();const box=g.boundingBox,extent=box.getSize(new THREE.Vector3()),span=extent.length();
   const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
   const epsilon=Math.max(1e-9,span*.000015),groups=new Map();
   for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x/epsilon)).join(':');
    if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i);
   }
   const source=Float32Array.from(n.array);
   smoothSeamNormals(THREE,source,groups,n,.5);
   n.needsUpdate=true;
   // Establish a uniform scalp pigment from the upper forehead, retaining
   // continuous normal-driven light and the original pigment below the brow.
   const palette=[0,0,0];let total=0;
   const skin=i=>smooth((c.getX(i)-.45)/.18)*smooth((c.getX(i)-c.getY(i)-.025)/.07)*smooth((c.getX(i)-c.getZ(i)-.025)/.07);
   if(extent.y>0){
    for(let i=0;i<p.count;i++){
     const h=(p.getY(i)-box.min.y)/extent.y,k=skin(i)*smooth((h-.72)/.12);
     if(k<=0)continue;total+=k;palette[0]+=c.getX(i)*k;palette[1]+=c.getY(i)*k;palette[2]+=c.getZ(i)*k;
    }
    if(total>0){
     for(let j=0;j<3;j++)palette[j]/=total;
     for(let i=0;i<p.count;i++){
      const h=(p.getY(i)-box.min.y)/extent.y,k=skin(i)*smooth((h-.57)/.16);
      if(k<=0)continue;
      const f=.88*k;
      c.setXYZ(i,c.getX(i)*(1-f)+palette[0]*f,c.getY(i)*(1-f)+palette[1]*f,c.getZ(i)*(1-f)+palette[2]*f);
      w.setX(i,w.getX(i)*(1-f)+f);
     }
     c.needsUpdate=true;w.needsUpdate=true;
    }
   }
  }
 }
 profileStage('seam-normal-weld');
 // V154: normalize the upper forehead as one continuous skin field.
 // Previous warm-only masks missed near-neutral baked highlights, leaving a
 // horizontal boundary in both albedo and lighting weight.
 if(faceShell){
  const g=faceShell.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),w=g.getAttribute('geceSkinWeight');
  if(p&&c&&w){
   g.computeBoundingBox();const b=g.boundingBox,h=b.max.y-b.min.y;
   const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
   if(h>1e-8){
    const palette=[[],[],[]];
    for(let i=0;i<p.count;i++){
     const y=(p.getY(i)-b.min.y)/h,r=c.getX(i),gg=c.getY(i),bl=c.getZ(i);
     if(y<.78||r<.55||gg>r+.025||bl>r+.035)continue;
     palette[0].push(r);palette[1].push(gg);palette[2].push(bl);
    }
    if(palette[0].length>10){
     const median=palette.map(a=>{a.sort((x,y)=>x-y);return a[Math.floor(a.length/2)];});
     for(let i=0;i<p.count;i++){
      const y=(p.getY(i)-b.min.y)/h,r=c.getX(i),gg=c.getY(i),bl=c.getZ(i);
      // Preserve dark eyebrow pigment, cool eye colors and all lower face.
      const eligible=smooth((r-.40)/.22)*(1-smooth((gg-r-.01)/.07))*(1-smooth((bl-r-.015)/.07));
      const amount=eligible*smooth((y-.59)/.12);
      if(amount<=.001)continue;
      c.setXYZ(i,r+(median[0]-r)*amount,gg+(median[1]-gg)*amount,bl+(median[2]-bl)*amount);
      w.setX(i,w.getX(i)+(1-w.getX(i))*amount);
     }
     c.needsUpdate=true;w.needsUpdate=true;
    }
   }
  }
 }
 // V155: continuous cranial shading, independent of the original
 // horizontally split vertex-color/normal bake. Blend only the upper skull.
 if(faceShell){
  const g=faceShell.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),c=g.getAttribute('color'),w=g.getAttribute('geceSkinWeight');
  if(p&&n&&c&&w){
   g.computeBoundingBox();const b=g.boundingBox,sz=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());
   const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
   if(Math.min(sz.x,sz.y,sz.z)>1e-8){
    const radius=new THREE.Vector3(sz.x*.5,sz.y*.57,sz.z*.5);
    center.y=b.min.y+sz.y*.46;
    const sums=[0,0,0];let total=0;
    for(let i=0;i<p.count;i++){
     const h=(p.getY(i)-b.min.y)/sz.y,r=c.getX(i),gg=c.getY(i),bl=c.getZ(i);
     if(h<.76||r<.50||gg>r+.02||bl>r+.04)continue;
     const k=smooth((h-.76)/.12);
     total+=k;sums[0]+=r*k;sums[1]+=gg*k;sums[2]+=bl*k;
    }
    if(total>1e-8){
     const target=sums.map(x=>x/total);
     for(let i=0;i<p.count;i++){
      const h=(p.getY(i)-b.min.y)/sz.y,r=c.getX(i),gg=c.getY(i),bl=c.getZ(i);
      // Broad transition rather than a narrow horizontal strip. Protect
      // dark pigment and green/blue facial detail from the skin treatment.
      const skin=smooth((r-.35)/.24)*(1-smooth((gg-r-.005)/.07))*(1-smooth((bl-r-.02)/.08));
      const strength=skin*smooth((h-.48)/.26);
      if(strength<.001)continue;
      c.setXYZ(i,r+(target[0]-r)*strength,gg+(target[1]-gg)*strength,bl+(target[2]-bl)*strength);
      w.setX(i,w.getX(i)+(1-w.getX(i))*strength);
      const old=new THREE.Vector3().fromBufferAttribute(n,i).normalize();
      const analytic=new THREE.Vector3((p.getX(i)-center.x)/(radius.x**2),(p.getY(i)-center.y)/(radius.y**2),(p.getZ(i)-center.z)/(radius.z**2)).normalize();
      // Restrict to compatible outward normals; never replace the eyelid,
      // nose or ear silhouette. Smoothly increase above the brow line.
      if(old.dot(analytic)>.30){
       old.lerp(analytic,.88*strength*smooth((h-.54)/.18)).normalize();
       n.setXYZ(i,old.x,old.y,old.z);
      }
     }
     c.needsUpdate=w.needsUpdate=n.needsUpdate=true;
    }
   }
  }
 }
 // Final scalp continuity: the original head has a broad baked color
 // boundary above the brows. Treat the upper skull as a single surface,
 // rather than repeatedly testing the original warm-pigment mask.
 if(faceShell){
  const g=faceShell.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),n=g.getAttribute('normal'),w=g.getAttribute('geceSkinWeight');
  if(p&&c&&n&&w){
   g.computeBoundingBox();const b=g.boundingBox,sz=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());
   const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
   if(Math.min(sz.x,sz.y,sz.z)>1e-8){
    const samples=[[],[],[]];
    for(let i=0;i<p.count;i++){
     const h=(p.getY(i)-b.min.y)/sz.y,r=c.getX(i),gg=c.getY(i),bl=c.getZ(i);
     if(h<.78||r<.48||gg>r+.04||bl>r+.04)continue;
     samples[0].push(r);samples[1].push(gg);samples[2].push(bl);
    }
    if(samples[0].length>10){
     const skin=samples.map(a=>{a.sort((x,y)=>x-y);return a[Math.floor(a.length*.5)];});
     const cx=center.x,cy=b.min.y+sz.y*.45,cz=center.z;
     const rx=sz.x*.5,ry=sz.y*.55,rz=sz.z*.5;
     for(let i=0;i<p.count;i++){
      const h=(p.getY(i)-b.min.y)/sz.y;
      if(h<=.56)continue;
      const r=c.getX(i),gg=c.getY(i),bl=c.getZ(i);
      // In the transition zone retain darker detail. Above it, there is
      // only scalp: even neutral bake vertices get the same treatment.
      const pigment=smooth((r-.40)/.20)*(1-smooth((gg-r-.01)/.08));
      const upper=smooth((h-.66)/.08);
      const amount=smooth((h-.56)/.18)*(pigment+(1-pigment)*upper);
      c.setXYZ(i,r+(skin[0]-r)*amount,gg+(skin[1]-gg)*amount,bl+(skin[2]-bl)*amount);
      w.setX(i,w.getX(i)+(1-w.getX(i))*amount);
      const analytic=new THREE.Vector3((p.getX(i)-cx)/(rx*rx),(p.getY(i)-cy)/(ry*ry),(p.getZ(i)-cz)/(rz*rz)).normalize();
      const old=new THREE.Vector3().fromBufferAttribute(n,i).normalize();
      const blend=smooth((h-.59)/.16)*.96;
      if(analytic.lengthSq()>0&&blend>0){
       old.lerp(analytic,blend).normalize();
       n.setXYZ(i,old.x,old.y,old.z);
      }
     }
     c.needsUpdate=w.needsUpdate=n.needsUpdate=true;
    }
   }
  }
 }
 profileStage('forehead-and-cranial-shading');
 // V147: blend the skin-facing socket and lid normals to the head normal field.
 // A common diffuse response alone cannot remove a hard normal discontinuity.
 const seamNormalRepair=[];
 if(faceShell){
  const hp=faceShell.geometry.getAttribute('position'),hn=faceShell.geometry.getAttribute('normal'),hw=faceShell.geometry.getAttribute('geceSkinWeight');
  if(hp&&hn&&hw){
   const inv=faceShell.matrixWorld.clone().invert();
   faceShell.geometry.computeBoundingBox();
   const radius=faceShell.geometry.boundingBox.getSize(new THREE.Vector3()).length()*.095;
   if(radius>1e-8){
    const sampleNormal=createWeightedNormalField(hp,hn,hw,radius);
    model.traverse(o=>{
     if(!o.isMesh||!/^Gece_(fixed_eye_[LR]|[LR]_(upper|lower)_lid)$/.test(o.name))return;
     const g=o.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),w=g.getAttribute('geceSkinWeight');
     if(!p||!n||!w||n.count!==p.count)return;
     const toHead=inv.clone().multiply(o.matrixWorld),normalToHead=new THREE.Matrix3().getNormalMatrix(toHead),normalBack=normalToHead.clone().invert();
     let changed=0;
     for(let i=0;i<p.count;i++){
      const mask=clamp((w.getX(i)-.45)/.55,0,1);if(mask<=0)continue;
      const q=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(toHead),[sx,sy,sz,total]=sampleNormal(q.x,q.y,q.z),sum=new THREE.Vector3(sx,sy,sz);
      if(total<1e-8||sum.lengthSq()<1e-8)continue;
      const normal=new THREE.Vector3().fromBufferAttribute(n,i).applyMatrix3(normalToHead).normalize();
      sum.normalize();if(normal.dot(sum)<.25)continue;
      normal.lerp(sum,.75*mask).normalize().applyMatrix3(normalBack).normalize();
      n.setXYZ(i,normal.x,normal.y,normal.z);changed++;
     }
     n.needsUpdate=true;seamNormalRepair.push({mesh:o.name,vertices:changed});
    });
   }
  }
 }
 function getSeamNormalRepair(){return seamNormalRepair.map(x=>({...x}));}
 profileStage('socket-normal-field');
 // V148: actual socket rim alignment against the adjacent head skin surface.
 // Restrict to skin pigment, never iris/sclera or moving lid edges.
 const socketRepair=[];
 if(faceShell){
  const hp=faceShell.geometry.getAttribute('position'),hw=faceShell.geometry.getAttribute('geceSkinWeight'),hn=faceShell.geometry.getAttribute('normal');
  if(hp&&hw&&hn){
   const inv=faceShell.matrixWorld.clone().invert();
   faceShell.geometry.computeBoundingBox();
   const radius=faceShell.geometry.boundingBox.getSize(new THREE.Vector3()).length()*.065;
   const bins=new Map(),cell=q=>[Math.floor(q.x/radius),Math.floor(q.y/radius),Math.floor(q.z/radius)],key=(x,y,z)=>x+':'+y+':'+z;
   if(radius>1e-8)for(let j=0;j<hp.count;j++){
    if(hw.getX(j)<.8)continue;
    const k=key(...cell(new THREE.Vector3().fromBufferAttribute(hp,j)));
    if(!bins.has(k))bins.set(k,[]);bins.get(k).push(j);
   }
   if(radius>1e-8)for(const eye of eyePatches){
    const g=eye.geometry,p=g.getAttribute('position'),w=g.getAttribute('geceSkinWeight');
    if(!p||!w||p.isInterleavedBufferAttribute)continue;
    const morphs=g.morphAttributes.position||[];
    if(morphs.some(a=>a.isInterleavedBufferAttribute||a.count!==p.count))continue;
    const toHead=inv.clone().multiply(eye.matrixWorld),fromHead=toHead.clone().invert();
    let changed=0;
    for(let i=0;i<p.count;i++){
     const mask=clamp((w.getX(i)-.65)/.35,0,1);if(mask<=0)continue;
     const local=new THREE.Vector3().fromBufferAttribute(p,i),q=local.clone().applyMatrix4(toHead);
     let best=radius*radius,near=-1;
     const [x,y,z]=cell(q);
     for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)for(const j of bins.get(key(x+a,y+b,z+c))||[]){
      const d=(q.x-hp.getX(j))**2+(q.y-hp.getY(j))**2+(q.z-hp.getZ(j))**2;
      if(d<best||(near>=0&&d===best&&j<near)){best=d;near=j;}
     }
     if(near<0)continue;
     const normal=new THREE.Vector3().fromBufferAttribute(hn,near).normalize();
     const surface=new THREE.Vector3().fromBufferAttribute(hp,near);
     const gap=q.clone().sub(surface).dot(normal);
     if(gap<radius*.035)continue;
     const shift=Math.min(gap-radius*.015,radius*.28)*mask*.8;
     const target=q.addScaledVector(normal,-shift).applyMatrix4(fromHead),delta=target.clone().sub(local);
     p.setXYZ(i,target.x,target.y,target.z);
     if(!g.morphTargetsRelative)for(const a of morphs)a.setXYZ(i,a.getX(i)+delta.x,a.getY(i)+delta.y,a.getZ(i)+delta.z);
     changed++;
    }
    if(changed){p.needsUpdate=true;for(const a of morphs)a.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();}
    socketRepair.push({mesh:eye.name,vertices:changed});
   }
  }
 }
 function getSocketRepair(){return socketRepair.map(x=>({...x}));}
 profileStage('socket-surface');
 // V150: soften baked brow and eye perimeter pigment boundaries on the
 // actual meshes, before appearance snapshots. Keep green iris and highlights.
 if(faceShell){
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  function pigmentPass(mesh,isHead){
   const g=mesh.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),skin=g.getAttribute('geceSkinWeight');
   if(!p||!c||!skin||c.count!==p.count)return;
   g.computeBoundingBox();const box=g.boundingBox,extent=box.getSize(new THREE.Vector3());
   const radius=Math.max(extent.x,extent.y,extent.z)*(isHead?.019:.042);
   if(radius<=1e-9||extent.y<=1e-9)return;
   const bins=new Map(),coords=i=>[Math.floor(p.getX(i)/radius),Math.floor(p.getY(i)/radius),Math.floor(p.getZ(i)/radius)],key=(x,y,z)=>x+':'+y+':'+z;
   const pigment=new Float32Array(p.count),colors=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){
    const r=c.getX(i),gg=c.getY(i),b=c.getZ(i),h=(p.getY(i)-box.min.y)/extent.y;
    colors.set([r,gg,b],i*3);
    const green=gg>r+.015&&gg>b+.015;
    const dark=smooth((.52-Math.max(r,gg,b))/.20);
    pigment[i]=isHead?(h>.48&&h<.81?dark*smooth((r-b+.025)/.10):0):skin.getX(i);
    if(green||(!isHead&&r>.78&&gg>.78&&b>.78))continue;
    const k=key(...coords(i));if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i);
   }
   for(let i=0;i<p.count;i++){
    const h=(p.getY(i)-box.min.y)/extent.y,r=colors[i*3],gg=colors[i*3+1],b=colors[i*3+2];
    if(isHead&&(h<=.48||h>=.81))continue;
    if(!isHead&&(gg>r+.015&&gg>b+.015))continue;
    const [x,y,z]=coords(i),px=p.getX(i),py=p.getY(i),pz=p.getZ(i);let total=0,marked=0,sr=0,sg=0,sb=0;
    for(let a=-1;a<=1;a++)for(let d=-1;d<=1;d++)for(let e=-1;e<=1;e++)for(const j of bins.get(key(x+a,y+d,z+e))||[]){
     const distance=boundedRadiusDistance(p.getX(j)-px,p.getY(j)-py,p.getZ(j)-pz,radius);
     if(distance>=1)continue;const w=(1-distance)**2;
     total+=w;marked+=w*pigment[j];sr+=w*colors[j*3];sg+=w*colors[j*3+1];sb+=w*colors[j*3+2];
    }
    if(total<=1e-8)continue;
    const boundary=marked/total;
    if(boundary<.06||boundary>.94)continue;
    // Only soften mixed-pigment borders; untouched central brow, sclera and iris.
    const amount=(isHead?.48:.54)*smooth(boundary/.24)*smooth((1-boundary)/.24);
    if(!isHead&&Math.max(r,gg,b)<.25)continue;
    c.setXYZ(i,r+(sr/total-r)*amount,gg+(sg/total-gg)*amount,b+(sb/total-b)*amount);
   }
   c.needsUpdate=true;
  }
  pigmentPass(faceShell,true);
  for(const eye of eyePatches)pigmentPass(eye,false);
 }
 profileStage('brow-pigment');
 // V151: finish the pale eye/socket fringe with a continuous local skin
 // transition. Keep isolated catchlights and the central sclera intact.
 for(const eye of eyePatches){
  const g=eye.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),w=g.getAttribute('geceSkinWeight');
  if(!p||!c||!w||p.count!==c.count)continue;
  g.computeBoundingBox();const size=g.boundingBox.getSize(new THREE.Vector3());
  const radius=Math.max(size.x,size.y,size.z)*.065;
  if(radius<=1e-8)continue;
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const bins=new Map(),colors=new Float32Array(p.count*3),weights=new Float32Array(p.count);
  const cell=i=>[Math.floor(p.getX(i)/radius),Math.floor(p.getY(i)/radius),Math.floor(p.getZ(i)/radius)],key=(a,b,d)=>a+':'+b+':'+d;
  for(let i=0;i<p.count;i++){
   colors.set([c.getX(i),c.getY(i),c.getZ(i)],i*3);weights[i]=w.getX(i);
   const k=key(...cell(i));if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i);
  }
  for(let i=0;i<p.count;i++){
   const r=colors[i*3],gg=colors[i*3+1],b=colors[i*3+2];
   // Green pigment, dark liner and central white catchlights are excluded.
   if(gg>r+.012&&gg>b+.012)continue;
   const pale=smooth((Math.min(r,gg,b)-.54)/.24);
   if(pale<=.001||weights[i]>.9)continue;
   const [x,y,z]=cell(i),px=p.getX(i),py=p.getY(i),pz=p.getZ(i);let total=0,skinTotal=0,sr=0,sg=0,sb=0;
   for(let a=-1;a<=1;a++)for(let d=-1;d<=1;d++)for(let e=-1;e<=1;e++)for(const j of bins.get(key(x+a,y+d,z+e))||[]){
    const dist=boundedRadiusDistance(p.getX(j)-px,p.getY(j)-py,p.getZ(j)-pz,radius);
    if(dist>=1)continue;const k=(1-dist)**2;total+=k;
    const sw=k*smooth((weights[j]-.55)/.4);
    skinTotal+=sw;sr+=sw*colors[j*3];sg+=sw*colors[j*3+1];sb+=sw*colors[j*3+2];
   }
   if(total<1e-8||skinTotal<1e-8)continue;
   const contact=skinTotal/total;
   // A bright pixel must physically border the skin collar; isolated eye
   // highlights cannot be selected by their color alone.
   const amount=.85*pale*smooth((contact-.12)/.32);
   if(amount<.001)continue;
   c.setXYZ(i,r+(sr/skinTotal-r)*amount,gg+(sg/skinTotal-gg)*amount,b+(sb/skinTotal-b)*amount);
   w.setX(i,weights[i]+(1-weights[i])*amount);
  }
  c.needsUpdate=true;w.needsUpdate=true;
 }
 profileStage('eye-fringe');
 // V152: reconstruct the lateral socket tail against the neighboring head
 // surface, using measured iris extent rather than a broad eye deformation.
 const lateralSocketRepair=[];
 if(faceShell&&eyePatches.length===2){
  const hg=faceShell.geometry,hp=hg.getAttribute('position'),hn=hg.getAttribute('normal'),hc=hg.getAttribute('color'),hw=hg.getAttribute('geceSkinWeight');
  if(hp&&hn&&hc&&hw){
   const inv=faceShell.matrixWorld.clone().invert(),eyes=[];
   const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
   for(const mesh of eyePatches){
    const g=mesh.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),w=g.getAttribute('geceSkinWeight'),n=g.getAttribute('normal');
    if(!p||!c||!w||!n||p.isInterleavedBufferAttribute)continue;
    const toHead=inv.clone().multiply(mesh.matrixWorld),pts=[],iris=[],center=new THREE.Vector3();let total=0;
    for(let i=0;i<p.count;i++){
     const q=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(toHead);pts.push(q);
     const weight=smooth((c.getY(i)-c.getX(i)-.025)/.075)*smooth((c.getY(i)-c.getZ(i)-.015)/.075);
     if(weight>.2){iris.push(q);center.addScaledVector(q,weight);total+=weight;}
    }
    if(total>0&&iris.length>8)eyes.push({mesh,g,p,c,w,n,toHead,pts,iris,center:center.multiplyScalar(1/total)});
   }
   if(eyes.length===2){
    const mid=(eyes[0].center.x+eyes[1].center.x)/2;
    for(const {mesh,g,p,c,w,n,toHead,pts,iris,center} of eyes){
     const side=Math.sign(center.x-mid),outer=Math.max(...iris.map(q=>(q.x-center.x)*side));
     const ry=Math.max(...iris.map(q=>Math.abs(q.y-center.y)));
     const reach=Math.max(...pts.map(q=>(q.x-center.x)*side))-outer;
     if(!side||outer<=1e-8||ry<=1e-8||reach<=1e-8)continue;
     const morphs=g.morphAttributes.position||[];
     if(morphs.some(a=>a.isInterleavedBufferAttribute||a.count!==p.count))continue;
     const fromHead=toHead.clone().invert(),backNormal=new THREE.Matrix3().getNormalMatrix(fromHead);
     const radius=Math.max(outer,ry)*1.5,candidates=[];
     for(let j=0;j<hp.count;j++){
      if(hw.getX(j)<.72)continue;
      const q=new THREE.Vector3().fromBufferAttribute(hp,j);
      if(Math.abs(q.x-center.x)>outer+reach+radius||Math.abs(q.y-center.y)>ry+radius)continue;
      candidates.push({j,q});
     }
     const grid=(items,step,point)=>{
      const bins=new Map(),cell=q=>[Math.floor(q.x/step),Math.floor(q.y/step),Math.floor(q.z/step)],key=(x,y,z)=>x+':'+y+':'+z;
      for(const item of items){const k=key(...cell(point(item)));if(!bins.has(k))bins.set(k,[]);bins.get(k).push(item);}
      return q=>{const [x,y,z]=cell(q),out=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)for(const item of bins.get(key(x+a,y+b,z+c))||[])out.push(item);return out;};
     };
     const nearbyHead=grid(candidates,radius,e=>e.q);
     // Preserve the actual open boundary of the eye shell. Quantize
     // positions first so UV splits and non-indexed triangles share edges.
     const eps=Math.max(radius*1e-5,1e-9),weld=new Map(),ids=[],representatives=[];
     for(let i=0;i<p.count;i++){
      const q=pts[i],k=[q.x,q.y,q.z].map(v=>Math.round(v/eps)).join(':');
      if(!weld.has(k)){weld.set(k,representatives.length);representatives.push(q);}
      ids.push(weld.get(k));
     }
     const edges=new Map(),idx=g.index,count=idx?idx.count:p.count;
     for(let t=0;t+2<count;t+=3){
      const v=[0,1,2].map(k=>ids[idx?idx.getX(t+k):t+k]);
      for(let k=0;k<3;k++){const a=v[k],b=v[(k+1)%3];if(a===b)continue;const key=a<b?a+':'+b:b+':'+a;edges.set(key,(edges.get(key)||0)+1);}
     }
     const border=new Set();
     for(const [key,count] of edges)if(count===1)for(const id of key.split(':'))border.add(Number(id));
     const boundary=Array.from(border,i=>representatives[i]),fade=radius*.13;
     const nearbyBorder=grid(boundary,fade,q=>q);
     function interiorWeight(q){
      let d=fade*fade;
      for(const b of nearbyBorder(q)){const dd=q.distanceToSquared(b);if(dd<d)d=dd;}
      return smooth(Math.sqrt(d)/fade);
     }
     let changed=0;
     for(let i=0;i<p.count;i++){
      const q=pts[i],x=(q.x-center.x)*side,y=Math.abs(q.y-center.y)/ry;
      const r=c.getX(i),gg=c.getY(i),b=c.getZ(i);
      // Do not disturb the iris, white highlights, or main lash arc.
      if(gg>r+.012&&gg>b+.012)continue;
      const tail=smooth((x-outer)/(reach*.72))*(1-smooth((y-1.15)/.85));
      if(tail<.001)continue;
      const near=[];
      for(const e of nearbyHead(q)){
       const d=e.q.distanceToSquared(q);if(d>radius*radius||(near.length===6&&(d>near[5].d||(d===near[5].d&&e.j>=near[5].j))))continue;
       near.push({...e,d});near.sort((a,b)=>a.d-b.d||a.j-b.j);if(near.length>6)near.pop();
      }
      if(near.length<3)continue;
      let sum=0;const surface=new THREE.Vector3(),normal=new THREE.Vector3(),color=new THREE.Vector3();
      for(const {j,q:point,d} of near){
       const k=1/Math.max(d,radius*radius*.012);
       sum+=k;surface.addScaledVector(point,k);normal.addScaledVector(new THREE.Vector3().fromBufferAttribute(hn,j),k);
       color.addScaledVector(new THREE.Vector3(hc.getX(j),hc.getY(j),hc.getZ(j)),k);
      }
      surface.multiplyScalar(1/sum);normal.normalize();color.multiplyScalar(1/sum);
      // Project toward the local tangent plane, retaining a tiny outward
      // offset to avoid opening a gap. Bound displacement to iris size.
      const gap=q.clone().sub(surface).dot(normal);
      const correction=clamp(gap-radius*.018,-radius*.15,radius*.35)*tail*.85*interiorWeight(q);
      const old=new THREE.Vector3().fromBufferAttribute(p,i),next=q.clone().addScaledVector(normal,-correction).applyMatrix4(fromHead),delta=next.clone().sub(old);
      p.setXYZ(i,next.x,next.y,next.z);
      if(!g.morphTargetsRelative)for(const a of morphs)a.setXYZ(i,a.getX(i)+delta.x,a.getY(i)+delta.y,a.getZ(i)+delta.z);
      const blend=tail*.96;
      c.setXYZ(i,r+(color.x-r)*blend,gg+(color.y-gg)*blend,b+(color.z-b)*blend);
      w.setX(i,w.getX(i)+(1-w.getX(i))*blend);
      const nn=new THREE.Vector3().fromBufferAttribute(n,i).normalize().lerp(normal.applyMatrix3(backNormal).normalize(),tail*.85).normalize();
      n.setXYZ(i,nn.x,nn.y,nn.z);changed++;
     }
     if(changed){p.needsUpdate=c.needsUpdate=w.needsUpdate=n.needsUpdate=true;for(const a of morphs)a.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();}
     lateralSocketRepair.push({mesh:mesh.name,vertices:changed});
    }
   }
  }
 }
 function getLateralSocketRepair(){return lateralSocketRepair.map(x=>({...x}));}
 // V153: refine the neck silhouette and continuous clothing surface.
 // Preserve the neck attachment rings, garment openings, joint weights,
 // animation clips and any relative morph displacement.
 model.traverse(o=>{
  if(!o.isMesh||!['Neck','Top_continuous_sleeves','Pants_continuous_hips_legs'].includes(o.name))return;
  const g=o.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal');
  if(!p||!n||p.isInterleavedBufferAttribute||p.itemSize!==3)return;
  const morphs=g.morphAttributes.position||[];
  if(morphs.some(a=>a.isInterleavedBufferAttribute||a.count!==p.count||a.itemSize!==3))return;
  g.computeBoundingBox();const b=g.boundingBox,size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());
  if(size.y<=1e-8||size.length()<=1e-8)return;
  if(o.name==='Neck'){
   for(let i=0;i<p.count;i++){
    const h=clamp((p.getY(i)-b.min.y)/size.y,0,1);
    // Shape the middle only: both existing head/shirt attachments stay fixed.
    const taper=1-.095*Math.sin(Math.PI*h)**2;
    const x=center.x+(p.getX(i)-center.x)*taper,z=center.z+(p.getZ(i)-center.z)*taper;
    const dx=x-p.getX(i),dz=z-p.getZ(i);
    p.setXYZ(i,x,p.getY(i),z);
    if(!g.morphTargetsRelative)for(const a of morphs)a.setXYZ(i,a.getX(i)+dx,a.getY(i),a.getZ(i)+dz);
   }
   p.needsUpdate=true;for(const a of morphs)a.needsUpdate=true;
   g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  }
  // Smooth duplicate-position normal seams, but retain genuinely sharp
  // hems and sleeve edges by an angle guard.
  const eps=Math.max(1e-9,size.length()*.00002),groups=new Map();
  for(let i=0;i<p.count;i++){
   const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v/eps)).join(':');
   if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);
  }
  const normals=Float32Array.from(n.array);
  smoothSeamNormals(THREE,normals,groups,n,.60);
  n.needsUpdate=true;
 });
 profileStage('lateral-socket-and-clothing');
 // V124: conservative, opt-in eye dome depth correction for visual A/B inspection.
 // Leave the socket rim, lid meshes and their morph animation untouched.
 // Work in mesh-local coordinates and preserve the original geometry for rollback.
 const eyeDepthLayers=eyePatches.map(eye=>{
  const g=eye.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),skin=g.getAttribute('geceSkinWeight');
  if(!p||!c||!skin)return null;
  const base=Float32Array.from(p.array),weights=new Float32Array(p.count);
  let cx=0,cy=0,total=0;
  for(let i=0;i<p.count;i++){
   const w=clamp((c.getY(i)-c.getX(i)-.025)/.10,0,1)*clamp((c.getY(i)-c.getZ(i)-.015)/.09,0,1);
   cx+=p.getX(i)*w;cy+=p.getY(i)*w;total+=w;
  }
  if(total<1e-5)return null;
  cx/=total;cy/=total;
  let rx=0,ry=0;
  for(let i=0;i<p.count;i++){rx=Math.max(rx,Math.abs(p.getX(i)-cx));ry=Math.max(ry,Math.abs(p.getY(i)-cy));}
  const span=Math.min(rx,ry);if(!(span>0))return null;
  for(let i=0;i<p.count;i++){
   const radius=Math.hypot((p.getX(i)-cx)/rx,(p.getY(i)-cy)/ry);
   const t=clamp(1-radius/.62,0,1);
   weights[i]=t*t*(3-2*t)*(1-clamp(skin.getX(i)*4,0,1));
  }
  const n=g.getAttribute('normal');return {g,p,base,weights,span,n,normal:n?Float32Array.from(n.array):null};
 }).filter(Boolean);
 let eyeDepth=0;
 function setEyeDepth(amount=0){
  if(disposed)throw Error('Gece actor disposed');
  if(!Number.isFinite(amount)||amount<0||amount>1)throw RangeError('Invalid eye depth');
  if(orbitalAmount!==0&&amount!==0)throw Error('Reset orbital shape before eye depth comparison');
  if(amount===eyeDepth)return eyeDepth;
  for(const {g,p,base,weights,span,n,normal} of eyeDepthLayers){
   p.array.set(base);
   for(let i=0;i<p.count;i++)p.setZ(i,base[i*p.itemSize+2]-span*.08*weights[i]*amount);
   p.needsUpdate=true;if(amount===0&&n&&normal){n.array.set(normal);n.needsUpdate=true;}else g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  }
  eyeDepth=amount;return eyeDepth;
 }
 function getEyeDepth(){return {amount:eyeDepth,layers:eyeDepthLayers.length};}
 // V128: shared orbital deformation in head space, including lid and lash surfaces.
 // Experimental only: the city keeps the approved baseline until visual QA.
 const orbitCenters=[];
 if(faceShell){
  const inv=faceShell.matrixWorld.clone().invert();
  for(const eye of eyePatches){
   const p=eye.geometry.getAttribute('position'),c=eye.geometry.getAttribute('color');
   if(!p||!c)continue;
   const transform=inv.clone().multiply(eye.matrixWorld),center=new THREE.Vector3(),q=new THREE.Vector3();let total=0;
   for(let i=0;i<p.count;i++){
    const w=clamp((c.getY(i)-c.getX(i)-.025)/.10,0,1)*clamp((c.getY(i)-c.getZ(i)-.015)/.09,0,1);
    if(w>0){q.fromBufferAttribute(p,i).applyMatrix4(transform);center.addScaledVector(q,w);total+=w;}
   }
   if(total<1e-5)continue;
   center.multiplyScalar(1/total);let rx=0,ry=0;
   for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i).applyMatrix4(transform);rx=Math.max(rx,Math.abs(q.x-center.x));ry=Math.max(ry,Math.abs(q.y-center.y));}
   if(rx>1e-5&&ry>1e-5)orbitCenters.push({center,rx,ry});
  }
 }
 const orbitalLayers=[];
 if(faceShell&&orbitCenters.length===2){
  const inv=faceShell.matrixWorld.clone().invert();
  model.traverse(o=>{
   if(!o.isMesh||!/^Gece_(head_reference|fixed_eye_[LR]|[LR]_(upper|lower)_lid|LashBacking_[LR])$/.test(o.name))return;
   const g=o.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal');
   if(!p||p.itemSize!==3||p.isInterleavedBufferAttribute)return;
   const morphs=(g.morphAttributes.position||[]).map(a=>({a,base:Float32Array.from(a.array)}));
   if(morphs.some(({a})=>a.isInterleavedBufferAttribute||a.count!==p.count||a.itemSize!==3))return;
   const toHead=inv.clone().multiply(o.matrixWorld);
   orbitalLayers.push({g,p,n,base:Float32Array.from(p.array),normal:n?Float32Array.from(n.array):null,morphs,toHead,fromHead:toHead.clone().invert()});
  });
 }
 let orbitalAmount=0;
 function orbitalWarp(q,amount){
  let dz=0;
  for(const {center,rx,ry} of orbitCenters){
   const x=(q.x-center.x)/(rx*1.35),y=(q.y-center.y)/(ry*1.65),z=(q.z-center.z)/Math.max(rx,ry);
   const t=clamp(1-Math.hypot(x,y,z*.65),0,1);
   const front=clamp((z+1)/.65,0,1);
   dz=Math.max(dz,Math.min(rx,ry)*.24*t*t*(3-2*t)*front);
  }
  if(orbitalProfile==='corner'||orbitalProfile==='cheek'){
   let extraZ=0,shiftX=0;
   for(const {center,rx,ry} of orbitCenters){
    const side=Math.sign(center.x-(orbitCenters[0].center.x+orbitCenters[1].center.x)*.5);
    const x=(q.x-center.x)*side/rx,y=(q.y-center.y)/ry,z=(q.z-center.z)/Math.max(rx,ry);
    const t=clamp(1-Math.hypot((x-.72)/.65,y/.85,z/.95),0,1);
    const w=t*t*(3-2*t);
    extraZ+=Math.min(rx,ry)*.25*w;
    shiftX-=side*rx*.12*w;
   }
   q.x+=shiftX*amount;dz+=extraZ;
  }
  // V135: bilateral cheek transition, confined below the orbital rim.
  // Keep the centerline (nose/mouth) and rear skull out of the deformation.
  if(orbitalProfile==='cheek'&&orbitCenters.length===2){
   const mid=(orbitCenters[0].center.x+orbitCenters[1].center.x)*.5;
   for(const {center,rx,ry} of orbitCenters){
    const side=Math.sign(center.x-mid),x=(q.x-center.x)*side/rx,y=(q.y-center.y)/ry,z=(q.z-center.z)/Math.max(rx,ry);
    const t=clamp(1-Math.hypot((x-.55)/.95,(y+1.05)/.82,z/1.2),0,1);
    const w=t*t*(3-2*t)*clamp(Math.abs(q.x-mid)/rx,0,1);
    q.x-=side*rx*.09*w*amount;
    dz-=Math.min(rx,ry)*.12*w;
   }
  }
  // V143: independent rounded socket profile. Compress the lateral tail
  // smoothly across the entire outer half, not just a narrow central bump.
  if(orbitalProfile==='rounded'&&orbitCenters.length===2){
   dz=0;
   const mid=(orbitCenters[0].center.x+orbitCenters[1].center.x)*.5;
   for(const {center,rx,ry} of orbitCenters){
    const side=Math.sign(center.x-mid);
    const x=(q.x-center.x)*side/rx,y=(q.y-center.y)/ry,z=(q.z-center.z)/Math.max(rx,ry);
    const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
    const w=smooth((x-.35)/.55)*(1-smooth((x-1.05)/.65))*(1-smooth((Math.abs(y)-.45)/1.05))*(1-smooth(Math.abs(z)/1.4));
    q.x-=side*rx*.36*w*amount;
    q.y-=y*ry*.18*w*amount;
    dz+=Math.min(rx,ry)*.32*w;
   }
  }
  q.z-=dz*amount;return q;
 }
 function setOrbitalShape(amount=0){
  if(disposed)throw Error('Gece actor disposed');
  if(!Number.isFinite(amount)||amount<0||amount>1)throw RangeError('Invalid orbital shape');
  if(eyeDepth!==0&&amount!==0)throw Error('Reset eye depth before orbital comparison');
  if(amount===orbitalAmount)return orbitalAmount;
  const q=new THREE.Vector3(),v=new THREE.Vector3(),original=new THREE.Vector3();
  for(const {g,p,n,base,normal,morphs,toHead,fromHead} of orbitalLayers){
   p.array.set(base);
   for(const {a,base:src} of morphs)a.array.set(src);
   if(amount!==0)for(let i=0;i<p.count;i++){
    const j=i*3;original.fromArray(base,j);
    q.copy(original).applyMatrix4(toHead);orbitalWarp(q,amount).applyMatrix4(fromHead);p.setXYZ(i,q.x,q.y,q.z);
    for(const {a,base:src} of morphs){
     v.fromArray(src,j);if(g.morphTargetsRelative)v.add(original);
     v.applyMatrix4(toHead);orbitalWarp(v,amount).applyMatrix4(fromHead);
     if(g.morphTargetsRelative)v.sub(q);
     a.setXYZ(i,v.x,v.y,v.z);
    }
   }
   p.needsUpdate=true;for(const {a} of morphs)a.needsUpdate=true;
   if(amount===0&&n&&normal){n.array.set(normal);n.needsUpdate=true;}else g.computeVertexNormals();
   g.computeBoundingBox();g.computeBoundingSphere();
  }
  orbitalAmount=amount;return orbitalAmount;
 }
 function getOrbitalShape(){return {amount:orbitalAmount,centers:orbitCenters.length,layers:orbitalLayers.length};}
 // V132: optional outer-corner refinement using the same spatial field for
 // face, eyelids and lashes, including absolute and relative morph endpoints.
 // Keep the broad V128 profile available as a separate A/B baseline.
 let orbitalProfile='broad';
 function setOrbitalProfile(profile='broad'){
  if(disposed)throw Error('Gece actor disposed');
  if(!['broad','corner','cheek','rounded'].includes(profile))throw RangeError('Invalid orbital profile');
  if(profile===orbitalProfile)return profile;
  const amount=orbitalAmount;
  if(amount!==0)setOrbitalShape(0);
  orbitalProfile=profile;
  if(amount!==0)setOrbitalShape(amount);
  return orbitalProfile;
 }
 function getOrbitalProfile(){return orbitalProfile;}

 profileStage('orbital-shapes');
 // V158: separate optical pigment from the skin shader at the draw-call level.
 // Keep the original skinned topology and morph channels: a new floating
 // eyeball would not automatically follow the authored blink animation.
 const opticalAudit=[];
 for(const eye of eyePatches){
  const raw=rawEyePigments.get(eye),g=eye.geometry,c=g.getAttribute('color'),w=g.getAttribute('geceSkinWeight');
  const layer=collarTopology.find(x=>x.g===g);
  if(!raw||!c||!w||!layer||raw.count!==c.count||raw.itemSize!==c.itemSize)throw Error('Gece eye pigment contract '+eye.name);
  const original=raw.material,skinMaterial=eye.material;
  const optical=new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,transparent:false,opacity:1,depthWrite:true,depthTest:true,toneMapped:false});
  optical.name='Gece isolated optical pigment V158';
  let restored=0,white=0,iris=0;
  for(let i=0;i<c.count;i++){
   const j=i*c.itemSize,r=raw.data[j],gg=raw.data[j+1],bl=raw.data[j+2];
   const warm=r>.40&&r-gg>.035&&r-bl>.035;
   if(warm)continue;
   c.setXYZ(i,r,gg,bl);w.setX(i,0);restored++;
   if(Math.min(r,gg,bl)>.55&&Math.max(r,gg,bl)-Math.min(r,gg,bl)<.13)white++;
   if(gg>r+.025&&gg>bl+.015)iris++;
  }
  c.needsUpdate=w.needsUpdate=true;
  // Existing inner/collar groups are contiguous and their index offsets
  // remain unchanged when the optional collar triangulation is switched.
  const groups=g.groups;
  if(!groups.length)throw Error('Missing Gece optical draw group');
  const first=groups[0];first.materialIndex=0;
  for(let i=1;i<groups.length;i++)groups[i].materialIndex=1;
  eye.material=[optical,skinMaterial];
  opticalAudit.push({mesh:eye.name,restored,white,iris,groups:groups.length});
 }
 function getOpticalAudit(){return opticalAudit.map(x=>({...x}));}
 profileStage('optical-materials');
 // V160: rebuild normal targets from the final edited lid geometry.
 // Match the surrounding skin response rather than using an unlit pink patch.
 const blinkLidAudit=[],closedLidLines=[],closedSeams=[];
 // V165: use final head skin samples in shared model coordinates.
 const seamHead=faceShell?.geometry,shp=seamHead?.getAttribute('position'),shc=seamHead?.getAttribute('color'),shn=seamHead?.getAttribute('normal'),shw=seamHead?.getAttribute('geceSkinWeight');
 if(seamHead)seamHead.computeBoundingBox();
 const seamSpan=seamHead?.boundingBox?.getSize(new THREE.Vector3()).length()||0,seamReach=seamSpan*.065;
 const sampleLid=shp&&shc&&shn&&shw&&seamReach>1e-8?createWeightedLidField(shp,shc,shw,seamReach):null;
 model.traverse(o=>{
  if(!o.isMesh||!/^Gece_[LR]_(upper|lower)_lid$/.test(o.name))return;
  const g=o.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),old=o.material;
  if(!p||!c||Array.isArray(old))throw Error('Invalid animated eyelid '+o.name);
  const targets=g.morphAttributes.position||[];
  let seamVertices=0,maxSeamShift=0;
  const seamTone=new Float32Array(p.count*3),seamWeight=new Float32Array(p.count);
  if(sampleLid&&targets.length){
   const toHead=faceShell.matrixWorld.clone().invert().multiply(o.matrixWorld),fromHead=toHead.clone().invert();
   const last=targets[targets.length-1];
   for(let i=0;i<p.count;i++){
    const orig=new THREE.Vector3().fromBufferAttribute(p,i);
    const local=new THREE.Vector3().fromBufferAttribute(last,i);
    if(g.morphTargetsRelative)local.add(orig);
    const q=local.clone().applyMatrix4(toHead),[sr,sg,sb,total,best,near]=sampleLid(q.x,q.y,q.z),tone=new THREE.Vector3(sr,sg,sb);
    if(!total||near<0)continue;
    const t=clamp(1-best/seamReach,0,1),w=t*t*(3-2*t);
    seamWeight[i]=w; tone.multiplyScalar(w/total);tone.toArray(seamTone,i*3);
    // Only near the head surface: correct the normal-direction step, never
    // drag the eyelid toward a distant rim or modify the open base mesh.
    const n=new THREE.Vector3().fromBufferAttribute(shn,near).normalize();
    const h=new THREE.Vector3().fromBufferAttribute(shp,near);
    const distance=q.clone().sub(h).dot(n);
    if(Math.abs(distance)<seamSpan*.012&&w>.25){
     const shift=clamp(-distance*.4,-seamSpan*.002,seamSpan*.002)*w;
     const adjusted=q.clone().addScaledVector(n,shift).applyMatrix4(fromHead);
     const delta=adjusted.sub(local);
     for(let k=Math.max(0,targets.length-2);k<targets.length;k++){
      const attr=targets[k],factor=k===targets.length-1?1:.35;
      attr.setXYZ(i,attr.getX(i)+delta.x*factor,attr.getY(i)+delta.y*factor,attr.getZ(i)+delta.z*factor);
      attr.needsUpdate=true;
     }
     maxSeamShift=Math.max(maxSeamShift,Math.abs(shift));
    }
    if(w>.05)seamVertices++;
   }
  }
  g.setAttribute('geceLidSeamTone',new THREE.BufferAttribute(seamTone,3));
  g.setAttribute('geceLidSeamWeight',new THREE.BufferAttribute(seamWeight,1));
  // V161: preserve socket seam normals; add only welded deformation deltas.
  const seamBase=g.getAttribute('normal')?.clone();
  const weldNormals=geometry=>{
   geometry.computeVertexNormals();
   const pos=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),groups=new Map(),keys=[];
   for(let i=0;i<pos.count;i++){
    const key=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(v=>Math.round(v*100000)).join(':');
    keys.push(key);
    if(!groups.has(key))groups.set(key,new THREE.Vector3());
    groups.get(key).add(new THREE.Vector3().fromBufferAttribute(n,i));
   }
   for(const v of groups.values())v.normalize();
   for(let i=0;i<pos.count;i++){const v=groups.get(keys[i]);n.setXYZ(i,v.x,v.y,v.z);}
   n.needsUpdate=true;
  };
  weldNormals(g);
  const geometricBase=g.getAttribute('normal').clone();
  if(seamBase)g.setAttribute('normal',seamBase);
  const base=g.getAttribute('normal');
  g.morphAttributes.normal=targets.map(a=>{
   const temp=new THREE.BufferGeometry();
   const values=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){
    const k=i*3;
    values[k]=a.getX(i)+(g.morphTargetsRelative?p.getX(i):0);
    values[k+1]=a.getY(i)+(g.morphTargetsRelative?p.getY(i):0);
    values[k+2]=a.getZ(i)+(g.morphTargetsRelative?p.getZ(i):0);
   }
   temp.setAttribute('position',new THREE.BufferAttribute(values,3));
   if(g.index)temp.setIndex(g.index.clone());
   weldNormals(temp);
   const n=temp.getAttribute('normal'),out=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){
    const k=i*3;
    const v=new THREE.Vector3().fromBufferAttribute(base,i).add(new THREE.Vector3().fromBufferAttribute(n,i).sub(new THREE.Vector3().fromBufferAttribute(geometricBase,i))).normalize();
    out[k]=v.x-(g.morphTargetsRelative?base.getX(i):0);
    out[k+1]=v.y-(g.morphTargetsRelative?base.getY(i):0);
    out[k+2]=v.z-(g.morphTargetsRelative?base.getZ(i):0);
   }
   temp.dispose();return new THREE.BufferAttribute(out,3);
  });
  const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.94,metalness:0,side:THREE.DoubleSide,transparent:false,opacity:1,depthWrite:true,depthTest:true});
  material.name='Gece animated skin eyelid V167';
  applySkinResponse(material);
  const seamClosure={value:0},skinShader=material.onBeforeCompile;
  material.onBeforeCompile=function(shader,renderer){
   skinShader.call(this,shader,renderer);
   shader.uniforms.geceLidSeamClosure=seamClosure;
   shader.vertexShader='attribute vec3 geceLidSeamTone; attribute float geceLidSeamWeight; varying vec3 vGeceLidSeamTone; varying float vGeceLidSeamWeight;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGeceLidSeamTone=geceLidSeamTone; vGeceLidSeamWeight=geceLidSeamWeight;');
   shader.fragmentShader='uniform float geceLidSeamClosure; varying vec3 vGeceLidSeamTone; varying float vGeceLidSeamWeight;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vGeceLidSeamTone/max(vGeceLidSeamWeight,0.0001),clamp(vGeceLidSeamWeight*geceLidSeamClosure*0.8,0.0,1.0));');
  };
  material.customProgramCacheKey=()=> 'gece-lid-seam-v167';
  const drivingLid=model.getObjectByName(o.name.replace('_lower_lid','_upper_lid'))||o;
  closedSeams.push({lid:drivingLid,closure:seamClosure});
  // V164: derive the closed lash crease from the authored upper-lid
  // closure target, not from a detached overlay or arbitrary screen position.
  if(/_upper_lid$/.test(o.name)&&targets.length){
   const last=targets[targets.length-1],coords=[];
   let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
   for(let i=0;i<p.count;i++){
    const x=last.getX(i)+(g.morphTargetsRelative?p.getX(i):0);
    const y=last.getY(i)+(g.morphTargetsRelative?p.getY(i):0);
    coords.push([x,y]);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
   }
   const width=maxX-minX,height=maxY-minY;
   if(width>1e-8&&height>1e-8){
    const bins=32,edge=Array(bins+1).fill(Infinity);
    for(const [x,y] of coords){const k=Math.round(clamp((x-minX)/width,0,1)*bins);edge[k]=Math.min(edge[k],(y-minY)/height);}
    for(let k=0;k<=bins;k++)if(!Number.isFinite(edge[k])){
     let left=k-1,right=k+1;
     while(left>=0&&!Number.isFinite(edge[left]))left--;
     while(right<=bins&&!Number.isFinite(edge[right]))right++;
     edge[k]=left<0?edge[right]:right>bins?edge[left]:edge[left]+(edge[right]-edge[left])*(k-left)/(right-left);
    }
    const curve=edge.map((v,k)=>(edge[Math.max(0,k-1)]+2*v+edge[Math.min(bins,k+1)])/4);
    const uv=new Float32Array(p.count*2);
    for(let i=0;i<coords.length;i++){
     const [x,y]=coords[i],u=clamp((x-minX)/width,0,1),q=u*bins,k=Math.min(bins-1,Math.floor(q));
     const bottom=curve[k]+(curve[k+1]-curve[k])*(q-k);
     uv[i*2]=u;uv[i*2+1]=(y-minY)/height-bottom;
    }
    g.setAttribute('geceClosedCrease',new THREE.BufferAttribute(uv,2));
    const closure={value:0},original=material.onBeforeCompile;
    material.onBeforeCompile=function(shader,renderer){
     original.call(this,shader,renderer);
     shader.uniforms.geceCreaseClosure=closure;
     shader.vertexShader='attribute vec2 geceClosedCrease; varying vec2 vGeceClosedCrease;\n'+shader.vertexShader;
     shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGeceClosedCrease=geceClosedCrease;');
     shader.fragmentShader='uniform float geceCreaseClosure; varying vec2 vGeceClosedCrease;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float creaseU=vGeceClosedCrease.x;
      float creaseTaper=smoothstep(0.06,0.18,creaseU)*(1.0-smoothstep(0.82,0.94,creaseU));
      float creaseBand=1.0-smoothstep(0.012,0.045,abs(vGeceClosedCrease.y-0.032));
      outgoingLight=mix(outgoingLight,vec3(0.16,0.065,0.052),creaseBand*creaseTaper*geceCreaseClosure*0.78);
      #include <opaque_fragment>`);
    };
    material.customProgramCacheKey=()=> 'gece-hybrid-skin-closed-crease-v167';
    closedLidLines.push({lid:o,closure});
   }
  }
  o.material=material;
  blinkLidAudit.push({mesh:o.name,vertices:c.count,morphs:targets.length,normalMorphs:g.morphAttributes.normal.length,seamVertices,maxSeamShift});
 });
 function getBlinkLidAudit(){return blinkLidAudit.map(x=>({...x}));}
 // Static lash backing belongs to the open eye silhouette. Fade only
 // that layer near closure, leaving the moving lids and optical mesh intact.
 const blinkBacking=['L','R'].map(side=>{
  const lid=model.getObjectByName('Gece_'+side+'_upper_lid');
  const mesh=model.getObjectByName('Gece_LashBacking_'+side);
  if(!lid||!mesh||Array.isArray(mesh.material))return null;
  mesh.material=mesh.material.clone();
  return {lid,mesh,opacity:mesh.material.opacity,visible:mesh.visible,transparent:mesh.material.transparent,depthWrite:mesh.material.depthWrite};
 }).filter(Boolean);
 function updateBlinkBacking(){
  for(const {lid,mesh,opacity,visible,transparent,depthWrite} of blinkBacking){
   const close=clamp((lid.morphTargetInfluences||[]).reduce((sum,v,k)=>sum+v*(k+1)/4,0),0,1);
   const t=clamp((close-.35)/.5,0,1),fade=1-t*t*(3-2*t);
   mesh.visible=visible&&fade>.001;
   mesh.material.opacity=opacity*fade;
   const blending=fade<.999;
   if(mesh.material.transparent!==(transparent||blending)){mesh.material.transparent=transparent||blending;mesh.material.needsUpdate=true;}
   mesh.material.depthWrite=depthWrite&&!blending;
  }
 }

 profileStage('blink-and-lid-geometry');
 // V112: reusable iris-local coordinates and composable palette/pattern profiles.
 const irisLayers=eyePatches.map(eye=>{
  const g=eye.geometry,c=g.getAttribute('color'),p=g.getAttribute('position'),skin=g.getAttribute('geceSkinWeight');
  if(!c||!p)return null;
  const base=Float32Array.from(c.array),mask=new Float32Array(c.count),uv=new Float32Array(c.count*2);
  let sx=0,sy=0,sum=0;
  for(let i=0;i<c.count;i++){
   const r=c.getX(i),gg=c.getY(i),b=c.getZ(i);
   const green=clamp((gg-r-.025)/.10,0,1)*clamp((gg-b-.015)/.09,0,1);
   const w=mask[i]=green*(1-clamp((skin?.getX(i)||0)*2,0,1));
   sx+=p.getX(i)*w;sy+=p.getY(i)*w;sum+=w;
  }
  const cx=sx/(sum||1),cy=sy/(sum||1);
  let rx=0,ry=0;
  for(let i=0;i<c.count;i++)if(mask[i]>.3){rx=Math.max(rx,Math.abs(p.getX(i)-cx));ry=Math.max(ry,Math.abs(p.getY(i)-cy));}
  for(let i=0;i<c.count;i++){uv[i*2]=(p.getX(i)-cx)/Math.max(rx,.0001);uv[i*2+1]=(p.getY(i)-cy)/Math.max(ry,.0001);}
  // Pupil selection uses only dark central eye pigment, never the outer liner.
  const pupil=new Float32Array(c.count);
  for(let i=0;i<c.count;i++){
   const x=uv[i*2],y=uv[i*2+1],j=i*c.itemSize;
   const l=.2126*base[j]+.7152*base[j+1]+.0722*base[j+2];
   pupil[i]=clamp((.22-l)/.15,0,1)*clamp((.72-Math.hypot(x,y))/.22,0,1)*(1-clamp((skin?.getX(i)||0)*2,0,1));
  }
  return {eye,c,base,mask,uv,pupil};
 }).filter(Boolean);
 // V163: fixed-eye baked outer eyeliner remains visible even with static
 // lash backing hidden. Replace ONLY peripheral dark pigment at closure;
 // keep the central pupil, iris, underlying socket and open-eye appearance.
 const blinkOptical=[];
 for(const {eye,c,base,mask,uv,pupil} of irisLayers){
  const g=eye.geometry,p=g.getAttribute('position'),skin=g.getAttribute('geceSkinWeight');
  const mat=Array.isArray(eye.material)?eye.material[0]:null;
  const side=eye.name.endsWith('_L')?'L':'R',lid=model.getObjectByName('Gece_'+side+'_upper_lid');
  if(!mat||!lid||!p||!skin)continue;
  const samples=[];
  for(let i=0;i<c.count;i++)if(skin.getX(i)>.45&&base[i*c.itemSize]>.38&&base[i*c.itemSize]-base[i*c.itemSize+1]>.025)samples.push(i);
  if(!samples.length)continue;
  const weights=new Float32Array(c.count),tones=new Float32Array(c.count*3);
  let vertices=0;
  for(let i=0;i<c.count;i++){
   const j=i*c.itemSize,x=uv[i*2],y=uv[i*2+1],radius=Math.hypot(x,y);
   const lum=.2126*base[j]+.7152*base[j+1]+.0722*base[j+2];
   // V167: mask peripheral sclera fragments in addition to dark liner.
   const darkRim=clamp((radius-.90)/.28,0,1)*clamp((.48-lum)/.24,0,1);
   const neutral=Math.max(base[j],base[j+1],base[j+2])-Math.min(base[j],base[j+1],base[j+2]);
   const paleCorner=clamp((Math.abs(x)-1.12)/.36,0,1)*clamp((lum-.32)/.23,0,1)*(1-clamp((neutral-.10)/.18,0,1));
   const w=Math.max(darkRim,paleCorner)*(1-clamp(mask[i]*3,0,1))*(1-clamp(pupil[i]*3,0,1))*(1-clamp(skin.getX(i)*2,0,1));
   weights[i]=w;if(w<.001)continue;vertices++;
   const nearest=[];
   for(const k of samples){
    const d=(p.getX(i)-p.getX(k))**2+(p.getY(i)-p.getY(k))**2+(p.getZ(i)-p.getZ(k))**2;
    if(nearest.length===4&&d>=nearest[3].d)continue;
    nearest.push({k,d});nearest.sort((a,b)=>a.d-b.d);if(nearest.length>4)nearest.pop();
   }
   let total=0;
   for(const {k,d} of nearest){const q=1/Math.max(d,1e-8);total+=q;for(let n=0;n<3;n++)tones[i*3+n]+=base[k*c.itemSize+n]*q;}
   if(total)for(let n=0;n<3;n++)tones[i*3+n]*=w/total;
  }
  g.setAttribute('geceBlinkRimWeight',new THREE.BufferAttribute(weights,1));
  g.setAttribute('geceBlinkRimTone',new THREE.BufferAttribute(tones,3));
  const closure={value:0};
  mat.onBeforeCompile=shader=>{
   shader.uniforms.geceBlinkClosure=closure;
   shader.vertexShader='attribute float geceBlinkRimWeight; attribute vec3 geceBlinkRimTone; varying float vGeceBlinkRimWeight; varying vec3 vGeceBlinkRimTone;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGeceBlinkRimWeight=geceBlinkRimWeight; vGeceBlinkRimTone=geceBlinkRimTone;');
   shader.fragmentShader='uniform float geceBlinkClosure; varying float vGeceBlinkRimWeight; varying vec3 vGeceBlinkRimTone;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vGeceBlinkRimTone/max(vGeceBlinkRimWeight,0.0001),clamp(vGeceBlinkRimWeight*geceBlinkClosure,0.0,1.0));');
  };
  mat.customProgramCacheKey=()=> 'gece-blink-rim-v167';
  mat.needsUpdate=true;
  blinkOptical.push({lid,closure,mesh:eye.name,vertices});
 }
 function getBlinkRimAudit(){return blinkOptical.map(({mesh,vertices,closure})=>({mesh,vertices,closure:closure.value}));}
 let eyeStyle='original',appearanceRevision=0;
 const eyeProfiles=Object.freeze({original:null,blue:{hue:[.20,.54,.93]},violet:{hue:[.66,.30,.90]},amber:{hue:[.89,.50,.15]},'violet-star':{hue:[.66,.30,.90],pattern:'star'},'amber-ring':{hue:[.89,.50,.15],pattern:'ring'},'blue-spiral':{hue:[.20,.54,.93],pattern:'spiral'},'amber-cat':{hue:[.89,.50,.15],pupil:'slit'},'violet-diamond':{hue:[.66,.30,.90],pupil:'diamond'}});
 function setEyeStyle(style='original'){
  if(disposed)throw Error('Gece actor disposed');
  if(!Object.prototype.hasOwnProperty.call(eyeProfiles,style))throw RangeError('Unknown eye style');
  if(style===eyeStyle)return appearanceRevision;
  const profile=eyeProfiles[style];
  for(const {c,base,mask,uv,pupil} of irisLayers){
   c.array.set(base);
   if(profile)for(let i=0;i<c.count;i++){
    const j=i*c.itemSize,w=mask[i];if(w===0&&!(profile.pupil&&pupil[i]>0))continue;
    const hue=profile.hue,x=uv[i*2],y=uv[i*2+1],radius=Math.hypot(x,y),angle=Math.atan2(y,x);
    let motif=0;
    if(profile.pattern==='star'){const edge=.45+.20*Math.cos(5*angle-Math.PI/2);motif=clamp(1-Math.abs(radius-edge)/.12,0,1);}
    if(profile.pattern==='ring')motif=clamp(1-Math.abs(radius-.70)/.12,0,1);
    if(profile.pattern==='spiral')motif=Math.pow(.5+.5*Math.cos(2*angle-radius*9),7)*clamp(1-radius,0,1);
    const luminance=.2126*base[j]+.7152*base[j+1]+.0722*base[j+2];
    const scale=luminance/(.2126*hue[0]+.7152*hue[1]+.0722*hue[2]);
    for(let k=0;k<3;k++){const tinted=clamp(hue[k]*scale,0,1);c.array[j+k]=clamp(base[j+k]*(1-w)+(tinted+(1-tinted)*motif*.55)*w,0,1);}
   }
   // Repaint only the existing iris and central pupil footprint.
   if(profile?.pupil)for(let i=0;i<c.count;i++){
    const j=i*c.itemSize,x=uv[i*2],y=uv[i*2+1],r=Math.hypot(x,y);
    const area=Math.max(mask[i],pupil[i])*clamp((.85-r)/.18,0,1);
    if(area<=0)continue;
    const shape=profile.pupil==='slit'?Math.hypot(x/.14,y/.55):Math.abs(x)/.32+Math.abs(y)/.48;
    const ink=clamp((1.12-shape)/.24,0,1);
    const recover=pupil[i]*(1-ink);
    for(let k=0;k<3;k++){
     const filled=c.array[j+k]+(profile.hue[k]*.65-c.array[j+k])*recover;
     c.array[j+k]=clamp(filled+(.018-filled)*ink*area,0,1);
    }
   }
   c.needsUpdate=true;
  }
  eyeStyle=style;return ++appearanceRevision;
 }
 function getEyeStyle(){return {style:eyeStyle,revision:appearanceRevision,irisVertices:irisLayers.map(l=>l.mask.reduce((n,w)=>n+(w>0?1:0),0))};}
 // V114: reversible lash pigment module, independent from iris profiles.
 // Never recolor skin or pale backing vertices; preserve all facial morphs.
 const lashLayers=[];
 model.traverse(o=>{
  if(!o.isMesh||!/^Gece_LashBacking_[LR]$/.test(o.name))return;
  const c=o.geometry.getAttribute('color');if(!c)return;
  const base=Float32Array.from(c.array),mask=new Float32Array(c.count);
  for(let i=0;i<c.count;i++){
   const r=c.getX(i),g=c.getY(i),b=c.getZ(i);
   mask[i]=clamp((.24-Math.max(r,g,b))/.16,0,1);
  }
  lashLayers.push({c,base,mask});
 });
 const lashProfiles=Object.freeze({original:null,brown:[.15,.065,.035],plum:[.14,.045,.17]});
 let lashStyle='original';
 function setLashStyle(style='original'){
  if(disposed)throw Error('Gece actor disposed');
  if(!Object.prototype.hasOwnProperty.call(lashProfiles,style))throw RangeError('Unknown lash style');
  if(style===lashStyle)return appearanceRevision;
  const tint=lashProfiles[style];
  for(const {c,base,mask} of lashLayers){
   c.array.set(base);
   if(tint)for(let i=0;i<c.count;i++){
    const j=i*c.itemSize,w=mask[i];
    for(let k=0;k<3;k++)c.array[j+k]=clamp(base[j+k]*(1-w)+tint[k]*w,0,1);
   }
   c.needsUpdate=true;
  }
  lashStyle=style;return ++appearanceRevision;
 }
 function getLashStyle(){return {style:lashStyle,revision:appearanceRevision,vertices:lashLayers.map(l=>l.mask.reduce((n,w)=>n+(w>0?1:0),0))};}
 // V115: validate a complete appearance preset before touching either pigment layer.
 const appearancePresets=Object.freeze({
  original:Object.freeze({eye:'original',lash:'original'}),
  amethyst:Object.freeze({eye:'violet',lash:'plum'}),
  amber:Object.freeze({eye:'amber',lash:'brown'}),
  starlight:Object.freeze({eye:'violet-star',lash:'plum'})
 });
 function getAppearance(){return {eye:eyeStyle,lash:lashStyle,revision:appearanceRevision};}
 function setAppearance(options={}){
  if(disposed)throw Error('Gece actor disposed');
  if(!options||typeof options!=='object'||Array.isArray(options))throw TypeError('Invalid Gece appearance');
  const {eye=eyeStyle,lash=lashStyle}=options;
  if(!Object.hasOwn(eyeProfiles,eye)||!Object.hasOwn(lashProfiles,lash))throw RangeError('Unknown appearance style');
  const revision=appearanceRevision;
  setEyeStyle(eye);setLashStyle(lash);
  if(appearanceRevision!==revision)appearanceRevision=revision+1;
  return getAppearance();
 }
 function setAppearancePreset(name='original'){
  if(!Object.hasOwn(appearancePresets,name))throw RangeError('Unknown appearance preset');
  return setAppearance(appearancePresets[name]);
 }
 function resetAppearance(){return setAppearancePreset('original');}
 function listAppearanceStyles(){return {eyes:Object.keys(eyeProfiles),lashes:Object.keys(lashProfiles),presets:Object.keys(appearancePresets)};}
 // V116: versioned, character-scoped appearance snapshots; storage is host-owned.
 function appearanceSnapshot(){
  if(disposed)throw Error('Gece actor disposed');
  return Object.freeze({schema:1,character:'gece',eye:eyeStyle,lash:lashStyle});
 }
 function serializeAppearance(){return JSON.stringify(appearanceSnapshot());}
 function restoreAppearance(snapshot){
  if(disposed)throw Error('Gece actor disposed');
  const value=typeof snapshot==='string'?JSON.parse(snapshot):snapshot;
  if(!value||typeof value!=='object'||Array.isArray(value)||value.schema!==1||value.character!=='gece'||
    typeof value.eye!=='string'||typeof value.lash!=='string'||
    !Object.hasOwn(eyeProfiles,value.eye)||!Object.hasOwn(lashProfiles,value.lash))throw RangeError('Invalid Gece appearance snapshot');
  return setAppearance({eye:value.eye,lash:value.lash});
 }
 function appearanceStorageKey(playerId){
  if(typeof playerId!=='string'||!playerId.trim()||playerId.length>256)throw TypeError('Invalid player ID');
  return 'kekip:avatar:gece:v1:'+encodeURIComponent(playerId);
 }
 function saveAppearance(storage,playerId){
  if(typeof storage?.setItem!=='function')throw TypeError('Invalid appearance storage');
  const key=appearanceStorageKey(playerId);
  storage.setItem(key,serializeAppearance());return key;
 }
 function loadAppearance(storage,playerId){
  if(disposed)throw Error('Gece actor disposed');
  if(typeof storage?.getItem!=='function')throw TypeError('Invalid appearance storage');
  const value=storage.getItem(appearanceStorageKey(playerId));
  return value===null?null:restoreAppearance(value);
 }
 profileStage('appearance-controls');
 // V120: opt-in inspection camera, independent from the city's gameplay camera.
 // Frame actual mesh bounds, including current skinning and facial animation.
 function frameInspection(camera,{view=0,region='head',padding=1.18,elevation=0}={}){
  if(disposed)throw Error('Gece actor disposed');
  if(!camera?.isOrthographicCamera&&!camera?.isPerspectiveCamera)throw TypeError('Invalid inspection camera');
  if(!Number.isInteger(view)||view<0||view>7||!['head','body'].includes(region)||!Number.isFinite(padding)||padding<1||padding>3||!Number.isFinite(elevation)||Math.abs(elevation)>Math.PI/3)throw RangeError('Invalid inspection view');
  avatar.updateWorldMatrix(true,true);
  const subject=region==='head'?model.getObjectByName('Gece_head_reference'):avatar;
  if(!subject)throw Error('Missing inspection subject');
  const box=new THREE.Box3().setFromObject(subject,true);
  const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  const radius=size.length()*.5;
  if(!Number.isFinite(radius)||radius<=0)throw Error('Invalid inspection bounds');
  const angle=view*Math.PI/4;
  const direction=new THREE.Vector3(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation));
  let distance=radius*3*padding;
  if(camera.isPerspectiveCamera){
   const vfov=camera.fov*Math.PI/180,aspect=camera.aspect;
   if(!(vfov>0&&vfov<Math.PI&&aspect>0&&Number.isFinite(aspect)&&camera.zoom>0))throw RangeError('Invalid perspective projection');
   const half=Math.atan(Math.tan(vfov/2)/camera.zoom*Math.min(1,aspect));
   distance=radius*padding/Math.sin(half);
  }else{
   const width=camera.right-camera.left,height=camera.top-camera.bottom;
   if(!(width>0&&height>0))throw RangeError('Invalid orthographic projection');
   camera.zoom=Math.min(width,height)/(2*radius*padding);
  }
  const position=center.clone().addScaledVector(direction,distance);
  if(camera.parent){camera.parent.updateWorldMatrix(true,false);camera.position.copy(camera.parent.worldToLocal(position));}else camera.position.copy(position);
  camera.near=Math.max(.001,distance-radius*1.5);camera.far=distance+radius*2;
  camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  return {view,region,center:center.toArray(),size:size.toArray(),distance};
 }
 const mixer=new THREE.AnimationMixer(model),active=new Map();
 let current=null,previous=null,elapsed=transition,previousTime=0,lastPhase=0,disposed=false,legacyFaceActive=true;
 function setLegacyFaceActive(value){legacyFaceActive=!!value;if(!legacyFaceActive){active.get(facial.name)?.stop();active.delete(facial.name);}return legacyFaceActive;}
 const smooth=t=>t*t*(3-2*t);
 function setLayer(name,phase,weight){
  let a=active.get(name);if(!a){a=mixer.clipAction(clips.get(name));a.reset().setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.play();active.set(name,a);}
  a.enabled=true;a.paused=true;a.time=clamp(phase,0,1)*a.getClip().duration;a.setEffectiveWeight(weight);
 }
 function update({action='idle',yaw=0,phase=0,faceTime=0,dt=0,immediate=false}={}){
  if(disposed)throw Error('Gece actor disposed');
  if(![yaw,phase,faceTime,dt].every(Number.isFinite)||dt<0)throw RangeError('Invalid Gece frame');
  const name=clipName(action,yaw),p=loops.has(action)?wrap(phase,1):clamp(phase,0,1);
  if(name!==current){previous=current;previousTime=lastPhase;current=name;elapsed=0;}
  if(immediate){previous=null;elapsed=transition;}
  lastPhase=p;elapsed=Math.min(transition,elapsed+Math.min(.1,dt));
  const w=previous&&transition>0?smooth(elapsed/transition):1;
  const keep=new Set([current]);if(legacyFaceActive)keep.add(facial.name);
  if(previous&&w<1){keep.add(previous);setLayer(previous,previousTime,1-w);}else previous=null;
  setLayer(current,p,w);if(legacyFaceActive)setLayer(facial.name,wrap(faceTime/facial.duration,1),1);
  for(const [n,a] of active)if(!keep.has(n)){a.stop();active.delete(n);}
  mixer.update(0);if(legacyFaceActive){updateBlinkBacking();
  for(const {lid,closure} of blinkOptical){
   const close=clamp((lid.morphTargetInfluences||[]).reduce((sum,v,k)=>sum+v*(k+1)/4,0),0,1);
   const t=clamp((close-.5)/.38,0,1);closure.value=t*t*(3-2*t);
  }
  for(const {lid,closure} of closedSeams){
   const close=clamp((lid.morphTargetInfluences||[]).reduce((sum,v,k)=>sum+v*(k+1)/4,0),0,1);
   const t=clamp((close-.45)/.5,0,1);closure.value=t*t*(3-2*t);
  }
  for(const {lid,closure} of closedLidLines){
   const close=clamp((lid.morphTargetInfluences||[]).reduce((sum,v,k)=>sum+v*(k+1)/4,0),0,1);
   const t=clamp((close-.76)/.20,0,1);closure.value=t*t*(3-2*t);
  }
  }
  avatar.updateMatrixWorld(true);
  return {clip:current,phase:p,blend:w};
 }
 function dispose(){if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(model);avatar.removeFromParent();const gs=new Set(),ms=new Set(),ts=new Set();model.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const t of ts)t.dispose();active.clear();}
 // Final head-only shading: the inherited hybrid response still creates a
 // visible horizontal lighting boundary on the upper skull. Use a continuous
 // local-space diffuse field there; leave all other facial surfaces and their
 // animation/materials on the original shader.
 if(faceShell?.material?.isMeshStandardMaterial){
  const g=faceShell.geometry,p=g.getAttribute('position'),c=g.getAttribute('color');
  g.computeBoundingBox();const b=g.boundingBox,size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());
  if(p&&c&&size.y>1e-8&&size.x>1e-8&&size.z>1e-8){
   const colors=[[],[],[]];
   for(let i=0;i<p.count;i++){
    const h=(p.getY(i)-b.min.y)/size.y,r=c.getX(i),gg=c.getY(i),bl=c.getZ(i);
    if(h<.77||r<.50||gg>r+.04||bl>r+.04)continue;
    colors[0].push(r);colors[1].push(gg);colors[2].push(bl);
   }
   if(colors[0].length>10){
    const tone=colors.map(a=>{a.sort((x,y)=>x-y);return a[Math.floor(a.length/2)];});
    const mat=faceShell.material,original=mat.onBeforeCompile;
    mat.onBeforeCompile=function(shader,renderer){
     original.call(this,shader,renderer);
     shader.uniforms.geceScalpTone={value:new THREE.Vector3(...tone)};
     shader.uniforms.geceScalpMin={value:b.min.clone()};
     shader.uniforms.geceScalpSize={value:size.clone()};
     shader.uniforms.geceScalpCenter={value:center.clone()};
     shader.vertexShader='varying vec3 vGeceHeadLocal;\n'+shader.vertexShader;
     shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGeceHeadLocal = position;');
     shader.fragmentShader='varying vec3 vGeceHeadLocal;\nuniform vec3 geceScalpTone;\nuniform vec3 geceScalpMin;\nuniform vec3 geceScalpSize;\nuniform vec3 geceScalpCenter;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float scalpH = (vGeceHeadLocal.y-geceScalpMin.y)/geceScalpSize.y;
      float scalpPigment = smoothstep(0.36,0.62,diffuseColor.r) *
          (1.0-smoothstep(0.0,0.09,diffuseColor.g-diffuseColor.r));
      float scalpMask = smoothstep(0.48,0.77,scalpH) *
          mix(scalpPigment,1.0,smoothstep(0.68,0.81,scalpH));
      vec3 scalpQ = (vGeceHeadLocal-geceScalpCenter)/geceScalpSize;
      float scalpLight = 0.78 + 0.12*smoothstep(-0.08,0.48,scalpQ.y)
          + 0.05*(1.0-smoothstep(0.05,0.5,abs(scalpQ.x)));
      vec3 scalpColor = geceScalpTone * scalpLight;
      outgoingLight = mix(outgoingLight,scalpColor,scalpMask);
      #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey=()=> 'gece-head-continuous-scalp-v157';
    mat.needsUpdate=true;
   }
  }
 }
 return Object.freeze({avatar,model,pelvis,update,dispose,setLegacyFaceActive,setEyeStyle,getEyeStyle,setLashStyle,getLashStyle,getAppearance,setAppearance,setAppearancePreset,resetAppearance,listAppearanceStyles,appearanceSnapshot,serializeAppearance,restoreAppearance,saveAppearance,loadAppearance,frameInspection,setEyeDepth,getEyeDepth,setOrbitalShape,getOrbitalShape,setOrbitalProfile,getOrbitalProfile,getLashSeamStats,setEyeCollarTopology,getEyeCollarTopology,getSkinRepair,getSurfaceRepair,getSeamNormalRepair,getSocketRepair,getLateralSocketRepair,getOpticalAudit,getBlinkLidAudit,getBlinkRimAudit,character:'gece',modelHeight});
}

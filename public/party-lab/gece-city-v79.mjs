// V79: opt-in GLB bridge. The city retains ownership of world position and collisions.
// The GLB clips encode direction on the root; do not apply an additional yaw.
export const GECE_MODEL_URL=new URL('./gece/Gece_V73_Uzak.glb',import.meta.url).href;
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
 const response=await fetchImpl(url,{signal});
 if(!response.ok)throw Error('Gece asset HTTP '+response.status);
 const buffer=await response.arrayBuffer();
 validateGeceBytes(buffer);
 const digest=Array.from(new Uint8Array(await cryptoImpl.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('');
 if(digest!==GECE_ASSET.sha256)throw Error('Gece asset hash mismatch');
 if(signal?.aborted)throw new Error('Gece loading cancelled');
 const gltf=await loader.parseAsync(buffer,new URL('.',url).href);
 const actor=createGeceCityActor({THREE,gltf,...options});
 if(signal?.aborted){actor.dispose();throw new Error('Gece loading cancelled');}
 return actor;
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=(x,n)=>((x%n)+n)%n;
const actions=Object.freeze({idle:'IdleBreath',walk:'Walk',run:'Run',jump:'Jump',runJump:'RunJump_Straight',sit:'SitDown',seated:'SeatedIdle',stand:'StandUp',carry:'CarryHold',pickup:'PickUp',putdown:'PutDown',cast:'FishCast',wait:'FishWait',reel:'FishReel',fishEnd:'FishEnd',wave:'Wave',clap:'Clap',cheer:'Cheer',dance:'Dance'});
const loops=new Set(['idle','walk','run','seated','carry','wait']);
export function clipName(action,yaw){
 if(!Object.hasOwn(actions,action)||!Number.isFinite(yaw))throw new RangeError('Invalid Gece action or yaw');
 const d=wrap(Math.round(yaw*4/Math.PI),8)*45;
 return 'Body_'+actions[action]+'_'+String(d).padStart(3,'0');
}
export function createGeceCityActor({THREE,gltf,modelHeight=1.75,transition=.16}){
 if(!THREE?.AnimationMixer||!gltf?.scene||!Array.isArray(gltf.animations)||!Number.isFinite(modelHeight)||modelHeight<=0)throw new TypeError('Invalid Gece GLB adapter');
 const model=gltf.scene,avatar=new THREE.Group(),clips=new Map(gltf.animations.map(c=>[c.name,c]));
 if(clips.size!==288)throw Error('Expected 288 distinct Gece clips');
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
 const materials=new Map();model.traverse(o=>{if(!o.isMesh)return;const convert=m=>{if(!m?.isMeshBasicMaterial||!o.geometry?.getAttribute('normal'))return m;if(!materials.has(m)){const lit=new THREE.MeshStandardMaterial({color:m.color,map:m.map,vertexColors:m.vertexColors,side:m.side,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,depthWrite:m.depthWrite,roughness:1,metalness:0});materials.set(m,lit);}return materials.get(m);};o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);});for(const m of materials.keys())m.dispose();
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
  o.geometry.setAttribute('geceSkinWeight',new THREE.BufferAttribute(weights,1));
  const old=o.material;
  // Eyelids need to retain their original baked shading during morph animation:
  // generated static normals do not track the original lid morph targets.
  if(!Array.isArray(old)&&old?.isMeshBasicMaterial&&!/_[LR]_(upper|lower)_lid$/.test(o.name)){
   const lit=new THREE.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.94,metalness:0,side:old.side,transparent:old.transparent,opacity:old.opacity,alphaTest:old.alphaTest,depthWrite:old.depthWrite});
   lit.name='Gece hybrid skin lighting V99';
   lit.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float geceSkinWeight; varying float vGeceSkinWeight;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGeceSkinWeight = geceSkinWeight;');
    shader.fragmentShader='varying float vGeceSkinWeight;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight = mix(diffuseColor.rgb, outgoingLight * 0.62, clamp(vGeceSkinWeight * 0.82, 0.0, 0.82));\n#include <opaque_fragment>');
   };
   lit.customProgramCacheKey=()=> 'gece-hybrid-skin-v100';
   o.material=lit;
  }
  temp?.dispose();
 });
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
  o.geometry.setAttribute('color',new THREE.BufferAttribute(out,src.itemSize));
 });
 // V107: reconstruct a new facial socket collar from the actual eye patch rim.
 // The head has open eye sockets; do not delete the head or the complete eye.
 const faceShell=model.getObjectByName('Gece_head_reference');
 const eyePatches=[];model.traverse(o=>{if(o.isMesh&&/^Gece_fixed_eye_[LR]$/.test(o.name))eyePatches.push(o);});
 for(const eye of eyePatches){
  const g=eye.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),idx=g.index;
  const hp=faceShell?.geometry.getAttribute('position'),hc=faceShell?.geometry.getAttribute('color');
  if(!p||!c||!hp||!hc)continue;
  // Identify the perimeter skin fabric by its warm pink baked pigment.
  // The neutral sclera, green iris and dark eyeliner are excluded.
  const skin=i=>{const r=c.getX(i),gg=c.getY(i),b=c.getZ(i);return r>.68&&r-gg>.035&&r-b>.035&&gg>.42;};
  const original=[],collar=[],used=new Map(),positions=[],colors=[],sources=[];
  const add=i=>{
   if(used.has(i))return used.get(i);
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   let best=Infinity,near=0;
   for(let j=0;j<hp.count;j++){
    const d=(x-hp.getX(j))**2+(y-hp.getY(j))**2+(z-hp.getZ(j))**2;
    if(d<best){best=d;near=j;}
   }
   const k=positions.length/3;used.set(i,k);sources.push(i);
   // Rebuild the collar with the original edge positions, so there is no hole.
   positions.push(x,y,z);
   colors.push(hc.getX(near),hc.getY(near),hc.getZ(near));
   return k;
  };
  for(let i=0;i<(idx?idx.count:p.count);i+=3){
   const t=[0,1,2].map(k=>idx?idx.getX(i+k):i+k);
   if(t.every(skin))collar.push(...t.map(add));else original.push(...t);
  }
  if(!collar.length)continue;
  const patch=new THREE.BufferGeometry();
  patch.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  patch.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  patch.setIndex(collar);patch.computeVertexNormals();
  // Copy the original facial morph deltas to the new surface.
  patch.morphTargetsRelative=g.morphTargetsRelative;
  for(const [name,attrs] of Object.entries(g.morphAttributes)){
   if(name!=='position')continue;
   patch.morphAttributes[name]=attrs.map(attr=>{
    const values=[];for(const i of sources)values.push(attr.getX(i),attr.getY(i),attr.getZ(i));
    return new THREE.Float32BufferAttribute(values,3);
   });
  }
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,metalness:0,side:eye.material.side});
  const mesh=new THREE.Mesh(patch,material);mesh.name=eye.name+'_SocketCollar_V107';
  // Maintain the same local coordinate space and morph influence array.
  eye.add(mesh);if(eye.morphTargetInfluences)mesh.morphTargetInfluences=eye.morphTargetInfluences;
  g.setIndex(original);
 }
 const mixer=new THREE.AnimationMixer(model),active=new Map();
 let current=null,previous=null,elapsed=transition,previousTime=0,lastPhase=0,disposed=false;
 const smooth=t=>t*t*(3-2*t);
 function setLayer(name,phase,weight){
  let a=active.get(name);if(!a){a=mixer.clipAction(clips.get(name));a.reset().setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.play();active.set(name,a);}
  a.enabled=true;a.paused=true;a.time=clamp(phase,0,1)*a.getClip().duration;a.setEffectiveWeight(weight);
 }
 function update({action='idle',yaw=0,phase=0,faceTime=0,dt=0}={}){
  if(disposed)throw Error('Gece actor disposed');
  if(![yaw,phase,faceTime,dt].every(Number.isFinite)||dt<0)throw RangeError('Invalid Gece frame');
  const name=clipName(action,yaw),p=loops.has(action)?wrap(phase,1):clamp(phase,0,1);
  if(name!==current){previous=current;previousTime=lastPhase;current=name;elapsed=0;}
  lastPhase=p;elapsed=Math.min(transition,elapsed+Math.min(.1,dt));
  const w=previous&&transition>0?smooth(elapsed/transition):1;
  const keep=new Set([current,facial.name]);
  if(previous&&w<1){keep.add(previous);setLayer(previous,previousTime,1-w);}else previous=null;
  setLayer(current,p,w);setLayer(facial.name,wrap(faceTime/facial.duration,1),1);
  for(const [n,a] of active)if(!keep.has(n)){a.stop();active.delete(n);}
  mixer.update(0);avatar.updateMatrixWorld(true);
  return {clip:current,phase:p,blend:w};
 }
 function dispose(){if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(model);avatar.removeFromParent();const gs=new Set(),ms=new Set(),ts=new Set();model.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const t of ts)t.dispose();active.clear();}
 return Object.freeze({avatar,model,pelvis,update,dispose,character:'gece',modelHeight});
}

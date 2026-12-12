// Face Core 2.1: a new complete head, not a transplant into the old Gece face.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
const root=resolve('public'),three=resolve('node_modules/three'),out=resolve('gece-natural-qa');
mkdirSync(out,{recursive:true});
const server=createServer((req,res)=>{
 try{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname),isThree=p.startsWith('/three/'),base=isThree?three:root;
 if(p==='/review'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script><body style="margin:0;background:#211b30"><canvas></canvas>');}
 const f=resolve(base,'.'+(isThree?p.slice(6):p));if(!f.startsWith(base+sep))throw Error('path');
 res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.glb':'model/gltf-binary','.html':'text/html; charset=utf-8'})[extname(f)]||'application/octet-stream');res.end(readFileSync(f));
 }catch{res.writeHead(404);res.end();}
});
let browser;
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1080,height:900}});
 await page.goto('http://127.0.0.1:'+server.address().port+'/review');
 const result=await page.evaluate(async()=>{
  const T=await import('/three/build/three.module.js'),{GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js'),{GLTFExporter}=await import('/three/examples/jsm/exporters/GLTFExporter.js');
  const loader=new GLTFLoader(),{scene:donor}=await loader.loadAsync('/party-lab/Golge_GUNCEL_ORTAK_CORE.glb');
  donor.updateMatrixWorld(true);
  const names=['head_neck_implicit','ear_L','ear_R','eye_L','eye_R','Golge_lid_upper_L','Golge_lid_lower_L','Golge_lid_upper_R','Golge_lid_lower_R'];
  const nodes=names.map(n=>{const m=donor.getObjectByName(n);if(!m?.isMesh||m.isSkinnedMesh)throw Error('Unexpected source '+n);return m;});
  const newHead=new T.Group();newHead.name='Gece_Natural_50';
  const reference=new T.Group(),stats=[];
  const skinTone=new T.Vector3(1.035,1.19,1.32);
  const smooth01=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  // Fit the brow centerline to the source head pigment itself, separately per side.
  const skull=nodes[0],sp=skull.geometry.getAttribute('position'),sc=skull.geometry.getAttribute('color'),sv=new T.Vector3(),browBins=[[],[]];
  for(let i=0;i<sp.count;i++){sv.fromBufferAttribute(sp,i).applyMatrix4(skull.matrixWorld);if(sv.y<1.455||sv.y>1.57||sv.z<.10||Math.max(sc.getX(i),sc.getY(i),sc.getZ(i))>.25)continue;const side=sv.x<0?0:1,k=Math.floor(Math.abs(sv.x)/.012);(browBins[side][k]??=[]).push(sv.y);}
  const browLines=browBins.map(bins=>Object.entries(bins).map(([k,ys])=>({x:(Number(k)+.5)*.012,y:ys.sort((a,b)=>a-b)[Math.floor(ys.length/2)]})).filter(q=>Number.isFinite(q.y)));
  function browCenter(x){const line=browLines[x<0?0:1],u=Math.abs(x);if(!line.length)return 1.49;let a=line[0],b=line[line.length-1];for(let i=1;i<line.length;i++)if(u<=line[i].x){a=line[i-1];b=line[i];break;}return a.y+(b.y-a.y)*Math.max(0,Math.min(1,(u-a.x)/Math.max(b.x-a.x,1e-5)));}
  // Start over from the original Gölge volume. Keep the orbital surface,
  // nose, forehead and cheek curvature. Only modest feminine proportion
  // differences, rather than the previous extreme aperture/depth warps.
  function warp(x,y,z){
   const ax=Math.abs(x),t=y-1.40247,front=smooth01((z-.07)/.12);
   const jaw=Math.exp(-(((y-1.245)/.078)**2))*smooth01((y-1.15)/.055);
   const orbit=Math.exp(-(((ax-.1216)/.092)**2)-((t/.096)**2))*front;
   // Lift inner brow subtly without narrowing the eye socket.
   const browLift=.008*Math.exp(-(((ax-.060)/.045)**2)-(((y-1.49)/.035)**2))*front;
   return [x*.975*(1-.045*jaw),1.16992+.975*t+.075*t*orbit+browLift,z-.040];
  }
  const v=new T.Vector3(),q=new T.Vector3(),n=new T.Vector3(),mn=new T.Matrix3();
  function normalAt(x,y,z,source){
   const h=1e-4,a=warp(x+h,y,z),b=warp(x-h,y,z),c=warp(x,y+h,z),d=warp(x,y-h,z),e=warp(x,y,z+h),f=warp(x,y,z-h);
   mn.set((a[0]-b[0])/(2*h),(c[0]-d[0])/(2*h),(e[0]-f[0])/(2*h),(a[1]-b[1])/(2*h),(c[1]-d[1])/(2*h),(e[1]-f[1])/(2*h),(a[2]-b[2])/(2*h),(c[2]-d[2])/(2*h),(e[2]-f[2])/(2*h));
   return n.copy(source).applyMatrix3(mn.invert().transpose()).normalize();
  }
  function clamp(x){return Math.max(0,Math.min(1,x));}
  for(const m of nodes){
   const g=m.geometry,base=g.getAttribute('position'),normal=g.getAttribute('normal'),color=g.getAttribute('color'),morphs=g.morphAttributes.position||[],morphNormals=g.morphAttributes.normal||[],normalMatrix=new T.Matrix3().getNormalMatrix(m.matrixWorld);
   if(!normal||!color||!g.index||!g.morphTargetsRelative&&morphs.length)throw Error('Unexpected face attributes '+m.name);
   const morphNames=Object.entries(m.morphTargetDictionary??{}).sort((a,b)=>a[1]-b[1]).map(([name])=>name);
   if(morphs.length&&(morphNames.length!==morphs.length||morphNames.join(',')!=='Blink25,Blink50,Blink75,Blink100'))throw Error('Unexpected source morph contract '+m.name+': '+morphNames.join(','));
   const dest=g.clone();dest.morphAttributes={};dest.morphTargetsRelative=true;
   const pp=new Float32Array(base.count*3),nn=new Float32Array(base.count*3),cc=new Float32Array(base.count*3),ps=morphs.map(()=>new Float32Array(pp.length)),ns=morphs.map(()=>new Float32Array(pp.length));
   let green=0;
   for(let i=0;i<base.count;i++){
    const k=i*3;v.fromBufferAttribute(base,i).applyMatrix4(m.matrixWorld);const [x,y,z]=v.toArray(),p=warp(x,y,z);pp.set(p,k);
    q.fromBufferAttribute(normal,i).applyMatrix3(normalMatrix).normalize();normalAt(x,y,z,q).toArray(nn,k);
    const r=color.getX(i),gr=color.getY(i),b=color.getZ(i),isEye=/^eye_/.test(m.name);
    // Amber-specific hue adjustment, retaining donor optical shading and
    // glints. Warm skin regions are altered independently across ALL parts.
    const irisRadius=Math.hypot((Math.abs(x)-.1216)/.054,(y-1.40247)/.047),irisZone=1-smooth01((irisRadius-.85)/.30);
    const amber=isEye&&r>.035&&r-b>.035&&b<.25;
    let rgb=[r,gr,b];
    if(amber){const w=irisZone*smooth01((r-b-.025)/.085)*smooth01((r-.025)/.075),l=.2126*r+.7152*gr+.0722*b;rgb=[clamp(r*(1-w)+l*.61*w),clamp(gr*(1-w)+l*1.32*w),clamp(b*(1-w)+l*.72*w)];if(w>.1)green++;}
    else {const skin=smooth01((r-.24)/.20)*smooth01((gr-.14)/.16)*smooth01((b-.10)/.15)*smooth01((r-gr-.015)/.075);rgb=[clamp(r*(1+(skinTone.x-1)*skin)),clamp(gr*(1+(skinTone.y-1)*skin)),clamp(b*(1+(skinTone.z-1)*skin))];}
    // Keep donor's coherent iris, sclera and lid pigment. No resampling.
    // Soften only the brow's dark pigment, preserving skin transitions.
    if(m===skull){
     const browMask=Math.exp(-(((y-browCenter(x))/.021)**2))*smooth01((z-.10)/.07)*smooth01((Math.abs(x)-.035)/.026)*smooth01((.218-Math.abs(x))/.035);
     const w=.78*browMask*(1-smooth01((Math.max(r,gr,b)-.17)/.15));
     rgb=rgb.map((c,j)=>c*(1-w)+[.31,.19,.13][j]*w);
    }
    cc.set(rgb,k);
    for(let j=0;j<morphs.length;j++){
     v.fromBufferAttribute(base,i).add(q.fromBufferAttribute(morphs[j],i)).applyMatrix4(m.matrixWorld);
     const p2=warp(v.x,v.y,v.z);for(let a=0;a<3;a++)ps[j][k+a]=p2[a]-p[a];
     q.fromBufferAttribute(normal,i);if(morphNormals[j])q.add(n.fromBufferAttribute(morphNormals[j],i));q.applyMatrix3(normalMatrix).normalize();
     const n2=normalAt(v.x,v.y,v.z,q);for(let a=0;a<3;a++)ns[j][k+a]=n2.getComponent(a)-nn[k+a];
    }
   }
   dest.setAttribute('position',new T.BufferAttribute(pp,3));dest.setAttribute('normal',new T.BufferAttribute(nn,3));dest.setAttribute('color',new T.BufferAttribute(cc,3));dest.deleteAttribute('tangent');
   if(morphs.length){
    dest.morphAttributes.position=ps.map((a,j)=>{const at=new T.BufferAttribute(a,3);at.name=morphNames[j];return at;});
    dest.morphAttributes.normal=ns.map((a,j)=>{const at=new T.BufferAttribute(a,3);at.name=morphNames[j];return at;});
   }
   dest.computeBoundingBox();dest.computeBoundingSphere();
   const mesh=new T.Mesh(dest,m.material.clone());mesh.name=m.name;mesh.frustumCulled=false;newHead.add(mesh);
   if(morphs.length&&morphNames.some((name,j)=>mesh.morphTargetDictionary[name]!==j))throw Error('Morph contract '+m.name+': '+JSON.stringify(mesh.morphTargetDictionary));
   if(!pp.every(Number.isFinite)||!nn.every(Number.isFinite)||!ps.every(a=>a.every(Number.isFinite)))throw Error('Nonfinite '+m.name);
   const original=new T.Mesh(g,m.material);original.name=m.name;original.matrixAutoUpdate=false;original.matrix.copy(m.matrixWorld);original.frustumCulled=false;
   // GLTFLoader stores canonical names on the mesh dictionary, not necessarily on the geometry attributes. A fresh Mesh loses those names.
   if(morphs.length){original.morphTargetDictionary={...m.morphTargetDictionary};original.morphTargetInfluences=new Array(morphs.length).fill(0);}
   reference.add(original);
   stats.push({name:m.name,vertices:base.count,morphs:morphs.length,green});
  }
  const {bindEyeCore,blinkWeights,EYE_PROFILES,inspectEyeAsset}=await import('/party-lab/avatar-eye-core.mjs');
  const controllers=new Map([[reference,bindEyeCore(reference,EYE_PROFILES.golge)],[newHead,bindEyeCore(newHead,EYE_PROFILES.golge)]]);
  function blink(group,amount){controllers.get(group).setBlink(amount);}
  const phases=[0,.25,.5,.75,1,.75,.5,.25,0],times=[0,.035,.070,.105,.14,.19,.24,.29,.34];
  const tracks=Object.values(EYE_PROFILES.golge.nodes).map(name=>new T.NumberKeyframeTrack(name+'.morphTargetInfluences',times,phases.flatMap(blinkWeights)));
  const blinkClip=new T.AnimationClip(EYE_PROFILES.golge.clip,.34,tracks);
  const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,preserveDrawingBuffer:true});renderer.setSize(1050,900);renderer.setClearColor(0x211b30);renderer.setScissorTest(true);
  const scenes=[reference,newHead].map(group=>{const scene=new T.Scene();scene.add(group,new T.HemisphereLight(0xffffff,0xada4cf,2));const light=new T.DirectionalLight(0xfff0e1,2.1);light.position.set(2,3,4);scene.add(light);return scene;});
  for(let row=0;row<3;row++)for(let col=0;col<2;col++){
   const group=col===0?reference:newHead;blink(group,row===1?1:0);
   const center=new T.Vector3(0,col===0?1.425:1.192,0),yaw=row===2?Math.PI/2:0;
   const cam=new T.OrthographicCamera(-.58,.58,.332,-.332,.01,10);cam.position.copy(center).add(new T.Vector3(Math.sin(yaw)*2,0,Math.cos(yaw)*2));cam.lookAt(center);
   renderer.setViewport(col*525,(2-row)*300,525,300);renderer.setScissor(col*525,(2-row)*300,525,300);renderer.render(scenes[col],cam);
  }
  const sheet=renderer.domElement.toDataURL('image/png').split(',')[1];
  blink(newHead,0);newHead.removeFromParent();
  globalThis.faceCoreExport=async()=>{
  newHead.traverse(o=>{if(!o.isMesh)return;const count=o.morphTargetInfluences?.length??0;for(const attrs of Object.values(o.geometry.morphAttributes))if(attrs.length!==count)throw Error('Export preflight '+o.name+' '+attrs.length+'/'+count);});
  const bytes=await new GLTFExporter().parseAsync(newHead,{binary:true,animations:[blinkClip]});
  const view=new DataView(bytes),jsonLen=view.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jsonLen)));
  const audit=inspectEyeAsset(json,EYE_PROFILES.golge);if(!audit.compatible)throw Error('Common eye asset contract '+audit.issues.join('; '));
  const reload=await loader.parseAsync(bytes,'');
  for(const item of stats){const mesh=reload.scene.getObjectByName(item.name);if(!mesh?.isMesh||mesh.geometry.getAttribute('position').count!==item.vertices)throw Error('GLB reload geometry '+item.name);if(item.morphs&&['Blink25','Blink50','Blink75','Blink100'].some((name,j)=>mesh.morphTargetDictionary?.[name]!==j))throw Error('GLB reload morph contract '+item.name);}
  const eye=bindEyeCore(reload.scene,EYE_PROFILES.golge);for(const phase of [0,.125,.25,.375,.5,.625,.75,.875,1,0]){eye.setBlink(phase);for(const name of Object.values(EYE_PROFILES.golge.nodes)){const mesh=reload.scene.getObjectByName(name),expected=blinkWeights(phase);if(expected.some((w,j)=>Math.abs(mesh.morphTargetInfluences[j]-w)>1e-6))throw Error('Shared eye control '+name);}}eye.dispose();
  if(!reload.animations.some(a=>a.name===EYE_PROFILES.golge.clip&&a.tracks.length===6))throw Error('Missing canonical blink clip');
  globalThis.faceCoreCandidate=reload.scene;
  globalThis.faceCoreBytes=bytes;
  console.log('GLB round trip and shared eye control verified: '+stats.length+' meshes, 6 tracks');
  const arr=new Uint8Array(bytes);let binary='';for(let i=0;i<arr.length;i+=32768)binary+=String.fromCharCode(...arr.subarray(i,i+32768));
  return btoa(binary);
  };
  return {stats,sheet};
 });
 writeFileSync(resolve(out,'natural-donor-comparison.png'),Buffer.from(result.sheet,'base64'));
 const glb=await page.evaluate(()=>globalThis.faceCoreExport());
 writeFileSync(resolve(out,'Gece_Natural_50.glb'),Buffer.from(glb,'base64'));
 writeFileSync(resolve(out,'report.json'),JSON.stringify(result.stats,null,2));
 // Preview the newly exported, actual asset mounted onto the current body.
 const body=await page.evaluate(async()=>{
  const T=await import('/three/build/three.module.js'),{GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js');
  const {createGeceCityActor}=await import('/party-lab/gece-city-v79.mjs');
  const {attachGeceFaceCoreActor}=await import('/party-lab/gece-face-core-city.mjs');
  const {createGolgeCityActor}=await import('/party-lab/golge-city-glb.mjs');
  const {idlePose}=await import('/party-lab/avatar30-motion.mjs');
  const {bindIrisCosmetic,IRIS_PRESETS}=await import('/party-lab/avatar-iris-cosmetics.mjs');
  const {bindEyeShape,EYE_SHAPES}=await import('/party-lab/avatar-eye-shapes.mjs');
  const {bindBrowStyle,BROW_STYLES}=await import('/party-lab/avatar-brow-styles.mjs');
  const {bindHairStyle,HAIR_STYLES,HAIR_COLORS}=await import('/party-lab/avatar-hair-styles.mjs');
  const {bindEyeCore,EYE_PROFILES}=await import('/party-lab/avatar-eye-core.mjs');
  const loader=new GLTFLoader();
  const old=createGeceCityActor({THREE:T,gltf:await loader.loadAsync('/party-lab/gece/Gece_V73_Uzak.glb'),commonFaceBody:true});
  const candidate=(await loader.parseAsync(globalThis.faceCoreBytes,'')).scene;
  const headShell=candidate.getObjectByName('head_neck_implicit'),originalColor=headShell.geometry.getAttribute('color').array.slice(),originalMaterial=headShell.material;
  const originalPosition=headShell.geometry.getAttribute('position').array.slice(),originalNormal=headShell.geometry.getAttribute('normal').array.slice();
  const immutableEyes=[];candidate.traverse(m=>{if(m.isMesh&&m!==headShell)immutableEyes.push({mesh:m,material:m.material,attributes:[...Object.values(m.geometry.attributes),...Object.values(m.geometry.morphAttributes).flat()].map(a=>[a,a.array.slice()])});});

  const shirt=old.model.getObjectByName('Top_continuous_sleeves'),shirtBefore=shirt.geometry,shirtPosition=shirtBefore.getAttribute('position').array.slice();
  const actor=attachGeceFaceCoreActor(T,old,candidate);
  const joined=candidate.getObjectByName('head_neck_implicit'),fit=candidate.userData.neckFit;
  if(!joined.isSkinnedMesh||!fit||!fit.adjusted||fit.base[0]>=fit.base[1])throw Error('Lower neck not seated in body');
  if(!fit.neckNormals||!fit.collarNormals||shirt.geometry===shirtBefore||!shirt.geometry.getAttribute('position').array.every((v,i)=>v===shirtPosition[i]))throw Error('Attachment shading repair changed garment shape or was not applied');
  for(const mesh of [joined,shirt]){const n=mesh.geometry.getAttribute('normal');for(let i=0;i<n.count;i++){const l=Math.hypot(n.getX(i),n.getY(i),n.getZ(i));if(!Number.isFinite(l)||Math.abs(l-1)>.025)throw Error('Invalid attachment normal '+mesh.name);}}
  const pp=joined.geometry.getAttribute('position'),nn=joined.geometry.getAttribute('normal'),ww=joined.geometry.getAttribute('skinWeight');
  if(Math.abs(fit.base[1]- .965)>.003||Math.abs(fit.base[1]-fit.base[0]-.014)>1e-6||Math.abs(fit.headAlignmentZ)>.045)throw Error('Neck not fitted to actual shirt collar');
  old.avatar.updateMatrixWorld(true);
  const anchor=old.model.getObjectByName(fit.anchor),baseSamples=[];
  const localToAnchor=i=>joined.getVertexPosition(i,new T.Vector3()).applyMatrix4(joined.matrixWorld).applyMatrix4(new T.Matrix4().copy(anchor.matrixWorld).invert());
  for(let i=0;i<ww.count;i++)if(ww.getY(i)>.999999&&baseSamples.length<24)baseSamples.push({i,rest:localToAnchor(i)});
  if(!baseSamples.length)throw Error('No anchored neck base samples');
  let locked=0;const samples=[];
  for(let i=0;i<pp.count;i++){if(originalPosition[i*3+1]<.985)continue;locked++;
   for(let j=0;j<3;j++)if(pp.array[i*3+j]!==originalPosition[i*3+j]||nn.array[i*3+j]!==originalNormal[i*3+j])throw Error('Approved head position/normal changed');
   if(ww.getX(i)!==1||ww.getY(i)!==0)throw Error('Head must be rigidly attached');
   if(locked%2000===0)samples.push(i);
  }
  for(const x of immutableEyes){if(x.mesh.material!==x.material||x.attributes.some(([a,src])=>!a.array.every((v,i)=>v===src[i])))throw Error('Approved facial feature changed: '+x.mesh.name);}
  console.log('Neck fit: '+JSON.stringify({...fit,lockedHeadVertices:locked,unchangedFaceMeshes:immutableEyes.length}));

  if(!candidate.userData.naturalContinuousNeck||old.model.getObjectByName('Neck').visible)throw Error('Natural head must keep continuous donor neck and hide legacy neck');
  if(!actor.faceCoreSkinReport.natural||headShell.material!==originalMaterial||!headShell.geometry.getAttribute('color').array.every((v,i)=>v===originalColor[i]))throw Error('Natural donor face pigment must remain intact after body skin matching');
  if(!candidate.getObjectByName('Gece_Natural_50')||candidate.userData.proportionReport||candidate.userData.eyeEdgeReport||Math.abs(candidate.scale.z-1)>1e-6)throw Error('Natural head must bypass all old eye and skull deformation patches');
  const golge=createGolgeCityActor({THREE:T,gltf:await loader.loadAsync('/party-lab/Golge_GUNCEL_ORTAK_CORE.glb')});
  const scene=new T.Scene();scene.add(actor.avatar,golge.avatar,new T.HemisphereLight(0xeee3ff,0x64516f,1.12));
  for(const [color,intensity,pos] of [[0xffe8d8,2.45,[-3.4,4.5,5]],[0xdad4ff,.72,[4,1.9,3.8]],[0xc7afff,1.1,[1.8,3.5,-4]]]){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l);}
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1536,768);renderer.setClearColor(0x211b30);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.setScissorTest(true);
  try{
   let checks=0;
   for(const action of ['idle','walk','run','jump','seated','cast','wait','reel'])for(let d=0;d<8;d++){
    actor.update({action,yaw:d*Math.PI/4,phase:.35,faceTime:d===0?3.84:1,dt:.016,immediate:true});
    const eye=candidate.getObjectByName('eye_L');if(Math.abs(eye.morphTargetInfluences[eye.morphTargetDictionary.Blink100]-(d===0?1:0))>1e-5)throw Error('Natural blink mismatch');
    if(!candidate.matrixWorld.elements.every(Number.isFinite))throw Error('Head transform');
    actor.avatar.updateMatrixWorld(true);
    for(const i of samples){
     const rigid=new T.Vector3().fromBufferAttribute(pp,i),actual=joined.getVertexPosition(i,new T.Vector3());
     if(actual.distanceTo(rigid)>2e-5)throw Error('Head skinning changed approved rigid pose');
    }

    for(const p of baseSamples)if(localToAnchor(p.i).distanceTo(p.rest)>2e-5)throw Error('Lower neck moves relative to its body anchor');
    checks++;
   }
   actor.update({action:'idle',yaw:0,phase:0,faceTime:1,dt:0,immediate:true});
   golge.update({pose:idlePose(0),yaw:0,faceTime:1,standingIdle:true,idlePose:idlePose(0)});
   for(let row=0;row<2;row++){
    actor.avatar.visible=row===0;golge.avatar.visible=row===1;
    const shell=row===0?candidate.getObjectByName('head_neck_implicit'):golge.model.getObjectByName('head_neck_implicit');
    scene.updateMatrixWorld(true);
    const center=new T.Box3().setFromObject(shell,true).getCenter(new T.Vector3());center.y+=.045;
    for(let col=0;col<4;col++){
     const yaw=col*Math.PI/4,cam=new T.OrthographicCamera(-.43,.43,.43,-.43,.01,10);
     cam.position.copy(center).add(new T.Vector3(Math.sin(yaw)*3,.09,Math.cos(yaw)*3));cam.lookAt(center);
     renderer.setViewport(col*384,(1-row)*384,384,384);renderer.setScissor(col*384,(1-row)*384,384,384);renderer.render(scene,cam);
    }
   }
   const heads=renderer.domElement.toDataURL('image/png').split(',')[1];
   // Inspect the connection itself, including the true side and back angles
   // missed by the previous four-angle comparison.
   actor.avatar.visible=true;golge.avatar.visible=false;
   renderer.setSize(1536,768);
   for(let row=0;row<2;row++){
    actor.update({action:row?'walk':'idle',yaw:0,phase:.35,faceTime:1,dt:0,immediate:true});
    actor.avatar.updateMatrixWorld(true);
    const neckCenter=new T.Vector3(0,.99,0).applyMatrix4(actor.model.matrixWorld);
    for(let col=0;col<4;col++){
     const yaw=col*Math.PI/2,cam=new T.OrthographicCamera(-.30,.30,.30,-.30,.01,10);
     cam.position.copy(neckCenter).add(new T.Vector3(Math.sin(yaw)*3,.035,Math.cos(yaw)*3));cam.lookAt(neckCenter);
     renderer.setViewport(col*384,(1-row)*384,384,384);renderer.setScissor(col*384,(1-row)*384,384,384);renderer.render(scene,cam);
    }
   }
   const collars=renderer.domElement.toDataURL('image/png').split(',')[1];
   actor.update({action:'idle',yaw:0,phase:0,faceTime:1,dt:0,immediate:true});

   renderer.setSize(1536,768);
   for(let row=0;row<2;row++){
    actor.avatar.visible=row===0;golge.avatar.visible=row===1;
    for(let col=0;col<4;col++){
     const yaw=col*Math.PI/4,cam=new T.OrthographicCamera(-1.1,1.1,1.1,-1.1,.01,10);
     cam.position.set(Math.sin(yaw)*4,1.8,Math.cos(yaw)*4);cam.lookAt(0,.91,0);
     renderer.setViewport(col*384,(1-row)*384,384,384);renderer.setScissor(col*384,(1-row)*384,384,384);renderer.render(scene,cam);
    }
   }
   const bodySheet=renderer.domElement.toDataURL('image/png').split(',')[1];
   // Real rendered iris samples for both characters, plus reversible color
   // contract: eye position/normal/morph data, neutral pigment and head unchanged.
   const cosmeticErrors=[],ids=Object.keys(IRIS_PRESETS),irisReports=[];
   renderer.setSize(1920,640);
   try{
   for(let row=0;row<2;row++){
    const character=row===0?'gece':'golge',a=row===0?actor:golge,root=row===0?candidate:golge.model;
    actor.avatar.visible=row===0;golge.avatar.visible=row===1;
    const eyeMeshes=['eye_L','eye_R'].map(n=>root.getObjectByName(n));
    const values=a=>Array.from({length:a.count*a.itemSize},(_,i)=>a.getComponent(Math.floor(i/a.itemSize),i%a.itemSize));
    root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert();
    const snapshots=eyeMeshes.map(m=>({m,to:inverse.clone().multiply(m.matrixWorld),c:m.geometry.getAttribute('color'),original:values(m.geometry.getAttribute('color')),attrs:[...Object.entries(m.geometry.attributes).filter(([k])=>k!=='color').map(([,v])=>v),...Object.values(m.geometry.morphAttributes).flat()].map(v=>[v,values(v)])}));
    const control=bindIrisCosmetic(a.model,character);
    try{
     scene.updateMatrixWorld(true);
     const center=new T.Box3().setFromObject(eyeMeshes[0],true).getCenter(new T.Vector3()).add(new T.Box3().setFromObject(eyeMeshes[1],true).getCenter(new T.Vector3())).multiplyScalar(.5);
     for(let col=0;col<ids.length;col++){
      const id=ids[col];control.set(id);
      for(const snap of snapshots){
       if(id!=='default'&&values(snap.c).every((v,i)=>v===snap.original[i]))throw Error('Iris preset had no effect '+character+' '+id);
       if(snap.attrs.some(([a,src])=>!values(a).every((v,i)=>v===src[i])))throw Error('Iris changed eye geometry or morph');
       for(let i=0;i<snap.c.count;i++){const k=i*snap.c.itemSize,r=snap.original[k],g=snap.original[k+1],b=snap.original[k+2];if(Math.max(r,g,b)-Math.min(r,g,b)<.012&&[0,1,2].some(j=>snap.c.getComponent(i,j)!==snap.original[k+j]))throw Error('Neutral eye pigment modified');if(snap.c.itemSize===4&&snap.c.getW(i)!==snap.original[k+3])throw Error('Eye alpha modified');if(character==='golge'){const v=new T.Vector3().fromBufferAttribute(snap.m.geometry.getAttribute('position'),i).applyMatrix4(snap.to),radius=Math.hypot((Math.abs(v.x)-.1216)/.054,(v.y-1.40247)/.047);if(radius>=1.16&&[0,1,2].some(j=>snap.c.getComponent(i,j)!==snap.original[k+j]))throw Error('Sclera pigment changed outside iris '+id+' radius='+radius+' index='+i+' old='+[r,g,b]+' new='+[snap.c.getX(i),snap.c.getY(i),snap.c.getZ(i)]);}}
      }
      const cam=new T.OrthographicCamera(-.23,.23,.23,-.23,.01,10);cam.position.copy(center).add(new T.Vector3(0,0,3));cam.lookAt(center);
      renderer.setViewport(col*320,(1-row)*320,320,320);renderer.setScissor(col*320,(1-row)*320,320,320);renderer.render(scene,cam);
     }
     control.set('default');
     if(snapshots.some(s=>!values(s.c).every((v,i)=>v===s.original[i])))throw Error('Original iris not restored');
     irisReports.push({character,presets:ids.length,eyes:control.report});
    }finally{control.dispose();}
   }
    }catch(error){cosmeticErrors.push("iris"+': '+String(error));}
   const irisSheet=renderer.domElement.toDataURL('image/png').split(',')[1],shapeIds=Object.keys(EYE_SHAPES),shapeReports=[];
   renderer.setSize(1600,1280);
   try{
   for(let row=0;row<2;row++){
    const character=row===0?'gece':'golge',a=row===0?actor:golge,root=row===0?candidate:golge.model;
    actor.avatar.visible=row===0;golge.avatar.visible=row===1;
    const eyes=['eye_L','eye_R'].map(n=>root.getObjectByName(n)),shell=root.getObjectByName('head_neck_implicit');
    const values=at=>Array.from({length:at.count*at.itemSize},(_,i)=>at.getComponent(Math.floor(i/at.itemSize),i%at.itemSize));
    const surfaces=[shell,...eyes,...['Golge_lid_upper_L','Golge_lid_lower_L','Golge_lid_upper_R','Golge_lid_lower_R'].map(n=>root.getObjectByName(n))];
    const snapshots=surfaces.flatMap(m=>[m.geometry.getAttribute('position'),m.geometry.getAttribute('normal'),...Object.values(m.geometry.morphAttributes).flat()].map(at=>[at,values(at)]));
    const pigments=surfaces.map(m=>{const at=m.geometry.getAttribute('color');return [at,values(at)];});
    const shape=bindEyeShape(T,a.model,character),blink=bindEyeCore(root,EYE_PROFILES.golge);
    const shellP=shell.geometry.getAttribute('position'),shellN=shell.geometry.getAttribute('normal'),browCut=character==='gece'?1.241:1.475,browIndices=[];
    for(let i=0;i<shellP.count;i++)if(shellP.getY(i)>=browCut)browIndices.push(i);
    try{
     scene.updateMatrixWorld(true);
     const center=new T.Box3().setFromObject(eyes[0],true).getCenter(new T.Vector3()).add(new T.Box3().setFromObject(eyes[1],true).getCenter(new T.Vector3())).multiplyScalar(.5);
     let variants=0;
     for(let col=0;col<shapeIds.length;col++){
      const id=shapeIds[col];shape.set(id);
      if(id!=='default'&&snapshots.slice(0,2).every(([at,src])=>values(at).every((v,i)=>v===src[i])))throw Error('Eye shape did not affect orbital surface '+id);
      if(snapshots.some(([at])=>values(at).some(v=>!Number.isFinite(v))))throw Error('Invalid eye shape data');
      if(character==='gece')for(const i of browIndices)for(let j=0;j<3;j++)if(shellP.getComponent(i,j)!==snapshots[0][1][i*3+j]||shellN.getComponent(i,j)!==snapshots[1][1][i*3+j])throw Error('Eye shape changed approved brow/forehead');
      if(pigments.some(([at,src])=>!values(at).every((v,i)=>v===src[i])))throw Error('Eye shape modified pigment');
      for(const phase of [0,.25,.5,.75,1])blink.setBlink(phase);
      for(let closed=0;closed<2;closed++){blink.setBlink(closed);
       const cam=new T.OrthographicCamera(-.23,.23,.23,-.23,.01,10);cam.position.copy(center).add(new T.Vector3(0,0,3));cam.lookAt(center);
       renderer.setViewport(col*320,(3-row*2-closed)*320,320,320);renderer.setScissor(col*320,(3-row*2-closed)*320,320,320);renderer.render(scene,cam);
      }variants++;
     }
     shape.set('default');
     if(snapshots.some(([at,src])=>!values(at).every((v,i)=>v===src[i])))throw Error('Original eye shape not restored');
     shapeReports.push({character,variants,blinkPhases:5,positionOnlyMorphs:surfaces.filter(m=>(m.geometry.morphAttributes.position?.length??0)>0&&!(m.geometry.morphAttributes.normal?.length)).map(m=>m.name)});
    }finally{blink.dispose();shape.dispose();}
   }
    }catch(error){cosmeticErrors.push("eye shapes"+': '+String(error));}
   const shapeSheet=renderer.domElement.toDataURL('image/png').split(',')[1],browIds=Object.keys(BROW_STYLES),browReports=[];
   renderer.setSize(1600,640);
   try{
   for(let row=0;row<2;row++){
    const character=row===0?'gece':'golge',a=row===0?actor:golge,root=row===0?candidate:golge.model;
    actor.avatar.visible=row===0;golge.avatar.visible=row===1;
    const shell=root.getObjectByName('head_neck_implicit'),eyes=['eye_L','eye_R'].map(n=>root.getObjectByName(n));
    const values=at=>Array.from({length:at.count*at.itemSize},(_,i)=>at.getComponent(Math.floor(i/at.itemSize),i%at.itemSize));
    const c=shell.geometry.getAttribute('color'),original=values(c);
    const fixed=[shell.geometry.getAttribute('position'),shell.geometry.getAttribute('normal'),...eyes.flatMap(m=>[...Object.values(m.geometry.attributes),...Object.values(m.geometry.morphAttributes).flat()])].map(at=>[at,values(at)]);
    const brow=bindBrowStyle(a.model,character);
    try{
     scene.updateMatrixWorld(true);
     const center=new T.Box3().setFromObject(eyes[0],true).getCenter(new T.Vector3()).add(new T.Box3().setFromObject(eyes[1],true).getCenter(new T.Vector3())).multiplyScalar(.5);
     for(let col=0;col<browIds.length;col++){
      const id=browIds[col];brow.set(id);
      if(id!=='default'&&values(c).every((v,i)=>v===original[i]))throw Error('Brow style did not change pigment '+id);
      if(fixed.some(([at,src])=>!values(at).every((v,i)=>v===src[i])))throw Error('Brow changed face or eye geometry');
      const cam=new T.OrthographicCamera(-.23,.23,.23,-.23,.01,10);cam.position.copy(center).add(new T.Vector3(0,0,3));cam.lookAt(center);
      renderer.setViewport(col*320,(1-row)*320,320,320);renderer.setScissor(col*320,(1-row)*320,320,320);renderer.render(scene,cam);
     }
     brow.set('default');if(!values(c).every((v,i)=>v===original[i]))throw Error('Original eyebrows not restored');
     browReports.push({character,styles:browIds.length,...brow.report});
    }finally{brow.dispose();}
   }
    }catch(error){cosmeticErrors.push("brows"+': '+String(error));}
   const browSheet=renderer.domElement.toDataURL('image/png').split(',')[1],hairReports=[];
   renderer.setSize(1920,640);
   try{
   for(let row=0;row<2;row++){
    const character=row===0?'gece':'golge',a=row===0?actor:golge,root=row===0?candidate:golge.model;
    actor.avatar.visible=row===0;golge.avatar.visible=row===1;
    const shell=root.getObjectByName('head_neck_implicit'),p=shell.geometry.getAttribute('position'),original=p.array.slice();
    const hair=bindHairStyle(T,a.model,character),styles=Object.keys(HAIR_STYLES).filter(id=>id!=='none'&&HAIR_STYLES[id].characters.includes(character));
    try{
     for(let i=0;i<styles.length;i++){
      hair.setStyle(styles[i]);hair.setColor('espresso');
      if(!hair.group.children.length||hair.group.parent!==shell)throw Error('Hair attachment missing');
      if(styles[i]==='tousled'&&(!hair.group.getObjectByName('Undercut_base')||hair.group.children.some(m=>m.name.startsWith('Lock_'))))throw Error('Undercut must use a distinct volumetric design');
      for(const m of hair.group.children){const p=m.geometry.getAttribute('position');if(!p.array.every(Number.isFinite)||!m.geometry.index.count)throw Error('Invalid hair mesh');}
      for(const color of Object.keys(HAIR_COLORS))hair.setColor(color);
      hair.setColor('espresso');
      scene.updateMatrixWorld(true);const center=new T.Box3().setFromObject(shell,true).getCenter(new T.Vector3());center.y+=.08;
      for(let d=0;d<3;d++){
       const yaw=[0,Math.PI/2,Math.PI][d],cam=new T.OrthographicCamera(-.45,.45,.45,-.45,.01,10);cam.position.copy(center).add(new T.Vector3(Math.sin(yaw)*3,.05,Math.cos(yaw)*3));cam.lookAt(center);
       renderer.setViewport((i*3+d)*320,(1-row)*320,320,320);renderer.setScissor((i*3+d)*320,(1-row)*320,320,320);renderer.render(scene,cam);
      }
     }
     hair.setStyle('none');if(hair.group.children.length||!p.array.every((v,i)=>v===original[i]))throw Error('Hair changed original head');
     hairReports.push({character,styles,colors:Object.keys(HAIR_COLORS).length,...hair.report});
    }finally{hair.dispose();}
    if(shell.getObjectByName('Cosmetic_Hair'))throw Error('Hair cleanup failed');
   }
    }catch(error){cosmeticErrors.push("hair"+': '+String(error));}
   return {heads,collars,body:bodySheet,iris:irisSheet,irisReports,shapes:shapeSheet,shapeReports,brows:browSheet,browReports,hair:renderer.domElement.toDataURL('image/png').split(',')[1],hairReports,cosmeticErrors,checks,active:actor.faceCoreActive,neckFit:fit,lockedHeadVertices:locked};
  }finally{actor.dispose();golge.dispose();renderer.dispose();}
 });
 writeFileSync(resolve(out,'natural-head-comparison.png'),Buffer.from(body.heads,'base64'));writeFileSync(resolve(out,'natural-neck-collar.png'),Buffer.from(body.collars,'base64'));
 writeFileSync(resolve(out,'natural-body-comparison.png'),Buffer.from(body.body,'base64'));
 writeFileSync(resolve(out,'iris-cosmetics.png'),Buffer.from(body.iris,'base64'));console.log('Iris cosmetics: '+JSON.stringify(body.irisReports));
 writeFileSync(resolve(out,'eye-shapes.png'),Buffer.from(body.shapes,'base64'));console.log('Eye shapes: '+JSON.stringify(body.shapeReports));
 writeFileSync(resolve(out,'brow-styles.png'),Buffer.from(body.brows,'base64'));console.log('Brow styles: '+JSON.stringify(body.browReports));
 writeFileSync(resolve(out,'hair-styles.png'),Buffer.from(body.hair,'base64'));console.log('Hair styles: '+JSON.stringify(body.hairReports));
 console.log('Natural Gece: '+JSON.stringify({checks:body.checks,active:body.active,meshes:result.stats.length,neckFit:body.neckFit,lockedHeadVertices:body.lockedHeadVertices}));
 // Test the actual studio UI using the same pinned Three version locally.
 const studio=await browser.newPage({viewport:{width:1280,height:900}}),origin='http://127.0.0.1:'+server.address().port,uiErrors=[];
 studio.on('pageerror',e=>uiErrors.push(String(e)));
 try{
  await studio.route(origin+'/party-lab/cosmetic-studio.html',async route=>{
   const html=readFileSync(resolve(root,'party-lab/cosmetic-studio.html'),'utf8')
    .replaceAll('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0','/three/examples/jsm/loaders/GLTFLoader.js')
    .replaceAll('https://esm.sh/three@0.170.0','/three/build/three.module.js');
   await route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});
  });
  studio.on('console',msg=>{if(msg.type()==='error')uiErrors.push(msg.text());});
  studio.on('requestfailed',req=>uiErrors.push(req.url()+': '+req.failure()?.errorText));
  await studio.goto(origin+'/party-lab/cosmetic-studio.html');
  const ready=async()=>{await studio.waitForFunction(()=>/^(Hazır|Önizleme yüklenemedi)/.test(document.querySelector('#status').textContent),{},{timeout:45000});const status=await studio.locator('#status').textContent();if(!status.startsWith('Hazır'))throw Error(status);};
  const choice=(section,id)=>studio.locator('#'+section+' [data-id="'+id+'"]');
  await ready();
  if(await choice('hair','swept').isVisible())throw Error('Male hairstyle shown on Gece');
  const available=async(section,id)=>{const item=choice(section,id);if(!await item.isEnabled())throw Error('Unavailable '+section+'/'+id);await item.click();if(await item.getAttribute('aria-pressed')!=='true')throw Error('Selection failed '+section+'/'+id);};
  await available('colors','sapphire');await available('shapes','almond');await available('brows','arch');await available('hair','bob');await available('hairColors','plum');
  await studio.locator('#blink').click();await studio.locator('#angle').evaluate(el=>{el.value='90';el.dispatchEvent(new Event('input',{bubbles:true}));});await studio.locator('#body').click();await studio.locator('#closeup').click();
  await studio.screenshot({path:resolve(out,'studio-gece.png'),fullPage:true});
  await studio.locator('#golge').click();await ready();
  if(await choice('hair','bob').isVisible())throw Error('Female hairstyle shown on Golge');
  if(await choice('colors','sapphire').getAttribute('aria-pressed')!=='true')throw Error('Shared eye selection lost');
  await available('hair','swept');await available('hair','tousled');
  await studio.locator('#angle').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));});await studio.screenshot({path:resolve(out,'studio-golge.png'),fullPage:true});
  await studio.locator('#gece').click();await ready();
  if(await choice('hair','bob').getAttribute('aria-pressed')!=='true')throw Error('Character hair selection lost');
  if(uiErrors.length)throw Error(uiErrors.join('; '));
  console.log('Cosmetic studio UI: PASS');
 }catch(error){body.cosmeticErrors.push('studio UI: '+String(error)+' | '+uiErrors.join('; '));await studio.screenshot({path:resolve(out,'studio-error.png'),fullPage:true}).catch(()=>{});}
 finally{await studio.close();}
 if(body.cosmeticErrors.length){writeFileSync(resolve(out,'cosmetic-errors.json'),JSON.stringify(body.cosmeticErrors,null,2));throw Error(body.cosmeticErrors.join('\n'));}
}finally{await browser?.close();server.close();}

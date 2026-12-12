// Face Core 2.1: a new complete head, not a transplant into the old Gece face.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
const root=resolve('public'),three=resolve('node_modules/three'),out=resolve('face-core-qa');
mkdirSync(out,{recursive:true});
const server=createServer((req,res)=>{
 try{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname),isThree=p.startsWith('/three/'),base=isThree?three:root;
 if(p==='/review'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script><body style="margin:0;background:#211b30"><canvas></canvas>');}
 const f=resolve(base,'.'+(isThree?p.slice(6):p));if(!f.startsWith(base+sep))throw Error('path');
 res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.glb':'model/gltf-binary'})[extname(f)]||'application/octet-stream');res.end(readFileSync(f));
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
  const newHead=new T.Group();newHead.name='Gece_FaceCore_3_3_2';
  const reference=new T.Group(),stats=[];
  const skinTone=new T.Vector3(1.035,1.19,1.32);
  const smooth01=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  // Fit the brow centerline to the source head pigment itself, separately per side.
  const skull=nodes[0],sp=skull.geometry.getAttribute('position'),sc=skull.geometry.getAttribute('color'),sv=new T.Vector3(),browBins=[[],[]];
  for(let i=0;i<sp.count;i++){sv.fromBufferAttribute(sp,i).applyMatrix4(skull.matrixWorld);if(sv.y<1.455||sv.y>1.57||sv.z<.10||Math.max(sc.getX(i),sc.getY(i),sc.getZ(i))>.25)continue;const side=sv.x<0?0:1,k=Math.floor(Math.abs(sv.x)/.012);(browBins[side][k]??=[]).push(sv.y);}
  const browLines=browBins.map(bins=>Object.entries(bins).map(([k,ys])=>({x:(Number(k)+.5)*.012,y:ys.sort((a,b)=>a-b)[Math.floor(ys.length/2)]})).filter(q=>Number.isFinite(q.y)));
  function browCenter(x){const line=browLines[x<0?0:1],u=Math.abs(x);if(!line.length)return 1.49;let a=line[0],b=line[line.length-1];for(let i=1;i<line.length;i++)if(u<=line[i].x){a=line[i-1];b=line[i];break;}return a.y+(b.y-a.y)*Math.max(0,Math.min(1,(u-a.x)/Math.max(b.x-a.x,1e-5)));}
  // Continuous deformation in the donor head frame. The same map is used
  // for skull, ears, eye sockets, and EVERY blink endpoint.
  function warpBase(x,y,z){
   const t=y-1.40247,front=Math.exp(-(((z-.19)/.19)**2)),jaw=Math.exp(-(((y-1.23)/.095)**2));
   const brow=Math.exp(-(((y-1.49)/.07)**2)),cheek=Math.exp(-(((y-1.34)/.055)**2));
   // Smooth bilateral field: unlike abs(x), its first derivative is zero on the nose bridge.
   const ex=(Math.exp(-(((x-.1216)/.087)**2))+Math.exp(-(((x+.1216)/.087)**2)))*Math.exp(-((t/.116)**2));
   const ear=smooth01((Math.abs(x)-.185)/.055)*Math.exp(-(((y-1.35)/.12)**2));
   // A smooth analytic arch avoids normal discontinuities at measured brow-bin boundaries.
   const u=x*x, browY=1.49+.018*Math.exp(-(((u-.016)/.013)**2)),browWeight=Math.exp(-(((y-browY)/.038)**2))*smooth01((z-.10)/.10)*smooth01((Math.abs(x)-.035)/.05)*smooth01((.228-Math.abs(x))/.045);
   // Mouth correction is fitted once to the donor's actual seam below.
   const noseTip=.0045*Math.exp(-((x/.035)**2)-(((y-1.329)/.028)**2))*smooth01((z-.19)/.075);
   const orbital=ex*smooth01((z-.12)/.13);
   // Continuous depth compression of the orbital surface, lids and every blink endpoint.
   const eyeDepth=.19*ex*Math.max(0,z-.135)*smooth01((z-.135)/.085);
   // Legacy Gece reference audit: eye width .174, height .149; donor .145 x .078.
   // Widen orbital region and restore vertical aperture with smoothly tapered fields.
   const ax=Math.abs(x),dx=ax-.1216;
   const aperture=Math.exp(-((dx/.130)**2)-((t/.140)**2))*smooth01((z-.035)/.14);
   const eyeWiden=Math.sign(x)*(.006+.17*dx)*aperture*smooth01(ax/.045);
   const eyeHeight=.34*t*aperture;
   const forehead=.034*smooth01((y-1.46)/.245);
   const cheekRound=.007*Math.exp(-(((ax-.146)/.100)**2)-(((y-1.31)/.100)**2))*smooth01((z-.02)/.18);
   const p=[.965*x*(1-.105*jaw+.035*cheek+.015*brow)-Math.sign(x)*.016*ear+eyeWiden+Math.sign(x)*cheekRound,1.16992+t*.975+(t*.42*ex*front)-.14*(y-browY)*browWeight-.17*(y-1.35)*ear+forehead+eyeHeight,z*.94-.040-.009*orbital-eyeDepth+noseTip];
   // Reduce the inward brow slope without introducing a discontinuity.
   const innerBrow=Math.exp(-(((Math.abs(p[0])-.060)/.033)**2)-(((p[1]-1.286)/.030)**2))*smooth01((p[2]-.10)/.08);
   p[1]+=.010*innerBrow;
   return p;
  }
  // Fit a continuous smile to actual dark seam vertices in the unmodified donor.
  // One correction field, no stacked mouth lifts or painted second mouth.
  const seam=[],mouthCandidates=[];
  for(let i=0;i<sp.count;i++){
   sv.fromBufferAttribute(sp,i).applyMatrix4(skull.matrixWorld);
   if(sv.y<1.215||sv.y>1.335||sv.z<.195||Math.abs(sv.x)>.072)continue;
   const p=warpBase(sv.x,sv.y,sv.z),r=sc.getX(i),g=sc.getY(i),b=sc.getZ(i);
   // Measured 2.1 mouth pigment: R=.341-.463, G=.098-.173, B=.055-.114.
   if(r>.65||g>.30||b>.24||r-g<.12)continue;
   mouthCandidates.push({p,score:Math.max(r,g,b)});
   if(r<=.48&&g<=.19&&b<=.13)seam.push(p);
  }
  if(seam.length<8){mouthCandidates.sort((a,b)=>a.score-b.score);seam.length=0;seam.push(...mouthCandidates.slice(0,32).map(q=>q.p));}
  if(seam.length<8)throw Error('Insufficient donor mouth seam samples: '+seam.length+' / '+mouthCandidates.length);
  const xs=seam.map(p=>Math.abs(p[0])).sort((a,b)=>a-b),mouthHalf=Math.max(.025,xs[Math.floor(.98*(xs.length-1))]);
  function seamY(x){
   let sy=0,sw=0;const u=Math.abs(x);
   for(const p of seam){const w=Math.exp(-(((p[0]*p[0]-u*u)/(.00048+u*.006))**2));sy+=w*p[1];sw+=w;}
   return sw>1e-10?sy/sw:seam.reduce((a,p)=>a+p[1],0)/seam.length;
  }
  const mouthCenter=seamY(0);
  function smileY(x){return mouthCenter+.009*Math.min(1.35,(x/mouthHalf)**2);}
  function warp(x,y,z){
   const p=warpBase(x,y,z),u=Math.abs(p[0]);
   if(u<mouthHalf+.028&&Math.abs(p[1]-mouthCenter)<.065&&p[2]>.135){
    const current=seamY(Math.min(u,mouthHalf)),target=smileY(Math.min(u,mouthHalf));
    const mask=(1-smooth01((u-mouthHalf-.002)/.022))*Math.exp(-(((p[1]-current)/.023)**2))*smooth01((p[2]-.135)/.035);
    p[1]+=(target-current)*mask;
   }
   return p;
  }
  console.log('Donor mouth fit: '+JSON.stringify({samples:seam.length,half:mouthHalf,center:mouthCenter}));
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
    const irisRadius=Math.hypot((Math.abs(p[0])-.112)/.053,(p[1]-1.168)/.068),irisZone=1-smooth01((irisRadius-.78)/.30);
    const amber=isEye&&r>.035&&r-b>.035&&b<.25;
    let rgb=[r,gr,b];
    if(amber){const w=irisZone*smooth01((r-b-.025)/.085)*smooth01((r-.025)/.075),l=.2126*r+.7152*gr+.0722*b;rgb=[clamp(r*(1-w)+l*.61*w),clamp(gr*(1-w)+l*1.32*w),clamp(b*(1-w)+l*.72*w)];if(w>.1)green++;}
    else {const skin=smooth01((r-.24)/.20)*smooth01((gr-.14)/.16)*smooth01((b-.10)/.15)*smooth01((r-gr-.015)/.075);rgb=[clamp(r*(1+(skinTone.x-1)*skin)),clamp(gr*(1+(skinTone.y-1)*skin)),clamp(b*(1+(skinTone.z-1)*skin))];}
    if(m===skull){const browMask=Math.exp(-(((y-browCenter(x))/.019)**2))*smooth01((z-.10)/.06)*smooth01((Math.abs(x)-.035)/.035)*smooth01((.218-Math.abs(x))/.028);const bw=.68*browMask*(1-smooth01((Math.max(r,gr,b)-.18)/.16));rgb=rgb.map((c,j)=>c*(1-bw)+[.36,.23,.16][j]*bw);const lipY=smileY(p[0]);const lipMask=(1-smooth01((Math.abs(p[0])-mouthHalf)/.012))*Math.exp(-(((p[1]-lipY)/.010)**2))*smooth01((p[2]-.150)/.025);const darkLine=1-smooth01((Math.max(r,gr,b)-.20)/.49);const w=lipMask*(.045+.66*darkLine);rgb=[rgb[0]*(1-w)+.78*w,rgb[1]*(1-w)+.36*w,rgb[2]*(1-w)+.28*w];const noseMask=.10*Math.exp(-((p[0]/.019)**2)-(((p[1]-1.096)/.012)**2))*smooth01((p[2]-.19)/.025);rgb=rgb.map((c,j)=>c*(1-noseMask)+[.94,.51,.44][j]*noseMask);}
    if(isEye){const outer=Math.abs(Math.abs(x)-.1216)/.073;const upper=smooth01((y-1.403)/.023);const dark=1-smooth01((Math.max(r,gr,b)-.075)/.16);const edgeWeight=.78*dark*upper*smooth01((outer-.18)/.46);rgb=rgb.map((c,j)=>c*(1-edgeWeight)+[.30,.17,.12][j]*edgeWeight);}
    cc.set(rgb,k);
    for(let j=0;j<morphs.length;j++){
     v.fromBufferAttribute(base,i).add(q.fromBufferAttribute(morphs[j],i)).applyMatrix4(m.matrixWorld);
     const p2=warp(v.x,v.y,v.z);for(let a=0;a<3;a++)ps[j][k+a]=p2[a]-p[a];
     q.fromBufferAttribute(normal,i);if(morphNormals[j])q.add(n.fromBufferAttribute(morphNormals[j],i));q.applyMatrix3(normalMatrix).normalize();
     const n2=normalAt(v.x,v.y,v.z,q);for(let a=0;a<3;a++)ns[j][k+a]=n2.getComponent(a)-nn[k+a];
    }
   }
   // Resample ONLY eye pigment in the frontal projection. Keep the actual mesh,
   // eyelid geometry, UV-free material and every blink displacement unchanged.
   if(/^eye_/.test(m.name)){
    const source=cc.slice(),bins=new Map(),cell=.004,sign=m.name==='eye_L'?-1:1;
    const key=(x,y)=>Math.floor(x/cell)+','+Math.floor(y/cell);
    for(let i=0;i<base.count;i++){const k=i*3;const k2=key(pp[k],pp[k+1]);if(!bins.has(k2))bins.set(k2,[]);bins.get(k2).push(i);}
    const cx=sign*.112,cy=1.169;
    for(let i=0;i<base.count;i++){
     const k=i*3,x=pp[k],y=pp[k+1],z=pp[k+2],dx=x-cx,dy=y-cy;
     const mask=.58*(1-smooth01((Math.abs(dx)-.040)/.020))*(1-smooth01((Math.abs(dy)-.040)/.021))*smooth01((z-.096)/.026);
     if(mask<.01)continue;
     const sx=cx+dx*.65,sy=cy+dy*1.31,bx=Math.floor(sx/cell),by=Math.floor(sy/cell);let sum=0,acc=[0,0,0];
     for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(const j of bins.get((bx+a)+','+(by+b))||[]){const q=j*3,dist=(pp[q]-sx)**2+(pp[q+1]-sy)**2+.14*(pp[q+2]-z)**2;if(dist>.00009)continue;const w=1/((dist+0.000001)**1.7);sum+=w;for(let c=0;c<3;c++)acc[c]+=source[q+c]*w;}
     if(sum)for(let c=0;c<3;c++)cc[k+c]=source[k+c]*(1-mask)+mask*acc[c]/sum;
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
   const center=new T.Vector3(0,col===0?1.425:1.225,0),yaw=row===2?Math.PI/4:0;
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
  // Isolated body preview: no changes to city loader or deployed assets.
  globalThis.faceCoreBodyPreview=async()=>{
   const url='/party-lab/gece/Gece_V73_Uzak.glb';
   const [old,trial]=await Promise.all([loader.loadAsync(url),loader.loadAsync(url)]);
   const candidate=globalThis.faceCoreCandidate;if(!candidate)throw Error('Missing reloaded face');
   const oldHead=trial.scene.getObjectByName('Gece_head_reference');if(!oldHead?.isMesh)throw Error('Missing legacy head');
   trial.scene.updateMatrixWorld(true);old.scene.updateMatrixWorld(true);
   const bones=[];trial.scene.traverse(o=>{if(o.isBone)bones.push(o);});
   const headBone=bones.find(o=>/^head$/i.test(o.name))??bones.find(o=>/^(?:head|head_joint|head_bone|mixamorighead)$/i.test(o.name))??(()=>{let p=oldHead.parent;while(p&&!p.isBone)p=p.parent;return p;})();
   if(!headBone?.isBone)throw Error('Head bone not identified: '+bones.map(b=>b.name).join(','));
   const legacyBounds=new T.Box3().setFromObject(oldHead,true);
   const neck=trial.scene.getObjectByName('Neck'),neckBounds=neck?new T.Box3().setFromObject(neck,true):null;
   const candidateBounds=new T.Box3().setFromObject(candidate,true);
   const {prepareGeceFaceCandidate,mountGeceFaceCore}=await import('/party-lab/gece-face-core-mount.mjs');
   const prepared=prepareGeceFaceCandidate(T,candidate);
   candidateBounds.setFromObject(candidate,true);
   const mounted=mountGeceFaceCore(T,trial.scene,candidate),hidden=mounted.hidden;
   // Use a single neck surface at the collar. The original neck remains animated.
   if(neck)neck.visible=true;
   // Soft diffuse fill is limited to exposed skin; iris and clothing shaders stay intact.
   const skinFill=mat=>{
    mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight = mix(outgoingLight, diffuseColor.rgb * 0.98, 0.70);\n#include <opaque_fragment>');};
    mat.customProgramCacheKey=()=> 'gece-facecore-soft-skin-v37';mat.needsUpdate=true;
   };
   candidate.traverse(o=>{if(o.isMesh&&!/^eye_/.test(o.name)&&o.material?.isMeshStandardMaterial)skinFill(o.material);});
   const litSkin=[];trial.scene.traverse(o=>{if(!o.isMesh||! /^(?:Neck|Arm_hand_[LR])$/.test(o.name)||!o.geometry.getAttribute('color'))return;const old=o.material;if(old?.isMeshBasicMaterial){if(!o.geometry.getAttribute('normal'))o.geometry.computeVertexNormals();o.material=new T.MeshStandardMaterial({color:old.color,vertexColors:true,side:old.side,roughness:1,metalness:0});}if(o.material?.isMeshStandardMaterial){skinFill(o.material);litSkin.push(o.name);}});
   trial.scene.updateMatrixWorld(true);
   const mountedBounds=new T.Box3().setFromObject(candidate,true);
   if(mountedBounds.min.distanceTo(candidateBounds.min)>1e-4||mountedBounds.max.distanceTo(candidateBounds.max)>1e-4)throw Error('Rest pose head mount drift');
   const control=mounted;
   const models=[old,trial],mixers=models.map(g=>new T.AnimationMixer(g.scene));
   const sceneList=models.map(g=>{const sc=new T.Scene();sc.add(g.scene,new T.HemisphereLight(0xffffff,0xada4cf,2));const l=new T.DirectionalLight(0xfff0e1,2.1);l.position.set(2,3,4);sc.add(l);return sc;});
   const samples=[['Body_IdleBreath_000',.2,0],['Body_Walk_000',.35,0],['Body_Run_045',.22,0],['Body_IdleBreath_000',.2,Math.PI/4],['Body_SeatedIdle_000',.35,0],['Body_FishCast_000',.45,Math.PI/4]];
   const report={headBone:headBone.name,hidden,litSkin,neckRetained:neck?.visible===true,headLift:candidate.position.y,retainedHeadTriangles:prepared.retainedHeadTriangles,bones:bones.length,legacyHead:legacyBounds,candidateHead:candidateBounds,neck:neckBounds,clips:[]};
   const neutral=headBone.matrixWorld.clone();
   renderer.setSize(1080,360*samples.length);
   for(let row=0;row<samples.length;row++){
    const [name,fraction,yaw]=samples[row];
    for(let col=0;col<2;col++){
     const mix=mixers[col],model=models[col],clip=model.animations.find(a=>a.name===name);
     if(!clip)throw Error('Missing body sample '+name);
     mix.stopAllAction();mix.clipAction(clip).reset().play();mix.setTime(clip.duration*fraction);
     model.scene.updateMatrixWorld(true);
     if(col===1){control.setBlink(row===3?1:0);report.clips.push({name,time:clip.duration*fraction,headPosition:new T.Vector3().setFromMatrixPosition(headBone.matrixWorld).toArray(),headMatrixDelta:headBone.matrixWorld.elements.reduce((a,v,i)=>a+Math.abs(v-neutral.elements[i]),0)});}
     const center=new T.Vector3(0,.78,0),cam=new T.OrthographicCamera(-1.22,1.22,.813,-.813,.01,10);
     cam.position.copy(center).add(new T.Vector3(Math.sin(yaw)*3,0,Math.cos(yaw)*3));cam.lookAt(center);
     renderer.setViewport(col*540,(samples.length-1-row)*360,540,360);renderer.setScissor(col*540,(samples.length-1-row)*360,540,360);renderer.render(sceneList[col],cam);
    }
   }
   report.clips.forEach(c=>{if(!c.headPosition.every(Number.isFinite))throw Error('Nonfinite animated head');});
   const body=renderer.domElement.toDataURL('image/png').split(',')[1];
   renderer.setSize(1080,540);
   for(let col=0;col<2;col++){
    const model=models[col],mix=mixers[col],clip=model.animations.find(a=>a.name==='Body_IdleBreath_000');
    mix.stopAllAction();mix.clipAction(clip).reset().play();mix.setTime(0);model.scene.updateMatrixWorld(true);
    if(col===1)control.setBlink(0);
    const center=new T.Vector3(0,1.24,0),cam=new T.OrthographicCamera(-.43,.43,.43,-.43,.01,10);
    cam.position.copy(center).add(new T.Vector3(0,0,3));cam.lookAt(center);
    renderer.setViewport(col*540,0,540,540);renderer.setScissor(col*540,0,540,540);renderer.render(sceneList[col],cam);
   }
   const close=renderer.domElement.toDataURL('image/png').split(',')[1];
   mounted.detach();if(candidate.parent||hidden.some(name=>!trial.scene.getObjectByName(name)?.visible))throw Error('Face detach did not restore legacy visibility');
   report.detachRestored=true;return {body,close,report};
  };
  globalThis.faceCoreCityPreview=async()=>{
   const {createGeceCityActor}=await import('/party-lab/gece-city-v79.mjs');
   const {loadGeceFaceCorePreview}=await import('/party-lab/gece-face-core-city.mjs');
   const legacy=await loader.loadAsync('/party-lab/gece/Gece_V73_Uzak.glb');
   const old=createGeceCityActor({THREE:T,gltf:legacy});
   const missing=await loadGeceFaceCorePreview({THREE:T,loader,actor:old,fetchImpl:async()=>new Response('',{status:404})});
   if(missing!==old||!old.model.getObjectByName('Gece_head_reference').visible)throw Error('Missing asset fallback failed');
   const corrupt=await loadGeceFaceCorePreview({THREE:T,loader,actor:old,fetchImpl:async()=>new Response(new Uint8Array(12))});
   if(corrupt!==old||!old.model.getObjectByName('Gece_head_reference').visible)throw Error('Corrupt asset fallback failed');
   const neck=old.model.getObjectByName('Neck'),originalNeckGeometry=neck.geometry,originalNeckMaterial=neck.material;
   const actor=await loadGeceFaceCorePreview({THREE:T,loader,actor:old});
   const skin=actor.faceCoreSkinReport;
   if(!skin||skin.body.length<3||skin.face.length<7||!skin.target.every(Number.isFinite))throw Error('Shared skin palette unavailable');
   if(skin.lighting!=='golge-standard-pbr'||!neck.material.isMeshStandardMaterial||neck.material.onBeforeCompile!==T.Material.prototype.onBeforeCompile||neck.material.metalness!==0||!neck.material.vertexColors)throw Error('Body must use native PBR lighting, not the retired flat color shader');
   if(!actor.faceCoreActive)throw Error('Published Face Core asset failed to activate');
   const candidate=actor.model.getObjectByName('Gece_FaceCore_Mount')?.children[0],checks=[];
   if(!candidate)throw Error('Published candidate missing');
   const proportions=candidate.userData.proportionReport;
   if(!proportions||proportions.length!==9||proportions.reduce((sum,p)=>sum+p.morphs,0)!==24||proportions.some(p=>!Number.isFinite(p.maxShift)||p.maxShift>.04))throw Error('Invalid shared head deformation');
   candidate.traverse(m=>{if(!m.isMesh)return;for(const key of ['position','normal']){const attrs=[m.geometry.getAttribute(key),...(m.geometry.morphAttributes[key]||[])];if(attrs.some(a=>!a.array.every(Number.isFinite)))throw Error('Nonfinite head '+m.name+' '+key);}});

   for(const name of skin.face){
    const mat=candidate.getObjectByName(name)?.material;
    if(!mat?.isMeshStandardMaterial||mat.onBeforeCompile!==T.Material.prototype.onBeforeCompile||mat.roughness!==neck.material.roughness||mat.metalness!==neck.material.metalness)throw Error('Face and body PBR mismatch '+name);
   }
   if(Math.abs(candidate.scale.z-1/.94)>1e-6)throw Error('Donor head depth restoration missing');
   const retired=[];actor.model.traverse(o=>{if(o.isMesh&&/^Gece_(?:head_reference|ear_[LR]|[LR]_(?:upper|lower)_lid|fixed_eye_[LR]|LashBacking_[LR]|MouthInterior_Prototype|UpperTeeth_Prototype|Tongue_Prototype)$/.test(o.name))retired.push(o);});
   if(retired.length<9||retired.some(o=>o.visible))throw Error('Retired face not hidden on mount');
   const assertRetired=()=>{const leaked=retired.filter(o=>o.visible);if(leaked.length)throw Error('Retired face visible: '+leaked.map(o=>o.name).join(','));};

   try{
    const scene=new T.Scene();scene.add(actor.avatar,new T.HemisphereLight(0xeee3ff,0x64516f,1.12));
    for(const [color,intensity,pos] of [[0xffe8d8,2.45,[-3.4,4.5,5]],[0xdad4ff,.72,[4,1.9,3.8]],[0xc7afff,1.1,[1.8,3.5,-4]]]){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l);}
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.setSize(1280,960);
    for(const action of ['idle','walk','run','jump','seated','cast','wait','reel'])for(let d=0;d<8;d++){
     const yaw=d*Math.PI/4,phase=.35,faceTime=d===0?3.84:1;
     const result=actor.update({action,yaw,phase,faceTime,dt:.016,immediate:true});actor.avatar.updateMatrixWorld(true);
     assertRetired();
     const matrix=candidate.matrixWorld.elements;
     if(!matrix.every(Number.isFinite))throw Error('Invalid city face transform '+action+d);
     const mesh=candidate.getObjectByName('eye_L'),w=mesh.morphTargetInfluences[mesh.morphTargetDictionary.Blink100];
     if(Math.abs(w-(d===0?1:0))>1e-5)throw Error('City blink mismatch '+action+d);
     checks.push({action,direction:d,clip:result.clip,blink:w});
    }
    for(let row=0;row<3;row++)for(let col=0;col<4;col++){
     const actions=['idle','walk','run'],yaw=col*Math.PI/4;
     actor.update({action:actions[row],yaw,phase:.32,faceTime:col===3?3.84:1,dt:.016,immediate:true});
     const cam=new T.OrthographicCamera(-1.2,1.2,1.2,-1.2,.01,100);cam.position.set(0,4.65,6);cam.lookAt(0,.92,0);cam.updateMatrixWorld(true);
     renderer.setViewport(col*320,(2-row)*320,320,320);renderer.setScissor(col*320,(2-row)*320,320,320);renderer.render(scene,cam);
    }
    const sheet=renderer.domElement.toDataURL('image/png').split(',')[1];
    renderer.setSize(1280,640);
    for(let row=0;row<2;row++)for(let col=0;col<4;col++){
     const yaw=col*Math.PI/4;
     actor.update({action:'idle',yaw,phase:0,faceTime:row?3.84:1,dt:0,immediate:true});assertRetired();actor.avatar.updateMatrixWorld(true);
     const center=new T.Box3().setFromObject(candidate,true).getCenter(new T.Vector3());
     const cam=new T.OrthographicCamera(-.39,.39,.39,-.39,.01,10);cam.position.copy(center).add(new T.Vector3(0,.09,3));cam.lookAt(center);
     renderer.setViewport(col*320,(1-row)*320,320,320);renderer.setScissor(col*320,(1-row)*320,320,320);renderer.render(scene,cam);
    }
    const eyeCloseup=renderer.domElement.toDataURL('image/png').split(',')[1];
    // Compare real character heads at identical camera angles, scale and lights.
    const {createGolgeCityActor}=await import('/party-lab/golge-city-glb.mjs');
    const {idlePose}=await import('/party-lab/avatar30-motion.mjs');
    const golge=createGolgeCityActor({THREE:T,gltf:await loader.loadAsync('/party-lab/Golge_GUNCEL_ORTAK_CORE.glb')});
    let headComparison;
    try{
     scene.add(golge.avatar);
     actor.update({action:'idle',yaw:0,phase:0,faceTime:1,dt:0,immediate:true});
     golge.update({pose:idlePose(0),yaw:0,faceTime:1,standingIdle:true,idlePose:idlePose(0)});
     renderer.setSize(1536,768);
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
     headComparison=renderer.domElement.toDataURL('image/png').split(',')[1];
    }finally{actor.avatar.visible=true;golge.dispose();}

    actor.detachFaceCore();if(actor.faceCoreActive||candidate.parent||!actor.model.getObjectByName('Gece_head_reference').visible)throw Error('City rollback failed');
    if(neck.geometry!==originalNeckGeometry||neck.material!==originalNeckMaterial)throw Error('Skin rollback failed');
    return {sheet,eyeCloseup,headComparison,proportions,checks,skin,retiredHidden:true,rollback:true,publishedAsset:true,missingFallback:true,corruptFallback:true,cosmeticsReady:actor.faceCoreCosmeticsReady};
   }finally{actor.dispose();}
  };
  globalThis.faceCoreShopPreview=async()=>{
   const {createShopTurntable}=await import('/party-lab/city-kekip-shop-preview.mjs');
   const {createGeceCityActor}=await import('/party-lab/gece-city-v79.mjs');
   const {loadGeceFaceCorePreview}=await import('/party-lab/gece-face-core-city.mjs');
   const canvas=document.createElement('canvas');canvas.width=320;canvas.height=320;
   const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=640;
   const ctx=canvas.getContext('2d'),out=sheet.getContext('2d');
   const dependencies=async(character,faceCore)=>({T,loader,loadActor:async options=>{
     if(character!=='gece'||!faceCore)throw Error('Shop variant not propagated');
     const gltf=await loader.loadAsync('/party-lab/gece/Gece_V73_Uzak.glb');
     return loadGeceFaceCorePreview({...options,actor:createGeceCityActor({THREE:T,gltf})});
   }});
   const view=await createShopTurntable({character:'gece',faceCore:true,dependencies});
   try{
    if(!view.faceCoreActive)throw Error('Shop loaded legacy character');
    for(let i=0;i<8;i++){if(!view.draw(ctx,i*Math.PI/4))throw Error('Shop turntable failed at '+i);out.drawImage(canvas,(i%4)*320,Math.floor(i/4)*320);}
    return {sheet:sheet.toDataURL('image/png').split(',')[1],angles:8,faceCoreActive:true};
   }finally{view.dispose();}
  };
  return {stats,sheet};
 });
 writeFileSync(resolve(out,'face-comparison.png'),Buffer.from(result.sheet,'base64'));writeFileSync(resolve(out,'report.json'),JSON.stringify(result.stats,null,2));console.log(JSON.stringify(result.stats));
 const glb=await page.evaluate(()=>globalThis.faceCoreExport());writeFileSync(resolve(out,'gece-face-core-3-3-2.glb'),Buffer.from(glb,'base64'));
 const body=await page.evaluate(()=>globalThis.faceCoreBodyPreview());writeFileSync(resolve(out,'body-comparison.png'),Buffer.from(body.body,'base64'));writeFileSync(resolve(out,'head-neck-comparison.png'),Buffer.from(body.close,'base64'));writeFileSync(resolve(out,'body-report.json'),JSON.stringify(body.report,null,2));console.log('Body preview: '+JSON.stringify(body.report));
 const city=await page.evaluate(()=>globalThis.faceCoreCityPreview());writeFileSync(resolve(out,'city-actor-preview.png'),Buffer.from(city.sheet,'base64'));writeFileSync(resolve(out,'city-eye-closeup.png'),Buffer.from(city.eyeCloseup,'base64'));writeFileSync(resolve(out,'gece-golge-head-comparison.png'),Buffer.from(city.headComparison,'base64'));writeFileSync(resolve(out,'city-actor-report.json'),JSON.stringify({checks:city.checks,skin:city.skin,proportions:city.proportions,retiredHidden:city.retiredHidden,rollback:city.rollback,publishedAsset:city.publishedAsset,missingFallback:city.missingFallback,corruptFallback:city.corruptFallback,cosmeticsReady:city.cosmeticsReady},null,2));console.log('City actor preview: '+city.checks.length+' direction/action checks; rollback='+city.rollback+'; publishedAsset='+city.publishedAsset+'; missingFallback='+city.missingFallback+'; corruptFallback='+city.corruptFallback);
 const shop=await page.evaluate(()=>globalThis.faceCoreShopPreview());writeFileSync(resolve(out,'shop-turntable-8-directions.png'),Buffer.from(shop.sheet,'base64'));console.log('Unified skin palette: '+JSON.stringify(city.skin));console.log('Shop preview: '+shop.angles+' angles; faceCoreActive='+shop.faceCoreActive);
}finally{await browser?.close();server.close();}

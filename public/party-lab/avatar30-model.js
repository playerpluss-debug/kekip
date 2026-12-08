// KEKIP Premium Avatar 3.0 — experimental 3D model. No legacy runtime dependencies.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createAvatarController,movementInput,advanceYaw,idlePose,walkPose,runPose,jumpPose,JUMP,WALK,RUN,seatedPose,carryPose,fishingPose,FISH,emotePose,EMOTES,createFootAnchors,applyFootAnchorIK,plantedFootSpeed,createFishingRound} from './avatar30-motion.mjs?v=28';
const stage=document.getElementById('stage'),status=document.getElementById('status');
const character=new URLSearchParams(location.search).get('character')==='gece'?'gece':'golge';const gece=character==='gece';
document.getElementById('character-name').textContent=gece?'Gece':'Gölge';
const scene=new T.Scene();scene.background=new T.Color(0x211a31);
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);
const renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;stage.appendChild(renderer.domElement);
const mat=(color,roughness=.7)=>new T.MeshStandardMaterial({color,roughness,metalness:0});
const skin=mat(0xd9a38b,.72),lip=mat(0xa96c65),ear=mat(0xc38a78),shirt=mat(0x69547e,.88),trim=mat(0x493c62,.85),pants=mat(0x37354e,.9),shoe=mat(0x686176,.65),sole=mat(0x292733),white=mat(0xfff6ed,.35),iris=mat(0xa97943,.4),pupil=mat(0x28202a,.3),brow=mat(0x49332e,.8);
const avatar=new T.Group();scene.add(avatar);const bodyBones=new T.Bone();bodyBones.name='root';avatar.add(bodyBones);const bone=(name,parent,x=0,y=0,z=0)=>{const b=new T.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);return b;};const pelvisBone=bone('pelvis',bodyBones,0,.8,0),spineBone=bone('spine',pelvisBone,0,.3,0),chestBone=bone('chest',spineBone,0,.24,0),neckBone=bone('neck',chestBone,0,.12,0),headBone=bone('head',neckBone,0,.32,0);
function mesh(geo,material,parent=avatar){const m=new T.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function oval(parent,material,x,y,z,rx,ry,rz){const m=mesh(new T.SphereGeometry(1,32,24),material,parent);m.position.set(x,y,z);m.scale.set(rx,ry,rz);return m;}
function ringMesh(rings,material,parent=avatar,segments=40){ // smooth continuous cross-section surface
 const vertices=[],indices=[];for(const [y,rx,rz,x=0,z=0] of rings){for(let j=0;j<segments;j++){const a=j/segments*Math.PI*2;vertices.push(x+rx*Math.cos(a),y,z+rz*Math.sin(a));}}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){const a=i*segments+j,b=i*segments+(j+1)%segments,c=b+segments,d=a+segments;indices.push(a,d,b,b,d,c);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();return mesh(geo,material,parent);
}
function sectionCurve(rings,material,parent=avatar){const curve=new T.CatmullRomCurve3(rings.map(r=>new T.Vector3(r[1],r[0],r[2])),false,'centripetal');const samples=[];for(let i=0;i<=40;i++){const p=curve.getPoint(i/40);samples.push([p.y,Math.max(.001,p.x),Math.max(.001,p.z)]);}return ringMesh(samples,material,parent);}
// Gölge P10: compact stylized male silhouette, sloping shoulders and a defined jaw.
// One continuous shirt surface, including both sleeves. Merge intersecting volumes
// using a smooth signed-distance field and marching tetrahedra. This removes
// the visible shoulder seams of the initial separate-mesh prototype.
function smoothMin(a,b,k){const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;}
function ellipsoid(x,y,z,cx,cy,cz,rx,ry,rz){
 const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz;
 const k0=Math.hypot(a,b,c),k1=Math.hypot(a/rx,b/ry,c/rz);
 return k1>1e-8?k0*(k0-1)/k1:-Math.min(rx,ry,rz);
}
// A tailored torso with a rounded-rectangle cross-section, not stacked spheres.
// Each row describes height, half width, depth and superellipse power.
const torsoProfile=gece?[[.845,.224,.139,2.4],[.89,.230,.151,2.5],[1.00,.174,.127,2.3],[1.12,.189,.151,2.3],[1.23,.214,.171,2.4],[1.30,.211,.143,2.3],[1.36,.176,.112,2.2],[1.41,.106,.080,2.1],[1.44,.079,.070,2]]:[[.845,.205,.130,2.5],[.89,.218,.141,2.6],[1.00,.207,.143,2.5],[1.12,.232,.155,2.6],[1.23,.264,.164,2.7],[1.30,.264,.153,2.5],[1.36,.222,.126,2.3],[1.41,.13,.094,2.1],[1.44,.096,.079,2]];
function profileAt(y){
 let i=0;while(i<torsoProfile.length-2&&y>torsoProfile[i+1][0])i++;
 const a=torsoProfile[i],b=torsoProfile[i+1],t=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1),k=t;
 // Monotone cubic Hermite interpolation avoids horizontal bands at profile knots.
 return [1,2,3].map(j=>{const prev=torsoProfile[Math.max(0,i-1)],next=torsoProfile[Math.min(torsoProfile.length-1,i+2)],d=b[0]-a[0],slope=(b[j]-a[j])/d;const tangent=(u,v)=>u*v>0?2*u*v/(u+v):0;const left=i===0?slope:tangent((a[j]-prev[j])/(a[0]-prev[0]),slope),right=i===torsoProfile.length-2?slope:tangent(slope,(next[j]-b[j])/(next[0]-b[0]));return (2*k*k*k-3*k*k+1)*a[j]+(k*k*k-2*k*k+k)*d*left+(-2*k*k*k+3*k*k)*b[j]+(k*k*k-k*k)*d*right;});
}
function shirtField(x,y,z){
 const [rx,rz,p]=profileAt(y);
 const radial=(Math.pow(Math.pow(Math.abs(x)/rx,p)+Math.pow(Math.abs(z)/rz,p),1/p)-1)*Math.min(rx,rz);
 let d=Math.max(radial, .820-y,y-1.44);
 for(const side of [-1,1]){
  const sx=side*x-(gece?.202:.252),sy=y-1.265,c=Math.cos(.27),sn=Math.sin(.27);
  const u=c*sx+sn*sy,v=-sn*sx+c*sy;
  d=smoothMin(d,ellipsoid(u,v,z,0,0,0,gece?.072:.086,.112,gece?.073:.085),.055);
  d=smoothMin(d,ellipsoid(x,y,z,side*(gece?.222:.275),1.204,0,gece?.063:.075,.082,gece?.064:.078),.036);
 }
 return d;
}
function implicitSurface(field,material){
 const step=.018,min=[-.48,.76,-.24],max=[.48,1.49,.24];
 const n=max.map((v,i)=>Math.ceil((v-min[i])/step)),dims=n.map(v=>v+1);
 const values=new Float32Array(dims[0]*dims[1]*dims[2]),idx=(x,y,z)=>(x*dims[1]+y)*dims[2]+z;
 const at=(x,y,z)=>[min[0]+x*step,min[1]+y*step,min[2]+z*step];
 for(let x=0;x<=n[0];x++)for(let y=0;y<=n[1];y++)for(let z=0;z<=n[2];z++)values[idx(x,y,z)]=field(...at(x,y,z));
 const offsets=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
 const tetra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]],out=[],norm=[];
 const gradient=p=>{const e=.001;return new T.Vector3(field(p[0]+e,p[1],p[2])-field(p[0]-e,p[1],p[2]),field(p[0],p[1]+e,p[2])-field(p[0],p[1]-e,p[2]),field(p[0],p[1],p[2]+e)-field(p[0],p[1],p[2]-e)).normalize();};
 function tri(a,b,c){const na=gradient(a),nb=gradient(b),nc=gradient(c);const cross=new T.Vector3(...b).sub(new T.Vector3(...a)).cross(new T.Vector3(...c).sub(new T.Vector3(...a)));if(cross.dot(na)<0){[b,c]=[c,b];out.push(...a,...b,...c);norm.push(...na.toArray(),...nc.toArray(),...nb.toArray());}else{out.push(...a,...b,...c);norm.push(...na.toArray(),...nb.toArray(),...nc.toArray());}}
 for(let x=0;x<n[0];x++)for(let y=0;y<n[1];y++)for(let z=0;z<n[2];z++){
  const v=offsets.map(o=>values[idx(x+o[0],y+o[1],z+o[2])]);if(v.every(a=>a>=0)||v.every(a=>a<0))continue;
  const p=offsets.map(o=>at(x+o[0],y+o[1],z+o[2]));
  const edge=(a,b)=>{const t=v[a]/(v[a]-v[b]);return p[a].map((u,i)=>u+(p[b][i]-u)*t);};
  for(const ids of tetra){const inside=ids.filter(i=>v[i]<0),outside=ids.filter(i=>v[i]>=0);if(inside.length===1)tri(...outside.map(b=>edge(inside[0],b)));else if(inside.length===3)tri(...inside.map(a=>edge(a,outside[0])));else if(inside.length===2){const [a,b]=inside,[c,d]=outside;const ac=edge(a,c),ad=edge(a,d),bc=edge(b,c),bd=edge(b,d);tri(ac,ad,bd);tri(ac,bd,bc);}}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(out,3));geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));return mesh(geo,material);
}
const torso=implicitSurface(shirtField,shirt);
// A shallow curved ribbed neckline follows the chest instead of a floating sphere.
const collar=sectionCurve(([[1.405,.102,.081],[1.412,.112,.091],[1.430,.110,.090],[1.441,.098,.080]]).map(([y,x,z])=>[y,x*(gece?.84:1),z*(gece?.88:1)]),trim);

sectionCurve([[1.36,.001,.001],[1.40,.092,.077],[1.46,.091,.081],[1.56,.088,.080],[1.60,.001,.001]].map(([y,x,z])=>[y,x*(gece?.83:1),z*(gece?.88:1)]),skin);
sectionCurve(gece?[[.68,.001,.001],[.72,.218,.145],[.80,.248,.166],[.88,.239,.160],[.92,.221,.145],[.94,.001,.001]]:[[.68,.001,.001],[.72,.206,.138],[.80,.233,.153],[.88,.226,.149],[.92,.216,.144],[.94,.001,.001]],pants);
const head=new T.Group();headBone.add(head);
sectionCurve(gece?[[-.25,.001,.001],[-.235,.079,.086],[-.195,.153,.139],[-.12,.209,.182],[-.045,.239,.204],[.055,.254,.215],[.17,.232,.201],[.26,.151,.144],[.30,.001,.001]]:[[-.25,.001,.001],[-.235,.120,.106],[-.195,.185,.154],[-.12,.218,.188],[-.045,.244,.205],[.055,.257,.215],[.17,.235,.201],[.26,.153,.144],[.30,.001,.001]],skin,head);
for(const s of [-1,1]){
 oval(head,skin,s*.246,-.018,-.008,.039,.066,.043);oval(head,ear,s*.269,-.018,.020,.014,.041,.012);
 const eye=new T.Group();eye.position.set(s*(gece?.102:.096),gece?.037:.030,.199);eye.rotation.y=s*.29;head.add(eye);
 oval(eye,white,0,0,0,gece?.063:.060,gece?.039:.033,.019);oval(eye,iris,0,0,.015,.027,.027,.010);oval(eye,pupil,0,0,.022,.013,.017,.005);oval(eye,white,-.010,.010,.027,.007,.007,.003);
 oval(eye,brow,0,.054,-.006,gece?.055:.061,gece?.008:.013,.012).rotation.z=gece?s*.045:-s*.12;
 // Upper eyelid has a subdued warm tone, distinct from the eyebrow.
 oval(eye,ear,0,.026,.007,.057,.006,.012).rotation.z=-s*.04;
}
oval(head,skin,0,-.044,.207,gece?.021:.026,gece?.045:.057,.024);oval(head,skin,0,-.078,gece?.220:.225,gece?.026:.032,.022,.022);
for(const side of [-1,1])oval(head,ear,side*.019,-.089,.239,.010,.004,.006);
oval(head,lip,0,-.140,.187,gece?.041:.046,gece?.008:.006,.008);
for(const side of [-1,1])oval(head,lip,side*.044,-.138,.183,.005,.005,.005);
oval(head,skin,0,-.155,.180,.042,.009,.012);
// Individual articulated limb nodes, ready for future deformation and animation.
const joints={},continuous=[];
for(const s of [-1,1]){
 const side=s===1?'right':'left';const shoulder=bone(side+'_shoulder',chestBone,s*(gece?.202:.248),-.025,0);shoulder.rotation.z=s*.14;
 // Sleeve is now part of the continuous torso surface; arm begins inside it.
 const armSurface=sectionCurve([[-.61,.001,.001],[-.59,.046,.043],[-.53,.057,.051],[-.43,.073,.066],[-.34,.068,.063],[-.29,.071,.066],[-.22,.083,.077],[-.11,.078,.071],[-.07,.001,.001]].map(([y,x,z])=>[y,x*(gece?.82:1),z*(gece?.86:1)]),skin,shoulder);
 const elbow=bone(side+'_elbow',shoulder,0,-.32,0);
 continuous.push({surface:armSurface,upper:shoulder,lower:elbow,hinge:-.32,width:.16});
 const hand=bone(side+'_hand',elbow,0,-.28,0);oval(hand,skin,0,-.027,0,.046,.038,.031);
 for(let i=0;i<4;i++){
  const finger=bone(side+'_finger_'+i,hand,(i-1.5)*.021,-.054,0);
  const length=[.044,.052,.049,.038][i];
  oval(finger,skin,0,-length*.25,0,.010,length*.30,.012);
  const tip=bone(side+'_finger_tip_'+i,finger,0,-length*.52,0);
  oval(tip,skin,0,-length*.22,0,.009,length*.28,.010);
 }
 const thumb=bone(side+'_thumb',hand,-s*.039,-.024,.020);thumb.rotation.z=-s*.24;
 oval(thumb,skin,0,-.020,0,.015,.025,.016);
 for(let f=0;f<4;f++){const x=(f-1.5)*.021;oval(hand,skin,x,-.077+Math.abs(f-1.5)*.004,.004,.013,.040-Math.abs(f-1.5)*.005,.018);}
 const hip=bone(side+'_hip',pelvisBone,s*(gece?.135:.125),0,0);
 const legSurface=sectionCurve([[-.70,.001,.001],[-.68,.065,.062],[-.60,.072,.071],[-.49,.083,.082],[-.37,.082,.080],[-.31,.088,.086],[-.23,.101,.099],[-.08,.119,.12],[.045,.11,.11],[.06,.001,.001]].map(([y,x,z])=>[y,x*(gece?(y>-.2?1.04:.91):1),z*(gece?.96:1)]),pants,hip);
 const knee=bone(side+'_knee',hip,0,-.35,0);
 continuous.push({surface:legSurface,upper:hip,lower:knee,hinge:-.35,width:.18});
 const foot=bone(side+'_foot',knee,0,-.345,.035);
 oval(foot,sole,0,-.075,.038,.092,.024,.153);oval(foot,shoe,0,-.044,.043,.087,.055,.144);
 oval(foot,shoe,0,-.008,-.025,.071,.057,.072);
 for(let n=0;n<3;n++)oval(foot,white,0,.005-n*.006,.036+n*.027,.043,.007,.008);
 joints[s===1?'right':'left']={shoulder,elbow,hip,knee,foot};
}
// Bind all body surfaces to a shared skeleton. Assign normalized weights using
// rest-space distances to joint segments; shoulder blend preserves connected fabric.
avatar.updateMatrixWorld(true);
const bones=[];bodyBones.traverse(o=>{if(o.isBone)bones.push(o);});
const skeleton=new T.Skeleton(bones);
const boneIndex=new Map(bones.map((b,i)=>[b,i]));
const worldPoint=(b)=>b.getWorldPosition(new T.Vector3());
const blend=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
function bindSurface(source,weightFor){
 const geometry=source.geometry.clone();source.updateMatrixWorld(true);
 const transform=new T.Matrix4().copy(avatar.matrixWorld).invert().multiply(source.matrixWorld);
 geometry.applyMatrix4(transform);
 const pos=geometry.getAttribute('position'),indices=[],weights=[];
 for(let i=0;i<pos.count;i++){
  const p=new T.Vector3().fromBufferAttribute(pos,i);
  const raw=weightFor(p).filter(([b,w])=>b&&w>1e-7).sort((a,b)=>b[1]-a[1]).slice(0,4);
  const sum=raw.reduce((v,e)=>v+e[1],0)||1;
  for(let j=0;j<4;j++){indices.push(raw[j]?boneIndex.get(raw[j][0]):0);weights.push(raw[j]?raw[j][1]/sum:0);}
 }
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 const result=new T.SkinnedMesh(geometry,source.material);result.castShadow=true;result.receiveShadow=true;result.frustumCulled=false;
 avatar.add(result);result.updateMatrixWorld(true);result.bind(skeleton);source.removeFromParent();return result;
}
bindSurface(collar,()=>[[chestBone,1]]);
const skinnedTorso=bindSurface(torso,p=>{
 const side=p.x<0?'left':'right',arm=joints[side].shoulder;
 const armWeight=blend(gece?.145:.18,gece?.285:.335,Math.abs(p.x))*blend(1.02,1.19,p.y)*(1-blend(1.34,1.46,p.y));
 const chestWeight=blend(1.04,1.27,p.y),spineWeight=blend(.84,1.04,p.y);
 return [[arm,armWeight],[chestBone,(1-armWeight)*chestWeight],[spineBone,(1-armWeight)*(1-chestWeight)*spineWeight],[pelvisBone,(1-armWeight)*(1-chestWeight)*(1-spineWeight)]];
});
// Each limb is a continuous mesh, with a smooth two-bone transition at the hinge.
for(const {surface,upper,lower,hinge,width} of continuous){
 const inverse=new T.Matrix4().copy(upper.matrixWorld).invert().multiply(avatar.matrixWorld);
 bindSurface(surface,p=>{
  const y=p.clone().applyMatrix4(inverse).y;
  const lowerWeight=1-blend(hinge-width/2,hinge+width/2,y);
  return [[upper,1-lowerWeight],[lower,lowerWeight]];
 });
}
// Rigid accessories and facial surfaces follow their attachment bone.
const rigid=[];avatar.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o!==torso)rigid.push(o);});
for(const m of rigid){
 let b=m.parent;while(b&&!b.isBone)b=b.parent;
 if(!b){m.geometry.computeBoundingBox();const mid=(m.geometry.boundingBox.min.y+m.geometry.boundingBox.max.y)/2;b=mid>1.35?neckBone:pelvisBone;}
 bindSurface(m,()=>[[b,1]]);
}
const rig=Object.freeze({character,bones,skeleton,joints,root:bodyBones,pelvis:pelvisBone,spine:spineBone,chest:chestBone,neck:neckBone,head:headBone});
// Independent pose inspection, no city runtime changes.
const rest=bones.map(b=>b.quaternion.clone()),restRoot=bodyBones.position.clone();
const controller=createAvatarController(),motion=controller.motion;const fishingRound=createFishingRound(motion);let playing=false;
const footAnchors=createFootAnchors(),halfHip=gece?.135:.125;
const contactRoot={x:0,z:0};let footLockEnabled=true,lastFootError=0;
function resetFootLock(){footAnchors.reset();contactRoot.x=contactRoot.z=0;lastFootError=0;}
function previewFootLock(pose,dt,yaw,speed){
 if(!footLockEnabled||!pose.contacts||(motion.mode!=='walk'&&motion.mode!=='run')||(motion.action&&motion.action!=='carry')){resetFootLock();return pose;}
 contactRoot.x+=Math.sin(yaw)*speed*dt;contactRoot.z+=Math.cos(yaw)*speed*dt;
 const targets=footAnchors.update(pose,contactRoot,yaw,1,halfHip);
 lastFootError=Math.max(targets.left?.error??0,targets.right?.error??0);
 return applyFootAnchorIK(pose,targets,{halfHip});
}
const euler=new T.Euler(0,0,0,'XYZ'),deltaQ=new T.Quaternion(),rootOffset=new T.Vector3();
const curlAxis=new T.Vector3(1,0,0),curlQ=new T.Quaternion();
const fingerEntries=[],motionEntries=[];
bones.forEach((b,i)=>{
 const factor=b.name.includes('_finger_')?(b.name.includes('_tip_')?1.05:.85):b.name.endsWith('_thumb')?.45:0;
 (factor?fingerEntries:motionEntries).push({bone:b,rest:rest[i],factor});
});
const zeroAngles=Object.freeze([0,0,0]);
function applyMotion(pose){
 for(const entry of motionEntries){const a=pose.joints[entry.bone.name]||zeroAngles;euler.set(a[0],a[1],a[2]);deltaQ.setFromEuler(euler);entry.bone.quaternion.copy(entry.rest).multiply(deltaQ);}
 bodyBones.position.copy(restRoot).add(rootOffset.fromArray(pose.root));
 if(pose.handContact>0)alignClap(pose.handContact);
 if(pose.phase==='carry')alignCarry();
 applyGripFingers(pose);
}
function applyGripFingers(pose){
 const grip=Math.min(1,Math.max(0,pose.grip??0));
 for(const entry of fingerEntries)entry.bone.quaternion.copy(entry.rest).multiply(curlQ.setFromAxisAngle(curlAxis,-grip*entry.factor));
}
function alignClap(weight){alignHands(weight,side=>chestBone.localToWorld(new T.Vector3(side==='left'?-.045:.045,-.20,.37)));}
// Grip profiles define object-local wrist targets and palm facing directions.
const GRIP_PROFILES=Object.freeze({box:Object.freeze({left:Object.freeze([-.195,-.055,.035]),right:Object.freeze([.195,-.055,.035])})});
function gripTarget(side){return previewEquipment.localToWorld(new T.Vector3(...GRIP_PROFILES.box[side]));}
function orientCarryWrists(){
 avatar.updateMatrixWorld(true);
 for(const side of ['left','right']){
  const hand=bones.find(b=>b.name===side+'_hand');
  const desired=new T.Quaternion().setFromEuler(new T.Euler(0,side==='left'?Math.PI/2:-Math.PI/2,0));
  const world=previewEquipment.getWorldQuaternion(new T.Quaternion()).multiply(desired);
  const local=hand.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(world);
  const angle=hand.quaternion.angleTo(local);
  hand.quaternion.slerp(local,Math.min(1,.45/Math.max(angle,1e-8)));
 }
 avatar.updateMatrixWorld(true);
}
function alignCarry(){
 if(previewEquipment?.name!=='preview-carry')return;
 alignHands(1,gripTarget);orientCarryWrists();
}
function measureCarryGrip(){
 if(previewEquipment?.name!=='preview-carry')return null;
 avatar.updateMatrixWorld(true);
 return Object.fromEntries(['left','right'].map(side=>{
  const target=gripTarget(side);
  const hand=bones.find(b=>b.name===side+'_hand');
  return [side,hand.getWorldPosition(new T.Vector3()).distanceTo(target)];
 }));
}
function alignHands(weight,targetForSide){
 avatar.updateMatrixWorld(true);
 const w=Math.min(1,Math.max(0,weight));
 for(const side of ['left','right']){
  const j=joints[side],hand=bones.find(b=>b.name===side+'_hand');
  const target=targetForSide(side);
  const originals=[j.shoulder.quaternion.clone(),j.elbow.quaternion.clone()];
  for(let i=0;i<5;i++)for(const b of [j.elbow,j.shoulder]){
   const pivot=b.getWorldPosition(new T.Vector3()),from=hand.getWorldPosition(new T.Vector3()).sub(pivot),to=target.clone().sub(pivot);
   if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)continue;
   const q=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());
   const parent=b.parent.getWorldQuaternion(new T.Quaternion());
   b.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent));
   b.updateMatrixWorld(true);
  }
  [j.shoulder,j.elbow].forEach((b,i)=>{const solved=b.quaternion.clone(),angle=originals[i].angleTo(solved);b.quaternion.copy(originals[i]).slerp(solved,w*Math.min(1,.65/Math.max(angle,1e-8)));});
  avatar.updateMatrixWorld(true);
 }
}
function play(mode){if(!playing)controller.resetMovement(yaw);playing=true;const moving=mode==='walk'||mode==='run';controller.move(moving?Math.sin(targetYaw):0,moving?Math.cos(targetYaw):0,mode==='run');}
function playIdle(){play('idle');}
function pauseMotion(){resetFootLock();controller.resetMovement(yaw);playing=false;bodyBones.position.copy(restRoot);}
function previewPose(name='neutral'){
 pauseMotion();
 bones.forEach((b,i)=>b.quaternion.copy(rest[i]));
 if(name==='bend'||name==='stride'){
  for(const [side,j] of Object.entries(joints)){
   const sign=side==='left'?1:-1;
   j.shoulder.rotateX(name==='bend'?-.35:sign*.40);
   j.elbow.rotateX(-.85);
   j.hip.rotateX(name==='bend'?-.30:sign*.34);
   j.knee.rotateX(name==='bend'?.65:(sign>0?.60:.16));
   j.foot.rotateX(-.18);
  }
 }
 avatar.updateMatrixWorld(true);
}
function jump(){if(!playing)play('idle');return motion.jump();}
function sit(){if(!playing)play('idle');return motion.sit();}
function stand(){return motion.stand();}
const handSockets={};
for(const side of ['left','right']){
 const bone=bones.find(b=>b.name===side+'_hand');
 const socket=new T.Group();socket.name=side+'-equipment';socket.position.set(0,-.055,0);bone.add(socket);handSockets[side]=socket;
}
function attachEquipment(side,object){if(!handSockets[side]||!object?.isObject3D)return false;handSockets[side].clear();handSockets[side].add(object);return true;}
function clearEquipment(){clearPreviewEquipment();Object.values(handSockets).forEach(x=>x.clear());}
// Original lightweight lab props; no store assets or paid dependencies.
let fishingRipples=[],splash=null;
let previewEquipment=null,fishingLine=null,fishingFloat=null,fishingReel=null,fishingClock=0,lastFishingPhase=null,castReach=.35,reelStart=1.7;
function clearPreviewEquipment(){
 for(const effect of [...fishingRipples,...(splash?[splash]:[])]){effect.removeFromParent();effect.geometry.dispose();effect.material.dispose();}
 fishingRipples=[];splash=null;
 if(fishingLine){fishingLine.removeFromParent();fishingLine.geometry.dispose();fishingLine.material.dispose();fishingLine=null;}
 if(fishingFloat){fishingFloat.removeFromParent();fishingFloat.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});fishingFloat=null;}
 fishingReel=null;fishingClock=0;lastFishingPhase=null;castReach=.35;reelStart=1.7;
 if(!previewEquipment)return;
 previewEquipment.removeFromParent();
 previewEquipment.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
 previewEquipment=null;
}
function showPreviewEquipment(kind){
 clearPreviewEquipment();
 if(kind!=='carry'&&kind!=='cast')return;
 const group=new T.Group();group.name='preview-'+kind;
 const part=(geometry,color,x,y,z)=>{const m=new T.Mesh(geometry,mat(color));m.position.set(x,y,z);m.castShadow=true;group.add(m);return m;};
 if(kind==='cast'){
  part(new T.CylinderGeometry(.009,.019,.84,10),0x92754d,0,-.39,0);
  part(new T.CylinderGeometry(.024,.024,.16,12),0x3d334a,0,0,0);
  fishingReel=part(new T.TorusGeometry(.045,.009,8,18),0xc3a36a,.035,-.12,0);
  const handle=new T.Mesh(new T.BoxGeometry(.012,.065,.014),mat(0x453b49));handle.position.x=.035;fishingReel.add(handle);
  handSockets.right.add(group);group.rotation.x=-Math.PI/2;
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(25*3),3).setUsage(T.DynamicDrawUsage));
  fishingLine=new T.Line(geometry,new T.LineBasicMaterial({color:0xd7d9e4,transparent:true,opacity:.8}));fishingLine.name='preview-fishing-line';fishingLine.frustumCulled=false;scene.add(fishingLine);
  fishingFloat=new T.Group();fishingFloat.name='preview-fishing-float';
  for(const [color,y] of [[0xf5e9db,0],[0xf15c66,.035]]){const m=new T.Mesh(new T.SphereGeometry(.035,12,8),mat(color));m.scale.y=.65;m.position.y=y;fishingFloat.add(m);}scene.add(fishingFloat);
  for(let i=0;i<3;i++){const ring=new T.Mesh(new T.RingGeometry(.86,1,48),new T.MeshBasicMaterial({color:0xb8dfff,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);fishingRipples.push(ring);}
  splash=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(12*3),3).setUsage(T.DynamicDrawUsage)),new T.PointsMaterial({color:0xd6efff,size:.022,transparent:true,opacity:0,depthWrite:false}));splash.visible=false;splash.frustumCulled=false;scene.add(splash);
 }else{
  part(new T.BoxGeometry(.32,.22,.24),0x98704d,0,0,0);
  part(new T.BoxGeometry(.34,.035,.26),0xbc956a,0,.12,0);
  group.position.set(0,-.23,.36);chestBone.add(group);
 }
 previewEquipment=group;
}
function activity(kind){if(!playing)play('idle');const accepted=motion.startActivity(kind);if(accepted)showPreviewEquipment(kind);return accepted;}
function syncPreviewEquipment(dt){
 if(previewEquipment&&!['carry','cast','wait','reel','bite','catch'].includes(motion.activity))clearPreviewEquipment();
 if(!fishingLine||!previewEquipment)return;
 const phase=motion.activity;if(phase!==lastFishingPhase){if(phase==='reel'||phase==='catch')reelStart=castReach;fishingClock=0;lastFishingPhase=phase;}fishingClock+=dt;
 const u=phase==='cast'?Math.min(1,fishingClock/FISH.cast):['reel','catch'].includes(phase)?Math.min(1,fishingClock/FISH[phase]):1;
 if(phase==='cast')castReach=.35+1.35*u;else if(phase==='reel'||phase==='catch')castReach=reelStart+(.35-reelStart)*u;
 const reach=castReach;
 if(fishingReel&&['reel','catch'].includes(phase))fishingReel.rotation.z+=dt*12;
 const tip=previewEquipment.localToWorld(new T.Vector3(0,-.81,0));
 const end=avatar.localToWorld(new T.Vector3(.35,.035,reach));
 end.y+=phase==='wait'?.012*Math.sin(fishingClock*4):phase==='bite'?-.07*Math.sin(Math.PI*Math.min(1,fishingClock/FISH.bite))**2:0;
 if(fishingFloat)fishingFloat.position.copy(end);
 const active=phase==='wait'||phase==='bite';
 fishingRipples.forEach((ring,i)=>{const p=(fishingClock*.7+i/3)%1;ring.visible=active;ring.position.set(end.x,.009+i*.001,end.z);ring.scale.setScalar(.04+p*(phase==='bite'?.30:.16));ring.material.opacity=active?(1-p)*(phase==='bite'?.65:.25):0;});
 if(splash){const v=Math.min(1,fishingClock/FISH.bite);splash.visible=phase==='bite';splash.material.opacity=1-v;const a=splash.geometry.attributes.position;for(let i=0;i<a.count;i++){const angle=i/a.count*Math.PI*2,r=.025+.18*v;a.setXYZ(i,end.x+Math.cos(angle)*r,.035+.15*Math.sin(Math.PI*v)*(1-i%3*.15),end.z+Math.sin(angle)*r);}a.needsUpdate=true;}
 const a=fishingLine.geometry.attributes.position;
 for(let i=0;i<a.count;i++){const t=i/(a.count-1),sag=.14*4*t*(1-t);a.setXYZ(i,tip.x+(end.x-tip.x)*t,Math.max(.025,tip.y+(end.y-tip.y)*t-sag),tip.z+(end.z-tip.z)*t);}
 a.needsUpdate=true;
}

// Deterministic offline geometry audit. All sampled vertices use actual GPU skinning
// transforms via Three.js CPU equivalent; no per-frame audit overhead in production.
function auditDeformation(){
 const saved=bones.map(b=>b.quaternion.clone()),savedRoot=bodyBones.position.clone(),savedYaw=avatar.rotation.y;
 const surfaces=[];avatar.traverse(o=>{if(o.isSkinnedMesh)surfaces.push(o);});
 avatar.rotation.y=0;avatar.updateMatrixWorld(true);
 const headSurfaces=surfaces.filter(m=>{const w=m.geometry.getAttribute('skinIndex');return w&&w.getX(0)===boneIndex.get(headBone);});
 const v=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3();
 function measure(){
  avatar.updateMatrixWorld(true);skeleton.update();
  let finite=true,maxScaleError=0,maxHeadError=0,maxWeightError=0,maxEdgeRatio=0;
  const headMatrix=new T.Matrix4().copy(headBone.matrixWorld).invert();
  for(const b of bones)maxScaleError=Math.max(maxScaleError,Math.abs(b.scale.x-1),Math.abs(b.scale.y-1),Math.abs(b.scale.z-1));
  for(const m of surfaces){
   const positions=m.geometry.getAttribute('position'),weights=m.geometry.getAttribute('skinWeight'),ids=m.geometry.getAttribute('skinIndex');
   const stride=Math.max(1,Math.floor(positions.count/120));
   for(let i=0;i<positions.count;i+=stride){
    const sum=weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i);
    maxWeightError=Math.max(maxWeightError,Math.abs(sum-1));
    if([ids.getX(i),ids.getY(i),ids.getZ(i),ids.getW(i)].some(k=>k>=bones.length))finite=false;
    m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);finite=finite&&v.toArray().every(Number.isFinite);
   }
   // Compare consecutive vertices of each connected triangle, not arbitrary distant parts.
   const idx=m.geometry.index, count=idx?idx.count:positions.count;
   for(let i=0;i+2<count;i+=Math.max(3,Math.floor(count/90/3)*3)){
    const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1;
    p.fromBufferAttribute(positions,a);q.fromBufferAttribute(positions,b);
    const d=p.distanceTo(q);if(d<.002)continue;
    m.getVertexPosition(a,p);m.getVertexPosition(b,q);maxEdgeRatio=Math.max(maxEdgeRatio,p.distanceTo(q)/d);
   }
  }
  // Rigid head vertices must preserve distances, independent of head yaw/pitch.
  for(const m of headSurfaces){
   const pos=m.geometry.getAttribute('position'),a=0,b=Math.floor(pos.count/2);
   p.fromBufferAttribute(pos,a);q.fromBufferAttribute(pos,b);const d=p.distanceTo(q);
   m.getVertexPosition(a,p).applyMatrix4(m.matrixWorld).applyMatrix4(headMatrix);
   m.getVertexPosition(b,q).applyMatrix4(m.matrixWorld).applyMatrix4(headMatrix);
   maxHeadError=Math.max(maxHeadError,Math.abs(d-p.distanceTo(q)));
  }
  return {finite,maxScaleError,maxHeadError,maxWeightError,maxEdgeRatio};
 }
 const results={};
 try{
  for(const [name,fn,duration] of [['idle',idlePose,7.4],['walk',walkPose,WALK.cycle],['run',runPose,RUN.cycle],['jump',t=>jumpPose(t,'run'),JUMP.duration],['seated',seatedPose,4.2],['carry',carryPose,4.2],['cast',t=>fishingPose(t,'cast'),FISH.cast],['reel',t=>fishingPose(t,'reel'),FISH.reel],...Object.keys(EMOTES).map(k=>[k,t=>emotePose(t,k),EMOTES[k]])]){
   const result={samples:25,finite:true,maxScaleError:0,maxHeadError:0,maxWeightError:0,maxEdgeRatio:0};
   for(let i=0;i<25;i++){applyMotion(fn(duration*i/24));const r=measure();result.finite=result.finite&&r.finite;for(const k of ['maxScaleError','maxHeadError','maxWeightError','maxEdgeRatio'])result[k]=Math.max(result[k],r[k]);}
   results[name]=result;
  }
 }finally{bones.forEach((b,i)=>b.quaternion.copy(saved[i]));bodyBones.position.copy(savedRoot);avatar.rotation.y=savedYaw;avatar.updateMatrixWorld(true);skeleton.update();}
 return {surfaces:surfaces.length,headSurfaces:headSurfaces.length,results};
}
window.KEKIPAvatar30=Object.freeze({...rig,previewPose,motion,controller,play,playIdle,pauseMotion,jump,sit,stand,activity,fishingRound,startFishingRound,bite:motion.bite,handSockets,attachEquipment,clearEquipment,auditDeformation,measureCarryGrip,inspectFishingEffects(){return {rings:fishingRipples.length,visibleRings:fishingRipples.filter(r=>r.visible).length,splash:!!splash,splashVisible:!!splash?.visible};},inspectFishingLine(){return fishingLine?{points:fishingLine.geometry.attributes.position.count,finite:fishingLine.geometry.attributes.position.array.every(Number.isFinite)}:null;},gripProfiles:GRIP_PROFILES,setFootLock(enabled){footLockEnabled=!!enabled;resetFootLock();},get footLockError(){return lastFootError;}});
document.getElementById('jump').onclick=jump;
document.getElementById('sit').onclick=sit;document.getElementById('stand').onclick=stand;
document.querySelectorAll('[data-emote]').forEach(b=>b.onclick=()=>activity(b.dataset.emote));
document.getElementById('fish').onclick=()=>activity('cast');
const roundButton=document.getElementById('fish-round'),strikeButton=document.getElementById('fish-strike'),roundStatus=document.getElementById('fish-round-status');
function startFishingRound(){if(!['idle','done'].includes(fishingRound.state))return false;if(fishingRound.state==='done')fishingRound.reset();if(!playing)play('idle');if(!fishingRound.start())return false;showPreviewEquipment('cast');return true;}
if(roundButton)roundButton.onclick=startFishingRound;
if(strikeButton)strikeButton.onclick=()=>fishingRound.strike();
const roundLabels={idle:'Deneme hazır',casting:'Olta atılıyor…',waiting:'Balığı bekle…',bite:'ŞİMDİ ÇEK!',retrieving:'Balık çekiliyor…'};
function updateFishingRound(dt){const state=fishingRound.update(dt);if(roundStatus){const label=state==='done'?({caught:'Balık yakalandı!',missed:'Balık kaçtı.',cancelled:'İptal edildi.'}[fishingRound.result]??'Bitti'):roundLabels[state];if(roundStatus.textContent!==label)roundStatus.textContent=label;}if(strikeButton)strikeButton.disabled=state!=='bite';if(roundButton)roundButton.disabled=!['idle','done'].includes(state);}
document.getElementById('reel').onclick=()=>motion.reel();document.getElementById('carry').onclick=()=>activity('carry');document.getElementById('stop-activity').onclick=()=>{motion.stopActivity();clearEquipment();};
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!['INPUT','BUTTON','TEXTAREA'].includes(document.activeElement?.tagName)){e.preventDefault();jump();}});
document.querySelectorAll('[data-motion]').forEach(b=>b.onclick=()=>{play(b.dataset.motion);document.querySelectorAll('[data-pose],[data-motion]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});
document.querySelectorAll('[data-pose]').forEach(b=>b.onclick=()=>{previewPose(b.dataset.pose);document.querySelectorAll('[data-motion]').forEach(x=>x.setAttribute('aria-pressed','false'));document.querySelectorAll('[data-pose]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});
const ground=mesh(new T.CircleGeometry(1.25,96),mat(0x463957),scene);ground.rotation.x=-Math.PI/2;ground.position.y=-.002;ground.castShadow=false;
scene.add(new T.HemisphereLight(0xfff1ee,0x6c537d,2.0));
const key=new T.DirectionalLight(0xffe1c7,3.3);key.position.set(3,5,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-2;key.shadow.camera.right=2;key.shadow.camera.top=3;key.shadow.camera.bottom=-2;key.shadow.normalBias=.015;scene.add(key);
const rim=new T.DirectionalLight(0xbca5ff,2.1);rim.position.set(-3,3,-3);scene.add(rim);
let yaw=0,targetYaw=0,zoom=3.6,spin=false,drag=null;
const held=new Set(),touches=new Map();let driven=false;
const keys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
function drive(){const all=new Set([...held,...touches.values()]);const has=(...codes)=>codes.some(c=>all.has(c));const x=Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft')),z=Number(has('KeyS','ArrowDown'))-Number(has('KeyW','ArrowUp'));const input=movementInput(x,z,has('ShiftLeft','ShiftRight'),targetYaw);if(input.speed){if(motion.seated)motion.stand();driven=true;spin=false;targetYaw=input.yaw;play(input.mode);}else if(driven){driven=false;play('idle');}}
window.addEventListener('keydown',e=>{if(!keys.has(e.code)||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;e.preventDefault();held.add(e.code);drive();});
window.addEventListener('keyup',e=>{if(keys.has(e.code)){held.delete(e.code);drive();}});
window.addEventListener('blur',()=>{held.clear();touches.clear();drive();});
document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.key);drive();};const release=e=>{touches.delete(e.pointerId);drive();};b.onpointerup=b.onpointercancel=b.onlostpointercapture=release;});
function resize(){const w=stage.clientWidth,h=stage.clientHeight,a=w/Math.max(h,1);camera.left=-zoom*a/2;camera.right=zoom*a/2;camera.top=zoom/2;camera.bottom=-zoom/2;camera.position.set(0,2.2,6);camera.lookAt(0,1.05,0);camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(stage);resize();
const names=['Ön','Sağ ön','Sağ','Sağ arka','Arka','Sol arka','Sol','Sol ön'];names.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{spin=false;targetYaw=i*Math.PI/4;document.querySelectorAll('#views button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));};b.setAttribute('aria-pressed',String(i===0));document.getElementById('views').append(b);});
document.getElementById('zoom').oninput=e=>{zoom=Number(e.target.value);resize();};document.getElementById('spin').onclick=()=>{spin=!spin;};
renderer.domElement.onpointerdown=e=>{drag=e.clientX;spin=false;renderer.domElement.setPointerCapture(e.pointerId);};renderer.domElement.onpointermove=e=>{if(drag!==null){targetYaw+=(e.clientX-drag)*.012;drag=e.clientX;}};renderer.domElement.onpointerup=renderer.domElement.onpointercancel=()=>{drag=null;};
let lastTime=null;renderer.setAnimationLoop(ms=>{const dt=lastTime===null?0:Math.min(.1,Math.max(0,(ms-lastTime)/1000));lastTime=ms;if(spin)targetYaw+=dt*.48;if(playing){controller.face(targetYaw);const frame=controller.update(dt);yaw=frame.yaw;avatar.rotation.y=yaw;applyMotion(previewFootLock(frame.pose,dt,yaw,frame.modelGroundSpeed));}else{yaw=advanceYaw(yaw,targetYaw,dt);avatar.rotation.y=yaw;}updateFishingRound(dt);syncPreviewEquipment(dt);renderer.render(scene,camera);});
status.textContent='P46 — hızlanma ve vücut dengesi önizlemesi.';

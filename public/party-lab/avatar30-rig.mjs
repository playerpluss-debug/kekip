// Reusable Avatar 30 geometry and skeleton; no DOM or renderer ownership.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createGolgeHeadEye} from './avatar30-golge-head-v1.mjs';
export function createAvatar30Rig(character='golge',{golgeHeadV1=false,golgeMotionV1=false}={}){
character=character==='gece'?'gece':'golge';const gece=character==='gece',headV1=!gece&&golgeHeadV1===true;
const mat=(color,roughness=.7)=>new T.MeshStandardMaterial({color,roughness,metalness:0});
// City palette: soft skin sheen, matte woven fabrics and restrained leather highlights.
const physical=(color,roughness,options={})=>new T.MeshPhysicalMaterial({color,roughness,metalness:0,...options});
// P96: warm diffuse skin, restrained specular response and subtle sculpt tint.
// Per-vertex colour on the head keeps blush integrated without floating decals.
const skinTone=gece?0xe3b5a2:0xdcb09a;
// P111: soft dielectric skin response, with a subtle warm grazing-light lobe.
const skin=physical(skinTone,.76,{specularIntensity:.26,ior:1.38,sheen:.16,sheenColor:0xffc8b2,sheenRoughness:.92});
const faceSkin=skin.clone();faceSkin.vertexColors=true;
// Golge V2: the accepted Gece skin response softly balances directional
// shadows with baked diffuse colour. Apply to the head only.
if(headV1){faceSkin.roughness=.94;faceSkin.specularIntensity=.19;faceSkin.sheen=.06;faceSkin.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=mix(diffuseColor.rgb,outgoingLight*0.80,0.78);\n#include <opaque_fragment>');};faceSkin.customProgramCacheKey=()=> 'golge-v4-head-skin';}
const lip=physical(gece?0xa86970:0xa66e68,.79,{specularIntensity:.21}),ear=physical(gece?0xca968b:0xc69281,.83,{specularIntensity:.18,ior:1.38});
const shirt=physical(gece?0xb19bd5:0x82719d,.87,{sheen:gece?.28:.48,sheenColor:0xc4b1e1,sheenRoughness:.90,specularIntensity:gece?.19:.25});
const trim=physical(gece?0x66547e:0x493c62,.93,{sheen:.4,sheenColor:0xa998c4,specularIntensity:.2});
const pants=physical(gece?0x504760:0x403b54,.89,{sheen:gece?.18:.28,sheenColor:0x8b81ad,specularIntensity:.20});
const shoe=physical(gece?0xb6a5cf:0x9286ad,.74,{specularIntensity:.38,clearcoat:.08,clearcoatRoughness:.75});
const outsole=mat(0x443b56,.94),sole=mat(0xe0d8e9,.86),shoePanel=mat(gece?0xe0d5f0:0xc5bad7,.82),white=mat(0xfff6ed,.48),iris=mat(gece?0x497c68:0x775337,.4),pupil=mat(0x28202a,.3),brow=mat(0x49332e,.85);
// P103: compact chibi proportions, expressed in the shared rig rather than camera scaling.
const avatar=new T.Group();const bodyBones=new T.Bone();bodyBones.name='root';avatar.add(bodyBones);const bone=(name,parent,x=0,y=0,z=0)=>{const b=new T.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);return b;};const pelvisBone=bone('pelvis',bodyBones,0,.8,0),spineBone=bone('spine',pelvisBone,0,.3,0),chestBone=bone('chest',spineBone,0,.24,0),neckBone=bone('neck',chestBone,0,.12,0),headBone=bone('head',neckBone,0,.32,0);
function mesh(geo,material,parent=avatar){const m=new T.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function oval(parent,material,x,y,z,rx,ry,rz){const m=mesh(new T.SphereGeometry(1,32,24),material,parent);m.position.set(x,y,z);m.scale.set(rx,ry,rz);return m;}
function ringMesh(rings,material,parent=avatar,segments=40){ // smooth continuous cross-section surface
 const vertices=[],indices=[];for(const [y,rx,rz,x=0,z=0] of rings){for(let j=0;j<segments;j++){const a=j/segments*Math.PI*2;vertices.push(x+rx*Math.cos(a),y,z+rz*Math.sin(a));}}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){const a=i*segments+j,b=i*segments+(j+1)%segments,c=b+segments,d=a+segments;indices.push(a,d,b,b,d,c);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();return mesh(geo,material,parent);
}
function sectionCurve(rings,material,parent=avatar,detail=40){const curve=new T.CatmullRomCurve3(rings.map(r=>new T.Vector3(r[1],r[0],r[2])),false,'centripetal');const samples=[];for(let i=0;i<=detail;i++){const p=curve.getPoint(i/detail);samples.push([p.y,Math.max(.001,p.x),Math.max(.001,p.z)]);}return ringMesh(samples,material,parent,detail);}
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
// P126: distinct, independently tailored chibi silhouettes.
const torsoProfile=gece?[[.845,.218,.143,2.2],[.89,.215,.147,2.2],[.96,.185,.135,2.1],[1.04,.166,.128,2.1],[1.12,.177,.143,2.1],[1.23,.183,.153,2.1],[1.30,.169,.132,2.1],[1.36,.136,.104,2.1],[1.41,.099,.080,2.0],[1.44,.079,.070,2]]:[[.845,.210,.137,2.3],[.89,.215,.145,2.4],[.96,.204,.142,2.3],[1.04,.200,.140,2.3],[1.12,.218,.151,2.4],[1.23,.225,.155,2.4],[1.30,.211,.142,2.3],[1.36,.178,.113,2.2],[1.41,.121,.090,2.1],[1.44,.091,.077,2]];
function profileAt(y){
 let i=0;while(i<torsoProfile.length-2&&y>torsoProfile[i+1][0])i++;
 const a=torsoProfile[i],b=torsoProfile[i+1],t=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1),k=t;
 // Monotone cubic Hermite interpolation avoids horizontal bands at profile knots.
 return [1,2,3].map(j=>{const prev=torsoProfile[Math.max(0,i-1)],next=torsoProfile[Math.min(torsoProfile.length-1,i+2)],d=b[0]-a[0],slope=(b[j]-a[j])/d;const tangent=(u,v)=>u*v>0?2*u*v/(u+v):0;const left=i===0?slope:tangent((a[j]-prev[j])/(a[0]-prev[0]),slope),right=i===torsoProfile.length-2?slope:tangent(slope,(next[j]-b[j])/(next[0]-b[0]));return (2*k*k*k-3*k*k+1)*a[j]+(k*k*k-2*k*k+k)*d*left+(-2*k*k*k+3*k*k)*b[j]+(k*k*k-k*k)*d*right;});
}
function shirtField(x,y,z){
 const [rx,rz,p]=profileAt(y);
 // P127: gently sculpt the chest, back and abdomen instead of using a symmetric tube.
 const chestVolume=Math.exp(-Math.pow((y-1.20)/.135,2));
 const abdomenVolume=Math.exp(-Math.pow((y-.98)/.13,2));
 const backVolume=Math.exp(-Math.pow((y-1.26)/.12,2));
 // P133: soft ribcage, scapular and abdominal contours beneath the base garment.
 const ribcage=Math.exp(-Math.pow((y-1.14)/.13,2));
 const scapula=Math.exp(-Math.pow((Math.abs(x)-.105)/.068,2)-Math.pow((y-1.27)/.09,2));
 const depth=rz+(z>=0?(gece?.019:.024)*chestVolume+.009*abdomenVolume:.016*backVolume+.009*scapula);
 const width=rx+.009*ribcage;
 const centerZ=.007*chestVolume-.005*abdomenVolume;
 const radial=(Math.pow(Math.pow(Math.abs(x)/width,p)+Math.pow(Math.abs(z-centerZ)/depth,p),1/p)-1)*Math.min(width,depth);
 // P109: shaped cloth folds at the hem, waist and underarm, fading into the chest.
 const front=T.MathUtils.smoothstep(Math.abs(z),.055,.135),sideFold=T.MathUtils.smoothstep(Math.abs(x),.09,.19);
 const hemFold=.004*Math.sin((y-.85)*61+x*15)*Math.exp(-Math.pow((y-.90)/.085,2))*T.MathUtils.smoothstep(y,.85,.91);
 const waistFold=.004*Math.cos((y-1.01)*39-Math.abs(x)*26)*Math.exp(-Math.pow((y-1.01)/.105,2))*sideFold;
 const underarm=.0035*Math.sin(y*48+Math.abs(x)*29)*Math.exp(-Math.pow((y-1.18)/.075,2))*sideFold;
 const fold=(hemFold+waistFold+underarm)*front;
 // P118: rounded hem termination instead of a hard radial/plane intersection.
 let d=-smoothMin(-(radial+fold),-(.820-y),.016);
 d=-smoothMin(-d,-(y-1.44),.009);
 for(const side of [-1,1]){
  const sx=side*x-(gece?.166:.216),sy=y-(gece?1.251:1.265),c=Math.cos(.27),sn=Math.sin(.27);
  const u=c*sx+sn*sy,v=-sn*sx+c*sy;
  d=smoothMin(d,ellipsoid(u,v,z,0,0,0,gece?.067:.082,.115,gece?.073:.085),.078);
  d=smoothMin(d,ellipsoid(x,y,z,side*(gece?.186:.239),gece?1.190:1.204,0,gece?.061:.073,.087,gece?.064:.078),.045);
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
// P151: independent Gece garment silhouette from anatomical front/back contours.
// Keep the common shoulder, spine and pelvis binding contract.
function geceBodyField(x,y,z){
 // P155: relaxed shoulder slope and a less pinched waist; front/back volume stays distinct.
 const rows=[[.820,.204,.132,.122],[.86,.209,.145,.139],[.92,.195,.143,.135],[.99,.180,.132,.119],[1.06,.171,.126,.114],[1.13,.180,.145,.128],[1.21,.190,.160,.139],[1.28,.181,.146,.137],[1.33,.153,.117,.115],[1.38,.116,.086,.086],[1.44,.079,.067,.065]];
 let i=0;while(i<rows.length-2&&y>rows[i+1][0])i++;
 const a=rows[i],b=rows[i+1],t=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
 const sample=k=>{
  const p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+2)],d=b[0]-a[0],s=(b[k]-a[k])/d;
  const slope=(u,v)=>u*v>0?2*u*v/(u+v):0;
  const m=i===0?s:slope((a[k]-p[k])/(a[0]-p[0]),s),n=i===rows.length-2?s:slope(s,(q[k]-b[k])/(q[0]-b[0]));
  return (2*t**3-3*t*t+1)*a[k]+(t**3-2*t*t+t)*d*m+(-2*t**3+3*t*t)*b[k]+(t**3-t*t)*d*n;
 };
 const w=sample(1),depth=sample(z>=0?2:3);
 const radial=(Math.sqrt((x/w)**2+(z/depth)**2)-1)*Math.min(w,depth);
 const drape=.0035*Math.cos(24*x+38*y)*Math.exp(-((y-.92)**2)/.007);
 let d=-smoothMin(-(radial+drape),-(.823-y),.012);
 d=-smoothMin(-d,-(y-1.44),.009);
 for(const side of [-1,1]){
  const sx=side*x-.163,sy=y-1.249,c=Math.cos(.34),sn=Math.sin(.34);
  d=smoothMin(d,ellipsoid(c*sx+sn*sy,-sn*sx+c*sy,z,0,0,0,.060,.105,.072),.052);
  d=smoothMin(d,ellipsoid(x,y,z,side*.183,1.192,0,.061,.083,.069),.034);
 }
 return d;
}
const torso=implicitSurface(gece?geceBodyField:shirtField,shirt);
// Cloth tint follows the sculpted normal, avoiding texture downloads and extra draw calls.
function clothTint(surface,material){const p=surface.geometry.getAttribute('position'),n=surface.geometry.getAttribute('normal'),c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const shade=.96+.04*Math.max(0,n.getY(i)),fold=.025*Math.sin(p.getY(i)*47+Math.abs(p.getX(i))*15);c.set([shade+fold,shade+fold,Math.min(1,shade+fold+.012)],i*3);}surface.geometry.setAttribute('color',new T.BufferAttribute(c,3));material.vertexColors=true;}
clothTint(torso,shirt);
// P157: restrained broad fabric variation instead of regular stripes.
if(gece){
 const p=torso.geometry.getAttribute('position'),n=torso.geometry.getAttribute('normal'),c=torso.geometry.getAttribute('color');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const fold=.010*Math.cos(31*y+18*Math.abs(x))*Math.exp(-((y-.92)**2)/.018);
  const shade=.97+.025*Math.max(0,n.getY(i))+.007*Math.cos(17*x+12*z)+fold;
  c.setXYZ(i,shade,shade,shade+.006);
 }
 c.needsUpdate=true;
}
// Integrated hem coloration on the torso itself: no overlapping ring or mismatched skin weights.
const clothColors=torso.geometry.getAttribute('color'),clothPositions=torso.geometry.getAttribute('position');
const hemColor=new T.Color(trim.color.r/Math.max(.001,shirt.color.r),trim.color.g/Math.max(.001,shirt.color.g),trim.color.b/Math.max(.001,shirt.color.b));
for(let i=0;i<clothPositions.count;i++){
 const y=clothPositions.getY(i),x=clothPositions.getX(i),z=clothPositions.getZ(i);
 const hemBand=(1-T.MathUtils.smoothstep(y,.837,.866))*.65;
 const shoulderSeam=Math.exp(-Math.pow((Math.abs(x)-(gece?.153:.195))/.012,2))*T.MathUtils.smoothstep(y,1.22,1.32)*(1-T.MathUtils.smoothstep(y,1.36,1.41));
 const neckline=T.MathUtils.smoothstep(y,1.365,1.420)*(1-T.MathUtils.smoothstep(Math.abs(x),.105,.145));
 const w=Math.max(hemBand,shoulderSeam*.20,neckline*.48);
 clothColors.setXYZ(i,T.MathUtils.lerp(clothColors.getX(i),hemColor.r,w),T.MathUtils.lerp(clothColors.getY(i),hemColor.g,w),T.MathUtils.lerp(clothColors.getZ(i),hemColor.b,w));
}
clothColors.needsUpdate=true;
// A shallow curved ribbed neckline follows the chest instead of a floating sphere.
// Rounded fitted Gece collar, embedded in the torso at its lower edge.
const collar=sectionCurve(gece?[[1.383,.101,.077],[1.394,.100,.079],[1.407,.097,.079],[1.421,.091,.075],[1.435,.083,.071],[1.442,.079,.067]]:[[1.397,.100,.081],[1.408,.111,.090],[1.421,.109,.089],[1.435,.098,.080],[1.441,.091,.075]],trim);

// P107: flared neck base and rounded under-jaw connection, weighted across chest and neck.
const neckSurface=sectionCurve(gece?[[1.34,.001,.001],[1.365,.094,.078],[1.40,.087,.072],[1.445,.073,.064],[1.49,.070,.065],[1.535,.077,.070],[1.58,.093,.082],[1.625,.100,.087],[1.675,.086,.076],[1.70,.001,.001]]:[[1.34,.001,.001],[1.375,.118,.096],[1.40,.111,.093],[1.435,.093,.080],[1.475,.086,.078],[1.515,.089,.081],[1.55,.100,.087],[1.59,.115,.095],[1.64,.078,.070],[1.66,.001,.001]],skin);
// P119: compact pelvis silhouette, nested under the shirt rather than a protruding belt.
const pelvisCloth=sectionCurve(gece?[[.675,.001,.001],[.70,.158,.104],[.735,.203,.127],[.78,.217,.139],[.82,.216,.141],[.86,.200,.130],[.90,.174,.113],[.925,.001,.001]]:[[.675,.001,.001],[.70,.155,.100],[.735,.198,.116],[.78,.209,.129],[.82,.207,.132],[.86,.199,.126],[.90,.182,.115],[.925,.001,.001]],pants);
const irisRim=mat(gece?0x26483f:0x382b25,.52),irisLight=mat(gece?0x78ac91:0xb18b62,.48);
const lash=mat(0x513641,.85),glint=new T.MeshBasicMaterial({color:0xfff6ed});
const head=new T.Group();headBone.add(head);head.scale.set(gece?1.26:headV1?1.15:1.23,gece?1.11:1.12,headV1?1.12:1.15);// A small independent rest offset opens the chin-to-collar gap without changing bone lengths.
head.position.y=gece?-.042:headV1?-.044:-.065;
// P90: sculpted continuous head, with distinct jaw silhouettes and subtle cheek volume.
// Keep feature attachment coordinates and head bone unchanged for the next face pass.
let headSurface=sectionCurve(gece?
 [[-.25,.001,.001],[-.244,.082,.084],[-.227,.139,.132],[-.195,.182,.164],[-.15,.218,.188],[-.095,.238,.202],[-.035,.246,.207],[.045,.258,.216],[.105,.258,.214],[.165,.244,.202],[.215,.207,.174],[.252,.151,.129],[.276,.085,.075],[.285,.001,.001]]:
 [[-.25,.001,.001],[-.244,.096,.086],[-.227,.154,.133],[-.195,.194,.163],[-.15,.217,.185],[-.095,.234,.199],[-.035,.249,.208],[.045,.260,.216],[.105,.259,.213],[.165,.243,.199],[.215,.205,.171],[.253,.148,.126],[.277,.083,.073],[.286,.001,.001]],skin,head,64);
// P153: Gece's rounded cranium, tapered jaw and continuous closed chin.
// Keep the facial landmark heights and shared head bone unchanged.
if(gece||headV1){
 const rows=headV1?[[-.250,0,0,0,.031],[-.244,.043,.065,.045,.024],[-.230,.083,.113,.075,.016],[-.211,.126,.149,.111,.009],[-.183,.166,.179,.143,.004],[-.145,.201,.196,.168,0],[-.100,.230,.209,.184,0],[-.055,.245,.214,.198,0],[.000,.255,.215,.207,0],[.045,.260,.219,.214,0],[.090,.259,.221,.216,0],[.140,.248,.212,.208,0],[.190,.224,.190,.188,0],[.235,.176,.150,.148,0],[.267,.110,.093,.091,0],[.280,.052,.045,.044,0],[.285,0,0,0,0]]:[[-.250,0,0,0,.025],[-.244,.049,.073,.045,.022],[-.230,.093,.123,.075,.014],[-.211,.135,.164,.107,.006],[-.183,.173,.190,.137,0],[-.145,.207,.207,.158,0],[-.100,.235,.220,.177,0],[-.055,.248,.216,.190,0],[.000,.253,.207,.200,0],[.045,.260,.211,.207,0],[.090,.263,.218,.212,0],[.140,.256,.216,.209,0],[.190,.233,.190,.188,0],[.235,.185,.151,.148,0],[.267,.110,.093,.092,0],[.280,.052,.045,.043,0],[.285,0,0,0,0]];
 // Monotone Hermite slopes prevent dents or bulges between contour landmarks.
 const sample=(y,k)=>{
  let i=0;while(i<rows.length-2&&y>rows[i+1][0])i++;
  const a=rows[i],b=rows[i+1],d=b[0]-a[0],t=T.MathUtils.clamp((y-a[0])/d,0,1);
  const p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+2)],s=(b[k]-a[k])/d;
  const slope=(u,v)=>u*v>0?2*u*v/(u+v):0;
  const m=i===0?s:slope((a[k]-p[k])/(a[0]-p[0]),s);
  const n=i===rows.length-2?s:slope(s,(q[k]-b[k])/(q[0]-b[0]));
  return (2*t**3-3*t*t+1)*a[k]+(t**3-2*t*t+t)*d*m+(-2*t**3+3*t*t)*b[k]+(t**3-t*t)*d*n;
 };
 const v=[0,rows[0][0],rows[0][4]],idx=[],N=96,M=96;
 for(let i=1;i<M;i++){
  // Cosine spacing preserves smooth normals around the rounded chin and crown.
  const y=-.250+.535*(1-Math.cos(Math.PI*i/M))*.5,rx=sample(y,1),shift=sample(y,4);
  const frontDepth=sample(y,2),rearDepth=sample(y,3);
  const plane=(headV1?.79:.78)-.10*Math.exp(-((y-.015)**2)/.010);
  for(let j=0;j<N;j++){
   const a=j/N*Math.PI*2,c=Math.cos(a),sn=Math.sin(a);
   const x=rx*c,z=shift+(sn>=0?frontDepth*sn**plane:-rearDepth*(-sn));
   v.push(x,y,z);
  }
 }
 for(let j=0;j<N;j++)idx.push(0,1+j,1+(j+1)%N);
 for(let i=0;i<M-2;i++)for(let j=0;j<N;j++){
  const a=1+i*N+j,b=1+i*N+(j+1)%N,c=b+N,d=a+N;idx.push(a,d,b,b,d,c);
 }
 const top=v.length/3;v.push(0,rows[rows.length-1][0],rows[rows.length-1][4]);
 for(let j=0;j<N;j++){const a=1+(M-2)*N+j,b=1+(M-2)*N+(j+1)%N;idx.push(a,top,b);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();
 headSurface.removeFromParent();headSurface.geometry.dispose();headSurface=mesh(geo,skin,head);
}
headSurface.material=faceSkin;
const facePositions=headSurface.geometry.getAttribute('position');
const faceColors=new Float32Array(facePositions.count*3);
const neutralTint=new T.Color(0xffffff),cheekTint=new T.Color(0xffb8b4),warmTint=new T.Color(0xffd9c9),eyeTint=new T.Color(0xe4bdb9),jawTint=new T.Color(0xf1d1bf);
const tint=new T.Color();
for(let i=0;i<facePositions.count;i++){
 const x=facePositions.getX(i),y=facePositions.getY(i),z=facePositions.getZ(i);
 // P131: reshape temples and forehead as a continuous cranial surface.
 const front=T.MathUtils.smoothstep(z,.035,.16);
 const forehead=Math.exp(-Math.pow((y-.128)/.085,2));
 const temporal=Math.exp(-Math.pow((y-.026)/.083,2))*T.MathUtils.smoothstep(Math.abs(x),.17,.25);
 // A rounded cheek-to-jaw transition is confined below the eye landmarks.
 const jawTaper=gece||headV1?Math.exp(-((y+.174)**2)/.0038)*T.MathUtils.smoothstep(Math.abs(x),.065,.19)*(headV1?.48:1):0;
 facePositions.setX(i,x*(1-.025*temporal+.018*forehead-.045*jawTaper));
 const cheek=Math.exp(-Math.pow((Math.abs(x)-(headV1?.145:.149))/(headV1?.074:.060),2)-Math.pow((y+(headV1?.080:.103))/(headV1?.060:.048),2));
 const temple=Math.exp(-Math.pow((Math.abs(x)-.185)/.05,2)-Math.pow((y-.045)/.065,2));
 const noseWarm=Math.exp(-Math.pow(x/.056,2)-Math.pow((y+.073)/.055,2));
 const eyeShade=Math.exp(-Math.pow((Math.abs(x)-.11)/.077,2)-Math.pow((y+.015)/.046,2));
 const jawShade=Math.exp(-Math.pow((y+.205)/.06,2));
 tint.copy(neutralTint).lerp(cheekTint,front*cheek*(gece?.42:headV1?.35:.29)).lerp(warmTint,front*noseWarm*.24).lerp(eyeTint,front*eyeShade*.09).lerp(jawTint,jawShade*.12);
 tint.toArray(faceColors,i*3);
 // P104: sculpt a continuous facial mask rather than stacking spherical features.
 // Paired orbital recesses, cheek pads, brow ridge and muzzle transition.
 const ax=Math.abs(x);
 const orbit=Math.exp(-Math.pow((ax-.109)/.071,2)-Math.pow((y-(headV1?.004:.022))/.055,2));
 const browRidge=Math.exp(-Math.pow((ax-.110)/.084,2)-Math.pow((y-(headV1?.075:.087))/.032,2));
 const lowerCheek=Math.exp(-Math.pow((ax-.127)/.079,2)-Math.pow((y+.112)/.063,2));
 const muzzle=Math.exp(-Math.pow(x/.073,2)-Math.pow((y+.125)/.045,2));
 const chin=Math.exp(-Math.pow(x/(gece?.085:.102),2)-Math.pow((y+.203)/.043,2));
 const lipVolume=Math.exp(-Math.pow(x/.055,2)-Math.pow((y+.142)/.024,2));
 const mouthCorner=Math.exp(-Math.pow((ax-.046)/.024,2)-Math.pow((y+.133)/.029,2));
 const nasolabial=Math.exp(-Math.pow((ax-.074)/.035,2)-Math.pow((y+.106)/.038,2));
 const bridge=Math.exp(-Math.pow(x/.036,2)-Math.pow((y+.013)/.066,2));
 // P130: asymmetric cranial profile, with a shorter occiput and fuller facial plane.
 const rear=T.MathUtils.smoothstep(-z,.015,.16),crown=Math.exp(-Math.pow((y-.095)/.18,2));
 const facePlane=Math.exp(-Math.pow((y+.065)/.16,2))*Math.exp(-Math.pow(x/.22,4));
 const noseTip=Math.exp(-Math.pow(x/(gece?.035:.033),2)-Math.pow((y+(gece?.071:.074))/(gece?.033:.027),2));
 const noseRoot=Math.exp(-Math.pow(x/(gece?.031:.026),2)-Math.pow((y+.028)/.06,2));
 // P149: separate the nasal bridge, tip, alar wings and philtrum in Gece's facial mesh.
 const alar=Math.exp(-Math.pow((ax-.025)/.018,2)-Math.pow((y+.079)/.022,2));
 const nostril=Math.exp(-Math.pow((ax-.022)/.012,2)-Math.pow((y+.091)/.010,2));
 const philtrum=Math.exp(-Math.pow(x/.012,2)-Math.pow((y+.112)/.016,2));
 const chinPad=Math.exp(-Math.pow(x/.080,2)-Math.pow((y+.195)/.027,2));
 if((gece||headV1)&&z>0){
  // P154: subtle colour in the nasal recess, rather than dark painted dots.
  const shade=front*((headV1?.075:.105)*nostril+.025*philtrum);
  faceColors[i*3]*=1-shade;faceColors[i*3+1]*=1-shade;faceColors[i*3+2]*=1-shade;
 }
 if(z<0)facePositions.setZ(i,z+rear*crown*(gece?.008:headV1?.012:.042));
 else facePositions.setZ(i,z+front*(.009*forehead+.012*facePlane+(gece?.024:headV1?.018:.019)*cheek-(headV1?.004:.008)*temple-(headV1?.009:.018)*orbit+(headV1?.006:.009)*browRidge+(gece?.019:headV1?.012:.023)*lowerCheek+(gece?.008:headV1?.009:.017)*muzzle+(gece?.013:headV1?.014:.023)*chin+(gece?.008:.012)*bridge+(gece?.004:.006)*lipVolume-(gece?.002:.004)*mouthCorner-(gece?.0015:.003)*nasolabial+(gece?.033:headV1?.027:.025)*noseTip+(gece?.011:headV1?.010:.008)*noseRoot+(gece? .009*alar-.005*nostril-.002*philtrum+.005*chinPad:headV1?.008*alar-.004*nostril-.002*philtrum+.004*chinPad:0)));
}
headSurface.geometry.setAttribute('color',new T.BufferAttribute(faceColors,3));
facePositions.needsUpdate=true;headSurface.geometry.computeVertexNormals();headSurface.geometry.computeBoundingSphere();
const faceIndex=headSurface.geometry.index.array;
if(headV1)headSurface.name='Golge_head_surface_v1';
// P152: exact front-surface projection with a spatial triangle index.
// Build once per head; eyelid morphs can reuse the same barycentric surface.
const faceCell=.025,faceBins=new Map();
const faceKey=(x,y)=>x+','+y;
for(let i=0;i<faceIndex.length;i+=3){
 const a=faceIndex[i],b=faceIndex[i+1],c=faceIndex[i+2];
 const xs=[facePositions.getX(a),facePositions.getX(b),facePositions.getX(c)];
 const ys=[facePositions.getY(a),facePositions.getY(b),facePositions.getY(c)];
 for(let x=Math.floor(Math.min(...xs)/faceCell);x<=Math.floor(Math.max(...xs)/faceCell);x++)
  for(let y=Math.floor(Math.min(...ys)/faceCell);y<=Math.floor(Math.max(...ys)/faceCell);y++){
   const key=faceKey(x,y);let bin=faceBins.get(key);if(!bin)faceBins.set(key,bin=[]);bin.push(i);
  }
}
function surfaceZ(x,y,sample=null){
 let best=-Infinity;
 const bin=faceBins.get(faceKey(Math.floor(x/faceCell),Math.floor(y/faceCell)))||[];
 for(const i of bin){
  const a=faceIndex[i],b=faceIndex[i+1],c=faceIndex[i+2];
  const ax=facePositions.getX(a),ay=facePositions.getY(a),bx=facePositions.getX(b),by=facePositions.getY(b),cx=facePositions.getX(c),cy=facePositions.getY(c);
  const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
  if(Math.abs(d)<1e-10)continue;
  const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d,w=1-u-v;
  if(Math.min(u,v,w)<-1e-6)continue;
  const z=u*facePositions.getZ(a)+v*facePositions.getZ(b)+w*facePositions.getZ(c);
  if(z>best){best=z;if(sample){const n=headSurface.geometry.getAttribute('normal');sample.color.setRGB(u*faceColors[a*3]+v*faceColors[b*3]+w*faceColors[c*3],u*faceColors[a*3+1]+v*faceColors[b*3+1]+w*faceColors[c*3+1],u*faceColors[a*3+2]+v*faceColors[b*3+2]+w*faceColors[c*3+2]);sample.normal.set(u*n.getX(a)+v*n.getX(b)+w*n.getX(c),u*n.getY(a)+v*n.getY(b)+w*n.getY(c),u*n.getZ(a)+v*n.getZ(b)+w*n.getZ(c)).normalize();sample.valid=true;}}
 }
 return Number.isFinite(best)?best:.18;
}

// P148: project Gece's entire eye opening onto the sculpted facial surface.
// The eye is a shallow continuous patch, not a rotated protruding sphere.
function createProjectedEye(side){
 const cx=side*(gece?.108:.106),cy=gece?.023:.021,cz=surfaceZ(cx,cy);
 const eye=new T.Group();eye.position.set(cx,cy,cz);eye.userData.facialDynamic=true;head.add(eye);
 const aperture=new T.Group(),gaze=new T.Group();eye.add(aperture);aperture.add(gaze);
 const localZ=(x,y)=>surfaceZ(cx+x,cy+y)-cz;
 const ex=gece?.077:.075,ey=gece?.056:.048;
 // The lower lid is shallower and the outer corners remain tapered.
 const eyeY=(x,t)=>ey*Math.sin(t)*(1-.20*(x/ex)**2)*(Math.sin(t)<0?.92:1)+side*x*.065;
 function patch(parent,rx,ry,dy,offset,material,colorAt,opening=false){
  const v=[],colors=[],indices=[],N=48,R=8;
  for(let r=0;r<=R;r++)for(let j=0;j<N;j++){
   const q=r/R,t=j/N*Math.PI*2,x=rx*q*Math.cos(t);
   const y=dy+(opening?q*(eyeY(x,t)-side*x*.065)+side*x*.065:ry*q*Math.sin(t)*(1-.20*(x/rx)**2)+side*x*.065);
   v.push(x,y,localZ(x,y)+offset+.002*(1-q*q));
   if(colorAt){const c=colorAt(q,t);colors.push(c.r,c.g,c.b);}
  }
  for(let r=0;r<R;r++)for(let j=0;j<N;j++){const a=r*N+j,b=r*N+(j+1)%N,c=b+N,d=a+N;indices.push(a,d,c,a,c,b);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(indices);if(colorAt)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();mesh(geo,material,parent);
 }
 patch(aperture,ex,ey,0,.003,white,undefined,true);
 const dark=new T.Color(gece?0x274b40:0x38251b),mid=new T.Color(gece?0x609878:0x9e7044),inner=new T.Color(gece?0xa1c38b:0xd4a76b),black=new T.Color(0x211b24);
 const iris=gece?.044:.038;
 patch(gaze,iris,iris,.001,.008,physical(0xffffff,.46,{vertexColors:true,specularIntensity:.25}),(q,t)=>{
  if(q<.43)return black;const c=inner.clone().lerp(mid,T.MathUtils.smoothstep(q,.43,.82)).lerp(dark,T.MathUtils.smoothstep(q,.81,1));return c.multiplyScalar(.94+.10*Math.sin(t*23+q*8)*Math.cos(t*17-q*5));
 });
 for(const [x,y,r] of [[-.012,.017,.008],[.014,-.012,.0035]])oval(gaze,glint,x,y,localZ(x,y)+.013,r,r,.0012);
 function line(points,r,material,parent=aperture){
  const curve=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,localZ(x,y)+.005)));
  mesh(new T.TubeGeometry(curve,24,r,6,false),material,parent);
 }
 const rim=(upper)=>Array.from({length:25},(_,i)=>{const t=(upper?1:-1)*i*Math.PI/24,x=ex*Math.cos(t);return [x,eyeY(x,t)];});
 line(rim(true),gece?.0038:.0032,lash);line(rim(false),.003,skin);
 // P152: tapered, surface-conforming eyebrow with a softer inner root.
 const bv=[],bi=[],BC=28,BR=4;
 for(let i=0;i<=BC;i++){
  const u=i/BC*2-1,x=u*(gece?.055:.058),y=(gece?.075:.071)+(gece?.012:.008)*(1-u*u)+side*x*(gece?.045:.025);
  const taper=Math.pow(Math.max(0,1-u*u),.65);
  const width=((gece?.0038:.0062)+(gece?.0018:.0022)*(1-side*u)*.5)*taper;
  for(let j=0;j<=BR;j++){
   const v=j/BR*2-1,yy=y+width*v;
   bv.push(x,yy,localZ(x,yy)+.0025+.0014*taper*(1-v*v));
  }
 }
 for(let i=0;i<BC;i++)for(let j=0;j<BR;j++){const a=i*(BR+1)+j,b=a+BR+1;bi.push(a,b,a+1,b,b+1,a+1);}
 const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(bv,3));bg.setIndex(bi);bg.computeVertexNormals();mesh(bg,brow,eye);
 // Instead of scaling a curved eye in screen-space, precompute a closed-eye
 // morph against the actual cheek/orbital surface. No per-frame projection.
 aperture.updateWorldMatrix(true,true);
 const apertureInverse=new T.Matrix4().copy(aperture.matrixWorld).invert();
 const blinkMeshes=[],p=new T.Vector3();
 aperture.traverse(m=>{
  if(!m.isMesh)return;
  const toEye=new T.Matrix4().multiplyMatrices(apertureInverse,m.matrixWorld);
  const fromEye=toEye.clone().invert(),g=m.geometry,src=g.getAttribute('position');
  const closed=new Float32Array(src.count*3);
  for(let i=0;i<src.count;i++){
   p.fromBufferAttribute(src,i).applyMatrix4(toEye);
   const y=p.y,yy=side*p.x*.065+(y-side*p.x*.065)*.06;
   p.z+=localZ(p.x,yy)-localZ(p.x,y);
   p.y=yy;p.applyMatrix4(fromEye);p.toArray(closed,i*3);
  }
  g.morphAttributes.position=[new T.Float32BufferAttribute(closed,3)];
  m.updateMorphTargets();m.frustumCulled=false;blinkMeshes.push(m);
 });
 function setBlink(amount){
  for(const m of blinkMeshes)m.morphTargetInfluences[0]=amount;
  gaze.visible=amount<.90;
 }
 return {aperture,gaze,projected:true,setBlink};
}
// P150: sculpt the pinna as a continuous closed surface with a recessed concha.
function createSculptedEar(side){
 const group=new T.Group();group.position.set(side*(gece?.240:.239),-.052,gece?-.012:-.008);group.rotation.y=side*(gece?.26:.25);group.rotation.z=-side*(gece?.08:.12);head.add(group);
 const verts=[],colors=[],indices=[],N=48,M=32;
 const base=new T.Color(0xffffff),recess=new T.Color(0xe3b2a6);
 for(let i=0;i<=M;i++){
  const p=Math.PI*i/M,rad=Math.sin(p),front=Math.cos(p);
  for(let j=0;j<N;j++){
   const t=j/N*Math.PI*2,ct=Math.cos(t),st=Math.sin(t);
   const x=side*(.010+(gece?.032:.036)*rad*ct*(1+.12*st)),y=(gece?.048:.052)*rad*st;
   const bowl=Math.exp(-Math.pow((rad*ct-.13)/.48,2)-Math.pow((rad*st+.04)/.60,2));
   const rim=Math.exp(-Math.pow((rad-.76)/.16,2));
   const z=.027*front-(front>0?.011*bowl*front:0)+(front>0?.005*rim*front:0);
   verts.push(x,y,z);
   const color=base.clone().lerp(recess,Math.max(0,front)*bowl*.55);colors.push(color.r,color.g,color.b);
  }
 }
 for(let i=0;i<M;i++)for(let j=0;j<N;j++){
  const a=i*N+j,b=i*N+(j+1)%N,c=b+N,d=a+N;
  if(side>0)indices.push(a,d,b,b,d,c);else indices.push(a,b,d,b,c,d);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 mesh(g,faceSkin,group);
}
// Gölge uses the same surface-conforming geometry contract, but independent male proportions, brown iris and stronger brows.
const facialEyes=[];
for(const side of [-1,1]){createSculptedEar(side);facialEyes.push(headV1?createGolgeHeadEye({T,head,side,surfaceZ,faceSkin,brow}):createProjectedEye(side));}
// Nose bridge and tip now belong to the continuous sculpted head surface.
// P106: project the mouth to the actual sculpted face, keeping lip contours flush.
// Sample the front-facing head triangles at a given XY rather than guessing Z.
const smileWidth=gece?.047:headV1?.050:.045;
const smilePoints=Array.from({length:9},(_,i)=>{
 const u=i/4-1,x=u*smileWidth,y=-.143+(gece?.016:.013)*u*u;
 return new T.Vector3(x,y,surfaceZ(x,y)+.002);
});
if(!gece&&!headV1)mesh(new T.TubeGeometry(new T.CatmullRomCurve3(smilePoints),20,gece?.0028:.0027,6,false),lip,head);
else {
 // P154: one soft lip surface with a shallow, slightly asymmetric vertical
 // profile (upper vs lower lip), a relaxed smile and a fine closing crease.
 const v=[],c=[],idx=[],steps=48,rows=16;
 const crease=new T.Color(headV1?0xa36c62:0xa56e70),upper=new T.Color(headV1?0xc28c7d:0xc28b87),lower=new T.Color(headV1?0xce9987:0xd39b94),edge=new T.Color(skinTone);
 for(let k=0;k<=steps;k++){
  const u=k/steps*2-1,x=u*smileWidth;
  const taper=Math.pow(Math.max(0,1-u*u),.85);
  const curve=(headV1?-.150:-.143)+(headV1?.012:.009)*u*u-.0015*Math.exp(-((Math.abs(u)-.30)**2)/.025);
  const bow=(headV1?.0015:.0025)*Math.exp(-((Math.abs(u)-.29)**2)/.040);
  for(let j=0;j<=rows;j++){
   const t=j/rows*2-1,yy=curve+t*taper*(t>0?(headV1?.0048:.0065)+bow:headV1?.0075:.0105);
   const fullness=Math.sin(Math.PI*Math.abs(t));
   // Very low relief follows the skull; fade the patch edges into facial skin.
   v.push(x,yy,surfaceZ(x,yy)+.0009+.002*taper*fullness);
   const centerWeight=(headV1?.56:.72)*Math.exp(-((t/.15)**2))*taper;
   const border=Math.max(T.MathUtils.smoothstep(Math.abs(t),.56,1),T.MathUtils.smoothstep(Math.abs(u),.72,1));
   const base=(t>=0?upper:lower).clone().lerp(crease,centerWeight).lerp(edge,border);
   c.push(base.r,base.g,base.b);
  }
 }
 for(let k=0;k<steps;k++)for(let j=0;j<rows;j++){const a=k*(rows+1)+j,b=a+rows+1;idx.push(a,b,a+1,b,b+1,a+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals();mesh(g,physical(0xffffff,.79,{vertexColors:true,specularIntensity:.16}),head);
}
// P125: Gölge retains its original lower lip ribbon.
if(!gece&&!headV1){
const lipVerts=[],lipIndices=[],lipColors=[],lipSteps=24;
const lipBase=new T.Color(gece?0xc68886:0xb78175),lipEdge=new T.Color(skinTone);
for(let i=0;i<=lipSteps;i++){
 const u=i/lipSteps*2-1,x=u*smileWidth,y=-.143+(gece?.016:.013)*u*u;
 const taper=Math.pow(Math.max(0,1-u*u),.75);
 for(let j=0;j<5;j++){const v=j/4,yy=y-taper*(.002+.012*v);lipVerts.push(x,yy,surfaceZ(x,yy)+.0015+.003*taper*Math.sin(v*Math.PI));const c=lipBase.clone().lerp(lipEdge,T.MathUtils.smoothstep(v,.48,1));lipColors.push(c.r,c.g,c.b);}
}
for(let i=0;i<lipSteps;i++)for(let j=0;j<4;j++){const a=i*5+j,b=a+5;lipIndices.push(a,a+1,b,b,a+1,b+1);}
const lipGeo=new T.BufferGeometry();lipGeo.setAttribute('position',new T.Float32BufferAttribute(lipVerts,3));lipGeo.setAttribute('color',new T.Float32BufferAttribute(lipColors,3));lipGeo.setIndex(lipIndices);lipGeo.computeVertexNormals();mesh(lipGeo,physical(0xffffff,.78,{vertexColors:true,specularIntensity:.18}),head);
}

// Individual articulated limb nodes, ready for future deformation and animation.
const joints={},continuous=[];
for(const s of [-1,1]){
 const side=s===1?'right':'left';const shoulder=bone(side+'_shoulder',chestBone,s*(gece?.166:.216),gece?-.039:-.025,0);shoulder.rotation.z=s*.095;
 // Sleeve is now part of the continuous torso surface; arm begins inside it.
 // P108: soft forearm and upper-arm volume with continuous rounded taper.
 // P156: independent Gece arm profile, with a smoother elbow and fitted wrist.
 const armSurface=gece?sectionCurve([[-.639,.001,.001],[-.628,.025,.023],[-.612,.034,.030],[-.585,.043,.040],[-.54,.056,.051],[-.48,.066,.061],[-.42,.070,.065],[-.36,.065,.061],[-.32,.064,.060],[-.27,.073,.067],[-.20,.079,.073],[-.13,.074,.068],[-.06,.059,.055],[-.02,.038,.035],[.005,.001,.001]],skin,shoulder,48):sectionCurve([[-.622,.001,.001],[-.607,.041,.035],[-.583,.058,.054],[-.53,.077,.069],[-.45,.087,.081],[-.37,.083,.078],[-.32,.079,.074],[-.26,.091,.084],[-.19,.097,.089],[-.11,.081,.075],[-.055,.070,.066],[-.020,.043,.041],[.005,.001,.001]].map(([y,x,z])=>[y,x*(gece?T.MathUtils.lerp(.84,.91,T.MathUtils.smoothstep(y,-.59,-.20)):T.MathUtils.lerp(.91,1.02,T.MathUtils.smoothstep(y,-.59,-.18))),z*(gece?T.MathUtils.lerp(.85,.92,T.MathUtils.smoothstep(y,-.59,-.20)):T.MathUtils.lerp(.91,1.02,T.MathUtils.smoothstep(y,-.59,-.18)))]),skin,shoulder);
 const elbow=bone(side+'_elbow',shoulder,0,-.32,0);
 continuous.push({surface:armSurface,upper:shoulder,lower:elbow,hinge:-.32,width:gece?.16:.19});
 // P95: connected wrist/palm and individually deformable rounded digits.
 const hand=bone(side+'_hand',elbow,0,-.28,0);
 // P120: readable chibi hands, preserving finger joint names and grip compatibility.
 // P134: readable rounded chibi hands, without changing their attachment bones.
 const handScale=gece?1.13:1.19;
 // P156: a rounded palm with a narrower wrist and a flatter knuckle line.
 sectionCurve((gece?[[-.070,.001,.001],[-.064,.036,.024],[-.052,.047,.030],[-.036,.048,.032],[-.015,.043,.032],[.005,.033,.028],[.024,.028,.026],[.039,.001,.001]]:[[-.068,.001,.001],[-.060,.046,.030],[-.044,.053,.038],[-.021,.049,.036],[.004,.037,.032],[.023,.031,.029],[.034,.001,.001]]).map(([y,x,z])=>[y*handScale,x*handScale,z*handScale]),skin,hand);
 for(let i=0;i<4;i++){
  const finger=bone(side+'_finger_'+i,hand,s*(i-1.5)*(gece?.0215:.023)*handScale,-(gece?.049:.052)*handScale,.002);
  const length=(gece?[.043,.050,.048,.037]:[.048,.057,.054,.043])[i]*handScale;
  finger.rotation.x=-.12;finger.rotation.z=s*(i-1.5)*.035;
  const digit=sectionCurve([[-length,.001,.001],[-length*.90,.009*handScale,.009*handScale],[-length*.68,.0105*handScale,.011*handScale],[-length*.40,.011*handScale,.011*handScale],[-length*.12,.012*handScale,.012*handScale],[.008,.009*handScale,.009*handScale],[.012,.001,.001]],skin,finger);
  const tip=bone(side+'_finger_tip_'+i,finger,0,-length*.52,0);
  continuous.push({surface:digit,upper:finger,lower:tip,hinge:-length*.52,width:length*.62,rootBlend:gece?hand:null});
 }
 const thumb=bone(side+'_thumb',hand,-s*.037*handScale,-.018*handScale,.016);thumb.rotation.z=-s*.46;thumb.rotation.x=-.20;
 sectionCurve([[-.051,.001,.001],[-.043,.010,.010],[-.030,.014,.013],[-.012,.017,.016],[.009,.012,.013],[.016,.001,.001]].map(([y,x,z])=>[y*handScale,x*handScale,z*handScale]),skin,thumb);
 const hip=bone(side+'_hip',pelvisBone,s*(gece?.135:.125),0,0);
 // Separate thigh, knee, calf and cuff contours; preserve IK segment lengths.
 const legSurface=gece?sectionCurve([[-.724,.001,.001],[-.710,.053,.049],[-.686,.066,.061],[-.64,.073,.068],[-.58,.083,.078],[-.51,.095,.089],[-.45,.097,.091],[-.39,.088,.084],[-.35,.087,.083],[-.30,.096,.092],[-.22,.109,.101],[-.14,.115,.109],[-.065,.110,.104],[.025,.092,.087],[.06,.001,.001]],pants,hip,48):sectionCurve([[-.70,.001,.001],[-.68,.073,.068],[-.61,.089,.083],[-.54,.102,.095],[-.46,.106,.100],[-.38,.096,.093],[-.32,.100,.096],[-.24,.113,.109],[-.14,.116,.112],[-.06,.110,.106],[.025,.095,.091],[.06,.001,.001]].map(([y,x,z])=>[y,x*(gece?T.MathUtils.lerp(.87,1.025,T.MathUtils.smoothstep(y,-.50,-.12)):T.MathUtils.lerp(.94,1.02,T.MathUtils.smoothstep(y,-.55,-.14))),z*(gece?T.MathUtils.lerp(.89,.99,T.MathUtils.smoothstep(y,-.48,-.12)):T.MathUtils.lerp(.95,1.02,T.MathUtils.smoothstep(y,-.55,-.14)))]),pants,hip);
 // Rounded cloth creases at knee and ankle; keep the same skinning weights.
 const lp=legSurface.geometry.getAttribute('position');
 // Sculpt front knee and rear calf volumes independently while retaining the rig axes.
 for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i);const knee=Math.exp(-Math.pow((y+.35)/.065,2)),calf=Math.exp(-Math.pow((y+.49)/.095,2)),thigh=Math.exp(-Math.pow((y+.18)/.12,2));const profile=z>=0?(gece?.007:.010)*knee+.007*thigh:-(gece?.010:.013)*calf;lp.setZ(i,z+profile*T.MathUtils.smoothstep(Math.abs(z),.018,.075));}
 for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i),r=Math.hypot(x,z);if(r<.01)continue;const kneeFold=Math.exp(-Math.pow((y+.35)/.085,2)),cuffFold=Math.exp(-Math.pow((y+.62)/.047,2));const d=(gece?.0022:.0035)*Math.sin(y*83+x*24)*(kneeFold+cuffFold);lp.setXYZ(i,x*(1+d/r),y,z*(1+d/r));}
 lp.needsUpdate=true;legSurface.geometry.computeVertexNormals();
 if(gece){
  const material=pants.clone(),colors=new Float32Array(lp.count*3);material.vertexColors=true;legSurface.material=material;
  for(let i=0;i<lp.count;i++){
   const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i);
   const seam=Math.exp(-((Math.abs(x)-.083)**2)/.00009)*Math.exp(-(z*z)/.002);
   const cuff=(1-T.MathUtils.smoothstep(y,-.690,-.653))*.12;
   const shade=.98-.075*seam-cuff+.012*Math.cos(36*y+8*z);
   colors.set([shade,shade,Math.min(1,shade+.008)],i*3);
  }
  legSurface.geometry.setAttribute('color',new T.BufferAttribute(colors,3));
 }
 const knee=bone(side+'_knee',hip,0,-.35,0);
 continuous.push({surface:legSurface,upper:hip,lower:knee,hinge:-.35,width:gece?.18:.21});
 const foot=bone(side+'_foot',knee,0,-.345,.035);
 // P110: continuous sneaker shell with a flat layered sole and rounded toe.
 // Preserve the original lowest sole point (-.099) and foot bone offset.
 const sw=gece?1.015:1.12,sl=gece?1.00:1.06;
 // P121: shared sole surface with material bands, no overlapping coplanar caps.
 const soleRows=gece?[[-.099,.001,.001,.038],[-.099,.077,.125,.038],[-.098,.089,.143,.038],[-.094,.098,.153,.038],[-.088,.101,.157,.038],[-.082,.102,.158,.038],[-.076,.102,.158,.038],[-.066,.101,.156,.038],[-.057,.099,.153,.038],[-.049,.094,.147,.038],[-.049,.001,.001,.038]]:[[-.099,.001,.001,.038],[-.099,.080,.132,.038],[-.098,.092,.145,.038],[-.095,.099,.154,.038],[-.089,.103,.159,.038],[-.081,.104,.160,.038],[-.078,.104,.160,.038],[-.072,.104,.160,.038],[-.061,.103,.159,.038],[-.053,.100,.155,.038],[-.049,.095,.149,.038],[-.049,.001,.001,.038]];
 const soleMesh=ringMesh(soleRows.map(([y,rx,rz,z])=>[y,rx*sw,rz*sl,0,z]),sole,foot,48);soleMesh.userData.soleSide=side;
 // Use vertex colours on a single material so the existing single-material skinning
 // and wet-weather pipeline can keep treating every shoe as one surface.
 const soleGeo=soleMesh.geometry,sp=soleGeo.getAttribute('position'),sc=new Float32Array(sp.count*3);
 const soleMat=sole.clone();soleMat.color.set(0xffffff);soleMat.vertexColors=true;
 for(let i=0;i<sp.count;i++){const y=sp.getY(i);const c=outsole.color.clone().lerp(sole.color,T.MathUtils.smoothstep(y,-.083,-.074));const edge=1-.10*Math.exp(-Math.pow((y+.054)/.004,2));sc.set([c.r*edge,c.g*edge,c.b*edge],i*3);}
 soleGeo.setAttribute('color',new T.BufferAttribute(sc,3));soleMesh.material=soleMat;
 const shoeRings=(rows,material,segments=48)=>ringMesh(rows.map(([y,rx,rz,z])=>[y,rx*sw,rz*sl,0,z]),material,foot,segments);
 if(gece){
  // P157: continuous sneaker upper with integrated toe, side panels and laces.
  const keys=[[-.054,.001,.001,.040],[-.052,.091,.144,.040],[-.040,.097,.149,.040],[-.018,.097,.144,.036],[.002,.087,.125,.025],[.022,.073,.095,.003],[.041,.063,.076,-.016],[.055,.055,.062,-.024],[.065,.045,.048,-.025],[.069,.001,.001,-.025]];
  const rows=[];
  for(let i=0;i<keys.length-1;i++){
   const a=keys[i],b=keys[i+1],count=Math.max(2,Math.ceil((b[0]-a[0])/.0025));
   for(let j=0;j<count;j++){const t=j/count;rows.push(a.map((v,k)=>T.MathUtils.lerp(v,b[k],t)));}
  }
  rows.push(keys[keys.length-1]);
  const upperMat=shoe.clone();upperMat.vertexColors=true;upperMat.color.set(0xffffff);
  upperMat.roughness=.83;upperMat.clearcoat=.025;upperMat.specularIntensity=.25;
  const upper=shoeRings(rows,upperMat,80),g=upper.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),colors=new Float32Array(p.count*3);
  const base=shoe.color.clone(),panel=shoePanel.color.clone(),edge=new T.Color(0x827498),laceColor=new T.Color(0xf1e8f7),c=new T.Color();
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)/sw,y=p.getY(i),z=p.getZ(i)/sl,ax=Math.abs(x);
   const toe=T.MathUtils.smoothstep(z,.115,.145);
   const sidePanel=T.MathUtils.smoothstep(ax,.060,.088)*(1-T.MathUtils.smoothstep(z,.093,.125));
   const tongue=(1-T.MathUtils.smoothstep(ax,.035,.052))*T.MathUtils.smoothstep(n.getY(i),.25,.75)*T.MathUtils.smoothstep(z,-.035,.005)*(1-T.MathUtils.smoothstep(z,.075,.11));
   c.copy(base).lerp(panel,Math.max(toe*.68,sidePanel*.45,tongue*.55));
   const toeSeam=Math.exp(-((z-.126)**2)/.000012)*T.MathUtils.smoothstep(n.getY(i),.05,.55);
   const bottomSeam=Math.exp(-((y+.040)**2)/.000009);
   c.lerp(edge,Math.max(toeSeam*.24,bottomSeam*.16));
   let lace=0;
   for(const lz of [.010,.033,.056,.079])lace=Math.max(lace,Math.exp(-((z-lz-.10*x)**2)/.000016));
   c.lerp(laceColor,lace*tongue*.92);
   c.toArray(colors,i*3);
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));
 }else{
 shoeRings([[-.054,.001,.001,.042],[-.052,.093,.146,.042],[-.040,.099,.150,.042],[-.018,.098,.144,.038],[.002,.087,.127,.027],[.022,.073,.098,.004],[.048,.065,.073,-.021],[.061,.050,.052,-.025],[.066,.001,.001,-.025]],shoe);
 // Toe cap and padded tongue are fitted to the continuous shoe upper.
 oval(foot,shoePanel,0,-.025,.145,.083*sw,.026,.040*sl);
 oval(foot,shoePanel,0,.023,.030,.048*sw,.018,.061);
 for(let n=0;n<4;n++){
  const z=.012+n*.024,y=.036-n*.008;
  const lace=new T.CatmullRomCurve3([new T.Vector3(-.043*sw,y-.005,z-.005),new T.Vector3(0,y+.004,z),new T.Vector3(.043*sw,y-.005,z+.005)]);mesh(new T.TubeGeometry(lace,10,.0042,6,false),white,foot);
 }
 for(const sign of [-1,1]){
  const pts=[new T.Vector3(sign*.084*sw,.005,-.047),new T.Vector3(sign*.098*sw,-.012,.004),new T.Vector3(sign*.098*sw,-.022,.067)];
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,.004,6,false),shoePanel,foot);
 }
 }
 joints[s===1?'right':'left']={shoulder,elbow,hip,knee,foot};
}
// Compact the rest anatomy before binding: lower pelvis, shorten both leg segments,
// and bring the entire upper body down equally. Retain original foot offset and ground contact.
// All mesh vertices and bone origins use the same piecewise vertical map.
// P122: shared proportion mapping; keep soles and head attachment region rigid.
const legScale=.84,torsoScale=.95,legCut=.105,pelvisCut=.8,neckCut=1.46;
const compactY=y=>y<=legCut?y:y<=pelvisCut?legCut+(y-legCut)*legScale:y<=neckCut?legCut+(pelvisCut-legCut)*legScale+(y-pelvisCut)*torsoScale:y-(pelvisCut-legCut)*(1-legScale)-(neckCut-pelvisCut)*(1-torsoScale);
// Bind all body surfaces to a shared skeleton. Assign normalized weights using
// rest-space distances to joint segments; shoulder blend preserves connected fabric.
avatar.updateMatrixWorld(true);
const bones=[];bodyBones.traverse(o=>{if(o.isBone)bones.push(o);});
const skeleton=new T.Skeleton(bones);
const boneIndex=new Map(bones.map((b,i)=>[b,i]));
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
 const result=new T.SkinnedMesh(geometry,source.material);if(source.userData.soleSide)result.userData.soleSide=source.userData.soleSide;result.castShadow=true;result.receiveShadow=true;result.frustumCulled=false;
 avatar.add(result);result.updateMatrixWorld(true);result.bind(skeleton);source.removeFromParent();source.geometry.dispose();return result;
}
bindSurface(collar,p=>{const n=blend(1.39,1.48,p.y)*.18;return [[chestBone,1-n],[neckBone,n]];});
bindSurface(pelvisCloth,p=>{const outer=blend(.035,.145,Math.abs(p.x));const w=(1-blend(.70,.82,p.y))*(.38+.32*outer);const right=blend(-.065,.065,p.x);return [[pelvisBone,1-w],[joints.left.hip,w*(1-right)],[joints.right.hip,w*right]];});
bindSurface(neckSurface,p=>{const n=blend(1.375,gece?1.50:1.53,p.y),h=blend(gece?1.51:1.535,gece?1.61:1.64,p.y);return [[chestBone,(1-n)*(1-h)],[neckBone,n*(1-h)],[headBone,h]];});
// P118: hem uses the torso's continuous skinning weights.
bindSurface(torso,p=>{
 const side=p.x<0?'left':'right',arm=joints[side].shoulder;
 const armWeight=blend(gece?.112:.150,gece?.248:.294,Math.abs(p.x))*blend(1.04,1.19,p.y)*(1-blend(1.30,1.43,p.y));
 const chestWeight=blend(1.04,1.27,p.y),spineWeight=blend(.84,1.04,p.y);
 return [[arm,armWeight],[chestBone,(1-armWeight)*chestWeight],[spineBone,(1-armWeight)*(1-chestWeight)*spineWeight],[pelvisBone,(1-armWeight)*(1-chestWeight)*(1-spineWeight)]];
});
// Each limb is a continuous mesh, with a smooth two-bone transition at the hinge.
for(const {surface,upper,lower,hinge,width,rootBlend} of continuous){
 const inverse=new T.Matrix4().copy(upper.matrixWorld).invert().multiply(avatar.matrixWorld);
 // P135: blend the enlarged wrist into the moving palm, so a bent grip does not expose a seam.
 const palm=upper.name.endsWith('_shoulder')?lower.children.find(b=>b.isBone&&b.name.endsWith('_hand')):null;
 bindSurface(surface,p=>{
  const y=p.clone().applyMatrix4(inverse).y;
  const lowerWeight=1-blend(hinge-width/2,hinge+width/2,y);
  const palmWeight=palm?1-blend(gece?-.628:-.624,gece?-.563:-.557,y):0;
  // P136: distribute ankle deformation into the foot rather than leaving the cuff rigid on the shin.
  const foot=upper.name.endsWith('_hip')?lower.children.find(b=>b.isBone&&b.name.endsWith('_foot')):null;
  const ankleWeight=foot?1-blend(gece?-.714:-.705,gece?-.650:-.625,y):0;
  const distalWeight=palmWeight+ankleWeight;
  // Finger roots follow the palm at the knuckle before transitioning into the digit.
  const rootWeight=rootBlend?blend(-.014,.009,y)*.85:0;
  return [[upper,(1-lowerWeight)*(1-distalWeight)*(1-rootWeight)],[lower,lowerWeight*(1-distalWeight)*(1-rootWeight)],[palm,palmWeight],[foot,ankleWeight],[rootBlend,rootWeight]];
 });
}
// Rigid accessories and facial surfaces follow their attachment bone.
const rigid=[];avatar.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o===torso)return;for(let p=o.parent;p;p=p.parent)if(p.userData.facialDynamic)return;rigid.push(o);});
for(const m of rigid){
 let b=m.parent;while(b&&!b.isBone)b=b.parent;
 if(!b){m.geometry.computeBoundingBox();const mid=(m.geometry.boundingBox.min.y+m.geometry.boundingBox.max.y)/2;b=mid>1.35?neckBone:pelvisBone;}
 bindSurface(m,()=>[[b,1]]);
}
// Apply compact proportions as a rest-space transformation to bound geometry and
// bones together, preserving normalized skin weights and the original bone names.
const oldWorld=new Map(bones.map(b=>[b,b.getWorldPosition(new T.Vector3())]));
for(const b of bones){
 const v=oldWorld.get(b),parent=oldWorld.get(b.parent);
 if(parent){
  const worldDelta=new T.Vector3(v.x-parent.x,compactY(v.y)-compactY(parent.y),v.z-parent.z);
  const q=b.parent.getWorldQuaternion(new T.Quaternion()).invert();
  b.position.copy(worldDelta.applyQuaternion(q));
 }
}
avatar.traverse(o=>{
 if(!o.isSkinnedMesh)return;
 const p=o.geometry.getAttribute('position');
 for(let i=0;i<p.count;i++)p.setY(i,compactY(p.getY(i)));
 p.needsUpdate=true;const n=o.geometry.getAttribute('normal');if(n){const v=new T.Vector3();for(let i=0;i<n.count;i++){v.set(n.getX(i),n.getY(i)/(p.getY(i)>legCut&&p.getY(i)<compactY(pelvisCut)?legScale:p.getY(i)>=compactY(pelvisCut)&&p.getY(i)<compactY(neckCut)?torsoScale:1),n.getZ(i)).normalize();n.setXYZ(i,v.x,v.y,v.z);}n.needsUpdate=true;}o.geometry.computeBoundingSphere();
});
// Explicitly refresh the transformed head and limb hierarchy before rebinding.
 avatar.updateMatrixWorld(true);skeleton.calculateInverses();
avatar.traverse(o=>{if(o.isSkinnedMesh)o.bind(skeleton);});
 // Capture actual rigid sole geometry in foot-bone space after compaction.
 // Sampling these vertices needs no skinning or whole-avatar bounding box per frame.
 const soleContacts=[];
 avatar.traverse(o=>{
  if(!o.isSkinnedMesh||!o.userData.soleSide)return;
  const foot=joints[o.userData.soleSide].foot;
  const toFoot=foot.matrixWorld.clone().invert().multiply(o.matrixWorld);
  const p=o.geometry.getAttribute('position'),points=[];
  for(let i=0;i<p.count;i++)points.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(toFoot));
  soleContacts.push({foot,points});
 });
 // Per-foot sole heights distinguish stance from swing even when the ankle
 // rises during toe-off. Used by the isolated walking calibration only.
 function soleSupportHeights(){
  avatar.updateWorldMatrix(true,true);
  const heights={left:Infinity,right:Infinity};
  for(const {foot,points} of soleContacts){
   const side=foot.name.startsWith('left_')?'left':'right',e=foot.matrixWorld.elements;
   for(const p of points)heights[side]=Math.min(heights[side],e[1]*p.x+e[5]*p.y+e[9]*p.z+e[13]);
  }
  return heights;
 }
 function soleGroundY(){
  avatar.updateWorldMatrix(true,true);
  let min=Infinity;
  for(const {foot,points} of soleContacts){const e=foot.matrixWorld.elements;for(const p of points)min=Math.min(min,e[1]*p.x+e[5]*p.y+e[9]*p.z+e[13]);}
  return min;
 }
// P143: named attachment sockets are created after proportion remapping.
 // Socket transforms remain bone-local; props are owned by the calling game.
const sockets=Object.create(null),attachments=new Map();
function makeSocket(name,parent,x=0,y=0,z=0){
 const socket=new T.Group();socket.name='socket_'+name;socket.position.set(x,y,z);parent.add(socket);sockets[name]=socket;
}
const gripScale=gece?1.13:1.19;
for(const side of ['left','right']){
 const hand=bones.find(b=>b.name===side+'_hand');
 makeSocket(side+'_grip',hand,0,-.040*gripScale*legScale,.036*gripScale);
 makeSocket(side+'_wrist',hand);
}
makeSocket('head',headBone,0,gece?.223:.20,0);
makeSocket('back',chestBone,0,-.045,-.17);
Object.freeze(sockets);
function detachProp(name){
 const prop=attachments.get(name);if(!prop)return null;
 if(prop.parent===sockets[name])prop.removeFromParent();attachments.delete(name);return prop;
}
function attachProp(name,prop,options={}){
 const socket=sockets[name];
 if(!socket||!prop?.isObject3D||prop===avatar)throw new TypeError('Invalid avatar attachment');
 for(let p=socket;p;p=p.parent)if(p===prop)throw new TypeError('Attachment would create a cycle');
 if(!options||typeof options!=='object')throw new TypeError('Invalid attachment options');
 for(const key of ['position','rotation','scale']){
  const value=options[key];
  if(value!==undefined&&(!Array.isArray(value)||value.length!==3||!value.every(Number.isFinite)||(key==='scale'&&value.some(n=>n<=0))))throw new TypeError('Invalid attachment '+key);
 }
 for(const [key,value] of attachments)if(value===prop)detachProp(key);
 // P145: optional socket-local alignment, validated before replacing the existing prop.
 detachProp(name);socket.add(prop);
 if(options.position)prop.position.fromArray(options.position);
 if(options.rotation)prop.rotation.set(...options.rotation);
 if(options.scale)prop.scale.fromArray(options.scale);
 attachments.set(name,prop);return prop;
}
function getProp(name){
 const prop=attachments.get(name);return prop?.parent===sockets[name]?prop:null;
}
function clearProps(){const removed=[];for(const name of [...attachments.keys()]){const prop=detachProp(name);if(prop)removed.push(prop);}return removed;}
function socketWorldMatrix(name,target=new T.Matrix4()){
 const socket=sockets[name];if(!socket)return null;
 socket.updateWorldMatrix(true,false);return target.copy(socket.matrixWorld);
}
const rig=Object.freeze({character,bones,skeleton,joints,root:bodyBones,pelvis:pelvisBone,spine:spineBone,chest:chestBone,neck:neckBone,head:headBone,sockets,attachProp,detachProp,getProp,clearProps,socketWorldMatrix});

// Standalone skeletal pose application; activity props remain the responsibility of the caller.
const rest=bones.map(b=>b.quaternion.clone()),restRoot=bodyBones.position.clone();
const euler=new T.Euler(0,0,0,'XYZ'),delta=new T.Quaternion(),offset=new T.Vector3(),axis=new T.Vector3(1,0,0);
// P142: independent finger curl and opposing thumb, retaining legacy scalar grip.
const entries=bones.map((bone,i)=>{
 const digit=bone.name.match(/_finger_(tip_)?([0-3])$/),thumb=bone.name.endsWith('_thumb');
 const factor=digit?(digit[1]?[.86,.98,1.03,1.10]:[.72,.80,.88,.94])[Number(digit[2])]:thumb?.48:0;
 return {bone,rest:rest[i],factor,thumb,side:bone.name.startsWith('left_')?'left':'right'};
});
const zero=[0,0,0];
// P99: compensate upper-body motion for the larger premium head and softer silhouette.
// Preserve the shared locomotion contract: root, leg IK, contact timing and grip are unchanged.
function premiumJoint(name,angle,airMix=0){
 const [x,y,z]=angle;
 // P137: stabilize the heavier chibi head in flight while preserving authored leg poses.
 // P138: blend airborne compensation rather than snapping at the phase boundary.
 if(name==='head')return [x*T.MathUtils.lerp(.82,.72,airMix),y*.92,z*T.MathUtils.lerp(.72,.58,airMix)];
 if(name==='neck')return [x*T.MathUtils.lerp(.92,.82,airMix),y,z*T.MathUtils.lerp(.88,.76,airMix)];
 if(name==='chest')return [x,y*.90,z*.85];
 if(name.endsWith('_shoulder'))return [x*T.MathUtils.lerp(gece?.94:.97,.96,airMix),y,z*T.MathUtils.lerp(.88,.94,airMix)];
 return angle;
}
function applyFace(time){
 const t=Number.isFinite(time)?Math.max(0,time):0,cycle=4.7,phase=(t+(gece?.62:1.21))%cycle;
 const blink=phase<.18?Math.sin(Math.PI*phase/.18)**2:0;
 // Keep the shallow iris within the redesigned eyelid opening during idle gaze.
 const look=Math.sin(t*.83)*.003,vertical=Math.sin(t*.51+.7)*.0015;
 for(const {aperture,gaze,projected,setBlink} of facialEyes){
  if(projected&&setBlink)setBlink(blink);else aperture.scale.y=1-.94*blink;
  gaze.position.set(projected?0:look,projected?0:vertical,0);
 }
}
// P114: retarget original sagittal leg poses to the actual shortened bone lengths.
// Preserve the intended foot orientation and proportionally scale the ankle trajectory.
const legRetarget=new Map();
for(const [side,j] of Object.entries(joints))legRetarget.set(side,{a:-j.knee.position.y,b:-j.foot.position.y,z:j.foot.position.z});
function retargetLegs(pose){
 const angles={...pose.joints};
 for(const [side,{a,b,z}] of legRetarget){
  const hn=side+'_hip',kn=side+'_knee',fn=side+'_foot';
  const h=angles[hn]||zero,k=angles[kn]||zero,f=angles[fn]||zero;
  // Preserve any non-sagittal pose authored by an activity.
  if(Math.abs(h[1])+Math.abs(h[2])+Math.abs(k[1])+Math.abs(k[2])>1e-6)continue;
  const hk=h[0]+k[0],dy=.35*Math.cos(h[0])+.345*Math.cos(hk)-.035*Math.sin(hk);
  const dz=-.35*Math.sin(h[0])-.345*Math.sin(hk)+.035*Math.cos(hk);
  // Raise the pelvis and extend the target by the same amount, retaining
  // planted ankle height. Do not change horizontal stride or contact timing.
  const y=dy*legScale+(pose.golgeLegExtension??0),targetZ=dz*legScale+.035*(1-legScale);
  const B=Math.hypot(b,z),phi=Math.atan2(z,b),r=T.MathUtils.clamp(Math.hypot(y,targetZ),Math.abs(a-B)+.0001,a+B-.0001);
  const bend=Math.acos(T.MathUtils.clamp((r*r-a*a-B*B)/(2*a*B),-1,1));
  const hip=Math.atan2(-targetZ,y)-Math.atan2(B*Math.sin(bend),a+B*Math.cos(bend));
  const knee=bend+phi;
  angles[hn]=[hip,h[1],h[2]];angles[kn]=[knee,k[1],k[2]];angles[fn]=[h[0]+k[0]+f[0]-hip-knee,f[1],f[2]];
 }
 return angles;
}
function applyPose(pose){
 applyFace(pose.faceTime);
 // Optional Gölge-only locomotion refinement. Preserve contact timing and
 // original pose inputs; never apply this to Gece or non-locomotion activities.
 let refined=pose;
 if(!gece&&golgeMotionV1&&pose.contacts&&!pose.phase){
  const joints={...pose.joints};
  // Distinguish the authored walk/run by their elbow flexion, with a smooth
  // weight so transitions do not abruptly switch the correction.
  const elbow=Math.max(Math.abs(joints.left_elbow?.[0]??0),Math.abs(joints.right_elbow?.[0]??0));
  const run=T.MathUtils.smoothstep(elbow,.4,.9);
  for(const side of ['left','right']){
   const key=side+'_shoulder',a=joints[key]||zero;
   joints[key]=[a[0]*T.MathUtils.lerp(.94,1.04,run),a[1],a[2]*1.12];
  }
  const chest=joints.chest||zero;
  joints.chest=[chest[0],chest[1]*.92,chest[2]*.9];
  // Small, bounded rise in ground gait. The same displacement is applied
  // to both root and ankle targets so the foot does not float.
  const extension=T.MathUtils.lerp(.012,.018,run)*T.MathUtils.smoothstep(elbow,.10,.22);
  refined={...pose,joints,golgeLegExtension:extension};
 }
 const retargeted=retargetLegs(refined);
 const rootHeight=Number.isFinite(pose.root?.[1])?pose.root[1]:0;
 const airMix=pose.phase==='air'?T.MathUtils.smoothstep(rootHeight,0,.22):0;
 const gripValue=v=>Number.isFinite(v)?T.MathUtils.clamp(v,0,1):0;
 const grip=gripValue(pose.grip);
 for(const {bone,rest,factor,thumb,side} of entries){
  if(factor){
   const g=gripValue(pose.handGrip?.[side]??grip);
   if(thumb){euler.set(-g*factor,0,(side==='left'?-1:1)*g*.16);delta.setFromEuler(euler);}
   else delta.setFromAxisAngle(axis,-g*factor);
  }
  else{const a=retargeted[bone.name]||zero;euler.set(...premiumJoint(bone.name,a,airMix));delta.setFromEuler(euler);}
  bone.quaternion.copy(rest).multiply(delta);
 }
 bodyBones.position.copy(restRoot).add(offset.fromArray(pose.root));
 // Existing gait IK uses the original leg lengths. Scale vertical and forward root
 // displacement only for ground locomotion; preserve full jump height.
 if(pose.phase!=='air')bodyBones.position.y=restRoot.y+(pose.root[1]??0)*legScale+(refined.golgeLegExtension??0);
}
function dispose(){
 // Caller-owned prop resources must not be disposed with the avatar.
 clearProps();
 const geometries=new Set(),materials=new Set();
 avatar.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);});
 avatar.removeFromParent();skeleton.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}
return Object.freeze({...rig,avatar,applyPose,dispose,soleGroundY,soleSupportHeights,...(headV1?{headRevision:'golge-v4',setHeadBlink(value){const v=T.MathUtils.clamp(Number.isFinite(value)?value:0,0,1);for(const eye of facialEyes)eye.setBlink(v);},headAudit(){return facialEyes.map(eye=>eye.audit());}}:{})});
}

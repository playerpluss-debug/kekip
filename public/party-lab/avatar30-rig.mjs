// Reusable Avatar 30 geometry and skeleton; no DOM or renderer ownership.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createGeceSculpt} from './gece-sculpt.mjs';
export function createAvatar30Rig(character='golge', {faceModel='sculpt'}={}){
character=character==='gece'?'gece':'golge';const gece=character==='gece';
const mat=(color,roughness=.7)=>new T.MeshStandardMaterial({color,roughness,metalness:0});
// City palette: soft skin sheen, matte woven fabrics and restrained leather highlights.
const physical=(color,roughness,options={})=>new T.MeshPhysicalMaterial({color,roughness,metalness:0,...options});
// P96: warm diffuse skin, restrained specular response and subtle sculpt tint.
// Per-vertex colour on the head keeps blush integrated without floating decals.
const skinTone=gece?0xf5ad9d:0xdcb09a;
// P111: soft dielectric skin response, with a subtle warm grazing-light lobe.
const skin=physical(skinTone,gece?.57:.76,{specularIntensity:gece?.38:.26,ior:1.38,sheen:gece?.40:.16,sheenColor:0xffc3b2,sheenRoughness:.79,clearcoat:gece?.06:0,clearcoatRoughness:.65});
const faceSkin=skin.clone();faceSkin.vertexColors=true;
const lip=physical(gece?0xa86970:0xa66e68,.79,{specularIntensity:.21}),ear=physical(gece?0xca968b:0xc69281,.83,{specularIntensity:.18,ior:1.38});
const shirt=physical(gece?0xb19bd5:0x82719d,.87,{sheen:.48,sheenColor:0xc4b1e1,sheenRoughness:.90,specularIntensity:.25});
const trim=physical(gece?0x66547e:0x493c62,.93,{sheen:.4,sheenColor:0xa998c4,specularIntensity:.2});
const pants=physical(gece?0x504760:0x403b54,.89,{sheen:.28,sheenColor:0x8b81ad,specularIntensity:.20});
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
 const rows=[[.820,.205,.132,.122],[.86,.211,.148,.141],[.92,.193,.145,.135],[.99,.170,.129,.115],[1.06,.157,.122,.110],[1.13,.172,.147,.127],[1.21,.191,.166,.139],[1.28,.188,.151,.141],[1.33,.165,.121,.120],[1.38,.123,.088,.089],[1.44,.077,.067,.065]];
 let i=0;while(i<rows.length-2&&y>rows[i+1][0])i++;
 const a=rows[i],b=rows[i+1],t=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
 const sample=k=>{const p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+2)],d=b[0]-a[0],m=(b[k]-p[k])/(b[0]-p[0])*d,n=(q[k]-a[k])/(q[0]-a[0])*d;return (2*t**3-3*t*t+1)*a[k]+(t**3-2*t*t+t)*m+(-2*t**3+3*t*t)*b[k]+(t**3-t*t)*n;};
 const w=sample(1),depth=sample(z>=0?2:3);
 const radial=(Math.sqrt((x/w)**2+(z/depth)**2)-1)*Math.min(w,depth);
 const drape=.0035*Math.cos(24*x+38*y)*Math.exp(-((y-.92)**2)/.007);
 let d=-smoothMin(-(radial+drape),-(.823-y),.012);
 d=-smoothMin(-d,-(y-1.44),.009);
 for(const side of [-1,1]){
  const sx=side*x-.166,sy=y-1.257,c=Math.cos(.31),sn=Math.sin(.31);
  d=smoothMin(d,ellipsoid(c*sx+sn*sy,-sn*sx+c*sy,z,0,0,0,.062,.106,.071),.055);
  d=smoothMin(d,ellipsoid(x,y,z,side*.188,1.194,0,.058,.080,.065),.030);
 }
 return d;
}
const torso=implicitSurface(gece?geceBodyField:shirtField,shirt);
// Cloth tint follows the sculpted normal, avoiding texture downloads and extra draw calls.
function clothTint(surface,material){const p=surface.geometry.getAttribute('position'),n=surface.geometry.getAttribute('normal'),c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const shade=.96+.04*Math.max(0,n.getY(i)),fold=.025*Math.sin(p.getY(i)*47+Math.abs(p.getX(i))*15);c.set([shade+fold,shade+fold,Math.min(1,shade+fold+.012)],i*3);}surface.geometry.setAttribute('color',new T.BufferAttribute(c,3));material.vertexColors=true;}
clothTint(torso,shirt);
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
const collar=sectionCurve(([[1.397,.100,.081],[1.408,.111,.090],[1.421,.109,.089],[1.435,.098,.080],[1.441,.091,.075]]).map(([y,x,z])=>[y,x*(gece?.88:1),z*(gece?.91:1)]),trim);

// P107: flared neck base and rounded under-jaw connection, weighted across chest and neck.
const neckSurface=sectionCurve(gece?[[1.34,.001,.001],[1.365,.106,.086],[1.40,.096,.080],[1.445,.078,.067],[1.49,.076,.069],[1.535,.087,.078],[1.58,.104,.084],[1.62,.093,.077],[1.66,.001,.001]]:[[1.34,.001,.001],[1.375,.118,.096],[1.40,.111,.093],[1.435,.093,.080],[1.475,.086,.078],[1.515,.089,.081],[1.55,.100,.087],[1.59,.115,.095],[1.64,.078,.070],[1.66,.001,.001]],skin);
// P119: compact pelvis silhouette, nested under the shirt rather than a protruding belt.
const pelvisCloth=sectionCurve(gece?[[.675,.001,.001],[.70,.158,.104],[.735,.203,.127],[.78,.217,.139],[.82,.216,.141],[.86,.200,.130],[.90,.174,.113],[.925,.001,.001]]:[[.675,.001,.001],[.70,.155,.100],[.735,.198,.116],[.78,.209,.129],[.82,.207,.132],[.86,.199,.126],[.90,.182,.115],[.925,.001,.001]],pants);
const irisRim=mat(gece?0x26483f:0x382b25,.52),irisLight=mat(gece?0x78ac91:0xb18b62,.48);
const lash=mat(0x513641,.85),glint=new T.MeshBasicMaterial({color:0xfff6ed});
const head=new T.Group();headBone.add(head);head.scale.set(gece?1.10:1.23,gece?1.22:1.12,gece?1.25:1.15);head.position.y=gece?.035:-.065;
// P90: sculpted continuous head, with distinct jaw silhouettes and subtle cheek volume.
// Keep feature attachment coordinates and head bone unchanged for the next face pass.
let headSurface=sectionCurve(gece?
 [[-.25,.001,.001],[-.244,.082,.084],[-.227,.139,.132],[-.195,.182,.164],[-.15,.218,.188],[-.095,.238,.202],[-.035,.246,.207],[.045,.258,.216],[.105,.258,.214],[.165,.244,.202],[.215,.207,.174],[.252,.151,.129],[.276,.085,.075],[.285,.001,.001]]:
 [[-.25,.001,.001],[-.244,.096,.086],[-.227,.154,.133],[-.195,.194,.163],[-.15,.217,.185],[-.095,.234,.199],[-.035,.249,.208],[.045,.260,.216],[.105,.259,.213],[.165,.243,.199],[.215,.205,.171],[.253,.148,.126],[.277,.083,.073],[.286,.001,.001]],skin,head,64);
// P147: Gece prototype uses an independently authored front/back contour cage.
// Separate horizontal facial depth and rear skull depth at each anatomical landmark.
if(gece&&faceModel==='legacy'){
 // Latitude cage: exact shared poles, round crown and an anterior chin.
 // Width/depth coefficients multiply sin(latitude), not linear-height radii.
 const rows=[[0,.296,.218,.140,.088],[.12,.307,.231,.170,.062],[.25,.287,.237,.195,.026],[.50,.274,.239,.216,.014],[.70,.290,.267,.229,.008],[.88,.308,.272,.234,.002],[1,.310,.257,.227,-.005]];
 function sample(u,k){
  let i=0;while(i<rows.length-2&&u>rows[i+1][0])i++;
  const a=rows[i],b=rows[i+1],p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+2)],d=b[0]-a[0],t=T.MathUtils.clamp((u-a[0])/d,0,1),m=(b[k]-p[k])/(b[0]-p[0])*d,n=(q[k]-a[k])/(q[0]-a[0])*d;
  return (2*t**3-3*t*t+1)*a[k]+(t**3-2*t*t+t)*m+(-2*t**3+3*t*t)*b[k]+(t**3-t*t)*n;
 }
 const v=[0,-.250,rows[0][4]],idx=[],N=112,M=112;
 for(let i=1;i<M;i++){const p=Math.PI*i/M,u=(1-Math.cos(p))/2,rad=Math.sin(p),y=-.250+.535*u;
  const rx=rad*sample(u,1),zc=sample(u,4);
  for(let j=0;j<N;j++){const t=j/N*Math.PI*2,sn=Math.sin(t);v.push(rx*Math.cos(t),y,zc+rad*sample(u,sn>=0?2:3)*sn);}
 }
 const top=v.length/3;v.push(0,.285,rows[rows.length-1][4]);
 for(let j=0;j<N;j++){const k=(j+1)%N;idx.push(0,1+j,1+k);}
 for(let i=0;i<M-2;i++)for(let j=0;j<N;j++){const a=1+i*N+j,b=1+i*N+(j+1)%N,c=b+N,d=a+N;idx.push(a,d,b,b,d,c);}
 const last=1+(M-2)*N;for(let j=0;j<N;j++)idx.push(last+j,top,last+(j+1)%N);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();
 headSurface.removeFromParent();headSurface.geometry.dispose();headSurface=mesh(geo,skin,head);
}
if(gece&&faceModel!=='legacy'){
 const geo=createGeceSculpt(T);
 headSurface.removeFromParent();headSurface.geometry.dispose();headSurface=mesh(geo,skin,head);
}
headSurface.material=faceSkin;
const facePositions=headSurface.geometry.getAttribute('position');
const faceColors=new Float32Array(facePositions.count*3);
const neutralTint=new T.Color(0xffffff),cheekTint=new T.Color(gece?0xff938e:0xffb8b4),warmTint=new T.Color(0xffd9c9),eyeTint=new T.Color(0xe4bdb9),jawTint=new T.Color(0xf1d1bf);
const tint=new T.Color();
for(let i=0;i<facePositions.count;i++){
 const x=facePositions.getX(i),y=facePositions.getY(i),z=facePositions.getZ(i);
 // P131: reshape temples and forehead as a continuous cranial surface.
 const front=T.MathUtils.smoothstep(z,.035,.16);
 const forehead=Math.exp(-Math.pow((y-.128)/.085,2));
 const temporal=Math.exp(-Math.pow((y-.026)/.083,2))*T.MathUtils.smoothstep(Math.abs(x),.17,.25);
 facePositions.setX(i,x*(1-.025*temporal+.018*forehead));
 const cheek=Math.exp(-Math.pow((Math.abs(x)-(gece?.148:.149))/(gece?.075:.060),2)-Math.pow((y+(gece?.116:.103))/(gece?.043:.048),2));
 const temple=Math.exp(-Math.pow((Math.abs(x)-.185)/.05,2)-Math.pow((y-.045)/.065,2));
 const noseWarm=Math.exp(-Math.pow(x/(gece?.031:.056),2)-Math.pow((y+(gece?.104:.073))/(gece?.025:.055),2));
 const eyeShade=Math.exp(-Math.pow((Math.abs(x)-(gece?.127:.11))/.077,2)-Math.pow((y+.015)/.046,2));
 const jawShade=Math.exp(-Math.pow((y+.205)/.06,2));
 tint.copy(neutralTint).lerp(cheekTint,front*cheek*(gece?.48:.29)).lerp(warmTint,front*noseWarm*(gece?.28:.24)).lerp(eyeTint,front*eyeShade*(gece?.17:.09)).lerp(jawTint,jawShade*.12);
 if(gece){
  // Local ambient occlusion and warm dermal tint, independent of world lighting.
  const underBrow=front*Math.exp(-Math.pow((Math.abs(x)-.127)/.085,2)-Math.pow((y-.025)/.028,2));
  const lowerJaw=Math.exp(-Math.pow((y+.226)/.037,2));
  const earRoot=Math.exp(-Math.pow((Math.abs(x)-.25)/.035,2)-Math.pow((y+.106)/.065,2));
  const ambientOcclusion=1-.10*underBrow-.055*lowerJaw-.045*earRoot;
  tint.multiplyScalar(ambientOcclusion);
  tint.lerp(new T.Color(0xffc0b7),.13*lowerJaw);
 }
 tint.toArray(faceColors,i*3);
 // P104: sculpt a continuous facial mask rather than stacking spherical features.
 // Paired orbital recesses, cheek pads, brow ridge and muzzle transition.
 const ax=Math.abs(x);
 const orbit=Math.exp(-Math.pow((ax-(gece?.127:.109))/(gece?.084:.071),2)-Math.pow((y-(gece?-.046:.022))/(gece?.061:.055),2));
 const browRidge=Math.exp(-Math.pow((ax-(gece?.127:.110))/.084,2)-Math.pow((y-(gece?.100:.087))/.032,2));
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
 const noseTip=gece?Math.exp(-Math.pow(Math.hypot(x/.029,(y+.109)/.019),2.4)):Math.exp(-Math.pow(x/.033,2)-Math.pow((y+.074)/.027,2));
 const noseRoot=Math.exp(-Math.pow(x/.026,2)-Math.pow((y+.028)/.06,2));
 // P149: separate the nasal bridge, tip, alar wings and philtrum in Gece's facial mesh.
 const alar=Math.exp(-Math.pow((ax-.022)/.015,2)-Math.pow((y+(gece?.105:.079))/.016,2));
 const nostril=Math.exp(-Math.pow((ax-.019)/.009,2)-Math.pow((y+(gece?.114:.091))/.008,2));
 const philtrum=Math.exp(-Math.pow(x/.012,2)-Math.pow((y+(gece?.126:.112))/.016,2));
 const chinPad=Math.exp(-Math.pow(x/.080,2)-Math.pow((y+.195)/.027,2));
 if(gece&&z>0){
  const mouthU=T.MathUtils.clamp(x/.047,-1,1);
  const lipTint=front*Math.exp(-Math.pow((y+.155-.017*mouthU*mouthU+.004)/.012,2))*Math.exp(-Math.pow(x/.045,4));
  const shade=front*(.23*nostril+.004*philtrum);
  faceColors[i*3]*=1-.018*lipTint;faceColors[i*3+1]*=1-.11*lipTint-.09*noseWarm*front;faceColors[i*3+2]*=1-.09*lipTint-.04*noseWarm*front;
  faceColors[i*3]*=1-shade;faceColors[i*3+1]*=1-shade;faceColors[i*3+2]*=1-shade;
 }
 if(z<0)facePositions.setZ(i,z+rear*crown*(gece?.008:.042));
 else facePositions.setZ(i,z+front*(.009*forehead+.012*facePlane+(gece?.007:.019)*cheek-.008*temple-(gece?.016:.018)*orbit+(gece?.015:.009)*browRidge+(gece?.027:.023)*lowerCheek+(gece?.024:.017)*muzzle+(gece?.023:.023)*chin+(gece?.004:.012)*bridge+.006*lipVolume-.004*mouthCorner-.003*nasolabial+(gece?.030:.025)*noseTip+(gece?.010:.008)*noseRoot+(gece?   .009*alar-.0025*nostril-.0005*philtrum+.013*chinPad:0)));
}
headSurface.geometry.setAttribute('color',new T.BufferAttribute(faceColors,3));
facePositions.needsUpdate=true;headSurface.geometry.computeVertexNormals();headSurface.geometry.computeBoundingSphere();
const faceIndex=headSurface.geometry.index.array;
const faceCell=.025,faceBins=new Map(),faceKey=(x,y)=>x+':'+y;
for(let i=0;i<faceIndex.length;i+=3){const ids=[faceIndex[i],faceIndex[i+1],faceIndex[i+2]],xs=ids.map(k=>facePositions.getX(k)),ys=ids.map(k=>facePositions.getY(k));for(let x=Math.floor(Math.min(...xs)/faceCell);x<=Math.floor(Math.max(...xs)/faceCell);x++)for(let y=Math.floor(Math.min(...ys)/faceCell);y<=Math.floor(Math.max(...ys)/faceCell);y++){const key=faceKey(x,y);if(!faceBins.has(key))faceBins.set(key,[]);faceBins.get(key).push(i);}}
function surfaceZ(x,y){
 let best=-Infinity;
 for(const i of (faceBins.get(faceKey(Math.floor(x/faceCell),Math.floor(y/faceCell)))||[])){
  const a=faceIndex[i],b=faceIndex[i+1],c=faceIndex[i+2];
  const ax=facePositions.getX(a),ay=facePositions.getY(a),bx=facePositions.getX(b),by=facePositions.getY(b),cx=facePositions.getX(c),cy=facePositions.getY(c);
  const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
  if(Math.abs(d)<1e-10)continue;
  const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d,w=1-u-v;
  if(Math.min(u,v,w)<-1e-6)continue;
  best=Math.max(best,u*facePositions.getZ(a)+v*facePositions.getZ(b)+w*facePositions.getZ(c));
 }
 return Number.isFinite(best)?best:.18;
}

// P148: project Gece's entire eye opening onto the sculpted facial surface.
// The eye is a shallow continuous patch, not a rotated protruding sphere.
function createGeceEye(side){
 const cx=side*.127,cy=-.046,cz=surfaceZ(cx,cy);
 const eye=new T.Group();eye.position.set(cx,cy,cz);eye.userData.facialDynamic=true;head.add(eye);
 const aperture=new T.Group(),gaze=new T.Group();eye.add(aperture);aperture.add(gaze);
 const N=96,R=30,ex=.081,ey=.064;
 const localZ=(x,y)=>surfaceZ(cx+x,cy+y)-cz;
 // A shared almond aperture with lifted outer corner and soft upper arch.
 function outline(t){
  const c=Math.cos(t),sn=Math.sin(t),x=ex*c;
  return [x,ey*sn*(sn>0?.97:.92)*(1-.13*c*c)+side*x*.05];
 }
 const boundary=Array.from({length:N},(_,j)=>{const [x,y]=outline(j*2*Math.PI/N);return [x,y,localZ(x,y)];});
 // Interpolate a smooth orbital plane from the opening, with limited central relief.
 const slope=(localZ(ex*.7,0)-localZ(-ex*.7,0))/(1.4*ex);
 function cap(x,y,q,edge){
  const w=1-q*q,skinZ=localZ(x,y),plane=slope*x+.008;
  const target=edge*q*q+plane*w+.010*w;
  return skinZ+.0015+T.MathUtils.clamp(target-skinZ,0,.010)*T.MathUtils.smoothstep(w,0,.35);
 }
 const v=[],c=[],idx=[];
 const dark=new T.Color(0x102c21),mid=new T.Color(0x376b49),inner=new T.Color(0xa3c877),black=new T.Color(0x111814),sclera=new T.Color(0xfff9f4),corner=new T.Color(0xe7b7ad);
 function eyeColor(x,y,q){
  const xx=x+side*.002,yy=y-.004,ir=Math.hypot(xx/.052,yy/.059),ang=Math.atan2(yy,xx);
  const color=sclera.clone().lerp(corner,.16*T.MathUtils.smoothstep(q,.76,1));color.multiplyScalar(1-.16*T.MathUtils.smoothstep(y,.016,.055));
  if(ir<1.02){
   const iris=inner.clone().lerp(mid,T.MathUtils.smoothstep(ir,.50,.83)).lerp(dark,T.MathUtils.smoothstep(ir,.82,1));
   const fibre=.96+.06*Math.sin(ang*37+ir*8)*Math.cos(ang*19-ir*3);
   iris.multiplyScalar(fibre*(1-.75*T.MathUtils.smoothstep(y,-.028,.044)));
   iris.lerp(black,1-T.MathUtils.smoothstep(ir,.54,.59));
   color.lerp(iris,1-T.MathUtils.smoothstep(ir,.98,1.02));
  }
  return color;
 }
 // One center vertex, no collapsed rings.
 v.push(0,0,cap(0,0,0,0));let col=eyeColor(0,0,0);c.push(col.r,col.g,col.b);
 for(let i=1;i<=R;i++)for(let j=0;j<N;j++){
  const q=i/R,[bx,by,bz]=boundary[j],x=bx*q,y=by*q;
  v.push(x,y,cap(x,y,q,bz));col=eyeColor(x,y,q);c.push(col.r,col.g,col.b);
 }
 for(let j=0;j<N;j++)idx.push(0,1+j,1+(j+1)%N);
 for(let i=1;i<R;i++)for(let j=0;j<N;j++){const a=1+(i-1)*N+j,b=1+(i-1)*N+(j+1)%N,d=a+N,e=b+N;idx.push(a,d,e,a,e,b);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(idx);geo.computeVertexNormals();
 mesh(geo,physical(0xffffff,.22,{vertexColors:true,specularIntensity:.35,clearcoat:.26,clearcoatRoughness:.16}),gaze);
 // Locate reflections on the actual triangulated eye surface.
 const eyeRay=new T.Raycaster(),rayDir=new T.Vector3(0,0,-1);
 const eyeMesh=gaze.children[0];eyeMesh.updateWorldMatrix(true,false);
 function eyeZ(x,y){
  const p=eyeMesh.localToWorld(new T.Vector3(x,y,1)),d=rayDir.clone().transformDirection(eyeMesh.matrixWorld);
  eyeRay.set(p,d);const hit=eyeRay.intersectObject(eyeMesh,false)[0];
  return hit?eyeMesh.worldToLocal(hit.point.clone()).z:localZ(x,y)+.009;
 }
 for(const [x,y,rx,ry] of [[.016,.026,.0095,.011],[-.018,-.020,.005,.0045]])oval(gaze,glint,x,y,eyeZ(x,y)+.0014,rx,ry,.0008);
 // A true rolled eyelid band: inner edge follows the opening, outer edge merges into skin.
 const lidV=[],lidC=[],lidI=[],L=8;
 const lidBase=new T.Color(0xffffff),lidPink=new T.Color(0xb97568);
 for(let k=0;k<=L;k++)for(let j=0;j<N;j++){
  const t=j*2*Math.PI/N,[x,y,z]=boundary[j],u=k/L,upper=Math.max(0,Math.sin(t));
  const width=(.003+.013*upper)*Math.pow(Math.abs(Math.sin(t)),.8)+.001;
  const nx=Math.cos(t),ny=Math.sin(t),xx=x+nx*width*u,yy=y+ny*width*u;
  const roll=.0025*Math.sin(Math.PI*u)*(.15+.85*upper);
  lidV.push(xx,yy,localZ(xx,yy)+.0017*(1-u)+roll-.0012*u);
  const tint=lidBase.clone().lerp(lidPink,(.06+.27*upper)*Math.pow(1-u,2));lidC.push(tint.r,tint.g,tint.b);
 }
 for(let k=0;k<L;k++)for(let j=0;j<N;j++){const a=k*N+j,b=k*N+(j+1)%N,d=a+N,e=b+N;lidI.push(a,d,e,a,e,b);}
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lidV,3));lg.setAttribute('color',new T.Float32BufferAttribute(lidC,3));lg.setIndex(lidI);lg.computeVertexNormals();mesh(lg,faceSkin,aperture);
 // Surface-following tapered upper liner and eyebrow, independent of the sclera.
 function ribbon(path,width,material,parent,offset){
  const p=[],ii=[],steps=48;
  for(let i=0;i<=steps;i++){const u=i/steps,[x,y]=path(u),w=width(u);for(const k of [-1,1]){const yy=y+k*w*.5;p.push(x,yy,localZ(x,yy)+offset);}}
  for(let i=0;i<steps;i++){const a=i*2,forward=p[(a+2)*3]>=p[a*3];if(forward)ii.push(a,a+2,a+1,a+1,a+2,a+3);else ii.push(a,a+1,a+2,a+1,a+3,a+2);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ii);g.computeVertexNormals();mesh(g,material,parent);
 }
 const liner=physical(0x2d1a19,.76);
 ribbon(u=>outline(Math.PI*(1-u)),u=>.0015+.013*Math.sin(Math.PI*u)**.72+.015*Math.sin(Math.PI*u)**.48*Math.max(0,side*(2*u-1)),liner,aperture,.005);
 for(let k=0;k<3;k++){
  const t=side>0?.14+k*.18:Math.PI-.14-k*.18,[x,y]=outline(t);
  ribbon(u=>[x+side*(.021-k*.004)*u,y+.006*u+.009*u*u],u=>.013*(1-u)**1.2+.0003,liner,aperture,.006);
 }
 ribbon(u=>{const x=(u*2-1)*.061;return [x,.104+.016*Math.sin(Math.PI*u)-side*x*.10];},u=>.001+.022*Math.sin(Math.PI*u)**.45*(1-.37*side*(2*u-1)),brow,eye,.003);
 return {aperture,gaze,projected:true};
}
// P150: sculpt the pinna as a continuous closed surface with a recessed concha.
function createGeceEar(side){
 const group=new T.Group();group.position.set(side*.262,-.109,.041);group.rotation.y=side*.58;head.add(group);
 const verts=[],colors=[],indices=[],N=64,M=48;
 const base=new T.Color(0xffffff),recess=new T.Color(0xe9937b);
 for(let i=0;i<=M;i++){
  const p=Math.PI*i/M,r=Math.sin(p),f=Math.cos(p);
  for(let j=0;j<N;j++){
   const t=j/N*Math.PI*2,u=r*Math.cos(t),v=r*Math.sin(t);
   const x=side*(.003+.062*u*(1+.11*v)+.004*v),y=.066*v;
   const concha=Math.exp(-(((u-.08)/.54)**2)-((v+.05)/.62)**2);
   const helix=Math.exp(-(((r-.77)/.17)**2));
   const antihelix=Math.exp(-(((u-.35+.17*v)/.15)**2)-((v-.13)/.51)**2);
   const tragus=Math.exp(-(((u+.48)/.16)**2)-((v+.17)/.23)**2);
   const lobule=Math.exp(-(((u+.04)/.45)**2)-((v+.68)/.26)**2);
   const front=f>0?T.MathUtils.smoothstep(f,0,.30)*(.015*helix-.019*concha+.010*antihelix+.014*tragus+.011*lobule):0;
   const z=(f>0?.027:.026)*f+front;
   verts.push(x,y,z);
   const c=base.clone().lerp(recess,Math.max(0,f)*concha*.79);colors.push(c.r,c.g,c.b);
  }
 }
 for(let i=0;i<M;i++)for(let j=0;j<N;j++){
  const a=i*N+j,b=i*N+(j+1)%N,c=b+N,d=a+N;
  if(side>0)indices.push(a,d,b,b,d,c);else indices.push(a,b,d,b,c,d);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 mesh(g,faceSkin,group);
}
const facialEyes=[];
for(const s of [-1,1]){
 if(gece){createGeceEar(s);facialEyes.push(createGeceEye(s));continue;}
 // P92: overlapping outer ear and inset concha; no detached ear geometry.
 const earGroup=new T.Group();earGroup.position.set(s*.239,-.052,-.008);earGroup.rotation.z=-s*.12;earGroup.rotation.y=s*.25;head.add(earGroup);
 oval(earGroup,skin,s*.010,0,0,gece?.034:.037,gece?.049:.052,.035);
 oval(earGroup,ear,s*.017,.002,.027,.018,.030,.009);
 oval(earGroup,skin,s*.005,-.019,.027,.015,.017,.012);
 // P91: readable, almond-shaped eyes with curved lids and layered iris.
 const eye=new T.Group();eye.position.set(s*(gece?.108:.106),gece?.023:.021,.201);eye.rotation.y=s*.38;eye.position.z-=gece?.007:.019;head.add(eye);
 eye.userData.facialDynamic=true;
 const aperture=new T.Group(),gaze=new T.Group();eye.add(aperture);aperture.add(gaze);
 facialEyes.push({aperture,gaze});
 // P132: softer almond silhouette and expressive upper eyelid.
 const ex=gece?.081:.075,ey=gece?.061:.053;
 // P105: recessed sclera with a skin-coloured orbital surround and a defined lid edge.
 // P117: low-profile eye assembly, with the surround buried in the orbital socket.
 oval(eye,skin,0,0,-.018,ex*1.09,ey*1.12,.021);
 const sclera=oval(aperture,white,0,0,-.007,ex,ey,.017);
 // Shape the outer eye corners without increasing projection.
 const ep=sclera.geometry.getAttribute('position');for(let i=0;i<ep.count;i++){const x=ep.getX(i),y=ep.getY(i);ep.setY(i,y*(1-.16*x*x)+s*x*.06);}ep.needsUpdate=true;sclera.geometry.computeVertexNormals();
 // P124: continuous radial iris relief with a dark limbal ring and warm inner fibres.
 // One curved mesh replaces stacked coloured iris/pupil ellipsoids.
 const irisR=gece?.047:.043,irisGeo=new T.BufferGeometry();
 const ip=[],ic=[],ii=[],N=64,R=12;
 const dark=new T.Color(gece?0x24483d:0x38251b),mid=new T.Color(gece?0x639b76:0x9e7044),inner=new T.Color(gece?0xa9c983:0xd4a76b),black=new T.Color(0x211b24);
 for(let r=0;r<=R;r++)for(let j=0;j<N;j++){
  const q=r/R,t=j/N*Math.PI*2,rr=irisR*q;
  ip.push(rr*Math.cos(t),.002+rr*Math.sin(t),.013-.005*q*q);
  const fibre=.5+.5*Math.sin(t*23+q*11)*Math.cos(t*37-q*7);
  const c=q<.42?black.clone():inner.clone().lerp(mid,T.MathUtils.smoothstep(q,.42,.85)).lerp(dark,T.MathUtils.smoothstep(q,.82,1));
  if(q>=.42)c.multiplyScalar(.90+.18*fibre);
  ic.push(c.r,c.g,c.b);
 }
 for(let r=0;r<R;r++)for(let j=0;j<N;j++){const a=r*N+j,b=r*N+(j+1)%N,c=b+N,d=a+N;ii.push(a,d,c,a,c,b);}
 irisGeo.setAttribute('position',new T.Float32BufferAttribute(ip,3));irisGeo.setAttribute('color',new T.Float32BufferAttribute(ic,3));irisGeo.setIndex(ii);irisGeo.computeVertexNormals();
 mesh(irisGeo,physical(0xffffff,.42,{vertexColors:true,specularIntensity:.28}),gaze);
 oval(gaze,glint,-.014,.019,.015,.009,.010,.0015);
 oval(gaze,glint,.015,-.012,.014,.004,.004,.0015);
 function arc(points,radius,material,parent=aperture){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),16,radius,6,false),material,parent);}
 const upper=[[-ex*.97,.004-s*.004,-.004],[-ex*.68,ey*.77-s*.003,.004],[0,ey*.99,.006],[ex*.68,ey*.77+s*.003,.004],[ex*.97,.004+s*.004,-.004]];
 arc(upper,gece?.008:.0075,skin);
 arc(upper.map(([x,y,z])=>[x,y-.003,z+.004]),gece?.0038:.0032,lash);
 arc([[-ex*.94,-.005,-.004],[-ex*.60,-ey*.78,.004],[0,-ey*.95,.006],[ex*.60,-ey*.78,.004],[ex*.94,-.005,-.004]],.0065,skin);
 arc([[-.053,.072,-.012],[-.030,.084,-.008],[-.004,.088,-.008],[.025,.084,-.010],[.052,.073,-.015]],gece?.005:.0085,brow,eye);
 if(gece)arc([[s*ex*.82,ey*.46,.012],[s*ex*1.02,ey*.63,.010]],.0045,lash);
}
// Nose bridge and tip now belong to the continuous sculpted head surface.
// P106: project the mouth to the actual sculpted face, keeping lip contours flush.
// Sample the front-facing head triangles at a given XY rather than guessing Z.
const smileWidth=gece?.047:.045;
const smilePoints=Array.from({length:9},(_,i)=>{
 const u=i/4-1,x=u*smileWidth,y=-.143+(gece?.016:.013)*u*u;
 return new T.Vector3(x,y,surfaceZ(x,y)+.002);
});
if(!gece)mesh(new T.TubeGeometry(new T.CatmullRomCurve3(smilePoints),20,gece?.0028:.0027,6,false),lip,head);
else {
 // Single tapered smile crease; lip warmth is integrated into the head colors.
 const v=[],idx=[],steps=48;
 for(let k=0;k<=steps;k++){
  const u=k/steps*2-1,x=u*smileWidth,y=-.155+.017*u*u;
  const half=.0019*Math.pow(Math.max(0,1-u*u),.7)+.0002;
  for(const side of [-1,1]){
   const yy=y+side*half;
   v.push(x,yy,surfaceZ(x,yy)+.0018);
  }
 }
 for(let k=0;k<steps;k++){const i=k*2;idx.push(i,i+2,i+1,i+1,i+2,i+3);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
 mesh(g,physical(0x9d5447,.81,{specularIntensity:.12}),head);
}
// P125: tapered lip ribbon conforms to the sculpted face; no detached tubular lower lip.
const lipVerts=[],lipIndices=[],lipColors=[],lipSteps=24;
const lipBase=new T.Color(gece?0xc68886:0xb78175),lipEdge=new T.Color(skinTone);
for(let i=0;i<=lipSteps;i++){
 const u=i/lipSteps*2-1,x=u*smileWidth,y=-.143+(gece?.016:.013)*u*u;
 const taper=Math.pow(Math.max(0,1-u*u),.75);
 for(let j=0;j<5;j++){const v=j/4,yy=y-taper*(.002+.012*v);lipVerts.push(x,yy,surfaceZ(x,yy)+.0015+.003*taper*Math.sin(v*Math.PI));const c=lipBase.clone().lerp(lipEdge,T.MathUtils.smoothstep(v,.48,1));lipColors.push(c.r,c.g,c.b);}
}
for(let i=0;i<lipSteps;i++)for(let j=0;j<4;j++){const a=i*5+j,b=a+5;lipIndices.push(a,a+1,b,b,a+1,b+1);}
const lipGeo=new T.BufferGeometry();lipGeo.setAttribute('position',new T.Float32BufferAttribute(lipVerts,3));lipGeo.setAttribute('color',new T.Float32BufferAttribute(lipColors,3));lipGeo.setIndex(lipIndices);lipGeo.computeVertexNormals();if(!gece)mesh(lipGeo,physical(0xffffff,.78,{vertexColors:true,specularIntensity:.18}),head);else lipGeo.dispose();

// Individual articulated limb nodes, ready for future deformation and animation.
const joints={},continuous=[];
for(const s of [-1,1]){
 const side=s===1?'right':'left';const shoulder=bone(side+'_shoulder',chestBone,s*(gece?.166:.216),gece?-.039:-.025,0);shoulder.rotation.z=s*.095;
 // Sleeve is now part of the continuous torso surface; arm begins inside it.
 // P108: soft forearm and upper-arm volume with continuous rounded taper.
 const armSurface=sectionCurve([[-.622,.001,.001],[-.607,.041,.035],[-.583,.058,.054],[-.53,.077,.069],[-.45,.087,.081],[-.37,.083,.078],[-.32,.079,.074],[-.26,.091,.084],[-.19,.097,.089],[-.11,.081,.075],[-.055,.070,.066],[-.020,.043,.041],[.005,.001,.001]].map(([y,x,z])=>[y,x*(gece?T.MathUtils.lerp(.84,.91,T.MathUtils.smoothstep(y,-.59,-.20)):T.MathUtils.lerp(.91,1.02,T.MathUtils.smoothstep(y,-.59,-.18))),z*(gece?T.MathUtils.lerp(.85,.92,T.MathUtils.smoothstep(y,-.59,-.20)):T.MathUtils.lerp(.91,1.02,T.MathUtils.smoothstep(y,-.59,-.18)))]),skin,shoulder);
 const elbow=bone(side+'_elbow',shoulder,0,-.32,0);
 continuous.push({surface:armSurface,upper:shoulder,lower:elbow,hinge:-.32,width:.19});
 // P95: connected wrist/palm and individually deformable rounded digits.
 const hand=bone(side+'_hand',elbow,0,-.28,0);
 // P120: readable chibi hands, preserving finger joint names and grip compatibility.
 // P134: readable rounded chibi hands, without changing their attachment bones.
 const handScale=gece?1.13:1.19;
 sectionCurve([[-.068,.001,.001],[-.060,.046,.030],[-.044,.053,.038],[-.021,.049,.036],[.004,.037,.032],[.023,.031,.029],[.034,.001,.001]].map(([y,x,z])=>[y*handScale,x*handScale,z*handScale]),skin,hand);
 for(let i=0;i<4;i++){
  const finger=bone(side+'_finger_'+i,hand,s*(i-1.5)*.023*handScale,-.052*handScale,.002);
  const length=[.048,.057,.054,.043][i]*handScale;
  finger.rotation.x=-.12;finger.rotation.z=s*(i-1.5)*.035;
  const digit=sectionCurve([[-length,.001,.001],[-length*.90,.009*handScale,.009*handScale],[-length*.68,.0105*handScale,.011*handScale],[-length*.40,.011*handScale,.011*handScale],[-length*.12,.012*handScale,.012*handScale],[.008,.009*handScale,.009*handScale],[.012,.001,.001]],skin,finger);
  const tip=bone(side+'_finger_tip_'+i,finger,0,-length*.52,0);
  continuous.push({surface:digit,upper:finger,lower:tip,hinge:-length*.52,width:length*.62});
 }
 const thumb=bone(side+'_thumb',hand,-s*.037*handScale,-.018*handScale,.016);thumb.rotation.z=-s*.46;thumb.rotation.x=-.20;
 sectionCurve([[-.051,.001,.001],[-.043,.010,.010],[-.030,.014,.013],[-.012,.017,.016],[.009,.012,.013],[.016,.001,.001]].map(([y,x,z])=>[y*handScale,x*handScale,z*handScale]),skin,thumb);
 const hip=bone(side+'_hip',pelvisBone,s*(gece?.135:.125),0,0);
 const legSurface=sectionCurve([[-.70,.001,.001],[-.68,.073,.068],[-.61,.089,.083],[-.54,.102,.095],[-.46,.106,.100],[-.38,.096,.093],[-.32,.100,.096],[-.24,.113,.109],[-.14,.116,.112],[-.06,.110,.106],[.025,.095,.091],[.06,.001,.001]].map(([y,x,z])=>[y,x*(gece?T.MathUtils.lerp(.87,1.025,T.MathUtils.smoothstep(y,-.50,-.12)):T.MathUtils.lerp(.94,1.02,T.MathUtils.smoothstep(y,-.55,-.14))),z*(gece?T.MathUtils.lerp(.89,.99,T.MathUtils.smoothstep(y,-.48,-.12)):T.MathUtils.lerp(.95,1.02,T.MathUtils.smoothstep(y,-.55,-.14)))]),pants,hip);
 // Rounded cloth creases at knee and ankle; keep the same skinning weights.
 const lp=legSurface.geometry.getAttribute('position');
 // Sculpt front knee and rear calf volumes independently while retaining the rig axes.
 for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i);const knee=Math.exp(-Math.pow((y+.35)/.065,2)),calf=Math.exp(-Math.pow((y+.49)/.095,2)),thigh=Math.exp(-Math.pow((y+.18)/.12,2));const profile=z>=0?.010*knee+.007*thigh:-.013*calf;lp.setZ(i,z+profile*T.MathUtils.smoothstep(Math.abs(z),.018,.075));}
 for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i),r=Math.hypot(x,z);if(r<.01)continue;const kneeFold=Math.exp(-Math.pow((y+.35)/.085,2)),cuffFold=Math.exp(-Math.pow((y+.62)/.047,2));const d=.0035*Math.sin(y*83+x*24)*(kneeFold+cuffFold);lp.setXYZ(i,x*(1+d/r),y,z*(1+d/r));}
 lp.needsUpdate=true;legSurface.geometry.computeVertexNormals();
 const knee=bone(side+'_knee',hip,0,-.35,0);
 continuous.push({surface:legSurface,upper:hip,lower:knee,hinge:-.35,width:.21});
 const foot=bone(side+'_foot',knee,0,-.345,.035);
 // P110: continuous sneaker shell with a flat layered sole and rounded toe.
 // Preserve the original lowest sole point (-.099) and foot bone offset.
 const sw=gece?1.07:1.12,sl=gece?1.035:1.06;
 // P121: shared sole surface with material bands, no overlapping coplanar caps.
 const soleRows=[[-.099,.001,.001,.038],[-.099,.080,.132,.038],[-.098,.092,.145,.038],[-.095,.099,.154,.038],[-.089,.103,.159,.038],[-.081,.104,.160,.038],[-.078,.104,.160,.038],[-.072,.104,.160,.038],[-.061,.103,.159,.038],[-.053,.100,.155,.038],[-.049,.095,.149,.038],[-.049,.001,.001,.038]];
 const soleMesh=ringMesh(soleRows.map(([y,rx,rz,z])=>[y,rx*sw,rz*sl,0,z]),sole,foot,48);
 // Use vertex colours on a single material so the existing single-material skinning
 // and wet-weather pipeline can keep treating every shoe as one surface.
 const soleGeo=soleMesh.geometry,sp=soleGeo.getAttribute('position'),sc=new Float32Array(sp.count*3);
 const soleMat=sole.clone();soleMat.color.set(0xffffff);soleMat.vertexColors=true;
 for(let i=0;i<sp.count;i++){const y=sp.getY(i);const c=outsole.color.clone().lerp(sole.color,T.MathUtils.smoothstep(y,-.083,-.074));const edge=1-.10*Math.exp(-Math.pow((y+.054)/.004,2));sc.set([c.r*edge,c.g*edge,c.b*edge],i*3);}
 soleGeo.setAttribute('color',new T.BufferAttribute(sc,3));soleMesh.material=soleMat;
 const shoeRings=(rows,material)=>ringMesh(rows.map(([y,rx,rz,z])=>[y,rx*sw,rz*sl,0,z]),material,foot,48);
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
 const result=new T.SkinnedMesh(geometry,source.material);result.castShadow=true;result.receiveShadow=true;result.frustumCulled=false;
 avatar.add(result);result.updateMatrixWorld(true);result.bind(skeleton);source.removeFromParent();source.geometry.dispose();return result;
}
bindSurface(collar,p=>{const n=blend(1.39,1.48,p.y)*.18;return [[chestBone,1-n],[neckBone,n]];});
bindSurface(pelvisCloth,p=>{const outer=blend(.035,.145,Math.abs(p.x));const w=(1-blend(.70,.82,p.y))*(.38+.32*outer);const right=blend(-.065,.065,p.x);return [[pelvisBone,1-w],[joints.left.hip,w*(1-right)],[joints.right.hip,w*right]];});
bindSurface(neckSurface,p=>{const n=blend(1.375,1.53,p.y),h=blend(1.535,1.64,p.y);return [[chestBone,(1-n)*(1-h)],[neckBone,n*(1-h)],[headBone,h]];});
// P118: hem uses the torso's continuous skinning weights.
bindSurface(torso,p=>{
 const side=p.x<0?'left':'right',arm=joints[side].shoulder;
 const armWeight=blend(gece?.112:.150,gece?.248:.294,Math.abs(p.x))*blend(1.04,1.19,p.y)*(1-blend(1.30,1.43,p.y));
 const chestWeight=blend(1.04,1.27,p.y),spineWeight=blend(.84,1.04,p.y);
 return [[arm,armWeight],[chestBone,(1-armWeight)*chestWeight],[spineBone,(1-armWeight)*(1-chestWeight)*spineWeight],[pelvisBone,(1-armWeight)*(1-chestWeight)*(1-spineWeight)]];
});
// Each limb is a continuous mesh, with a smooth two-bone transition at the hinge.
for(const {surface,upper,lower,hinge,width} of continuous){
 const inverse=new T.Matrix4().copy(upper.matrixWorld).invert().multiply(avatar.matrixWorld);
 // P135: blend the enlarged wrist into the moving palm, so a bent grip does not expose a seam.
 const palm=upper.name.endsWith('_shoulder')?lower.children.find(b=>b.isBone&&b.name.endsWith('_hand')):null;
 bindSurface(surface,p=>{
  const y=p.clone().applyMatrix4(inverse).y;
  const lowerWeight=1-blend(hinge-width/2,hinge+width/2,y);
  const palmWeight=palm?1-blend(-.624,-.557,y):0;
  // P136: distribute ankle deformation into the foot rather than leaving the cuff rigid on the shin.
  const foot=upper.name.endsWith('_hip')?lower.children.find(b=>b.isBone&&b.name.endsWith('_foot')):null;
  const ankleWeight=foot?1-blend(-.705,-.625,y):0;
  const distalWeight=palmWeight+ankleWeight;
  return [[upper,(1-lowerWeight)*(1-distalWeight)],[lower,lowerWeight*(1-distalWeight)],[palm,palmWeight],[foot,ankleWeight]];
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
makeSocket('head',headBone,0,.20,0);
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
 for(const {aperture,gaze,projected} of facialEyes){aperture.scale.y=1-.94*blink;gaze.position.set(projected?0:look,projected?0:vertical,0);}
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
  const y=dy*legScale,targetZ=dz*legScale+.035*(1-legScale);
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
 const retargeted=retargetLegs(pose);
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
 if(pose.phase!=='air')bodyBones.position.y=restRoot.y+(pose.root[1]??0)*legScale;
}
function dispose(){
 // Caller-owned prop resources must not be disposed with the avatar.
 clearProps();
 const geometries=new Set(),materials=new Set();
 avatar.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);});
 avatar.removeFromParent();skeleton.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}
return Object.freeze({...rig,avatar,applyPose,dispose});
}

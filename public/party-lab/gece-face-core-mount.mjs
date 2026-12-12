// Face Core: isolated, opt-in mount. The caller owns an individually loaded GLB.
import {bindEyeCore,EYE_PROFILES} from './avatar-eye-core.mjs';
const smooth01=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const retired=/^Gece_(?:head_reference|ear_[LR]|[LR]_(?:upper|lower)_lid|fixed_eye_[LR]|LashBacking_[LR]|MouthInterior_Prototype|UpperTeeth_Prototype|Tongue_Prototype)$/;
// One continuous, invertible shape field across the donor skull, ears,
// eyelids and eye globe, including every absolute blink endpoint.
// Rebalance the previous exaggerated forehead without rescaling the neck.
export function rebalanceGeceHead(candidate){
 const smooth=smooth01,ds=t=>t>0&&t<1?6*t*(1-t):0;
 const out=new Float64Array(6);
 function map(x,y,z,nx,ny,nz){
  const a=(y-1.30)/.225,f=smooth(a),fy=ds(a)/.225;
  const ax=Math.abs(x),sign=Math.sign(x);
  // Taper the front-only shaping toward the temples and lower attachment.
  const t=(z-.045)/.115,front=smooth(t),fz=ds(t)/.115;
  const u=(ax-.045)/.055,v=(.195-ax)/.045,side=smooth(u)*smooth(v);
  const sx=sign*(ds(u)/.055*smooth(v)-smooth(u)*ds(v)/.045);
  const band=(y-1.085)/.045,cap=(1.165-y)/.045,cheek=smooth(band)*smooth(cap);
  const cy=ds(band)/.045*smooth(cap)-smooth(band)*ds(cap)/.045;
  const l=(y-1.128)/.04,h=(1.235-y)/.04,orbit=smooth(l)*smooth(h);
  const oy=ds(l)/.04*smooth(h)-smooth(l)*ds(h)/.04;
  const chinA=(y-1.012)/.035,chinB=(1.102-y)/.035,chin=smooth(chinA)*smooth(chinB);
  const chinY=ds(chinA)/.035*smooth(chinB)-smooth(chinA)*ds(chinB)/.035;
  const center=1-smooth((ax-.045)/.085),cx=-sign*ds((ax-.045)/.085)/.085;
  const depth=-.012*f+side*(.009*cheek-.006*orbit)-.007*center*chin;
  const dx=sx*(.009*cheek-.006*orbit)-.007*cx*chin;
  const dy=-.012*fy+side*(.009*cy-.006*oy)-.007*center*chinY;
  out[0]=x;out[1]=y-.026*f;out[2]=z+front*depth;
  // Inverse-transpose Jacobian of the triangular deformation; no
  // recomputed split normals or loss of authored surface shading.
  const zz=1+fz*depth,yy=1-.026*fy;
  const zn=nz/zz,yn=(ny-front*dy*zn)/yy,xn=nx-front*dx*zn;
  const inv=1/(Math.hypot(xn,yn,zn)||1);
  out[3]=xn*inv;out[4]=yn*inv;out[5]=zn*inv;
 }
 const report=[];
 candidate.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const g=mesh.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),mp=g.morphAttributes.position||[],mn=g.morphAttributes.normal||[];
  if(!p||!n||p.count!==n.count||mp.length&&(!g.morphTargetsRelative||mp.length!==mn.length))throw Error('Unsupported common head attributes '+mesh.name);
  let maxShift=0;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
   if(y<=1.012&&!mp.length)continue;
   map(x,y,z,nx,ny,nz);
   const px=out[0],py=out[1],pz=out[2],qx=out[3],qy=out[4],qz=out[5];
   maxShift=Math.max(maxShift,Math.hypot(px-x,py-y,pz-z));
   for(let j=0;j<mp.length;j++){
    const a=mp[j],b=mn[j];
    map(x+a.getX(i),y+a.getY(i),z+a.getZ(i),nx+b.getX(i),ny+b.getY(i),nz+b.getZ(i));
    a.setXYZ(i,out[0]-px,out[1]-py,out[2]-pz);b.setXYZ(i,out[3]-qx,out[4]-qy,out[5]-qz);
   }
   p.setXYZ(i,px,py,pz);n.setXYZ(i,qx,qy,qz);
  }
  p.needsUpdate=n.needsUpdate=true;for(const a of [...mp,...mn])a.needsUpdate=true;
  g.computeBoundingBox();g.computeBoundingSphere();
  report.push({name:mesh.name,vertices:p.count,morphs:mp.length,maxShift});
 });
 return report;
}
export function prepareGeceFaceCandidate(T,candidate){
 if(!candidate?.isObject3D||candidate.parent||candidate.userData.faceCorePrepared)throw Error('Expected fresh standalone face candidate');
 const required=['head_neck_implicit','Golge_lid_upper_L','Golge_lid_upper_R'];
 for(const name of required)if(!candidate.getObjectByName(name)?.isMesh)throw Error('Missing candidate '+name);
 const probe=bindEyeCore(candidate,EYE_PROFILES.golge);probe.dispose();
 const natural=candidate.name==='Gece_Natural_50'||!!candidate.getObjectByName('Gece_Natural_50');
 if(natural){
  // The approved donor is already continuous. Do not pre-stretch the
  // neck; fit it once, against the actual garment in mountGeceFaceCore.
  const shell=candidate.getObjectByName('head_neck_implicit');
  candidate.position.y+=.034;
  candidate.userData.faceCorePrepared=true;candidate.userData.naturalContinuousNeck=true;
  candidate.updateMatrixWorld(true);
  return {retainedHeadTriangles:shell.geometry.index.count/3,natural:true};
 }
   // Preserve the original skinned neck and remove ONLY the donor's lower neck.
   // The exported donor section at y=.965-.975 spans x=+/- .064,
   // z=-.107..+.041; the legacy neck spans x=+/- .070, z=-.069..+.059.
   const shell=candidate.getObjectByName('head_neck_implicit'),geo=shell.geometry,p=geo.getAttribute('position');
   const normals=geo.getAttribute('normal'),kept=[],cut=.975;
   // Keep authored smooth normals through the lower jaw. Recomputing only
   // the lower section produced a hard lighting band at y=1.012 because
   // the donor contains split vertices. Transform normals with the exact
   // inverse-transpose of the existing neck fit instead.
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=(1.012-y)/.037,w=smooth01(t);
    if(w<=0)continue;
    const dw=t>0&&t<1?-6*t*(1-t)/.037:0,sx=1-.06*w;
    const nx=normals.getX(i)/sx,nz=normals.getZ(i);
    const ny=normals.getY(i)+.06*x*dw*nx-.025*dw*nz;
    const inv=1/(Math.hypot(nx,ny,nz)||1);
    p.setXYZ(i,x*sx,y,z+.025*w);
    normals.setXYZ(i,nx*inv,ny*inv,nz*inv);
   }
   const idx=geo.index;
   for(let i=0;i<idx.count;i+=3){const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);if(Math.max(p.getY(a),p.getY(b),p.getY(c))>=cut)kept.push(a,b,c);}
   geo.setIndex(kept);p.needsUpdate=normals.needsUpdate=true;
   // Use the retained triangle set for bounds rather than the unused lower vertices.
   const used=new T.Box3();for(const k of kept)used.expandByPoint(new T.Vector3().fromBufferAttribute(p,k));geo.boundingBox=used;geo.computeBoundingSphere();
   // Restore the visible neck length: raise the head while preserving the existing animated neck.
   candidate.position.y+=.034;
   // Undo the donor-to-Gece global .94 depth compression uniformly.
   // All eyes, eyelids and morph endpoints share the same transform.
   candidate.scale.z/= .94;
   // Upper lid pigment is independent of its morph geometry. Soften the wide
   // warm dark band while leaving the globe's lashes, iris and pupils alone.
   for(const name of ['Golge_lid_upper_L','Golge_lid_upper_R']){
    const lid=candidate.getObjectByName(name),c=lid.geometry.getAttribute('color');
    for(let i=0;i<c.count;i++){
     const r=c.getX(i),g=c.getY(i),b=c.getZ(i),w=.55*smooth01((r-.22)/.20)*(1-smooth01((r-.69)/.24))*smooth01((r-g-.06)/.11);
     c.setXYZ(i,r+(Math.min(.99,r+.23)-r)*w,g+(.67-g)*w,b+(.55-b)*w);
    }
    c.needsUpdate=true;
   }

 // Rounded sclera aperture. The source GLB has 1,212 neutral-light
 // vertices per eye; the outer white corners sit 1–8.3 mm in front of
 // the head shell. Retract only peripheral sclera, not green iris,
 // dark lashes or central specular highlights. Keep relative blink deltas.
 const eyeEdgeReport=[];
 for(const side of ['L','R']){
  const eye=candidate.getObjectByName('eye_'+side),g=eye.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),morphs=g.morphAttributes.position||[];
  if(morphs.length!==4||!c||c.count!==p.count)throw Error('Eye attributes mismatch');
  let count=0,maxShift=0,protectedIris=0;
  for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i)),y=p.getY(i),r=c.getX(i),gg=c.getY(i),blue=c.getZ(i);
   if(gg>r+.035&&gg>blue+.015){protectedIris++;continue;}
   const pale=smooth01((Math.min(r,gg,blue)-.33)/.16)*(1-smooth01((Math.max(r,gg,blue)-Math.min(r,gg,blue)-.14)/.14));
   const radius=Math.hypot((x-.112)/.054,(y-1.166)/.059);
   const corner=Math.max(smooth01((Math.abs(x-.112)-.024)/.018),smooth01((1.137-y)/.022));
   const shift=.012*pale*corner*smooth01((radius-.78)/.32);
   if(shift<.000001)continue;
   p.setZ(i,p.getZ(i)-shift);
   if(!g.morphTargetsRelative)for(const m of morphs)m.setZ(i,m.getZ(i)-shift);
   count++;maxShift=Math.max(maxShift,shift);
  }
  if(!count||protectedIris<100)throw Error('Unexpected eye perimeter pigment');
  p.needsUpdate=true;for(const m of morphs)m.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
  eyeEdgeReport.push({side,count,maxShift,protectedIris});
 }
 const proportionReport=rebalanceGeceHead(candidate);
 // The shell still contains unused original neck vertices; retain bounds
 // from the actual indexed triangles for the portrait and mount.
 const updated=new T.Box3(),point=new T.Vector3();
 for(const k of kept)updated.expandByPoint(point.fromBufferAttribute(p,k));
 geo.boundingBox=updated;
 candidate.userData.proportionReport=proportionReport;
 candidate.userData.eyeEdgeReport=eyeEdgeReport;
 candidate.userData.faceCorePrepared=true;candidate.updateMatrixWorld(true);
 return {retainedHeadTriangles:kept.length/3,eyeEdgeReport,proportionReport};
}
// Average neighboring rest normals without welding geometry, changing skin weights,
// or crossing opposite-facing surfaces. Restrict edits to the selected band.
function softenAttachmentNormals(T,g,cell,mask){
 const p=g.getAttribute('position'),n=g.getAttribute('normal');
 if(!p||!n||p.count!==n.count)throw Error('Missing attachment normals');
 const bins=new Map(),key=(x,y,z)=>x+','+y+','+z;
 for(let i=0;i<p.count;i++){
  const x=Math.floor(p.getX(i)/cell),y=Math.floor(p.getY(i)/cell),z=Math.floor(p.getZ(i)/cell),k=key(x,y,z);
  let b=bins.get(k);if(!b)bins.set(k,b={v:new T.Vector3(),count:0});
  b.v.x+=n.getX(i);b.v.y+=n.getY(i);b.v.z+=n.getZ(i);b.count++;
 }
 for(const b of bins.values())b.v.normalize();
 const from=new T.Vector3(),avg=new T.Vector3();let changed=0;
 for(let i=0;i<p.count;i++){
  const w=mask(i);if(w<=0)continue;
  const px=p.getX(i)/cell,py=p.getY(i)/cell,pz=p.getZ(i)/cell;
  const x=Math.floor(px),y=Math.floor(py),z=Math.floor(pz);
  from.fromBufferAttribute(n,i).normalize();avg.set(0,0,0);let total=0;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
   const bin=bins.get(key(x+a,y+b,z+c));if(!bin)continue;
   const dot=from.dot(bin.v);if(dot<.60)continue;
   const dist=(x+a+.5-px)**2+(y+b+.5-py)**2+(z+c+.5-pz)**2;
   const weight=Math.exp(-dist*.8)*dot*dot;
   avg.addScaledVector(bin.v,weight);total+=weight;
  }
  if(total<1e-6||avg.lengthSq()<1e-8)continue;
  from.lerp(avg.normalize(),w).normalize();n.setXYZ(i,from.x,from.y,from.z);changed++;
 }
 n.needsUpdate=true;return changed;
}
// Fit only the lower neck to the original animated body attachment.
// Preserve all approved face positions, normals, colors and eye morphs.
function fitNaturalNeck(T,model,candidate,head){
 const legacy=model.getObjectByName('Neck'),shirt=model.getObjectByName('Top_continuous_sleeves'),shell=candidate.getObjectByName('head_neck_implicit');
 if(!legacy?.isMesh||!shirt?.isMesh||!shell?.isMesh||shell.isSkinnedMesh)throw Error('Natural neck attachment missing');
 const g=shell.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),lp=legacy.geometry.getAttribute('position');
 // Both original body meshes have model-space rest vertices. The old
 // posed neck measurement included the skin transform twice, so its
 // apparent base was 1.046 instead of the actual 0.920. Use bind geometry.
 const points=[],v=new T.Vector3();
 for(let i=0;i<lp.count;i++)points.push(v.fromBufferAttribute(lp,i).clone());
 const legacyBox=new T.Box3().setFromPoints(points),h=legacyBox.max.y-legacyBox.min.y;
 shirt.geometry.computeBoundingBox();
 const collarY=shirt.geometry.boundingBox.max.y;
 if(h<.12||h>.25||collarY<.94||collarY>.99)throw Error('Unexpected rest collar/neck');
 const target=new T.Box3().setFromPoints(points.filter(v=>Math.abs(v.y-collarY)<.012));
 const targetCenter=target.getCenter(new T.Vector3()),targetSize=target.getSize(new T.Vector3());
 const base=new T.Box3(),upper=new T.Box3();g.computeBoundingBox();const bottom=g.boundingBox.min.y;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i);if(y<=bottom+.012)base.expandByPoint(v.fromBufferAttribute(p,i));
  if(y>=.962&&y<=.974)upper.expandByPoint(v.fromBufferAttribute(p,i));
 }
 const center=base.getCenter(new T.Vector3()),size=base.getSize(new T.Vector3()),upperCenter=upper.getCenter(new T.Vector3());
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 // Align the complete approved head rigidly above the body, eliminating
 // the backwards offset inherited from the donor. No facial vertex moves
 // relative to any other facial vertex, and the approved y height stays.
 const headZ=clamp(targetCenter.z-upperCenter.z,-.045,.045);
 candidate.position.z+=headZ;
 const sx=clamp(targetSize.x/size.x,.62,1.12),sz=clamp(targetSize.z/size.z,.62,1.12);
 const dx=clamp(targetCenter.x-center.x-candidate.position.x,-.025,.025),dz=clamp(targetCenter.z-center.z-candidate.position.z,-.045,.045);
 const dy=collarY-.014-(bottom+candidate.position.y);
 if(Math.abs(dy)>.04)throw Error('Unexpected neck base fit');
 const cut=.985,span=cut-bottom,ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
 let adjusted=0;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=clamp((cut-y)/span,0,1),w=smooth01(t);
  ids[i*4]=0;ids[i*4+1]=1;weights[i*4]=1-w;weights[i*4+1]=w;
  if(w<=0)continue;
  // Keep the approved upper neck broad and smoothly continuous. Concentrate
  // the radial collar fitting at the lower end, independent of rig blending.
  // Squared smoothstep has zero first/second derivative at the locked jaw.
  const dw=t>0&&t<1?-6*t*(1-t)/span:0,radial=w*w,dr=2*w*dw;
  const tx=(x-center.x)*(sx-1)+dx,tz=(z-center.z)*(sz-1)+dz;
  const nx=n.getX(i)/(1+radial*(sx-1)),nz=n.getZ(i)/(1+radial*(sz-1)),ny=(n.getY(i)-dr*(tx*nx+tz*nz))/(1+dw*dy);
  const norm=1/(Math.hypot(nx,ny,nz)||1);
  p.setXYZ(i,x+radial*tx,y+w*dy,z+radial*tz);n.setXYZ(i,nx*norm,ny*norm,nz*norm);adjusted++;
 }
 // Fade the shading repair to zero before the locked jaw. The donor face and all pigment remain byte-identical.
 const neckNormals=softenAttachmentNormals(T,g,.008,i=>.68*smooth01(weights[i*4+1]/.55));
 p.needsUpdate=n.needsUpdate=true;g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.computeBoundingBox();g.computeBoundingSphere();
 // Use the original neck's dominant lower-ring bone where available.
 // This makes the base follow the same body attachment as the old neck.
 let anchor=model.getObjectByName('neck')||head.parent;
 const ji=legacy.geometry.getAttribute('skinIndex'),jw=legacy.geometry.getAttribute('skinWeight');
 if(legacy.isSkinnedMesh&&ji&&jw){
  const scores=new Map();
  for(let i=0;i<points.length;i++)if(points[i].y<=legacyBox.min.y+h*.23)for(let k=0;k<4;k++){
   const bone=legacy.skeleton.bones[ji.getComponent(i,k)],weight=jw.getComponent(i,k);
   if(bone&&bone!==head&&weight>0)scores.set(bone,(scores.get(bone)||0)+weight);
  }
  const best=[...scores].sort((a,b)=>b[1]-a[1])[0];if(best)anchor=best[0];
 }
 if(!anchor?.isBone||anchor===head)throw Error('Invalid lower neck bone');
 const skinned=new T.SkinnedMesh(g,shell.material);skinned.name=shell.name;skinned.position.copy(shell.position);skinned.quaternion.copy(shell.quaternion);skinned.scale.copy(shell.scale);skinned.frustumCulled=false;
 const parent=shell.parent;parent.add(skinned);parent.remove(shell);
 model.updateMatrixWorld(true);
 const skeleton=new T.Skeleton([head,anchor]);skinned.bind(skeleton,skinned.matrixWorld.clone());
 // Preserve the garment silhouette, UVs and rig; soften the noisy upper-shirt shading only.
 const originalShirt=shirt.geometry,shirtGeometry=originalShirt.clone();
 let collarNormals;
 try{const sp=shirtGeometry.getAttribute('position');collarNormals=softenAttachmentNormals(T,shirtGeometry,.012,i=>.65*smooth01((sp.getY(i)-.78)/.075));}
 catch(error){shirtGeometry.dispose();skeleton.dispose();throw error;}
 shirt.geometry=shirtGeometry;
 candidate.userData.neckFit={profile:'lower-collar-taper',adjusted,neckNormals,collarNormals,anchor:anchor.name,cut,base:[bottom+dy+candidate.position.y,collarY],scale:[sx,sz],offset:[dx,dy,dz],headAlignmentZ:headZ,restNeck:[legacyBox.min.y,legacyBox.max.y],collarCenter:targetCenter.toArray()};
 return {dispose(){shirt.geometry=originalShirt;shirtGeometry.dispose();skeleton.dispose();}};
}
export function mountGeceFaceCore(T,model,candidate){
 if(!model?.isObject3D||!candidate?.userData.faceCorePrepared||candidate.parent)throw Error('Expected prepared standalone face and Gece model');
 const head=model.getObjectByName('head');if(!head?.isBone)throw Error('Missing Gece head bone');
 const legacy=[];model.traverse(o=>{if(o.isMesh&&(retired.test(o.name)||(candidate.userData.naturalContinuousNeck&&o.name==='Neck')))legacy.push({mesh:o,visible:o.visible});});
 if(legacy.length<9)throw Error('Incomplete legacy face');
 const control=bindEyeCore(candidate,EYE_PROFILES.golge);
 model.updateMatrixWorld(true);
 const headInModel=new T.Matrix4().copy(model.matrixWorld).invert().multiply(head.matrixWorld);
 if(Math.abs(headInModel.determinant())<1e-10){control.dispose();throw Error('Invalid head transform');}
 const mount=new T.Group();mount.name='Gece_FaceCore_Mount';mount.matrixAutoUpdate=false;mount.matrix.copy(headInModel).invert();
 head.add(mount);mount.add(candidate);
 let neckFit=null;
 try{if(candidate.userData.naturalContinuousNeck)neckFit=fitNaturalNeck(T,model,candidate,head);}
 catch(error){mount.remove(candidate);mount.removeFromParent();control.dispose();throw error;}
 for(const {mesh} of legacy)mesh.visible=false;
 model.updateWorldMatrix(true,true);
 let removed=false;
 return Object.freeze({mount,head,hidden:legacy.map(x=>x.mesh.name),
 setBlink(amount){if(removed)throw Error('Face mount removed');control.setBlink(amount);},
 detach(){if(removed)return;removed=true;control.dispose();neckFit?.dispose();mount.remove(candidate);mount.removeFromParent();for(const {mesh,visible} of legacy)mesh.visible=visible;model.updateWorldMatrix(true,true);}
 });
}

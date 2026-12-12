// Face Core: isolated, opt-in mount. The caller owns an individually loaded GLB.
import {bindEyeCore,EYE_PROFILES} from './avatar-eye-core.mjs';
const smooth01=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const retired=/^Gece_(?:head_reference|ear_[LR]|[LR]_(?:upper|lower)_lid|fixed_eye_[LR]|LashBacking_[LR]|MouthInterior_Prototype|UpperTeeth_Prototype|Tongue_Prototype)$/;
export function prepareGeceFaceCandidate(T,candidate){
 if(!candidate?.isObject3D||candidate.parent||candidate.userData.faceCorePrepared)throw Error('Expected fresh standalone face candidate');
 const required=['head_neck_implicit','Golge_lid_upper_L','Golge_lid_upper_R'];
 for(const name of required)if(!candidate.getObjectByName(name)?.isMesh)throw Error('Missing candidate '+name);
 const probe=bindEyeCore(candidate,EYE_PROFILES.golge);probe.dispose();
   // Preserve the original skinned neck and remove ONLY the donor's lower neck.
   // The exported donor section at y=.965-.975 spans x=+/- .064,
   // z=-.107..+.041; the legacy neck spans x=+/- .070, z=-.069..+.059.
   const shell=candidate.getObjectByName('head_neck_implicit'),geo=shell.geometry,p=geo.getAttribute('position');
   const normals=geo.getAttribute('normal'),priorNormals=normals.array.slice(),kept=[],cut=.975;
   for(let i=0;i<p.count;i++){const y=p.getY(i),w=smooth01((1.012-y)/.037);if(w>0){p.setZ(i,p.getZ(i)+.025*w);p.setX(i,p.getX(i)*(1-.06*w));}}
   const idx=geo.index;
   for(let i=0;i<idx.count;i+=3){const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);if(Math.max(p.getY(a),p.getY(b),p.getY(c))>=cut)kept.push(a,b,c);}
   geo.setIndex(kept);p.needsUpdate=true;geo.computeVertexNormals();
   const nn=geo.getAttribute('normal');for(let i=0;i<p.count;i++)if(p.getY(i)>=1.012)nn.setXYZ(i,priorNormals[i*3],priorNormals[i*3+1],priorNormals[i*3+2]);
   nn.needsUpdate=true;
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
 candidate.userData.eyeEdgeReport=eyeEdgeReport;
 candidate.userData.faceCorePrepared=true;candidate.updateMatrixWorld(true);
 return {retainedHeadTriangles:kept.length/3,eyeEdgeReport};
}
export function mountGeceFaceCore(T,model,candidate){
 if(!model?.isObject3D||!candidate?.userData.faceCorePrepared||candidate.parent)throw Error('Expected prepared standalone face and Gece model');
 const head=model.getObjectByName('head');if(!head?.isBone)throw Error('Missing Gece head bone');
 const legacy=[];model.traverse(o=>{if(o.isMesh&&retired.test(o.name))legacy.push({mesh:o,visible:o.visible});});
 if(legacy.length<9)throw Error('Incomplete legacy face');
 const control=bindEyeCore(candidate,EYE_PROFILES.golge);
 model.updateWorldMatrix(true,true);
 const headInModel=new T.Matrix4().copy(model.matrixWorld).invert().multiply(head.matrixWorld);
 if(Math.abs(headInModel.determinant())<1e-10){control.dispose();throw Error('Invalid head transform');}
 const mount=new T.Group();mount.name='Gece_FaceCore_Mount';mount.matrixAutoUpdate=false;mount.matrix.copy(headInModel).invert();
 head.add(mount);mount.add(candidate);
 for(const {mesh} of legacy)mesh.visible=false;
 model.updateWorldMatrix(true,true);
 let removed=false;
 return Object.freeze({mount,head,hidden:legacy.map(x=>x.mesh.name),
 setBlink(amount){if(removed)throw Error('Face mount removed');control.setBlink(amount);},
 detach(){if(removed)return;removed=true;control.dispose();mount.remove(candidate);mount.removeFromParent();for(const {mesh,visible} of legacy)mesh.visible=visible;model.updateWorldMatrix(true,true);}
 });
}

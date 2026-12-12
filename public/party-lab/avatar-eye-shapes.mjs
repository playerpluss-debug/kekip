// Shared local eye-shape field for the approved head assets.
// Apply one spatial map to the shell, eyes and all four blink endpoints.
export const EYE_SHAPES=Object.freeze({
 default:Object.freeze({label:'Orijinal',height:0,tilt:0}),
 almond:Object.freeze({label:'Badem',height:-.12,tilt:.07}),
 round:Object.freeze({label:'Yuvarlak',height:.16,tilt:0}),
 lifted:Object.freeze({label:'Çekik',height:-.19,tilt:.19}),
 softAlmond:Object.freeze({label:'Yumuşak badem',height:-.075,tilt:.035}),
 open:Object.freeze({label:'Açık bakış',height:.105,tilt:.025}),
 gentleLift:Object.freeze({label:'Hafif kalkık',height:-.055,tilt:.11})
});
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const deriv=x=>x>0&&x<1?6*x*(1-x):0;
const names=['head_neck_implicit','eye_L','eye_R','Golge_lid_upper_L','Golge_lid_lower_L','Golge_lid_upper_R','Golge_lid_lower_R'];
export function bindEyeShape(T,model,character){
 if(!['gece','golge'].includes(character))throw Error('Unsupported eye shape profile');
 const root=character==='gece'?model.getObjectByName('Gece_Natural_50'):model;
 if(!root)throw Error('Approved head required');
 model.updateWorldMatrix(true,true);
 const shell=root.getObjectByName(names[0]),invShell=shell.matrixWorld.clone().invert();
 const parts=names.map(name=>{
  const mesh=root.getObjectByName(name),g=mesh?.geometry,p=g?.getAttribute('position'),n=g?.getAttribute('normal');
  if(!mesh?.isMesh||!p||!n||p.count!==n.count)throw Error('Missing shape surface '+name);
  const mp=g.morphAttributes.position||[],mn=g.morphAttributes.normal||[];
  // The original Gölge GLB may provide position-only morphs. Preserve that contract.
  if(mn.length&&mp.length!==mn.length)throw Error('Unsupported blink morph '+name);
  const relative=g.morphTargetsRelative;
  const to=invShell.clone().multiply(mesh.matrixWorld),from=to.clone().invert();
  const attrs=[p,n,...mp,...mn],source=attrs.map(a=>{const v=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){v[i*3]=a.getX(i);v[i*3+1]=a.getY(i);v[i*3+2]=a.getZ(i);}return v;});
  return {mesh,g,p,n,mp,mn,relative,to,from,nt:new T.Matrix3().getNormalMatrix(to),nf:new T.Matrix3().getNormalMatrix(from),attrs,source};
 });
 const v=new T.Vector3(),q=new T.Vector3(),outP=new T.Vector3(),outN=new T.Vector3();
 // Use rest eye bounds in the common shell coordinate system, not animated screen coordinates.
 const centers=parts.slice(1,3).map(part=>{
  const b=new T.Box3();for(let i=0;i<part.p.count;i++)b.expandByPoint(v.fromBufferAttribute(part.p,i).applyMatrix4(part.to));
  return {x:(b.min.x+b.max.x)/2,y:(b.min.y+b.max.y)/2,z:b.max.z};
 });
 function map(part,x,y,z,nx,ny,nz,style){
  v.set(x,y,z).applyMatrix4(part.to);q.set(nx,ny,nz).applyMatrix3(part.nt);
  const c=v.x<0?(centers.find(c=>c.x<0)??centers[0]):(centers.find(c=>c.x>=0)??centers[1]);
  const dx=v.x-c.x,dy=v.y-c.y,sign=Math.sign(c.x)||1;
  // The upper eyelid ends about .050 above eye center; the brow starts above .073.
  // Fade the field between those surfaces so eye shapes never deform brows.
  const ySpan=dy>=0?.035:.040,yLimit=dy>=0?.070:.102;
  const a=(.104-Math.abs(dx))/.045,b=(yLimit-Math.abs(dy))/ySpan,d=(v.z-(c.z-.155))/.065;
  const ax=smooth(a),ay=smooth(b),az=smooth(d),w=ax*ay*az;
  if(w===0){outP.set(x,y,z);outN.set(nx,ny,nz);return false;}
  const wx=-Math.sign(dx)*deriv(a)/.045*ay*az,wy=-Math.sign(dy)*deriv(b)/ySpan*ax*az,wz=deriv(d)/.065*ax*ay;
  const shift=style.height*dy+style.tilt*sign*dx;
  const jx=wx*shift+w*style.tilt*sign,jy=1+wy*shift+w*style.height,jz=wz*shift;
  if(jy<.35)throw Error('Eye deformation folded');
  v.y+=w*shift;
  const yn=q.y/jy;q.set(q.x-jx*yn,yn,q.z-jz*yn).applyMatrix3(part.nf).normalize();
  outP.copy(v).applyMatrix4(part.from);outN.copy(q);return true;
 }
 let active='default',disposed=false;
 const baseP=new T.Vector3(),baseN=new T.Vector3();
 function restore(){for(const part of parts){for(let a=0;a<part.attrs.length;a++){const dest=part.attrs[a],src=part.source[a];for(let i=0;i<dest.count;i++)dest.setXYZ(i,src[i*3],src[i*3+1],src[i*3+2]);dest.needsUpdate=true;}part.g.computeBoundingBox();part.g.computeBoundingSphere();}}
 function set(id){
  if(disposed||!Object.hasOwn(EYE_SHAPES,id))throw Error('Invalid eye shape');
  if(id===active)return;
  restore();active='default';if(id==='default')return;
  const style=EYE_SHAPES[id];
  try{for(const part of parts){
   const {p,n,mp,mn,relative,source}=part,[ps,ns]=source;
   for(let i=0;i<p.count;i++){
    const k=i*3,x=ps[k],y=ps[k+1],z=ps[k+2],nx=ns[k],ny=ns[k+1],nz=ns[k+2];
    const changed=map(part,x,y,z,nx,ny,nz,style);baseP.copy(outP);baseN.copy(outN);
    if(changed){p.setXYZ(i,baseP.x,baseP.y,baseP.z);n.setXYZ(i,baseN.x,baseN.y,baseN.z);}
    for(let j=0;j<mp.length;j++){
     const a=source[2+j],b=mn.length?source[2+mp.length+j]:null;
     const endpointChanged=map(part,relative?x+a[k]:a[k],relative?y+a[k+1]:a[k+1],relative?z+a[k+2]:a[k+2],b?(relative?nx+b[k]:b[k]):nx,b?(relative?ny+b[k+1]:b[k+1]):ny,b?(relative?nz+b[k+2]:b[k+2]):nz,style);
     if(changed||endpointChanged){if(relative){outP.sub(baseP);outN.sub(baseN);}mp[j].setXYZ(i,outP.x,outP.y,outP.z);if(b)mn[j].setXYZ(i,outN.x,outN.y,outN.z);}
    }
   }
   for(const a of part.attrs)a.needsUpdate=true;part.g.computeBoundingBox();part.g.computeBoundingSphere();
  }active=id;}catch(e){restore();throw e;}
 }
 return Object.freeze({set,get active(){return active;},dispose(){if(disposed)return;set('default');disposed=true;}});
}

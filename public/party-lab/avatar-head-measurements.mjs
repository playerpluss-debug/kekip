// Shared live head measurements for rigid cosmetic attachment.
// Scope Gece queries to the approved face donor rather than the hidden legacy face.
export function measureHead(T,model,ch){
 const face=ch==='gece'?model.getObjectByName('Gece_Natural_50'):model;
 const shell=face?.getObjectByName('head_neck_implicit'),head=model.getObjectByName('head');
 const eyes=['eye_L','eye_R'].map(n=>face?.getObjectByName(n));
 if(!shell?.isMesh||!head?.isBone||eyes.some(e=>!e?.isMesh))throw Error('Onaylı kafa ölçüleri bulunamadı.');
 model.updateWorldMatrix(true,true);shell.skeleton?.update();
 const inverse=shell.matrixWorld.clone().invert();
 const eye=eyes.map(e=>new T.Box3().setFromObject(e,true).getCenter(new T.Vector3()).applyMatrix4(inverse));
 const middle=eye[0].clone().add(eye[1]).multiplyScalar(.5),p=shell.geometry.getAttribute('position'),v=new T.Vector3();
 let top=-Infinity;
 const read=i=>shell.getVertexPosition(i,v);
 for(let i=0;i<p.count;i++)top=Math.max(top,read(i).y);
 const rise=top-middle.y;
 if(!Number.isFinite(rise)||rise<.001||rise>1)throw Error('Geçersiz kafa yüksekliği.');
 const crown=new T.Box3();
 for(let i=0;i<p.count;i++){read(i);if(v.y>=middle.y-rise*.4)crown.expandByPoint(v);}
 const size=crown.getSize(new T.Vector3()),center=crown.getCenter(new T.Vector3());
 if(![size.x,size.z].every(x=>Number.isFinite(x)&&x>.001&&x<2))throw Error('Geçersiz kafa genişliği.');
 return {shell,head,eye,middle,rise,top,crown,size,center,matrix:head.matrixWorld.clone().invert().multiply(shell.matrixWorld)};
}
export function calibratedHeadMatrix(T,model,ch){
 const m=measureHead(T,model,ch);
 const ref=ch==='gece'?{eye:1.6560454965,rise:1.7666438818-1.6560454965,x:.17775684,z:.22482290,centerZ:-.00048813}:{eye:1.69857198,rise:1.8100767136-1.69857198,x:.18127030,z:.22131213,centerZ:.00451312};
 const scale=new T.Vector3(m.size.x/ref.x,m.rise/ref.rise,m.size.z/ref.z);
 const offset=new T.Vector3(m.center.x,m.middle.y-ref.eye*scale.y,m.center.z-ref.centerZ*scale.z);
 return m.matrix.multiply(new T.Matrix4().compose(offset,new T.Quaternion(),scale));
}

// Estimate a surface attachment near each lower ear, in calibrated accessory coordinates.
// Use the actual posed shell, with a conservative reference fallback when the band is empty.
export function measureEarAttachments(T,model,ch,accessoryMatrix){
 const m=measureHead(T,model,ch),p=m.shell.geometry.getAttribute('position'),v=new T.Vector3();
 const targetY=m.middle.y-m.rise*.46,refY=ch==='gece'?1.603:1.646;
 const convert=accessoryMatrix.clone().invert().multiply(m.matrix),result=[];
 for(const sign of [-1,1]){
  let best=null,score=-Infinity;
  for(let i=0;i<p.count;i++){
   m.shell.getVertexPosition(i,v);
   const x=sign*(v.x-m.center.x),dy=Math.abs(v.y-targetY),dz=Math.abs(v.z-m.center.z);
   if(x<m.size.x*.30||dy>m.rise*.16||dz>m.size.z*.28)continue;
   const rank=x-dy*.6-dz*.18;
   if(rank>score){score=rank;best=v.clone();}
  }
  if(best){best.x+=sign*m.rise*.017;result.push(best.applyMatrix4(convert));}
  else result.push(new T.Vector3(sign*.093,refY,.005));
 }
 return result;
}

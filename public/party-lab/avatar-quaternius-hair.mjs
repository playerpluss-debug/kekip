// Quaternius CC0 hair pilot. Real mesh geometry; no changes to approved face or rig.
export const HAIR_CATALOG=Object.freeze({
 long:{label:'Uzun saç',character:'gece',file:'Hair_Long.glb'},
 buns:{label:'Çift topuz',character:'gece',file:'Hair_Buns.glb'},
 parted:{label:'Yandan ayrılmış',character:'golge',file:'Hair_SimpleParted.glb'}
});
// Conservative screenshot-based calibration; final scalp clearance needs visual approval.
export const HAIR_FIT_PRESETS=Object.freeze({
 long:Object.freeze({width:.99,height:.98,depth:1.01,lift:-.03,forward:-.01}),
 buns:Object.freeze({width:.99,height:.96,depth:1.01,lift:-.04,forward:-.02}),
 parted:Object.freeze({width:.99,height:.98,depth:1,lift:-.03,forward:0})
});
const neutralFit=Object.freeze({width:1,height:1,depth:1,lift:0,forward:0});
export function defaultHairFit(id){return {...(HAIR_FIT_PRESETS[id]||neutralFit)};}
const source=Object.freeze({
 // Actual source head vertex envelopes, measured at matching eye-relative crown bands.
 gece:{eyeY:1.6560454965,top:1.7666438818,bands:[[-.08887842,.08887842,-.11289958,.11192332],[-.08887842,.08887842,-.11289958,.09089371],[-.07421009,.07421009,-.11182830,.08930658],[-.06970242,.06970242,-.10386593,.07380430],[-.05577068,.05577068,-.07087705,.05029076]]},
 golge:{eyeY:1.69857198,top:1.8100767136,bands:[[-.09063515,.09063515,-.10614301,.11516912],[-.09063515,.09063515,-.10614301,.09447611],[-.07396197,.07396197,-.10610291,.09296278],[-.07098388,.07098388,-.08688005,.08181658],[-.05877685,.05877685,-.06496155,.05792241]]}
});
const levels=[-.4,0,.25,.5,.75];
// Smooth interpolation avoids ridges where adjacent crown bands meet.
export function interpolateCrownBand(bands,t){
 if(t<=levels[0])return bands[0].slice();
 if(t>=levels.at(-1))return bands.at(-1).slice();
 const i=levels.findIndex(v=>v>=t),f=(t-levels[i-1])/(levels[i]-levels[i-1]),s=f*f*(3-2*f);
 return bands[i-1].map((v,k)=>v+(bands[i][k]-v)*s);
}
// Local adjustments preserve the original hairstyle and use the measured scalp envelope.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function refineHairRegion(id,x,z,t,band){
 const [left,right,back,front]=band,halfDepth=(front-back)/2,midZ=(front+back)/2;
 const nz=(z-midZ)/halfDepth;
 let lift=0;
 if(id==='long'){
  // Lift the forward fringe near eye level; leave the long back and ends intact.
  lift=.20*smooth(.50,1.05,nz)*smooth(-.75,-.3,t)*(1-smooth(.25,.8,t));
  if(z>front){z-=(z-front)*.22*smooth(.05,.5,t);}
 }else if(id==='buns'){
  // Reduce only excess volume behind the measured crown, not the buns' attachment.
  if(z<back)z+=(back-z)*.18*smooth(-.35,.15,t);
 }else if(id==='parted'){
  // Tuck the projecting rear lower edge, preserving the swept top.
  if(z<back)z+=(back-z)*.32*(1-smooth(.1,.65,t))*smooth(-1.4,-.8,t);
 }
 return {x,z,lift};
}
export function disposeHairAsset(scene){
 const gs=new Set(),ms=new Set(),ts=new Set();
 scene?.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of [].concat(o.material??[])){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});
 gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());
}
export function bindQuaterniusHair(T,model,character){
 const ref=source[character],root=character==='gece'?model.getObjectByName('Gece_Natural_50'):model;
 const shell=root?.getObjectByName('head_neck_implicit'),p=shell?.geometry?.getAttribute('position');
 const head=shell?.skeleton?.bones.find(b=>b.name==='head')||model.getObjectByName('head');
 if(!ref||!p||!head?.isBone)throw Error('Onaylı kafa veya kafa kemiği bulunamadı.');
 model.updateWorldMatrix(true,true);
 shell.skeleton?.update();
 const inv=shell.matrixWorld.clone().invert(),eyes=['eye_L','eye_R'].map(n=>root.getObjectByName(n));
 if(eyes.some(e=>!e?.isMesh))throw Error('Göz hizası bulunamadı.');
 const eyeY=eyes.reduce((sum,e)=>sum+new T.Box3().setFromObject(e,true).getCenter(new T.Vector3()).applyMatrix4(inv).y,0)/2;
 const v=new T.Vector3(),box=new T.Box3();
 let top=-Infinity;
 const read=i=>shell.getVertexPosition(i,v);
 for(let i=0;i<p.count;i++)top=Math.max(top,read(i).y);
 const eyeToTop=top-eyeY,sourceRise=ref.top-ref.eyeY;
 if(!Number.isFinite(eyeToTop)||eyeToTop<=.001)throw Error('Kafa yüksekliği geçersiz.');
 const crown=levels.map(()=>new T.Box3());
 for(let i=0;i<p.count;i++){read(i);const t=(v.y-eyeY)/eyeToTop;for(let k=0;k<levels.length;k++)if(t>=levels[k])crown[k].expandByPoint(v);}
 box.copy(crown[0]);const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>.001&&n<5)||crown.some(b=>b.isEmpty()))throw Error('Kafa ölçüleri geçersiz.');
 const targetBands=crown.map(b=>[b.min.x,b.max.x,b.min.z,b.max.z]);
 const target=new T.Vector3(center.x,eyeY,center.z),s0=ref.bands[0];
 const base=new T.Vector3(size.x/(s0[1]-s0[0])*1.025,eyeToTop/sourceRise*1.015,size.z/(s0[3]-s0[2])*1.025);
 const origin=new T.Vector3((s0[0]+s0[1])/2,ref.eyeY,(s0[2]+s0[3])/2);
 function fitGeometry(g,id){
  const a=g.getAttribute('position');
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i),t=(y-ref.eyeY)/sourceRise;
   const s=interpolateCrownBand(ref.bands,t),d=interpolateCrownBand(targetBands,t);
   const sx=(d[1]-d[0])/(s[1]-s[0])*1.025,sz=(d[3]-d[2])/(s[3]-s[2])*1.025;
   const xx=(x-(s[0]+s[1])/2)*sx+(d[0]+d[1])/2;
   const zz=(z-(s[2]+s[3])/2)*sz+(d[2]+d[3])/2;
   const regional=refineHairRegion(id,xx,zz,t,d);
   a.setXYZ(i,(regional.x-target.x)/base.x,y-origin.y+regional.lift*eyeToTop/base.y,(regional.z-target.z)/base.z);
  }
  a.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 }
 const group=new T.Group();group.name='Quaternius_Hair_Pilot';group.matrixAutoUpdate=false;
 group.matrix.copy(head.matrixWorld).invert().multiply(shell.matrixWorld);head.add(group);
 let asset=null,mesh=null,disposed=false;
 function clear(){if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh=null;}if(asset){disposeHairAsset(asset);asset=null;}}
 function fit({width=1,height=1,depth=1,lift=0,forward=0}={}){
  if(![width,height,depth].every(n=>Number.isFinite(n)&&n>=.75&&n<=1.35)||![lift,forward].every(n=>Number.isFinite(n)&&Math.abs(n)<=.35))throw Error('Saç ayarı geçersiz.');
  if(!mesh)return;
  mesh.scale.set(base.x*width,base.y*height,base.z*depth);
  mesh.position.copy(target).add(new T.Vector3(0,lift*eyeToTop,forward*size.z));
 }
 function mount(id,scene){
  if(disposed||HAIR_CATALOG[id]?.character!==character)throw Error('Bu saç karakterle uyumlu değil.');
  scene.updateMatrixWorld(true);const meshes=[];scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
  if(meshes.length!==1||meshes[0].isSkinnedMesh||!meshes[0].geometry?.getAttribute('position'))throw Error('Tek parça saç GLB dosyası gerekli.');
  const src=meshes[0],g=src.geometry.clone();
  g.applyMatrix4(src.matrixWorld);g.computeBoundingBox();
  const dim=g.boundingBox.getSize(new T.Vector3());
  if(![dim.x,dim.y,dim.z].every(n=>Number.isFinite(n)&&n>.03&&n<.5)){g.dispose();throw Error('Kaynak saç ölçüsü beklenen aralıkta değil.');}
  fitGeometry(g,id);const next=new T.Mesh(g,src.material);next.name='Hair_'+id;clear();asset=scene;mesh=next;group.add(next);fit(defaultHairFit(id));
 }
 return Object.freeze({mount,clear,fit,group,report:{size:size.toArray(),eyeY,eyeToTop,scale:base.toArray(),targetBands,sourceBands:ref.bands},dispose(){if(disposed)return;clear();group.removeFromParent();disposed=true;}});
}

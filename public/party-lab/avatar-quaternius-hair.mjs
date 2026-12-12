// Quaternius CC0 hair pilot. Real mesh geometry; no changes to approved face or rig.
export const HAIR_CATALOG=Object.freeze({
 long:{label:'Uzun saç',character:'gece',file:'Hair_Long.glb'},
 buns:{label:'Çift topuz',character:'gece',file:'Hair_Buns.glb'},
 parted:{label:'Yandan ayrılmış',character:'golge',file:'Hair_SimpleParted.glb'}
});
const source=Object.freeze({
 gece:{eyeY:1.6559294123,min:[-.088878423,1.611095428,-.112899579],max:[.088878423,1.766643882,.111923322]},
 golge:{eyeY:1.698466761,min:[-.090635151,1.653685212,-.106143013],max:[.090635151,1.810076714,.115169115]}
});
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
 const eyeToTop=top-eyeY,sourceRise=ref.max[1]-ref.eyeY;
 if(!Number.isFinite(eyeToTop)||eyeToTop<=.001)throw Error('Kafa yüksekliği geçersiz.');
 const cutoff=eyeY-eyeToTop*(ref.eyeY-ref.min[1])/sourceRise;
 for(let i=0;i<p.count;i++){read(i);if(v.y>=cutoff)box.expandByPoint(v);}
 const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>.001&&n<5))throw Error('Kafa ölçüleri geçersiz.');
 const target=new T.Vector3(center.x,eyeY,center.z);
 const base=new T.Vector3(size.x/(ref.max[0]-ref.min[0])*1.045,eyeToTop/sourceRise*1.025,size.z/(ref.max[2]-ref.min[2])*1.045);
 const origin=new T.Vector3((ref.min[0]+ref.max[0])/2,ref.eyeY,(ref.min[2]+ref.max[2])/2);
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
  g.applyMatrix4(src.matrixWorld);g.translate(-origin.x,-origin.y,-origin.z);g.computeBoundingBox();g.computeBoundingSphere();
  const dim=g.boundingBox.getSize(new T.Vector3());
  if(![dim.x,dim.y,dim.z].every(n=>Number.isFinite(n)&&n>.03&&n<.5)){g.dispose();throw Error('Kaynak saç ölçüsü beklenen aralıkta değil.');}
  const next=new T.Mesh(g,src.material);next.name='Hair_'+id;clear();asset=scene;mesh=next;group.add(next);fit();
 }
 return Object.freeze({mount,clear,fit,report:{size:size.toArray(),eyeY,eyeToTop,scale:base.toArray()},dispose(){if(disposed)return;clear();group.removeFromParent();disposed=true;}});
}

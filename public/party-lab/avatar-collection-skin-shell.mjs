// Removable clothing shells built from original skinned limb surfaces.
// Preserve all skin attributes and the original actor. No texture or rig changes.
export function mountCollectionSkinShell(T,model,ch,{sleeves=false,trousers=false,boots=false}={}){
 const resources=[],meshes=[];let disposed=false;
 const own=x=>(resources.push(x),x),dispose=()=>{if(disposed)return;disposed=true;for(const m of meshes)m.removeFromParent();for(const x of resources.reverse())x.dispose();};
 const candidates=[];model.traverse(o=>{if(o.isSkinnedMesh&&!/draft-|shoe|shorts|pants|tee|top|hair|head|eye|lid|brow|skirt/i.test(o.name))candidates.push(o);});
 const rose=ch==='gece',palette={base:new T.Color(rose?0x761e3c:0x192d49),shadow:new T.Color(rose?0x4d1127:0x101d31),cream:new T.Color(0xf2dfc2),gold:new T.Color(0xbc9558)};
 const mat=own(new T.MeshStandardMaterial({vertexColors:true,roughness:.72,side:T.DoubleSide}));
 function make(kind,side){
  const selected=kind==='arm'?['shoulder','elbow','wrist']:['hip','knee','ankle'];let total=0;
  for(const source of candidates){
   const g=source.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),si=g.getAttribute('skinIndex'),sw=g.getAttribute('skinWeight');if(!p||!n||!si||!sw)continue;
   const ids=selected.map(b=>source.skeleton.bones.findIndex(x=>x.name===b+'_'+side));if(ids.some(i=>i<0))continue;
   const bindInv=source.bindMatrix.clone().invert(),joint=i=>new T.Vector3().setFromMatrixPosition(source.skeleton.boneInverses[i].clone().invert()).applyMatrix4(bindInv);
   const a=joint(ids[0]),b=joint(ids[1]),c=joint(ids[2]),ab=b.clone().sub(a),bc=c.clone().sub(b),length=ab.length()+bc.length();if(length<.01)continue;
   const v=new T.Vector3(),measure=i=>{v.fromBufferAttribute(p,i);const w=ids.map(id=>{let x=0;for(let k=0;k<4;k++)if(si.getComponent(i,k)===id)x+=sw.getComponent(i,k);return x;});const u=v.clone().sub(b).dot(bc)/bc.lengthSq(),q=v.clone().sub(a).dot(ab)/ab.lengthSq();return {w:w.reduce((x,y)=>x+y,0),t:q<1?q*ab.length()/length:(ab.length()+u*bc.length())/length};};
   const metrics=Array.from({length:p.count},(_,i)=>measure(i)),faces=[],index=g.index;
   for(let i=0;i+2<(index?index.count:p.count);i+=3){const tri=[0,1,2].map(k=>index?index.getX(i+k):i+k);if(tri.every(i=>metrics[i].w>(kind==='arm'?.26:.48)&&metrics[i].t>(kind==='arm'?-.25:-.12)&&metrics[i].t<(kind==='arm'?.99:1.04)))faces.push(...tri);}
   if(faces.length<12)continue;
   const copy=own(g.clone()),pos=copy.getAttribute('position'),colors=new Float32Array(p.count*3);
   for(const i of new Set(faces)){const t=metrics[i].t,offset=kind==='arm'?length*(.026+.007*Math.max(0,1-t/.28)):length*.025;pos.setXYZ(i,p.getX(i)+n.getX(i)*offset,p.getY(i)+n.getY(i)*offset,p.getZ(i)+n.getZ(i)*offset);
    const color=palette.base.clone().lerp(palette.shadow,.17*(1+Math.cos(t*27)));if(kind==='arm'&&t>.84)color.lerp(palette.cream,Math.min(1,(t-.84)*12));if(kind==='leg'&&t>.91)color.lerp(palette.shadow,.38);if(kind==='leg'&&boots&&t>.82)color.lerp(new T.Color(0x392921),Math.min(1,(t-.82)*13));colors.set([color.r,color.g,color.b],i*3);}
   copy.setIndex(faces);copy.clearGroups();copy.setAttribute('color',new T.BufferAttribute(colors,3));pos.needsUpdate=true;copy.computeBoundingSphere();
   const mesh=new T.SkinnedMesh(copy,mat);mesh.name='draft-skin-shell-'+kind+'-'+side;mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale);mesh.bindMode=source.bindMode;mesh.bind(source.skeleton,source.bindMatrix);mesh.frustumCulled=false;source.parent.add(mesh);meshes.push(mesh);total+=faces.length;
  }
  return total;
 }
 try{const stats={};for(const side of ['L','R']){if(sleeves)stats['arm'+side]=make('arm',side);if(trousers)stats['leg'+side]=make('leg',side);}return {dispose,stats};}catch(e){dispose();throw e;}
}

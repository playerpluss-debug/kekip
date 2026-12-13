// Build only the selected extra. Necklace previews must not generate an entire skinned skirt.
function mountSkirt(T,model){
 const pants=model.getObjectByName('Pants_continuous_hips_legs');
 if(!pants?.isSkinnedMesh)throw Error('Moonlight skirt anchor missing');
 const source=pants.geometry,p=source.getAttribute('position'),si=source.getAttribute('skinIndex'),sw=source.getAttribute('skinWeight');
 if(!p||!si||!sw)throw Error('Missing skirt skinning source');
 source.computeBoundingBox();const b=source.boundingBox,h=b.max.y-b.min.y;
 // Fit a short overskirt over the existing fitted leggings, using hip slices.
 const rings=16,segments=72,positions=[],indices=[],joints=[],weights=[],colors=[];
 const waist=b.max.y-h*.06,hem=b.max.y-h*.40;
 const center=b.getCenter(new T.Vector3());
 const silver=new T.Color(0xbeb8db),plum=new T.Color(0x583769),lavender=new T.Color(0x9778b4),shadow=new T.Color(0x382544);
 const pelvis=pants.skeleton.bones.findIndex(x=>x.name==='pelvis');
 if(pelvis<0||h<=0)throw Error('Missing pelvis bind joint');
 for(let j=0;j<=rings;j++){
  const t=j/rings,y=waist+(hem-waist)*t;
  let rx=0,rz=0;
  for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-y)<h*.055){
   rx=Math.max(rx,Math.abs(p.getX(i)-center.x));rz=Math.max(rz,Math.abs(p.getZ(i)-center.z));
  }
  rx=Math.max(rx,(b.max.x-b.min.x)*.43)*(1.07+.34*t*t);
  rz=Math.max(rz,(b.max.z-b.min.z)*.40)*(1.08+.32*t*t);
  for(let k=0;k<=segments;k++){
   const a=k/segments*Math.PI*2,fold=Math.cos(a*12),pleat=1+.065*t*t*fold,x=center.x+rx*Math.cos(a)*pleat,z=center.z+rz*Math.sin(a)*pleat;
   const yy=y+h*.012*t*t*t*Math.cos(a*6);positions.push(x,yy,z);
   // Stable rigid hip attachment for the waist; blend lower rows to nearby
   // original garment weights, preserving the animated source skeleton.
   let nearest=0,best=Infinity;
   for(let i=0;i<p.count;i++){
    const d=(p.getX(i)-x)**2+(p.getY(i)-y)**2+(p.getZ(i)-z)**2;
    if(d<best){best=d;nearest=i;}
   }
   const blend=t*.65,m=new Map([[pelvis,1-blend]]);
   for(let c=0;c<4;c++){const id=si.getComponent(nearest,c);m.set(id,(m.get(id)||0)+blend*sw.getComponent(nearest,c));}
   const top=[...m].sort((a,b)=>b[1]-a[1]).slice(0,4);while(top.length<4)top.push([0,0]);
   const sum=top.reduce((v,x)=>v+x[1],0)||1;
   joints.push(...top.map(x=>x[0]));weights.push(...top.map(x=>x[1]/sum));
   const color=plum.clone().lerp(fold>0?lavender:shadow,Math.abs(fold)*t*.33);
   if(j<=1)color.copy(shadow);else if(j===rings-1)color.lerp(silver,.85);else if(j===rings)color.copy(shadow);
   colors.push(color.r,color.g,color.b);
   if(j<rings&&k<segments){const i=j*(segments+1)+k,n=i+segments+1;indices.push(i,n,i+1,i+1,n,n+1);}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide});
 const skirt=new T.SkinnedMesh(geo,cloth);skirt.name='Moonlight_overskirt';skirt.position.copy(pants.position);skirt.quaternion.copy(pants.quaternion);skirt.scale.copy(pants.scale);skirt.bindMode=pants.bindMode;skirt.bind(pants.skeleton,pants.bindMatrix);skirt.frustumCulled=false;
 pants.parent.add(skirt);
 return {mesh:skirt,dispose(){skirt.removeFromParent();geo.dispose();cloth.dispose();}};
}
function mountChain(T,model){
 const neck=model.getObjectByName('Neck'),anchor=model.getObjectByName('neck');
 if(!neck?.isMesh||!anchor?.isBone)throw Error('Moonlight necklace anchor missing');
 const chain=new T.Group();chain.name='Moonlight_necklace';chain.matrixAutoUpdate=false;
 model.updateMatrixWorld(true);chain.matrix.copy(anchor.matrixWorld).invert().multiply(neck.matrixWorld);
 neck.geometry.computeBoundingBox();const nb=neck.geometry.boundingBox,nc=nb.getCenter(new T.Vector3()),ns=nb.getSize(new T.Vector3());
 const metal=new T.MeshStandardMaterial({color:0xdce1f3,metalness:.78,roughness:.27}),gem=new T.MeshStandardMaterial({color:0xbca3ff,metalness:.25,roughness:.2});
 // A visible hanging pendant with a continuous necklace path.
 const y=nb.min.y+ns.y*.46,front=nc.z+ns.z*.61,drop=ns.y*.24;
 const ringPath=new T.CatmullRomCurve3(Array.from({length:64},(_,i)=>{
  const a=i/64*Math.PI*2,f=Math.max(0,Math.sin(a));
  return new T.Vector3(nc.x+ns.x*.57*Math.cos(a),y-drop*f*f, nc.z+ns.z*.61*Math.sin(a));
 }),true);
 const ringGeo=new T.TubeGeometry(ringPath,64,Math.max(.0015,ns.x*.018),8,true),pendantGeo=new T.OctahedronGeometry(.011);
 chain.add(new T.Mesh(ringGeo,metal));
 const pendant=new T.Mesh(pendantGeo,gem);pendant.position.set(nc.x,y-drop-.012,front+.003);pendant.scale.set(.86,1.45,.65);chain.add(pendant);
 anchor.add(chain);
 return {mesh:chain,dispose(){chain.removeFromParent();ringGeo.dispose();pendantGeo.dispose();metal.dispose();gem.dispose();}};
}
export function mountMoonlightExtras(T,model,{skirt=true,neck=true}={}){
 let skirtControl=null,chainControl=null,disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;chainControl?.dispose();skirtControl?.dispose();};
 try{if(skirt)skirtControl=mountSkirt(T,model);if(neck)chainControl=mountChain(T,model);}
 catch(e){dispose();throw e;}
 return {skirt:skirtControl?.mesh??null,chain:chainControl?.mesh??null,dispose};
}

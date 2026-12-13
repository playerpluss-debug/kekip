// Ay Isigi: original removable 3D jewelry, in approved Gece head-shell coordinates.
export function mountMoonlightJewelry(T,model){
 const shell=model.getObjectByName('head_neck_implicit'),head=model.getObjectByName('head');
 if(!shell?.isMesh||!head?.isBone)throw Error('Gece head anchor missing');
 model.updateMatrixWorld(true);
 const root=new T.Group();root.name='moonlight-jewelry';root.matrixAutoUpdate=false;
 root.matrix.copy(head.matrixWorld).invert().multiply(shell.matrixWorld);
 const metal=new T.MeshStandardMaterial({color:0xd9e2f5,metalness:.82,roughness:.25});
 const gem=new T.MeshStandardMaterial({color:0xb69aff,metalness:.25,roughness:.18,emissive:0x342052,emissiveIntensity:.18});
 const ringGeo=new T.TorusGeometry(.012,.0022,8,24);
 const gemGeo=new T.OctahedronGeometry(.009,0);
 const linkGeo=new T.CylinderGeometry(.0015,.0015,.014,8);
 const items={};
 for(const side of [-1,1]){
  const group=new T.Group();group.name=side<0?'moon-ear-left':'moon-ear-right';
  group.position.set(side*.093,1.603,.005);
  const ring=new T.Mesh(ringGeo,metal);ring.rotation.y=side*.35;group.add(ring);
  const link=new T.Mesh(linkGeo,metal);link.position.y=-.019;group.add(link);
  const crystal=new T.Mesh(gemGeo,gem);crystal.position.y=-.032;crystal.scale.set(.75,1.4,.75);group.add(crystal);
  root.add(group);items[group.name]=group;
 }
 const crescent=new T.Group();crescent.name='moon-hairpin';crescent.position.set(.063,1.733,.073);crescent.rotation.z=-.35;
 const shape=new T.Shape();shape.absarc(0,0,.020,Math.PI*.2,Math.PI*1.8,false);shape.absarc(.010,0,.016,Math.PI*1.68,Math.PI*.32,true);shape.closePath();
 const moonGeo=new T.ExtrudeGeometry(shape,{depth:.003,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:1,steps:1,curveSegments:16});
 crescent.add(new T.Mesh(moonGeo,metal));const star=new T.Mesh(gemGeo,gem);star.scale.setScalar(.55);star.position.set(.018,.009,.005);crescent.add(star);root.add(crescent);items[crescent.name]=crescent;
 head.add(root);let disposed=false;
 return {root,setVisible(id,value){if(disposed||!Object.hasOwn(items,id))throw Error('Invalid jewelry');items[id].visible=!!value;},dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const g of [ringGeo,gemGeo,linkGeo,moonGeo])g.dispose();metal.dispose();gem.dispose();}};
}

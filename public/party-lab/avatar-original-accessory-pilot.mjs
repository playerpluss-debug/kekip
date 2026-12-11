// Original avatar accessory pilot. Geometry is created locally, no paid asset.
export function measureOriginalHead(THREE,actor){
 const head=actor.avatar.getObjectByName('head');
 const name=actor.character==='gece'?'Gece_head_reference':'Golge_head_surface_v1';
 const surface=actor.avatar.getObjectByName(name);
 if(!head?.isBone||!surface?.isMesh)throw Error('Original head surface unavailable: '+name);
 actor.avatar.updateMatrixWorld(true);
 const bounds=new THREE.Box3(),p=new THREE.Vector3(),positions=surface.geometry.getAttribute('position');
 for(let i=0;i<positions.count;i++){
  surface.getVertexPosition(i,p);
  surface.localToWorld(p);head.worldToLocal(p);bounds.expandByPoint(p);
 }
 const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 if(![size.x,size.y,size.z].every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid head bounds');
 return {size,center,top:bounds.max.y};
}
export function createOriginalCrown(T,fit){
 const group=new T.Group(),gold=new T.MeshStandardMaterial({color:0xe9bd69,metalness:.72,roughness:.28}),gem=new T.MeshStandardMaterial({color:0xa76cff,metalness:.15,roughness:.25});
 const rx=fit.size.x*.34,rz=fit.size.z*.34,h=fit.size.y*.13;
 const ring=new T.Mesh(new T.TorusGeometry(1,.065,10,64),gold);ring.rotation.x=Math.PI/2;ring.scale.set(rx,rz,Math.min(rx,rz));group.add(ring);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,x=Math.cos(a)*rx,z=Math.sin(a)*rz;
  const point=new T.Mesh(new T.ConeGeometry(rx*.15,h*(i%2===0?1:.72),5),gold);point.position.set(x,h*.42,z);group.add(point);
  if(i%2===0){const jewel=new T.Mesh(new T.OctahedronGeometry(rx*.095),gem);jewel.position.set(x,h*.98,z);group.add(jewel);}
 }
 return {object:group,position:[fit.center.x,fit.top-fit.size.y*.045,fit.center.z]};
}
export function disposeOriginalAccessory(object){
 const g=new Set(),m=new Set();object?.traverse(o=>{if(o.geometry)g.add(o.geometry);for(const mat of [].concat(o.material??[]))m.add(mat);});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());
}

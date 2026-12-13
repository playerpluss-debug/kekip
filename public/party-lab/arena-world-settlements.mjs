// Decorative city frontage, not an owned house. One replaceable frontage per property plot.
export function createSettlementFrontages(T,{scene,nodes,architecture}){
 const root=new T.Group();root.name='24 unowned city frontages';scene.add(root);
 const batches=new Map(),byNode=new Map(),hidden=new Set(),zero=new T.Matrix4().makeTranslation(0,-1000,0);
 for(const n of nodes.filter(n=>n.plot)){
  const p=n.plot,house=architecture.property(1,n.group);
  house.name='Unowned city frontage '+n.id;
  const angle=n.yaw+Math.PI/2;
  // Front faces the road; leave a green forecourt on the same plot.
  house.position.set(p.x-Math.sin(angle)*.68,p.y+.25,p.z-Math.cos(angle)*.68);
  house.rotation.y=angle;house.scale.setScalar(.78);house.updateMatrixWorld(true);
  house.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const key=o.geometry.uuid+':'+o.material.uuid;let b=batches.get(key);if(!b)batches.set(key,b={geo:o.geometry,mat:o.material,rows:[]});b.rows.push({node:n.id,matrix:o.matrixWorld.clone()});});
 }
 for(const b of batches.values()){
  const mesh=new T.InstancedMesh(b.geo,b.mat,b.rows.length);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  b.rows.forEach((row,i)=>{mesh.setMatrixAt(i,row.matrix);if(!byNode.has(row.node))byNode.set(row.node,[]);byNode.get(row.node).push({mesh,i,matrix:row.matrix});});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
 }
 function setHidden(id,value){if(!byNode.has(id)||hidden.has(id)===value)return;for(const {mesh,i,matrix} of byNode.get(id)){mesh.setMatrixAt(i,value?zero:matrix);mesh.instanceMatrix.needsUpdate=true;}if(value)hidden.add(id);else hidden.delete(id);}
 return {setHidden,stats:{frontages:byNode.size,batches:batches.size},hidden};
}

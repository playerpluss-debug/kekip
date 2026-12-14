// Decorative city frontage, not an owned house. One replaceable frontage per property plot.
export function createSettlementFrontages(T,{scene,nodes,architecture}){
 const root=new T.Group();root.name='24 unowned city frontages';scene.add(root);
 const batches=new Map(),byNode=new Map(),hidden=new Set(),faded=new Map(),models=new Map(),occluders=[],zero=new T.Matrix4().makeTranslation(0,-1000,0);
 for(const n of nodes.filter(n=>n.plot)){
  const p=n.plot,house=architecture.property(1,n.group);
  house.name='Unowned city frontage '+n.id;
  const angle=n.yaw+Math.PI/2;
  // Front faces the road; leave a green forecourt on the same plot.
  house.position.set(p.x-Math.sin(angle)*.68,p.y+.25,p.z-Math.cos(angle)*.68);
  house.rotation.y=angle;house.scale.setScalar(.78);house.updateMatrixWorld(true);
  models.set(n.id,house);const bounds=new T.Box3().setFromObject(house);occluders.push({bounds,enabled:()=>!hidden.has(n.id),setOpacity:alpha=>setFade(n.id,alpha)});house.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const key=o.geometry.uuid+':'+o.material.uuid;let b=batches.get(key);if(!b)batches.set(key,b={geo:o.geometry,mat:o.material,rows:[]});b.rows.push({node:n.id,matrix:o.matrixWorld.clone()});});
 }
 for(const b of batches.values()){
  const mesh=new T.InstancedMesh(b.geo,b.mat,b.rows.length);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  b.rows.forEach((row,i)=>{mesh.setMatrixAt(i,row.matrix);if(!byNode.has(row.node))byNode.set(row.node,[]);byNode.get(row.node).push({mesh,i,matrix:row.matrix});});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
 }
 function refresh(id){const off=hidden.has(id)||faded.has(id);for(const {mesh,i,matrix} of byNode.get(id)||[]){mesh.setMatrixAt(i,off?zero:matrix);mesh.instanceMatrix.needsUpdate=true;}const model=faded.get(id);if(model)model.visible=!hidden.has(id);}
 function setFade(id,alpha){const current=faded.get(id);if(alpha>=.995||hidden.has(id)){if(current){current.removeFromParent();const materials=new Set();current.traverse(o=>{if(o.isMesh)materials.add(o.material);});for(const m of materials)m.dispose();faded.delete(id);refresh(id);}return;}
  let model=current;if(!model){model=models.get(id).clone(true);const clones=new Map();model.traverse(o=>{if(o.isMesh){let m=clones.get(o.material);if(!m){m=o.material.clone();m.transparent=true;m.depthWrite=false;clones.set(o.material,m);}o.material=m;o.castShadow=false;}});root.add(model);faded.set(id,model);refresh(id);}
  model.traverse(o=>{if(o.isMesh)o.material.opacity=alpha;});
 }
 function setHidden(id,value){if(!byNode.has(id)||hidden.has(id)===value)return;if(value)hidden.add(id);else hidden.delete(id);if(value)setFade(id,1);refresh(id);}
 return {setHidden,occluders,stats:{frontages:byNode.size,batches:batches.size},hidden};
}

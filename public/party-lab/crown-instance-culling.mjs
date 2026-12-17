// Compact only immutable, opaque, non-shadow-casting decoration instances.
// Every cell has the union of its transformed mesh bounds, not just its centers.
// Keep the original full mesh bounds and never change gameplay objects.
export function staticInstanceCuller(T,batches,{cellSize=12,minInstances=24}={}){
 const records=[],matrix=new T.Matrix4(),box=new T.Box3(),worldBox=new T.Box3(),frustum=new T.Frustum(),projection=new T.Matrix4();
 for(const mesh of batches){
  if(!mesh.isInstancedMesh||mesh.count<minInstances||mesh.castShadow||mesh.userData.animatedInstances||Array.isArray(mesh.material)||mesh.material.transparent)continue;
  const full=mesh.count,cells=new Map(),colors=mesh.instanceColor?.array,matrices=mesh.instanceMatrix.array;
  mesh.geometry.computeBoundingBox();const bounds=mesh.geometry.boundingBox;
  if(!bounds||bounds.isEmpty())continue;
  for(let i=0;i<full;i++){
   matrix.fromArray(matrices,i*16);
   const x=matrix.elements[12],z=matrix.elements[14],key=Math.floor(x/cellSize)+':'+Math.floor(z/cellSize);
   if(!cells.has(key))cells.set(key,{indices:[],bounds:new T.Box3()});
   const cell=cells.get(key);cell.indices.push(i);cell.bounds.union(box.copy(bounds).applyMatrix4(matrix));
  }
  if(cells.size<2)continue;
  mesh.computeBoundingBox();mesh.computeBoundingSphere();
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.instanceColor?.setUsage(T.DynamicDrawUsage);
  const groups=[...cells.values()].map(({indices,bounds})=>{
   const data=new Float32Array(indices.length*16),color=colors?new Float32Array(indices.length*3):null;
   for(const [i,index] of indices.entries()){
    data.set(matrices.subarray(index*16,index*16+16),i*16);
    if(color)color.set(colors.subarray(index*3,index*3+3),i*3);
   }
   return {data,color,bounds,count:indices.length};
  });
  records.push({mesh,groups,full,key:null});
 }
 const total=records.reduce((sum,r)=>sum+r.full,0);
 let submitted=total,rewrites=0;
 function update(camera){
  camera.updateWorldMatrix(true,false);
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(projection);
  submitted=0;
  for(const r of records){
   const {mesh,groups}=r;mesh.updateWorldMatrix(true,false);
   const visible=[];
   for(let i=0;i<groups.length;i++)if(frustum.intersectsBox(worldBox.copy(groups[i].bounds).applyMatrix4(mesh.matrixWorld)))visible.push(i);
   const key=visible.join(',');
   if(key!==r.key){
    let offset=0;
    for(const i of visible){
     const g=groups[i];mesh.instanceMatrix.array.set(g.data,offset*16);
     if(g.color)mesh.instanceColor.array.set(g.color,offset*3);
     offset+=g.count;
    }
    mesh.count=offset;
    if(offset){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
    r.key=key;rewrites++;
   }
   submitted+=mesh.count;
  }
  return {batches:records.length,total,submitted,culled:total-submitted,rewrites};
 }
 return {update,stats:()=>({batches:records.length,total,submitted,culled:total-submitted,rewrites})};
}

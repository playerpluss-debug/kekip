import test from 'node:test';
import assert from 'node:assert/strict';
import {staticInstanceCuller} from '../public/party-lab/crown-instance-culling.mjs';

test('static instance cells retain exact transforms and colors, cull off-camera cells, and restore the overview',async t=>{
 let T;try{T=await import('three')}catch{return t.skip('Optional Three.js QA dependency')}
 const scene=new T.Scene(),parent=new T.Group();parent.position.x=5;scene.add(parent);
 const g=new T.BoxGeometry(2,2,2),m=new T.MeshStandardMaterial(),mesh=new T.InstancedMesh(g,m,4);
 const placements=[[-30,0,0],[-29,1,0],[30,0,0],[29,-1,0]];
 const matrix=new T.Matrix4(),color=new T.Color();
 placements.forEach(([x,y,z],i)=>{mesh.setMatrixAt(i,matrix.makeTranslation(x,y,z));mesh.setColorAt(i,color.setRGB(i/4,1,0));});
 parent.add(mesh);scene.updateMatrixWorld(true);
 const camera=new T.OrthographicCamera(-10,10,10,-10,.1,100);
 const look=x=>{camera.position.set(x,0,20);camera.lookAt(x,0,0);camera.updateMatrixWorld(true);};
 const controller=staticInstanceCuller(T,[mesh],{minInstances:2});
 look(-25);const left=controller.update(camera);assert.equal(left.total,4);assert.equal(left.submitted,2);assert.equal(left.culled,2);
 mesh.getMatrixAt(0,matrix);mesh.getColorAt(0,color);assert.equal(matrix.elements[12],-30);assert.equal(color.r,0);
 const version=mesh.instanceMatrix.version;controller.update(camera);assert.equal(mesh.instanceMatrix.version,version);
 look(35);const right=controller.update(camera);assert.equal(right.submitted,2);mesh.getMatrixAt(0,matrix);mesh.getColorAt(0,color);assert.equal(matrix.elements[12],30);assert.equal(color.r,.5);
 camera.left=-60;camera.right=60;camera.updateProjectionMatrix();look(5);assert.equal(controller.update(camera).submitted,4);
 const restored=[];for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);restored.push(matrix.elements[12]);}
 assert.deepEqual(restored.sort((a,b)=>a-b),[-30,-29,29,30]);
 mesh.dispose();g.dispose();m.dispose();
});

test('animated, transparent and shadow-casting batches cannot be compacted',async t=>{
 let T;try{T=await import('three')}catch{return t.skip('Optional Three.js QA dependency')}
 const g=new T.BoxGeometry(),m=new T.MeshStandardMaterial(),a=new T.InstancedMesh(g,m,24),b=new T.InstancedMesh(g,m,24),c=new T.InstancedMesh(g,m.clone(),24);
 a.userData.animatedInstances=true;b.castShadow=true;c.material.transparent=true;
 for(const o of [a,b,c])for(let i=0;i<24;i++)o.setMatrixAt(i,new T.Matrix4().makeTranslation(i*10,0,0));
 const controller=staticInstanceCuller(T,[a,b,c]);
 assert.equal(controller.stats().total,0);assert.equal(controller.stats().batches,0);
 for(const o of [a,b,c]){assert.equal(o.count,24);o.dispose();}c.material.dispose();m.dispose();g.dispose();
});

test('opaque building batching lowers draw objects but restores original meshes during occlusion',async t=>{
 let T;try{T=await import('three')}catch{return t.skip('Optional Three.js QA dependency')}
 const {batchOpaqueBuilding,meshOccluder}=await import('../public/party-lab/arena-world-occlusion.mjs');
 const scene=new T.Scene(),root=new T.Group();scene.add(root);root.position.x=3;
 const g=new T.BoxGeometry(),m=new T.MeshStandardMaterial(),parts=[];
 for(let i=0;i<6;i++){const o=new T.Mesh(g,m);o.position.x=i;o.castShadow=true;o.userData.kingdomStatic=true;root.add(o);parts.push(o);}
 const batching=batchOpaqueBuilding(T,root);assert.deepEqual(batching.stats,{original:6,batches:1,saved:5});
 const batch=root.children.find(o=>o.isInstancedMesh);assert.ok(batch.visible);assert.ok(parts.every(o=>!o.visible));
 const matrix=new T.Matrix4();batch.getMatrixAt(5,matrix);assert.equal(matrix.elements[12],5);
 const occ=meshOccluder(T,root,{batching});occ.setOpacity(.24);
 assert.equal(batch.visible,false);assert.ok(parts.every(o=>o.visible&&o.material.transparent&&o.material.opacity===.24&&!o.castShadow));
 occ.setOpacity(1);assert.ok(batch.visible);assert.ok(parts.every(o=>!o.visible&&o.material===m&&o.castShadow));
 occ.dispose();assert.ok(parts.every(o=>o.visible));assert.equal(batch.parent,null);
 g.dispose();m.dispose();
});

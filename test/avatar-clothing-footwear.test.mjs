import test from 'node:test';
import assert from 'node:assert/strict';
import {bindClothing,saveClothing,readClothing} from '../public/party-lab/avatar-clothing-3d.mjs';
function material(name){return {name,color:{set(value){this.value=value}},vertexColors:false,clone(){return material(name)},onBeforeCompile(){},customProgramCacheKey(){return ''},dispose(){this.disposed=true}}}
function mesh(name,names){const materials=names.map(material);return {name,isSkinnedMesh:true,material:materials.length===1?materials[0]:materials,geometry:{getAttribute:k=>['skinIndex','skinWeight'].includes(k)?{}:null},traverse(fn){fn(this)}}}
function model(meshes){return {getObjectByName:name=>meshes.find(m=>m.name===name)}}
test('Gece footwear recolors only shoe meshes, leaves sole and base materials untouched, restores on dispose',()=>{
 const meshes=[mesh('Top_continuous_sleeves',['Baked reference color (experimental)']),mesh('Pants_continuous_hips_legs',['Baked reference color (experimental)']),mesh('Shoe_L',['Baked reference color (experimental)']),mesh('Shoe_R',['Baked reference color (experimental)']),mesh('Sole_L',['Baked reference color (experimental)']),mesh('Sole_R',['Baked reference color (experimental)'])];
 const originals=meshes.map(m=>m.material),c=bindClothing(model(meshes),'gece');
 assert.deepEqual(c.available(),['top','bottom','shoes']);c.set('shoes','lavender');
 for(const i of [2,3]){assert.notEqual(meshes[i].material,originals[i]);assert.equal(meshes[i].material.color.value,'#ae97d8');}
 for(const i of [0,1,4,5])assert.equal(meshes[i].material,originals[i]);
 const clones=meshes.slice(2,4).map(m=>m.material);c.set('shoes','original');assert.ok(clones.every(m=>m.disposed));c.set('shoes','black');c.dispose();assert.deepEqual(meshes.map(m=>m.material),originals);
});
test('Golge shoe upper can change; rubber sole retains exact original material',()=>{
 const shoes=['L_shoe','R_shoe'].map(n=>mesh(n,['Golge | light rubber sole','Golge | dark base shoes']));
 const originals=shoes.map(m=>m.material),c=bindClothing(model(shoes),'golge');
 c.set('shoes','navy');for(let i=0;i<2;i++){assert.equal(shoes[i].material[0],originals[i][0]);assert.notEqual(shoes[i].material[1],originals[i][1]);}c.dispose();assert.deepEqual(shoes.map(m=>m.material),originals);
});
test('footwear selection is character-scoped and persists independently',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 saveClothing('gece',{top:'original',bottom:'original',shoes:'rose'},storage);
 saveClothing('golge',{top:'original',bottom:'original',shoes:'navy'},storage);
 assert.equal(readClothing('gece',storage).shoes,'rose');assert.equal(readClothing('golge',storage).shoes,'navy');
});
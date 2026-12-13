import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {ASSET_HATS,crownSection} from '../public/party-lab/avatar-asset-headwear.mjs';
const base=new URL('../public/party-lab/assets/premium-headwear/',import.meta.url);
const manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',base),'utf8'));
function parseGLB(buffer){
 assert.equal(buffer.readUInt32LE(0),0x46546c67);assert.equal(buffer.readUInt32LE(4),2);assert.equal(buffer.readUInt32LE(8),buffer.length);
 const len=buffer.readUInt32LE(12),json=JSON.parse(buffer.toString('utf8',20,20+len)),bin=20+len+8;
 function read(index,i,component=0){
  const a=json.accessors[index],v=json.bufferViews[a.bufferView],width={5126:4,5125:4,5123:2,5121:1}[a.componentType],arity=a.type==='VEC3'?3:1;
  const off=bin+(v.byteOffset??0)+(a.byteOffset??0)+i*(v.byteStride??arity*width)+component*width;
  return a.componentType===5126?buffer.readFloatLE(off):width===4?buffer.readUInt32LE(off):width===2?buffer.readUInt16LE(off):buffer.readUInt8(off);
 }
 const primitives=json.meshes.flatMap(m=>m.primitives);
 return {json,primitives,read};
}
function crossSection(glb,y){
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 const {json,primitives,read}=glb;
 for(const p of primitives){
  const count=json.accessors[p.indices].count,pos=p.attributes.POSITION;
  for(let k=0;k<count;k+=3){
   const vertices=[0,1,2].map(i=>{const n=read(p.indices,k+i);return [read(pos,n,0),read(pos,n,1),read(pos,n,2)];});
   for(let i=0;i<3;i++){
    const a=vertices[i],b=vertices[(i+1)%3];
    if((a[1]-y)*(b[1]-y)>0||a[1]===b[1])continue;
    const t=(y-a[1])/(b[1]-a[1]),x=a[0]+t*(b[0]-a[0]),z=a[2]+t*(b[2]-a[2]);
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
   }
  }
 }
 return [(maxX-minX)/2,(maxZ-minZ)/2,(maxZ+minZ)/2];
}
for(const item of manifest)test('Uploaded GLB geometry and integrity: '+item.id,()=>{
 const buffer=fs.readFileSync(new URL(item.id+'.glb',base));
 assert.equal(buffer.length,item.bytes);assert.equal(createHash('sha256').update(buffer).digest('hex'),item.sha256);
 const glb=parseGLB(buffer),p=ASSET_HATS[item.id];
 assert.equal(glb.primitives.reduce((n,v)=>n+glb.json.accessors[v.indices].count/3,0),item.triangles);
 assert.ok(Math.abs(p.height-item.bounds[1][1])<.0001);
 const sections=p.profile??[[p.seat,p.openingX,p.openingZ,p.centerZ]];
 for(const row of sections){
  const actual=crossSection(glb,row[0]*p.height);
  const expected=p.profile?crownSection(item.id,row[0]):row.slice(1);
  actual.forEach((value,i)=>assert.ok(Math.abs(value-expected[i])<.0045,item.id+' section '+row[0]+' component '+i+': '+value+' vs '+expected[i]));
 }
});

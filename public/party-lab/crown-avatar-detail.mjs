// Board-only draw indices. The validated GLB, joints, vertex attributes and
// wardrobe attachment points are left intact. No dependency on a remote CDN.
let library;
const cache=new Map();
async function simplify(){
 const {MeshoptSimplifier:m}=await import('./meshoptimizer/simplifier.mjs');
 if(!m.supported)return null;
 await m.ready;
 return m;
}
export async function optimizeActor(T,avatar,signal){
 const stats={before:0,after:0,meshes:0};
 const m=await (library??=simplify().catch(()=>null));
 if(!m||signal?.aborted)return stats;
 const meshes=new Set();
 avatar.traverse(o=>{if(o.isMesh&&o.geometry?.index)meshes.add(o.geometry)});
 for(const g of meshes){
  const pos=g.attributes.position,idx=g.index;
  if(!pos||pos.itemSize!==3||!(pos.array instanceof Float32Array)||pos.isInterleavedBufferAttribute||
    g.groups.length||g.drawRange.start||Number.isFinite(g.drawRange.count)||idx.count<12000||idx.count%3)continue;
  if(signal?.aborted)break;
  const data=new Uint32Array(idx.array);
  // Strong cache keys keep different faces and future mesh revisions separate.
  const hashes=await Promise.all([pos.array,data].map(async a=>new Uint32Array(await crypto.subtle.digest('SHA-256',a)).join('.')));
  const key=hashes.join('/');
  let reduced=cache.get(key);
  if(!reduced){
   if(signal?.aborted)break;
   const limit=3*Math.max(600,Math.floor(idx.count/30));
   const [indices,error]=m.simplify(data,pos.array,3,limit,.003,['LockBorder']);
   if(!Number.isFinite(error)||error>.00301||indices.length<3||indices.length>=idx.count)continue;
   reduced=pos.count<65535?new Uint16Array(indices):indices;
   if(cache.size>=64)cache.delete(cache.keys().next().value);
   cache.set(key,reduced);
  }
  stats.before+=idx.count/3;stats.after+=reduced.length/3;stats.meshes++;
  g.setIndex(new T.BufferAttribute(reduced,1));
 }
 return stats;
}

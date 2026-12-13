// GLTFLoader can split one named garment node into multiple skinned primitive meshes.
export function resolvePremiumGarment(model,name){
 const matches=[],seen=new Set();
 const add=o=>{if(o?.isSkinnedMesh&&o.geometry?.getAttribute('skinIndex')&&o.geometry?.getAttribute('skinWeight')&&!seen.has(o)){seen.add(o);matches.push(o);}};
 model.traverse(o=>{if(o.name===name){add(o);o.traverse(add);}});
 if(!matches.length)model.traverse(o=>{if(o.name?.startsWith(name+'_'))add(o);});
 if(/shoe/i.test(name)){
  const upper=matches.find(m=>[].concat(m.material??[]).some(mat=>/dark base shoes/i.test(mat?.name??'')));
  if(upper)return upper;
  const nonSole=matches.find(m=>!/sole/i.test(m.name)&&[].concat(m.material??[]).some(mat=>!/rubber sole/i.test(mat?.name??'')));
  if(nonSole)return nonSole;
 }
 if(matches.length)return matches[0];
 const available=[];model.traverse(o=>{if(o.isSkinnedMesh)available.push(o.name);});
 throw Error('Missing garment: '+name+'; available: '+available.join(', '));
}

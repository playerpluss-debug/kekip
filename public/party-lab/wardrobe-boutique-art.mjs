// Original lightweight item artwork and actual skinned-clothing thumbnail renderer.
// Uses the existing fitting-room WebGL context; never changes the live avatar's materials or pose.
const slotNames={top:'top',bottom:'bottom',shoes:'shoes',skirt:'bottom',av_top:'top',av_bottom:'bottom',av_shoes:'shoes',hat:'hat',glasses:'glasses',av_glasses:'glasses',earrings:'earrings',av_ear:'earrings',neck:'neck',av_neck:'neck',clip:'clip',av_wrist:'wrist'};
const shapes={
 top:'<path d="M35 19 19 28 6 47 24 58 32 48 31 91Q60 97 89 91L88 48 96 58 114 47 101 28 85 19Q60 43 35 19Z" fill="url(#cloth)" stroke="#f6dafa" stroke-opacity=".26"/><path d="M35 19Q60 44 85 19L80 27Q60 49 40 27Z" fill="#180d27" opacity=".48"/><path d="M32 48 37 38M88 48 83 38M33 88Q60 94 87 88" fill="none" stroke="#fff" opacity=".18"/>',
 bottom:'<path d="M31 14H89L96 102 68 105 60 53 52 105 24 102Z" fill="url(#cloth)" stroke="#f5d9fa" stroke-opacity=".25"/><path d="M31 24H89M60 24V52M37 29Q45 43 54 35M83 29Q75 43 66 35" stroke="#271831" stroke-opacity=".48" fill="none" stroke-width="2"/><path d="M31 99H51M69 99H91" stroke="#fff" opacity=".21"/>',
 shoes:'<g transform="translate(2 15)"><path d="M12 31 35 27 46 47Q55 53 66 58L70 73Q38 84 7 71L5 60Z" fill="url(#cloth)" stroke="#fff" stroke-opacity=".28"/><path d="M6 64Q37 76 69 68V77Q38 88 6 76Z" fill="#e1d9dd"/><path d="M32 38 44 40M35 45 49 48M38 52 54 55" stroke="#e9dce9" stroke-width="2.5"/><g transform="translate(42 -13) scale(.95)"><path d="M12 31 35 27 46 47Q55 53 66 58L70 73Q38 84 7 71L5 60Z" fill="url(#cloth)" stroke="#fff" stroke-opacity=".28"/><path d="M6 64Q37 76 69 68V77Q38 88 6 76Z" fill="#d8cedc"/><path d="M32 38 44 40M35 45 49 48M38 52 54 55" stroke="#e9dce9" stroke-width="2.5"/></g></g>',
 hat:'<path d="M22 64Q25 23 60 24Q95 23 98 64L98 76Q61 92 22 76Z" fill="url(#cloth)" stroke="#e9cddd" stroke-opacity=".5"/><ellipse cx="60" cy="76" rx="52" ry="10" fill="#a289b7" stroke="#e8c8dd" stroke-opacity=".55"/>',
 glasses:'<g fill="#9a80be" fill-opacity=".24" stroke="#d9b78c" stroke-width="3"><circle cx="30" cy="58" r="22"/><circle cx="90" cy="58" r="22"/><path d="M52 55Q60 47 68 55M8 52 0 43M112 52 120 43" fill="none"/></g>',
 earrings:'<g fill="none" stroke="#dfbc8a" stroke-width="3"><circle cx="31" cy="28" r="7"/><circle cx="89" cy="28" r="7"/><path d="M31 35v19M89 35v19"/></g><path d="m31 50 15 19-15 27-15-27Zm58 0 15 19-15 27-15-27Z" fill="url(#cloth)" stroke="#f5d7ef"/>',
 neck:'<path d="M15 22Q21 75 60 87 99 75 105 22" stroke="#dcbf9e" stroke-width="4" fill="none" stroke-dasharray="3 2"/><path d="m60 74 13 13-13 22-13-22Z" fill="url(#cloth)" stroke="#eac9ad" stroke-width="2"/>',
 clip:'<path d="M18 43Q9 24 38 40L60 56 82 40Q111 24 102 43L91 82Q81 90 60 66 39 90 29 82Z" fill="url(#cloth)" stroke="#e8c8df" stroke-opacity=".7"/><rect x="52" y="49" width="16" height="22" rx="5" fill="#e6c2de"/>',
 wrist:'<ellipse cx="60" cy="61" rx="40" ry="26" fill="none" stroke="url(#cloth)" stroke-width="11"/><path d="m60 30 12 10-12 13-12-13Z" fill="#e8c89f"/>',
 other:'<path d="M60 17 89 41 102 67 60 107 18 67 31 41Z" fill="url(#cloth)" stroke="#efcde7" stroke-opacity=".7"/><path d="M31 41H89L60 107Z" fill="#e4c2f6" opacity=".18"/>'
};
export function itemArtwork(product){
 const slot=slotNames[product.slot]||'other',hex=/^#[0-9a-f]{6}$/i.test(product.hex||'')?product.hex:'#a68aba';
 // These are category illustrations, not fabricated premium-item renders.
 return '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="cloth" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+hex+'"/><stop offset=".5" stop-color="'+hex+'"/><stop offset="1" stop-color="#241832"/></linearGradient></defs><ellipse cx="60" cy="111" rx="35" ry="4" fill="#d6b1e8" opacity=".18"/>'+shapes[slot]+'</svg>';
}
const meshNames={gece:{top:['Top_continuous_sleeves'],bottom:['Pants_continuous_hips_legs'],shoes:['Shoe_L','Shoe_R']},golge:{top:['Base_tee'],bottom:['Base_shorts'],shoes:['L_shoe','R_shoe']}};
export function createClothingThumbnails(T,renderer,actor){
 const cache=new Map(),groups=new Map(),size=112,scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,10),target=new T.WebGLRenderTarget(size,size,{depthBuffer:true}),pixels=new Uint8Array(size*size*4);
 const ambient=new T.HemisphereLight(0xffeef6,0x6a567d,2.4),key=new T.DirectionalLight(0xffe9cc,2.1);key.position.set(-3,5,5);scene.add(ambient,key);let disposed=false;
 function bake(slot){
  if(groups.has(slot))return groups.get(slot);
  const group=new T.Group(),bounds=new T.Box3(),found=new Set();actor.model.updateMatrixWorld(true);
  for(const name of meshNames[actor.character]?.[slot]||[]){const base=actor.model.getObjectByName(name);base?.traverse(mesh=>{
   if(!mesh.isSkinnedMesh||!mesh.geometry?.attributes.position||found.has(mesh))return;found.add(mesh);mesh.skeleton?.update();const geo=mesh.geometry.clone(),attr=geo.attributes.position,v=new T.Vector3();
   for(let i=0;i<attr.count;i++){mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld);attr.setXYZ(i,v.x,v.y,v.z)}
   geo.deleteAttribute('skinIndex');geo.deleteAttribute('skinWeight');geo.computeVertexNormals();geo.computeBoundingBox();bounds.union(geo.boundingBox);
   const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.65,metalness:.02});const item=new T.Mesh(geo,mat);item.frustumCulled=false;group.add(item);
  })}
  if(!group.children.length||bounds.isEmpty()){groups.set(slot,null);return null}
  const center=bounds.getCenter(new T.Vector3()),extent=bounds.getSize(new T.Vector3()),scale=1.55/Math.max(extent.x,extent.y,extent.z,.001);for(const item of group.children){item.geometry.translate(-center.x,-center.y,-center.z);item.geometry.scale(scale,scale,scale)}
  groups.set(slot,group);return group;
 }
 function image(p){
  if(disposed||!p.base)return null;if(cache.has(p.id))return cache.get(p.id);let group;
  const old=renderer.getRenderTarget(),oldAlpha=renderer.getClearAlpha(),oldColor=renderer.getClearColor(new T.Color()),oldViewport=renderer.getViewport(new T.Vector4()),oldScissor=renderer.getScissor(new T.Vector4()),oldTest=renderer.getScissorTest();
  try{group=bake(p.slot);if(!group)return null;for(const mesh of group.children){mesh.material.vertexColors=p.color==='original'&&!!mesh.geometry.attributes.color;mesh.material.color.set(p.hex||'#ffffff');mesh.material.needsUpdate=true}
   scene.add(group);camera.position.set(.30,.13,4);camera.lookAt(0,0,0);renderer.setRenderTarget(target);renderer.setViewport(0,0,size,size);renderer.setScissorTest(false);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,size,size,pixels);
   const cv=document.createElement('canvas');cv.width=cv.height=size;const ctx=cv.getContext('2d'),img=ctx.createImageData(size,size);for(let y=0;y<size;y++)img.data.set(pixels.subarray((size-1-y)*size*4,(size-y)*size*4),y*size*4);ctx.putImageData(img,0,0);const url=cv.toDataURL('image/png');cache.set(p.id,url);return url;
  }catch(e){cache.set(p.id,null);return null}finally{group?.removeFromParent();renderer.setRenderTarget(old);renderer.setViewport(oldViewport);renderer.setScissor(oldScissor);renderer.setScissorTest(oldTest);renderer.setClearColor(oldColor,oldAlpha)}
 }
 return {image,dispose(){if(disposed)return;disposed=true;target.dispose();for(const g of groups.values())g?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});groups.clear();cache.clear()}};
}

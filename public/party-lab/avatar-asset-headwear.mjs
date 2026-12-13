import {measureHead} from './avatar-head-measurements.mjs?v=2';
import {mountDesignedHeadwear} from './avatar-designed-headwear.mjs?v=2';
// Source GLB openings measured in asset-local coordinates, not the outer brim.
export const ASSET_HATS=Object.freeze({
 moonlight:{character:'gece',openingX:.083,openingZ:.088,centerZ:.020,base:.62,top:1.22,height:.0688,tint:0xffffff},
 neon:{character:'gece',openingX:.078,openingZ:.099,centerZ:-.035,base:.22,top:1.25,height:.1266285,tint:0xaab0e8},
 guardian:{character:'golge',openingX:.081,openingZ:.102,centerZ:0,base:.12,top:1.38,height:.190,tint:0x8c91a6},
 street:{character:'golge',openingX:.084,openingZ:.101,centerZ:0,base:.30,top:1.30,height:.1325,tint:0xc1c7ad}
});
export function fitAssetHat(m,id,hasHair=false){
 const p=ASSET_HATS[id];if(!p)throw Error('Unknown asset hat');
 const clearance=hasHair?(id==='moonlight'?1.12:1.10):1.025;
 const sx=m.size.x*.5*clearance/p.openingX,sz=m.size.z*.5*clearance/p.openingZ,sy=m.rise*(p.top-p.base)/p.height;
 return {scale:[sx,sy,sz],position:[m.center.x,m.middle.y+m.rise*p.base,m.center.z-p.centerZ*sz]};
}
// One cached source per product per page. Only instance materials are disposed
// on removal; shared GLB buffers and textures are kept until page shutdown.
export function createAssetHeadwear(T,loader,{onStatus=()=>{}}={}){
 const sources=new Map(),active=new Set();let closed=false;
 function load(id){
  if(closed)return Promise.reject(Error('Headwear provider closed'));
  if(!sources.has(id)){
   const url=new URL('./assets/premium-headwear/'+id+'.glb',import.meta.url).href;
   const promise=loader.loadAsync(url).then(gltf=>{
    if(!gltf.scene?.children.length)throw Error('Empty GLB');
    if(closed){destroySource(gltf.scene);throw Error('Headwear provider closed');}
    return gltf.scene;
   });
   sources.set(id,promise);promise.catch(()=>{if(sources.get(id)===promise)sources.delete(id);});
  }
  return sources.get(id);
 }
 function destroySource(scene){
  const set=new Set();
  scene.traverse(o=>{if(!o.isMesh)return;set.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){set.add(m);for(const v of Object.values(m))if(v?.isTexture)set.add(v);}});
  for(const o of set)o?.dispose?.();
 }
 function mount(model,ch,id){
  if(closed||ASSET_HATS[id]?.character!==ch)throw Error('Invalid asset headwear');
  const m=measureHead(T,model,ch),fit=fitAssetHat(m,id,!!model.getObjectByName(ch+'_PreFitted_Hair'));
  let fallback=mountDesignedHeadwear(T,model,ch,id),instance=null,dead=false;const materials=[];
  const ctl={dispose(){if(dead)return;dead=true;active.delete(ctl);fallback?.dispose();fallback=null;instance?.removeFromParent();for(const mat of materials)mat.dispose();}};
  active.add(ctl);onStatus({id,state:'loading'});
  ctl.ready=load(id).then(source=>{
   if(dead||closed)return false;
   const clone=source.clone(true);
   const root=new T.Group();root.name=id+'-asset-headwear';root.matrixAutoUpdate=false;root.matrix.copy(m.matrix);
   clone.position.set(...fit.position);clone.scale.set(...fit.scale);
   clone.traverse(o=>{if(!o.isMesh)return;const tint=mat=>{const c=mat.clone();materials.push(c);if(id!=='moonlight'&&c.color)c.color.multiply(new T.Color(ASSET_HATS[id].tint));return c;};o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material);});
   root.add(clone);m.head.add(root);instance=root;fallback?.dispose();fallback=null;onStatus({id,state:'asset'});return true;
  }).catch(error=>{if(!dead&&!closed)onStatus({id,state:'fallback',message:String(error.message||error)});return false;});
  return ctl;
 }
 return {mount,dispose(){if(closed)return;closed=true;for(const c of [...active])c.dispose();for(const p of sources.values())p.then(destroySource,()=>{});sources.clear();}};
}

import {measureHead} from './avatar-head-measurements.mjs?v=2';
import {mountDesignedHeadwear} from './avatar-designed-headwear.mjs?v=2';
// Actual GLB cross sections measured from the uploaded meshes. Brims are
// excluded from crown fitting. Values are in source GLB coordinates.
export const ASSET_HATS=Object.freeze({
 moonlight:{character:'gece',openingX:.0879,openingZ:.091,centerZ:.023,base:.64,top:1.16,height:.0688,seat:.10,tint:0xffffff},
 neon:{character:'gece',openingX:.084,openingZ:.104,centerZ:-.034,base:.36,top:1.20,height:.1266285,seat:.15,tint:0xffffff,profile:[[.10,.084,.099,-.028],[.20,.0834,.105,-.0342],[.35,.0804,.1005,-.0333],[.50,.0747,.094,-.0337],[.70,.0604,.0768,-.0338],[.85,.0417,.0543,-.034],[.95,.017,.0249,-.0343]]},
 guardian:{character:'golge',openingX:.084,openingZ:.104,centerZ:0,base:.53,top:1.36,height:.190,seat:.30,tint:0xc4c8d4,profile:[[.20,.093,.113,0],[.35,.084,.104,0],[.50,.0802,.0997,0],[.70,.0675,.0852,0],[.85,.0496,.0643,0],[.95,.0289,.039,0]]},
 street:{character:'golge',openingX:.084,openingZ:.104,centerZ:0,base:.49,top:1.19,height:.1325,seat:.18,tint:0xb8c1a4,profile:[[.20,.084,.1044,0],[.35,.0818,.1018,0],[.50,.0798,.0998,0],[.70,.0767,.0965,0],[.85,.0738,.0925,0],[.95,.0719,.064,0]]}
});
export function fitAssetHat(m,id,hasHair=false){
 const p=ASSET_HATS[id];if(!p)throw Error('Unknown asset hat');
 const clearance=hasHair?(id==='moonlight'?1.015:id==='street'?1.075:1.025):1.005;
 const sx=m.size.x*.5*clearance/p.openingX,sz=m.size.z*.5*clearance/p.openingZ;
 const sy=m.rise*(p.top-p.base)/(p.height*(1-p.seat));
 return {scale:[sx,sy,sz],position:[m.center.x,m.middle.y+m.rise*p.base-p.height*p.seat*sy,m.center.z-p.centerZ*sz]};
}
function measureSeat(T,m,id,model,ch){
 const p=ASSET_HATS[id],y=m.middle.y+m.rise*p.base,box=new T.Box3(),v=new T.Vector3(),positions=m.shell.geometry.getAttribute('position');
 for(let i=0;i<positions.count;i++){m.shell.getVertexPosition(i,v);if(Math.abs(v.y-y)<m.rise*.12)box.expandByPoint(v);}
 // Tiara sits against the hairstyle, not against the bare skull.
 const hair=model.getObjectByName(ch+'_PreFitted_Hair');
 if(id==='moonlight'&&hair){
  const inv=m.shell.matrixWorld.clone().invert();
  hair.traverse(o=>{const a=o.geometry?.getAttribute('position');if(!o.isMesh||!a)return;const mx=inv.clone().multiply(o.matrixWorld);
   for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(mx);if(Math.abs(v.y-y)<m.rise*.08)box.expandByPoint(v);}
  });
 }
 if(box.isEmpty())return m;
 const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 if(size.x<m.size.x*.55||size.z<m.size.z*.55)return m;
 // Bounded calibration: no ear, ponytail or long side-lock drives the hat size.
 size.x=Math.min(size.x,m.size.x*(id==='moonlight'?1.10:1.01));size.z=Math.min(size.z,m.size.z*(id==='moonlight'?1.10:1.01));
 return {...m,size,center};
}
export function crownSection(id,t){
 const rows=ASSET_HATS[id]?.profile;if(!rows)return null;
 t=Math.max(rows[0][0],Math.min(.95,t));
 for(let i=1;i<rows.length;i++)if(t<=rows[i][0]){
  const a=rows[i-1],b=rows[i],u=(t-a[0])/(b[0]-a[0]);return a.slice(1).map((n,k)=>n+(b[k+1]-n)*u);
 }
 return rows.at(-1).slice(1);
}
// Non-destructive fitted hair variant: tuck only upper hair into the measured
// crown cross-sections. Leave visible fringe below the hat and rear ponytail.
// Match the real crown shell to the skull, not just the nominal seat.
// Expand individual cross sections only where the posed bare skull needs room.
export function skullClearanceProfile(T,m,id,fit){
 const p=ASSET_HATS[id];if(!p.profile)return null;
 const [sx,sy,sz]=fit.scale,[ox,oy,oz]=fit.position;
 const bands=Array(21).fill(1),v=new T.Vector3(),a=m.shell.geometry.getAttribute('position');
 for(let i=0;i<a.count;i++){
  m.shell.getVertexPosition(i,v);
  const t=(v.y-oy)/(sy*p.height);if(t<p.seat-.045||t>.94)continue;
  const [rx,rz,cz]=crownSection(id,t);
  const ratio=Math.hypot((v.x-ox)/(sx*rx),((v.z-oz)/sz-cz)/rz)*1.045;
  if(ratio<=1)continue;
  const k=Math.max(0,Math.min(20,Math.round(t*20)));
  for(let j=Math.max(0,k-2);j<=Math.min(20,k+2);j++)bands[j]=Math.max(bands[j],1+(ratio-1)*(1-Math.abs(j-k)*.18));
 }
 return bands;
}
function clearanceAt(bands,t){
 if(!bands)return 1;
 const x=Math.max(0,Math.min(20,t*20)),i=Math.floor(x);return bands[i]+(bands[Math.min(20,i+1)]-bands[i])*(x-i);
}
export function shapeAssetPoint(id,x,y,z,bands){
 const p=ASSET_HATS[id],t=y/p.height;
 if(!p.profile)return [x,y,z];
 const [rx,rz,cz]=crownSection(id,t),dx=x,dz=z-cz;
 const radial=Math.hypot(dx/rx,dz/rz);
 const f=clearanceAt(bands,t);
 // Separate the projecting brim from the crown. Keep the seat connected;
 // shorten only the brim's excess beyond the crown perimeter.
 let k=f;
 if(id==='street'&&t<.19&&radial>1){const reduced=1+(radial-1)*.60;k=f*reduced/radial;}
 // Subtle curved lip on the baseball cap, preserving the central visor.
 if(id==='neon'&&t<.10&&z>.070){const e=Math.min(1,(z-.070)/.069);y-=.011*e*Math.min(1,(Math.abs(x)/.084)**2);}
 // Round the beanie cuff's upper/lower corners without changing the seat.
 if(id==='guardian'&&t<.25&&radial>1){const round=.035*Math.abs(t-.125)/.125;k*=1-Math.min(.035,round);}
 return [dx*k,y,cz+dz*k];
}
function shapeInstance(T,clone,id,bands,geometries){
 if(!ASSET_HATS[id].profile)return;
 clone.updateMatrixWorld(true);
 const v=new T.Vector3();
 clone.traverse(o=>{
  if(!o.isMesh||!o.geometry?.getAttribute('position'))return;
  const g=o.geometry.clone(),a=g.getAttribute('position'),to=o.matrixWorld.clone(),back=to.clone().invert();
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(to);v.set(...shapeAssetPoint(id,v.x,v.y,v.z,bands)).applyMatrix4(back);a.setXYZ(i,v.x,v.y,v.z);}
  a.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;geometries.push(g);
 });
}
export function hairTuckBlend(id,t,z,seat){
 const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
 const vertical=smooth(seat-.11,seat+.015,t);
 // Smooth, continuous attenuation over the rear crown. The tail must never
 // have adjacent vertices on opposite sides of a hard selection boundary.
 return id==='neon'?vertical*smooth(-.105,-.045,z):vertical;
}
function tuckHair(T,model,ch,id,m,fit,bands){
 if(id==='moonlight')return ()=>{};
 const group=model.getObjectByName(ch+'_PreFitted_Hair');if(!group)return ()=>{};
 const p=ASSET_HATS[id],changes=[],v=new T.Vector3(),inv=m.shell.matrixWorld.clone().invert();
 const [sx,sy,sz]=fit.scale,[ox,oy,oz]=fit.position;
 try{
  group.traverse(o=>{
   if(!o.isMesh||o.isSkinnedMesh||!o.geometry?.getAttribute('position'))return;
   const original=o.geometry,g=original.clone(),a=g.getAttribute('position'),to=inv.clone().multiply(o.matrixWorld),back=to.clone().invert();let changed=0;
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(to);
    let x=(v.x-ox)/sx,y=(v.y-oy)/sy,z=(v.z-oz)/sz,t=y/p.height;
    const blend=hairTuckBlend(id,t,z,p.seat);if(blend<=0)continue;
    const tt=Math.min(.91,Math.max(p.seat,t)),section=crownSection(id,tt);if(!section)continue;
    const [rx,rz,cz]=section,clearance=clearanceAt(bands,tt),rr=Math.hypot(x/(rx*.85*clearance),(z-cz)/(rz*.85*clearance));
    
    if(rr>1){x+=(x/rr-x)*blend;z+=(cz+(z-cz)/rr-z)*blend;}
    if(t>.91)y+=(p.height*.91-y)*blend;
    if(rr<=1&&t<=.91)continue;
    v.set(ox+x*sx,oy+y*sy,oz+z*sz).applyMatrix4(back);a.setXYZ(i,v.x,v.y,v.z);changed++;
   }
   if(!changed){g.dispose();return;}
   a.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();changes.push({o,original,g});o.geometry=g;
  });
 }catch(error){for(const {o,original,g} of changes){o.geometry=original;g.dispose();}throw error;}
 return ()=>{const attached=model.getObjectByName(ch+'_PreFitted_Hair')===group;for(const {o,original,g} of changes){if(o.geometry===g){o.geometry=original;if(!attached)original.dispose();}g.dispose();}};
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
  const m=measureHead(T,model,ch),fit=fitAssetHat(measureSeat(T,m,id,model,ch),id,!!model.getObjectByName(ch+'_PreFitted_Hair'));
  let fallback=mountDesignedHeadwear(T,model,ch,id),instance=null,dead=false,restoreHair=()=>{};const materials=[],geometries=[];
  const ctl={dispose(){if(dead)return;dead=true;active.delete(ctl);fallback?.dispose();fallback=null;instance?.removeFromParent();restoreHair();for(const mat of materials)mat.dispose();for(const g of geometries)g.dispose();}};
  active.add(ctl);onStatus({id,state:'loading'});
  ctl.ready=load(id).then(source=>{
   if(dead||closed)return false;
   const clone=source.clone(true),bands=skullClearanceProfile(T,m,id,fit);
   shapeInstance(T,clone,id,bands,geometries);
   const root=new T.Group();root.name=id+'-asset-headwear';root.matrixAutoUpdate=false;root.matrix.copy(m.matrix);
   clone.position.set(...fit.position);clone.scale.set(...fit.scale);
   clone.traverse(o=>{if(!o.isMesh)return;const tint=mat=>{const c=mat.clone();materials.push(c);if(id==='moonlight'&&!/crystal/i.test(c.name)){c.map=null;c.metalnessMap=null;c.roughnessMap=null;c.aoMap=null;c.color.setHex(0xd9dce8);c.metalness=.32;c.roughness=.33;}else if(id!=='moonlight'){c.color?.multiply(new T.Color(ASSET_HATS[id].tint));c.metalness=0;c.roughness=.85;}return c;};o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material);});
   restoreHair=tuckHair(T,model,ch,id,m,fit,bands);root.add(clone);m.head.add(root);instance=root;fallback?.dispose();fallback=null;onStatus({id,state:'asset'});return true;
  }).catch(error=>{if(!dead&&!closed)onStatus({id,state:'fallback',message:String(error.message||error)});return false;});
  return ctl;
 }
 return {mount,dispose(){if(closed)return;closed=true;for(const c of [...active])c.dispose();for(const p of sources.values())p.then(destroySource,()=>{});sources.clear();}};
}

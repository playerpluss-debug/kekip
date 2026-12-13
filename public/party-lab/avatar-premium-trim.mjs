import {resolvePremiumGarment} from './avatar-premium-garment-resolver.mjs?v=1';
// Raised, skin-weighted garment trim. All coordinates are relative to the
// actual garment, not a fixed character body. No changes to source meshes.
const profiles={
 gece:{top:'Top_continuous_sleeves',bottom:'Pants_continuous_hips_legs',left:'Shoe_L',right:'Shoe_R'},
 golge:{top:'Base_tee',bottom:'Base_shorts',left:'L_shoe',right:'R_shoe'}
};
// [slot, x0, y0, x1, y1, width, thickness, color] in front-view normalized coordinates.
export const TRIM_LAYOUTS=Object.freeze({
 moonlight:[
 ['top',-.25,.18,-.25,.70,.017,.004,0xd8dced],['top',.25,.18,.25,.70,.017,.004,0xd8dced],
 ['top',-.27,.17,.27,.17,.026,.005,0xbba3eb],['top',-.07,.64,.07,.64,.045,.006,0xdce4f8],
 ['top',-.04,.58,.04,.58,.025,.004,0xbba3eb],['left',-.52,.50,.52,.50,.035,.004,0xcbd6ec],['right',-.52,.50,.52,.50,.035,.004,0xcbd6ec]],
 neon:[
 ['top',0,.17,0,.80,.025,.005,0x131821],['top',0,.65,0,.74,.045,.009,0x27e3d6],
 ['top',-.33,.28,-.14,.28,.035,.004,0x27e3d6],['top',.14,.28,.33,.28,.035,.004,0x27e3d6],
 ['bottom',-.65,.19,-.65,.76,.038,.004,0x27e3d6],['bottom',.65,.19,.65,.76,.038,.004,0xe951bb],
 ['left',-.56,.35,.56,.35,.058,.006,0x27e3d6],['right',-.56,.35,.56,.35,.058,.006,0xe951bb]],
 guardian:[
 ['top',-.28,.75,.23,.25,.065,.007,0xabb7cb],['top',-.28,.75,.23,.25,.026,.011,0x34313f],
 ['top',.17,.35,.29,.35,.065,.010,0xabb7cb],['top',-.26,.17,.26,.17,.040,.007,0x7855ad],
 ['bottom',-.72,.38,-.48,.38,.072,.005,0x484356],['bottom',.48,.38,.72,.38,.072,.005,0x484356],
 ['left',-.48,.53,.48,.53,.065,.006,0xabb7cb],['right',-.48,.53,.48,.53,.065,.006,0xabb7cb]],
 street:[
 ['top',-.32,.35,-.13,.35,.11,.006,0x676c59],['top',-.32,.40,-.13,.40,.026,.009,0xe2bd80],
 ['top',.13,.35,.32,.35,.11,.006,0x676c59],['top',.13,.40,.32,.40,.026,.009,0xe2bd80],
 ['bottom',-.77,.46,-.40,.46,.12,.008,0x676c59],['bottom',.40,.46,.77,.46,.12,.008,0x676c59],
 ['bottom',-.77,.53,-.40,.53,.025,.012,0xe2bd80],['bottom',.40,.53,.77,.53,.025,.012,0xe2bd80],
 ['left',-.53,.45,.53,.45,.045,.006,0xece8d9],['right',-.53,.45,.53,.45,.045,.006,0xece8d9]]
});
export function blendSkinWeights(triples){
 const weights=new Map();
 for(const {joints,weights:ws,factor} of triples)for(let i=0;i<4;i++)if(ws[i]>0&&factor>0)weights.set(joints[i],(weights.get(joints[i])||0)+ws[i]*factor);
 const top=[...weights].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,4);
 const sum=top.reduce((v,e)=>v+e[1],0);if(!(sum>0))throw Error('Invalid trim skin weights');
 while(top.length<4)top.push([0,0]);
 return {joints:top.map(e=>e[0]),weights:top.map(e=>e[1]/sum)};
}
export function garmentSurfaceProjector(g){
 const p=g.getAttribute('position'),si=g.getAttribute('skinIndex'),sw=g.getAttribute('skinWeight'),idx=g.index;
 if(!p||!si||!sw)return null;
 g.computeBoundingBox();const b=g.boundingBox,dx=b.max.x-b.min.x,dy=b.max.y-b.min.y;
 if(dx<=0||dy<=0)return null;
 const xs=[],ys=[],zs=[],skin=[];
 for(let i=0;i<p.count;i++){xs.push((p.getX(i)-b.min.x)/dx*2-1);ys.push((p.getY(i)-b.min.y)/dy);zs.push(p.getZ(i));skin.push({joints:[0,1,2,3].map(k=>si.getComponent(i,k)),weights:[0,1,2,3].map(k=>sw.getComponent(i,k))});}
 const triangles=[],count=idx?idx.count:p.count;
 for(let i=0;i+2<count;i+=3){
  const a=idx?idx.getX(i):i,c=idx?idx.getX(i+1):i+1,d=idx?idx.getX(i+2):i+2;
  const den=(ys[c]-ys[d])*(xs[a]-xs[d])+(xs[d]-xs[c])*(ys[a]-ys[d]);
  if(Math.abs(den)<1e-10)continue;
  triangles.push([a,c,d,den,Math.min(xs[a],xs[c],xs[d]),Math.max(xs[a],xs[c],xs[d]),Math.min(ys[a],ys[c],ys[d]),Math.max(ys[a],ys[c],ys[d])]);
 }
 return (x,y,lift)=>{
  let z=-Infinity,chosen=null;
  for(const [a,c,d,den,x0,x1,y0,y1] of triangles){
   if(x<x0||x>x1||y<y0||y>y1)continue;
   const u=((ys[c]-ys[d])*(x-xs[d])+(xs[d]-xs[c])*(y-ys[d]))/den;
   const v=((ys[d]-ys[a])*(x-xs[d])+(xs[a]-xs[d])*(y-ys[d]))/den,w=1-u-v;
   if(Math.min(u,v,w)<-1e-7)continue;
   const zz=zs[a]*u+zs[c]*v+zs[d]*w;
   if(zz>z){z=zz;chosen=[[a,u],[c,v],[d,w]];}
  }
  if(!chosen)return null;
  return {p:[b.min.x+(x+1)*dx*.5,b.min.y+y*dy,z+lift],...blendSkinWeights(chosen.map(([i,factor])=>({...skin[i],factor})))};
 };
}
function buildTrim(T,source,layout){
 const project=garmentSurfaceProjector(source.geometry);if(!project)return null;
 const positions=[],joints=[],weights=[],colors=[],indices=[];
 for(const [,x0,y0,x1,y1,width,lift,hex] of layout){
  const vx=x1-x0,vy=y1-y0,length=Math.hypot(vx,vy);if(length<1e-6)continue;
  const nx=-vy/length*width*.5,ny=vx/length*width*.5;
  const color=new T.Color(hex),steps=Math.max(2,Math.ceil(length*22));
  let last=null;
  for(let i=0;i<=steps;i++){
   const f=i/steps,x=x0+vx*f,y=y0+vy*f;
   const samples=[project(x-nx,y-ny,lift*.35),project(x,y,lift),project(x+nx,y+ny,lift*.35)];
   if(samples.some(s=>!s)){last=null;continue;}
   const base=positions.length/3;
   for(const s of samples){positions.push(...s.p);joints.push(...s.joints);weights.push(...s.weights);colors.push(color.r,color.g,color.b);}
   if(last!==null)for(let k=0;k<2;k++)indices.push(last+k,base+k,last+k+1,last+k+1,base+k,base+k+1);
   last=base;
  }
 }
 if(!indices.length)return null;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 return g;
}
export function mountPremiumTrim(T,model,ch,id,{slots=['top','bottom','shoes']}={}){
 const profile=profiles[ch],layout=TRIM_LAYOUTS[id];if(!profile||!layout)throw Error('Unknown trim collection');
 const meshes=[],material=new T.MeshStandardMaterial({vertexColors:true,roughness:id==='moonlight'||id==='guardian'?.43:.63,metalness:id==='moonlight'||id==='guardian'?.34:.08,side:T.DoubleSide});
 let disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;for(const mesh of meshes){mesh.removeFromParent();mesh.geometry.dispose();}material.dispose();};
 try{
  for(const [slot,name] of Object.entries(profile)){
   if(!slots.includes(slot==='left'||slot==='right'?'shoes':slot))continue;
   const source=resolvePremiumGarment(model,name);if(!source.parent)continue;
   const geo=buildTrim(T,source,layout.filter(l=>l[0]===slot));if(!geo)continue;
   const mesh=new T.SkinnedMesh(geo,material);meshes.push(mesh);mesh.name='premium-trim-'+slot;mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale);mesh.bindMode=source.bindMode;mesh.bind(source.skeleton,source.bindMatrix);mesh.frustumCulled=false;source.parent.add(mesh);
  }
 }catch(error){dispose();throw error;}
 return Object.freeze({dispose,count:meshes.length});
}

import {resolvePremiumGarment} from './avatar-premium-garment-resolver.mjs?v=1';
import {blendSkinWeights} from './avatar-premium-trim.mjs?v=5';
// Upper shoe surface details in normalized horizontal coordinates: x across,
// z along the shoe. Project onto the highest triangle and inherit its skin.
export const FOOTWEAR_STYLES=Object.freeze({
 moonlight:{panel:0x74598e,trim:0xcbd6ec,lace:0xbba3eb,kind:'strap'},
 neon:{panel:0x423466,trim:0x27e3d6,lace:0xe951bb,kind:'lace'},
 guardian:{panel:0x484356,trim:0xabb7cb,lace:0x34313f,kind:'armor'},
 street:{panel:0x676c59,trim:0xe2bd80,lace:0xece8d9,kind:'lace'}
});
export function footwearPaths(id){
 const s=FOOTWEAR_STYLES[id];if(!s)throw Error('Unknown footwear');
 const paths=[];
 const line=(x0,z0,x1,z1,width,color)=>paths.push({x0,z0,x1,z1,width,color});
 // A shaped toe-cap seam plus distinctly styled instep details.
 line(-.62,.42,0,.62,.065,s.trim);line(0,.62,.62,.42,.065,s.trim);
 if(s.kind==='strap'){
  for(const z of [-.15,.13])line(-.58,z,.58,z,.16,s.panel);
  line(-.18,.13,.18,.13,.085,s.trim);
 }else if(s.kind==='armor'){
  for(const z of [-.18,.09,.34])line(-.55,z,.55,z,.19,s.panel);
  line(-.40,.34,.40,.34,.06,s.trim);
  line(0,-.33,0,.38,.075,s.trim);
 }else{
  for(const z of [-.24,-.05,.14,.33]){
   line(-.34,z,.34,z+.12,.060,s.lace);
   line(.34,z,-.34,z+.12,.060,s.trim);
  }
  line(-.44,-.35,-.44,.45,.11,s.panel);
  line(.44,-.35,.44,.45,.11,s.panel);
 }
 return paths;
}
function topProjector(g){
 const p=g.getAttribute('position'),si=g.getAttribute('skinIndex'),sw=g.getAttribute('skinWeight'),idx=g.index;
 if(!p||!si||!sw)throw Error('Missing footwear weights');
 g.computeBoundingBox();const b=g.boundingBox,dx=b.max.x-b.min.x,dz=b.max.z-b.min.z,h=b.max.y-b.min.y;
 if(Math.min(dx,dz,h)<=1e-7)throw Error('Invalid shoe bounds');
 const vertices=Array.from({length:p.count},(_,i)=>({x:(p.getX(i)-b.min.x)/dx*2-1,z:(p.getZ(i)-b.min.z)/dz*2-1,y:p.getY(i),joints:[0,1,2,3].map(k=>si.getComponent(i,k)),weights:[0,1,2,3].map(k=>sw.getComponent(i,k))}));
 const tris=[];
 for(let i=0;i+2<(idx?idx.count:p.count);i+=3){
  const [a,c,d]=[0,1,2].map(k=>vertices[idx?idx.getX(i+k):i+k]);
  const den=(c.z-d.z)*(a.x-d.x)+(d.x-c.x)*(a.z-d.z);
  if(Math.abs(den)>1e-9)tris.push({a,c,d,den,minX:Math.min(a.x,c.x,d.x),maxX:Math.max(a.x,c.x,d.x),minZ:Math.min(a.z,c.z,d.z),maxZ:Math.max(a.z,c.z,d.z)});
 }
 return (x,z,lift)=>{
  let y=-Infinity,hit=null;
  for(const {a,c,d,den,minX,maxX,minZ,maxZ} of tris){
   if(x<minX||x>maxX||z<minZ||z>maxZ)continue;
   const u=((c.z-d.z)*(x-d.x)+(d.x-c.x)*(z-d.z))/den,v=((d.z-a.z)*(x-d.x)+(a.x-d.x)*(z-d.z))/den,w=1-u-v;
   if(Math.min(u,v,w)<-1e-7)continue;
   const yy=a.y*u+c.y*v+d.y*w;
   if(yy>y){y=yy;hit=[{...a,factor:u},{...c,factor:v},{...d,factor:w}];}
  }
  if(!hit)return null;
  return {p:[b.min.x+(x+1)*dx*.5,y+h*lift,b.min.z+(z+1)*dz*.5],...blendSkinWeights(hit)};
 };
}
function build(T,source,id){
 const project=topProjector(source.geometry),positions=[],joints=[],weights=[],colors=[],indices=[];
 for(const {x0,z0,x1,z1,width,color} of footwearPaths(id)){
  const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),nx=-dz/len*width*.5,nz=dx/len*width*.5,c=new T.Color(color);let last=null;
  const steps=Math.max(4,Math.ceil(len*16));
  for(let i=0;i<=steps;i++){
   const t=i/steps,x=x0+dx*t,z=z0+dz*t;
   const samples=[project(x-nx,z-nz,.025),project(x,z,.055),project(x+nx,z+nz,.025)];
   if(samples.some(p=>!p)){last=null;continue;}
   const start=positions.length/3;
   for(const p of samples){positions.push(...p.p);joints.push(...p.joints);weights.push(...p.weights);colors.push(c.r,c.g,c.b);}
   if(last!==null)for(let k=0;k<2;k++)indices.push(last+k,start+k,last+k+1,last+k+1,start+k,start+k+1);
   last=start;
  }
 }
 if(!indices.length)return null;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function mountPremiumFootwear(T,model,ch,id){
 const names=ch==='gece'?['Shoe_L','Shoe_R']:['L_shoe','R_shoe'],meshes=[];
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:id==='guardian'?.45:.65,metalness:id==='moonlight'||id==='guardian'?.18:.03,side:T.DoubleSide});
 let disposed=false;const dispose=()=>{if(disposed)return;disposed=true;for(const m of meshes){m.removeFromParent();m.geometry.dispose();}mat.dispose();};
 try{for(const name of names){
  const source=resolvePremiumGarment(model,name),g=build(T,source,id);if(!g)continue;
  const m=new T.SkinnedMesh(g,mat);meshes.push(m);m.name=id+'-footwear-'+name;m.position.copy(source.position);m.quaternion.copy(source.quaternion);m.scale.copy(source.scale);m.bindMode=source.bindMode;m.bind(source.skeleton,source.bindMatrix);m.frustumCulled=false;source.parent.add(m);
 }}catch(e){dispose();throw e;}
 return {dispose,count:meshes.length};
}

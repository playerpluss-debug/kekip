// Bind-space extensions for the original Gölge skeleton. No bone transforms or source skin mutations.
import {resolvePremiumGarment} from './avatar-premium-garment-resolver.mjs?v=1';
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function mountAviatorLimbs(T,model,{trousers=false,boots=false,gloves=false}={}){
 const source=resolvePremiumGarment(model,'Base_shorts'),skeleton=source.skeleton,owned=[],meshes=[];
 let disposed=false;const own=x=>(owned.push(x),x),dispose=()=>{if(disposed)return;disposed=true;for(const m of meshes)m.removeFromParent();for(const r of owned.reverse())r.dispose();};
 const ids=Object.fromEntries(skeleton.bones.map((b,i)=>[b.name,i])),inv=source.bindMatrix.clone().invert();
 const joint=name=>{const i=ids[name];if(!Number.isInteger(i))throw Error('Missing aviator joint '+name);return new T.Vector3().setFromMatrixPosition(skeleton.boneInverses[i].clone().invert()).applyMatrix4(inv);};
 const material=own(new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide}));
 function attach(g,name,ref=source,mat=material){const mesh=new T.SkinnedMesh(own(g),mat);mesh.name=name;mesh.position.copy(ref.position);mesh.quaternion.copy(ref.quaternion);mesh.scale.copy(ref.scale);mesh.bindMode=ref.bindMode;mesh.bind(ref.skeleton,ref.bindMatrix);mesh.frustumCulled=false;ref.parent.add(mesh);meshes.push(mesh);return mesh;}
 function tube(name,points,radii,bones,colors,{segments=32,rows=18,pleat=.025,stripe=false}={}){
  const pos=[],rgb=[],si=[],sw=[],idx=[];const palette=colors.map(c=>new T.Color(c));
  for(let j=0;j<=rows;j++){const t=j/rows,scaled=t*(points.length-1),i=Math.min(points.length-2,Math.floor(scaled)),u=scaled-i,c=points[i].clone().lerp(points[i+1],u),axis=points[i+1].clone().sub(points[i]).normalize(),side=new T.Vector3(1,0,0);side.addScaledVector(axis,-side.dot(axis)).normalize();const front=side.clone().cross(axis).normalize();const r=radii[i]*(1-u)+radii[i+1]*u;
   const k0=bones[i],k1=bones[i+1],mix=smooth(u);
   for(let k=0;k<=segments;k++){const a=k/segments*Math.PI*2,fold=Math.cos(a*6),wr=r*(1+pleat*fold*Math.sin(Math.PI*t)**2),v=c.clone().addScaledVector(side,wr*Math.cos(a)).addScaledVector(front,wr*.87*Math.sin(a));pos.push(v.x,v.y,v.z);si.push(k0,k1,0,0);sw.push(1-mix,mix,0,0);
    const color=palette[0].clone().lerp(palette[1],.13*(1+fold));if(stripe&&Math.abs(Math.cos(a))>.978)color.copy(palette[2]);if(j===0||j===rows)color.lerp(palette[2],.42);rgb.push(color.r,color.g,color.b);
    if(j<rows&&k<segments){const n=j*(segments+1)+k,m=n+segments+1;idx.push(n,n+1,m,n+1,m+1,m);}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return attach(g,name);
 }
 // Determine the real leg width from the existing shorts and shoes, in the same bind space.
 function shoeBounds(side){const shoe=resolvePremiumGarment(model,side+'_shoe');shoe.geometry.computeBoundingBox();const b=shoe.geometry.boundingBox;return b.getSize(new T.Vector3());}
 try{
  for(const side of ['L','R']){
   const hip=joint('hip_'+side),knee=joint('knee_'+side),ankle=joint('ankle_'+side),upper=hip.distanceTo(knee),lower=knee.distanceTo(ankle),size=shoeBounds(side);
   if(upper<.02||lower<.02||size.x<=0)throw Error('Invalid leg measurements');
   const r=Math.min(upper*.27,Math.max(upper*.17,size.x*.52));
   const hi=ids['hip_'+side],kn=ids['knee_'+side],an=ids['ankle_'+side];
   if(trousers){
    const start=hip.clone().lerp(knee,.35),mid=knee.clone().lerp(ankle,.38),end=knee.clone().lerp(ankle,.91);
    tube('draft-aviator-trouser-'+side,[start,knee,mid,end],[r*1.13,r*.91,r*.84,r*.69],[hi,kn,kn,an],[0x172d4b,0x334a68,0xc19a59],{stripe:true});
   }
   if(boots){
    const start=knee.clone().lerp(ankle,.51),middle=knee.clone().lerp(ankle,.79),end=ankle.clone().lerp(knee,.035);
    tube('draft-aviator-boot-'+side,[start,middle,end],[r*1.12,r*1.08,r*.96],[kn,an,an],[0x392921,0x594032,0xba9a68],{rows:12,pleat:.018});
    const top=start.clone().lerp(middle,.16);tube('draft-aviator-boot-cuff-'+side,[start.clone().lerp(knee,.025),top],[r*1.17,r*1.17],[kn,kn],[0x241c19,0x594032,0xb89158],{rows:3});
   }
  }
  if(gloves){
   // Copy wrist-weighted triangles directly from the actual skin. Preserve all
   // original joint weights and finger shape; only a shallow surface offset is added.
   const leather=own(new T.MeshStandardMaterial({color:0x30251e,roughness:.63,side:T.DoubleSide}));
   const candidates=[];model.traverse(o=>{if(o.isSkinnedMesh&&!o.name.startsWith('draft-')&&!/shoe|shorts|tee|hair|head|eye|lid|brow/i.test(o.name))candidates.push(o);});
   for(const side of ['L','R']){
    let count=0;
    for(const mesh of candidates){
     const jointIndex=mesh.skeleton.bones.findIndex(b=>b.name==='wrist_'+side);if(jointIndex<0)continue;
     const g=mesh.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),si=g.getAttribute('skinIndex'),sw=g.getAttribute('skinWeight');if(!p||!n||!si||!sw)continue;
     const strength=i=>{let w=0;for(let k=0;k<4;k++)if(si.getComponent(i,k)===jointIndex)w+=sw.getComponent(i,k);return w;};
     const faces=[],index=g.index;for(let i=0;i+2<(index?index.count:p.count);i+=3){const tri=[0,1,2].map(k=>index?index.getX(i+k):i+k);if(tri.every(v=>strength(v)>.60))faces.push(...tri);}
     if(faces.length<12)continue;
     const copy=g.clone(),v=copy.getAttribute('position'),unique=new Set(faces);for(const i of unique){v.setXYZ(i,p.getX(i)+n.getX(i)*.002,p.getY(i)+n.getY(i)*.002,p.getZ(i)+n.getZ(i)*.002);}v.needsUpdate=true;copy.setIndex(faces);copy.clearGroups();copy.computeBoundingSphere();attach(copy,'draft-aviator-glove-'+side+'-'+count,mesh,leather);count++;
    }
    // Cuff is always a separate real mesh. If the source skin is split in an
    // unsupported manner, do not claim a finished glove without a visible shell.
    const wrist=joint('wrist_'+side),elbow=joint('elbow_'+side),len=wrist.distanceTo(elbow),dir=wrist.clone().sub(elbow).normalize(),r=len*.23,wi=ids['wrist_'+side],el=ids['elbow_'+side];
    tube('draft-aviator-glove-cuff-'+side,[wrist.clone().addScaledVector(dir,-len*.19),wrist.clone().addScaledVector(dir,len*.055)],[r,r*.94],[el,wi],[0x30251e,0x4e3729,0xc19a59],{rows:6});
    if(!count)throw Error('Glove skin surface missing '+side);
   }
  }
  return {dispose,meshCount:meshes.length};
 }catch(e){dispose();throw e;}
}

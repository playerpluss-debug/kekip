import {resolvePremiumGarment} from './avatar-premium-garment-resolver.mjs?v=1';
import {blendSkinWeights} from './avatar-premium-trim.mjs?v=5';
// A removable open-front outer garment over a contrasting inner shirt.
// Preserve the source rig and interpolate skin weights at cut edges.
const styles=Object.freeze({
 moonlight:{base:0x49335c,cloth:0x77528f,sleeve:0x69467c,edge:0xcbd6ec,inner:0x33243e,opening:.18,offset:.021},
 neon:{base:0x171a2b,cloth:0x363052,sleeve:0x423466,edge:0x27e3d6,inner:0xcac1e4,opening:.09,offset:.014},
 street:{base:0x3b4237,cloth:0x777d64,sleeve:0x606852,edge:0xd9b887,inner:0xeee6d5,opening:.16,offset:.024},
 rose:{base:0x59132c,cloth:0x8f2547,sleeve:0x751e3c,edge:0xd3ae6a,inner:0xffe6c9,opening:.20,offset:.028},
 aviator:{base:0x13233b,cloth:0x263f5e,sleeve:0x1e3654,edge:0xb18b50,inner:0xf1e1c8,opening:.14,offset:.034}
});
export function jacketCut(id,x,y,z){
 const s=styles[id];if(!s)throw Error('Unknown jacket');
 if(id==='moonlight')return Math.max(Math.abs(x)-s.opening*(.25+.75*Math.max(0,Math.min(1,(y-.62)/.38))),.62-y,.10-z);
 const width=s.opening*(.8+.65*Math.max(0,Math.min(1,y)));
 return Math.max(Math.abs(x)-width,.10-z);
}
function makeGeometry(T,source,id){
 const style=styles[id],g=source.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),si=g.getAttribute('skinIndex'),sw=g.getAttribute('skinWeight'),index=g.index;
 if(!p||!n||!si||!sw)throw Error('Missing jacket source geometry');
 g.computeBoundingBox();const box=g.boundingBox,c=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3());
 if(Math.min(s.x,s.y,s.z)<1e-7)throw Error('Invalid jacket dimensions');
 const lift=Math.min(s.x,s.y)*style.offset,base=new T.Color(style.base),cloth=new T.Color(style.cloth),sleeve=new T.Color(style.sleeve),edge=new T.Color(style.edge);
 const vertices=Array.from({length:p.count},(_,i)=>{
  const pos=new T.Vector3().fromBufferAttribute(p,i),normal=new T.Vector3().fromBufferAttribute(n,i).normalize();
  const x=(pos.x-c.x)/(s.x*.5),y=(pos.y-box.min.y)/s.y,z=(pos.z-c.z)/(s.z*.5);
  return {pos,normal,x,y,z,d:jacketCut(id,x,y,z),joints:[0,1,2,3].map(k=>si.getComponent(i,k)),weights:[0,1,2,3].map(k=>sw.getComponent(i,k))};
 });
 const positions=[],normals=[],joints=[],weights=[],colors=[];
 function interpolate(a,b,t){
  const skin=blendSkinWeights([{...a,factor:1-t},{...b,factor:t}]);
  const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
  return {pos:a.pos.clone().lerp(b.pos,t),normal:a.normal.clone().lerp(b.normal,t).normalize(),x,y,z,d:jacketCut(id,x,y,z),...skin};
 }
 function intersect(a,b){const v=interpolate(a,b,a.d/(a.d-b.d));v.d=0;return v;}
 function emit(v,raised=true,binding=false){
  const q=v.pos.clone().addScaledVector(v.normal,raised?lift:lift*.12);
  if(id==='moonlight'&&raised){const torso=Math.max(0,1-Math.abs(v.x)/.52),hem=Math.max(0,1-v.y/.28)*torso;q.y-=s.y*.075*hem*(.65+.35*Math.cos(v.x*9));q.z+=(q.z-c.z)*.15*hem;q.x+=(q.x-c.x)*.10*hem;}
  if(id==='street'){
   const t=Math.max(0,Math.min(1,(.77-Math.abs(v.x))/.34)),torso=t*t*(3-2*t);
   const low=Math.max(0,1-v.y/.55),chest=Math.sin(Math.PI*v.y)**2;
   const drape=torso*(.055*chest+.095*low);
   q.x+=(q.x-c.x)*drape;
   q.z+=(q.z-c.z)*(drape+.045*torso*chest);
   q.y-=s.y*.085*low*torso;
   if(binding&&!raised)q.addScaledVector(v.normal,-lift*.25);
  }
  if((id==='rose'||id==='aviator')&&raised){const torso=Math.max(0,1-Math.abs(v.x)/.68),low=Math.max(0,1-v.y/.5);q.x+=(q.x-c.x)*torso*low*(id==='rose'?.13:.04);q.z+=(q.z-c.z)*torso*(.045+.045*low);q.y-=s.y*low*torso*(id==='rose'?.12:.035);}
  const hem=Math.max(0,1-v.y/.13),arm=Math.max(0,Math.min(1,(Math.abs(v.x)-.45)/.4));
  const color=binding?edge:base.clone().lerp(cloth,.68).lerp(sleeve,arm).lerp(base,hem*.7);
  if(id==='street'&&!binding){
   const band=Math.max(0,1-v.y/.085),collar=Math.max(0,1-(1-v.y)/.18)*(1-arm);
   color.lerp(base,Math.min(1,.84*band+.34*collar));
   const fold=Math.sin(v.x*23+v.y*7)*Math.sin(Math.PI*v.y)**2;
   color.multiplyScalar(1+.028*fold*(1-arm));
  }
  if(id==='moonlight'&&!binding){const sash=Math.exp(-((v.y-.28)**2)/.002)*(1-arm);color.lerp(base,sash*.8);color.lerp(edge,.65*Math.max(0,1-v.y/.035));}
  if((id==='rose'||id==='aviator')&&!binding){const front=Math.max(0,Math.min(1,(v.z-.1)*3)),torso=1-arm;const band=Math.max(0,1-v.y/.065);color.lerp(edge,.55*band*torso);if(id==='rose'){const vine=Math.exp(-((Math.abs(v.x)-(.35+.055*Math.sin(v.y*21)))**2)/.0018)*front*torso;color.lerp(edge,.8*vine);}else{const pocket=(v.y>.35&&v.y<.53&&Math.abs(v.x)>.25&&Math.abs(v.x)<.44)?front:0;color.lerp(edge,.35*pocket*Math.max(0,1-Math.abs(v.y-.52)/.06));}}
  positions.push(q.x,q.y,q.z);normals.push(v.normal.x,v.normal.y,v.normal.z);joints.push(...v.joints);weights.push(...v.weights);colors.push(color.r,color.g,color.b);
 }
 let cutCount=0;
 function clipTriangle(tri,depth=0){
  const xs=tri.map(v=>v.x),zs=tri.map(v=>v.z),width=style.opening*1.45;
  if(depth<3&&Math.min(...xs)<width&&Math.max(...xs)>-width&&Math.max(...zs)>.10&&Math.max(...xs)-Math.min(...xs)>.07){
   const [a,b,c]=tri,ab=interpolate(a,b,.5),bc=interpolate(b,c,.5),ca=interpolate(c,a,.5);
   for(const child of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])clipTriangle(child,depth+1);
   return;
  }
  const poly=[],cut=[];
  for(let k=0;k<3;k++){
   const a=tri[k],b=tri[(k+1)%3];
   if(a.d>=0)poly.push(a);
   if((a.d>=0)!==(b.d>=0)){const v=intersect(a,b);poly.push(v);cut.push(v);}
  }
  for(let k=1;k+1<poly.length;k++)for(const v of [poly[0],poly[k],poly[k+1]])emit(v);
  if(cut.length===2){
   cutCount++;
   // The cut opening has physical thickness and a contrasting bound edge.
   const [a,b]=cut;emit(a,true,true);emit(b,true,true);emit(a,false,true);emit(a,false,true);emit(b,true,true);emit(b,false,true);
  }
 }
 for(let i=0;i+2<(index?index.count:p.count);i+=3)clipTriangle([0,1,2].map(k=>vertices[index?index.getX(i+k):i+k]));
 if(!cutCount||!positions.length)throw Error('Jacket opening could not be generated');
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return geometry;
}
export function mountPremiumJacket(T,model,ch,id){
 if(!styles[id]||(['neon','moonlight','rose'].includes(id)?ch!=='gece':ch!=='golge'))throw Error('Invalid jacket character');
 const source=resolvePremiumGarment(model,ch==='gece'?'Top_continuous_sleeves':'Base_tee');
 const old=source.material,geometry=makeGeometry(T,source,id);
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:id==='neon'?.59:.82,metalness:.02});
 const inner=new T.MeshStandardMaterial({color:styles[id].inner,roughness:.85});
 const mesh=new T.SkinnedMesh(geometry,material);mesh.name=id==='moonlight'?'moonlight-outer-tunic':id+'-outer-jacket';mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale);mesh.bindMode=source.bindMode;mesh.bind(source.skeleton,source.bindMatrix);mesh.frustumCulled=false;
 source.material=inner;source.parent.add(mesh);
 let disposed=false;return {mesh,dispose(){if(disposed)return;disposed=true;mesh.removeFromParent();if(source.material===inner)source.material=old;geometry.dispose();material.dispose();inner.dispose();}};
}

// Isolated review-only geometry. No product registration, purchase, or inventory writes.
import {resolvePremiumGarment} from './avatar-premium-garment-resolver.mjs?v=1';
import {measureHead,measureEarAttachments} from './avatar-head-measurements.mjs?v=2';
import {mountAviatorLimbs} from './avatar-aviator-limbs.mjs?v=3';
import {mountCollectionSkinShell} from './avatar-collection-skin-shell.mjs?v=3';
import {mountPremiumJacket} from './avatar-premium-jackets.mjs?v=draft-rose-aviator1';
export const DRAFTS=Object.freeze({
 rose:Object.freeze({character:'gece',label:'Gül Bahçesi',hair:'longNatural',slots:Object.freeze(['top','skirt','shoes','clip','earrings','neck'])}),
 aviator:Object.freeze({character:'golge',label:'Kuzey Pilotu',hair:'naturalLayers',slots:Object.freeze(['top','bottom','shoes','glasses','neck','gloves'])})
});
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function mountCollectionDraft(T,model,ch,id,slots=DRAFTS[id]?.slots,{keepUnderlayer=false}={}){
 const spec=DRAFTS[id];if(!spec||spec.character!==ch||!Array.isArray(slots)||slots.some(s=>!spec.slots.includes(s)))throw Error('Invalid draft');
 const resources=[],groups=[],restores=[],extras=[];let disposed=false;
 const own=x=>(resources.push(x),x);
 const dispose=()=>{if(disposed)return;disposed=true;for(const c of extras.reverse())c.dispose();for(const restore of restores.reverse())restore();for(const g of groups)g.removeFromParent();for(const r of resources.reverse())r.dispose();};
 const rose=id==='rose',palette=(rose?[0x6b1734,0x993650,0xffe6c9,0xd5a65b,0x304f35]:[0x172d4b,0x334a68,0xf0debd,0xc19a59,0x392921]).map(x=>new T.Color(x));
 const mat=(color,roughness=.65,metalness=.02)=>own(new T.MeshStandardMaterial({color,roughness,metalness}));
 const metal=mat(palette[3],.32,.65),cream=mat(palette[2],.8),dark=mat(palette[4],.65),petal=mat(palette[0],.42),petal2=mat(palette[1],.5);
 const add=(root,geo,material,x=0,y=0,z=0)=>{const m=new T.Mesh(own(geo),material);m.position.set(x,y,z);root.add(m);return m;};
 const group=(anchor,matrix,name)=>{const g=new T.Group();g.name='draft-'+id+'-'+name;g.matrixAutoUpdate=false;g.matrix.copy(matrix);anchor.add(g);groups.push(g);return g;};
 function flower(root,x,y,z,r){const g=new T.Group();g.position.set(x,y,z);root.add(g);for(let ring=0;ring<3;ring++){const count=5+ring*3,rad=r*(.18+ring*.24);for(let i=0;i<count;i++){const a=i/count*Math.PI*2+ring*.5,p=add(g,new T.SphereGeometry(1,12,8),ring%2?petal2:petal,Math.cos(a)*rad,Math.sin(a)*rad,r*(.40-ring*.12));p.scale.set(r*.42,r*.25,r*.18);p.rotation.z=a+Math.PI/2;}}const center=add(g,new T.SphereGeometry(r*.17,10,8),metal,0,0,r*.49);return g;}
 function garment(name,part){
  const mesh=resolvePremiumGarment(model,name);if(!mesh?.isSkinnedMesh)throw Error('Missing draft garment '+name);
  const old=mesh.geometry,oldMat=mesh.material,g=own(old.clone());g.computeBoundingBox();const b=g.boundingBox,c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),p=g.getAttribute('position'),rgb=new Float32Array(p.count*3);
  if(Math.min(s.x,s.y,s.z)<=1e-7)throw Error('Invalid garment extent');
  for(let i=0;i<p.count;i++){let x=(p.getX(i)-c.x)/(s.x*.5),y=clamp((p.getY(i)-b.min.y)/s.y),z=(p.getZ(i)-c.z)/(s.z*.5);
   const arm=smooth(.47,.86,Math.abs(x)),front=smooth(.05,.65,z),hem=1-smooth(.035,.17,y),torso=1-arm;const col=palette[0].clone();
   if(part==='top'){
    const opening=(1-smooth(.14,.30,Math.abs(x)))*front*torso;
    col.lerp(palette[1],.35*arm+.12*Math.sin(Math.PI*y)**2);
    col.lerp(palette[2],Math.max(opening*.99,arm*smooth(.82,.97,Math.abs(x))*.95,rose?hem*torso*.1:0));
    const edge=Math.exp(-((Math.abs(x)-(.17+.10*y))**2)/.0015)*front*torso;
    col.lerp(palette[3],Math.max(.85*edge,hem*.68));
    const pocket=(!rose&&y>.32&&y<.51&&Math.abs(x)>.25&&Math.abs(x)<.48)?front:0;col.lerp(palette[1],pocket*.85);
    const seam=Math.exp(-((y-.37)**2)/.00065)*front*torso;col.lerp(palette[3],seam*.72);
    const dots=Math.pow(Math.max(0,Math.cos(y*76)),18)*Math.exp(-(x*x)/.002)*front;col.lerp(palette[3],dots*.85);
    if(rose){const vine=Math.exp(-((Math.abs(x)-(.30+.05*Math.sin(y*21)))**2)/.0013)*front;col.lerp(palette[3],vine*.9);const bloom=Math.pow(Math.max(0,Math.cos(y*37)),9)*vine;col.lerp(palette[1],bloom*.65);}
    x*=1+(rose?.06:.12)*torso*Math.sin(Math.PI*y)**2+.06*arm;
    z*=1+(rose?.12:.20)*torso+.08*arm;
    y-=hem*torso*(rose?.04:.06);
   }else if(part==='bottom'){col.lerp(palette[1],.20*Math.sin(Math.PI*y)**2);col.lerp(palette[3],smooth(.86,.97,Math.abs(x))*.8);x*=1+.06*Math.sin(Math.PI*y)**2;z*=1.06;}
   else{col.copy(rose?palette[2]:palette[4]);col.lerp(palette[3],(1-smooth(.13,.22,y))*.8);col.lerp(palette[0],front*smooth(.52,.75,y)*.85);x*=1.025;z*=1.045;}
   p.setXYZ(i,c.x+x*s.x*.5,b.min.y+y*s.y,c.z+z*s.z*.5);rgb.set([col.r,col.g,col.b],i*3);
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3));p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();const material=own(new T.MeshStandardMaterial({vertexColors:true,roughness:part==='top'&&rose?.54:.78}));
  mesh.geometry=g;mesh.material=material;restores.push(()=>{if(mesh.geometry===g)mesh.geometry=old;if(mesh.material===material)mesh.material=oldMat;});
 }
 function skirt(){
  const pants=resolvePremiumGarment(model,'Pants_continuous_hips_legs');const originalMaterial=pants.material;const ivory=mat(0xead8c9,.85);if(!keepUnderlayer){pants.material=ivory;restores.push(()=>{if(pants.material===ivory)pants.material=originalMaterial;});}const source=pants.geometry;source.computeBoundingBox();const b=source.boundingBox,c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),pelvis=pants.skeleton.bones.findIndex(x=>x.name==='pelvis'),vertices=source.getAttribute('position'),skin=source.getAttribute('skinIndex'),weight=source.getAttribute('skinWeight');if(pelvis<0)throw Error('Missing skirt pelvis');
  for(let layer=0;layer<2;layer++){
   const pos=[],colors=[],joints=[],weights=[],indices=[],rings=28,seg=108,waist=b.max.y-s.y*.045,len=s.y*(layer?.66:.59);
   for(let j=0;j<=rings;j++)for(let k=0;k<=seg;k++){const t=j/rings,a=k/seg*Math.PI*2,fold=Math.cos(a*10),flare=1+.77*t*t+(layer?0:.075);
    const rx=s.x*.53*flare*(1+.08*t*fold),rz=s.z*.57*flare*(1+.08*t*fold);
    pos.push(c.x+rx*Math.cos(a),waist-len*t-s.y*.035*Math.sin(a)*t*t,c.z+rz*Math.sin(a));
    const color=(layer?palette[0]:palette[2]).clone();color.lerp(layer?palette[1]:palette[3],Math.max(.16*t*(1+fold),j===rings?.65:0));
    if(!layer&&t>.67){const vine=.74+.04*Math.sin(a*5),line=Math.exp(-((t-vine)**2)/.00055);color.lerp(palette[3],line*.78);const bloom=Math.pow(Math.max(0,Math.cos(a*6)),5)*Math.exp(-((t-.81)**2)/.005);const leaf=Math.pow(Math.max(0,Math.cos(a*6+.70)),12)*Math.exp(-((t-.74)**2)/.002);color.lerp(palette[4],leaf*.76);color.lerp(palette[0],bloom*.93);if(t>.95)color.lerp(palette[3],.74);}
    colors.push(color.r,color.g,color.b);
    const [xx,yy,zz]=pos.slice(-3);let nearest=0,best=Infinity;for(let n=0;n<vertices.count;n++){const d=(vertices.getX(n)-xx)**2+(vertices.getY(n)-yy)**2+(vertices.getZ(n)-zz)**2;if(d<best){nearest=n;best=d;}}
    const mix=t*.34,blend=new Map([[pelvis,1-mix]]);for(let w=0;w<4;w++){const n=skin.getComponent(nearest,w);blend.set(n,(blend.get(n)||0)+mix*weight.getComponent(nearest,w));}const top=[...blend].sort((a,b)=>b[1]-a[1]).slice(0,4);while(top.length<4)top.push([0,0]);const total=top.reduce((sum,v)=>sum+v[1],0)||1;joints.push(...top.map(v=>v[0]));weights.push(...top.map(v=>v[1]/total));
    if(j<rings&&k<seg){const n=j*(seg+1)+k,m=n+seg+1;indices.push(n,m,n+1,n+1,m,m+1);}
   }
   const g=own(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
   const mesh=new T.SkinnedMesh(g,own(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.62})));mesh.name='draft-rose-skirt-'+layer;mesh.position.copy(pants.position);mesh.quaternion.copy(pants.quaternion);mesh.scale.copy(pants.scale);mesh.bindMode=pants.bindMode;mesh.bind(pants.skeleton,pants.bindMatrix);mesh.frustumCulled=false;pants.parent.add(mesh);groups.push(mesh);
  }
 }
 function headAccessories(){const m=measureHead(T,model,ch),r=m.rise,root=group(m.head,m.matrix,'head');
  if(slots.includes('clip')){const direction=new T.Vector3(.70,0,.71).normalize(),center=new T.Vector3(m.center.x,m.middle.y+r*.68,m.center.z),shellWorld=m.shell.matrixWorld;
   const origin=center.clone().addScaledVector(direction,r*3).applyMatrix4(shellWorld),target=center.clone().applyMatrix4(shellWorld),ray=new T.Raycaster(origin,target.clone().sub(origin).normalize()),hair=model.getObjectByName(ch+'_PreFitted_Hair'),hit=(hair&&ray.intersectObject(hair,true)[0])||ray.intersectObject(m.shell,false)[0];
   const p=hit?hit.point.clone().applyMatrix4(shellWorld.clone().invert()):center.clone().addScaledVector(direction,m.size.x*.52);p.addScaledVector(direction,r*.035);
   const g=new T.Group();root.add(g);g.position.copy(p);g.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),direction);
   for(const sign of [-1,1]){const leaf=add(g,new T.SphereGeometry(1,12,8),dark,sign*r*.19,-r*.14,0);leaf.scale.set(r*.17,r*.075,r*.025);leaf.rotation.z=sign*.65;}flower(g,0,0,r*.04,r*.24);
  }
  if(slots.includes('earrings'))for(const q of measureEarAttachments(T,model,ch,m.matrix)){add(root,new T.SphereGeometry(r*.035,12,8),metal,q.x,q.y,q.z);flower(root,q.x,q.y-r*.13,q.z+r*.025,r*.065);}
  if(slots.includes('glasses')){
   const w=m.size.x*.27,d=m.size.z*.58,y=m.middle.y+r*.48,z=m.center.z+d,glass=mat(0x665037,.22,.35);
   for(const sign of [-1,1]){const x=m.center.x+sign*w*.86;const ring=add(root,new T.TorusGeometry(w*.66,w*.12,10,36),metal,x,y,z);ring.scale.y=.79;const lens=add(root,new T.SphereGeometry(1,24,16),glass,x,y,z);lens.scale.set(w*.59,w*.45,w*.16);}
   add(root,new T.BoxGeometry(w*.55,w*.17,w*.16),metal,m.center.x,y,z);
   const strap=new T.CatmullRomCurve3(Array.from({length:64},(_,i)=>{const a=i/64*Math.PI*2;return new T.Vector3(m.center.x+m.size.x*.56*Math.cos(a),y,m.center.z+m.size.z*.55*Math.sin(a));}),true);add(root,new T.TubeGeometry(strap,64,r*.045,8,true),dark);
  }
 }
 function neck(){const anchor=model.getObjectByName('neck'),shirt=resolvePremiumGarment(model,rose?'Top_continuous_sleeves':'Base_tee');if(!anchor?.isBone)throw Error('Missing neck anchor');model.updateWorldMatrix(true,true);shirt.geometry.computeBoundingBox();const b=shirt.geometry.boundingBox,c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),root=group(anchor,anchor.matrixWorld.clone().invert().multiply(shirt.matrixWorld),'neck');
  const y=b.max.y-s.y*(rose?.10:.045),rx=s.x*(rose?.145:.19),rz=s.z*(rose?.48:.66),curve=new T.CatmullRomCurve3(Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2;return new T.Vector3(c.x+rx*Math.cos(a),y-(rose?s.y*.065:0)*Math.max(0,Math.sin(a)),c.z+rz*Math.sin(a));}),true);
  add(root,new T.TubeGeometry(curve,48,rose?s.y*.013:s.y*.065,10,true),rose?metal:cream);
  if(rose)flower(root,c.x,y-s.y*.075,c.z+rz+s.z*.07,s.y*.042);else{for(const sign of [-1,1]){const g=new T.PlaneGeometry(s.x*.105,s.y*(sign===1?.31:.23),12,16),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),yy=p.getY(i);p.setZ(i,s.z*(.025+.025*Math.cos(x/(s.x*.105)*Math.PI*3)+.04*Math.sin(yy/s.y*8)));}g.computeVertexNormals();const fabric=own(cream.clone());fabric.side=T.DoubleSide;const tail=add(root,g,fabric,c.x+sign*s.x*.046,y-s.y*(sign===1?.16:.12),c.z+rz+s.z*.20);tail.rotation.z=sign*.14;}}
 }
 try{if(slots.includes('top')){garment(rose?'Top_continuous_sleeves':'Base_tee','top');extras.push(mountPremiumJacket(T,model,ch,id));}if(slots.includes('bottom'))garment('Base_shorts','bottom');if(slots.includes('shoes'))for(const name of rose?['Shoe_L','Shoe_R']:['L_shoe','R_shoe'])garment(name,'shoe');if(slots.includes('skirt'))skirt();if(slots.some(s=>['clip','earrings','glasses'].includes(s)))headAccessories();if(slots.includes('neck'))neck();if(slots.includes('top')||(!rose&&slots.includes('bottom')))extras.push(mountCollectionSkinShell(T,model,ch,{sleeves:slots.includes('top'),trousers:!rose&&slots.includes('bottom'),boots:!rose&&slots.includes('shoes')}));if(!rose&&slots.some(s=>['bottom','shoes','gloves'].includes(s)))extras.push(mountAviatorLimbs(T,model,{trousers:slots.includes('bottom'),boots:slots.includes('shoes'),gloves:slots.includes('gloves')}));return {dispose};}catch(e){dispose();throw e;}
}

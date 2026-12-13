import {resolvePremiumGarment} from './avatar-premium-garment-resolver.mjs?v=1';
import {calibratedHeadMatrix,measureEarAttachments} from './avatar-head-measurements.mjs?v=2';
// Three distinct lightweight collection prototypes; no changes to the actor's rig.
export const PREMIUM_PROTOTYPES=Object.freeze({
 neon:{character:'gece',label:'Neon Diva',palette:[0x23263c,0x423466,0x27e3d6,0xe951bb]},
 guardian:{character:'golge',label:'Gece Muhafızı',palette:[0x20232d,0x484356,0xabb7cb,0x7855ad]},
 street:{character:'golge',label:'Sokak Efsanesi',palette:[0x393d37,0x676c59,0xe2bd80,0xece8d9]}
});
const names={gece:{top:'Top_continuous_sleeves',bottom:'Pants_continuous_hips_legs',left:'Shoe_L',right:'Shoe_R'},golge:{top:'Base_tee',bottom:'Base_shorts',left:'L_shoe',right:'R_shoe'}};
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function garmentVertex(id,part,x,y,z){
 const edge=smooth(.45,.95,Math.abs(x)),middle=Math.sin(Math.PI*y)**2,hem=1-smooth(.03,.23,y);
 if(id==='neon'){
  if(part==='top'){const torso=1-smooth(.47,.76,Math.abs(x)),puff=Math.sin(Math.PI*y)**2;return [x*(1+.13*edge+.09*puff*torso-.08*hem*torso),y+.075*hem*torso,z*(1+.29*edge+.22*puff*torso)];}
  if(part==='bottom'){const thigh=smooth(.2,.52,y)*(1-smooth(.76,.98,y)),cuff=1-smooth(.02,.14,y);return [x*(1+.11*thigh-.025*cuff),y,z*(1+.15*thigh-.02*cuff)];}
  return [x*(1+.085*middle),y,z*(1+.055*middle)];
 }
 if(id==='guardian'){
  if(part==='top'){const shoulder=smooth(.48,.82,y)*edge,torso=1-smooth(.42,.72,Math.abs(x));return [x*(1+.13*shoulder+.09*hem*torso),y+.016*shoulder,z*(1+.16*middle*torso+.15*shoulder)];}
  if(part==='bottom')return [x*(1+.085*middle+.04*hem),y-.025*hem,z*(1+.14*middle)];
  return [x*(1+.05*middle),y,z*(1+.075*middle)];
 }
 if(id==='street'){
  if(part==='top'){const torso=1-smooth(.43,.72,Math.abs(x));return [x*(1+.20*middle+.22*hem*torso),y-.14*hem*torso,z*(1+.23*middle+.20*hem*torso)];}
  if(part==='bottom')return [x*(1+.19*middle+.16*hem),y-.075*hem,z*(1+.27*middle)];
  return [x*(1+.11*middle),y,z*(1+.09*middle)];
 }
 throw Error('Unknown collection');
}
export function garmentPanel(id,part,x,y,z){
 const side=Math.abs(x),front=z>.12;
 if(part==='top'){
  if(id==='neon'){if(y<.09||side>.91)return 2;if(front&&Math.abs(x-(y-.5)*.62)<.045)return 3;if(y>.65&&side>.42)return 1;}
  if(id==='guardian'){if(front&&Math.abs(x-(.37-.48*y))<.055)return 2;if(y>.70&&side>.48)return 1;if(y<.085)return 3;}
  if(id==='street'){if(y<.11||side>.91)return 3;if(front&&y>.54&&y<.71&&side<.32)return 2;if(y>.73||side>.67)return 1;}
 }else if(part==='bottom'){
  if(id==='neon'&&side>.78)return 2;
  if(id==='guardian'&&y>.74)return 1;
  if(id==='street'&&side>.50&&y>.33&&y<.70)return 1;
 }else{
  if(y<.19)return 3;
  if(front&&y>.58)return 2;
 }
 return 0;
}
export function mountPremiumPrototype(T,model,ch,id,{slots=['top','bottom','shoes','head'],accessories=['earrings','clip','hat']}={}){
 const config=PREMIUM_PROTOTYPES[id];if(!config||config.character!==ch)throw Error('Collection is not available for this character');
 const owned=[],plans=[],groups=[];
 const own=o=>{owned.push(o);return o;};
 const colors=config.palette.map(v=>new T.Color(v));
 function disposeResources(){for(const g of groups)g.removeFromParent();for(const r of owned)r.dispose();}
 try{
  for(const [part,name] of Object.entries(names[ch])){
   if(!slots.includes(part==='left'||part==='right'?'shoes':part))continue;
   const mesh=resolvePremiumGarment(model,name);
   if(!mesh?.isSkinnedMesh)throw Error('Missing garment: '+name);
   const original=mesh.geometry,p=original.getAttribute('position');
   if(!p||!original.getAttribute('skinIndex')||!original.getAttribute('skinWeight')||original.morphAttributes.position?.length)throw Error('Unsupported garment: '+name);
   const g=own(original.clone());g.computeBoundingBox();const b=g.boundingBox,c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());
   if(Math.min(s.x,s.y,s.z)<=1e-8)throw Error('Invalid garment extent');
   const v=g.getAttribute('position'),rgb=new Float32Array(v.count*3);
   for(let i=0;i<v.count;i++){
    const x=(p.getX(i)-c.x)/(s.x*.5),y=clamp((p.getY(i)-b.min.y)/s.y),z=(p.getZ(i)-c.z)/(s.z*.5);
    const [a,d,e]=garmentVertex(id,part,x,y,z);v.setXYZ(i,c.x+a*s.x*.5,b.min.y+d*s.y,c.z+e*s.z*.5);
    const col=colors[0].clone();
    const panelBlend=part==='top'?.20*smooth(.55,.95,y):part==='bottom'?.12*smooth(.3,.85,y):.10*smooth(.2,.9,y);
    col.lerp(colors[1],panelBlend);
    if(part==='top'){
     const torso=1-smooth(.46,.76,Math.abs(x)),edge=smooth(.75,.95,Math.abs(x)),hem=1-smooth(.025,.14,y);
     if(id==='neon'){col.lerp(colors[1],.60*edge+.24*hem*torso);col.lerp(colors[0],.35*Math.exp(-((x)**2)/.004)*torso);}
     if(id==='guardian'){col.lerp(colors[1],.55*smooth(.52,.83,y)*edge);col.lerp(colors[0],.45*hem);}
     if(id==='street'){col.lerp(colors[1],.55*smooth(.61,.88,y)*torso+.18*edge);col.lerp(colors[0],.30*hem);}
    }
    if(part==='bottom'){const cuff=1-smooth(.025,.15,y),waist=smooth(.86,.99,y);col.lerp(colors[1],.35*waist);col.lerp(colors[0],.45*cuff);}
    rgb.set([col.r,col.g,col.b],i*3);
   }
   g.setAttribute('color',new T.BufferAttribute(rgb,3));v.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
   const mat=own(new T.MeshStandardMaterial({vertexColors:true,roughness:part==='left'||part==='right'?.55:.78,metalness:id==='guardian'?.13:.03}));
   plans.push({mesh,original,old:mesh.material,g,mat});
  }
  // Rigid head accessories use the same approved shell-to-bone mapping as hair.
  if(slots.includes('head')){
  const head=model.getObjectByName('head');
  if(!head?.isBone)throw Error('Missing approved head anchor');
  model.updateMatrixWorld(true);const root=new T.Group();root.name=id+'-head-accessories';root.matrixAutoUpdate=false;
  root.matrix.copy(calibratedHeadMatrix(T,model,ch));groups.push(root);
  const eyeY=ch==='gece'?1.6560454965:1.69857198,top=ch==='gece'?1.7666438818:1.8100767136;
  const metal=own(new T.MeshStandardMaterial({color:config.palette[2],metalness:id==='guardian'?.7:.25,roughness:.35,emissive:id==='neon'?0x12645d:0,emissiveIntensity:.5}));
  const dark=own(new T.MeshStandardMaterial({color:config.palette[1],roughness:.57}));
  const accent=own(new T.MeshStandardMaterial({color:config.palette[3],roughness:.4,metalness:.15}));
  const add=(geometry,material,x,y,z)=>{const m=new T.Mesh(own(geometry),material);m.position.set(x,y,z);root.add(m);return m;};
  if(id==='neon'){
   if(accessories.includes('earrings')){
    const anchors=measureEarAttachments(T,model,ch,root.matrix);
    for(const sign of [-1,1]){
     const q=anchors[sign<0?0:1];
     add(new T.SphereGeometry(.004,12,8),metal,q.x,q.y,q.z);
     const cuff=add(new T.TorusGeometry(.012,.0025,8,24),metal,q.x,q.y-.012,q.z);cuff.rotation.y=sign*.65;
     const drop=add(new T.BoxGeometry(.007,.018,.007),accent,q.x,q.y-.031,q.z);drop.rotation.z=sign*.18;
    }
   }
   if(accessories.includes('clip')){const clip=add(new T.BoxGeometry(.034,.009,.007),metal,.065,top-.047,.073);clip.rotation.z=-.4;}
  }else if(id==='guardian'){
   if(accessories.includes('earrings')){const q=measureEarAttachments(T,model,ch,root.matrix)[1];const plate=add(new T.CylinderGeometry(.014,.014,.004,6),metal,q.x,q.y,q.z);plate.rotation.z=Math.PI/2;add(new T.OctahedronGeometry(.007),accent,q.x+.003,q.y-.018,q.z);}
   if(accessories.includes('clip')){const insignia=add(new T.BoxGeometry(.026,.012,.005),dark,.05,top-.035,.085);insignia.rotation.z=-.25;}
  }else if(accessories.includes('hat')){
   // Low profile rounded brow band and peak, rather than a full helmet.
   const band=add(new T.TorusGeometry(.083,.006,8,40,Math.PI),dark,0,top-.048,0);band.rotation.x=-Math.PI/2;band.scale.set(1,1.08,1);
   const brim=add(new T.SphereGeometry(1,24,12),metal,0,top-.054,.098);brim.scale.set(.083,.008,.047);
   add(new T.BoxGeometry(.023,.009,.006),accent,0,top-.045,.108);
  }
  head.add(root);
  }
 }catch(error){disposeResources();throw error;}
 for(const p of plans){p.mesh.geometry=p.g;p.mesh.material=p.mat;}
 let disposed=false;return Object.freeze({id,dispose(){if(disposed)return;disposed=true;for(const p of plans){if(p.mesh.geometry===p.g)p.mesh.geometry=p.original;if(p.mesh.material===p.mat)p.mesh.material=p.old;}disposeResources();}});
}

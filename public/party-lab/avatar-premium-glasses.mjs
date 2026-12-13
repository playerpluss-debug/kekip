// Eye-position fitted eyewear; rigid bone attachment, no face mesh edits.
const styles={moonlight:{metal:0xd9e2f5,lens:0xc9b7ef,round:true},neon:{metal:0x27e3d6,lens:0x8055b6,round:false},guardian:{metal:0x9da9bb,lens:0x303b50,round:false},street:{metal:0xc3a478,lens:0x6e5a41,round:true}};
export function mountPremiumGlasses(T,model,id){
 const style=styles[id],head=model.getObjectByName('head'),shell=model.getObjectByName('head_neck_implicit'),left=model.getObjectByName('eye_L'),right=model.getObjectByName('eye_R');
 if(!style||!head?.isBone||!shell?.isMesh||!left||!right)throw Error('Gözlük bağlantı noktaları bulunamadı.');
 model.updateMatrixWorld(true);
 const inv=shell.matrixWorld.clone().invert(),root=new T.Group();root.name='premium-eyewear';root.matrixAutoUpdate=false;
 root.matrix.copy(head.matrixWorld).invert().multiply(shell.matrixWorld);
 const a=new T.Box3().setFromObject(left,true).getCenter(new T.Vector3()).applyMatrix4(inv),b=new T.Box3().setFromObject(right,true).getCenter(new T.Vector3()).applyMatrix4(inv);
 const mid=a.clone().add(b).multiplyScalar(.5),gap=Math.abs(a.x-b.x);
 if(!Number.isFinite(gap)||gap<.01||gap>.30)throw Error('Geçersiz gözlük ölçüsü.');
 // Find the actual front facial surface near the eye line in shell coordinates.
 const p=shell.geometry.getAttribute('position');let front=Math.max(a.z,b.z);
 for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-mid.y)<gap*.35&&Math.abs(p.getX(i)-mid.x)<gap*1.1)front=Math.max(front,p.getZ(i));
 const z=front+gap*.085,rx=gap*.43,ry=gap*(style.round?.37:.28),thickness=gap*.045;
 const resources=[],own=x=>(resources.push(x),x);
 const metal=own(new T.MeshStandardMaterial({color:style.metal,metalness:.65,roughness:.28}));
 const lens=own(new T.MeshStandardMaterial({color:style.lens,transparent:true,opacity:.22,depthWrite:false,roughness:.26,side:T.DoubleSide}));
 function add(g,m,x,y,zz){const o=new T.Mesh(own(g),m);o.position.set(x,y,zz);root.add(o);return o;}
 try{
  for(const eye of [a,b]){
   const curve=new T.CatmullRomCurve3(Array.from({length:32},(_,i)=>{const t=i/32*Math.PI*2,k=style.round?1:.55;return new T.Vector3(rx*Math.sign(Math.cos(t))*Math.abs(Math.cos(t))**k,ry*Math.sign(Math.sin(t))*Math.abs(Math.sin(t))**k,0);}),true);
   add(new T.TubeGeometry(curve,48,thickness,6,true),metal,eye.x,eye.y,z);
   const shape=new T.Shape();for(let i=0;i<=48;i++){const t=i/48*Math.PI*2,k=style.round?1:.55,x=rx*Math.sign(Math.cos(t))*Math.abs(Math.cos(t))**k,y=ry*Math.sign(Math.sin(t))*Math.abs(Math.sin(t))**k;i===0?shape.moveTo(x,y):shape.lineTo(x,y);}
   add(new T.ShapeGeometry(shape),lens,eye.x,eye.y,z);
   const sign=Math.sign(eye.x-mid.x),outer=eye.x+sign*rx;
   const temple=new T.CatmullRomCurve3([new T.Vector3(outer,eye.y,z),new T.Vector3(outer+sign*gap*.12,eye.y,z-gap*.45),new T.Vector3(outer+sign*gap*.15,eye.y-gap*.05,z-gap*1.25)]);
   add(new T.TubeGeometry(temple,12,thickness,6,false),metal,0,0,0);
  }
  const bridge=new T.QuadraticBezierCurve3(new T.Vector3(mid.x-gap*.075,mid.y,z),new T.Vector3(mid.x,mid.y+gap*.11,z),new T.Vector3(mid.x+gap*.075,mid.y,z));
  add(new T.TubeGeometry(bridge,12,thickness,6,false),metal,0,0,0);head.add(root);
 }catch(e){for(const r of resources)r.dispose();throw e;}
 let disposed=false;return {dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const r of resources)r.dispose();}};
}

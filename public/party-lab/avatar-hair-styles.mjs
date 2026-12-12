// Hair Core 1: original stylized 3D meshes, fitted to each approved skull.
// Independent from face/eye pigment, head skinning and inventory.
export const HAIR_STYLES=Object.freeze({
 none:Object.freeze({label:'Saçsız',characters:['gece','golge']}),
 bob:Object.freeze({label:'Küt Bob',characters:['gece']}),
 sidepart:Object.freeze({label:'Yandan Ayrılmış',characters:['gece']}),
 swept:Object.freeze({label:'Yana Taralı',characters:['golge']}),
 tousled:Object.freeze({label:'Hacimli Undercut',characters:['golge']})
});
export const HAIR_COLORS=Object.freeze({espresso:0x302029,chestnut:0x714333,black:0x262531,blonde:0xc49a62,plum:0x754668});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function bindHairStyle(T,model,character){
 const root=character==='gece'?model.getObjectByName('Gece_Natural_50'):character==='golge'?model:null;
 const shell=root?.getObjectByName('head_neck_implicit'),p=shell?.geometry?.getAttribute('position');
 if(!p)throw Error('Approved skull required');
 model.updateWorldMatrix(true,true);
 const inv=shell.matrixWorld.clone().invert(),eyes=['eye_L','eye_R'].map(name=>root.getObjectByName(name));
 if(eyes.some(e=>!e))throw Error('Eye anchors missing');
 const eyeY=eyes.reduce((sum,e)=>{e.geometry.computeBoundingBox();return sum+e.geometry.boundingBox.getCenter(new T.Vector3()).applyMatrix4(e.matrixWorld).applyMatrix4(inv).y;},0)/2;
 const box=new T.Box3(),v=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(v.y>=eyeY-.095)box.expandByPoint(v);}
 const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 if(![size.x,size.y,size.z].every(x=>Number.isFinite(x)&&x>.12&&x<1))throw Error('Unexpected skull size');
 const rx=size.x*.5,rz=size.z*.5,ry=size.y*.56;center.y=box.max.y-ry;
 // Sample the actual skull in spherical coordinates. The cap uses a
 // conservative local radial envelope rather than a fixed universal wig.
 const A=48,B=24,bins=new Float32Array(A*(B+1));
 const idx=(a,b)=>b*A+((a%A)+A)%A;
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);if(v.y<eyeY-.095)continue;
  const x=(v.x-center.x)/rx,y=(v.y-center.y)/ry,z=(v.z-center.z)/rz,r=Math.hypot(x,y,z);
  if(r<.35)continue;
  const a=Math.round(Math.atan2(x,z)*A/(2*Math.PI)),b=Math.round(Math.acos(clamp(y/r,-1,1))*B/Math.PI);
  const k=idx(a,b);bins[k]=Math.max(bins[k],r);
 }
 function envelope(phi,theta){
  const a=Math.round(phi*A/(2*Math.PI)),b=Math.round(theta*B/Math.PI);
  let r=0;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const k=idx(a+x,clamp(b+y,0,B));r=Math.max(r,bins[k]);}
  return clamp(Math.max(.92,r),.92,1.55);
 }
 const group=new T.Group();group.name='Cosmetic_Hair';shell.add(group);
 let style='none',color='espresso',disposed=false;
 const material=new T.MeshStandardMaterial({color:HAIR_COLORS[color],roughness:.82,metalness:0,side:T.DoubleSide,vertexColors:true});
 function point(phi,theta,offset=0){
  const r=envelope(phi,theta)+offset;
  return new T.Vector3(center.x+rx*r*Math.sin(theta)*Math.sin(phi),center.y+ry*r*Math.cos(theta),center.z+rz*r*Math.sin(theta)*Math.cos(phi));
 }
 function mesh(name,rows,cols,fn){
  const pos=[],rgb=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const [pt,shade]=fn(i/cols,j/rows);pos.push(pt.x,pt.y,pt.z);rgb.push(shade,shade,shade);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*(cols+1)+i,l=k+cols+1;indices.push(k,l,k+1,k+1,l,l+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,material);m.name=name;group.add(m);
 }
 function clear(){for(const m of [...group.children]){m.geometry.dispose();group.remove(m);}}
 function setStyle(id){
  if(disposed||!Object.hasOwn(HAIR_STYLES,id)||!HAIR_STYLES[id].characters.includes(character))throw Error('Incompatible hair style');
  if(id===style)return;clear();style='none';if(id==='none')return;
  if(id==='tousled'){
   // Distinct undercut: close-cropped sides/back, an elevated irregular crown,
   // and broad three-dimensional pointed locks. No swept ribbon layout.
   const limit=phi=>1.13+.80*Math.pow((1-Math.cos(phi))*.5,.8);
   mesh('Undercut_base',32,72,(u,t)=>{
    const phi=(u*2-1)*Math.PI,theta=.002+(limit(phi)-.002)*t;
    return [point(phi,theta,.021+.006*Math.sin(phi*29+theta*16)**2),.65+.14*Math.sin(phi*29+theta*16)**2];
   });
   // Full crown beneath the tufts, sharply tapered toward the temples.
   mesh('Undercut_crown',26,64,(u,t)=>{
    const phi=(u*2-1)*Math.PI,theta=.002+(.88+.10*(1-Math.cos(phi))*.5)*t;
    const lift=.065+.12*Math.pow(Math.max(0,Math.cos(theta*Math.PI/1.8)),1.6);
    return [point(phi,theta,lift),.85+.10*Math.sin(phi*13+theta*9)**2];
   });
   // Elliptical cross-sections along curved centerlines give actual closed
   // volumes with individualized heights and tips rather than flat ribbons.
   const locks=[
    [-.62,.65,-.30,.22,.18,.38],[-.31,.78,-.12,.16,.22,.50],
    [.02,.83,.22,.10,.20,.55],[.40,.73,.63,.15,.17,.44],
    [.75,.64,1.06,.23,.14,.35],[-1.26,.57,-1.65,.19,.18,.31],
    [1.40,.56,1.76,.25,.16,.30],[-2.35,.60,-2.68,.20,.15,.30],
    [2.65,.59,2.92,.23,.15,.32]
   ];
   for(let k=0;k<locks.length;k++){
    const [phi0,theta0,phi1,theta1,w,h]=locks[k];
    const start=point(phi0,theta0,.065),end=point(phi1,theta1,h*.45);
    const mid=point((phi0+phi1)/2,(theta0+theta1)/2,h*.65);
    const curve=new T.QuadraticBezierCurve3(start,mid,end);
    mesh('Undercut_tuft_'+k,24,20,(u,t)=>{
     const q=curve.getPoint(t),tangent=curve.getTangent(t).normalize();
     const side=new T.Vector3(Math.cos(phi0),0,-Math.sin(phi0));
     side.addScaledVector(tangent,-side.dot(tangent)).normalize();
     const up=new T.Vector3().crossVectors(tangent,side).normalize();
     const taper=Math.pow(1-t,.52)*(.86+.32*Math.sin(Math.PI*t));
     const a=u*Math.PI*2;
     q.addScaledVector(side,Math.cos(a)*rx*w*taper).addScaledVector(up,Math.sin(a)*ry*w*.70*taper);
     return [q,.78+.20*(.5+.5*Math.cos(a))];
    });
   }
   style=id;return;
  }
  const long=id==='bob'||id==='sidepart';
  // Front hairline remains above the eye region. Side/back extend lower.
  const line=phi=>{
   const back=(1-Math.cos(phi))*.5;
   if(id==='bob')return 1.05+1.33*Math.pow(back,.53);
   if(id==='sidepart')return .94+1.23*Math.pow(back,.60)+.23*Math.sin(phi)*Math.max(0,Math.cos(phi*.5));
   return .96+.90*Math.pow(back,.72)+.035*Math.sin(phi*3);
  };
  mesh('Scalp_cap',28,64,(u,t)=>{
   const phi=(u*2-1)*Math.PI,theta=.002+(line(phi)-.002)*t;
   const q=point(phi,theta,.065+.012*Math.sin(phi*12+theta*4)**2);
   if(id==='bob'||id==='sidepart'){const side=Math.pow((1-Math.cos(phi))*.5,.50),end=Math.pow(t,3);q.y-=ry*side*end*(id==='bob'?.44:.20);q.x+=rx*Math.sin(phi)*side*end*(id==='bob'?.06:.03);}
   return [q,.82+.12*Math.sin(phi*12+theta*4)**2];
  });
  // Broad, tapered sculpted locks with raised centers and narrow edges.
  // Each ribbon has a real curved surface rather than a flat billboard.
  const count=long?15:12;
  for(let k=0;k<count;k++){
   const start=(k/count*2-1)*Math.PI,front=Math.cos(start)>.45;
   const sweep=id==='swept'?.86:id==='sidepart'?1.05:.07*Math.sin(k);
   mesh('Lock_'+k,22,10,(u,t)=>{
    const middle=start+sweep*t,theta=.09+(line(middle)+(front?(.055+.035*Math.sin(k)):long?.08:.045)-.09)*t;
    const width=(long?.28:.32)*Math.pow(Math.sin(Math.PI*clamp(t,.005,.995)),.48);
    const ridge=Math.sin(Math.PI*u)**1.4;
    const phi=middle+(u-.5)*2*width;
    const lift=(id==='tousled'?.15:.10)*Math.sin(Math.PI*t)*ridge;
    const q=point(phi,theta,.075+lift);
    if(long){const side=Math.pow((1-Math.cos(phi))*.5,.50),end=Math.pow(t,3);q.y-=ry*side*end*(id==='bob'?.44:.20);q.x+=rx*Math.sin(phi)*side*end*(id==='bob'?.06:.03);}
    return [q,.74+.25*ridge];
   });
  }
  style=id;
 }
 function setColor(id){if(disposed||!Object.hasOwn(HAIR_COLORS,id))throw Error('Unknown hair color');color=id;material.color.setHex(HAIR_COLORS[id]);}
 return Object.freeze({setStyle,setColor,get style(){return style;},get color(){return color;},group,report:{size:size.toArray(),eyeY,center:center.toArray()},dispose(){if(disposed)return;clear();group.removeFromParent();material.dispose();disposed=true;}});
}

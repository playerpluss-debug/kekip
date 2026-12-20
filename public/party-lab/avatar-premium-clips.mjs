// Three individually authored metal/enamel accessories. The hair meshes stay untouched.
import {measureHead} from './avatar-head-measurements.mjs?v=2';
import {runway} from './runway.mjs';
const SPECS=Object.freeze({moonlight:{character:'gece',name:'Hilal Toka'},neon:{character:'gece',name:'Turkuaz Toka'},guardian:{character:'golge',name:'Muhafız Rozeti'}});
export function mountPremiumClip(T,model,ch,id){
 const spec=SPECS[id]||runway[id];if(spec?.character!==ch)throw Error('Invalid clip');
 const m=measureHead(T,model,ch),root=new T.Group();root.name=id+'-premium-clip';
 const resources=[],own=o=>(resources.push(o),o);
 const mat=(color,metalness=.5,roughness=.3,extra={})=>own(new T.MeshStandardMaterial({color,metalness,roughness,...extra}));
 const h=m.rise,u=h/.11,metal=mat(id==='moonlight'?0xe8e9fb:id==='neon'?0xadc9d6:0xa8b5c6,.75,.29),dark=mat(id==='moonlight'?0x625079:id==='neon'?0x202a40:0x273244,.45,.44),gem=mat(id==='moonlight'?0xb49aff:id==='neon'?0x29e8dc:0x9672e8,.25,.21,{emissive:id==='neon'?0x13776e:0x30204b,emissiveIntensity:.24}),bright=mat(0xf1ecff,.38,.23);
 const group=new T.Group();root.add(group);group.scale.setScalar(u);
 function add(g,material,x=0,y=0,z=0){const o=new T.Mesh(own(g),material);o.position.set(x,y,z);group.add(o);return o;}
 function extrude(points,depth,bevel,material,z=0){const shape=new T.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();return add(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1,curveSegments:24}),material,0,0,z);}
 function crystal(x,y,z,size,material=gem){const o=add(new T.OctahedronGeometry(size),material,x,y,z);o.scale.y=1.25;o.scale.z=.62;return o;}
 function stud(x,y,z,r=.0025){return add(new T.SphereGeometry(r,10,8),bright,x,y,z);}
 // Pick a temple surface on the actual hair, or the head shell if bald.
 // Raycast from outside along a radial line in head-shell coordinates.
 const direction=new T.Vector3(.65,0,.76).normalize(),center=new T.Vector3(m.center.x,m.middle.y+h*.58,m.center.z);
 const shellWorld=m.shell.matrixWorld,origin=center.clone().addScaledVector(direction,h*3).applyMatrix4(shellWorld);
 const target=center.clone().applyMatrix4(shellWorld),ray=new T.Raycaster(origin,target.clone().sub(origin).normalize());
 const hair=model.getObjectByName(ch+'_PreFitted_Hair')||(ch==='golge'&&(model.getObjectByName('Golge_HairCards_01')||model.getObjectByName('Golge_HairCards_02')||model.getObjectByName('Golge_HairCards_Curls')));
 const hits=hair?ray.intersectObject(hair,true):[];
 const scalp=ray.intersectObject(m.shell,false);
 const inv=shellWorld.clone().invert();let p=(hits[0]?.point||scalp[0]?.point)?.clone().applyMatrix4(inv);
 if(!p||p.distanceTo(center)>h*1.6)p=center.clone().addScaledVector(direction,Math.max(m.size.x,m.size.z)*.43);
 p.addScaledVector(direction,h*.025);
 root.matrixAutoUpdate=false;root.matrix.copy(m.matrix);
 group.position.copy(p);group.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),direction);group.rotateZ(id==='neon'?-.30:id==='moonlight'?-.18:-.10);
 try{
  if(spec.pin){
   const enamel=mat(spec.color,.25,.24),gold=mat(0xffde9a,.72,.28);
   add(new T.CylinderGeometry(.005,.004,.012,10),gold,0,0,-.003).rotation.x=Math.PI/2;
   if(spec.design!=null){
     const n=spec.design, count=2+Math.floor(n/6), type=n%6;
     const bead=(x,y,z,w,h,angle,material)=>{
       const o=add(new T.SphereGeometry(1,10,7),material,x,y,z);
       o.scale.set(w,h,.003);o.rotation.z=angle;
     };
     const rail=add(new T.TorusGeometry(.017,.0019,6,24,type<3?Math.PI:Math.PI*2),gold);
     rail.rotation.z=type<3?-.28:0;
     for(let i=0;i<count;i++){
       const t=type<3?-.28+Math.PI*i/(count-1):2*Math.PI*i/count;
       const x=.017*Math.cos(t),y=.017*Math.sin(t);
       if(type===0||type===4) crystal(x,y,.004,type===4?.008:.006,enamel).rotation.z=t;
       else bead(x,y,.005,type===2?.003:.005,type===5?.013:.009,t+(type===1?0:1.57),i%2?bright:enamel);
     }
     if(type<3)add(new T.BoxGeometry(.038,.004,.004),gold).rotation.z=-.28;
     if(type===3||type===0)crystal(0,0,.006,.009,enamel);
     else bead(0,0,.005,.007,.006,0,enamel);
   }else switch(spec.shape){
    case 0:
     for(let i=0;i<6;i++){
      const a=i*Math.PI/3,o=add(new T.SphereGeometry(.01,12,8),enamel,.012*Math.sin(a),.012*Math.cos(a),.003);
      o.scale.set(.65,1.18,.46);o.rotation.z=-a;
     }
     crystal(0,0,.009,.007,gold);break;
    case 1:
     for(let i=0;i<3;i++)add(new T.BoxGeometry(.043-i*.009,.006,.004),i===1?gold:enamel,-.003*i,.009-i*.009,.004).rotation.z=.36;
     crystal(-.017,-.006,.007,.007,bright);break;
    case 2:
     add(new T.BoxGeometry(.046,.006,.005),gold);
     for(let i=-2;i<=2;i++)crystal(i*.009,.005,.005,.008-.0015*Math.abs(i),enamel);break;
    case 3:
     add(new T.TorusGeometry(.021,.0025,8,28),gold,0,0,.005).scale.y=.47;
     add(new T.SphereGeometry(.011,16,12),enamel,0,0,.007);
     stud(.021,0,.006,.004);break;
    case 4:{
     const pts=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5,r=i%2?.011:.025;return [r*Math.sin(a),r*Math.cos(a)]});
     extrude(pts,.004,.001,gold);extrude(pts.map(p=>p.map(v=>v*.76)),.002,.001,enamel,.005);stud(0,0,.009,.004);break;
    }
    case 5:
     add(new T.BoxGeometry(.05,.003,.003),gold).rotation.z=.23;
     for(let i=-2;i<=2;i++)for(const s of [-1,1]){
      const o=add(new T.SphereGeometry(.007,10,8),enamel,i*.01,i*.0023+s*.006,.004);o.scale.set(.53,1.25,.47);o.rotation.z=-s*.46;
     }break;
   }
  }else if(id==='moonlight'){
   // Sculpted crescent, fine pavé stones and a faceted lavender drop.
   const pts=[];for(let i=0;i<=36;i++){const a=(.23+i/36*1.54)*Math.PI;pts.push([.021*Math.cos(a),.021*Math.sin(a)]);}
   for(let i=36;i>=0;i--){const a=(.23+i/36*1.54)*Math.PI;pts.push([.007+.015*Math.cos(a),.015*Math.sin(a)]);}
   extrude(pts,.003,.0014,metal);for(let i=0;i<6;i++){const a=(.45+i*.21)*Math.PI;stud(.018*Math.cos(a),.018*Math.sin(a),.0045,.002);}
   crystal(.014,.004,.005,.0065);crystal(.005,-.016,.005,.0038,bright);
  }else if(id==='neon'){
   // Three-layer futuristic chevron clasp with teal enamel and pink terminal.
   const shape=[[-.026,-.009],[-.008,-.009],[.002,-.002],[.011,-.009],[.026,-.009],[.026,.009],[.011,.009],[.002,.003],[-.008,.009],[-.026,.009]];
   extrude(shape,.004,.0018,dark);
   const lane=[[-.022,-.004],[-.010,-.004],[.002,.003],[.013,-.004],[.022,-.004],[.022,.004],[.013,.004],[.002,.011],[-.010,.004],[-.022,.004]];
   extrude(lane,.002,.0008,gem,.005);
   const pink=mat(0xf28ad5,.35,.24);crystal(-.022,0,.006,.004,pink);crystal(.022,0,.006,.004,metal);
  }else{
   // Bevelled shield, inset purple enamel, crossed silver wings and central stone.
   const shield=[[-.021,.014],[.021,.014],[.020,-.003],[.010,-.014],[0,-.021],[-.010,-.014],[-.020,-.003]];
   extrude(shield,.0045,.0018,metal);
   extrude(shield.map(([x,y])=>[x*.80,y*.80]),.002,.0009,dark,.0055);
   for(const sign of [-1,1])extrude([[0,-.005],[sign*.016,.007],[sign*.013,.009],[0,.002]],.0014,.0005,metal,.008);
   crystal(0,.002,.009,.007,gem);stud(-.014,.010,.008,.002);stud(.014,.010,.008,.002);
  }
  m.head.add(root);
 }catch(e){root.removeFromParent();for(const r of resources)r.dispose();throw e;}
 let disposed=false;return Object.freeze({root,hasHair:!!hair,dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const r of resources)r.dispose();}});
}

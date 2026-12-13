import {measureHead} from './avatar-head-measurements.mjs?v=1';
// Additional character-fitted headwear and necklaces. No source mesh changes.
const palettes={moonlight:[0xcbd6ec,0xbba3eb],neon:[0x25263d,0x27e3d6],guardian:[0x343541,0xabb7cb],street:[0x676c59,0xe2bd80]};
export function mountExtraAccessory(T,model,ch,id,slot){
 const colors=palettes[id];if(!colors||!['hat','neck'].includes(slot))throw Error('Unknown accessory');
 const measurement=slot==='hat'?measureHead(T,model,ch):null;
 const head=measurement?.head,shell=measurement?.shell;
 const neck=model.getObjectByName('neck'),shirt=model.getObjectByName(ch==='gece'?'Top_continuous_sleeves':'Base_tee');
 const anchor=slot==='hat'?head:neck,source=slot==='hat'?shell:shirt;
 if(!anchor?.isBone||!source?.isMesh)throw Error('Accessory anchor missing');
 model.updateMatrixWorld(true);source.geometry.computeBoundingBox();
 const box=measurement?.crown??source.geometry.boundingBox,c=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 const root=new T.Group();root.name=id+'-'+slot;root.matrixAutoUpdate=false;
 if(measurement)root.matrix.copy(measurement.matrix);else root.matrix.copy(anchor.matrixWorld).invert().multiply(source.matrixWorld);
 const owned=[],own=x=>(owned.push(x),x);
 const mat=own(new T.MeshStandardMaterial({color:colors[0],roughness:.61,metalness:id==='moonlight'?.65:.1}));
 const accent=own(new T.MeshStandardMaterial({color:colors[1],roughness:.32,metalness:.48}));
 const add=(g,m,x,y,z)=>{const o=new T.Mesh(own(g),m);o.position.set(x,y,z);root.add(o);return o;};
 try{
  if(slot==='hat'){
   const top=box.max.y,w=size.x*.5,d=size.z*.5;
   if(id==='moonlight'){
    const ring=add(new T.TorusGeometry(1,.035,8,40),mat,c.x,top-.026,c.z);ring.rotation.x=Math.PI/2;ring.scale.set(w*1.12,d*1.08,Math.min(w,d)*1.10);
    for(let i=-2;i<=2;i++){const gem=add(new T.OctahedronGeometry(.008),accent,c.x+i*w*.28,top-.006+(2-Math.abs(i))*.006,c.z+d*.87);gem.scale.set(.8,1.7,.65);}
   }else{
    // Open underside, curved crown, and a separate band.
    const crown=add(new T.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),mat,c.x,top-.045,c.z);crown.scale.set(w*1.16,.075,d*1.14);
    const band=add(new T.TorusGeometry(1,.055,8,40),accent,c.x,top-.043,c.z);band.rotation.x=Math.PI/2;band.scale.set(w*1.15,d*1.13,Math.min(w,d)*1.14);
    if(id==='neon'){const brim=add(new T.SphereGeometry(1,24,12),mat,c.x,top-.049,c.z+d*.96);brim.scale.set(w*.95,.006,d*.55);}
   }
  }else{
   // Position on the upper chest using the actual shirt surface, then attach
   // rigidly to the neck. This is a preview, not a simulated loose chain.
   const y=box.max.y-size.y*.20,p=source.geometry.getAttribute('position');
   let front=c.z;for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-y)<size.y*.12&&Math.abs(p.getX(i)-c.x)<size.x*.19)front=Math.max(front,p.getZ(i));
   const w=Math.min(size.x*.13,.075),z=front+.008,drop=id==='guardian'?.052:.039;
   const path=new T.CatmullRomCurve3([new T.Vector3(c.x-w,y+.035,z-.018),new T.Vector3(c.x-w*.62,y,z),new T.Vector3(c.x,y-drop,z+.006),new T.Vector3(c.x+w*.62,y,z),new T.Vector3(c.x+w,y+.035,z-.018)]);
   add(new T.TubeGeometry(path,32,.0025,8,false),accent,0,0,0);
   if(id==='neon'){const tag=add(new T.BoxGeometry(.021,.016,.005),accent,c.x,y-drop-.006,z+.01);tag.rotation.z=.15;}
   else if(id==='guardian')add(new T.CylinderGeometry(.012,.012,.004,6),accent,c.x,y-drop-.008,z+.01).rotation.x=Math.PI/2;
   else {const tag=add(new T.BoxGeometry(.014,.024,.005),accent,c.x,y-drop-.01,z+.01);tag.rotation.z=-.12;}
  }
  anchor.add(root);
 }catch(e){for(const r of owned)r.dispose();throw e;}
 let disposed=false;return {dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const r of owned)r.dispose();}};
}

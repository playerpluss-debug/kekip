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
 // Small procedural repeat texture: no extra network asset or paid material.
 if(slot==='hat'&&id!=='moonlight'){
  const n=64,texels=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=i/n*Math.PI*2,y=j/n*Math.PI*2;
   const weave=id==='guardian'?Math.cos(x*4+Math.sin(y*8)*.65)*.65+Math.cos(y*8)*.35:Math.sin(x*12)*Math.sin(y*12);
   const v=Math.round(128+weave*38),k=(j*n+i)*4;texels.set([v,v,v,255],k);
  }
  const fabric=own(new T.DataTexture(texels,n,n,T.RGBAFormat));
  fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.repeat.set(id==='guardian'?12:8,6);fabric.magFilter=T.LinearFilter;fabric.minFilter=T.LinearMipmapLinearFilter;fabric.generateMipmaps=true;fabric.needsUpdate=true;
  mat.roughness=.94;mat.metalness=0;mat.bumpMap=fabric;mat.bumpScale=.0012;
 }
 const add=(g,m,x,y,z)=>{const o=new T.Mesh(own(g),m);o.position.set(x,y,z);root.add(o);return o;};
 try{
  if(slot==='hat'){
   // Measure a cross-section of the actual scalp at the band height, not
   // the maximum width of the entire head. Build the cap down to this band.
   const {rise,middle,top}=measurement,p=shell.geometry.getAttribute('position'),v=new T.Vector3();
   const hair=model.getObjectByName(ch+'_PreFitted_Hair');
   const hairPoints=[],scalpPoints=[],q=new T.Vector3();
   // Cache donor-local samples once, then measure all cap sections from them.
   for(let i=0;i<p.count;i++)scalpPoints.push(shell.getVertexPosition(i,v).clone());
   if(hair){
    model.updateWorldMatrix(true,true);
    const inv=shell.matrixWorld.clone().invert();
    hair.traverse(mesh=>{
     const a=mesh.geometry?.getAttribute('position');if(!mesh.isMesh||!a)return;
     const toShell=inv.clone().multiply(mesh.matrixWorld);
     for(let i=0;i<a.count;i++){
      q.fromBufferAttribute(a,i).applyMatrix4(toShell);
      if(q.y>=middle.y-rise*.2&&q.y<=top+rise*.8){
       // Exclude the ponytail projecting out behind the scalp from cap sizing.
       if(id!=='neon'||q.z>=measurement.center.z-measurement.size.z*.60)hairPoints.push(q.clone());
      }
     }
    });
   }
   const points=[...scalpPoints,...hairPoints],openBack=id==='neon'&&!!hair;
   const y=middle.y+rise*(id==='moonlight'?(hair?.isGroup ? .64 : .46):id==='street'?.36:.30),section=new T.Box3();
   const slice=(yy,tolerance,box)=>{for(const q of points)if(Math.abs(q.y-yy)<tolerance)box.expandByPoint(q);return box;};
   slice(y,rise*.12,section);
   if(section.isEmpty())throw Error('Baş aksesuarı kesiti bulunamadı.');
   const sc=section.getCenter(new T.Vector3()),ss=section.getSize(new T.Vector3());
   const w=Math.max(ss.x*.5,.001)*1.075,d=Math.max(ss.z*.5,.001)*1.075;
   const ringPoint=(a,yy=y,extra=1)=>new T.Vector3(sc.x+w*extra*Math.cos(a),yy,sc.z+d*extra*Math.sin(a));
   function band(material,yy,radius){
    const closed=!openBack;
    const curve=new T.CatmullRomCurve3(Array.from({length:49},(_,i)=>ringPoint(closed?i/49*Math.PI*2:-Math.PI/2+.53+i/48*(Math.PI*2-1.06),yy)),closed);
    add(new T.TubeGeometry(curve,64,radius,8,closed),material,0,0,0);
   }
   if(id==='moonlight'){
    // A front tiara rather than an oversized horizontal halo.
    // Sample the actual hair/scalp radial envelope near each angular position.
    const near=points.filter(q=>Math.abs(q.y-y)<rise*.15);
    const arcPoint=(a,lift=0)=>{
     const dx=Math.cos(a),dz=Math.sin(a);let radial=0;
     for(const q of near){
      const x=q.x-sc.x,z=q.z-sc.z,along=x*dx+z*dz,cross=Math.abs(x*dz-z*dx);
      if(along>0&&cross<rise*.13)radial=Math.max(radial,along);
     }
     const ellipse=1/Math.sqrt((dx/w)**2+(dz/d)**2);
     const rr=(radial>0?radial:ellipse*.92)+rise*.021;
     return new T.Vector3(sc.x+rr*dx,y+rise*.065*Math.sin(a)+lift,sc.z+rr*dz);
    };
    const start=.23,end=Math.PI-.23,span=end-start;
    const rail=new T.CatmullRomCurve3(Array.from({length:41},(_,i)=>arcPoint(start+span*i/40)));
    add(new T.TubeGeometry(rail,64,rise*.017,8,false),mat,0,0,0);
    for(let i=0;i<5;i++){
     const a=start+span*(i+.5)/5,h=rise*(.13+.065*(2-Math.abs(i-2))),half=span*.095;
     const left=arcPoint(a-half),right=arcPoint(a+half),peak=arcPoint(a,h);
     const arch=new T.CatmullRomCurve3([left,arcPoint(a-half*.53,h*.64),peak,arcPoint(a+half*.53,h*.64),right]);
     add(new T.TubeGeometry(arch,20,rise*.012,8,false),mat,0,0,0);
     const gem=add(new T.OctahedronGeometry(rise*(i===2?.062:.045)),accent,peak.x,peak.y,peak.z);gem.scale.set(.72,1.25,.62);
    }
   }else if(id==='street'){
    // Contour the visor to the actual hair/scalp envelope at both band edges.
    const positions=[],indices=[],uv=[],segments=64,rows=5,clearance=rise*.012;
    const scalpSection=new T.Box3();
    for(const q of scalpPoints)if(Math.abs(q.y-y)<rise*.12)scalpSection.expandByPoint(q);
    const vc=scalpSection.isEmpty()?sc:scalpSection.getCenter(new T.Vector3()),vs=scalpSection.isEmpty()?ss:scalpSection.getSize(new T.Vector3());
    const vw=Math.max(.001,vs.x*.515),vd=Math.max(.001,vs.z*.515);
    const near=points.filter(q=>q.y>=y-rise*.045&&q.y<=y+rise*.17&&Math.abs(q.x-vc.x)<measurement.size.x*.63);
    const profile=Array.from({length:segments},(_,i)=>{
     const a=i/segments*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a);
     let radial=1/Math.sqrt((dx/vw)**2+(dz/vd)**2);
     for(const q of near){
      const x=q.x-vc.x,z=q.z-vc.z,along=x*dx+z*dz,cross=Math.abs(x*dz-z*dx);
      if(along>0&&cross<rise*.055)radial=Math.max(radial,along);
     }
     return radial+clearance;
    });
    const point=(i,t)=>{
     const a=i/segments*Math.PI*2,k=i%segments;
     const radius=Math.max(profile[k],profile[(k+segments-1)%segments]*.98,profile[(k+1)%segments]*.98);
     return new T.Vector3(vc.x+radius*Math.cos(a),y+rise*.11*t,vc.z+radius*Math.sin(a));
    };
    for(let j=0;j<=rows;j++)for(let i=0;i<=segments;i++){
     const q=point(i,j/rows);positions.push(q.x,q.y,q.z);uv.push(i/segments,j/rows*.2);
     if(j<rows&&i<segments){const n=j*(segments+1)+i,m=n+segments+1;indices.push(n,m,n+1,n+1,m,m+1);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();mat.side=T.DoubleSide;
    add(g,mat,0,0,0);
    const edge=new T.CatmullRomCurve3(Array.from({length:segments},(_,i)=>point(i,1)),true);
    add(new T.TubeGeometry(edge,80,rise*.012,8,true),accent,0,0,0);
    // Curved, tapered peak joins the front of the fitted band instead of floating.
    const peak=[],faces=[],peakUV=[],steps=24,layers=6;
    for(let j=0;j<=layers;j++)for(let i=0;i<=steps;i++){
     const t=j/layers,a=.60+(Math.PI-1.20)*i/steps;
     const inner=point(Math.round(a/(Math.PI*2)*segments),0);
     const extension=vd*.38*Math.sin(Math.PI*i/steps)*t;
     peak.push(inner.x+Math.cos(a)*extension*.25,inner.y-rise*.065*t*t,inner.z+extension);peakUV.push(i/steps,t);
     if(j<layers&&i<steps){const n=j*(steps+1)+i,m=n+steps+1;faces.push(n,m,n+1,n+1,m,m+1);}
    }
    const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(peak,3));pg.setAttribute('uv',new T.Float32BufferAttribute(peakUV,2));pg.setIndex(faces);pg.computeVertexNormals();add(pg,mat,0,0,0);
    const front=point(segments/4,.5);
    add(new T.BoxGeometry(vw*.18,rise*.052,rise*.020),accent,front.x,front.y,front.z+rise*.018);
   }else{
    // Directional fitting: a local hair bulge must not enlarge the whole cap.
    const positions=[],indices=[],uv=[],rings=20,segments=64;
    const coreHair=hairPoints.filter(q=>Math.abs(q.x-measurement.center.x)<measurement.size.x*.69&&q.z>measurement.center.z-measurement.size.z*.49&&q.z<measurement.center.z+measurement.size.z*.65);
    const capPoints=[...scalpPoints,...coreHair],baseBox=new T.Box3();
    for(const q of scalpPoints)if(Math.abs(q.y-y)<rise*.13)baseBox.expandByPoint(q);
    const cc=baseBox.isEmpty()?sc:baseBox.getCenter(new T.Vector3()),bs=baseBox.isEmpty()?ss:baseBox.getSize(new T.Vector3());
    const bw=bs.x*.53,bd=bs.z*.53;
    const hairTop=coreHair.reduce((a,p)=>Math.max(a,p.y),top),capTop=Math.max(top,Math.min(hairTop,top+rise*.38))+rise*.075;
    let radial=[];
    for(let j=0;j<=rings;j++){
     const t=j/rings,yy=y+(capTop-y)*t,base=Math.sqrt(Math.max(0,1-t*t)),row=[];
     for(let k=0;k<segments;k++){
      const a=k/segments*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a);
      let radius=base/Math.sqrt((dx/bw)**2+(dz/bd)**2);
      if(j<rings)for(const q of capPoints){
       if(Math.abs(q.y-yy)>rise*.065)continue;
       const x=q.x-cc.x,z=q.z-cc.z,along=x*dx+z*dz,cross=Math.abs(x*dz-z*dx);
       if(along>0&&cross<rise*.075)radius=Math.max(radius,along+rise*.017);
      }
      row.push(j===rings?0:radius);
     }
     radial.push(row);
    }
    // Spread local peaks across neighboring sections before smoothing. A
    // cloth shell should not reproduce individual hair tufts as dents.
    const rawEnvelope=radial.map(row=>row.slice());
    for(let pass=0;pass<4;pass++){
     radial=radial.map((row,j)=>row.map((value,k)=>{
      if(j===rings)return 0;
      let sum=0,total=0;
      for(let dj=-2;dj<=2;dj++)for(let dk=-3;dk<=3;dk++){
       const jj=Math.max(0,Math.min(rings,j+dj)),kk=(k+dk+segments)%segments,weight=(3-Math.abs(dj))*(4-Math.abs(dk));
       sum+=radial[jj][kk]*weight;total+=weight;
      }
      return Math.max(rawEnvelope[j][k],sum/total);
     }));
    }
    for(let j=0;j<=rings;j++){
     const t=j/rings,yy=y+(capTop-y)*t;
     for(let k=0;k<=segments;k++){
      const a=k/segments*Math.PI*2,i=k%segments,raw=radial[j][i];
      const ring=radial[j],smooth=(ring[(i+segments-1)%segments]+raw*2+ring[(i+1)%segments])/4;
      const neighbor=(radial[Math.max(0,j-1)][i]+radial[Math.min(rings,j+1)][i])*.5;
      const fit=j===rings?0:Math.max(rawEnvelope[j][i],raw*.55+smooth*.30+neighbor*.15);
      positions.push(cc.x+fit*Math.cos(a),yy,cc.z+fit*Math.sin(a));uv.push(k/segments,t);
      if(j<rings&&k<segments){
       const mid=a+Math.PI/segments;
       if(openBack&&j<Math.ceil(rings*.52)&&Math.abs(mid-Math.PI*1.5)<.54)continue;
       const n=j*(segments+1)+k,m=n+segments+1;indices.push(n,m,n+1,n+1,m,m+1);
      }
     }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();mat.side=T.DoubleSide;
    add(geo,mat,0,0,0);
    const edgeStart=openBack?-Math.PI/2+.55:0,edgeSpan=openBack?Math.PI*2-1.10:Math.PI*2;
    const edge=new T.CatmullRomCurve3(Array.from({length:64},(_,i)=>{const a=edgeStart+edgeSpan*i/(openBack?63:64),k=((Math.round(a/(Math.PI*2)*segments)%segments)+segments)%segments,r=radial[0][k];return new T.Vector3(cc.x+r*Math.cos(a),y,cc.z+r*Math.sin(a));}),!openBack);
    const fabricEdge=own(new T.MeshStandardMaterial({color:id==='guardian'?0x414452:0x197d79,roughness:.94,metalness:0}));
    add(new T.TubeGeometry(edge,80,rise*.014,8,!openBack),fabricEdge,0,0,0);
    if(id==='guardian'){
     // A folded knit cuff: follows the measured shell, with small vertical ribs.
     const p=[],uv=[],ix=[],rows=6;
     for(let j=0;j<=rows;j++)for(let k=0;k<=segments;k++){
      const t=j/rows,a=k/segments*Math.PI*2,i=k%segments;
      const rr=radial[0][i]*(1+.014*Math.cos(a*48))+rise*(.018+.025*Math.sin(Math.PI*t));
      p.push(cc.x+rr*Math.cos(a),y+rise*.18*t,cc.z+rr*Math.sin(a));uv.push(k/segments,t*.20);
      if(j<rows&&k<segments){const n=j*(segments+1)+k,m=n+segments+1;ix.push(n,m,n+1,n+1,m,m+1);}
     }
     const cuff=new T.BufferGeometry();cuff.setAttribute('position',new T.Float32BufferAttribute(p,3));cuff.setAttribute('uv',new T.Float32BufferAttribute(uv,2));cuff.setIndex(ix);cuff.computeVertexNormals();
     const knit=own(mat.clone());knit.color.setHex(0x414452);add(cuff,knit,0,0,0);
    }
    if(id==='neon'){
     const brim=add(new T.SphereGeometry(1,32,12),mat,cc.x,y-rise*.015,cc.z+bd*.90);brim.scale.set(bw*.94,rise*.025,bd*.58);
     // Reinforced seams along the two sides of the ponytail opening.
     if(openBack)for(const sign of [-1,1]){
      const a=Math.PI*1.5+sign*.55,idx=((Math.round(a/(2*Math.PI)*segments)%segments)+segments)%segments;
      const seam=new T.CatmullRomCurve3(Array.from({length:11},(_,j)=>{const t=j/rings,r=radial[j][idx]+rise*.008;return new T.Vector3(cc.x+r*Math.cos(a),y+(capTop-y)*t,cc.z+r*Math.sin(a));}));
      add(new T.TubeGeometry(seam,24,rise*.012,6,false),fabricEdge,0,0,0);
     }
    }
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

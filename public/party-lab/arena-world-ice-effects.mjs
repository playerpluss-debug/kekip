// Pooled presentation effects; no collision geometry or client authority.
export function createIceEffects(T,scene,{reduced=false}={}){
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.3,.5,0,-.2,.14,.12,.55],3));geom.computeVertexNormals();
 const material=new T.MeshStandardMaterial({color:'#d2edff',roughness:.22,metalness:.15,side:T.DoubleSide,transparent:true,opacity:.85});
 const snowGeo=new T.OctahedronGeometry(.055),snowMat=new T.MeshBasicMaterial({color:'#f0faff'});
 const shards=Array.from({length:72},()=>{const m=new T.Mesh(geom,material);m.visible=false;scene.add(m);return {m,at:-Infinity}});
 const snow=Array.from({length:64},()=>{const m=new T.Mesh(snowGeo,snowMat);m.visible=false;scene.add(m);return {m,at:-Infinity}});
 const ringGeo=new T.TorusGeometry(.58,.035,6,28),ringMat=new T.MeshBasicMaterial({color:'#e2f6ff',transparent:true,opacity:.9,depthWrite:false});
 const rings=Array.from({length:8},()=>{const m=new T.Mesh(ringGeo,ringMat.clone());m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);return {m,at:-Infinity}});
 let id=null,radius=0,si=0,ni=0,seen=new Map(),lastSnow=new Map(),serial=0;
 // A bounded pair of skate marks per sample, drawn in one call.
 const strokes=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:'#effaff',transparent:true,opacity:.55,depthWrite:false}),128);
 const stamp=new T.Object3D(),tracks=Array.from({length:64},()=>({at:-Infinity}));
 let cursor=0;strokes.count=0;strokes.frustumCulled=false;scene.add(strokes);
 function reset(){strokes.count=0;for(const mark of tracks)mark.at=-Infinity;id=null;radius=0;seen.clear();lastSnow.clear();for(const p of [...shards,...snow,...rings]){p.at=-Infinity;p.m.visible=false;}}
 function update(r,t){
  if(id!==r.id){reset();id=r.id;radius=r.radius;for(const p of r.players)seen.set(p.slot,{pushAt:p.pushAt,status:p.status});}
  if(radius-r.radius>=.12&&r.phase==='play'){
   if(!reduced)for(let i=0;i<14;i++){const a=(serial++*2.399963),p=shards[si++%shards.length],d=(radius+r.radius)/2;Object.assign(p,{at:t,x:Math.cos(a)*d,z:Math.sin(a)*d,vx:Math.cos(a)*(.6+i%3*.24),vz:Math.sin(a)*(.6+i%3*.24),vy:.6+i%4*.3,spin:a,scale:.22+i%5*.08});}
   radius=r.radius;
  }
  for(const p of r.players){const old=seen.get(p.slot);
   if(old&&p.pushAt!==null&&old.pushAt!==p.pushAt){const ring=rings[p.slot];Object.assign(ring,{at:t,x:p.x+Math.sin(p.heading)*.55,z:p.z+Math.cos(p.heading)*.55});}
   if(!reduced&&r.phase==='play'&&p.status==='active'&&p.grounded&&p.speed>2.2&&t-(lastSnow.get(p.slot)??-Infinity)>95){lastSnow.set(p.slot,t);
    Object.assign(tracks[cursor++%tracks.length],{x:p.x,z:p.z,angle:Math.atan2(p.vx,p.vz),at:t,length:Math.min(.94,p.speed*.105)});
    for(let i=0;i<3;i++){const q=snow[ni++%snow.length],a=serial++*2.399963;Object.assign(q,{at:t,x:p.x+Math.cos(a)*.17,z:p.z+Math.sin(a)*.17,vx:-p.vx*.19+Math.cos(a)*.55,vz:-p.vz*.19+Math.sin(a)*.55,vy:.8+i*.23});}}
   seen.set(p.slot,{pushAt:p.pushAt,status:p.status});
  }
  strokes.count=0;
  for(const m of tracks){
   const life=1-(t-m.at)/730;
   if(life<=0||Math.hypot(m.x,m.z)+.5>r.radius)continue;
   for(const side of [-.11,.11]){
    stamp.position.set(m.x+side*Math.cos(m.angle),.035,m.z-side*Math.sin(m.angle));
    stamp.rotation.y=m.angle;stamp.scale.set(.042*life,.008,m.length*life);stamp.updateMatrix();
    strokes.setMatrixAt(strokes.count++,stamp.matrix);
   }
  }
  if(strokes.count)strokes.instanceMatrix.needsUpdate=true;
  for(const p of shards){const a=(t-p.at)/1000;p.m.visible=a>=0&&a<1.25;if(!p.m.visible)continue;p.m.position.set(p.x+p.vx*a,.08+p.vy*a-4.9*a*a,p.z+p.vz*a);p.m.rotation.set(p.spin+a*4,a*3,p.spin-a*3);p.m.scale.setScalar(p.scale);}
  for(const p of snow){const a=(t-p.at)/1000;p.m.visible=a>=0&&a<.48;if(!p.m.visible)continue;p.m.position.set(p.x+p.vx*a,.06+p.vy*a-2.8*a*a,p.z+p.vz*a);p.m.scale.setScalar(Math.max(.01,1-a/.48));}
  for(const p of rings){const a=(t-p.at)/1000;p.m.visible=a>=0&&a<.33;if(!p.m.visible)continue;p.m.position.set(p.x,.04,p.z);p.m.scale.setScalar(reduced?1:.6+a*2.6);p.m.material.opacity=.9*(1-a/.33);}
 }
 return {update,reset,dispose(){reset();scene.remove(strokes);strokes.dispose();strokes.material.dispose();strokes.geometry.dispose();for(const p of [...shards,...snow,...rings])scene.remove(p.m);for(const p of rings)p.m.material.dispose();geom.dispose();material.dispose();snowGeo.dispose();snowMat.dispose();ringGeo.dispose();ringMat.dispose();ringMat.dispose();}};
}

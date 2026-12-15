// Visual-only effects. A break is shown only after the server reveals it.
export function glassFragmentPose(age,p){
 if(!Number.isFinite(age)||age<0||age>=1.6)return null;
 return {x:p.x+p.vx*age,y:.08+p.vy*age-5.2*age*age,z:p.z+p.vz*age,scale:p.scale*Math.min(1,Math.max(0,(1.6-age)*3.4))};
}
export function createGlassEffects(T,scene){
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const shardGeo=new T.BufferGeometry();
 shardGeo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.3,.45,0,-.12,-.13,0,.55],3));
 shardGeo.computeVertexNormals();
 const shardMat=new T.MeshStandardMaterial({color:'#c5eaff',metalness:.24,roughness:.19,side:T.DoubleSide,transparent:true,opacity:.84,depthWrite:false});
 const shards=new T.InstancedMesh(shardGeo,shardMat,144),dummy=new T.Object3D();
 shards.name='Glass fragments / pooled';shards.count=0;shards.frustumCulled=false;shards.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(shards);
 const particles=Array.from({length:144},()=>({start:-Infinity}));
 const ringGeo=new T.TorusGeometry(1,.035,6,32),ringMat=new T.MeshBasicMaterial({color:'#d6b9ff',transparent:true,opacity:.8,depthWrite:false});
 const rings=Array.from({length:8},()=>{const mesh=new T.Mesh(ringGeo,ringMat.clone());mesh.rotation.x=-Math.PI/2;mesh.visible=false;scene.add(mesh);return {mesh,start:-Infinity}});
 // A brief radial fracture flash at the vanished surface, never on hidden safe/bad tiles.
 const crackGeo=new T.BufferGeometry(),points=[];
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4+.12*Math.sin(i*4),x=Math.cos(a),z=Math.sin(a),bend=a+.27*Math.sin(i*3);
  points.push(0,0,0,x*.36,0,z*.36,x*.36,0,z*.36,Math.cos(bend)*.89,0,Math.sin(bend)*.89);
  points.push(x*.36,0,z*.36,x*.36+Math.cos(a+.82)*.32,0,z*.36+Math.sin(a+.82)*.32);
 }
 crackGeo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const flashes=Array.from({length:8},()=>{const mat=new T.LineBasicMaterial({color:'#e2f6ff',transparent:true,opacity:0,depthWrite:false});const mesh=new T.LineSegments(crackGeo,mat);mesh.visible=false;scene.add(mesh);return {mesh,start:-Infinity}});
 const seenTiles=new Map(),seenPlayers=new Map();let id=null,cursor=0,flashCursor=0;
 function reset(){id=null;cursor=flashCursor=0;seenTiles.clear();seenPlayers.clear();shards.count=0;for(const p of particles)p.start=-Infinity;for(const p of [...rings,...flashes]){p.start=-Infinity;p.mesh.visible=false}}
 function update(r,t){
  if(id!==r.id){reset();id=r.id;for(const b of r.tiles)seenTiles.set(b.row*3+b.col,b.state);for(const p of r.players)seenPlayers.set(p.slot,p.status);}
  for(const b of r.tiles){
   const k=b.row*3+b.col,old=seenTiles.get(k);
   if(old!==undefined&&old!=='broken'&&b.state==='broken'&&!reduced){
    Object.assign(flashes[flashCursor++%flashes.length],{start:t,x:b.x,z:b.z});
    for(let i=0;i<24;i++){
     const p=particles[cursor++%particles.length],a=i*2.399963+k*.72;
     Object.assign(p,{start:t,x:b.x+Math.cos(a)*.51,z:b.z+Math.sin(a)*.51,vx:Math.cos(a)*(.48+i%5*.34),vz:Math.sin(a)*(.48+i%5*.34),vy:.18+i%6*.31,spin:a,scale:.15+(i%7)*.095});
    }
   }
   seenTiles.set(k,b.state);
  }
  for(const p of r.players){const old=seenPlayers.get(p.slot);if(old==='falling'&&p.status==='racing'&&rings[p.slot])Object.assign(rings[p.slot],{start:t,x:p.x,z:p.z});seenPlayers.set(p.slot,p.status);}
  let count=0;
  for(const p of particles){
   const age=(t-p.start)/1000,pose=glassFragmentPose(age,p);if(!pose)continue;
   dummy.position.set(pose.x,pose.y,pose.z);
   dummy.rotation.set(p.spin+age*4,age*3,p.spin-age*5);
   dummy.scale.setScalar(pose.scale);dummy.updateMatrix();shards.setMatrixAt(count++,dummy.matrix);
  }
  shards.count=count;if(count)shards.instanceMatrix.needsUpdate=true;
  for(const p of flashes){const age=(t-p.start)/1000;p.mesh.visible=age>=0&&age<.22;if(!p.mesh.visible)continue;p.mesh.position.set(p.x,.024,p.z);p.mesh.material.opacity=.95*(1-age/.22);}
  for(const p of rings){const age=(t-p.start)/1000;p.mesh.visible=age>=0&&age<.8;if(!p.mesh.visible)continue;p.mesh.position.set(p.x,.09,p.z);p.mesh.scale.setScalar(reduced?.8:.45+age*1.55);p.mesh.material.opacity=.8*(1-age/.8);}
 }
 return {update,reset,dispose(){reset();scene.remove(shards);shards.dispose();for(const p of [...rings,...flashes]){scene.remove(p.mesh);p.mesh.material.dispose()}crackGeo.dispose();ringGeo.dispose();ringMat.dispose();shardGeo.dispose();shardMat.dispose();}};
}

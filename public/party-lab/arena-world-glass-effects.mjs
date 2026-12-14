// Visual-only, pooled shards and respawn rings; driven by public server state.
export function createGlassEffects(T,scene){
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 const shardGeo=new T.BufferGeometry();shardGeo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.3,.45,0,-.12,-.13,0,.55],3));shardGeo.computeVertexNormals();
 const shardMat=new T.MeshStandardMaterial({color:'#a2d9ef',metalness:.18,roughness:.21,side:T.DoubleSide,transparent:true,opacity:.84,depthWrite:false});
 const ringGeo=new T.TorusGeometry(1,.035,8,36),ringMat=new T.MeshBasicMaterial({color:'#d6b9ff',transparent:true,opacity:.8,depthWrite:false});
 const shards=Array.from({length:96},()=>{const mesh=new T.Mesh(shardGeo,shardMat);mesh.visible=false;scene.add(mesh);return {mesh,start:-Infinity}});
 const rings=Array.from({length:8},()=>{const mesh=new T.Mesh(ringGeo,ringMat.clone());mesh.rotation.x=-Math.PI/2;mesh.visible=false;scene.add(mesh);return {mesh,start:-Infinity}});
 const seenTiles=new Map(),seenPlayers=new Map();let id=null,cursor=0;
 function reset(){id=null;seenTiles.clear();seenPlayers.clear();for(const p of [...shards,...rings]){p.start=-Infinity;p.mesh.visible=false}}
 function update(r,t){
  if(id!==r.id){reset();id=r.id;for(const b of r.tiles)seenTiles.set(b.row*3+b.col,b.state);for(const p of r.players)seenPlayers.set(p.slot,p.status);}
  for(const b of r.tiles){const k=b.row*3+b.col,old=seenTiles.get(k);if(old!=='broken'&&b.state==='broken'&&!reduced){for(let i=0;i<12;i++){const p=shards[cursor++%shards.length],a=i*2.399963+k*.72;
   Object.assign(p,{start:t,x:b.x+Math.cos(a)*.54,z:b.z+Math.sin(a)*.54,vx:Math.cos(a)*(1+i%3*.4),vz:Math.sin(a)*(1+i%3*.4),vy:.6+i%4*.35,spin:a,scale:.30+(i%5)*.13});}}seenTiles.set(k,b.state);}
  for(const p of r.players){const old=seenPlayers.get(p.slot);if(old==='falling'&&p.status==='racing'){Object.assign(rings[p.slot],{start:t,x:p.x,z:p.z});}seenPlayers.set(p.slot,p.status);}
  for(const p of shards){const age=(t-p.start)/1000;p.mesh.visible=age>=0&&age<1.35;if(!p.mesh.visible)continue;p.mesh.position.set(p.x+p.vx*age,.08+p.vy*age-5.2*age*age,p.z+p.vz*age);p.mesh.rotation.set(p.spin+age*4,age*3,p.spin-age*5);p.mesh.scale.setScalar(p.scale);}
  for(const p of rings){const age=(t-p.start)/1000;p.mesh.visible=age>=0&&age<.8;if(!p.mesh.visible)continue;p.mesh.position.set(p.x,.09,p.z);p.mesh.scale.setScalar(reduced?.8:.45+age*1.55);p.mesh.material.opacity=.8*(1-age/.8);}
 }
 return {update,reset,dispose(){reset();for(const p of [...shards,...rings])scene.remove(p.mesh);for(const p of rings)p.mesh.material.dispose();ringGeo.dispose();ringMat.dispose();shardGeo.dispose();shardMat.dispose();}};
}

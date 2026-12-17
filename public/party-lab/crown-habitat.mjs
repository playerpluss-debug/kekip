// Sample the finished land vertices, so clusters follow slopes. Tiny silhouettes
// along roads, taller specimens only on the seaward side of the main loop.
export function habitat(T,root,surfaces,plan,nodes,lanes,zone,shapes,material,batches,animated=[]){
 const sets=new Map(),o=new T.Object3D(),patches=[];
 let seed=263;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const add=(shape,c,x,y,z,w,h,d,yaw=0,lean=0,motion=false)=>{
  const g=shapes[shape];if(!sets.has(g))sets.set(g,[]);
  o.position.set(x,y,z);o.rotation.set(0,yaw,lean);o.scale.set(w,h,d);o.updateMatrix();
  sets.get(g).push([o.matrix.clone(),c,motion]);
 };
 const parcels=[...plan.footprints,...plan.neighborhoods,...plan.details,...plan.gardens];
 const palette=[
  ['#957456','#52ad89','#8ece88','#ffbc76'],['#654472','#9662b9','#d58bd3','#fbd389'],
  ['#6088ab','#83c8ee','#cdefff','#f6ffff'],['#806251','#3b8365','#92ba68','#ff94a2'],
  ['#463549','#6e4558','#ae5b51','#ffad56'],['#646158','#427260','#92af65','#ffd66d']
 ];
 for(const surface of surfaces){
  const pos=surface.attributes.position,flow=surface.attributes.current;
  // Reserve a share of the same instance budget for the new shoreline.
  const limit=surface===surfaces[0]?116:flow?260:205;
  for(let j=0;j<1300&&patches.length<limit;j++){
   const i=Math.floor(rand()*pos.count),x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   if(flow&&(flow.getX(i)>0||y<.21))continue;
   if(Math.abs(x)<7.8&&Math.abs(z+12.1)<5.9||Math.abs(x)<14.2&&Math.abs(z-2)<2)continue;
   if(patches.some(p=>(p.x-x)**2+(p.z-z)**2<1.85)||parcels.some(p=>(p.x-x)**2+(p.z-z)**2<(p.radius+.23)**2))continue;
   if(plan.samples.some(p=>(p.x-x)**2+(p.z-z)**2<3.1**2))continue;
   const near=nodes.reduce((a,b)=>(b.x-x)**2+(b.z-z)**2<(a.x-x)**2+(a.z-z)**2?b:a);
   const k=zone(near.id),[soil,dark,leaf,bloom]=palette[k],a=rand()*6.28;
   const s=.38+rand()*.45,tall=(flow||surface===surfaces[0])&&rand()<(flow?.41:.22)&&Math.hypot(x-near.x,z-near.z)>4;
   patches.push({x,z});
   add('rock',soil,x,y-.06,z,s,.15*s+.08,.72*s,a);
   if(k===2||k===4){
    for(let l=-1;l<=1;l++){
     const h=s*(l?1:1.62)*(tall?1.9:.68);
     add(k===2?'gem':'cyl',l===0?dark:soil,x+l*.26,y+h*.41,z+l*.16,.23,h*(k===2?.84:1),.21,a,l*-.15);
     add('rock',l===1?bloom:leaf,x+l*.29,y+h*(k===2?1:.88),z+l*.16,.22,.1,.2);
    }
   }else if(tall&&k===0){
    add('cyl',soil,x,y+.76,z,.106,1.58,.106);
    for(let l=0;l<7;l++){
     const b=a+l*.898;add('rock',l%2?dark:leaf,x+.43*Math.sin(b),y+1.5,z+.43*Math.cos(b),.25,.17,.73,b,0,l===0);
    }
   }else if(tall&&k===5){
    add('box',soil,x,y+.65,z,.55,1.3,.55,a);add('box','#cdba8e',x,y+1.24,z,.78,.19,.78,a);
    add('rock',dark,x,y+1.36,z,.47,.28,.47);
   }else{
    const h=tall?1.18:.12;
    if(tall)add('cyl',soil,x,y+h/2,z,.14,h,.14);
    for(let l=0;l<5;l++){
     const b=a+l*2.4,xx=x+s*.47*Math.sin(b),zz=z+s*.47*Math.cos(b);
     add('rock',l%2?dark:leaf,xx,y+h+rand()*.2,zz,s*.39,s*(tall?.85:.35),s*.49,b,0,tall&&l===0);
     if(l===0)add('gem',bloom,xx,y+h+s*(tall?.93:.48),zz,.11,.16,.11,b);
    }
   }
  }
 }
 // Tie the elevated lanes to the island. No tall rail in front of a pawn.
 for(const {points,fork} of lanes)for(let i=4;i<63;i+=3){
  const p=points[i],q=points[i+1],a=Math.atan2(q.x-p.x,q.z-p.z);
  if(p.y<.56)continue;
  const c=palette[zone(fork)];
  for(const side of [-1,1]){
   const x=p.x+side*1.51*Math.cos(a),z=p.z-side*1.51*Math.sin(a);
   add('box',c[0],x,(p.y-.18)/2,z,.18,p.y-.12,.22,a);
   add('box',c[3],x,p.y-.05,z,.22,.09,.25,a);
  }
  add('box',c[0],p.x,p.y-.31,p.z,3.35,.16,.23,a);
 }
 let motionBudget=18;
 for(const [g,rows] of sets){
  // Split the few swaying plants from immutable decoration, so an
  // animation uploads only its own small buffer instead of the whole biome.
  const staticRows=[],movingRows=[];
  for(const row of rows){
   if(row[2]&&motionBudget>0){movingRows.push(row);motionBudget--;}
   else staticRows.push(row);
  }
  function batch(parts,animatedInstances){
   if(!parts.length)return null;
   const m=new T.InstancedMesh(g,material('#ffffff'),parts.length);
   parts.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(c))});
   m.userData.animatedInstances=animatedInstances;
   m.receiveShadow=true;m.computeBoundingSphere();root.add(m);batches.push(m);return m;
  }
  batch(staticRows,false);
  const m=batch(movingRows,true);
  if(m){
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   const moving=movingRows.map(([matrix],i)=>{
    const position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3();
    matrix.decompose(position,rotation,scale);return {i,position,rotation,scale};
   });
   const axis=new T.Vector3(0,0,1),delta=new T.Quaternion(),rotation=new T.Quaternion(),matrix=new T.Matrix4();
   animated.push(t=>{for(const q of moving){
    delta.setFromAxisAngle(axis,.045*Math.sin(t*1.3+q.position.x));
    rotation.copy(q.rotation).multiply(delta);matrix.compose(q.position,rotation,q.scale);m.setMatrixAt(q.i,matrix);
   }m.instanceMatrix.needsUpdate=true});
  }
 }
 return patches.length;
}

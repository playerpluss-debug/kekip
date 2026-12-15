// A separate scene for the existing result hold. No new network phase or timer.
export function podiumLayout(aspect,count){
 const a=Number.isFinite(aspect)&&aspect>0?aspect:1;
 const n=Math.min(3,Math.max(1,count||1)),portrait=a<.82;
 const positions=n===1?[[0,0]]:n===2?(portrait?[[.78,-.85],[-.85,1.1]]:[[1.15,-.15],[-1.15,0]]):
  portrait?[[0,-1.6],[-1.13,.95],[1.13,.95]]:[[0,-.3],[-2.25,0],[2.25,0]];
 const halfWidth=Math.max(...positions.map(p=>Math.abs(p[0])))+1.05;
 // Reserve horizontal margin at the nearest podium, not the stage origin.
 const distance=Math.max(10.5,halfWidth/(Math.tan(34*Math.PI/360)*a)+Math.max(...positions.map(p=>p[1]))+1.35);
 return {positions,distance,target:portrait?1.65:1.85};
}
export function createPodium(T,reduced){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,200);
 scene.background=new T.Color('#241638');
 const key=new T.DirectionalLight('#fff1c4',2.4);
 key.position.set(4,7,6);scene.add(key,new T.HemisphereLight('#f9eaff','#a884c9',1.8));
 const rim=new T.DirectionalLight('#c6a4ff',1.25);rim.position.set(-5,4,-5);scene.add(rim);
 const cylinders=new T.CylinderGeometry(1,1.07,1,32),torus=new T.TorusGeometry(1,.042,6,48);
 const velvet=new T.MeshStandardMaterial({color:'#5b367e',roughness:.7});
 const floorMaterial=new T.MeshStandardMaterial({color:'#37264e',roughness:.86});
 const floor=new T.Mesh(cylinders,floorMaterial);floor.scale.set(5.1,.18,4.2);floor.position.y=-.09;scene.add(floor);
 const columns=['#ffcd6d','#cbe1fc','#ed9d72'].map((color,i)=>{
  const group=new T.Group(),accent=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.32});
  const height=[1.55,1,.62][i],base=new T.Mesh(cylinders,velvet);
  base.scale.set(1.03,height,1.03);base.position.y=-height/2;group.add(base);
  for(const y of [0,-.16]){const ring=new T.Mesh(torus,accent);ring.position.y=y;ring.rotation.x=Math.PI/2;group.add(ring)}
  // Rank marks are geometry rather than text textures or external assets.
  for(let mark=0;mark<=i;mark++){
   const badge=new T.Mesh(cylinders,accent);
   badge.scale.set(.07,.035,.07);badge.rotation.x=Math.PI/2;
   badge.position.set((mark-i/2)*.19,-Math.min(.38,height*.5),1.065);group.add(badge);
  }
  scene.add(group);return {group,accent,height};
 });
 const arch=new T.Mesh(torus,columns[0].accent);arch.scale.setScalar(3.6);arch.position.set(0,1,-2.4);scene.add(arch);
 // A small reusable particle pool; no per-frame mesh allocations or second renderer.
 const confettiGeometry=new T.PlaneGeometry(.09,.15),confettiMaterial=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});
 const confetti=new T.InstancedMesh(confettiGeometry,confettiMaterial,48),dummy=new T.Object3D();
 for(let i=0;i<48;i++)confetti.setColorAt(i,new T.Color(['#ffcf73','#e4b1ff','#fff1ce'][i%3]));
 confetti.frustumCulled=false;confetti.visible=false;scene.add(confetti);
 let start=0,id;
 function render(renderer,network,t,round){
  const rows=round?.ranking;
  if(round?.phase!=='results'||!rows?.length)return false;
  if(id!==round.id){start=t;id=round.id}
  const age=Math.max(0,(t-start)/1000),restore=[];
  camera.aspect=renderer.domElement.width/Math.max(1,renderer.domElement.height);
  const layout=podiumLayout(camera.aspect,rows.length);
  camera.position.set(0,3.9,layout.distance+(reduced?0:1.1*Math.exp(-age*3)));
  camera.lookAt(0,layout.target,0);camera.updateProjectionMatrix();
  confetti.visible=!reduced&&age<2.2;
  if(confetti.visible){
   for(let i=0;i<48;i++){
    const u=i/48,angle=i*2.399963,spread=.5+age*1.3;
    dummy.position.set(Math.cos(angle)*spread,Math.max(-.2,4.3+u*1.7-age*(1.6+u)),Math.sin(angle)*spread);
    dummy.rotation.set(i+age*3,i*.7+age*2,angle+age*4);dummy.updateMatrix();confetti.setMatrixAt(i,dummy.matrix);
   }
   confetti.instanceMatrix.needsUpdate=true;
  }
  try{
   for(const [i,{group,height}] of columns.entries()){
    const row=rows[i],pawn=row&&network.getPawn(row.slot);
    group.visible=!!pawn;if(!pawn)continue;
    const {parent,visible}=pawn,pos=pawn.position.clone(),rot=pawn.quaternion.clone();
    restore.push(()=>{group.remove(pawn);parent?.add(pawn);pawn.visible=visible;pawn.position.copy(pos);pawn.quaternion.copy(rot)});
    const [x,z]=layout.positions[i];
    group.position.set(x,height,z);
    group.add(pawn);pawn.visible=true;pawn.rotation.set(0,0,0);
    const jump=!reduced&&i===0&&age<1.4?.27*Math.abs(Math.sin(age*Math.PI/.7)):0;
    pawn.position.set(0,jump,0);
   }
   if(!restore.length)return false;
   renderer.render(scene,camera);return true;
  }finally{for(const reset of restore)reset()}
 }
 return {render,dispose(){cylinders.dispose();torus.dispose();velvet.dispose();floorMaterial.dispose();confettiGeometry.dispose();confettiMaterial.dispose();confetti.dispose();columns.forEach(c=>c.accent.dispose())}};
}

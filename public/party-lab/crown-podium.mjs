// A separate scene for the existing result hold. No new network phase or timer.
export function createPodium(T,reduced){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,80);
 scene.background=new T.Color('#241638');
 const key=new T.DirectionalLight('#fff1c4',2.4);
 key.position.set(4,7,6);scene.add(key,new T.HemisphereLight('#f9eaff','#a884c9',1.8));
 const cylinders=new T.CylinderGeometry(1,1.07,1,32),torus=new T.TorusGeometry(1,.042,6,48);
 const velvet=new T.MeshStandardMaterial({color:'#5b367e',roughness:.7});
 const columns=['#ffcd6d','#cbe1fc','#ed9d72'].map((color,i)=>{
  const group=new T.Group(),accent=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.32});
  const height=[1.55,1,.62][i],base=new T.Mesh(cylinders,velvet);
  base.scale.set(1.03,height,1.03);base.position.y=-height/2;group.add(base);
  for(const y of [0,-.16]){const ring=new T.Mesh(torus,accent);ring.position.y=y;ring.rotation.x=Math.PI/2;group.add(ring)}
  group.position.set([0,-2.25,2.25][i],height,i===0?-.3:0);scene.add(group);
  return {group,accent,height};
 });
 const arch=new T.Mesh(torus,columns[0].accent);arch.scale.setScalar(3.6);arch.position.set(0,1,-2.4);scene.add(arch);
 let start=0,id;
 function render(renderer,network,t,round){
  const rows=round?.ranking;
  if(round?.phase!=='results'||!rows?.length)return false;
  if(id!==round.id){start=t;id=round.id}
  const age=(t-start)/1000,restore=[];
  camera.aspect=renderer.domElement.width/Math.max(1,renderer.domElement.height);
  camera.position.set(0,3.6,Math.max(10,13/camera.aspect)+(reduced?0:1.4*Math.exp(-age*3)));
  camera.lookAt(0,1.85,0);camera.updateProjectionMatrix();
  try{
   for(const [i,{group,height}] of columns.entries()){
    const row=rows[i],pawn=row&&network.getPawn(row.slot);
    group.visible=!!pawn;if(!pawn)continue;
    const {parent,visible}=pawn,pos=pawn.position.clone(),rot=pawn.quaternion.clone();
    restore.push(()=>{group.remove(pawn);parent?.add(pawn);pawn.visible=visible;pawn.position.copy(pos);pawn.quaternion.copy(rot)});
    group.position.y=height*(reduced?1:1-Math.exp(-age*7));
    group.position.x=rows.length===2?(i===0?1.12:-1.12):[0,-2.25,2.25][i];
    group.add(pawn);pawn.visible=true;pawn.rotation.set(0,0,0);
    pawn.position.set(0,!reduced&&i===0&&age<1.4?.27*Math.abs(Math.sin(age*Math.PI/.7)):0,0);
   }
   if(!restore.length)return false;
   renderer.render(scene,camera);return true;
  }finally{for(const reset of restore)reset()}
 }
 return {render,dispose(){cylinders.dispose();torus.dispose();velvet.dispose();columns.forEach(c=>c.accent.dispose())}};
}

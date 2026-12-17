// A shared deck for all crossings. Use the movement sampler for every tread.
export function constellation(T,scene,nodes,skyways,sample){
 const group=new T.Group(),dummy=new T.Object3D(),steps=[],paths=[],rails=[];
 const colors=['#f8bb79','#bf8aff','#77ebff','#ffce73','#ff8164','#90ecc3','#87bfff'];
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 for(const [id,{to}] of skyways){
  const a=nodes[id-1],b=nodes[to-1],color=colors[paths.length%colors.length];
  const point=t=>{const p=sample(a,b,t);return new T.Vector3(p.x,p.y,p.z)};
  const count=Math.ceil(point(0).distanceTo(point(1))/.86);
  const path={id,to,point,color};paths.push(path);
  // Arrowheads stay visible with reduced motion. The tip follows the true arc.
  const chevron=new T.Mesh(new T.ConeGeometry(.32,.64,4),new T.MeshBasicMaterial({color}));
  chevron.position.copy(point(.19));chevron.position.y+=.19;
  chevron.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),point(.21).sub(point(.19)).normalize());
  group.add(chevron);path.chevron=chevron;
  if(id===5||id===13){
   const gate=new T.Group(),alloy=new T.MeshStandardMaterial({color:'#e6a352',metalness:.6,roughness:.27});
   gate.position.copy(point(.5));gate.lookAt(point(.51));group.add(gate);
   const hoop=new T.Mesh(new T.TorusGeometry(1.7,.085,6,36),alloy);
   hoop.position.y=1.24;gate.add(hoop);
   const rim=new T.Mesh(new T.TorusGeometry(1.52,.033,5,36),new T.MeshBasicMaterial({color}));
   rim.position.y=1.24;gate.add(rim);
   const jewel=new T.Mesh(new T.OctahedronGeometry(.32),alloy);
   jewel.position.y=2.97;jewel.scale.y=1.65;gate.add(jewel);
  }
  for(let i=2;i<count-1;i++){
   const t=i/count,p=point(t),next=point(t+.5/count),dir=next.clone().sub(p);
   dummy.position.copy(p);dummy.position.y-=.09;dummy.lookAt(next.x,next.y-.09,next.z);
   dummy.scale.set(i%5?1.02:1.26,.095,dir.length()*1.79);
   dummy.updateMatrix();steps.push([dummy.matrix.clone(),color,id]);
   // Twin continuous tension cables trace the same elevated curve.
   for(const s of [-1,1]){
    const a=point(t-.5/count),b=next;
    const side=new T.Vector3(dir.z,0,-dir.x).normalize().multiplyScalar(.64*s);
    dummy.position.copy(a).lerp(b,.5).add(side);dummy.position.y+=.05;
    dummy.scale.set(.078,.095,a.distanceTo(b)+.02);dummy.updateMatrix();
    rails.push([dummy.matrix.clone(),i%5?color:'#fff4cc',id]);
   }
  }
 }
 const deck=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.3,metalness:.32,transparent:true,opacity:.45,depthWrite:false}),steps.length);
 steps.forEach(([m,c],i)=>{deck.setMatrixAt(i,m);deck.setColorAt(i,new T.Color(c))});
 const cables=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.4,metalness:.32,transparent:true,depthWrite:false}),rails.length);
 rails.forEach(([m,c],i)=>{cables.setMatrixAt(i,m);cables.setColorAt(i,new T.Color(c))});
 group.add(cables);
 const stars=new T.InstancedMesh(new T.OctahedronGeometry(.14),new T.MeshBasicMaterial(),paths.length);
 paths.forEach(({color},i)=>stars.setColorAt(i,new T.Color(color)));
 stars.frustumCulled=false;group.add(deck,stars);scene.add(group);
 let last=-Infinity,lastFocus=null;const neutral=new T.Color("#898391"),tint=new T.Color();
 function update(ms,state){
  const fork=state?.motion?.fork,choosing=fork&&!fork.chosen;
  const stop=state?.players?.find(p=>p.slot===state.activeSlot)?.node;
  const focus=skyways.has(fork?.node)?fork.node:skyways.has(stop)?stop:null;
  const focusChanged=lastFocus!==focus;
  if(focusChanged||last===-Infinity){
   lastFocus=focus;
   for(const [mesh,rows] of [[deck,steps],[cables,rails]]){
    rows.forEach(([m,c,id],i)=>{tint.set(c).lerp(neutral,id===focus?0:.78);mesh.setColorAt(i,tint)});
    mesh.instanceColor.needsUpdate=true;
   }
   for(const p of paths)p.chevron.material.color.set(p.id===focus?p.color:'#898391');
  }
  cables.material.opacity=choosing?.32:focus?.64:.34;
  deck.material.opacity=choosing?.18:focus?.38:.19;
  stars.visible=!choosing&&focus!==null;

  if(!focusChanged&&(ms-last<50||still&&last>=0))return;
  last=ms;
  paths.forEach(({point,id},i)=>{
   const t=.09+.82*(((still?0:ms)*.00019+i*.147)%1);
   dummy.position.copy(point(t));dummy.position.y+=.21;
   dummy.scale.setScalar(id===focus?1:0);dummy.scale.z*=2;dummy.lookAt(point(t+.02));dummy.updateMatrix();stars.setMatrixAt(i,dummy.matrix);
  });
  stars.instanceMatrix.needsUpdate=true;
 }
 return {update,dispose(){group.removeFromParent();group.traverse(m=>{if(m.isMesh){m.dispose?.();m.geometry.dispose();m.material.dispose()}})}};
}

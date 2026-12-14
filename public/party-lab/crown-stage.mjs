import {zone,colors} from './crown-ui.mjs';
export function raceStage(T,scene,nodes){
 const root=new T.Group(),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 scene.add(root);
 const gold='#ffd061',geos={box:new T.BoxGeometry(),gem:new T.OctahedronGeometry(.6),spire:new T.ConeGeometry(.6,1,7),disk:new T.CylinderGeometry(.5,.5,1,16),orb:new T.IcosahedronGeometry(.5,1),ring:new T.TorusGeometry(1,.052,6,32)};
 const batches=new Map(),dummy=new T.Object3D();
 function add(kind,color,x,y,z,w,h=w,d=w,rotation=0){
  dummy.position.set(x,y,z);dummy.rotation.set(0,rotation,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
  if(!batches.has(kind))batches.set(kind,[]);
  batches.get(kind).push([dummy.matrix.clone(),new T.Color(color)]);
 }
 for(const n of nodes){
  const k=zone(n.id),a=Math.atan2(n.x,n.z),x=n.x+Math.sin(a)*5,z=n.z+Math.cos(a)*5;
  const part=(type,c,u,y,v,w,h,d)=>add(type,c,x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a),w,h,d,a);
  part('disk',['#ebbf80','#6e498c','#d5f2ff','#a88465','#584158','#5e8975'][k],0,.15,0,5.6,.5,6);
  if(k===0){
   part('box','#874531',0,.71,0,2.9,.65,1.35);part('disk','#682f25',0,1.95,0,.13,3.2,.13);
   part('box',n.id%2?'#f8e4bc':'#bd4a61',.5,2.2,0,1.32,1.52,.1);part('box','#342542',.4,3.35,0,.8,.36,.09);
  }else if(k===1){
   part('disk','#693e53',0,1.5,0,.52,2.7,.52);
   for(let j=-1;j<2;j++){part('orb',j?'#9a4fba':'#ce8bfa',j*.79,j?2.62:3.58,0,2.35,2.2,2.1);part('disk','#fff1cb',j,.68,-1,.16,.6,.16);part('orb','#ff87c3',j,1,-1,.72,.48,.72)}
  }else if(k===2){
   for(let j=-1;j<=1;j++)part('gem',j?'#62c6f8':'#c6fbff',j,1.4+.5*!j,j*.4,1.45,j?3:5,1.6);
  }else if(k===3){
   part('disk','#ffe1b6',0,1.92,0,2,3.4,2);part('spire','#614693',0,4.52,0,2.25,2,2.25);part('orb',gold,0,5.6,0,.39);
   part('box',gold,0,2.3,-1,.5,1,.15);
  }else if(k===4){
   part('spire','#433047',0,1.7,0,4,3.7,4);part('disk','#ff713d',0,3,0,1.18,.3,1.18);
   for(let j=-1;j<=1;j++)part('box','#ff9829',j,.46,-1.4,.18,.1,2.9);
  }else{
   for(const j of [-1,1]){part('box','#99b39b',j,1.58,0,.62,2.48,.74);part('box',gold,j,2.7,0,.76,.18,.87)}
   part('box','#426355',0,3,0,3.4,.46,1);part('gem','#5df5dc',0,2.2,0,.72,1,.72);
  }
 }
 for(const n of [1,8,15,22,29,36,42]){
  const a=nodes[n-1],b=nodes[(n+3)%44];
  for(let i=1;i<17;i++)add('orb',gold,a.x+(b.x-a.x)*i/17,.53,a.z+(b.z-a.z)*i/17,.18);
 }
 for(const [kind,rows] of batches){
  const m=new T.InstancedMesh(geos[kind],new T.MeshStandardMaterial({roughness:.65}),rows.length);
  rows.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)});root.add(m);
 }
 function crown(){
  const group=new T.Group(),hat=new T.Group();root.add(group);group.add(hat);
  const metal=new T.MeshStandardMaterial({color:gold,metalness:.4,roughness:.23,emissive:'#a95000',emissiveIntensity:.55});
  function part(g,k,x,y,z,w,h,d,m=metal){const o=new T.Mesh(geos[k],m);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o}
  part(group,'ring',0,.49,0,1.52,1.52,1.52).rotation.x=Math.PI/2;
  part(hat,'disk',0,0,0,1.4,.43,1.4);
  for(let i=0;i<7;i++){const a=i*2*Math.PI/7,x=Math.sin(a)*.58,z=Math.cos(a)*.58;part(hat,'spire',x,.44,z,.53,.72,.53);part(hat,'orb',x,.82,z,.16,.16,.16)}
  part(hat,'gem',0,.05,.72,.42,.48,.2,new T.MeshBasicMaterial({color:'#f14c95'}));
  group.visible=false;return {group,hat};
 }
 const trail=new T.InstancedMesh(geos.ring,new T.MeshBasicMaterial({color:gold,transparent:true,opacity:.84,depthWrite:false}),12);
 trail.count=0;trail.frustumCulled=false;root.add(trail);
 const targets=[crown(),crown()];let state,finish=0;
 const podium=new T.Mesh(geos.disk,new T.MeshStandardMaterial({color:gold,roughness:.32}));
 podium.scale.set(3,1,3);podium.position.set(0,.74,21);podium.visible=false;root.add(podium);
 const halo=new T.Mesh(geos.ring,new T.MeshBasicMaterial({color:gold,transparent:true,opacity:.8}));
 halo.rotation.x=-Math.PI/2;halo.visible=false;root.add(halo);
 let seq=0,burst=0,slot=null;
 const chaosLight=new T.PointLight('#f579bc',0,65);chaosLight.position.set(0,13,0);root.add(chaosLight);
 const confetti=Array.from({length:110},(_,i)=>{const o=new T.Mesh(geos.box,new T.MeshBasicMaterial({color:colors[i%6]}));o.scale.set(.11,.19,.032);o.visible=false;root.add(o);return o});
 return {state(s){state=s;
  if(seq!==s.economy.serial){seq=s.economy.serial;burst=performance.now();slot=s.activeSlot;halo.material.color.set(s.economy.event.includes('Portal')?'#87faff':s.economy.used?'#e5a4ff':gold)}
  chaosLight.intensity=s.economy.chaos?470:0;
  targets.forEach(({group},i)=>{const n=nodes[s.economy.crowns[i]-1];group.visible=!!n;if(n){if(group.userData.id!==n.id)group.userData.born=performance.now();group.userData.id=n.id;group.position.set(n.x,0,n.z)}});
  if(s.phase==='finished'&&!finish)finish=performance.now();
 },update(t,network,camera,controls){
  if(!state)return;
  const m=state.motion;
  trail.count=0;
  if(m&&network){
   const step=(network.clock(t)-m.moveAt)/m.stepMs;
   for(let i=0;i<m.path.length&&i<=step;i++){
    const n=nodes[m.path[i]-1],size=still?1.15:1+.25*Math.min(1,step-i);
    dummy.position.set(n.x,.47,n.z);dummy.rotation.set(Math.PI/2,0,0);dummy.scale.setScalar(size);dummy.updateMatrix();
    trail.setMatrixAt(trail.count++,dummy.matrix);
   }
   trail.instanceMatrix.needsUpdate=true
  }
  targets.forEach(({hat,group})=>{if(!group.visible)return;hat.rotation.y=still?0:t*.0015;hat.position.y=2.65+(still?0:.21*Math.sin(t*.003));hat.scale.setScalar(still?1:Math.min(1,Math.max(.01,(t-group.userData.born)/650)))});
  const u=(t-burst)/1100;const pawn=slot!=null&&network?.getPawn(slot);
  halo.visible=!!pawn&&!still&&u>=0&&u<1&&!finish;
  if(halo.visible){halo.position.copy(pawn.position);halo.position.y+=.15+u*1.9;halo.scale.setScalar(.6+u);halo.material.opacity=1-u}
  if(!finish)return;
  podium.visible=true;
  const age=still?5:(t-finish)/1000;
  state.standings.forEach((q,i)=>{const pawn=network.getPawn(q.slot);if(!pawn)return;const x=i?Math.ceil(i/2)*(i%2?-1:1)*1.65:0;pawn.position.set(x,i?.55:1.25,i?19:21);if(!i){const {hat,group}=targets[0];group.position.set(x,.69,21);hat.position.y=2.22+Math.max(0,3-age);hat.scale.setScalar(.5);targets[1].group.visible=false}});
  if(age<8)confetti.forEach((o,i)=>{o.visible=true;o.position.set(Math.sin(i*13)*7,8-((i*.79+age*2)%8),20+Math.cos(i)*3);o.rotation.set(i+age,age*2,i)});else confetti.forEach(o=>o.visible=false);
  controls.target.set(0,2,20);camera.position.set(0,5,32);camera.lookAt(controls.target)
 },dispose(){root.removeFromParent();root.traverse(o=>{o.material?.dispose();o.dispose?.()});Object.values(geos).forEach(g=>g.dispose())}};
}

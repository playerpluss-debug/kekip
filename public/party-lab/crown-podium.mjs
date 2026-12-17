import {sculpt} from './crown-workshop.mjs';
function stageLights(T,scene){
 const light=new T.SpotLight('#ffddaa',85,18,.44,.75,1.7);
 light.position.set(-1,8,3);scene.add(light,light.target);
 const beam=new T.CylinderGeometry(.1,1.7,9,20,1,true);
 const glow=new T.MeshBasicMaterial({color:'#ffe0a3',blending:T.AdditiveBlending,transparent:true,opacity:.068,depthWrite:false});
 const cone=new T.Mesh(beam,glow);scene.add(cone);
 function follow(x,y,z,age){
  light.target.position.set(x,y,z);
  light.position.set(x+Math.sin(age*.9)*1.7,y+8,z+3);
  cone.position.copy(light.position).lerp(light.target.position,.5);
  cone.rotation.set(.36,0,-.2*Math.sin(age*.9));
 }
 return {follow,dispose(){beam.dispose();glow.dispose();light.dispose()}};
}
function salute(network,row,winner,age,reduced){
 const actor=network.getActor?.(row.slot);
 actor?.update({front:true,dt:0,mode:'idle',heading:0,gesture:reduced||(!winner&&row.rank>3)?null:{kind:winner?'cheer':'clap',age:(age+row.slot*.24)%(winner?1.8:2.4)},
 choreography:reduced?null:winner?{action:row.slot%2?'salute':null,force:.44*(1-Math.cos(age*4)),lift:(row.slot%2?.14:.24)*Math.max(0,Math.sin(age*5+row.slot))**2,lean:.09*Math.sin(age*5+row.slot),twist:.15*Math.sin(age*3+row.slot)}:{action:'sad',...(row.rank>3&&row.slot%2?{clip:'tease',progress:(age*.49+row.slot*.1)%1}:{}),force:row.rank>3?.75+.19*Math.sin(age*2+row.slot):0,pitch:row.slot%2?.18:.06,lean:.045*Math.sin(age*3+row.slot)}});
}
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
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,200),spot=stageLights(T,scene);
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
  const panel=globalThis.document?.querySelector('.kp-awards:not([hidden])')??globalThis.document?.querySelector('[data-phase=results]:not([hidden]) .reflex-info')??globalThis.document?.querySelector('[id$="-panel"][data-phase=results]:not([hidden])');
  const rect=renderer.domElement.getBoundingClientRect?.()??renderer.domElement,safe=panel?Math.max(.6,Math.min(1,(panel.getBoundingClientRect().top-rect.top-6)/rect.height)):1;
  const layout=podiumLayout(camera.aspect/safe,rows.length);
  layout.distance/=safe;camera.setViewOffset(rect.width,rect.height,0,rect.height*(1-safe)/2,rect.width,rect.height);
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
    if(i===0)spot.follow(group.position.x,group.position.y,group.position.z,reduced?0:age);
    salute(network,row,(row.rank??i+1)===1,age,reduced);const jump=!reduced&&i===0&&age<1.4?.27*Math.abs(Math.sin(age*Math.PI/.7)):0;
    pawn.position.set(0,jump,0);
   }
   if(!restore.length)return false;
   renderer.render(scene,camera);return true;
  }finally{for(const reset of restore)reset()}
 }
 return {render,dispose(){spot.dispose();cylinders.dispose();torus.dispose();velvet.dispose();floorMaterial.dispose();confettiGeometry.dispose();confettiMaterial.dispose();confetti.dispose();columns.forEach(c=>c.accent.dispose())}};
}


// Final match has its own scene; it does not move players on the game board.
export function finalPodiumLayout(rows,aspect){
 const count=Math.min(8,rows.length),cols=Math.min(count,aspect<.82?3:4),positions=[];
 if(!count)return {positions,halfWidth:1,depth:1,height:1};
 const groups=Math.ceil(count/cols);
 for(let i=0;i<count;i++){
  const row=Math.floor(i/cols),n=Math.min(cols,count-row*cols),col=i%cols;
  // Give the lead pair the centre. Offset successive rows so a winner's
  // crown doesn't obscure the face on the step behind it.
  const order=n===4?[1,2,0,3]:n===3?[1,0,2]:[0,1];
  const offset=groups===1?0:row%2?.5:-.5;
  positions.push({x:(order[col]-(n-1)/2)*2.18+offset,z:(groups-1)*1.3-row*2.6,y:(rows[i].rank===1?1.3:.7)+row*1.45});
 }
 return {positions,halfWidth:Math.max(...positions.map(p=>Math.abs(p.x)))+1.2,depth:Math.max(...positions.map(p=>Math.abs(p.z)))+1.1,height:Math.max(...positions.map(p=>p.y))+3.4};
}
export function createFinalPodium(T,reduced){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,200),spot=stageLights(T,scene);
 scene.background=new T.Color('#21152f');
 scene.add(new T.HemisphereLight('#fff1dc','#8c69b0',2.4));
 const key=new T.DirectionalLight('#ffdfaa',2.5);key.position.set(4,8,8);scene.add(key);
 const rim=new T.DirectionalLight('#c8adff',1.6);rim.position.set(-5,5,-5);scene.add(rim);
 const geos=[new T.CylinderGeometry(1,1.06,1,40),new T.TorusGeometry(1,.055,6,48),new T.ConeGeometry(.22,.48,8),new T.SphereGeometry(.095,10,8),new T.PlaneGeometry(.11,.18)];
 const [disk,ring,point,jewel,flake]=geos;
 const velvet=new T.MeshStandardMaterial({color:'#654581',roughness:.66}),gold=new T.MeshStandardMaterial({color:'#ffd378',metalness:.48,roughness:.28,emissive:'#b77525',emissiveIntensity:.24}),silver=new T.MeshStandardMaterial({color:'#c3b2db',metalness:.2,roughness:.42}),floorMat=new T.MeshStandardMaterial({color:'#39264e',roughness:.8}),particleMat=new T.MeshBasicMaterial({color:'#ffffff',side:T.DoubleSide});
 function part(parent,geometry,material,x,y,z,sx,sy,sz){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m}
 const floor=part(scene,disk,floorMat,0,-.13,0,8,.26,6.5);
 // Radiating fan of gold and amethyst behind the ceremony.
 const fan=new T.InstancedMesh(disk,metalBackdrop(),25);
 function metalBackdrop(){return new T.MeshStandardMaterial({color:'#ffffff',roughness:.48,metalness:.38})}
 const ray=new T.Object3D();
 for(let i=0;i<25;i++){
  const a=(i-12)*.092;
  ray.position.set(6*Math.sin(a),6*Math.cos(a)-2,-6);
  ray.rotation.z=-a;ray.scale.set(.19,9+(i%3)*.56,.16);ray.updateMatrix();
  fan.setMatrixAt(i,ray.matrix);fan.setColorAt(i,new T.Color(i%3?'#503362':'#bd8750'));
 }
 scene.add(fan);
 const cup=sculpt(T,({drum,hoop,cone,gem})=>{
  drum(0x332345,0,.065,0,.44,.13,.44);
  drum(0xffc059,0,.24,0,.14,.29,.14);
  cone(0xffc059,0,.54,0,.62,.49,.62,Math.PI);
  for(const x of [-.27,.27])hoop(0xffdf88,x,.61,0,.31,.34,.21);
  gem(0x66ffec,0,.64,.25,.16,.23,.12);
 });
 geos.push(cup);
 const cupInk=new T.MeshStandardMaterial({vertexColors:true,roughness:.33,metalness:.38});
 const platforms=Array.from({length:8},()=>{
  const group=new T.Group(),crown=new T.Group();crown.name='Final champion crown';scene.add(group);
  const base=part(group,disk,velvet,0,-.5,0,.96,1,.96);
  const trim=part(group,ring,gold,0,-.035,0,.94,.94,.94);trim.rotation.x=Math.PI/2;
  group.add(crown);const band=part(crown,ring,gold,0,0,0,.34,.34,.34);band.rotation.x=Math.PI/2;
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5,x=Math.cos(a)*.29,z=Math.sin(a)*.29;part(crown,point,gold,x,.15,z,.65,.8,.65);part(crown,jewel,gold,x,.35,z,.75,.75,.75);}
  const award=part(group,cup,cupInk,.62,.02,.49,.81,.81,.81);
  return {group,crown,base,trim,award};
 });
 const confetti=new T.InstancedMesh(flake,particleMat,64),dummy=new T.Object3D();
 for(let i=0;i<64;i++)confetti.setColorAt(i,new T.Color(['#ffdc91','#caa3f4','#f9f1dd'][i%3]));
 confetti.name='Final confetti';confetti.frustumCulled=false;scene.add(confetti);
 let id=null,start=0;
 function render(renderer,network,t,match){
  const rows=match?.ranking?.slice(0,8);if(!rows?.length)return false;
  if(id!==match.id){id=match.id;start=t;}
  const age=Math.max(0,(t-start)/1000),restore=[];
  const rect=renderer.domElement.getBoundingClientRect(),w=Math.max(1,rect.width),h=Math.max(1,rect.height),panel=document.getElementById('economy-panel');
  const p=panel&&!panel.hidden?panel.getBoundingClientRect():null,portrait=w/h<.85||w<=650;
  const safeW=!portrait&&p?Math.max(w*.48,Math.min(w,p.left-rect.left-12)):w;
  const safeH=portrait&&p?Math.max(h*.38,Math.min(h,p.top-rect.top-8)):h;
  const layout=finalPodiumLayout(rows,safeW/safeH),v=Math.tan(camera.fov*Math.PI/360),a=safeW/safeH;
  const d=Math.max(12,layout.halfWidth/(v*a)+layout.depth+2,layout.height/(2*v)+layout.depth+3)*(h/safeH);
  camera.aspect=w/h;camera.position.set(0,layout.height*.66+2,d+(reduced?0:1.6*Math.exp(-age*2)));
  camera.lookAt(0,layout.height*.48,0);camera.setViewOffset(w,h,(w-safeW)/2,(h-safeH)/2,w,h);camera.updateProjectionMatrix();
  floor.scale.set(Math.max(4,layout.halfWidth+1),.26,Math.max(4,layout.depth+1.6));
  confetti.visible=!reduced&&age<6;
  if(confetti.visible){for(let i=0;i<64;i++){const a=i*2.399963,u=(i*.093+age*.55)%1;dummy.position.set(Math.cos(a)*(layout.halfWidth+.8)*(.35+(i%5)*.13),layout.height+1-u*(layout.height+1),Math.sin(a)*(layout.depth+1));dummy.rotation.set(age*2+i,age*3,i*.4);dummy.scale.setScalar(1);dummy.updateMatrix();confetti.setMatrixAt(i,dummy.matrix)}confetti.instanceMatrix.needsUpdate=true}
  try{
   for(let i=0;i<platforms.length;i++){
    const {group,crown,base,trim,award}=platforms[i],row=rows[i],pawn=row&&network.getPawn(row.slot);
    group.visible=!!pawn;if(!pawn)continue;
    const p=layout.positions[i],winner=row.rank===1;
    award.visible=winner;award.rotation.y=reduced?0:.4*Math.sin(age*2);
    if(!i)spot.follow(p.x,p.y,p.z,reduced?0:age);
    group.position.set(p.x,p.y,p.z);base.position.y=-p.y/2;base.scale.y=p.y;trim.material=winner?gold:silver;
    const parent=pawn.parent,pos=pawn.position.clone(),rot=pawn.quaternion.clone(),visible=pawn.visible,label=pawn.userData.label,labelVisible=label?.visible;
    restore.push(()=>{group.remove(pawn);parent?.add(pawn);pawn.position.copy(pos);pawn.quaternion.copy(rot);pawn.visible=visible;if(label)label.visible=labelVisible});
    group.add(pawn);pawn.visible=true;pawn.position.set(0,0,0);pawn.rotation.set(0,0,0);if(label)label.visible=!winner;
    salute(network,row,winner,age,reduced);crown.visible=winner;const jump=reduced?0:.24*Math.max(0,Math.sin(age*5+row.slot))**2;
    crown.position.set(0,(label?.position.y??2.12)-.18+jump+(reduced?0:.46*Math.exp(-age*4)),0);crown.rotation.y=reduced?0:age*.65;
   }
   if(!restore.length)return false;renderer.render(scene,camera);return true;
  }finally{for(const reset of restore)reset()}
 }
 return {render,dispose(){spot.dispose();fan.dispose();fan.material.dispose();confetti.dispose();geos.forEach(g=>g.dispose());[cupInk,velvet,gold,silver,floorMat,particleMat].forEach(m=>m.dispose())}};
}

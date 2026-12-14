// All geometry is authored here. Hardware instancing keeps the scenery in a few draws.
export const palettes={
 reflex:['#180f2f','#ff795d','#ffe2ad'],color:['#172847','#75ead2','#ff96db'],
 length:['#16283a','#68cbff','#ffc879'],timing:['#251833','#f8c575','#fff2cf'],
 luck:['#391738','#fc789b','#ffdf7b'],glass:['#091637','#70deff','#ba95ff'],
 balance:['#261f45','#f5ac65','#fbdaba'],ice:['#102946','#8effdb','#d1eeff']
};
function batch(T,scene,geometry,rows,glow=false){
 const material=glow?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.59,metalness:.22});
 const mesh=new T.InstancedMesh(geometry,material,rows.length),o=new T.Object3D();
 rows.forEach(([c,x,y,z,w,h,d,rx=0,ry=0,rz=0],i)=>{
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(c));
 });
 scene.add(mesh);return mesh;
}
function sparks(T,scene,count,color){
 const p=new Float32Array(count*3),g=new T.BufferGeometry(),a=new T.BufferAttribute(p,3);
 g.setAttribute('position',a);const m=new T.PointsMaterial({color,size:.095,transparent:true,opacity:.76,depthWrite:false});
 const o=new T.Points(g,m);o.frustumCulled=false;scene.add(o);
 return fn=>{for(let i=0;i<count;i++)fn(i,a);a.needsUpdate=true};
}
export function kingdom(T,scene,nodes,scenery){
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const posts=[],lights=[],flags=[],dust=sparks(T,scene,65,'#ffded5');
 scene.background.set('#b69dd7');scene.fog.color.set('#c1addc');
 for(const [i,n] of nodes.entries()){
  const len=Math.hypot(n.x,n.z)||1,x=n.x+n.x/len*2.05,z=n.z+n.z/len*2.05;
  if(i%4===0){
   posts.push(['#594168',x,1.45,z,.055,2.65,.055]);
   lights.push(['#ffdb92',x,2.86,z,.14,.18,.14]);flags.push([x,z]);
  }
  // Fine brass studs define the route without obscuring individual tiles.
  lights.push(['#ffdfa4',n.x+.94*Math.sin(n.yaw),.38,n.z+.94*Math.cos(n.yaw),.075,.07,.075]);
 }
 batch(T,scene,new T.CylinderGeometry(1,1,1,8),posts);batch(T,scene,new T.OctahedronGeometry(),lights,true);
 const cloth=[],colors=[];
 for(const [i,[x,z]] of flags.entries())for(let j=0;j<7;j++){
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const f=(j+u)/7;cloth.push(x+f*1.04,2.67-v*.61-f*.05,z);
   colors.push(...new T.Color(j===6?'#ffd997':i%2?'#a85ad1':'#406eaa').toArray());
  }
 }
 const geo=new T.BufferGeometry(),attr=new T.Float32BufferAttribute(cloth,3);
 geo.setAttribute('position',attr);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
 const roofs=scenery.buildingRoots.filter((_,i)=>i%4===0).map(o=>new T.Box3().setFromObject(o)).filter(b=>!b.isEmpty());
 const smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:'#ffe6ef',transparent:true,opacity:.17,depthWrite:false}),roofs.length*4);
 smoke.frustumCulled=false;scene.add(smoke);const puff=new T.Object3D();
 let last=-Infinity;
 return ms=>{
  if(ms-last<50||(still&&last>=0))return;last=ms;
  const t=ms*.001;
  for(let i=0;i<attr.count;i++){const u=cloth[i*3]-flags[Math.floor(i/42)][0];attr.setZ(i,cloth[i*3+2]+.15*u*Math.sin(6*u-t*3+cloth[i*3+2]))}
  attr.needsUpdate=true;
  roofs.forEach((b,i)=>{for(let j=0;j<4;j++){
   const f=(t*.23+j*.25+i*.17)%1;puff.position.set((b.min.x+b.max.x)/2+f*f*1.6,b.max.y+f*2.6,(b.min.z+b.max.z)/2+.18*Math.sin(i+f*6));
   puff.scale.setScalar(.28*Math.sin(f*Math.PI));puff.updateMatrix();smoke.setMatrixAt(i*4+j,puff.matrix);
  }});smoke.instanceMatrix.needsUpdate=true;
  dust((i,a)=>{const p=scenery.treeSpots[i%scenery.treeSpots.length];if(p)a.setXYZ(i,p.x+Math.sin(i+t*.45),.45+((t*.4+i*.817)%2.6),p.z+.7*Math.cos(i+t))});
 };
}
export function decorate(T,scene,kind){
 const [bg,c,gold]=palettes[kind],rows=[],marks=[],rings=[];
 scene.background.set(bg);if(scene.fog)scene.fog.color.set(bg);
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const light=new T.PointLight(c,38,26,2);light.position.set(-5,6,-5);scene.add(light);
 const box=(...r)=>rows.push(r),gem=(...r)=>marks.push(r);
 if(kind==='glass'){
  // Suspended bridge, hanging lanterns at each row and a lit finish arch.
  for(let i=0;i<=8;i++)for(const sign of [-1,1]){
   const z=-i*2.65;box('#35436b',sign*5,-1,z,.14,5,.14);gem(i===8?gold:c,sign*5,1.58,z,.23,.48,.23);
   box(c,sign*5,.78,z,.52,.05,.52);
  }
  rings.push([gold,0,0,-23,5.2,5.2,5.2]);
 }else if(kind==='ice'){
  for(let i=0;i<44;i++){const a=i*2.4,r=12+(i%4)*1.5;gem(i%3?c:gold,r*Math.cos(a),-3,r*Math.sin(a),.9,2+i%5,.8,.1,a,.15)}
 }else if(kind==='balance'){
  for(let i=0;i<3;i++)rings.push([i===1?gold:c,0,-3-i*.8,0,9+i,9+i,9+i,Math.PI/2+i*.06]);
  for(let i=0;i<24;i++){const a=i*Math.PI/12;box(i%3?c:gold,10*Math.sin(a),-2.5,10*Math.cos(a),.28,.7,i%3?.7:1.4,0,a)}
 }else if(kind==='luck'){
  for(let i=0;i<24;i++){const a=i*Math.PI/12;gem(i%2?c:gold,10*Math.cos(a),-.5,10*Math.sin(a),.42,.85,.42,0,a)}
  rings.push([gold,0,-.4,0,10,10,10,Math.PI/2]);
 }else if(kind==='timing'){
  for(const x of [-8,8]){
   rings.push([gold,x,4,-8,2.8,2.8,2.8]);
   for(let i=0;i<12;i++){const a=i*Math.PI/6;box(c,x+2.45*Math.sin(a),4+2.45*Math.cos(a),-8,.09,i%3?.31:.58,.14,0,0,-a)}
   box(gold,x,4.85,-8,.12,1.7,.13);box(gold,x+.49,4.3,-8,.12,1.18,.13,0,0,-1);
  }
 }else if(kind==='length'){
  for(const s of [-1,1])for(let i=0;i<30;i++){
   box(i%5?c:gold,s*9,.15+i*.23,-6,i%5?.45:1.1,.07,.14);if(i%5===0)gem(gold,s*9.86,.15+i*.23,-6,.12,.12,.12);
  }
 }else if(kind==='color'){
  for(let i=0;i<15;i++)box(['#4980b9','#8767b6','#c06897','#409593'][i%4],(i-7)*1.6,1,-10,1.45,4+Math.cos(i)*2,.45,0,.1,.07);
 }else{
  for(let i=0;i<17;i++){const x=(i-8)*1.3;box('#543459',x,1.2,-9,.77,4,.8);gem(gold,x,3.7,-9,.22,.42,.22)}
  for(const x of [-9,9])rings.push([c,x,3,-6,2.3,2.3,2.3]);
 }
 // Separate silhouettes and motion rhythms for each hall.
 const tempo={reflex:2.6,color:1.1,length:.75,timing:Math.PI,luck:1.9,glass:.65,balance:1.35,ice:1.65}[kind];
 const systems=[];
 if(rows.length)systems.push(batch(T,scene,new T.BoxGeometry(),rows));
 if(marks.length)systems.push(batch(T,scene,new T.OctahedronGeometry(),marks,true));
 if(rings.length)systems.push(batch(T,scene,new T.TorusGeometry(1,.019,6,64),rings,true));
 const particles=sparks(T,scene,48,gold);let last=-Infinity;
 return function animate(ms){
  if(ms-last<50||(still&&last>=0))return;last=ms;
  const t=ms*.001;light.intensity=35+5*Math.sin(t*tempo);
  light.position.x=-5+2*Math.sin(t*tempo*.45);
  if(kind==='balance')systems.at(-1).rotation.y=t*.22;
  if(kind==='ice')systems[0].rotation.y=t*.028;
  if(kind==='luck')systems[0].position.y=.16*Math.sin(t*tempo);
  if(kind==='length')systems[1].position.y=.11*Math.sin(t*tempo);
  if(kind==='reflex')systems[1].position.y=.15*Math.sin(t*tempo);
  if(kind==='color')systems[0].position.y=.22*Math.sin(t*tempo);
  if(kind==='glass')systems[1].position.y=.12*Math.sin(t*tempo);
  if(kind==='timing')systems[1].scale.setScalar(1+.012*Math.cos(t*tempo));
  particles((i,a)=>{const angle=i*2.4+t*.08,r=10+i%5,f=(i*.317+t*.12)%1;
   a.setXYZ(i,r*Math.sin(angle),kind==='ice'?6-f*8:f*6-2,kind==='glass'?2-i*.55:r*Math.cos(angle))});
 };
}

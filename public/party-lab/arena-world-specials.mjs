// Visual-only scenery for special stops. Placement does not grant rewards or change rules.
export function planSpecialStops(nodes,routePoint,landmarks=[],relief=[]){
 const route=Array.from({length:720},(_,i)=>routePoint(i/720)),out=[];
 const plots=nodes.filter(n=>n.plot);
 for(const n of nodes.filter(n=>!n.plot&&n.type!=='start')){
  const r=.83;let best=null;
  for(const side of [-1,1])for(const offset of [3.35,3.8,4.25,4.7,5.2,5.7,6.2])for(const along of [0,.55,-.55,1.1,-1.1,1.65,-1.65,2.2,-2.2]){
   const x=n.x+side*Math.cos(n.yaw)*offset+Math.sin(n.yaw)*along,z=n.z-side*Math.sin(n.yaw)*offset+Math.cos(n.yaw)*along;
   if((x/(37.4-r))**2+(z/(29.6-r))**2>1||Math.hypot(x/12.2,(z-2)/9.3)<1+r/9||Math.abs(x)<6.4+r&&Math.abs(z+12.1)<4.9+r||Math.abs(z-2)<1.5+r&&Math.abs(x)<13.2+r)continue;
   if(route.some(p=>Math.hypot(x-p.x,z-p.z)<1.84+r))continue;
   if(plots.some(p=>{const dx=x-p.plot.x,dz=z-p.plot.z,a=p.yaw-Math.PI/2,u=dx*Math.cos(a)-dz*Math.sin(a),v=dx*Math.sin(a)+dz*Math.cos(a);return Math.hypot(Math.max(0,Math.abs(u)-p.plot.width/2),Math.max(0,Math.abs(v)-p.plot.depth/2))<r+.18;}))continue;
   if(landmarks.some(p=>Math.hypot(x-p.x,z-p.z)<r+1.7)||relief.some(p=>Math.hypot(x-p.x,z-p.z)<r+p.radius+.15)||out.some(p=>Math.hypot(x-p.x,z-p.z)<r+p.radius+.24))continue;
   const score=offset+Math.abs(along)*1.4+(side===-1?.15:0);
   if(!best||score<best.score)best={id:n.id,type:n.type,x,z,radius:r,yaw:Math.atan2(n.x-x,n.z-z),score};
  }
  if(best)out.push(best);
 }
 return out;
}
export function addSpecialStops(T,{scene,nodes,routePoint,landmarks,relief}){
 const spots=planSpecialStops(nodes,routePoint,landmarks,relief),root=new T.Group();root.name='Special stop scenery';scene.add(root);
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,16),ball=new T.IcosahedronGeometry(1,1),gem=new T.OctahedronGeometry(1),arch=new T.TorusGeometry(.45,.075,8,24,Math.PI),ring=new T.TorusGeometry(.36,.055,8,24),mats=new Map(),animated=[];
 function mat(color,e=0){const k=color+':'+e;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,roughness:.64,emissive:e?color:0,emissiveIntensity:e}));return mats.get(k)}
 function add(p,g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,e=0){const o=new T.Mesh(g,mat(c,e));o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;p.add(o);return o;}
 const B=(p,c,x,y,z,w,h,d)=>add(p,box,c,x,y,z,w,h,d),C=(p,c,x,y,z,r,h)=>add(p,cyl,c,x,y,z,r,h,r);
 const gold='#dfb670',stone='#baa4ca',purple='#8556b4',wood='#79536b',cream='#f0ddc1',blue='#62bbdf';
 for(const s of spots){const n=nodes[s.id-1],p=new T.Group();p.name=n.name+' · decorative';p.position.set(s.x,.08,s.z);p.rotation.y=s.yaw;root.add(p);C(p,stone,0,.07,0,.78,.14);C(p,'#776484',0,.16,0,.69,.09);
 if(s.type==='treasure'){
  B(p,wood,0,.43,0,.94,.45,.64);B(p,purple,0,.76,0,.97,.24,.66);
  for(const x of [-.32,.32]){B(p,gold,x,.45,.335,.08,.49,.05);B(p,gold,x,.78,0,.08,.25,.69);}B(p,gold,0,.62,.36,.19,.20,.08);add(p,gem,'#ffdf95',0,.73,.41,.06,.09,.05,0,0,0,.5);
 }else if(s.type==='shop'){
  B(p,wood,0,.49,0,1.12,.60,.55);B(p,gold,0,.82,0,1.22,.09,.68);
  for(const x of [-.48,.48])B(p,cream,x,1.12,-.23,.075,.72,.075);
  for(let j=0;j<6;j++)add(p,box,j%2?cream:purple,(j-2.5)*.20,1.51,0,.20,.10,.89,.12);
  for(let j=0;j<3;j++)add(p,ball,['#d698a9','#8ec7a6','#f0c96d'][j],(j-1)*.31,.95,.03,.12,.13,.12);
 }else if(s.type==='income'){
  C(p,cream,0,.29,0,.61,.15);C(p,blue,0,.39,0,.51,.055);C(p,stone,0,.62,0,.12,.48);C(p,gold,0,.86,0,.25,.09);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;const o=add(p,ball,'#a9e9ff',Math.cos(a)*.26,.75,Math.sin(a)*.26,.044,.085,.044,0,0,0,.35);animated.push({o,base:.75,phase:a,kind:'drop'});}
 }else if(s.type==='chance'||s.type==='bonus'){
  C(p,gold,0,.27,0,.46,.14);C(p,stone,0,.50,0,.26,.34);
  const o=add(p,gem,s.type==='bonus'?'#f4ca77':'#b291f1',0,1.10,0,.32,.45,.32,0,.4,0,.48);animated.push({o,base:1.10,phase:s.id,kind:'gem'});
  for(let i=0;i<4;i++){const a=i*Math.PI/2;add(p,gem,purple,Math.cos(a)*.48,.38,Math.sin(a)*.48,.095,.20,.095);}
 }else if(s.type==='portal'||s.type==='bridge'){
  for(const x of [-.46,.46]){B(p,cream,x,.55,0,.16,.74,.22);B(p,gold,x,.94,0,.23,.10,.26);}
  add(p,arch,s.type==='portal'?gold:stone,0,.96,0,1,1,1);
  if(s.type==='portal'){const o=add(p,ring,'#d3afff',0,.91,0,.77,1.25,1,0,0,0,.7);animated.push({o,base:.91,phase:s.id,kind:'portal'});}
  else B(p,blue,0,.23,0,.68,.10,.68);
 }else if(s.type==='rest'){
  B(p,wood,0,.51,0,1.02,.13,.43);B(p,wood,0,.73,-.19,1.02,.31,.11);
  for(const x of [-.36,.36])B(p,stone,x,.32,0,.12,.27,.38);
  for(const x of [-.54,.54])add(p,ball,'#c98adc',x,.31,.25,.16,.19,.16);
 }else if(s.type==='tax'){
  B(p,wood,0,.54,0,.75,.62,.12);B(p,gold,0,.88,0,.90,.12,.16);B(p,gold,0,.20,0,.17,.24,.18);
  add(p,gem,'#d88a93',0,.57,.09,.19,.24,.10,0,0,0,.18);
 }
 }
 return {spots,stats:{count:spots.length,ids:spots.map(p=>p.id),types:[...new Set(spots.map(p=>p.type))]},update(t){for(const {o,base,phase,kind} of animated){const a=t*.001+phase;if(kind==='drop')o.position.y=base+Math.sin(a*3)*.18;else if(kind==='gem'){o.rotation.y=a*.65;o.position.y=base+Math.sin(a*1.7)*.10;}else o.rotation.z=Math.sin(a)*.08;}}};
}

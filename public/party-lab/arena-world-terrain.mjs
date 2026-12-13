// Decorative terrain only: no elevation changes to game nodes or property lots.
export function terrainPlan(nodes,landmarks){
 const blocked=(x,z,r)=>nodes.some(n=>Math.hypot(x-n.x,z-n.z)<r+2.15||(n.plot&&Math.hypot(x-n.plot.x,z-n.plot.z)<r+2.65));
 const land=(x,z,r)=>(x/(38-r))**2+(z/(30-r))**2<.98&&Math.hypot(x/1.25,(z-2)/.96)>11+r;
 const beds=[],hills=[];
 const can=(x,z,r)=>land(x,z,r)&&!blocked(x,z,r)&&landmarks.every(p=>Math.hypot(x-p.x,z-p.z)>r+1.8)&&!(Math.abs(x)<7+r&&Math.abs(z+12.1)<4+r)&&!(Math.abs(z-2)<1.8+r&&Math.abs(x)<14+r);
 const groups=['lavanta','gul','kristal','orman','safak','kraliyet','yildiz','ay'];
 for(const id of groups){const anchor=landmarks.find(p=>p.group===id);if(!anchor)continue;const garden=id==='lavanta'||id==='gul'||id==='kraliyet'||id==='yildiz';let found=0;
 for(let i=0;i<130&&found<(garden?3:id==='kristal'?2:1);i++){
  const a=i*2.399963,r=2.9+Math.sqrt(i)*.47,x=anchor.x+Math.cos(a)*r,z=anchor.z+Math.sin(a)*r,rad=garden?.85:id==='kristal'?1.8:1.25;
  if(!can(x,z,rad)||[...beds,...hills].some(p=>Math.hypot(x-p.x,z-p.z)<p.radius+rad+.3))continue;
  (garden?beds:hills).push({group:id,x,z,radius:rad,yaw:Math.atan2(anchor.x-x,anchor.z-z)});found++;
 }}
 return {beds,hills};
}
export function addKingdomTerrain(T,{scene,nodes,landmarks}){
 const plan=terrainPlan(nodes,landmarks),root=new T.Group();root.name='Terrain and gardens 04';scene.add(root);
 const rock=new T.IcosahedronGeometry(1,0),leaf=new T.IcosahedronGeometry(1,1),cube=new T.BoxGeometry(1,1,1),gem=new T.OctahedronGeometry(1,0),cone=new T.ConeGeometry(1,1,9),cyl=new T.CylinderGeometry(1,1,1,12),materials=new Map(),batches=new Map();let seed=483;
 const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const material=(color,emissive=0)=>{const k=color+':'+emissive;if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color,roughness:.86,emissive:emissive?color:0,emissiveIntensity:emissive}));return materials.get(k)};
 function add(geo,color,x,y,z,w,h,d,yaw=0,tilt=0,em=0){const mat=material(color,em),key=geo.uuid+mat.uuid;if(!batches.has(key))batches.set(key,{geo,mat,rows:[]});batches.get(key).rows.push([x,y,z,w,h,d,yaw,tilt]);}
 const flowerColors={lavanta:['#8552b9','#bb80dc','#d5a2eb'],gul:['#c86e97','#e796b6','#f8c1d2'],kraliyet:['#cba0d8','#e8c187','#f3e1b4'],yildiz:['#8965c5','#aeb3ed','#dab8f0']};
 for(const b of plan.beds){const {x,z,yaw,group}=b;add(cyl,'#9d8ca5',x,.05,z,.87,.19,.87);add(cyl,'#657c52',x,.17,z,.79,.11,.79);
 for(let i=0;i<19;i++){const a=i*2.39996,r=.69*Math.sqrt((i+.4)/19),X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;add(leaf,'#658853',X,.25,Z,.13,.10,.16,a);
 const h=group==='lavanta'?.30+rng()*.15:.22+rng()*.08;add(cube,'#526d4b',X,.25+h*.35,Z,.035,h,.035);
 for(let j=0;j<(group==='lavanta'?3:1);j++)add(leaf,flowerColors[group][(i+j)%3],X,.27+h*.66+j*.085,Z,.075-j*.012,.11,.075-j*.012,yaw);}
 }
 for(const b of plan.hills){const {x,z,radius:r,group}=b;const crystal=group==='kristal',forest=group==='orman';add(rock,crystal?'#777390':'#779263',x,.30,z,r,.68,r*.90);
 for(let i=0;i<5;i++){const a=i*2.39996,rr=r*.43,h=(crystal?1.6:.64)+rng()*(crystal?2.5:.50),X=x+Math.cos(a)*rr,Z=z+Math.sin(a)*rr;add(rock,crystal?['#716d86','#89809b','#a49ab3'][i%3]:'#859e72',X,h*.36,Z,r*.49,h*.63,r*.47,a);
 if(crystal){add(rock,'#e0e6f4',X,h*.90,Z,r*.26,h*.19,r*.25,a);add(gem,['#b8a6fa','#87c9f1','#d6c3ff'][i%3],X+.24,h*.47,Z+.38,.21,h*.34,.23,a,.18,.22);}
 else if(forest){add(cone,'#416e5d',X,h+.35,Z,.48,.95,.48,a);add(cone,'#60846b',X,h+.77,Z,.32,.7,.32,a);}
 }}
 // Shoreline stones follow the lake outline without entering the board road.
 for(let i=0;i<70;i++){const a=2*Math.PI*i/70;if(Math.abs(Math.sin(a))<.14)continue;const x=12.25*Math.cos(a),z=2+9.25*Math.sin(a);if(nodes.some(n=>Math.hypot(x-n.x,z-n.z)<2.4)||Math.abs(x)<5.5&&z<-6.4)continue;add(rock,['#9385a1','#a59ab0','#c2b0be'][i%3],x,-.04,z,.24+rng()*.23,.20+rng()*.19,.26+rng()*.22,a);}
 const d=new T.Object3D();for(const b of batches.values()){const mesh=new T.InstancedMesh(b.geo,b.mat,b.rows.length);b.rows.forEach(([x,y,z,w,h,l,yaw,tilt],i)=>{d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(0,yaw,tilt);d.updateMatrix();mesh.setMatrixAt(i,d.matrix)});mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);}
 return {...plan,stats:{gardens:plan.beds.length,hills:plan.hills.length,crystalHills:plan.hills.filter(p=>p.group==='kristal').length,batches:batches.size}};
}

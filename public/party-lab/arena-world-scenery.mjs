import {addKingdomTerrain} from './arena-world-terrain.mjs?v=1';
import {addSpecialStops} from './arena-world-specials.mjs?v=1';
// Enchanted Kingdom environment pass 04. Only visual objects; route/economy stay independent.
export function addKingdomScenery(T,{scene,nodes,districts,lake,architecture,routePoint,crownMode=false}){
 const group=new T.Group();group.name='Kingdom environment 04';scene.add(group);
 const material=new Map();const m=(c,e=0)=>{const k=c+':'+e;if(!material.has(k))material.set(k,new T.MeshStandardMaterial({color:c,roughness:.82,emissive:e?c:0,emissiveIntensity:e}));return material.get(k)};
 const cube=new T.BoxGeometry(1,1,1),rock=new T.IcosahedronGeometry(1,0),leaf=new T.IcosahedronGeometry(1,1),cyl=new T.CylinderGeometry(1,1,1,12),cone=new T.ConeGeometry(1,1,12),crystal=new T.OctahedronGeometry(1,0);
 const batches=new Map(),dummy=new T.Object3D();let seed=19072;
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 function put(g,color,x,y,z,w,h,d,ry=0,rz=0,em=0){const a=m(color,em),key=g.uuid+a.uuid;let b=batches.get(key);if(!b)batches.set(key,b={g,a,rows:[]});b.rows.push([x,y,z,w,h,d,ry,rz]);}
 const B=(c,x,y,z,w,h,d,ry=0)=>put(cube,c,x,y,z,w,h,d,ry);
 const C=(c,x,y,z,r,h)=>put(cyl,c,x,y,z,r,h,r);
 const K=(c,x,y,z,w,h,d,ry=0)=>put(cone,c,x,y,z,w,h,d,ry);
 const L=(c,x,y,z,w,h,d,ry=0)=>put(leaf,c,x,y,z,w,h,d,ry);
 const clear=(x,z,r)=>nodes.every(n=>Math.hypot(x-n.x,z-n.z)>r+2.2&&(!n.plot||Math.hypot(x-n.plot.x,z-n.plot.z)>r+2.6))&&Math.hypot(x/1.15,(z-2)/.86)>13+r&&!(Math.abs(x)<7+r&&Math.abs(z+12.1)<5+r)&&!(Math.abs(z-2)<2.8+r&&Math.abs(x)<14);
 const inIsland=(x,z,r=0)=>(x/(38-r))**2+(z/(30-r))**2<.98;
 // Layered cliff skirt. No objects on the walkable top of the board.
 for(let i=0;i<112;i++){const a=2*Math.PI*i/112,r=1+.017*Math.sin(7*a);const x=38.5*r*Math.cos(a),z=30.5*r*Math.sin(a);const h=3.6+rand()*2.6;put(rock,['#574962','#73617f','#8b7898'][i%3],x,-3.0,z,1.15+rand()*.8,h*.65,.95+rand()*.7,a,rand()*.18);}
 // Waterfalls over the edge: moving translucent ribbons and foam, separate from walkable routes.
 const falls=[],waterMat=new T.MeshStandardMaterial({color:'#78c7e7',emissive:'#287bac',emissiveIntensity:.4,roughness:.26,transparent:true,opacity:.83,side:T.DoubleSide,depthWrite:false});
 for(const a of [.40,2.6,4.5]){const x=38.1*Math.cos(a),z=30.2*Math.sin(a),g=new T.Group();g.position.set(x,-2.65,z);g.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));group.add(g);const sheet=new T.Mesh(new T.PlaneGeometry(2.7,5.3,8,12),waterMat);sheet.position.z=.55;g.add(sheet);for(let j=0;j<8;j++){const streak=new T.Mesh(new T.PlaneGeometry(.065+rand()*.09,1.3),new T.MeshBasicMaterial({color:'#e2f8ff',transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide}));streak.position.set(-1.15+j*.32,rand()*2-1,.59);g.add(streak);falls.push({streak,phase:rand()});}for(let j=0;j<7;j++)L('#cce8f3',x+(rand()-.5)*2.5,-5.38,z+(rand()-.5)*1.4,.28,.10,.35);}
 // Animated water shader: waves and moving highlights in world coordinates.
 lake.material.onBeforeCompile=shader=>{
  shader.uniforms.kingdomTime={value:0};lake.userData.waterTime=shader.uniforms.kingdomTime;
  shader.vertexShader='varying vec3 kingdomWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nkingdomWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
  shader.fragmentShader='uniform float kingdomTime; varying vec3 kingdomWorld;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 wp=kingdomWorld.xz; float w=sin(wp.x*1.7+wp.y*.9+kingdomTime*.65+sin(wp.y*.55)*1.2)+sin(wp.y*2.1-wp.x*.65-kingdomTime*.48);
   float bands=sin(wp.y*6.7+sin(wp.x*.85+kingdomTime*.4)*2.4+kingdomTime*.9); float sparkle=pow(max(0.0,bands),9.0)*smoothstep(.18,.85,sin(wp.x*1.1+wp.y*.23+kingdomTime*.23));
   diffuseColor.rgb=mix(diffuseColor.rgb*.82,diffuseColor.rgb*1.28,clamp(w*.19+.5,0.0,1.0))+vec3(.10,.19,.25)*sparkle;`);
 };lake.material.needsUpdate=true;
 if(crownMode){
  // Retain the island cliff skirt and water; the Crown world owns the land scenery.
  for(const b of batches.values()){const o=new T.InstancedMesh(b.g,b.a,b.rows.length);b.rows.forEach(([x,y,z,w,h,d,ry,rz],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,ry,rz);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)});o.receiveShadow=true;group.add(o);}
  return {landmarks:[],treeSpots:[],relief:[],buildingRoots:[],stats:{mode:'crown-shore',waterfalls:3,batches:batches.size},update(t){const seconds=t*.001;if(lake.userData.waterTime)lake.userData.waterTime.value=seconds;for(const f of falls)f.streak.position.y=2.55-5.1*((seconds*.65+f.phase)%1);}};
 }
 // Start gateway. Pillars flank the tile but the central corridor stays open.
 const start=nodes[0],dx=Math.sin(start.yaw),dz=Math.cos(start.yaw),nx=-dz,nz=dx;
 const gate=new T.Group();gate.name='Kraliyet Kapısı';gate.position.set(start.x,.2,start.z);gate.rotation.y=start.yaw;group.add(gate);
 function local(g,c,x,y,z,w,h,d){const o=new T.Mesh(g,m(c));o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;gate.add(o);return o;}
 for(const side of [-1,1]){const x=side*2.04;local(cube,'#bfa9c9',x,.2,0,.72,.4,.8);local(cyl,'#aa8ac1',x,1.65,0,.26,2.9,.26);local(cyl,'#e6c17e',x,3.13,0,.40,.22,.40);local(cone,'#7143a3',x,3.6,0,.53,.8,.53);}
 const arch=new T.Mesh(new T.TorusGeometry(2.04,.18,10,40,Math.PI),m('#dfbd83'));arch.position.set(0,2.7,0);gate.add(arch);local(cube,'#6e429a',0,4.37,0,.68,.64,.26);local(leaf,'#f2d098',0,4.39,.19,.21,.25,.08);
 // Sculpted pine and flowering trees. Region colours vary rather than using one generic tree.
 const treeSpots=[];
 function tree(x,z,scale,pine,palette){const h=scale*(2.65+rand()*.95);C('#6c4e58',x,h*.33,z,.105*scale,h*.66);if(pine){for(let j=0;j<3;j++)K(['#345e55','#43745d','#527f67'][j],x,h*(.42+j*.24),z,scale*(.90-j*.19),h*.65,scale*(.90-j*.19));}else{for(let j=0;j<5;j++){const a=j*2.399;L(palette[j%palette.length],x+Math.cos(a)*scale*.43,h*(.72+rand()*.18),z+Math.sin(a)*scale*.43,scale*.79,scale*.70,scale*.79,a);}}}
 // Eight district landmarks placed on free inner land. Property lots stay empty.
 const landmarks=[],buildingRoots=[];
 const rotors=[];
 for(const d of districts){const ns=nodes.filter(n=>n.group===d.id);const mid=ns[1];const inward={x:mid.x*.77,z:mid.z*.77};let place=null;for(let i=0;i<60;i++){const a=i*2.399,r=Math.sqrt(i)*.66,x=inward.x+Math.cos(a)*r,z=inward.z+Math.sin(a)*r;if(clear(x,z,1.6)&&inIsland(x,z,2)&&treeSpots.every(p=>Math.hypot(x-p.x,z-p.z)>2.1)&&landmarks.every(p=>Math.hypot(x-p.x,z-p.z)>3.6)){place={x,z};break;}}if(!place)continue;const {x,z}=place;landmarks.push({x,z,group:d.id});const yaw=Math.atan2(mid.x-x,mid.z-z);
 const model=architecture.landmark(d.id);model.root.position.set(x,.13,z);model.root.rotation.y=yaw;group.add(model.root);buildingRoots.push(model.root);if(model.rotor)rotors.push(model.rotor);
 }
 const terrain=addKingdomTerrain(T,{scene:group,nodes,landmarks});
 const relief=[...terrain.beds,...terrain.hills];
 const specials=addSpecialStops(T,{scene:group,nodes,routePoint,landmarks,relief});
 relief.push(...specials.spots);
 const outsideRelief=(x,z,r)=>relief.every(p=>Math.hypot(x-p.x,z-p.z)>r+p.radius+.25);
 for(let i=0;i<2800&&treeSpots.length<90;i++){const x=(rand()-.5)*72,z=(rand()-.5)*56,s=.85+rand()*.60;if(!inIsland(x,z,1.7)||!clear(x,z,1.1)||!outsideRelief(x,z,1.2)||treeSpots.some(p=>Math.hypot(x-p.x,z-p.z)<2.25)||landmarks.some(p=>Math.hypot(x-p.x,z-p.z)<3.0))continue;const d=districts.find(d=>d.id===nodes.filter(n=>n.group).reduce((a,b)=>Math.hypot(b.x-x,b.z-z)<Math.hypot(a.x-x,a.z-z)?b:a).group);const pine=d.id==='orman'||d.id==='kristal'||rand()<.24;tree(x,z,s,pine,d.id==='gul'?['#e99ac1','#c97ca9','#f0b7cc']:d.id==='safak'?['#e3a45d','#c27d63','#f1c078']:['#9a47bd','#bb72e1','#ab57cf','#d7a3f0']);treeSpots.push({x,z});}
 // Flower beds and warm path lamps. Preserve all route tiles and plots.
 for(const n of nodes){const dx=Math.sin(n.yaw),dz=Math.cos(n.yaw),x=n.x+dz*2.2,z=n.z-dx*2.2;if(Math.hypot(x/1.15,(z-2)/.86)<13||Math.abs(x)<6.5&&Math.abs(z+12.1)<4.5||!outsideRelief(x,z,.6)||landmarks.some(p=>Math.hypot(x-p.x,z-p.z)<2.2)||treeSpots.some(p=>Math.hypot(x-p.x,z-p.z)<1.1))continue;for(let j=0;j<5;j++){const X=x+(rand()-.5)*.8,Z=z+(rand()-.5)*.8;L('#60865d',X,.09,Z,.19,.13,.19);L(['#b979d8','#dba7ed','#f0d1ef'][j%3],X,.24,Z,.12,.15,.12);}}
 for(const b of batches.values()){const o=new T.InstancedMesh(b.g,b.a,b.rows.length);b.rows.forEach(([x,y,z,w,h,d,ry,rz],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,ry,rz);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)});o.castShadow=true;o.receiveShadow=true;group.add(o);}
 return {landmarks,treeSpots,relief,buildingRoots,stats:{terrain:terrain.stats,specials:specials.stats,trees:treeSpots.length,landmarks:landmarks.map(l=>l.group),waterfalls:3,batches:batches.size},update(t){specials.update(t);const seconds=t*.001;for(const rotor of rotors)rotor.rotation.z=seconds*.42;if(lake.userData.waterTime)lake.userData.waterTime.value=seconds;for(const f of falls)f.streak.position.y=2.55-5.1*((seconds*.65+f.phase)%1);}};
}

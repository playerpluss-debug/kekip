import {headlands} from './crown-headlands.mjs?v=tide2';
import {marvel} from './crown-marvels.mjs';
// Crown-only landscape. Original procedural geometry; no external models.
// All stop IDs, route positions, and rules remain owned by arena-world-layout / server.
import {habitat} from './crown-habitat.mjs?v=perf2';
import {staticInstanceCuller} from './crown-instance-culling.mjs?v=perf2';
import {zone,zones} from './crown-ui.mjs?v=clearboard1';
import {routeAtDistance,routeLength,nodes as classicNodes} from './arena-world-layout.mjs?v=7';
import {crownRoadLanes} from './crown-routes.mjs?v=aurora2';
import {biomeSurfaceStyle,applyCrownTerrainSurface} from './crown-terrain-surface.mjs?v=1';
import {createRegionAtmosphere} from './crown-region-atmosphere.mjs?v=1';
const palettes=[['#d7b586','#6bb6b1','#f4deb0'],['#5a416e','#9766b0','#c7a4e0'],['#b4d5e4','#79a5c3','#e8f4fb'],['#b89a75','#cfb37c','#e7d9b5'],['#493840','#81524c','#b37c63'],['#6c8b76','#9aab8c','#c7c6a0']];
const keyNames=['pirate-harbor','enchanted-grove','glacier','royal-observatory','volcanic-crater','temple-ruins'];
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
function radial(p){const len=Math.hypot(p.x,p.z);const x=p.x/len,z=p.z/len;return {x,z,edge:.968/Math.hypot(x/38.6,z/30.6),len}}
// Gameplay shortcuts are straight chords between the authoritative stop positions.
const forks=[1,8,15,22,29,36,42];
function segmentDistance(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)}
export function crownGardenClear(x,z,r,nodes,samples){
 if(Math.hypot(x/1.15,(z-2)/.86)<13.15+r)return false;
 if(Math.abs(x)<6.75+r&&Math.abs(z+12.1)<5.2+r)return false;
 if(Math.abs(z-2)<2.5+r&&Math.abs(x)<14+r)return false;
 if(Math.abs(x)<8+r&&z>17-r)return false;
 if(samples.some(p=>Math.hypot(p.x-x,p.z-z)<r+2.6))return false;
 return nodes[0]?.crownBranch||forks.every(id=>segmentDistance(x,z,nodes[id-1],nodes[(id+3)%44])>=r+1.65);
}
export function planCrownLandscape(nodes){
 if(nodes.length!==44)throw Error('Expected the 44-stop Crown route');
 const sideSamples=nodes[0]?.crownBranch?crownRoadLanes().flatMap(l=>l.points):[];
 const samples=[...Array.from({length:352},(_,i)=>routeAtDistance(routeLength*i/352)),...sideSamples];
 const footprints=[],details=[];
 function reserve(k,r,preferred,kind=keyNames[k],list=footprints){
  const eligible=(nodes[0]?.crownBranch?classicNodes:nodes).filter(n=>zone(n.id)===k).sort((a,b)=>Math.abs(a.id-preferred)-Math.abs(b.id-preferred));
  for(const n of eligible){
   const p=radial(n);for(const fraction of [.56,.72,.42,.85]){
    const d=lerp(p.len+2.9,p.edge,fraction),x=p.x*d,z=p.z*d;
    if(d-p.len<2.9+r||p.edge-d<r+.15)continue;
    if(samples.some(s=>Math.hypot(s.x-x,s.z-z)<r+2.35))continue;
    if([...footprints,...details].some(s=>Math.hypot(s.x-x,s.z-z)<r+s.radius+.6))continue;
    // Keep the shared ceremony / start plaza uncluttered.
    if(Math.abs(x)<8+r&&z>18-r&&z<25+r)continue;
    const item={zone:k,node:n.id,x,z,radius:r,yaw:Math.atan2(p.x,p.z),kind};
    list.push(item);return item;
   }
  }
  return null;
 }
 const preferred=[5,12,19,27,34,40];
 for(let k=0;k<6;k++){
  // Footprint is chosen against the real continuous route, not just its stops.
  const item=reserve(k,2.15,preferred[k])||reserve(k,1.65,preferred[k])||reserve(k,1.2,preferred[k]);
  if(!item)throw Error('No safe landscape footprint for '+zones[k]);
 }
 // Secondary landmarks share the same reserved corridor and plaza checks.
 for(const [k,id,kind] of [[0,4,'harbor-market'],[0,6,'coastal-palms'],[1,10,'mushroom-garden'],[1,14,'forest-canopy'],[2,17,'frozen-pool'],[2,21,'snow-pines'],[3,25,'royal-fountain'],[3,28,'royal-pavilion'],[4,31,'lava-channel'],[4,34,'basalt-spires'],[5,39,'sun-altar'],[5,43,'overgrown-ruins']]){
  reserve(k,1.35,id,kind,details)||reserve(k,1.0,id,kind,details);
 }
 // Inner garden parcels replace the blank grass seen in the real board capture.
 const neighborhoods=[];
 if(nodes[0]?.crownBranch){
  const zonesByAngle=classicNodes;
  const available=[];
  for(let z=-27;z<=27;z+=1.45)for(let x=-35;x<=35;x+=1.45){
   if(Math.hypot(x/38,z/30)>.94||!crownGardenClear(x,z,1.48,nodes,samples))continue;
   const n=zonesByAngle.reduce((a,b)=>Math.hypot(x-a.x,z-a.z)<Math.hypot(x-b.x,z-b.z)?a:b);
   const margin=Math.min(...samples.map(p=>Math.hypot(p.x-x,p.z-z)))-2.6;
   available.push({x,z,node:n.id,zone:zone(n.id),yaw:Math.atan2(n.x-x,n.z-z),margin});
  }
  for(let pass=0;pass<3;pass++)for(let k=0;k<6;k++){
   const candidates=available.filter(p=>p.zone===k).sort((a,b)=>b.margin-a.margin||a.node-b.node||a.x-b.x);
   for(const radius of [1.9,1.6,1.35]){
    const p=candidates.find(p=>p.margin>=radius&&Math.hypot(p.x/38,p.z/30)<1-radius/29&&crownGardenClear(p.x,p.z,radius,nodes,samples)&&[...footprints,...details,...neighborhoods].every(q=>Math.hypot(p.x-q.x,p.z-q.z)>=radius+q.radius+.52));
    if(p){neighborhoods.push({...p,radius,kind:['harbor-house','forest-lodge','winter-chalet','royal-townhouse','forge','temple-keeper'][k],variant:pass});break}
   }
  }
 }
 const gardens=[];
 // Sample at several distances and alternate orientation, leaving all game corridors clear.
 for(const offset of (nodes[0]?.crownBranch?[6,9,4.8,11.4,13.2,3.9,7.5]:[6.0,9.0,4.8,11.4])){
  for(let i=0;i<nodes.length;i++){
   const n=nodes[(i*13)%nodes.length],p=radial(n),d=p.len-offset,x=p.x*d,z=p.z*d;
   const r=offset===4.8?1.05:1.32;
   if(d<4||!crownGardenClear(x,z,r,nodes,samples)||gardens.some(q=>Math.hypot(q.x-x,q.z-z)<r+q.radius+.32)||neighborhoods.some(q=>Math.hypot(q.x-x,q.z-z)<r+q.radius+.35))continue;
   gardens.push({x,z,radius:r,zone:zone(n.id),node:n.id});
  }
 }
 return {footprints,details,neighborhoods,gardens,samples};
}
export function crownReliefHeight(x,z,zoneIndex,samples,parcels,nextZone=zoneIndex,blend=0){
 const clamp=v=>Math.max(0,Math.min(1,v));
 const fade=(distance,start,width)=>{const t=clamp((distance-start)/width);return t*t*(3-2*t)};
 // All board infrastructure keeps its original height. The hill surface sinks
 // below the existing island slab in reserved areas, rather than lifting pawns.
 let clearance2=Infinity;
 for(const p of samples){const d2=(x-p.x)**2+(z-p.z)**2;if(d2<=3.55**2)return 0;clearance2=Math.min(clearance2,d2)}
 let mask=fade(Math.sqrt(clearance2),3.55,1.9);
 if(!mask)return 0;
 for(const p of parcels){mask=Math.min(mask,fade(Math.hypot(x-p.x,z-p.z)-p.radius,.65,1.65));if(!mask)return 0}
 // Existing lake, bridges, castle/terrace and ceremony plaza.
 mask=Math.min(mask,fade(Math.hypot(x/1.15,(z-2)/.86),13.35,2.0));
 const rect=(cx,cz,rx,rz)=>Math.hypot(Math.max(0,Math.abs(x-cx)-rx),Math.max(0,Math.abs(z-cz)-rz));
 mask=Math.min(mask,fade(rect(0,-12.1,7.4,5.5),.65,1.5),fade(rect(0,2,14,2.7),.65,1.5),fade(rect(0,24,8.5,7),.65,1.5));
 // Long irregular ridges and small saddles, with different regional amplitudes.
 const wave=.5+.5*Math.sin(x*.29+z*.13+1.3*Math.sin(z*.24));
 const detail=.5+.5*Math.cos(z*.38-x*.17+.7*Math.sin(x*.31));
 const profile=.24+.52*wave+.24*detail;
 const strengths=[1.4,2.45,3.5,1.25,3.0,2.05],a=strengths[zoneIndex]??1,b=strengths[nextZone]??a;
 const strength=a+(b-a)*clamp(blend);
 return mask*strength*profile;
}
export function createCrownWorld(T,scene,nodes,{still=false}={}){
 const plan=planCrownLandscape(nodes),root=new T.Group();root.name='Crown World / six landscapes';scene.add(root);
 const geos=new Set(),mats=new Set(),cache=new Map(),buildings=[],animated=[];
 function geometry(g){geos.add(g);return g}
 function material(c,extra={}){const key=JSON.stringify([c,extra]);if(!cache.has(key)){const m=new T.MeshStandardMaterial({color:c,roughness:.77,...extra});cache.set(key,m);mats.add(m)}return cache.get(key)}
 function mesh(g,m,parent,x=0,y=0,z=0,sx=1,sy=1,sz=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.receiveShadow=true;parent.add(o);return o}
 const cube=geometry(new T.BoxGeometry()),orb=geometry(new T.IcosahedronGeometry(1,1)),rock=geometry(new T.IcosahedronGeometry(1,0)),cyl=geometry(new T.CylinderGeometry(1,1,1,12)),cone=geometry(new T.ConeGeometry(1,1,12)),gem=geometry(new T.OctahedronGeometry(1)),ring=geometry(new T.TorusGeometry(1,.055,8,32));
 const box=(g,c,x,y,z,w,h,d)=>mesh(cube,material(c),g,x,y,z,w,h,d);
 const disc=(g,c,x,y,z,w,h,d=w)=>mesh(cyl,material(c),g,x,y,z,w,h,d);
 const crystal=(g,c,x,y,z,w,h,d)=>mesh(gem,material(c,{roughness:.32,metalness:.12}),g,x,y,z,w,h,d);
 const shade=palettes.map(p=>p.map(c=>new T.Color(c)));
 // One continuous outer landscape mesh: blended biome edges instead of 44 disks.
 const coast=[],pos=[],col=[],surface=[],idx=[],rings=nodes[0]?.crownBranch?9:5,N=352;
 const parcels=[...plan.footprints,...plan.details,...plan.neighborhoods,...plan.gardens];let outerMax=0;
 for(let i=0;i<=N;i++){
  const p=routeAtDistance(routeLength*(i%N)/N),r=radial(p),node=(i%N)/8;
  const k=zone(Math.floor(node)+1),prev=zone((Math.floor(node)+43)%44+1),next=zone((Math.floor(node)+1)%44+1);
  const f=node%1;
  const style=f<.5?biomeSurfaceStyle(k,prev,.5*(1-smooth(f*2))):biomeSurfaceStyle(k,next,.5*smooth((f-.5)*2));
  for(let j=0;j<rings;j++){
   const u=j/(rings-1),d=lerp(r.len+2.75,r.edge,u);
   const x=r.x*d,z=r.z*d;
   const terrainHeight=nodes[0]?.crownBranch?crownReliefHeight(x,z,k,plan.samples,parcels,next,k===next?0:smooth(f))*Math.sin(u*Math.PI):0;
   outerMax=Math.max(outerMax,terrainHeight);
   const y=.19+terrainHeight+Math.sin(u*Math.PI)*(.06+.055*Math.sin(i*.11)+.035*Math.cos(i*.27));
   pos.push(r.x*d,y,r.z*d);
   const tone=q=>shade[q][0].clone().lerp(shade[q][1],smooth(u)*.58);
   const c=tone(k);
   if(prev!==k&&f<.5)c.lerp(tone(prev),.5*(1-smooth(f*2)));
   if(next!==k&&f>.5)c.lerp(tone(next),.5*smooth((f-.5)*2));
   c.lerp(shade[k][2],Math.min(.25,terrainHeight*.09));c.multiplyScalar(.90+.09*Math.sin(i*.31+j*1.6));col.push(c.r,c.g,c.b);surface.push(...style);
   if(j===rings-1)coast.push({x,z,k,color:c});
   if(i<N&&j<rings-1){const a=i*rings+j,b=a+rings;idx.push(a,a+1,b,a+1,b+1,b)}
  }
 }
 const cliff=nodes[0]?.crownBranch?headlands(T,root,geometry,material,coast,animated):null;
 const terrain=geometry(new T.BufferGeometry());terrain.setAttribute('position',new T.Float32BufferAttribute(pos,3));terrain.setAttribute('color',new T.Float32BufferAttribute(col,3));terrain.setIndex(idx);terrain.computeVertexNormals();if(nodes[0]?.crownBranch)terrain.setAttribute('crownTerrainStyle',new T.Float32BufferAttribute(surface,4));
 const terrainMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide});if(nodes[0]?.crownBranch)applyCrownTerrainSurface(terrainMat);mats.add(terrainMat);const belt=mesh(terrain,terrainMat,root);belt.name='Continuous six-biome terrain';
 let interior,patchCount=0;
 let reliefStats={triangles:0,maximumHeight:0};

// Inner relief is a single static, vertex-coloured mesh. No new textures,
// shadows, physics colliders or per-frame work. The existing ground remains
// underneath; the relief blends into it at all protected boundaries.
 if(nodes[0]?.crownBranch){
  const parcels=[...plan.footprints,...plan.details,...plan.neighborhoods,...plan.gardens];
  const v=[],c=[],surface=[],tri=[],sectors=264,radialSteps=24;
  let maxRelief=0;
  for(let i=0;i<=sectors;i++){
   const at=(i%sectors)/sectors,p=routeAtDistance(routeLength*at),r=radial(p);
   const stop=at*44,base=Math.floor(stop),k=zone(base+1),next=zone((base+1)%44+1),f=stop-base;
   const blend=k===next?0:smooth(f),prev=zone((base+43)%44+1);
   const style=f<.5?biomeSurfaceStyle(k,prev,.5*(1-smooth(f*2))):biomeSurfaceStyle(k,next,.5*smooth((f-.5)*2));
   // Exact outward ray / enlarged lake ellipse intersection. This leaves
   // the water plane and its shoreline free of land triangles.
   const A=(r.x/13.1)**2+(r.z/10.2)**2,B=-4*r.z/(10.2**2),C=4/(10.2**2)-1;
   const inner=(-B+Math.sqrt(Math.max(0,B*B-4*A*C)))/(2*A)+.8,outer=Math.max(inner,r.len-2.7);
   for(let j=0;j<=radialSteps;j++){
    const u=j/radialSteps,d=lerp(inner,outer,u),x=r.x*d,z=r.z*d;
    const edge=smooth(Math.min(1,u*5))*smooth(Math.min(1,(1-u)*5));
    const h=crownReliefHeight(x,z,k,plan.samples,parcels,next,blend)*edge;
    maxRelief=Math.max(maxRelief,h);v.push(x,.025+h,z);
    const color=shade[k][0].clone().lerp(shade[next][0],blend).lerp(shade[k][1],.12+.18*Math.min(1,h));
    color.multiplyScalar(.87+.12*Math.sin(x*.33+z*.27)+.06*Math.cos(z*.7));c.push(color.r,color.g,color.b);surface.push(...style);
    if(i<sectors&&j<radialSteps){const a=i*(radialSteps+1)+j,b=a+radialSteps+1;tri.push(a,a+1,b,a+1,b+1,b)}
   }
  }
  const relief=geometry(new T.BufferGeometry());relief.setAttribute('position',new T.Float32BufferAttribute(v,3));relief.setAttribute('color',new T.Float32BufferAttribute(c,3));relief.setIndex(tri);relief.computeVertexNormals();relief.setAttribute('crownTerrainStyle',new T.Float32BufferAttribute(surface,4));
  interior=relief;
  const hills=mesh(relief,terrainMat,root);hills.name='Protected inner hills and valleys';
  reliefStats={triangles:tri.length/3,maximumHeight:Math.round(maxRelief*100)/100};
 }

 // Curved hull, full deck, rail and two cloth sails. Geometry is authored rather than a box boat.
 function harbor(g){
  const lagoon=disc(g,'#388c99',0,.105,0,2.08,.075,1.48);
  const tide={value:0},water=material('#3798a3',{roughness:.27,metalness:.12});
  water.onBeforeCompile=shader=>{
   shader.uniforms.crownTide=tide;
   shader.vertexShader='varying vec3 harborLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nharborLocal=position;');
   shader.fragmentShader='uniform float crownTide; varying vec3 harborLocal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float ripple=sin(harborLocal.x*18.+harborLocal.z*13.+crownTide*2.);
    float foam=pow(max(0.,sin(length(harborLocal.xz)*28.-crownTide*1.7)),9.);
    diffuseColor.rgb*=.93+.07*ripple;diffuseColor.rgb+=vec3(.055,.11,.10)*foam;`);
  };
  lagoon.material=water;animated.push(t=>{tide.value=t});
  const hullPos=[],hullIdx=[],steps=24,levels=4;
  for(let i=0;i<=steps;i++){const u=i/steps,z=(u-.5)*3.1,w=.70*Math.pow(Math.sin(Math.PI*u),.65)+.04;
   for(let j=0;j<levels;j++){const a=Math.PI+j*Math.PI/(levels-1);hullPos.push(Math.cos(a)*w,.37+Math.sin(a)*.37,z);if(i<steps&&j<levels-1){const q=i*levels+j;hullIdx.push(q,q+1,q+levels,q+1,q+levels+1,q+levels)}}}
  const hull=geometry(new T.BufferGeometry());hull.setAttribute('position',new T.Float32BufferAttribute(hullPos,3));hull.setIndex(hullIdx);hull.computeVertexNormals();mesh(hull,material('#794735',{side:T.DoubleSide}),g);
  const deck=new T.Shape();deck.moveTo(0,-1.55);deck.bezierCurveTo(.94,-.85,.94,.85,0,1.55);deck.bezierCurveTo(-.94,.85,-.94,-.85,0,-1.55);
  const deckGeo=geometry(new T.ShapeGeometry(deck,18));deckGeo.rotateX(-Math.PI/2);mesh(deckGeo,material('#c09260',{side:T.DoubleSide}),g,0,.38,0);
  // Continuous curved gunwales follow the hull instead of floating straight strips.
  for(const side of [-1,1]){
   const rail=[];for(let i=0;i<=18;i++){const u=i/18;rail.push(new T.Vector3(side*(.70*Math.pow(Math.sin(Math.PI*u),.65)+.04),.43,(u-.5)*3.1))}
   mesh(geometry(new T.TubeGeometry(new T.CatmullRomCurve3(rail),24,.045,6)),material('#e2ba7f'),g);
  }
  for(let i=0;i<9;i++)box(g,'#9b694c',0,.40,-1.18+i*.295,.98,.025,.026);
  const cabin=box(g,'#915c48',0,.58,1.06,.60,.40,.53);cabin.rotation.y=.03;
  box(g,'#d4b07a',0,.79,1.06,.69,.08,.65);box(g,'#f2d49b',0,.59,1.34,.22,.15,.025);
  const boat=new T.Group();g.add(boat);
  for(const [z,h,w] of [[-.38,2.55,1.6],[.77,1.85,1.18]]){
   disc(boat,'#754837',0,h/2+.38,z,.045,h);box(boat,'#d5a36b',0,h+.27,z,w+.15,.07,.07);
   const cloth=geometry(new T.PlaneGeometry(w,h*.60,12,8));const arr=cloth.attributes.position;const base=Float32Array.from(arr.array);const sail=mesh(cloth,material('#f0dfba',{side:T.DoubleSide}),boat,0,h*.67+.32,z);
   animated.push(t=>{for(let i=0;i<arr.count;i++){const x=base[i*3],y=base[i*3+1];arr.setZ(i,.24*(1-(2*x/w)**2)+.055*Math.sin(x*6+y*2+t*2))}arr.needsUpdate=true;cloth.computeVertexNormals()});
   box(boat,'#80465c',0,h*.67+.32,z+.07,.10,h*.60,.025);
  }
  for(let j=0;j<6;j++)box(g,'#a98259',-1.35,.17,-.88+j*.30,.76,.16,.27);
  for(const z of [-.95,.9])disc(g,'#654b40',-1.55,.22,z,.09,.44);
 }
 function grove(g){
  const trunk=geometry(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(.08,1,0),new T.Vector3(-.18,2.1,.10),new T.Vector3(.14,3.1,0)]),16,.20,8));
  mesh(trunk,material('#67425c'),g);
  const canopy=new T.Group();canopy.position.y=2.4;g.add(canopy);
  for(let i=0;i<7;i++){const a=i*2.399,r=i===0?0:.65;mesh(orb,material(['#9463bd','#b581cf','#744c9e'][i%3]),canopy,Math.cos(a)*r,.28+Math.sin(a*2)*.27,Math.sin(a)*r,1.05,.85,1.05)}
  for(let i=0;i<6;i++){const a=i*1.05,x=1.42*Math.sin(a),z=1.42*Math.cos(a);disc(g,'#d9bfd9',x,.22,z,.085,.42);mesh(orb,material('#e3a0d9',{emissive:'#a95db9',emissiveIntensity:.25}),g,x,.48,z,.24,.18,.24)}
  animated.push(t=>{canopy.rotation.z=.018*Math.sin(t*1.3);canopy.rotation.x=.015*Math.cos(t*1.5)})
 }
 function glacier(g){
  // Layered glacier with broken snow-covered ledges and distinct facets.
  mesh(rock,material('#7297b4'),g,0,.35,0,1.9,.61,1.5);
  mesh(rock,material('#c6e1ee'),g,-.17,.73,-.10,1.42,.35,1.14);
  mesh(rock,material('#e9f5fa'),g,.56,.38,.66,.71,.24,.59);
  for(const [x,z,h,w] of [[-.55,-.2,2.9,.58],[.55,.14,2.15,.52],[0,.7,1.35,.42],[-1,.65,.9,.36],[.9,-.65,1.25,.40]]){
   const o=crystal(g,h>2?'#c5f0f5':'#82bedf',x,h*.55,z,w,h*.66,w);o.rotation.z=x*.14;o.rotation.y=x*2;
  }
  for(let i=0;i<8;i++){const a=i*.78;mesh(orb,material('#eff5f6'),g,Math.cos(a)*1.44,.09,Math.sin(a)*1.3,.46,.12,.35)}
  // Thin ice seams follow the surface of the large crystal, not separate glowing cubes.
  const seam=material('#dff7ff',{emissive:'#94cce3',emissiveIntensity:.16});
  for(const [x,z,h] of [[-.55,-.2,2.9],[.55,.14,2.15]]){
   const p=[new T.Vector3(x-.22,h*.36,z+.31),new T.Vector3(x-.08,h*.62,z+.38),new T.Vector3(x+.11,h*.83,z+.17)];
   mesh(geometry(new T.TubeGeometry(new T.CatmullRomCurve3(p),12,.012,5)),seam,g);
  }
 }
 function royal(g){
  // Palace sentries flank the observatory, clear of the board corridor.
  for(const sign of [-1,1]){
   const guard=new T.Group();guard.position.set(sign*1.17,.29,1.12);g.add(guard);
   for(const x of [-.09,.09])box(guard,'#322443',x,.12,0,.13,.24,.16);
   disc(guard,'#623585',0,.38,0,.22,.36);
   disc(guard,'#eec16f',0,.32,0,.23,.05);
   const helm=new T.Group();guard.add(helm);helm.position.y=.71;
   mesh(orb,material('#ded7eb'),helm,0,0,0,.205,.225,.205);
   box(helm,'#322443',0,0,.17,.28,.08,.065);
   mesh(orb,material('#c55585'),helm,0,.24,-.03,.066,.14,.16);
   for(const x of [-.22,.22])mesh(orb,material('#ebbd63'),guard,x,.52,0,.092,.10,.115);
   animated.push(t=>helm.rotation.y=sign*.48*Math.sin(t*.92));
  }
  disc(g,'#a8959d',0,.12,0,1.65,.24);
  disc(g,'#e4d2ba',0,.28,0,1.42,.13);
  for(let i=0;i<6;i++){const a=i*Math.PI/3,x=1.1*Math.cos(a),z=1.1*Math.sin(a);disc(g,'#e8d7be',x,1.15,z,.13,1.7);disc(g,'#c6a16f',x,.35,z,.24,.16);disc(g,'#c6a16f',x,2.02,z,.24,.16)}
  disc(g,'#ddc19a',0,2.1,0,1.36,.20);
  // Thin fluted shaft strips and arch cornice give the dome a designed silhouette.
  for(let i=0;i<6;i++){const a=i*Math.PI/3,x=1.1*Math.cos(a),z=1.1*Math.sin(a);
   disc(g,'#b89364',x,.48,z,.155,.055);disc(g,'#b89364',x,1.86,z,.155,.055);
  }
  const cornice=mesh(ring,material('#e2bd82',{metalness:.24}),g,0,2.20,0,1.26,1.26,1.26);cornice.rotation.x=Math.PI/2;
  const dome=geometry(new T.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2));mesh(dome,material('#775392',{roughness:.42,metalness:.13}),g,0,2.2,0,1.25,1.0,1.25);
  crystal(g,'#f5d68a',0,3.29,0,.19,.27,.19);
  const hoop=mesh(ring,material('#dcb67a',{metalness:.35}),g,0,2.45,0,.72,.72,.72);animated.push(t=>{hoop.rotation.y=t*.42})
 }
 function volcano(g){
  const profile=[[0,0],[1.74,0],[1.86,.19],[1.32,.67],[1.08,1.02],[.75,1.72],[.53,2.25],[.38,2.13],[.32,1.84],[0,1.83]].map(([x,y])=>new T.Vector2(x,y));
  // Uneven eroded crater instead of an axially perfect cone.
  const geo=geometry(new T.LatheGeometry(profile,32)),vertices=geo.attributes.position;
  for(let i=0;i<vertices.count;i++){const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i),a=Math.atan2(z,x),r=1+.075*Math.sin(a*5)+.045*Math.cos(a*3+y*2);vertices.setXYZ(i,x*r,y+.065*Math.sin(a*7)*Math.min(1,y),z*r)}
  vertices.needsUpdate=true;geo.computeVertexNormals();mesh(geo,material('#5b4149'),g);
  for(const [x,z,s] of [[-1.06,.68,.50],[.86,-.76,.45],[-.82,-.85,.35]])mesh(rock,material('#76545a'),g,x,.20,z,s,s*.62,s*.75);
  const magma=disc(g,'#fa733a',0,1.87,0,.32,.05);magma.material=material('#f78645',{emissive:'#e74f20',emissiveIntensity:.8});
  const pts=[new T.Vector3(.45,1.81,.32),new T.Vector3(.7,1.22,.51),new T.Vector3(1.05,.68,.62),new T.Vector3(1.65,.12,.63)];
  const flow=mesh(geometry(new T.TubeGeometry(new T.CatmullRomCurve3(pts),18,.11,7)),magma.material,g);
  const puffs=[];for(let i=0;i<4;i++)puffs.push(mesh(orb,material('#8e7178',{transparent:true,opacity:.28,depthWrite:false}),g,0,2.2,0,.18,.23,.18));
  animated.push(t=>{flow.material.emissiveIntensity=.7+.24*Math.sin(t*2);for(let i=0;i<puffs.length;i++){const f=(t*.26+i*.25)%1;puffs[i].position.set(.5*f*f,2.25+f*1.5,.12*Math.sin(f*6+i));puffs[i].scale.setScalar(.12+f*.30)}})
 }
 function temple(g){
  for(let j=0;j<3;j++)box(g,['#8a9882','#b8b5a0','#9caa91'][j],0,.10+j*.16,0,3.5-j*.50,.20,2.5-j*.35);
  for(const side of [-1,1])for(const z of [-.62,.62]){
   const x=side*1.05;disc(g,'#aab6a0',x,1.25,z,.16,1.7);box(g,'#c4c2a7',x,.46,z,.46,.18,.46);box(g,'#c1c2aa',x,2.13,z,.43,.22,.43);
  }
  box(g,'#84957d',0,2.32,-.62,2.72,.31,.50);
  box(g,'#b7b7a0',0,2.52,-.62,2.45,.13,.45);
  for(const x of [-.86,0,.86]){const relief=crystal(g,'#b8c5a8',x,2.34,-.345,.10,.13,.035);relief.rotation.z=Math.PI/4}
  for(const side of [-1,1])for(let i=0;i<3;i++)mesh(orb,material('#66866c'),g,side*(1.13+.12*Math.sin(i)),.38+.18*i,-.65+.14*i,.13,.18,.15);
  const portal=mesh(ring,material('#73c6ae',{emissive:'#3c9f8f',emissiveIntensity:.56}),g,0,1.37,0,.64,.78,.64);
  const stone=crystal(g,'#8ce0c8',0,1.3,0,.22,.48,.22);
  const portalClock={value:0};
  const portalSurface=new T.ShaderMaterial({
   uniforms:{clock:portalClock},transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:'varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 p;uniform float clock;void main(){float r=length(p);float a=atan(p.y,p.x);float w=.5+.5*sin(8.*r-2.5*clock+2.*sin(a*3.+clock*.45));float edge=1.-smoothstep(.72,1.,r);float alpha=edge*(.10+.20*w);gl_FragColor=vec4(mix(vec3(.16,.47,.38),vec3(.54,.94,.75),w),alpha);}'
  });mats.add(portalSurface);mesh(geometry(new T.CircleGeometry(1,32)),portalSurface,g,0,1.37,-.025,.60,.72,1);
  animated.push(t=>{portalClock.value=t});
  animated.push(t=>{stone.rotation.y=t*.6;stone.position.y=1.3+.1*Math.sin(t*2);portal.rotation.z=t*.12})
 }
 // Curated smaller locations. Each stays inside its reserved horizontal footprint.
 function market(g){
  const merchant=new T.Group();g.add(merchant);
  merchant.position.set(0,.27,-.06);
  const velvet=material('#563374'),amber=material('#ffc568',{emissive:'#80401a'});
  mesh(orb,velvet,merchant,0,.28,0,.23,.29,.17);
  mesh(orb,material('#32233e'),merchant,0,.57,0,.22,.21,.19);
  for(const side of [-1,1])mesh(orb,amber,merchant,.08*side,.58,.175,.031,.046,.021);
  disc(merchant,'#db9652',0,.73,0,.27,.055);
  crystal(merchant,'#b25591',0,.8,0,.16,.14,.16);
  // Brass monocle, crescent collar, feather and suspended price token.
  const brass=material('#ffd78e',{metalness:.62,roughness:.28});
  const lens=mesh(geometry(new T.TorusGeometry(.071,.011,5,16)),brass,merchant,.082,.582,.202,1,1,1);
  mesh(orb,brass,merchant,0,.416,.153,.16,.039,.052);
  const plume=mesh(orb,material('#66dfc2'),merchant,-.16,.83,.04,.044,.142,.041);
  plume.rotation.z=.56;
  const token=mesh(orb,brass,merchant,-.29,.49,.16,.097,.115,.026);
  mesh(orb,velvet,merchant,-.225,.34,.075,.085,.115,.085);
  const hand=mesh(orb,amber,merchant,.26,.37,.12,.07,.08,.07);
  animated.push(t=>{
   merchant.rotation.y=.32*Math.sin(t*1.6);
   merchant.position.y=.27+.016*Math.sin(t*2.7);
   token.rotation.y=t*1.8;token.position.y=.51+.043*Math.sin(t*3);
   plume.rotation.z=.56+.09*Math.sin(t*3.5);
   hand.position.y=.39+.19*Math.max(0,Math.sin(t*1.2))+.05*Math.sin(t*9);
  });
  box(g,'#b99062',0,.12,0,1.65,.22,1.35);
  for(const x of [-.65,.65])for(const z of [-.48,.48])disc(g,'#765442',x,.70,z,.065,1.16);
  const awning=geometry(new T.PlaneGeometry(1.66,1.35,12,6));awning.rotateX(-Math.PI/2);const a=awning.attributes.position;
  for(let i=0;i<a.count;i++)a.setY(i,.18*Math.cos(a.getZ(i)*2.5));a.needsUpdate=true;awning.computeVertexNormals();
  const ac=[];for(let i=0;i<a.count;i++){const color=new T.Color(Math.floor((a.getX(i)+.84)*5)%2?'#f3d6ae':'#8c5259');ac.push(color.r,color.g,color.b)}awning.setAttribute('color',new T.Float32BufferAttribute(ac,3));
  const cloth=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9});mats.add(cloth);mesh(awning,cloth,g,0,1.25,0);
  for(const x of [-.40,.36]){disc(g,'#996947',x,.39,.20,.22,.47);disc(g,'#c7a16f',x,.29,.20,.23,.055);disc(g,'#c7a16f',x,.55,.20,.23,.055)}
  box(g,'#876249',0,.28,-.43,.49,.32,.34);
 }
 const leafShape=geometry(new T.BufferGeometry());{
  // Tapered, folded leaf with a curved midrib.
  const p=[],ind=[];for(let i=0;i<=9;i++){const u=i/9,w=Math.sin(Math.PI*u)*.19;for(const side of [-1,0,1])p.push(side*w,.36*Math.sin(Math.PI*u)-.20*u-(side?.045*Math.sin(Math.PI*u):0),u*1.10);if(i<9){const q=i*3;ind.push(q,q+3,q+1,q+1,q+3,q+4,q+1,q+4,q+2,q+2,q+4,q+5)}}
  leafShape.setAttribute('position',new T.Float32BufferAttribute(p,3));leafShape.setIndex(ind);leafShape.computeVertexNormals()
 }
 function palms(g){
  const trunk=geometry(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.18,0,0),new T.Vector3(-.08,.72,0),new T.Vector3(.16,1.5,0),new T.Vector3(.30,2.12,0)]),16,.105,8));
  mesh(trunk,material('#98704f'),g);
  const fronds=new T.Group();fronds.position.set(.30,2.12,0);g.add(fronds);
  for(let i=0;i<7;i++){const o=mesh(leafShape,material(i%2?'#4e896c':'#779e77',{side:T.DoubleSide}),fronds);o.rotation.y=i*Math.PI*2/7;o.scale.setScalar(i%2?.86:.94)}
  animated.push(t=>{fronds.rotation.z=.045*Math.sin(t*1.4);fronds.rotation.x=.025*Math.cos(t*1.6)})
  for(const [x,z] of [[-.63,.38],[.62,-.34]])mesh(rock,material('#bda68b'),g,x,.14,z,.28,.23,.31);
 }
 const mushroomCap=geometry(new T.LatheGeometry([[0,0],[.34,0],[.48,.10],[.43,.21],[.27,.36],[0,.42]].map(([x,y])=>new T.Vector2(x,y)),18));
 function mushrooms(g){
  for(const [x,z,s,c] of [[-.52,.20,.88,'#d599d2'],[.39,.35,.61,'#ae83d1'],[.09,-.51,1.0,'#ca88ba']]){
   disc(g,'#e3c6d6',x,.23*s,z,.075*s,.46*s);
   mesh(mushroomCap,material(c,{emissive:c,emissiveIntensity:.14}),g,x,.40*s,z,s,s,s);
   mesh(orb,material('#f2d8e9',{emissive:'#c98fd7',emissiveIntensity:.20}),g,x,.40*s+.15*s,z,.10*s,.07*s,.10*s)
  }
 }
 function forest(g){
  const branch=geometry(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(.09,.8,0),new T.Vector3(-.12,1.55,.06),new T.Vector3(-.10,2.35,0)]),14,.13,7));
  mesh(branch,material('#67455e'),g);
  const foliage=new T.Group();foliage.position.y=1.88;g.add(foliage);
  for(const [x,y,z,s,c] of [[0,.52,0,.75,'#9a75be'],[-.43,.12,.03,.61,'#6f599e'],[.44,.10,.05,.60,'#b186ce'],[0,.02,-.45,.62,'#8364ad']])mesh(orb,material(c),foliage,x,y,z,s,.71*s,s);
  animated.push(t=>{foliage.rotation.z=.025*Math.cos(t*1.15);foliage.rotation.x=.018*Math.sin(t*1.4)})
 }
 function frozenPool(g){
  const snow=material('#e4f0f5'),ice=material('#89b8d7',{roughness:.27,metalness:.18});
  disc(g,'#d7e7ec',0,.08,0,1.27,.16,1.02);
  mesh(cyl,ice,g,0,.18,0,1.04,.075,.82);
  const crack=material('#d6f2fb',{roughness:.42});
  // Connected irregular fissures remain decorative; no gameplay surface changes.
  const paths=[[[0,0],[-.33,.24],[-.66,.14],[-.90,.38]],[[0,0],[.23,-.25],[.59,-.35],[.83,-.55]],[[0,0],[.13,.38],[.45,.58]],[[-.33,.24],[-.37,.57]]];
  for(const path of paths){const pts=path.map(([x,z])=>new T.Vector3(x,.222,z));mesh(geometry(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,.014,5)),crack,g)}
  for(let i=0;i<9;i++){const a=i*2.399;mesh(orb,snow,g,Math.cos(a)*1.04,.18,Math.sin(a)*.83,.19,.09,.15)}
  const reflection=mesh(ring,material('#cbe6f2',{transparent:true,opacity:.40,depthWrite:false}),g,0,.232,0,.57,.43,.48);reflection.rotation.x=Math.PI/2;
  animated.push(t=>{reflection.material.opacity=.22+.10*Math.sin(t*.8)})
 }
 // Sculpted fir crown, wider low branches and narrower tips, with distinct snow caps.
 const firProfile=[[0,0],[.48,0],[.36,.18],[.30,.45],[.18,.68],[0,.90]].map(([x,y])=>new T.Vector2(x,y));
 const firGeo=geometry(new T.LatheGeometry(firProfile,12));
 function snowPines(g){
  for(const [x,z,s] of [[-.42,.06,1],[.54,-.36,.74],[.40,.55,.56]]){
   disc(g,'#786052',x,.43*s,z,.075*s,.86*s);
   for(let j=0;j<3;j++){const r=s*(1-j*.20),y=(.40+j*.45)*s;
    mesh(firGeo,material('#587d83'),g,x,y,z,r,r,r);
    mesh(firGeo,material('#e8f4f7'),g,x,y+.12*s,z,r*.84,r*.86,r*.84)
   }
   mesh(orb,material('#f1f7f8'),g,x,.10,z,.34*s,.12,.28*s);
  }
  const points=geometry(new T.BufferGeometry());const a=new Float32Array(24*3);points.setAttribute('position',new T.BufferAttribute(a,3));const pm=new T.PointsMaterial({color:'#eefbff',size:.055,transparent:true,opacity:.78,depthWrite:false});mats.add(pm);const flurries=new T.Points(points,pm);flurries.frustumCulled=false;g.add(flurries);
  animated.push(t=>{for(let i=0;i<24;i++){const angle=i*2.399+t*.14,r=.8+.19*Math.sin(i*3);a[i*3]=Math.cos(angle)*r;a[i*3+1]=.15+2.55*(1-(t*.22+i*.137)%1);a[i*3+2]=Math.sin(angle)*r}points.attributes.position.needsUpdate=true});
 }
 function fountain(g){
  disc(g,'#aa9384',0,.10,0,1.20,.20);
  disc(g,'#d8c2a4',0,.24,0,1.03,.13);
  disc(g,'#78b9c2',0,.33,0,.88,.065);
  disc(g,'#e2caaa',0,.48,0,.26,.32);
  const bowl=geometry(new T.LatheGeometry([[0,.0],[.18,.0],[.39,.13],[.48,.23],[.40,.25],[.30,.18],[0,.12]].map(([x,y])=>new T.Vector2(x,y)),24));
  mesh(bowl,material('#dfc9a6'),g,0,.64,0);
  const lip=mesh(ring,material('#c39c63',{metalness:.2}),g,0,.89,0,.46,.46,.46);lip.rotation.x=Math.PI/2;
  crystal(g,'#f3d79a',0,1.10,0,.15,.22,.15);
  const jets=geometry(new T.BufferGeometry()),positions=new Float32Array(48*3);jets.setAttribute('position',new T.BufferAttribute(positions,3));const dropsMat=new T.PointsMaterial({color:'#c8f3ee',size:.048,transparent:true,opacity:.86,depthWrite:false});mats.add(dropsMat);const drops=new T.Points(jets,dropsMat);drops.frustumCulled=false;g.add(drops);
  animated.push(t=>{for(let i=0;i<48;i++){const u=(i%8/8+t*.75)%1,angle=Math.floor(i/8)*Math.PI/3;const r=.14+.64*u;positions[i*3]=Math.cos(angle)*r;positions[i*3+1]=.90+.45*Math.sin(Math.PI*u)-.56*u;positions[i*3+2]=Math.sin(angle)*r}jets.attributes.position.needsUpdate=true})
 }
 function royalPavilion(g){
  // Small open arcade, pitched roof and a suspended royal banner.
  box(g,'#a89691',0,.12,0,1.78,.24,1.48);
  box(g,'#e5d5c1',0,.27,0,1.66,.12,1.35);
  for(const x of [-.62,.62])for(const z of [-.45,.45]){disc(g,'#e6d1ba',x,.94,z,.10,1.24);disc(g,'#c8a36d',x,.37,z,.15,.12);disc(g,'#c8a36d',x,1.50,z,.15,.12)}
  for(const z of [-.45,.45]){
   const arch=mesh(ring,material('#dbc19b'),g,0,1.28,z,.61,.35,.61);arch.scale.z=.14;
  }
  const roof=new T.Shape();roof.moveTo(-.94,0);roof.lineTo(0,.62);roof.lineTo(.94,0);roof.closePath();
  const rg=geometry(new T.ExtrudeGeometry(roof,{depth:1.18,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.035,bevelThickness:.035}));mesh(rg,material('#785d96'),g,0,1.55,-.59);
  box(g,'#ccab73',0,1.55,-.64,1.95,.07,.07);
  const cloth=geometry(new T.PlaneGeometry(.48,.60,8,8));const attr=cloth.attributes.position,base=Float32Array.from(attr.array);mesh(cloth,material('#895b9c',{side:T.DoubleSide}),g,0,1.15,-.54);
  animated.push(t=>{for(let i=0;i<attr.count;i++){const u=.5-base[i*3+1]/.60;attr.setZ(i,.045*u*Math.sin(base[i*3]*9+t*2))}attr.needsUpdate=true;cloth.computeVertexNormals()})
 }
 // Flowing lava through a recessed, jagged rock channel.
 function lavaChannel(g){
  const curve=new T.CatmullRomCurve3([new T.Vector3(-.82,.09,-.65),new T.Vector3(-.36,.10,-.24),new T.Vector3(.20,.10,-.03),new T.Vector3(.32,.10,.40),new T.Vector3(.83,.09,.65)]);
  const dark=material('#49353f'),magma=material('#f48a49',{emissive:'#da4322',emissiveIntensity:.85,roughness:.58});
  mesh(geometry(new T.TubeGeometry(curve,30,.28,7)),dark,g);
  const heat=mesh(geometry(new T.TubeGeometry(curve,30,.175,7)),magma,g);heat.position.y=.065;
  // Animated heat bands along the tube UV, with no per-frame geometry rebuild.
  const heatClock={value:0};
  magma.onBeforeCompile=shader=>{
   shader.uniforms.crownHeat=heatClock;
   shader.vertexShader='varying vec2 crownLavaUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncrownLavaUV=uv;');
   shader.fragmentShader='uniform float crownHeat; varying vec2 crownLavaUV;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float band=.5+.5*sin(crownLavaUV.x*32.-crownHeat*3.+sin(crownLavaUV.y*19.)*1.5);
    totalEmissiveRadiance*=.72+.45*band;
    totalEmissiveRadiance+=vec3(.21,.095,.018)*pow(band,5.);`);
  };
  magma.customProgramCacheKey=()=> 'crown-lava-flow-v1';animated.push(t=>{heatClock.value=t});
  for(let i=0;i<11;i++){const p=curve.getPoint(i/10),v=curve.getTangent(i/10);for(const side of [-1,1]){const o=mesh(rock,material(i%3?'#65505a':'#80616a'),g,p.x-side*v.z*.28,.19,p.z+side*v.x*.28,.18,.19+.06*Math.sin(i*4),.23);o.rotation.y=i*1.8}}
  const hot=material('#ce6660',{emissive:'#b74932',emissiveIntensity:.45});
  const sparks=[];for(let i=0;i<(nodes[0]?.crownBranch?0:5);i++)sparks.push(mesh(gem,hot,g,0,.30,0,.032,.045,.032));
  animated.push(t=>{magma.emissiveIntensity=.72+.13*Math.sin(t*1.8);for(let i=0;i<sparks.length;i++){const u=(i*.19+t*.23)%1,p=curve.getPoint(u);sparks[i].position.set(p.x,.30+.065*Math.sin(t*4+i),p.z)}});
 }
 const basaltGeo=geometry(new T.CylinderGeometry(.22,.30,1,6,1));
 function basaltSpire(g){
  // Hexagonal basalt columns with irregular tops, not repeated identical cones.
  for(const [x,z,h,s] of [[-.40,.04,1.43,1],[.04,-.34,1.78,1.04],[.44,.12,1.10,.85],[-.08,.45,.79,.80],[-.58,-.42,.57,.72],[.50,-.44,.66,.78]]){
   const pillar=mesh(basaltGeo,material(h>1.4?'#4f3f4b':'#6b535c'),g,x,h/2,z,s,h,s);pillar.rotation.y=x*2;
   mesh(rock,material('#897078'),g,x,h-.02,z,.24*s,.10*s,.25*s);
  }
  for(const [x,z,s] of [[-.72,.40,.24],[.65,.55,.22],[.12,-.70,.21]])mesh(rock,material('#73585b'),g,x,.12,z,s,.13,s*.85)
 }
 function sunAltar(g){
  disc(g,'#879882',0,.09,0,1.17,.18);
  disc(g,'#b1b6a0',0,.23,0,.99,.13);
  disc(g,'#798f80',0,.36,0,.75,.15);
  const pedestal=geometry(new T.LatheGeometry([[0,0],[.43,0],[.40,.12],[.25,.21],[.23,.62],[.38,.72],[.38,.82],[0,.82]].map(([x,y])=>new T.Vector2(x,y)),12));
  mesh(pedestal,material('#a9b29b'),g,0,.42,0);
  const gold=material('#d4bf87',{metalness:.36,roughness:.47});
  const halo=mesh(ring,gold,g,0,1.50,0,.43,.43,.43);
  const relic=mesh(gem,material('#b6e3c6',{emissive:'#64ac91',emissiveIntensity:.54}),g,0,1.5,0,.19,.28,.19);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const o=mesh(gem,gold,g,Math.cos(a)*.55,1.50+Math.sin(a)*.55,0,.07,.13,.06);o.rotation.z=a-Math.PI/2}
  animated.push(t=>{relic.rotation.y=t*.45;relic.position.y=1.50+.055*Math.sin(t*1.8);halo.rotation.y=.10*Math.sin(t*.7)})
 }
 function overgrownRuins(g){
  for(let i=0;i<3;i++)box(g,['#839280','#adb6a2','#9aa791'][i],0,.10+i*.10,0,1.72-i*.22,.20,1.38-i*.15);
  for(const [x,z,h] of [[-.55,-.40,1.50],[.55,-.40,1.03],[-.55,.40,.73],[.55,.40,.42]]){
   disc(g,'#a1aa96',x,.28+h*.5,z,.14,h);disc(g,'#bfbea5',x,.30,z,.22,.14);
   const cap=box(g,'#8d9c86',x,.30+h,z,.39,.18,.38);cap.rotation.y=x*.26;
  }
  const beam=box(g,'#a4ad98',0,1.65,-.40,1.32,.24,.36);beam.rotation.z=-.33;
  for(const [x,z] of [[-.60,-.40],[.55,.40]]){
   const pts=[];for(let i=0;i<8;i++){const u=i/7;pts.push(new T.Vector3(x+.16*Math.sin(u*5),.28+u*1.08,z+.10*Math.cos(u*6)))}
   mesh(geometry(new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,.025,5)),material('#5a8266'),g);
   for(let i=0;i<4;i++){const p=pts[i*2];const leaf=mesh(leafShape,material('#77a17a',{side:T.DoubleSide}),g,p.x,p.y,p.z,.26,.34,.26);leaf.rotation.y=i*2.4;leaf.rotation.x=.45}
  }
 }
 // New district buildings: roof silhouettes, frames, recessed entrances and animated local details.
 const gableShape=new T.Shape();gableShape.moveTo(-.9,0);gableShape.lineTo(.9,0);gableShape.lineTo(0,.79);gableShape.closePath();
 const gableGeo=geometry(new T.ExtrudeGeometry(gableShape,{depth:1.55,bevelEnabled:false}));gableGeo.translate(0,0,-.775);
 const roofBox=geometry(new T.BoxGeometry(1.13,.095,1.83)),windowGeo=geometry(new T.BoxGeometry(.31,.49,.045));
 const colorsByZone=[['#e8c6a5','#775264','#866345'],['#bda3d4','#6d468a','#64475d'],['#d6e5ed','#557d9d','#6b7c89'],['#e6c6b7','#86519f','#9e7b86'],['#80656b','#503a48','#54404b'],['#bdc8ad','#69866d','#647d65']];
 function neighborhood(g,k,variant){
  const [wall,roof,trim]=colorsByZone[k],s=variant%2===0?1:.84,hh=k===3?1.95:1.46;
  const windows=material('#fce4be',{emissive:'#d39a65',emissiveIntensity:.27,roughness:.52});
  box(g,trim,0,.11,0,1.92,.22,1.7);box(g,wall,0,.22+hh*.5,0,1.68,hh,1.46);
  for(const x of [-.82,.82])for(const z of [-.71,.71])box(g,trim,x,.22+hh*.5,z,.13,hh,.13);
  box(g,trim,0,.27,0,1.76,.14,1.54);
  const top=.22+hh;mesh(gableGeo,material(roof),g,0,top,0,1,1,1);
  for(const sign of [-1,1]){
   const r=mesh(roofBox,material(roof),g,sign*.46,top+.42,0);r.rotation.z=-sign*.72;
   const lip=box(g,trim,sign*.91,top+.01,0,.11,.11,1.85);lip.rotation.z=-sign*.72;
  }
  const door=box(g,trim,0,.72,.756,.46,1.01,.09);box(g,wall,0,1.25,.79,.61,.12,.16);
  box(g,'#544353',0,.70,.817,.34,.91,.055);box(g,trim,0,.18,.91,.75,.13,.42);
  for(const x of [-.55,.55])for(const z of [-.757,.757]){
   const y=1.16;box(g,trim,x,y,z,.43,.63,.10);mesh(windowGeo,windows,g,x,y,z+Math.sign(z)*.057);
   box(g,trim,x,y,z+Math.sign(z)*.09,.045,.49,.022);box(g,trim,x,y,z+Math.sign(z)*.09,.31,.045,.022);
   box(g,trim,x,y-.30,z+Math.sign(z)*.11,.43,.07,.15);
  }
  if(k===3){for(const x of [-.47,.47]){box(g,trim,x,1.78,.76,.41,.39,.09);box(g,'#fce0bf',x,1.78,.82,.28,.26,.04)}}
  const chimney=box(g,trim,.56,top+.55,-.30,.24,.70,.25);box(g,wall,.56,top+.91,-.30,.32,.10,.33);
  if(k===2){for(const sign of [-1,1]){const snow=mesh(roofBox,material('#e8f6fa'),g,sign*.46,top+.47,0,.92,.65,.92);snow.rotation.z=-sign*.72}}
  if(k===0||k===3||k===5){
   const banner=new T.Group();banner.position.set(-.75,top-.12,.87);g.add(banner);
   box(banner,trim,0,0,0,.72,.055,.055);
   const cloth=mesh(geometry(new T.PlaneGeometry(.51,.66,6,4)),material(k===0?'#c36d75':k===3?'#9d76ce':'#7dbd9d',{side:T.DoubleSide}),banner,0,-.38,.02);
   const a=cloth.geometry.attributes.position;
   animated.push(t=>{for(let i=0;i<a.count;i++)a.setZ(i,.055*Math.sin(a.getX(i)*5+a.getY(i)*3+t*2+variant)*Math.max(0,.33-a.getY(i)));a.needsUpdate=true});
  }
  if(k===4||k===2||k===1){
   const smoke=material('#b9b0c1',{transparent:true,opacity:.22,depthWrite:false});
   const puffs=Array.from({length:3},(_,i)=>mesh(orb,smoke,g,.56,top+1.06,-.30,.13,.19,.13));
   animated.push(t=>{puffs.forEach((p,i)=>{const u=(t*.26+i/3+variant*.17)%1;p.position.set(.56+.32*u,top+1.04+u*.86,-.30+.14*Math.sin(u*4));p.scale.setScalar(.10+.22*u)})});
  }
  for(const [x,z] of [[-.92,-.54],[.92,.48]]){disc(g,trim,x,.09,z,.19,.18);mesh(orb,material(k===2?'#deeff5':k===4?'#8a6d78':'#91af88'),g,x,.27,z,.23,.28,.23);}
  g.scale.multiplyScalar(s);
 }
 const detailBuilders={'harbor-market':market,'coastal-palms':palms,'mushroom-garden':mushrooms,'forest-canopy':forest,'frozen-pool':frozenPool,'snow-pines':snowPines,'royal-fountain':fountain,'royal-pavilion':royalPavilion,'lava-channel':lavaChannel,'basalt-spires':basaltSpire,'sun-altar':sunAltar,'overgrown-ruins':overgrownRuins};
 const builders=[harbor,grove,glacier,royal,volcano,temple];
 for(const f of plan.footprints){const g=new T.Group();g.name=keyNames[f.zone];g.position.set(f.x,.29,f.z);g.rotation.y=f.yaw;g.scale.set(f.radius/2.15,f.radius/1.56*1.28,f.radius/2.15);root.add(g);builders[f.zone](g);if(nodes[0]?.crownBranch)marvel(T,f.zone,g,geometry,material,animated);buildings.push(g)}
 for(const f of plan.details){const g=new T.Group();g.name=f.kind;g.position.set(f.x,.29,f.z);g.rotation.y=f.yaw;g.scale.setScalar(f.radius/1.35);root.add(g);detailBuilders[f.kind](g);buildings.push(g)}
 for(const p of plan.neighborhoods){const g=new T.Group();g.name='Crown district / '+p.kind+' '+p.variant;g.position.set(p.x,.18,p.z);g.rotation.y=p.yaw;g.scale.set(p.radius/1.9,p.radius/1.9*1.22,p.radius/1.9);root.add(g);neighborhood(g,p.zone,p.variant);buildings.push(g)}
 // Landscaped inner ring: low flower beds, region-specific trees, stone and foliage.
 // Static parts use four instanced draw batches, not one draw per plant.
 const gardenRows={bed:[],trunk:[],crown:[],stone:[],flower:[],lantern:[],lampCap:[],spire:[],mushroom:[],trim:[]};
 const regionalGardens=Array(6).fill(0);
 function gardenPart(kind,c,x,y,z,sx,sy,sz,ry=0){gardenRows[kind].push({c,x,y,z,sx,sy,sz,ry})}
 const gardenColors=[['#b6a77c','#7a9972','#54836a'],['#665579','#9c6cb8','#704b8b'],['#b7d6de','#dceef0','#7195a1'],['#9b967b','#82a07a','#c4ad81'],['#6b5059','#8d686c','#4e3f4b'],['#82967d','#9ead8b','#5e806c']];
 for(const p of plan.gardens){
  const {x,z,radius:r,zone:k,node:id}=p,[soil,leaf,accent]=gardenColors[k],a=id*2.399;
  gardenPart('bed',soil,x,.135,z,r*.93,.085,r*.83,a);
  if(nodes[0]?.crownBranch){
   regionalGardens[k]++;
   const part=(kind,color,dx,y,dz,sx,sy,sz,yaw=0)=>gardenPart(kind,color,x+dx*r,y,z+dz*r,sx*r,sy,sz*r,yaw);
   const ringPoint=(j,n,d=.53)=>[Math.cos(a+j*Math.PI*2/n)*d,Math.sin(a+j*Math.PI*2/n)*d];
   if(k===0){
    // Coastal palm, fan canopy and small driftwood cargo.
    const h=1.9+.32*Math.sin(id*2.4);
    part('trunk','#987254',0,.18+h/2,0,.085,h,.085);
    for(let j=0;j<6;j++){const b=a+j*Math.PI/3;part('crown',j%2?'#71ae88':'#497e73',Math.sin(b)*.28,h+.20,Math.cos(b)*.28,.18,.16,.48,b);}
    for(let j=0;j<3;j++){const [dx,dz]=ringPoint(j,3,.60);part('stone','#e6c797',dx,.24,dz,.19,.16,.15,a+j);}
    part('trim','#aa7752',.40,.31,-.25,.28,.36,.30,a);
   }else if(k===1){
    // Enchanted forest: oversized violet canopy and glowing mushroom clusters.
    const h=1.65+.32*Math.cos(id);
    part('trunk','#634258',0,.18+h/2,0,.12,h,.12);
    for(let j=0;j<5;j++){const [dx,dz]=ringPoint(j,5,.23);part('crown',j%2?'#b68bd7':'#76519f',dx,h+.38+(j%2)*.24,dz,.48,.48,.48,a+j);}
    for(let j=0;j<4;j++){const [dx,dz]=ringPoint(j,4,.65);const h=.35+j*.045;part('trunk','#ead0d0',dx,.18+h*.5,dz,.055,h,.055);part('mushroom',j%2?'#e2a0d3':'#9b75d4',dx,.18+h,dz,.15,.17,.15,a+j);}
   }else if(k===2){
    // Winter valley: tiered spruce and ice crystals instead of generic round trees.
    const h=1.68+.24*Math.sin(id);part('trunk','#746568',0,.18+h*.37,0,.07,h*.74,.07);
    for(let j=0;j<3;j++){const w=.61-j*.15,y=.56+j*.43;part('spire','#557e8d',0,y,0,w,.78,w,a);part('spire','#e3f4f8',0,y+.20,0,w*.78,.47,w*.78,a);}
    for(let j=0;j<3;j++){const [dx,dz]=ringPoint(j,3,.65);part('flower',j%2?'#c5f1fa':'#75c8e5',dx,.37,dz,.14,.38,.14,a+j);}
   }else if(k===3){
    // Royal gardens: ordered topiary, golden urns and flower beds.
    part('trim','#cbb798',0,.29,0,.43,.23,.43,a);
    part('trunk','#806451',0,.78,0,.065,.80,.065);
    part('crown','#759b70',0,1.33,0,.42,.52,.42,a);
    part('crown','#b0c492',0,1.86,0,.28,.35,.28,a);
    for(let j=0;j<6;j++){const [dx,dz]=ringPoint(j,6,.67);part('flower',j%2?'#f0c66e':'#e3a4b6',dx,.24,dz,.11,.13,.11,a+j);}
   }else if(k===4){
    // Lava field: angular basalt, broken obsidian and warm magma seams.
    for(let j=0;j<4;j++){const [dx,dz]=ringPoint(j,4,.36),h=.65+.38*Math.sin(id+j*1.9)**2;
     part('stone',j%2?'#51414d':'#74535a',dx,.16+h*.51,dz,.29,h,.27,a+j);
     part('flower','#ee9253',dx,.27,dz,.12,.13,.12,a+j);}
    part('mushroom','#e87540',0,.19,0,.20,.09,.20,a);
   }else{
    // Lost temple: broken stone pillars, moss and jade relics.
    for(let j=0;j<3;j++){const [dx,dz]=ringPoint(j,3,.42),h=.55+j*.25;
     part('trim','#9aaa93',dx,.24,dz,.25,.17,.25,a+j);
     part('trunk','#a4ad99',dx,.32+h*.5,dz,.16,h,.16,a+j);
     part('trim','#c6c6a6',dx,.35+h,dz,.22,.14,.22,a+j);
     part('crown','#68876f',dx,.42+h,dz,.22,.15,.22,a+j);}
    part('flower','#8ed3b1',0,.43,0,.17,.39,.17,a);
   }
   // Warm garden lanterns: decorative emissive geometry, not extra light sources.
   if((k===0||k===3)&&id%2===0){
    const [dx,dz]=ringPoint(0,1,.69);
    part('trunk','#63506a',dx,.45,dz,.045,.68,.045);
    part('lantern','#ffdf9c',dx,.84,dz,.11,.17,.11);
    part('lampCap','#775444',dx,.97,dz,.16,.10,.16);
   }
   continue;
  }
  if(k===4){
   for(let j=0;j<3;j++){const b=a+j*2.09,h=.35+j*.18;gardenPart('stone',j%2?accent:leaf,x+Math.cos(b)*r*.42,.22+h*.45,z+Math.sin(b)*r*.42,.32,h,.36,b)}
  }else if(k===2){
   for(let j=0;j<2;j++){const b=a+j*Math.PI,px=x+Math.cos(b)*r*.38,pz=z+Math.sin(b)*r*.38,h=.74+j*.18;gardenPart('trunk','#796663',px,.18+h*.36,pz,.07,h*.72,.07);for(let l=0;l<3;l++){const w=.48-l*.11;gardenPart('stone',l%2?leaf:accent,px,.43+h*.38+l*.28,pz,w,.47,w,b)}}
  }else{
   const h=(k===1?1.02:.80)*(nodes[0]?.crownBranch?1.48:1);
   gardenPart('trunk',k===0?'#9b7454':'#725466',x,.16+h/2,z,.105,h,.105);
   for(let j=0;j<4;j++){const b=a+j*2.399,rr=j===0?0:r*.30;gardenPart('crown',j%2?leaf:accent,x+Math.cos(b)*rr,.18+h+.18*(j===0),z+Math.sin(b)*rr,nodes[0]?.crownBranch?.65:.51,nodes[0]?.crownBranch?.62:.47,nodes[0]?.crownBranch?.65:.51,b)}
  }
  if((k===0||k===3||k===5)&&id%2===0){
   const px=x+Math.cos(a)*r*.69,pz=z+Math.sin(a)*r*.69;
   gardenPart('trunk','#74605a',px,.58,pz,.045,.84,.045);
   gardenPart('lantern','#e1e8df',px,1.05,pz,.115,.15,.115);
   gardenPart('lampCap','#554958',px,1.21,pz,.17,.08,.17);
  }
  for(let j=0;j<5;j++){const b=a+j*1.256;gardenPart('flower',k===2?'#e7f6f8':palettes[k][2],x+Math.cos(b)*r*.72,.24,z+Math.sin(b)*r*.65,.105,.105,.105,b)}
 }
 const gardenBatches=[],gdummy=new T.Object3D();
 const gardenGeos={bed:cyl,trunk:cyl,crown:orb,stone:rock,flower:gem,lantern:cube,lampCap:cone,spire:cone,mushroom:orb,trim:cube};
 for(const [kind,items] of Object.entries(gardenRows)){
  if(!items.length)continue;
  const m=new T.InstancedMesh(gardenGeos[kind],kind==='lantern'?material('#ffffff',{emissive:'#e6be7a',emissiveIntensity:.38}):material('#ffffff'),items.length);m.name='Crown landscape / '+kind;
  items.forEach((p,i)=>{gdummy.position.set(p.x,p.y,p.z);gdummy.rotation.set(0,p.ry,0);gdummy.scale.set(p.sx,p.sy,p.sz);gdummy.updateMatrix();m.setMatrixAt(i,gdummy.matrix);m.setColorAt(i,new T.Color(p.c))});
  m.computeBoundingSphere();m.receiveShadow=true;root.add(m);gardenBatches.push(m);
  if(kind==='crown'){
   m.userData.animatedInstances=true;
   // Low-amplitude foliage sway; reserved horizontal footprint includes this margin.
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   animated.push(t=>{items.forEach((p,i)=>{gdummy.position.set(p.x+.025*Math.sin(t*1.6+p.x),p.y,p.z+.02*Math.cos(t*1.2+p.z));gdummy.rotation.set(0,p.ry,.025*Math.sin(t*1.5+i*.7));gdummy.scale.set(p.sx,p.sy,p.sz);gdummy.updateMatrix();m.setMatrixAt(i,gdummy.matrix)});m.instanceMatrix.needsUpdate=true});
  }
 }
 // Regional skyline beyond the shoreline: the silhouette reads as a world,
 // without sacrificing walkable corridors or filling the camera with obstacles.
 const skyline=[];
 if(nodes[0]?.crownBranch){
  const profiles=[
   {base:'#637f80',top:'#b5c2a3',height:3.5,wide:2.6},
   {base:'#49385f',top:'#9a79b5',height:5.2,wide:2.1},
   {base:'#6b8da7',top:'#e3f4fa',height:7.6,wide:3.4},
   {base:'#97816e',top:'#d8c8a2',height:3.8,wide:2.9},
   {base:'#443440',top:'#925a52',height:6.6,wide:3.2},
   {base:'#536f65',top:'#99ab8c',height:4.9,wide:2.8}
  ];
  for(let k=0;k<6;k++){
   const candidates=classicNodes.filter(n=>zone(n.id)===k),n=candidates[Math.floor(candidates.length/2)],r=radial(n),p=profiles[k];
   for(let j=0;j<5;j++){
    const a=Math.atan2(r.z,r.x)+(j-2)*.095,rx=Math.cos(a),rz=Math.sin(a),edge=1/Math.hypot(rx/38.6,rz/30.6);
    const w=p.wide*(.78+.18*Math.cos(j*2.2)),h=p.height*(.70+.25*Math.cos((j-2)*.85)),d=edge+7.8+w;
    const x=rx*d,z=rz*d;
    if(plan.samples.some(q=>Math.hypot(q.x-x,q.z-z)<w*1.4+4.5))continue;
    skyline.push({x,z,w,h,k,a,color:p.base,cap:p.top});
   }
  }
  const crag=geometry(new T.IcosahedronGeometry(1,0)),stoneBatch=new T.InstancedMesh(crag,material('#ffffff'),skyline.length),capBatch=new T.InstancedMesh(crag,material('#ffffff'),skyline.length);
  const obj=new T.Object3D();
  skyline.forEach((p,i)=>{
   obj.position.set(p.x,-3.1,p.z);obj.rotation.set(.09*Math.sin(i),p.a,.14*Math.cos(i*1.8));obj.scale.set(p.w,p.h,p.w*.82);obj.updateMatrix();
   stoneBatch.setMatrixAt(i,obj.matrix);stoneBatch.setColorAt(i,new T.Color(p.color));
   obj.position.set(p.x,-3.1+p.h*.58,p.z);obj.scale.set(p.w*.65,p.h*.43,p.w*.54);obj.updateMatrix();
   capBatch.setMatrixAt(i,obj.matrix);capBatch.setColorAt(i,new T.Color(p.cap));
  });
  for(const [m,name] of [[stoneBatch,'Regional distant crags'],[capBatch,'Regional skyline caps']]){m.name=name;m.computeBoundingSphere();root.add(m);gardenBatches.push(m)}
 }
 // Small vegetation / stone accents are placed only away from the movement corridor.
 const rows=[];
 for(const n of nodes){const r=radial(n),d=lerp(r.len+2.85,r.edge,.27),x=r.x*d,z=r.z*d;
  if(plan.samples.some(p=>Math.hypot(x-p.x,z-p.z)<2.65)||[...plan.footprints,...plan.details,...plan.neighborhoods].some(p=>Math.hypot(x-p.x,z-p.z)<p.radius+.5)||Math.abs(x)<8.5&&z>17&&z<26)continue;
  rows.push({x,z,k:zone(n.id),s:.18+.14*(.5+.5*Math.sin(n.id*2.7))})
 }
 const dummy=new T.Object3D(),batch=new T.InstancedMesh(rock,material('#ffffff'),rows.length);rows.forEach((p,i)=>{dummy.position.set(p.x,.31,p.z);dummy.rotation.set(0,i*.76,0);dummy.scale.set(p.s*1.4,p.s*.8,p.s);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,new T.Color(palettes[p.k][2]))});batch.computeBoundingSphere();root.add(batch);
 // All decks sample the same spline and elevation as synchronized pawns.
 if(nodes[0]?.crownBranch){
  const rows=[],part=(color,x,y,z,w,h,d,yaw)=>rows.push({color,x,y,z,w,h,d,yaw});
  const themes={8:['#67453d','#d5af77'],15:['#6394ad','#b8eaff'],22:['#726079','#edc685'],29:['#4a3842','#ef8956']};
  for(const {fork,points} of crownRoadLanes()){
   if(!themes[fork])continue;
   const [wall,trim]=themes[fork];
   for(let i=5;i<60;i++){
    const p=points[i],q=points[i+1],dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
    const x=(p.x+q.x)/2,z=(p.z+q.z)/2,y=Math.min(p.y,q.y)-.20;
    part(wall,x,y-.16,z,3.23,.295,len+.075,yaw);
    if(i<10||i>54)continue;
    for(const sign of [-1,1]){
     const X=x+sign*dz/len*1.77,Z=z-sign*dx/len*1.77;
     part(trim,X,y-.055,Z,.14,.14,len+.07,yaw);
     if(i%6===2){
      part(wall,X,y*.5,Z,.29,y+.63,.33,yaw);
      part(trim,X,y+.35,Z,.33,.095,.37,yaw);
     }
    }
   }
  }
  const supports=new T.InstancedMesh(cube,material('#ffffff'),rows.length);
  rows.forEach(({color,x,y,z,w,h,d,yaw},i)=>{
   dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
   supports.setMatrixAt(i,dummy.matrix);supports.setColorAt(i,new T.Color(color));
  });
  supports.name='Regional viaducts';root.add(supports);gardenBatches.push(supports);
 }
 // Continue the shoreline below the board with staggered basalt shelves.
 // Keep the rim below walking height and build taller peaks only offshore.
 if(nodes[0]?.crownBranch){
  const coast=new T.InstancedMesh(rock,material('#ffffff'),144);
  for(let i=0;i<144;i++){
   const a=(i+.37*Math.sin(i*4.13))*Math.PI/72,x=Math.sin(a),z=Math.cos(a);
   const near=nodes.reduce((best,n)=>radial(n).x*x+radial(n).z*z>radial(best).x*x+radial(best).z*z? n:best,nodes[0]);
   const k=zone(near.id),peak=Math.sin(a*5+.6)>.36&&Math.cos(i*3.7)>.05,ice=k===2,lava=k===4;
   const r=peak?1.033+.021*Math.cos(i*5):.995+.013*Math.sin(i*4);
   const h=peak?(ice?6:lava?4.6:2.25)+Math.sin(i*2):2.4+.4*Math.cos(i*7);
   dummy.position.set(38.6*x*r,peak?-2.3:-2.35,30.6*z*r);
   dummy.rotation.set(.08*Math.sin(i),a,.14*Math.cos(i));
   dummy.scale.set(peak?2.9:1.85,h,peak?2.5:1.55);dummy.updateMatrix();
   coast.setMatrixAt(i,dummy.matrix);
   coast.setColorAt(i,shade[k][ice&&peak?2:0].clone().multiplyScalar(peak?.86:.52));
  }
  coast.name='Tidal shelves';root.add(coast);gardenBatches.push(coast);
 }
 let atmosphereCount=0;
 if(nodes[0]?.crownBranch){
  patchCount=habitat(T,root,[terrain,interior,cliff],plan,nodes,crownRoadLanes(),zone,{cyl,rock,box:cube,gem},material,gardenBatches,animated);
  const air=createRegionAtmosphere(T,plan.footprints);root.add(air.points);geos.add(air.geometry);mats.add(air.material);atmosphereCount=air.count;
  animated.push(air.update);
 }
 let last=-Infinity;
 function update(ms){if(ms-last<66||(still&&last!==-Infinity))return;last=ms;const t=still?0:ms*.001;for(const fn of animated)fn(t)}
 update(0);
 const culler=nodes[0]?.crownBranch?staticInstanceCuller(T,[batch,...gardenBatches]):null;
 return {cull:camera=>culler?.update(camera),root,buildings,footprints:plan.footprints,stats:{patchCount,revision:'biomes-11',terrainSurface:nodes[0]?.crownBranch?'regional-procedural-v1':'classic',regions:zones.slice(),landmarks:plan.footprints.map(f=>f.kind),details:plan.details.map(f=>f.kind),neighborhoods:plan.neighborhoods.map(f=>f.kind),terrainTriangles:idx.length/3,outerMaximumHeight:Math.round(outerMax*100)/100,skylineInstances:skyline.length*2,innerRelief:reliefStats,gardens:plan.gardens.length,regionalGardens,gardenInstances:Object.values(gardenRows).reduce((n,a)=>n+a.length,0),accents:rows.length,atmosphereParticles:atmosphereCount,animatedSystems:animated.length},update,dispose(){root.removeFromParent();batch.dispose();for(const m of gardenBatches)m.dispose();for(const g of geos)g.dispose();for(const m of mats)m.dispose()}};
}

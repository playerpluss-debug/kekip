import {crownTileTypes} from './crown-tile-art.mjs?v=1';
import {combat} from './crown-combat.mjs?v=midnight1';
import {zone,colors} from './crown-ui.mjs?v=midnight1';
// Client-only presentation. No economy or game timing changes.
const itemEffects=[
 ['#e9bbff','orbit'],['#ffb56e','rise'],['#8ee8ff','crystal'],['#c8a6ff','orbit'],
 ['#9decc6','shield'],['#ffd06a','rise'],['#f0a9df','orbit'],['#ffe6a4','crystal'],
 ['#ef938e','shield'],['#cab2ff','rise'],['#ffaf63','crystal'],['#fa6685','orbit'],
 ['#8ffacf','rise'],['#dfa1ff','crystal'],['#ffcd65','orbit'],['#9deeff','rise'],['#ffaf68','orbit'],['#9affef','shield']
];
export function crownEffect(previous,next){
 if(!previous||!next||previous.serial===next.serial)return null;
 if(next.event?.startsWith('♛ Taç alındı'))return {color:'#ffda7c',kind:'crown'};
 if(next.event?.includes('Kalkan saldırıyı durdurdu'))return {color:'#9decc6',kind:'shield'};
 if(Number.isInteger(next.itemCue)&&itemEffects[next.itemCue]){
  const [color,kind]=itemEffects[next.itemCue];return {color,kind};
 }
 if(next.event?.includes('Portal'))return {color:'#87faff',kind:'orbit'};
 if(next.event?.includes('Sandık'))return {color:'#ffd58a',kind:'rise'};
 return null;
}
export function raceStage(T,scene,nodes,{legacyDecor=true}={}){
 const root=new T.Group(),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 scene.add(root);
 const gold='#ffd061',geos={box:new T.BoxGeometry(),gem:new T.OctahedronGeometry(.6),spire:new T.ConeGeometry(.6,1,7),disk:new T.CylinderGeometry(.5,.5,1,16),orb:new T.IcosahedronGeometry(.5,1),ring:new T.TorusGeometry(1,.052,6,32)};
 const batches=new Map(),dummy=new T.Object3D();
 function add(kind,color,x,y,z,w,h=w,d=w,rotation=0){
  dummy.position.set(x,y,z);dummy.rotation.set(0,rotation,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
  if(!batches.has(kind))batches.set(kind,[]);
  batches.get(kind).push([dummy.matrix.clone(),new T.Color(color)]);
 }
 if(legacyDecor)for(const n of nodes){
  const k=zone(n.id),a=Math.atan2(n.x,n.z),x=n.x+Math.sin(a)*5,z=n.z+Math.cos(a)*5;
  const part=(type,c,u,y,v,w,h,d)=>add(type,c,x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a),w,h,d,a);
  const id=n.id,r=Math.sin(id*2.27),size=1+.22*r;
  const ground=['#f3cb8a','#634683','#ccedff','#9b7998','#57384a','#527364'][k];
  part('disk',ground,0,.11,0,5.25,.45,5.45);
  function pine(u,v,h,snow=false){
   part('disk','#734939',u,.83,v,.32,1.2,.32);
   for(let l=0;l<3;l++){
    part('spire',snow?'#286477':'#2a5552',u,1+h*(.29+l*.21),v,h*(.5-l*.085),h*.59,h*(.5-l*.085));
    if(snow)part('spire','#effbff',u,1.12+h*(.33+l*.21),v,h*(.47-l*.085),h*.54,h*(.47-l*.085));
   }
  }
  for(let j=0;j<5;j++){
   const hue=['#e6ab60','#ad6ac8','#f2fcff','#d59c85','#342738','#73a673'][k];
   part('orb',hue,1.7*Math.sin(j+id),.44,-1.6+.43*Math.cos(j*3+id),.6,.28+.16*Math.sin(j),.42)
  }
  if(k===0){
   if([3,7].includes(id)){
    part('disk','#31bcbf',0,.34,0,5.1,.09,4.7);
    part('box','#663448',0,.74,0,3.6,.72,1.39);part('box','#bd7546',0,1.1,0,3.85,.17,1.56);
    for(const dir of [-1,1]){
     part('disk','#602f27',dir*.87,2.12,0,.12,3.4,.12);
     part('box',dir===1?'#fff1d9':'#bf4264',dir*.87,2.53,0,1.52,1.65,.13);
     part('box',gold,dir*.87,3.36,0,1.69,.1,.17)
    }
    part('box','#352344',1.3,3.8,0,.94,.48,.11);
   }else if(id%2===0){
    for(let j=-3;j<=3;j++)part('box','#a26545',j*.48,.54,.2,.44,.28,2.2);
    part('box','#70324b',0,1.11,0,1.6,.86,1.12);
    for(const x of [-.66,0,.66])part('box',gold,x,1.12,0,.14,.94,1.19);
   }else{
    part('disk','#a3673d',0,1.65,0,.45,2.8,.45);
    for(let j=0;j<7;j++){const b=j*.898;add('orb',j%2?'#308876':'#8fc067',x+Math.sin(b),3+.22*Math.sin(3*b),z+Math.cos(b),.85,.51,2.75,b)}
   }
  }else if(k===1){
   if(id%3!==0){
    part('disk','#623450',0,1.65,0,.59,3,.59);
    for(let j=-1;j<2;j++)part('orb',j?'#884bc6':'#d88ef3',j*.86,(j?2.7:3.8)*size,0,2.5*size,2.6*size,2.32);
   }else pine(0,.6,3.7);
   for(let j=-1;j<=1;j++){part('disk','#ffeece',j,.74,-1,.2,.77,.2);part('orb','#ff79c5',j,1.13,-1,.83,.5,.83)}
  }else if(k===2){
   if(id%2)pine(0,0,4.1*size,true);
   else{
    part('disk','#63b9f8',0,.35,0,4.2,.08,3.7);
    for(let j=-1;j<=1;j++)part('gem',j?'#62c6f8':'#c6fbff',j,1.5+(!j?.45:0),j*.4,1.45,(j?3:5)*size,1.6);
   }
  }else if(k===3){
   if([23,26,29].includes(id)){
    part('disk','#ffe1b6',0,1.92,0,2,3.4,2);part('spire','#614693',0,4.52,0,2.25,2,2.25);part('orb',gold,0,5.6,0,.39);
    part('box',gold,0,2.3,-1,.5,1,.15);
   }else{
    for(let j=-2;j<3;j++){part('box','#ffe0c2',j*.82,1,0,.84,1.5,.9);part('box',gold,j*.82,1.85,0,.54,.4,.95)}
    pine(1,1,2.9);
   }
  }else if(k===4){
   if(id===31||id===35){
    const h=id===31?5:3.8;
    part('spire','#3d2c4b',0,h/2,0,4.3,h,4.3);part('disk','#ff713d',0,h*.81,0,1.28,.4,1.28);
    for(let j=0;j<5;j++)part('orb','#55415e',Math.sin(j*5)*.4,h+j*.4,0,.42+j*.18,.57+j*.12,.6);
   }else{
    part('disk','#ff592e',0,.35,0,4.55,.1,4.1);
    for(let j=-2;j<=2;j++){const h=1.6+Math.sin(id+j);part('disk','#39283d',j*.82,h/2,.8*Math.cos(j*3),1,h,1)}
   }
  }else{
   if(id%3===0){
    for(const j of [-1,1]){part('box','#99b39b',j,1.58,0,.62,2.48,.74);part('box',gold,j,2.7,0,.76,.18,.87)}
    part('box','#426355',0,3,0,3.4,.46,1);part('gem','#5df5dc',0,2.2,0,.72,1,.72);
   }else if(id%2)pine(-.4,.5,2.75*size);
   else{
    for(let j=0;j<4;j++)part('box',j%2?'#92aa85':'#b0bd91',0,.5+j*.43,0,3.3-j*.6,.45,3.3-j*.6);
    part('gem','#52f7db',0,2.55,0,.94,1.42,.94);
   }
  }
 }
 if(legacyDecor)for(const n of [1,8,15,22,29,36,42]){
  const a=nodes[n-1],b=nodes[(n+3)%44];
  for(let i=1;i<17;i++)add('orb',gold,a.x+(b.x-a.x)*i/17,.53,a.z+(b.z-a.z)*i/17,.18);
 }
 // Repeated miniature canopies mark actual shops from every camera angle.
 // The standing counter stays at the back corner of each tile.
 for(const n of nodes){
  if(!n.crownBranch||crownTileTypes[n.id-1]!=='shop')continue;
  const a=n.yaw-Math.PI/2;
  function stall(k,c,u,y,v,w,h,d){
   const x=u+1.08,z=v-.94;
   add(k,c,n.x+x*Math.cos(a)+z*Math.sin(a),n.y+y,n.z-x*Math.sin(a)+z*Math.cos(a),w,h,d,a);
  }
  stall('box','#55324c',0,.27,0,.83,.41,.53);
  stall('box','#ffc381',0,.50,0,.94,.075,.57);
  for(const x of [-.37,.37])stall('disk','#a46542',x,.82,-.18,.067,.95,.067);
  for(let i=-2;i<=2;i++){
   const c=i%2?'#b4446f':'#ffdf9d';
   stall('box',c,i*.2,1.3,0,.2,.12,.68);
   stall('orb',c,i*.2,1.22,.29,.2,.19,.11);
  }
  stall('orb','#643671',0,.67,-.11,.44,.48,.32);
  stall('orb','#291933',0,.91,-.11,.46,.43,.38);
  for(const x of [-.084,.084])stall('orb','#ffd980',x,.93,.061,.048,.069,.045);
  stall('disk',gold,0,1.06,-.11,.51,.055,.49);
  stall('gem','#8ae6c9',-.26,.63,.12,.14,.2,.14);
 }
 for(const [kind,rows] of batches){
  const m=new T.InstancedMesh(geos[kind],new T.MeshStandardMaterial({roughness:.65}),rows.length);
  rows.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)});root.add(m);
 }
 function crown(){
  const group=new T.Group(),hat=new T.Group();root.add(group);group.add(hat);
  const metal=new T.MeshStandardMaterial({color:gold,metalness:.4,roughness:.23,emissive:'#a95000',emissiveIntensity:.55});
  function part(g,k,x,y,z,w,h,d,m=metal){const o=new T.Mesh(geos[k],m);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o}
  const marker=part(group,'ring',0,.49,0,1.52,1.52,1.52);marker.rotation.x=Math.PI/2;
  // Open circlet, raised rim, alternating gold points and inset jewels.
  const band=part(hat,'ring',0,0,0,.64,.64,2.5);band.rotation.x=Math.PI/2;
  const rim=part(hat,'ring',0,.18,0,.64,.64,1.35);rim.rotation.x=Math.PI/2;
  for(let i=0;i<7;i++){
   const a=i*2*Math.PI/7,x=Math.sin(a)*.60,z=Math.cos(a)*.60,h=i%2?.50:.69;
   const point=part(hat,'spire',x,.16+h*.5,z,.38,h,.38);point.rotation.y=a;
   part(hat,'orb',x,.16+h,z,.13,.13,.13);
  }
  const ruby=new T.MeshStandardMaterial({color:'#ec6eb0',metalness:.20,roughness:.24,emissive:'#b22d72',emissiveIntensity:.35});
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const jewel=part(hat,'gem',Math.sin(a)*.63,.10,Math.cos(a)*.63,.24,.32,.15,ruby);jewel.rotation.y=a}
  group.visible=false;return {group,hat,marker};
 }
 const trail=new T.InstancedMesh(geos.ring,new T.MeshBasicMaterial({color:gold,transparent:true,opacity:.84,depthWrite:false}),12);
 trail.count=0;trail.frustumCulled=false;root.add(trail);
 // One dynamic point cloud for sea spray, spores, snow, lanterns, embers and temple lights.
 const motes=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(44*5*3),3);
 const tint=new T.BufferAttribute(new Float32Array(xyz.count*3),3);
 const hues=['#bbffff','#ffc5fa','#ffffff','#ffe09d','#ff8844','#73ffe3'].map(c=>new T.Color(c));
 for(let i=0;i<xyz.count;i++){const c=hues[zone(nodes[i%44].id)];tint.setXYZ(i,c.r,c.g,c.b)}
 motes.setAttribute('position',xyz);motes.setAttribute('color',tint);geos.motes=motes;
 const mist=new T.Points(motes,new T.PointsMaterial({vertexColors:true,size:.135,transparent:true,opacity:.86,depthWrite:false}));mist.visible=legacyDecor;
 mist.frustumCulled=false;root.add(mist);let previous=-Infinity;
 function ambient(t){
  if(t-previous<66||(still&&previous!==-Infinity))return;
  previous=t;
  for(let i=0;i<xyz.count;i++){
   const n=nodes[i%44],k=zone(n.id),a=Math.atan2(n.x,n.z),r=4.8+Math.cos(i*2.14)*1.5;
   const u=(i*.373+t*(k===4?.00042:.00019))%1;
   const y=k===0?.6+Math.sin(u*Math.PI)*.7:k===2?6-5*u:k===4?3+3*u:1.4+1.6*Math.sin(u*Math.PI);
   xyz.setXYZ(i,n.x+r*Math.sin(a)+Math.sin(i+u*6),y,n.z+r*Math.cos(a)+Math.cos(i+u*6));
  }
  xyz.needsUpdate=true
 }
 const targets=[crown(),crown()];let state,finish=0;
 const podium=new T.Group();podium.name='Crown final ceremonial stage';podium.position.set(0,.74,21);podium.visible=false;root.add(podium);
 const podiumMat=new T.MeshStandardMaterial({color:'#70508e',metalness:.12,roughness:.53});
 const goldMat=new T.MeshStandardMaterial({color:'#f4c778',metalness:.36,roughness:.31});
 const stagePart=(geo,m,x,y,z,sx,sy,sz)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.receiveShadow=true;podium.add(o);return o};
 stagePart(geos.disk,podiumMat,0,-.29,0,1.14,.42,3.5);
 stagePart(geos.disk,goldMat,0,-.08,0,1.07,.14,3.24);
 stagePart(geos.disk,podiumMat,0,.18,0,1,.48,3);
 stagePart(geos.disk,goldMat,0,.44,0,1.01,.10,3.03);
 const stageRim=stagePart(geos.ring,goldMat,0,.49,0,.49,1.42,1);stageRim.rotation.x=Math.PI/2;
 // Two decorative lights remain below the player labels.
 const columns=[];
 for(const side of [-1,1]){const g=new T.Group();g.position.set(side*.47,-.08,-1.25);podium.add(g);const cap=new T.Mesh(geos.gem,goldMat);cap.position.y=.75;cap.scale.set(.10,.25,.30);g.add(cap);columns.push(cap);}
 const halo=new T.Mesh(geos.ring,new T.MeshBasicMaterial({color:gold,transparent:true,opacity:.8}));
 halo.rotation.x=-Math.PI/2;halo.visible=false;root.add(halo);
 // Transfer fixtures occupy the edges of existing stops, never create
 // extra walkable edges. Only the authoritative snapshot can open them.
 const gates=new Map();
 const transferThemes={
  3:{kind:'ferry',frame:'#946745',accent:'#7ee5dd'},
  11:{kind:'fairy',frame:'#735097',accent:'#e6a5ff'},
  16:{kind:'ice',frame:'#759fb9',accent:'#bceeff'},
  24:{kind:'tunnel',frame:'#927e97',accent:'#f1c777'},
  30:{kind:'lava',frame:'#513945',accent:'#ff925d'},
  40:{kind:'ancient',frame:'#718c79',accent:'#95e7c7'}
 };
 function makeGate(from){
  const n=nodes[from-1],theme=transferThemes[from];
  if(!n||!theme)return null;
  const group=new T.Group();group.name='Regional transfer / '+theme.kind;
  group.position.set(n.x,n.y??.34,n.z);group.rotation.y=n.yaw||0;root.add(group);
  const stone=new T.MeshStandardMaterial({color:theme.frame,roughness:.76});
  const trim=new T.MeshStandardMaterial({color:theme.accent,roughness:.48,metalness:.16});
  const signal=new T.MeshBasicMaterial({color:theme.accent,transparent:true,opacity:.85,depthWrite:false});
  const rim=new T.Mesh(geos.ring,signal);rim.rotation.x=-Math.PI/2;rim.position.y=.105;rim.scale.setScalar(1.19);group.add(rim);
  const markers=new T.Group();group.add(markers);
  function part(kind,mat,x,y,z,w,h,d,rz=0){
   const o=new T.Mesh(geos[kind],mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=rz;group.add(o);return o;
  }
  function beacon(kind,x,y,z,w,h,d){
   const o=new T.Mesh(geos[kind],signal);o.position.set(x,y,z);o.scale.set(w,h,d);markers.add(o);return o;
  }
  // Fixtures sit within the existing tile's edge. Clear central 2.1 units
  // and keep them below character height so labels and camera stay readable.
  for(const side of [-1,1]){
   const x=side*1.28;
   part('box',stone,x,.06,0,.20,.12,.48);
   if(theme.kind==='ferry'){
    part('disk',stone,x,.37,0,.20,.62,.20);part('ring',trim,x,.48,0,.17,.17,.17);beacon('orb',x,.76,0,.17,.17,.17);
   }else if(theme.kind==='fairy'){
    part('disk',stone,x,.23,0,.15,.36,.15);part('orb',trim,x,.50,0,.39,.16,.39);beacon('gem',x,.67,0,.14,.24,.14);
   }else if(theme.kind==='ice'){
    part('gem',trim,x,.38,0,.23,.66,.27,side*.16);beacon('gem',x,.75,0,.10,.23,.10);
   }else if(theme.kind==='tunnel'){
    part('box',stone,x,.34,0,.26,.62,.34);part('box',trim,x,.68,0,.35,.09,.40);beacon('orb',x,.83,0,.16,.16,.16);
   }else if(theme.kind==='lava'){
    part('disk',stone,x,.31,0,.24,.52,.24);part('ring',trim,x,.52,0,.18,.18,.18);beacon('gem',x,.75,0,.17,.29,.17);
   }else{
    part('box',stone,x,.36,0,.25,.66,.30);part('gem',trim,x,.73,0,.26,.27,.24);beacon('gem',x,.94,0,.12,.20,.12);
   }
  }
  return {group,rim,signal,markers,active:false};
 }
 if(!legacyDecor)for(const from of Object.keys(transferThemes).map(Number)){
  const gate=makeGate(from);if(gate){gates.set(from,gate);gate.group.visible=false;}
 }
 function refreshGates(links){
  // Preserve a dormant lava fixture when its server-controlled link closes.
  for(const gate of gates.values()){
   gate.active=false;gate.group.visible=false;
   gate.rim.visible=false;gate.markers.visible=false;
  }
  for(const {from,to} of links){
   if(!Number.isInteger(to)||to<1||to>nodes.length)continue;
   const gate=gates.get(from);if(!gate)continue;
   gate.active=true;gate.group.visible=true;gate.rim.visible=true;gate.markers.visible=true;
   gate.signal.color.set(colors[zone(to)]);
  }
  const lava=gates.get(30);
  if(lava&&links.length&&!lava.active)lava.group.visible=true;
 }
 const trophy=crown();trophy.group.visible=false;trophy.group.children[0].visible=false;
 const effects=combat(T,root,geos,nodes,still);
 let seq=null,burst=0,slot=null,effect=null,previousEconomy=null,lastMatch=null;
 const fx=new T.Group();fx.visible=false;root.add(fx);
 const fxMat=new T.MeshBasicMaterial({color:gold,transparent:true,opacity:.78,depthWrite:false});
 const fxRing=new T.Mesh(geos.ring,fxMat);fxRing.rotation.x=-Math.PI/2;fx.add(fxRing);
 const fxBits=Array.from({length:10},()=>{const o=new T.Mesh(geos.gem,fxMat);fx.add(o);return o});
 // Reuse a fixed pool across all ten cards. Coordinates are local to the caster.
 const props=new T.Group();props.visible=false;root.add(props);
 const paints=['#ffcf63','#7246a5','#9ceaff','#fff2c0'].map(color=>new T.MeshStandardMaterial({color,roughness:.32,metalness:.32}));
 const pool=Array.from({length:24},()=>{const o=new T.Mesh(geos.box,paints[0]);props.add(o);return o});
 const delta=new T.Vector3();
 function drawCard(t,pawn,network){
  const cue=state.cardCue,u=cue?(t-cue.start)/1200:-1,id=cue?.id;
  pawn=cue&&network?.getPawn(cue.slot);
  props.visible=!!pawn&&state.connected&&(state.phase==='await-roll'||state.phase==='moving')&&cue.turn===state.turn&&Number.isInteger(id)&&!still&&!finish&&u>=0&&u<1;
  if(!props.visible)return;
  props.position.copy(pawn.position);
  const target=cue.target!=null?network?.getPawn(cue.target):null;
  if(target)delta.subVectors(target.position,pawn.position);else delta.set(0,0,0);
  const a=u*Math.PI*2,h=1.72+.82*Math.sin(a/2),s=Math.min(1,u*8,(1-u)*8);
  let used=0;
  function part(k,m,x,y,z,w,b=w,d=w,rx=0,ry=0,rz=0){
   const o=pool[used++];o.visible=true;o.geometry=geos[k];o.material=paints[m];
   o.position.set(x,y,z);o.scale.set(w*s,b*s,d*s);o.rotation.set(rx,ry,rz);
  }
  if(cue.blocked&&target&&u>.62){
   const f=Math.min(1,(u-.62)/.38);
   for(let i=0;i<3;i++)part('ring',2,delta.x,delta.y+.65+i*.36,delta.z,.82+.13*f,.82+.13*f,.82+.13*f,Math.PI/2,0,a);
  }else if(id===0||id===7){
   for(let i=0;i<(id===0?2:3);i++){
    const x=(i-(id===0?.5:1))*.82,angle=id===0?a*(i?1:-1):0;
    part('box',0,x,h,0,.64,.64,.64,0,angle);
    const count=id===0?i+1:i+4;
    for(let j=0;j<count;j++){
     const dx=j===4&&count===5?0:j%2?.16:-.16,dy=j===4&&count===5?0:Math.floor(j/2)*.29-.15;
     part('orb',1,x+dx*Math.cos(angle)+.33*Math.sin(angle),h+dy,.33*Math.cos(angle)-dx*Math.sin(angle),.095);
    }
   }
  }else if(id===1){
   const launch=Math.max(0,(u-.24)/.76),y=.72+launch*2.7,z=.45+launch*.65;
   part('disk',3,0,y,z,.49,1.04,.49,.22);part('spire',1,0,y+.72,z+.14,.52,.53,.52,.22);
   part('gem',0,0,y-.59,z-.11,.29,.50+.18*Math.sin(6*a),.29,.22);
   for(const x of [-.3,.3])part('box',1,x,y-.32,z,.16,.42,.19,.22);
  }else if(id===2){
   const f=Math.min(1,u*1.6);
   for(let i=0;i<5;i++){
    const b=a+i*1.257;
    part('gem',2,delta.x*f+Math.cos(b)*.54,1+delta.y*f+Math.sin(f*Math.PI)*2,delta.z*f+Math.sin(b)*.54,.34,1,.34,0,b,.3);
   }
  }else if(id===3||id===4||id===6){
   for(let i=0;i<3;i++)part('ring',id===4?2:id===6?0:1,0,.5+i*.57,0,.94,.94,.94,Math.PI/2+.24*Math.sin(a+i),0,a);
   if(id===3)part('ring',2,delta.x,delta.y+1,delta.z,1,1,1,0,a);
  }else if(id===5){
   for(let i=0;i<9;i++){
    const f=Math.min(1,Math.max(0,u*1.65-i*.08));
    part('disk',0,delta.x*(1-f),1+delta.y*(1-f)+2*Math.sin(Math.PI*f),delta.z*(1-f),.34,.07,.34,1.2,a+i);
   }
  }else if(id===16){
   const f=Math.min(1,Math.max(0,(u-.32)/.30)),yaw=Math.atan2(delta.x,delta.z);
   if(u<.64)for(let i=0;i<7;i++){
    const q=f*(1-i*.095),r=.42-i*.035;
    part('ring',i%2?0:3,delta.x*q,.72+delta.y*q+.42*Math.sin(q*Math.PI),delta.z*q,r,r,r,0,yaw);
   }
  }else if(id===17){
   for(let i=0;i<12;i++){
    const b=a+i*Math.PI/6;
    part('gem',i%2?2:3,.86*Math.sin(b),.2+u*1.6,.86*Math.cos(b),.23,.85,.23,0,b,.28);
   }
  }else if(id===10||id===13){
   // Short wind-up, arcing flight, then a radial burst against the target.
   const f=Math.min(1,Math.max(0,(u-.13)/.49)),x=delta.x*f,y=1.3+delta.y*f+Math.sin(Math.PI*f)*2,z=delta.z*f;
   if(f<1){
    part('gem',id===10?0:1,x,y,z,.62,.82,.62,a,a);
    part('ring',3,x,y,z,.5,.5,.5,a,a);
   }else for(let i=0;i<10;i++){
    const angle=i*.628,r=(u-.62)*4;
    part('gem',i%2?0:3,x+Math.sin(angle)*r,y+Math.sin(angle*3)*r,z+Math.cos(angle)*r,.2,.44,.2,a,angle);
   }
  }else if(id===12){
   for(let i=0;i<5;i++){
    const b=a+i*1.257;
    for(const w of [.09,.39])part('box',2,Math.cos(b)*.7,2.5*u,Math.sin(b)*.7,w,.48-w,.09,0,b);
   }
  }else if(id===14||id===15){
   for(let i=0;i<4;i++){
    const r=id===14?.3+u*(4+i):.45+(1-u)*.65;
    part('ring',i%2?2:0,0,id===14?.32+i*.18:.24+i*.56,0,r,r,r,Math.PI/2,0,a);
   }
  }else if(id===8||id===11){
   for(const sign of [-1,1])for(let i=-3;i<=3;i++)part('spire',i%2?0:1,i*.19,.3,sign*(.5-.4*u),.2,.36,.2,-sign*u,0);
  }else{
   part('box',1,0,h,0,.93,.68,.88,0,0,.09*Math.sin(a*5));
   part('box',0,0,h+.42+u*.72,0,1,.18,.95,0,0,u*.55);
   part('gem',2,0,h+.4+u*.35,0,.42,.7,.42,0,a);
  }
  for(let i=used;i<pool.length;i++)pool[i].visible=false;
 }
 function drawEffect(t,pawn){
  const u=(t-burst)/1350;
  fx.visible=!!pawn&&!!effect&&!still&&!finish&&u>=0&&u<1;
  if(!fx.visible)return;
  fx.position.copy(pawn.position);fxMat.color.set(effect.color);fxMat.opacity=Math.min(1,u*6)*(1-u)*.9;
  const radius=effect.kind==='shield'?.95: .48+u*.92;
  fxRing.position.y=effect.kind==='shield'?.95:.20+u*.65;
  fxRing.scale.setScalar(radius);fxRing.rotation.x=effect.kind==='shield'?Math.PI/2-u*.35:Math.PI/2;
  fxBits.forEach((o,i)=>{
   const a=i*Math.PI*2/fxBits.length+t*.0025;
   const h=effect.kind==='rise'?u*2.2+i*.035:effect.kind==='crown'?1.6+.6*u:effect.kind==='crystal'?.40+(i%3)*.43:.65+Math.sin(a*2)*.35;
   o.position.set(Math.cos(a)*radius,h,Math.sin(a)*radius);o.rotation.set(a,t*.003+i,0);o.scale.setScalar((.07+.10*(1-u))*(effect.kind==='crystal'?1.45:1));
  });
 }
 const chaosLight=new T.PointLight('#f579bc',0,65);chaosLight.position.set(0,13,0);root.add(chaosLight);
 const confetti=new T.InstancedMesh(geos.box,new T.MeshBasicMaterial({color:'#ffffff'}),110);confetti.visible=false;confetti.frustumCulled=false;for(let i=0;i<110;i++)confetti.setColorAt(i,new T.Color(colors[i%6]));root.add(confetti);
 return {state(s){
  // The sync client mutates its stats object in place; keep an independent
  // economy reference and clear event history across a disconnect or match change.
  const previous=s.connected&&s.matchId===lastMatch?previousEconomy:null;
  lastMatch=s.matchId;previousEconomy=s.connected?s.economy:null;state=s;refreshGates(s.economy.links??[]);
  if(seq!==s.economy.serial){
   effect=crownEffect(previous,s.economy);seq=s.economy.serial;
   if(Number.isInteger(s.economy.itemCue)&&!s.cardCue&&effect?.kind!=='crown')effect=null;
   if(effect?.kind==='crown'&&!s.crownCue)effect=null;
   burst=previous&&effect?(effect.kind==='crown'?s.crownCue?.start:s.cardCue?.start)??performance.now():-10000;
   slot=effect?.kind==='crown'?(s.crownCue?.slot??s.activeSlot):(s.cardCue?.slot??s.activeSlot);
   halo.material.color.set(effect?.color??(s.economy.used?'#e5a4ff':gold));
  }
  if(!s.connected){effect=null;burst=-10000;props.visible=false;fx.visible=false;halo.visible=false;}
  chaosLight.intensity=s.economy.chaos?250:0;
  targets.forEach(({group},i)=>{const n=nodes[s.economy.crowns[i]-1];group.visible=!!n;if(n){if(group.userData.id!==n.id)group.userData.born=performance.now();group.userData.id=n.id;group.position.set(n.x,(n.y??.34)-.34,n.z)}});
  if(s.phase==='finished'&&!finish)finish=performance.now();else if(s.phase!=='finished')finish=0;
 },update(t,network,camera,controls){
  if(!state)return;ambient(t);effects.frame(t,network,state,camera);
  const m=state.motion;
  trail.count=0;
  if(m&&network){
   const step=(network.clock(t)-m.moveAt-(m.pausedMs||0)-(m.fork?Math.max(0,Math.min(network.clock(t),m.fork.until)-m.fork.at):0))/m.stepMs;
   for(let i=0;i<m.path.length&&i<=step;i++){
    const n=nodes[m.path[i]-1],size=still?1.15:1+.25*Math.min(1,step-i);
    dummy.position.set(n.x,.47+((n.y??.34)-.34),n.z);dummy.rotation.set(Math.PI/2,0,0);dummy.scale.setScalar(size);dummy.updateMatrix();
    trail.setMatrixAt(trail.count++,dummy.matrix);
   }
   trail.instanceMatrix.needsUpdate=true
  }
  targets.forEach(({hat,group,marker})=>{if(!group.visible||finish)return;const age=Math.max(0,t-group.userData.born),appear=still?1:Math.min(1,Math.max(.01,age/650));
   hat.rotation.y=still?0:t*.0015;hat.position.y=2.65+(still?0:.21*Math.sin(t*.003));hat.scale.setScalar(appear);
   const pulse=still?0:Math.sin(t*.0035);marker.scale.setScalar(1.48+.065*pulse);
  });
  const u=(t-burst)/1100;const pawn=slot!=null&&network?.getPawn(slot);
  halo.visible=!!pawn&&!still&&u>=0&&u<1&&!finish;
  if(halo.visible){halo.position.copy(pawn.position);halo.position.y+=.15+u*1.9;halo.scale.setScalar(.6+u);halo.material.opacity=1-u}
  for(const gate of gates.values())if(gate.active){
   const pulse=still?0:Math.sin(t*.0035);
   gate.rim.scale.setScalar(1.19+.045*pulse);gate.signal.opacity=.78+.10*pulse;
   gate.markers.rotation.y=0;
  }
  const award=state.crownCue,recipient=award&&network?.getPawn(award.slot),celebration=award?(t-award.start)/1800:-1;
  trophy.group.visible=!!recipient&&state.connected&&!still&&!finish&&celebration>=0&&celebration<1;
  if(trophy.group.visible){
   trophy.group.position.copy(recipient.position);
   const head=(recipient.userData.label?.position.y??2.2)-.25;
   const rise=Math.sin(Math.PI*Math.min(1,celebration*1.3));
   trophy.hat.position.y=head+.48+1.22*rise;
   trophy.hat.rotation.y=celebration*Math.PI*2;
   // Scale the crown, not the anchor group: the trophy must remain above the head.
   trophy.group.scale.setScalar(1);
   trophy.hat.scale.setScalar(.76*Math.min(1,celebration*9,(1-celebration)*8));
  }
  drawCard(t,pawn,network);drawEffect(t,pawn);
  if(finish){podium.visible=false;confetti.visible=false;for(const target of targets)target.group.visible=false;}
 },dispose(){effects.dispose();root.removeFromParent();paints.forEach(m=>m.dispose());root.traverse(o=>{o.material?.dispose();o.dispose?.()});Object.values(geos).forEach(g=>g.dispose())}};
}

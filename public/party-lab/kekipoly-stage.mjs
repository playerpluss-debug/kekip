import {auditorium} from './arcade-art.mjs?v=arc3';
import {buildHallSet} from './crown-hall-sets.mjs';
// The base set is procedural. Hardware instancing keeps the scenery in a few draws.
export const palettes={
 reflex:['#171f30','#c7ab86','#ffe2ad'],color:['#18353e','#9ec7c2','#e2eae3'],
 length:['#16283a','#68cbff','#ffc879'],timing:['#251833','#f8c575','#fff2cf'],
 luck:['#391738','#fc789b','#ffdf7b'],glass:['#091637','#70deff','#ba95ff'],
 fishing:['#135569','#fff7a1','#9effef'],monster:['#422768','#ffb660','#dbffff'],
 balance:['#261f45','#f5ac65','#fbdaba'],ice:['#102946','#8effdb','#d1eeff']
};
// Lighting never conveys an unrevealed answer or an elapsed-time cue.
export function hallAtmosphereProfile(kind){
 const staticCue=['reflex','color','length','timing'].includes(kind);
 const profiles={reflex:[24,22,0],color:[20,23,0],length:[25,24,0],timing:[24,24,0],luck:[29,26,22],glass:[34,31,20],balance:[29,29,24],ice:[32,30,28]};
 const [intensity,range,particles]=profiles[kind]??[24,24,0];
 return {staticCue,intensity,range,particles,interval:staticCue?Infinity:66};
}
// Draw at logical coordinates into a denser backing store; gameplay dimensions stay unchanged.
export function sharpCanvas(canvas,w,h){
 const factor=Math.min(2,2048/Math.max(w,h));canvas.width=Math.round(w*factor);canvas.height=Math.round(h*factor);
 const ctx=canvas.getContext('2d');ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);return ctx;
}
export function sharpTexture(T,canvas){
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;return tex;
}
function batch(T,scene,geometry,rows,glow=false){
 const material=glow?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.59,metalness:.22});
 const mesh=new T.InstancedMesh(geometry,material,rows.length),o=new T.Object3D();
 rows.forEach(([c,x,y,z,w,h,d,rx=0,ry=0,rz=0],i)=>{
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(c));
 });
 mesh.computeBoundingSphere();scene.add(mesh);return mesh;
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
// A small authored SRGB gradient is shared by all mini-game backgrounds.
// No images loaded from external services; it never overlays gameplay signals.
export function hallBackdrop(T,kind){
 const base=palettes[kind][0],rgb=[1,3,5].map(i=>parseInt(base.slice(i,i+2),16)),w=64,h=128,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/(w-1),v=y/(h-1),center=1-Math.min(1,Math.hypot((u-.5)*1.65,(v-.62)*1.12));
  const gain=.53+.58*center+.12*v,offset=(y*w+x)*4;
  for(let c=0;c<3;c++)data[offset+c]=Math.round(Math.max(0,Math.min(255,rgb[c]*gain+9*center)));
  data[offset+3]=255;
 }
 const tex=new T.DataTexture(data,w,h,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
}
export function decorate(T,scene,kind){
 const offset=scene.children.length;
 const [bg,c,gold]=palettes[kind],rows=[],marks=[],rings=[];
 const originalBackground=scene.background;const backdrop=hallBackdrop(T,kind);scene.background=backdrop;if(scene.fog)scene.fog.color.set(bg);
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const profile=hallAtmosphereProfile(kind);
 const light=new T.PointLight(profile.staticCue?'#f4e8db':c,profile.intensity*.72,profile.range,2);light.position.set(-5,6,-5);scene.add(light);
 const rim=new T.DirectionalLight(profile.staticCue?'#e7efff':c,.44);rim.position.set(5,6,-8);scene.add(rim);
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
  for(let i=0;i<15;i++)box(['#4f6674','#66677a','#746578','#527777'][i%4],(i-7)*1.6,1,-10,1.45,4+Math.cos(i)*2,.45,0,.1,.07);
 }else{
  for(let i=0;i<17;i++){const x=(i-8)*1.3;box('#543459',x,1.2,-9,.77,4,.8);gem(gold,x,3.7,-9,.22,.42,.22)}
  for(const x of [-9,9])rings.push([c,x,3,-6,2.3,2.3,2.3]);
 }
 // Each silhouette uses the existing instance batches. Keep timed cues motionless.
 for(const side of [-1,1]){
  if(kind==='length'){
   // Surveyor's brass calipers flanking the measuring wall.
   box(gold,side*6.35,3.72,-5.2,.12,6.84,.2);
   for(const y of [1,6.5])box(c,side*6.74,y,-5.2,.95,.36,.3,0,0,side*.25);
  }else if(kind==='color'){
   box('#b2dacc',side*3.81,3.7,-5.68,.11,7.13,.19);
  }else if(kind==='timing'){
   for(let j=0;j<7;j++)box(gold,side*(6.6+j*.49),1.1,-5.2,.27,1.2+j*.4,.33);
  }else if(kind==='glass'){
   for(let j=0;j<8;j++)box(c,side*5,1.8+Math.abs(3.5-j)*.32,-j*2.65,.08,.08,2.7,j<4?-.12:.12);
  }else if(kind==='ice'){
   for(let j=0;j<18;j++)box(j%2?'#84e2ce':'#9ea9ff',side*(j+.5),4+1.5*Math.sin(j*.38),-16,.94,1+1.2*Math.sin(j*.38)**2,.15,0,0,.16);
  }else if(kind==='luck'){
   for(let j=0;j<5;j++)gem(j%2?gold:c,side*(4+j),3+Math.cos(j),-8,.56,.78,.3,0,0,side*.3);
  }else if(kind==='balance'){
   for(let j=0;j<8;j++)box(gold,side*10,-3-j*.6,0,.32,.56,.32,0,j*.6);
   gem(c,side*10,-8,0,1,1.5,1);
  }else for(let j=0;j<6;j++)box(j%2?gold:c,side*8.6,.75+j*.81,-4.8,1.6,.18,.18,0,0,side*.32);
 }
 // Architectural depth outside the playable footprint. Instanced repeated geometry,
 // no collisions, no new lights per prop and no changes to cameras or game rules.
 const structures=[],columns=[],arches=[],trim=[],crystals=[];
 const dark=kind==='ice'?'#344e65':kind==='glass'?'#252d54':kind==='luck'?'#54304e':'#362b4b';
 const stone=kind==='ice'?'#64869d':kind==='glass'?'#53628b':kind==='luck'?'#825473':'#66577d';
 const pillar=(x,y,z,w,h,d)=>{columns.push([stone,x,y,z,w,h,d]);structures.push([dark,x,y-h/2+.14,z,w*2.6,.28,d*2.6]);structures.push([stone,x,y+h/2,z,w*2.25,.19,d*2.25]);trim.push([c,x,y+h/2+.13,z,w*1.9,.055,d*1.9])};
 const arch=(x,y,z,r,ry=0)=>{arches.push([stone,x,y,z,r,r,r,0,ry]);trim.push([gold,x,y+r+.03,z,.32,.12,.25,0,ry])};
 if(kind==='glass'){
  for(const side of [-1,1])for(let i=0;i<7;i++){
   const z=3-i*4.4,x=side*7.5;
   pillar(x,-2.5,z,.34,7,.34);structures.push([dark,x,-5.7,z,2.2,.48,2.9]);
   structures.push([stone,x,-.25,z,.9,.36,.9]);crystals.push([c,x,.5,z,.38,1.1,.38,.10,i*.8]);
   if(i%2===0){structures.push([dark,x,-3.2,z-1.8,.52,.36,3.6]);trim.push([c,x,-3.0,z-1.8,.10,.04,3.4])}
  }
  for(let i=0;i<5;i++){const z=1-i*5.6;structures.push([dark,0,-7.1,z,14,.44,2.1]);structures.push([stone,0,-6.85,z,12.4,.12,1.55]);}
 }else if(kind==='ice'||kind==='balance'){
  for(let i=0;i<20;i++){
   const a=i*Math.PI/10,r=kind==='ice'?16:13.5,x=Math.sin(a)*r,z=Math.cos(a)*r,y=kind==='ice'?-3.3:-5.3;
   structures.push([dark,x,y-.75,z,2.5,.55,2.1,0,a]);pillar(x,y+.25,z,.27,2.1+(i%3)*.35,.27);
   if(kind==='ice'){crystals.push([i%3?c:'#e1f6ff',x,y+2.0,z,.52,1.65,.51,.12,a]);crystals.push([stone,x+.55,y+.48,z,.46,.8,.4,.28,a]);}
   else{arches.push([stone,x,y+1.2,z,.83,.83,.83,0,a]);trim.push([gold,x,y+2.15,z,.24,.10,.24]);}
   const mid=a+Math.PI/20;structures.push([stone,Math.sin(mid)*r,y-.48,Math.cos(mid)*r,.16,.20,3.7,0,mid+Math.PI/2]);
  }
  const r=kind==='ice'?17:14.5;arches.push([dark,0,-5.8,0,r,r,r,Math.PI/2]);
 }else{
  // Recessed back-wall arcades with pilasters and side wings, clear of screen and avatars.
  const z=kind==='luck'?-9.7:-10.9;
  for(const side of [-1,1]){
   for(let i=0;i<4;i++){
    const x=side*(7.2+i*2.15);
    structures.push([dark,x,1.8,z,2.04,5.5,.48]);structures.push([stone,x,1.05,z+.28,1.65,1.48,.12]);
    pillar(x-1.03,2.0,z+.53,.13,5.9,.15);arch(x,3.5,z+.56,.84);
    structures.push([dark,x,3.5,z+.31,1.32,1.72,.16]);trim.push([c,x,3.1,z+.48,.65,.065,.065]);trim.push([gold,x,3.95,z+.48,.14,.65,.07]);
    structures.push([stone,x,4.78,z+.45,1.8,.19,.45]);
   }
   for(let i=0;i<5;i++){const zz=-7.7+i*2.65,x=side*11.8;pillar(x,1.35,zz,.23,3.25,.23);structures.push([dark,x,2.7,zz,.45,.25,2.45]);trim.push([c,x,2.85,zz,.12,.055,2.14]);}
  }
  structures.push([dark,0,5.65,z,29,.36,.72]);trim.push([gold,0,5.91,z+.38,28.9,.065,.09]);
  if(kind==='reflex'||kind==='color'){for(let i=0;i<12;i++){const x=(i-5.5)*2.1;structures.push([stone,x,6.15,z,.82,.66,.5]);trim.push([kind==='color'?['#76d4cb','#dd96c8','#83baf7'][i%3]:c,x,6.43,z+.31,.62,.08,.08]);}}
  if(kind==='length'||kind==='timing'){for(const x of [-12.5,12.5]){arch(x,5.3,z+.58,1.7);crystals.push([gold,x,5.3,z+.62,.18,1.1,.18]);}}
  if(kind==='luck'){for(const x of [-12,12]){pillar(x,2.4,z+2,.47,5.1,.47);crystals.push([gold,x,5.6,z+2,.46,.72,.46]);}}
 }
 if(structures.length)batch(T,scene,new T.BoxGeometry(),structures);
 if(columns.length)batch(T,scene,new T.CylinderGeometry(1,1,1,12),columns);
 if(arches.length)batch(T,scene,new T.TorusGeometry(1,.065,8,40),arches);
 if(trim.length)batch(T,scene,new T.BoxGeometry(),trim,true);
 if(crystals.length)batch(T,scene,new T.OctahedronGeometry(),crystals);
 // Playfield markings share the existing instance batches. Never move or
 // flash around the signal, color puzzle, length samples or timer.
 for(const sign of [-1,1]){
  if(kind==='reflex'){
   for(let j=0;j<9;j++){
    const x=sign*(5.8+.33*j);
    box(gold,x,.06,-1+j*.85,.08,.028,1.25);
   }
  }else if(kind==='length'){
   for(let j=0;j<21;j++){
    box(j%5?c:gold,sign*5.32,.53+j*.265,-5.16,j%5?.2:.52,.046,.08);
    box('#54799b',sign*(j*.45),.026,1,.016,.016,12);
   }
  }else if(kind==='timing'){
   for(const size of [1.3,1.65])rings.push([gold,sign*6,3.2,-4.9,size,size,size]);
   for(let j=0;j<16;j++){
    const a=j*Math.PI/8;
    box('#d89d60',sign*6+1.7*Math.sin(a),3.2+1.7*Math.cos(a),-4.9,.22,.38,.18,0,0,-a);
   }
  }else if(kind==='glass'){
   for(let j=0;j<8;j++){
    const x=sign*3.65,z=-2.65*(j+1);
    box('#264f77',x,-.18,z,.35,.18,2.3);
    for(let k=0;k<=j;k++)box(gold,x,-.076,z+.82-k*.23,.21,.025,.09);
   }
  }else if(kind==='luck'){
   for(let j=0;j<10;j++){
    const x=sign*(j+.5)*.86;
    box(j%2?'#7d295b':'#481f49',x,3.72,-7.68,.86,8,.44);
    gem(gold,x,5-.65*Math.cos(j*.7),-7.38,.16,.28,.17);
   }
  }else if(kind==='balance'){
   for(let j=0;j<12;j++){
    const a=j*Math.PI/12;
    box(j%3?c:gold,sign*8.6*Math.cos(a),-1.4,sign*8.6*Math.sin(a),1.25,.28,.48,0,-a);
   }
  }else if(kind==='ice'){
   for(let j=0;j<12;j++){
    const a=j*Math.PI/12;
    gem('#598cac',sign*10.2*Math.cos(a),-2.45,sign*10.2*Math.sin(a),1.8,1.3,1.5,.26,a);
   }
  }
 }
 buildHallSet(kind,{box,gem,rings,c,gold});
 // Separate silhouettes and motion rhythms for each hall.
 const tempo={reflex:2.6,color:1.1,length:.75,timing:Math.PI,luck:1.9,glass:.65,balance:1.35,ice:1.65}[kind];
 const systems=[];
 if(rows.length)systems.push(batch(T,scene,new T.BoxGeometry(),rows));
 if(marks.length)systems.push(batch(T,scene,new T.OctahedronGeometry(),marks,true));
 if(rings.length)systems.push(batch(T,scene,new T.TorusGeometry(1,.019,6,64),rings,true));
 const particles=profile.particles?sparks(T,scene,profile.particles,kind==='ice'?'#d1eeff':c):null;let last=null;
 const props=scene.children.slice(offset),details=auditorium(T,scene,kind);
 animate.dispose=()=>{details.dispose();
  for(const o of props){o.removeFromParent();o.geometry?.dispose();o.material?.dispose();o.dispose?.()}
  props.length=0;scene.background=originalBackground;backdrop.dispose();
 };
 return animate;
 function animate(ms){
  details.update(still||profile.staticCue?0:ms*.001);
  if(last!==null&&(still||profile.staticCue||ms-last<profile.interval))return;last=ms;
  // A still sample is identical regardless of the timestamp at first render.
  const t=still||profile.staticCue?0:ms*.001;light.intensity=profile.intensity*.72;
  light.position.x=-5;
  if(kind==='balance')systems.at(-1).rotation.y=t*.12;
  if(kind==='ice')systems[0].rotation.y=t*.012;
  if(kind==='luck')systems[0].position.y=.16*Math.sin(t*tempo);
  if(kind==='glass')systems[1].position.y=.12*Math.sin(t*tempo);
  particles?.((i,a)=>{const angle=i*2.4+t*.08,r=10+i%5,f=(i*.317+t*.12)%1;
   a.setXYZ(i,r*Math.sin(angle),kind==='ice'?6-f*8:f*6-2,kind==='glass'?2-i*.55:r*Math.cos(angle))});
 };
}

// Bounded, world-space response to public hall events. One instance buffer
// for eight seats. No client prediction of a hidden colour or time signal.
export function hallAction(T,scene,kind){
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const geom=new T.OctahedronGeometry(1),ink=new T.MeshBasicMaterial({toneMapped:false});
 const shards=new T.InstancedMesh(geom,ink,96),dummy=new T.Object3D(),at=new T.Vector3(),tint=new T.Color();
 shards.frustumCulled=false;shards.visible=false;scene.add(shards);
 const hits=new Map(),colors={reflex:'#ffda7f',length:'#72eaff',color:'#fff3bb',timing:'#ffc879',ice:'#adfaff',balance:'#ffb25f',glass:'#91dfff',luck:'#ff7b95'};
 // Contact shadows give the avatars weight on stationary stations and
 // moving floors without relying on the main board's shadow-map budget.
 const size=48,pixels=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const r=Math.hypot((x+.5-size/2)/(size/2),(y+.5-size/2)/(size/2)),i=4*(y*size+x);
  pixels[i]=pixels[i+1]=pixels[i+2]=15;pixels[i+3]=Math.round(115*Math.max(0,1-r*r)**2);
 }
 const shadowTexture=new T.DataTexture(pixels,size,size,T.RGBAFormat);
 shadowTexture.minFilter=shadowTexture.magFilter=T.LinearFilter;shadowTexture.needsUpdate=true;
 const shadowGeo=new T.PlaneGeometry(1.65,1.25),shadowMat=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const shadows=Array.from({length:8},()=>{const m=new T.Mesh(shadowGeo,shadowMat);m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=1;return m});
 function ground(slot,pawn,y,show=true){
  const m=shadows[slot];if(!m||!pawn?.parent||!show||!pawn.visible)return;
  if(m.parent!==pawn.parent)pawn.parent.add(m);m.position.set(pawn.position.x,y,pawn.position.z);m.visible=true;
 }
 function resetShadows(){for(const m of shadows){m.visible=false;m.removeFromParent();}}
 function contact(slot,object,power,endpoint,reaction){
  if(still||!object||!(power>0))return;
  object.getWorldPosition(at);
  const celebration=reaction==='winner'||reaction==='safe';
  const x=at.x,y=at.y+(endpoint?1.15:celebration?1.65:.1),z=at.z;
  const hue=celebration?(reaction==='winner'?'#ffce55':'#7bfcd6'):colors[kind];
  for(let i=0;i<12&&shards.count<96;i++){
   const a=i*Math.PI/6,r=power*(.46+i%4*.24);
   if(endpoint){
    const t=Math.max(0,Math.min(1,power-i*.021));
    // Trails converge on the selected surface, never a hidden answer.
    const arc=Math.sin(Math.PI*t),phase=t*12+i*Math.PI;
    const dx=kind==='timing'?.19*Math.cos(phase):kind==='color'?.09*Math.sin(a):0;
    const dy=kind==='length'?.38:kind==='reflex'?1.7:kind==='timing'?.88+.19*Math.sin(phase):1.1;
    dummy.position.set(x+(endpoint.x-x)*t+arc*dx,y+(endpoint.y-y)*t+arc*dy,z+(endpoint.z-z)*t);
   }else{
    const age=1-power,arc=Math.sin(Math.PI*age);
    let radius=r,height=power*(.18+i%5*.22);
    if(kind==='balance'){radius=.24+age*1.55;height=.10+.12*arc;}
    if(kind==='glass'){radius=.24+age*(.7+i%3*.29);height=.06+arc*(.35+i%4*.16);}
    if(kind==='ice'){radius=.32+age*1.08;height=.06+arc*(.12+i%3*.16);}
    if(kind==='luck'&&celebration){radius=.42+.32*age;height=age*.8+arc*.45;}
    dummy.position.set(x+Math.sin(a)*radius,y+height,z+Math.cos(a)*radius);
   }
   const s=endpoint ? .16-i*.009:.084*power;
   dummy.scale.set(s,s*(kind==='ice'?4:kind==='balance'?2.6:1.95),s);
   if(kind==='balance')dummy.rotation.set(Math.PI/2,a,0,'YXZ');
   else dummy.rotation.set(a+power,0,a);dummy.updateMatrix();
   shards.setMatrixAt(shards.count,dummy.matrix);shards.setColorAt(shards.count++,tint.set(i%3?hue:'#ffffff'));
  }
 }
 function launch(slot,from,to){
  if(!still&&from)hits.set(slot,{from,to,at:performance.now()});
 }
 function draw(){
  const now=performance.now();
  for(const [slot,h] of hits){
   const v=(now-h.at)/430;
   if(v>=1||!h.from.parent)hits.delete(slot);
   else contact(slot,h.from,Math.min(1,v*1.3),h.to);
  }
  shards.visible=shards.count>0;
  if(shards.visible){shards.instanceMatrix.needsUpdate=true;shards.instanceColor.needsUpdate=true}
 }
 return {contact,launch,draw,ground,begin(){shards.count=0;for(const m of shadows)m.visible=false},reset(){hits.clear();shards.visible=false;resetShadows()},dispose(){hits.clear();resetShadows();shadowGeo.dispose();shadowMat.dispose();shadowTexture.dispose();shards.removeFromParent();shards.dispose();geom.dispose();ink.dispose()}};
}

// Split a single authoritative image into independently framed pieces without
// resampling the puzzle or changing its raycast surface.
export function reliefFaces(T,scene,screen,columns,rows,top=0,bottom=1){
 const {width:w,height:h}=screen.geometry.parameters,pieces=[];
 const v=(bottom-top)/rows;
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
  const g=new T.PlaneGeometry(w/columns-.015,h*v-.015),uv=g.attributes.uv;
  for(let n=0;n<uv.count;n++)uv.setXY(n,(i+uv.getX(n))/columns,1-top-(j+1-uv.getY(n))*v);
  const face=new T.Mesh(g,screen.material);
  face.position.copy(screen.position);face.position.x+=w*((i+.5)/columns-.5);
  face.position.y+=h*(.5-top-(j+.5)*v);face.position.z+=.034;
  scene.add(face);pieces.push(face);
 }
 const depth=screen.position.z+.034,side=new T.MeshStandardMaterial({color:columns===1?0xbf8345:0x437474,roughness:.43});
 const block=new T.BoxGeometry(w/columns-.024,h*v-.024,.27);
 const plungers=pieces.map(p=>{const o=new T.Mesh(block,side);o.position.copy(p.position);o.position.z-=.14;scene.add(o);return o});
 let selected=-1,pressed=0,question=null;
 return {pieces,press(index,token){selected=index;question=token;pressed=performance.now()},show(active,token){
  const u=Math.min(1,(performance.now()-pressed)/340);
  if(!active||question!==token||u>=1)selected=-1;
  for(const [i,p] of pieces.entries()){
   const push=i===selected?.23*Math.sin(Math.PI*Math.sqrt(u)):0;
   p.position.z=depth+push;
   const o=plungers[i];o.visible=active;o.position.z=p.position.z-.14;
  }
  screen.visible=!active||top>0;
  for(const p of pieces)p.visible=active;
 },dispose(){side.dispose();block.dispose();for(const o of plungers)o.removeFromParent();for(const p of pieces){p.removeFromParent();p.geometry.dispose()}}};
}

import {gallery} from './arcade-art.mjs?v=arc3';
import * as engine from './kekipoly-field.js';
export const api=engine.default??globalThis.kekipolyField;
const {piers,towers,cars}=api;
const {sin,cos,PI}=Math;
export function fieldArt(T,lake){
 const scene=new T.Scene(),sky=lake?0xffe9bf:0xffd5b2;
 scene.background=new T.Color(sky);scene.fog=new T.Fog(sky,32,63);
 const sun=new T.DirectionalLight(0xffedcf,2.05);sun.position.set(-8,15,6);
 scene.add(sun,new T.HemisphereLight(0xfff6ed,0x91aec9,1.83));
 const geo={
  plank:new T.BoxGeometry(),orb:new T.SphereGeometry(.5,12,8),stone:new T.DodecahedronGeometry(.53),
  pine:new T.ConeGeometry(.5,1,9),drum:new T.CylinderGeometry(.5,.5,1,12),
  gem:new T.OctahedronGeometry(.6),hoop:new T.TorusGeometry(.48,.022,6,32),
  shade:new T.CircleGeometry(.5,24)
 };
 const mats=new Map(),batches=new Map(),objects=new Set(Object.values(geo));
 const group=(parent=scene,x=0,y=0,z=0)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g};
 const world=group();
 function part(g,key,color,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){
  const shape=geo[key],id=key==='shade'?'shadow':color;
  if(!mats.has(id)){
   const mat=key==='shade'?new T.MeshBasicMaterial({color:0x1a2844,transparent:true,opacity:.23,depthWrite:false}):new T.MeshStandardMaterial({color,roughness:.78,flatShading:key!=='orb'});
   mats.set(id,mat);objects.add(mat);
  }
  const mesh=new T.Mesh(shape,mats.get(id));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.set(rx,ry,rz);g.add(mesh);return mesh
 }
 // Bake local pieces into a single vertex-coloured model. Keep articulated joints separate.
 const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.77});objects.add(surface);
 function bake(g){
  const positions=[],normals=[],colors=[];
  for(const m of [...g.children]){
   if(!m.isMesh||m.material.transparent)continue;
   m.updateMatrix();const a=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();a.applyMatrix4(m.matrix);
   for(const v of a.attributes.position.array)positions.push(v);
   for(const v of a.attributes.normal.array)normals.push(v);
   for(let j=0;j<a.attributes.position.count;j++)colors.push(...m.material.color.toArray());
   a.dispose();g.remove(m)
  }
  if(!positions.length)return;
  const geom=new T.BufferGeometry();objects.add(geom);
  for(const [name,list] of Object.entries({position:positions,normal:normals,color:colors}))geom.setAttribute(name,new T.Float32BufferAttribute(list,3));
  const model=new T.Mesh(geom,surface);g.add(model);return model
 }
 function shadow(g,x,z,w,d,y=.016){return part(g,'shade',0,x,y,z,w,d,1,-PI/2)}
 const wood=0x975339,cream=0xffe7ab,dark=0x25344e,leaf=0x399675,red=0xec5849,yellow=0xffbd42;
 function tree(x,z,k){
  shadow(world,x+.25,z,2*k,1.4*k);
  part(world,'drum',wood,x,k,z,.34*k,k*2,.34*k);
  for(let j=0;j<3;j++)part(world,lake?'pine':'stone',[0x187369,0x39a977,0x83c862][j],x,k*(1.8+j*.61),z,k*(2.1-j*.42),k*1.88,k*(2.1-j*.42))
 }
 const depot=gallery(T,scene,lake?'fishing':'monster'),place=depot.place
 const blocks=[],boats=[],autos=[],schools=[],items=[];
 let water,beast,warning,warningFill,limbs=[],jaw,held,tail;
 function truck(g,color){
  part(g,'plank',color,0,.43,0,1.95,.5,1);
  part(g,'plank',0x355879,-.12,.85,0,1.15,.44,.91);
  part(g,'plank',cream,-.12,1.09,0,1.18,.08,1);
  for(const side of [-1,1]){
   part(g,'plank',color,-.12,.84,.46*side,.09,.46,.05);
   part(g,'orb',cream,1,.5,.3*side,.13,.22,.23);
   for(const x of [-.62,.62]){
    part(g,'drum',dark,x,.27,.5*side,.53,.22,.53,PI/2);
    part(g,'drum',cream,x,.27,.62*side,.28,.06,.28,PI/2)
   }
  }
  bake(g)
 }
 const fishColors=[0x9ff1e4,0x3989b1,0xff765a,0xffcf31,0xd881ff,wood];
 function fishModel(g,i){
  const c=fishColors[i];
  if(i===6){
   part(g,'orb',0x291f39,0,0,0,.91);
   part(g,'drum',red,0,.44,0,.29,.24,.29);
   part(g,'gem',yellow,.08,.68,0,.31,.43,.31)
  }else if(i===7){
   part(g,'drum',0x98b7ae,0,0,0,.42,.69,.42,0,0,1.15);
   part(g,'drum',red,0,0,0,.44,.34,.44,0,0,1.15)
  }else if(i===5){
   part(g,'drum',wood,0,.13,0,.33,.57,.33);part(g,'orb',dark,.12,-.12,0,.67,.22,.36)
  }else{
   part(g,'orb',c,0,0,0,.48,.42,.97);
   part(g,'gem',c,0,0,-.51,.83,.24,.38);
   part(g,'pine',cream,0,.21,-.08,.14,.2,.46);
   for(const s of [-1,1]){
    part(g,'orb',cream,s*.2,.09,.2,.115);
    part(g,'orb',dark,s*.22,.12,.22,.069);
    part(g,'gem',c,s*.24,.02,-.05,.41,.13,.24,0,s*.6)
   }
  }
  bake(g)
 }
 const fishKinds=[];
 if(lake){
  const uniforms={clock:{value:0}};
  const material=new T.ShaderMaterial({uniforms,vertexShader:`
   uniform float clock;varying vec2 coords;
   void main(){vec3 p=position;coords=p.xz;p.y+=.045*sin(p.x*2.+clock)*cos(p.z*3.+clock);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
   fragmentShader:`
   uniform float clock;varying vec2 coords;
   void main(){vec2 p=coords;float t=clock;
   p+=vec2(.44*sin(p.y*1.2+t*.45)+.23*cos(p.x*2.4-t),.12*cos(p.x*2.+p.y+t*.6));
   float v=sin(1.8*p.x+.9*sin(2.*p.y+t)+t)*sin(6.*p.y+.5*sin(p.x*4.+t)+t);
   float rim=smoothstep(9.,13.,length(vec2(p.x*.96,p.y+4.)));
   vec3 col=mix(vec3(.011,.255,.37),vec3(.13,.69,.57),rim+.17*v+.09*sin(p.x+p.y+t*.6));
   col+=vec3(.34,.42,.4)*smoothstep(.89,.998,v)+.025*rim*sin(12.*p.y+t);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
  const plane=new T.PlaneGeometry(58,52,96,80);plane.rotateX(-PI/2);
  water=new T.Mesh(plane,material);water.position.y=-.28;scene.add(water);objects.add(plane);objects.add(material);
  for(let i=0;i<8;i++){const g=new T.Group();fishModel(g,i);fishKinds.push(g)}
  for(let i=0;i<24;i++){
   const g=group();g.visible=false;schools.push(g);
   const ring=part(g,'hoop',0xadeade,0,.01,0,1.4,1.4,1.4,PI/2);ring.material=ring.material.clone();objects.add(ring.material)
  }
  for(let i=0;i<74;i++){
   const a=i*2.4,z=cos(a)*(19+i%4)-4;
   const x=sin(a)*(17+i%5);
   if(z>0&&z<11&&Math.abs(x)<16)continue;
   part(world,'stone',i%2?0x79b958:0x61a966,x,-1.1,z,6,3.7,6);
   tree(x,z,1+i%5*.28);
   if(i%2&&(z<1||Math.abs(x)>16))part(world,'stone',0x808e91,x*.84,.04,z*.85,2.7,1.7,2.1)
  }
  for(const x of [-8,6]){
   part(world,'plank',0xb5663e,x,1.4,-16,4,3,3);
   for(const s of [-1,1]){
    part(world,'plank',0xbd4741,x+s*1.14,3.39,-16,2.95,.3,4,0,0,-s*.56);
    part(world,'plank',cream,x+s*1.2,1.48,-14.47,.8,1,.1);
    part(world,'plank',wood,x+s*1.2,1.48,-14.38,.08,1,.1)
   }
   part(world,'plank',dark,x,1,-14.4,.92,2,.1)
  }
  for(let i=0;i<46;i++){
   const x=(i%2?1:-1)*(11.7+sin(i)),z=cos(i*3.7)*7-5;
   part(world,'drum',leaf,x,-.16,z,.78,.07,.65);
   if(i%3===0)part(world,'gem',0xffa5ac,x,-.04,z,.45,.36,.46);
   for(let j=0;j<4;j++)part(world,'pine',j%2?0x86b836:0x469852,x+j*.13,-.1,z,.17,1+j*.38,.14,0,0,sin(i+j)*.32)
  }
  for(const x of [-5,8]){
   const g=group(scene,x,0,-11.6);boats.push(g);
   part(g,'orb',red,0,0,0,3.2,.85,1.35);part(g,'orb',cream,0,.24,0,2.98,.53,1.18);
   part(g,'orb',wood,0,.38,0,2.51,.28,.89);part(g,'drum',wood,0,1.17,0,.08,2,.08);
   part(g,'plank',yellow,.38,1.93,0,.72,.43,.06);bake(g)
  }
  for(let i=0;i<48;i++)part(world,'plank',i%3?0xcd8950:0xe3a961,i*.5-11.75,-.11,5.6,.478,.22,3.75);
  for(const x of piers){
   for(let j=0;j<6;j++)part(world,'plank',j%2?0xe7af67:0xcb884c,x,-.1,1.54+j*.39,3,.2,.37);
   for(const s of [-1,1])for(const z of [1.55,4,7.3]){
    part(world,'drum',wood,x+1.4*s,-.21,z,.32,1.36,.32);
    part(world,'drum',cream,x+1.4*s,.33,z,.35,.1,.35)
   }
   shadow(world,x,6.84,1.25,.88);
   part(world,'drum',red,x,.39,6.84,.84,.78,.84);
   part(world,'drum',cream,x,.75,6.84,.94,.12,.94);
   part(world,'drum',0x225471,x,.823,6.84,.77,.04,.77);
   part(world,'hoop',yellow,x,.12,6.84,2.05,2.05,2.05,PI/2)
  }
 }else{
  part(world,'plank',0x525979,0,-.46,0,31,.9,31);
  part(world,'plank',0x76b9ba,0,-1.28,0,90,1,90);
  for(const s of [-1,1])for(let i=-14;i<=14;i++){
   if(i%2===0){part(world,'plank',cream,i,.019,s*.52,.75,.02,.09);part(world,'plank',cream,s*.52,.019,i,.09,.02,.75)}
   if(i%3===0){tree(s*14,i,.81);tree(i,s*14,.84)}
   if(i%5===0){
    part(world,'drum',dark,i,1.32,s*12.6,.12,2.7,.12);
    part(world,'orb',yellow,i,2.76,s*12.6,.46);
    part(world,'plank',red,s*12.6,.2,i,.42,.46,4.8)
   }
  }
  // Striped crossings and pocket parks outside the collision boundary.
  for(const s of [-1,1]){
   for(let i=-3;i<=3;i++){
    part(world,'plank',cream,i*.36,.032,s*2.3,.21,.026,1);
    part(world,'plank',cream,s*2.3,.032,i*.36,1,.026,.21)
   }
   for(const x of [-8,-3,3,8]){
    part(world,'plank',leaf,x,.04,s*14,4.45,.14,2.65);
    part(world,'plank',wood,x,.49,s*12.78,2,.17,.51);
    part(world,'plank',wood,x,.86,s*13,2,.57,.14);
    for(const dx of [-.8,.8])part(world,'plank',dark,x+dx,.24,s*12.78,.14,.48,.4);
    for(let j=0;j<6;j++)part(world,'stone',j%2?0xff86ae:cream,x-1.65+j*.65,.38,s*13.5,.39,.48,.39)
   }
  }
  for(let i=0;i<44;i++){
   const a=i*2.4,x=sin(a)*(22+i%8),z=cos(a)*(22+i%8),h=4+i%10;
   part(world,'plank',[0x95a2c6,0xfaab8f,0x6d90a7][i%3],x,h/2-1,z,4,h,4);
   for(let j=1;j<h-1;j+=2)part(world,'plank',0x91cfdd,x,j,z,4.1,.72,4.1)
  }
  towers.forEach(({x,z},i)=>{
   const g=group(scene,x,0,z),color=[0xff8765,0x55cabb,0xffc044,0x9f92eb,0xeb6382][i%5],h=2.38+i%3*.86;
   shadow(world,x+.4,z-.32,4.9,4.45);
   part(world,'plank',0xdbc5b4,x,.025,z,3.82,.09,3.82);
   part(g,'plank',color,0,h/2,0,3,h,3);
   for(const s of [-1,1])for(let j=0;j<3;j++)for(let y=.78;y<h-.24;y+=1.15){
    const c=(i+j)%3===0?cream:0x335375;
    part(g,'plank',c,(j-1)*.91,y,s*1.51,.62,.76,.06);
    part(g,'plank',c,s*1.51,y,(j-1)*.91,.06,.76,.62);
   }
   part(g,'plank',cream,0,h,0,3.27,.21,3.26);
   part(g,'plank',0x625b77,0,h+.115,0,2.9,.05,2.9);
   part(g,'plank',0xc5d6db,-.52,h+.36,-.44,1.2,.46,.91);
   part(g,'drum',dark,-.52,h+.61,-.44,.65,.09,.65);
   for(let j=0;j<8;j++)part(g,'plank',j%2?cream:red,(j-3.5)*.366,1.41,1.68,.37,.15,.55,.27);
   if(i%3===0){
    part(g,'plank',0x49ae88,.63,h+.2,.45,1.32,.17,1.47);
    for(let j=0;j<3;j++)part(g,'stone',j%2?0x8fc563:leaf,.32+j*.34,h+.42,.48,.58,.72,.7)
   }else{
    for(let j=0;j<3;j++)part(g,'plank',0x3e80af,.69,h+.23,j*.63-.67,.94,.08,.55,.17)
   }
   const m=bake(g);m.material=surface.clone();objects.add(m.material);
   blocks.push({g,m})
  });
  for(const [x,z] of cars){const g=group(scene,x,0,z);truck(g,x?red:yellow);g.rotation.y=x?0:PI/2;autos.push(g)}
  for(let i=0;i<24;i++){const g=group();items.push(g);g.visible=false;
   part(g,'gem',0x76fffd,0,0,0,.78,1.32,.78);part(g,'hoop',cream,0,0,0,1.12,1.12,1.12,PI/2)
  }
  beast=group();const blue=0x5241a6,mint=0x44e5cc;
  part(beast,'orb',blue,0,2.03,0,3.34,3.52,2.83);
  part(beast,'orb',mint,0,1.86,1,2.45,2.62,1);
  part(beast,'orb',blue,0,3.72,.24,3.76,2.88,2.94);
  jaw=group(beast,0,3.28,1.57);part(jaw,'orb',dark,0,0,0,2.32,.95,.45);
  part(jaw,'orb',0xf55f87,0,-.21,.15,1.4,.38,.23);
  for(const s of [-1,1]){
   part(beast,'pine',yellow,1.35*s,4.91,.05,.94,1.6,.94,0,0,-s*.43);
   part(beast,'orb',cream,s*.72,4,1.44,1,.99,.55);
   part(beast,'orb',dark,s*.72,4,1.68,.45,.59,.24);
   part(beast,'orb',0xffffff,s*.72-.08,4.16,1.79,.14);
   part(beast,'orb',mint,s*.72,4.51,1.46,1.22,.28,.36,0,0,.3*s);
   part(jaw,'pine',cream,s*.69,.19,.23,.34,.52,.31,PI);
   const arm=group(beast,s*1.68,2.78,0),leg=group(beast,s*.82,1.17,0);
   part(arm,'orb',blue,0,-.61,0,1.03,2,1.2);part(arm,'orb',mint,0,-1.48,.23,1.42,1.52,1.53);
   part(leg,'orb',blue,0,-.41,.15,1.36,1.55,1.84);
   for(let j=-1;j<2;j++){part(leg,'pine',cream,j*.33,-.9,.91,.34,.62,.35,PI/2);part(arm,'orb',cream,j*.34,-1.49,.91,.29,.52,.38)}
   bake(arm);bake(leg);limbs.push({arm,leg,s})
  }
  tail=group(beast,0,1,-1);part(tail,'orb',blue,0,0,-1,1.45,1.37,3.3);
  for(let j=0;j<4;j++)part(tail,'pine',mint,0,.69,-j*.7,.71,1.22-j*.16,.66,-.4);
  held=group(beast,0,5.7,0);truck(held,red);held.visible=false;
  bake(beast);bake(jaw);bake(tail);
  warning=part(scene,'hoop',0xff453c,0,.16,0,1,1,1,PI/2);warning.visible=false;
  warningFill=new T.Mesh(geo.shade,new T.MeshBasicMaterial({color:0xff4b25,transparent:true,opacity:.32,depthWrite:false}));
  warningFill.rotation.x=-PI/2;warningFill.visible=false;scene.add(warningFill);objects.add(warningFill.material)
 }
 // Static scenery is instanced per shape and colour.
 for(const m of world.children){
  const k=m.geometry.uuid+m.material.uuid;
  if(!batches.has(k))batches.set(k,[]);batches.get(k).push(m)
 }
 for(const list of batches.values()){
  const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
  list.forEach((o,i)=>{o.updateMatrix();m.setMatrixAt(i,o.matrix)});scene.add(m);objects.add(m)
 }
 scene.remove(world);batches.clear();world.clear();
 const ripples=Array.from({length:8},()=>{
  const o=part(scene,'hoop',lake?0xc7fff8:0xffe559,0,.15,0,1,1,1,PI/2);o.visible=false;return o
 });
 const pool=Array.from({length:60},()=>{const o=part(scene,lake?'orb':'stone',lake?0xceffff:0xffcc8b,0,0,0,.2);o.visible=false;return o});
 let cursor=0;
 function burst(e){
  const ring=ripples[e.i%ripples.length];ring.visible=true;ring.userData=e;
  ring.position.set(e.x,lake?-.04:.19,e.z);
  for(let i=0;i<10;i++){
   const o=pool[cursor++%pool.length];o.visible=true;o.userData={...e,a:i*2.4,v:1+i%4};
  }
 }
 function animate(r,time,focus,reduce){
  depot.begin();
  // Epoch seconds exceed shader float precision and flatten surface detail.
  const u=reduce?0:(time-r.startsAt)*.001;
  for(const o of ripples)if(o.visible){
   const f=Math.max(0,(time-o.userData.t)/570);
   o.visible=f<1&&!reduce;o.scale.setScalar(.16+f*(lake?2.5:o.userData.type==='wave'?9.8:4))
  }
  for(const o of pool)if(o.visible){
   const {t,x,z,a,v}=o.userData,f=(time-t)/740;
   if(f>=1||reduce){o.visible=false;continue}
   o.position.set(x+sin(a)*v*f,.1+f*(1-f)*v*2,z+cos(a)*v*f);
   o.scale.setScalar((lake?.21:.46)*(1-f));o.rotation.x=a+f*6
  }
  if(lake){
   water.material.uniforms.clock.value=u;
   for(const a of [-1,1]){
 place('tent',a*10,0,-10,2.98,-a*.52)
 place('campfire_stand',a*8.43,.18,-9.55,1.36)
 for(let j=0;j<8;j++)place('lily_large',a*(10+.45*cos(j)),.025,-8+j*1.24,.24,tide(j),.89,1.19)
 for(let j=0;j<4;j++)place('tree_oak',a*13,-.21,-10+j*4.2,4+j%2,j)
 place('fish',a*9.68,.09,6.21,.39,a*1.24,.27,1)
 }
 function tide(j){return j+sin(u+j)*.21}
 boats.forEach((g,i)=>{g.visible=!place('boat_row_small',g.position.x,.13*cos(u+i),-11.6,1.12,PI/2,1.61,3.72,0xffffff,.057*cos(u+i));g.rotation.z=.07*sin(u+i);g.position.y=.09*cos(u+i)});
   schools.forEach((g,i)=>{
    const f=r.fish[i];const fresh=!g.visible;g.visible=!!f;if(!f)return;
    if(g.userData.type!==f.type){
     g.children[0].material.color.setHex(f.type===6?0xff3929:f.type===3?0xffcf20:0xadeade);g.userData.type=f.type;if(g.children[1])g.remove(g.children[1]);g.add(fishKinds[f.type].clone());
     g.rotation.y=i*2.4;g.position.set(f.x,0,f.z);g.scale.setScalar([.79,1,1.22,1.44,2.1,.86,1,.86][f.type])
    }
    if(fresh)g.position.set(f.x,0,f.z);
    const dx=f.x-g.position.x,dz=f.z-g.position.z;
    if(Math.hypot(dx,dz)>.01)g.rotation.y=Math.atan2(dx,dz)+sin(u*7+i)*.19;
    const hooked=f.owner!==null,k=hooked?.76:.43;
    g.position.x+=dx*k;g.position.z+=dz*k;
    g.position.y=f.fuse?.52:hooked?.49+.21*sin(u*19):f.type===6?.15:-.105+sin(u*4+i)*.055;
    g.children[1].rotation.z=hooked?(f.type>=5?u*13:sin(u*24)*.58):0;
    if(f.type===3||f.type===4){
     if(!g.userData.star)g.userData.star=part(g,'gem',0xffed75,0,.67,0,.18,.45,.18);
     g.userData.star.rotation.y=u*6;g.userData.star.position.y=.59+.17*sin(u*6)
    }
    if(g.userData.star)g.userData.star.visible=f.type===3||f.type===4;
    if(f.fuse){g.children[0].scale.setScalar(4.9+sin(u*32));g.children[0].visible=true;return}
    g.children[0].scale.setScalar(1.36+.3*sin(u*3+i));g.children[0].visible=f.type>=3||sin(u*2+i)>.66
   })
  }else{
   for(let a of [-1,1])for(let j=-3;j<=3;j++){
 place('light_curved',a*12.85,0,j*4.12,2.7,-a*PI/2)
 place('building_'+['a','b','c'][Math.abs(j)%3],a*17.2,-.7,j*4.7,4.8+1.15*(j%2),-a*PI/2,4.32,4.1)
 }
   blocks.forEach(({g,m},i)=>{
    const health=r.hp[i]??2;g.scale.y=health===0?.06:health===1?.59:1;
    g.rotation.z=health===1?.09:0;
    const fade=Math.abs(g.position.x-focus.x)<2.28&&g.position.z>focus.z-1.5&&g.position.z<focus.z+5;
    const blend=reduce?1:.18;
 g.userData.lift=(g.userData.lift??1)+(g.scale.y-(g.userData.lift??1))*blend;g.scale.y=g.userData.lift
 g.visible=fade||!place('building_'+['a','b','c'][i%3],g.position.x,0,g.position.z,(2.6+i%3*.64)*g.scale.y,(i%4)*PI/2,3,3,health===2?0xffffff:0xbb9999,g.rotation.z)
    m.material.transparent=fade;m.material.opacity=fade?.27:1;m.material.depthWrite=!fade;
    m.material.color.setScalar(health===2?1:health===1?.68:.42)
   });
   autos.forEach((g,i)=>g.visible=(r.vehicles[i]??true)&&!place(i%2?'taxi':'sedan',g.position.x,0,g.position.z,1.07,g.rotation.y,1.25,2.35));
   items.forEach((g,i)=>{
    const o=r.drops[i];g.visible=!!o;if(!o)return;
    g.position.set(o.x,1+.21*sin(u*3+i),o.z);g.rotation.y=u*2;
    const c=[0x60ffff,0xffdf38,0xef75ff][o.type];if(!mats.has(c)){const m=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.55});objects.add(m);mats.set(c,m)}g.children[0].material=mats.get(c)
   });
   const p=r.players.find(v=>v.slot===r.boss),a=r.attack;
   if(!p)return;
   const f=a?Math.max(0,Math.min(1,(time-a.begin)/(a.end-a.begin))):0,walk=p.speed?sin(u*9):0;
   beast.position.lerp(new T.Vector3(p.x,p.y+Math.abs(walk)*.2,p.z),.42);beast.rotation.y=p.heading;
   beast.rotation.x=p.stun>time?.5:a?.k===1?-.38*sin(f*PI):a?.k===0?.33*f:0;
   const strike=r.events.findLast(e=>['hit','wave','crash','blast','roar'].includes(e.type));
   const slam=strike&&!reduce?Math.max(0,1-(time-strike.t)/470):0;
   beast.rotation.x+=.46*slam;
   beast.scale.y=1-.09*slam;
   tail.rotation.y=sin(u*3)*.43;jaw.scale.y=a?.k===2?1.6:1;
   for(const {arm,leg,s} of limbs){
    leg.rotation.x=s*walk*.51;
    arm.rotation.x=slam>0?-.95*slam:a?.k===4?-PI:a?.k===0&&s===1?-2.1*f:a? -2.7*sin(f*PI):s*walk*-.47;
   }
   held.visible=a?.k===4;
   if(held.visible){const h=Math.max(0,(f-.46)/.54);held.position.set(0,5.7*(1-h)+sin(h*PI)*3,9*h);held.rotation.x=h*6}
   warning.visible=warningFill.visible=!!a;
   if(a){warningFill.material.opacity=.12+.24*f;warning.material.color.set(f>.72?0xff524e:0xffc653)}
   if(a)for(const m of [warning,warningFill]){m.position.set(a.x,.2,a.z);m.scale.setScalar(2*a.r*(m===warning?1:.4+.6*f))}
  }
 depot.commit()
 }
 return {scene,animate,group,part,shadow,burst,fishKinds,dispose(){depot.dispose();objects.forEach(o=>o.dispose());scene.clear()}}
}

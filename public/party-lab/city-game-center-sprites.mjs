/* Game center: reuse prototype geometry and CC0 GLBs in the City's 2:1 isometric projection. */
const sprites=new Map();let task=null,phase='idle',error=null,missing=[];
export function status(){return {phase,error,ready:sprites.size,missing:[...missing]};}
export function prepare(){if(!task){phase='loading';task=bakeRoom().then(()=>{phase=missing.length?'partial':'ready';}).catch(e=>{phase='failed';error=String(e.message||e);console.warn('Game center sprites',e);});}return task;}
async function bakeRoom(){
 const [T,{GLTFLoader}]=await Promise.all([import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'),import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0')]);
 const layout=globalThis.CityGameCenterLayout;if(!layout)throw Error('Missing room layout');
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 const scene=new T.Scene(),world=new T.Group();scene.add(world);scene.add(new T.HemisphereLight(0xe9d7ff,0x342041,1.35));const sun=new T.DirectionalLight(0xffe4cf,2.1);sun.position.set(-6,12,8);scene.add(sun);const fill=new T.DirectionalLight(0xb283ff,1.25);fill.position.set(8,5,-6);scene.add(fill);
 const mat=(color,emissive=0)=>new T.MeshStandardMaterial({color,roughness:.78,emissive,emissiveIntensity:emissive ? .35 : 0});
const metal=(color,roughness=.38)=>new T.MeshStandardMaterial({color,roughness,metalness:.45});
const lit=color=>new T.MeshBasicMaterial({color,toneMapped:false});
const palette={warm:lit(0xffc989),neon:lit(0xc982ed),gold:metal(0xc89556),rug:mat(0x5b3c82),rugBorder:mat(0x9c6fc3),floor:mat(0xb2a1c2),trim:mat(0x2a193e),wall:mat(0x44305f),panel:mat(0x6b4a86),light:lit(0xe3b9ff),wood:mat(0xc0a08c),screen:mat(0x38224f),purple:mat(0x50326b),dark:mat(0x24172e),cream:mat(0xf0dfc7),cushion:mat(0x8350ac),leaf:mat(0x688d45),leaf2:mat(0x91ad5c)};
let seed=3417;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function textile(base){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,128,128);for(let i=0;i<3600;i++){g.fillStyle=random()>.5?'#ffffff12':'#140b2918';g.fillRect(random()*128,random()*128,1+random()*2,1);}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);return t;}
palette.rug.map=textile('#593a75');palette.rug.color.set(0xffffff);
palette.cushion.map=textile('#8151a8');palette.cushion.color.set(0xffffff);
// Continuous marble, instead of a visibly repeated diagonal gradient.
const marble=document.createElement('canvas');marble.width=marble.height=1024;const mg=marble.getContext('2d');mg.fillStyle='#b9a8c8';mg.fillRect(0,0,1024,1024);for(let k=0;k<34;k++){const x=random()*1024,y=random()*1024,r=90+random()*180;const cloud=mg.createRadialGradient(x,y,0,x,y,r);cloud.addColorStop(0,k%2?'#e4d4e829':'#79618c19');cloud.addColorStop(1,'#ffffff00');mg.fillStyle=cloud;mg.fillRect(x-r,y-r,r*2,r*2);}for(let k=0;k<45;k++){let x=random()*1200-100,y=random()*1024;mg.beginPath();mg.moveTo(x,y);for(let j=0;j<9;j++){x+=15+random()*28;y+=random()*35-17;mg.lineTo(x,y);}mg.strokeStyle=k%3?'#f4dff52b':'#66507621';mg.lineWidth=.35+random()*1.3;mg.stroke();}
const marbleTex=new T.CanvasTexture(marble);marbleTex.colorSpace=T.SRGBColorSpace;
palette.floor=new T.MeshStandardMaterial({map:marbleTex,roughness:.36,metalness:.08});
function soft(parent,w,h,d,x,y,z,m,r=.06){const R=Math.min(r,w*.23,h*.23,d*.23),X=w/2-R,Y=h/2-R,shape=new T.Shape();shape.moveTo(-X,-Y);shape.lineTo(X,-Y);shape.lineTo(X,Y);shape.lineTo(-X,Y);shape.closePath();const geo=new T.ExtrudeGeometry(shape,{depth:Math.max(.001,d-2*R),bevelEnabled:true,bevelThickness:R,bevelSize:R,bevelSegments:3,steps:1,curveSegments:4});geo.translate(0,0,-(d-2*R)/2);const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
function box(parent,w,h,d,x,y,z,m){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=h>.17;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function cylinder(parent,r1,r2,h,x,y,z,m,n=8){const mesh=new T.Mesh(new T.CylinderGeometry(r1,r2,h,n),m);mesh.position.set(x,y,z);mesh.rotation.y=Math.PI/8;mesh.castShadow=h>.17;mesh.receiveShadow=true;parent.add(mesh);return mesh;}

 function graphic(kind){
 const c=document.createElement('canvas');c.width=512;c.height=kind==='sign'?256:256;const g=c.getContext('2d');
 if(kind==='sign'||kind==='screen'||kind==='status'){const gr=g.createLinearGradient(0,0,512,256);gr.addColorStop(0,'#563078');gr.addColorStop(1,'#20152e');g.fillStyle=gr;g.fillRect(0,0,512,256);g.strokeStyle='#c9a07a';g.lineWidth=5;g.strokeRect(8,8,496,240);}
 
 const crown=(x,y,s)=>{g.save();g.translate(x,y);g.scale(s,s);g.strokeStyle='#f3dbff';g.lineWidth=9;g.lineJoin='round';g.beginPath();g.moveTo(-70,-20);g.lineTo(-42,7);g.lineTo(0,-37);g.lineTo(42,7);g.lineTo(70,-20);g.lineTo(54,44);g.lineTo(-54,44);g.closePath();g.stroke();g.restore()};
 const pad=()=>{g.strokeStyle='#f1d9ff';g.lineWidth=10;g.lineJoin='round';g.beginPath();g.moveTo(138,74);g.quadraticCurveTo(104,74,90,130);g.lineTo(75,179);g.quadraticCurveTo(74,205,102,202);g.lineTo(156,160);g.lineTo(356,160);g.lineTo(410,202);g.quadraticCurveTo(438,205,437,179);g.lineTo(422,130);g.quadraticCurveTo(408,74,374,74);g.closePath();g.stroke();g.beginPath();g.moveTo(144,105);g.lineTo(144,145);g.moveTo(124,125);g.lineTo(164,125);g.stroke();for(const [x,y] of [[360,111],[379,130],[341,130],[360,149]]){g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fillStyle='#f1d9ff';g.fill()}};
 if(kind==='sign'){crown(256,49,.65);g.textAlign='center';g.fillStyle='#f6efff';g.font='bold 76px system-ui';g.fillText('KEKIP',256,151);g.font='31px system-ui';g.fillText('Oyun Merkezi',256,202);}
 else if(kind==='screen'||kind==='status'){g.textAlign='center';g.fillStyle='#f0dbff';g.shadowColor='#b36cfb';g.shadowBlur=18;if(kind==='screen'){crown(256,76,.63);g.font='bold 55px system-ui';g.fillText('Yakında',256,190);}else{g.font='bold 48px system-ui';g.fillText('Hazırlanıyor',256,146);}}else if(kind==='pad')pad();else{g.shadowColor='#d080ff';g.shadowBlur=18;crown(256,115,1.32);}
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:tx,transparent:kind!=='screen'&&kind!=='sign',depthWrite:kind==='screen'||kind==='sign'||kind==='status',toneMapped:false});
}
const signMat=graphic('sign'),crownMat=graphic('crown'),padMat=graphic('pad'),screenMat=graphic('screen'),statusMat=graphic('status');
function panel(parent,w,h,x,y,z,material,rot=0){const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);mesh.position.set(x,y,z);mesh.rotation.y=rot;parent.add(mesh);return mesh;}

 const resources=new T.Group();
 function bake(key,group,anchor,ppu){
  scene.add(group);scene.updateMatrixWorld(true);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,150);camera.position.copy(anchor).add(new T.Vector3(5,4.0824829,5).normalize().multiplyScalar(60));camera.lookAt(anchor);camera.updateMatrixWorld(true);
  const view=new T.Box3().setFromObject(group).applyMatrix4(camera.matrixWorldInverse),pad=.10;
  camera.left=view.min.x-pad;camera.right=view.max.x+pad;camera.bottom=view.min.y-pad;camera.top=view.max.y+pad;
  const w=Math.ceil((camera.right-camera.left)*ppu),h=Math.ceil((camera.top-camera.bottom)*ppu);if(w>4096||h>4096||w<1||h<1)throw Error('Invalid sprite dimensions');
  camera.right=camera.left+w/ppu;camera.top=camera.bottom+h/ppu;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.render(scene,camera);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;canvas.getContext('2d').drawImage(renderer.domElement,0,0);
  const q=anchor.clone().project(camera);sprites.set(key,{canvas,ax:(q.x+1)*w/2,ay:(1-q.y)*h/2,ppu});
  group.removeFromParent();resources.add(group);
 }
 function collect(){const group=new T.Group();for(const child of [...world.children])group.add(child);return group;}
 try{
 box(world,16.5,.36,14.5,8,-.19,7,palette.dark);box(world,16.4,.085,14.4,8,-.055,7,palette.gold);box(world,16.3,.06,14.3,8,-.015,7,palette.trim);
// One floor geometry, thin seams rather than a heavy stack of individual tiles.
box(world,16,.055,14,8,0,7,palette.floor);
const seams=new T.LineSegments(new T.BufferGeometry().setFromPoints([
 ...Array.from({length:15},(_,i)=>[new T.Vector3(i+1,.031,0),new T.Vector3(i+1,.031,14)]).flat(),
 ...Array.from({length:13},(_,i)=>[new T.Vector3(0,.031,i+1),new T.Vector3(16,.031,i+1)]).flat()
]),new T.LineBasicMaterial({color:0x847891,transparent:true,opacity:.35}));world.add(seams);
function wall(x,z,w,d,h){box(world,w,h,d,x,h/2,z,palette.wall);box(world,w+.035,.14,d+.035,x,h+.07,z,palette.trim);box(world,w+.03,.16,d+.03,x,.13,z,palette.trim);box(world,w+.055,.027,d+.055,x,.235,z,palette.gold);}
wall(8,0,16.3,.24,3.65);
wall(0,7,.24,14,3.45);wall(16,7,.24,14,.35);
wall(3.1,14,6.2,.24,.35);wall(12.9,14,6.2,.24,.35);
for(let x=.42;x<16;x+=.38)box(world,.048,3.2,.075,x,1.8,.15,palette.trim);box(world,15.85,.035,.08,8,3.52,.16,palette.neon);box(world,.08,.035,13.7,.16,3.33,7,palette.neon);
for(const x of [.24])for(let z=1.5;z<8.8;z+=2.9){box(world,.055,2.6,2.55,x,1.75,z,palette.panel);for(const y of [.47,3.03])box(world,.10,.035,2.55,x+.03,y,z,palette.gold);for(const edge of [-1.27,1.27])box(world,.10,2.6,.035,x+.03,1.75,z+edge,palette.gold);box(world,.105,.025,2.48,x+.04,3.075,z,palette.warm);}
box(world,15.5,.045,.12,8,.24,.19,palette.warm);
box(world,3.6,.045,.85,8,.06,13.6,palette.wood);box(world,3.6,.028,.05,8,.09,13.94,palette.warm);box(world,.045,.028,13.4,.19,.085,7,palette.neon);

 box(world,5.7,2.85,.10,8,1.81,.19,palette.purple);
box(world,4.75,2.43,.07,8,2.02,.265,palette.gold);panel(world,4.60,2.30,8,2.02,.305,signMat);
function lamp(x,z,rotation=0){const a=new T.Group();a.position.set(x,1.95,z);a.rotation.y=rotation;world.add(a);box(a,.23,.67,.16,0,0,0,palette.trim);box(a,.19,.58,.17,0,0,.06,palette.gold);box(a,.10,.45,.18,0,0,.085,palette.warm);}
for(const x of [1.65,5.2,10.8,14.35])lamp(x,.27);
for(const z of [2.0,7.75]){lamp(.27,z,Math.PI/2);}
function rug(x,z,radius,inner,n=48){cylinder(world,radius,radius,.026,x,.048,z,palette.rugBorder,n);cylinder(world,inner,inner,.023,x,.064,z,palette.rug,n);}
rug(8,6.1,2.22,2.08,8);cylinder(world,2.15,2.15,.018,8,.081,6.1,palette.neon);cylinder(world,2.08,2.08,.018,8,.095,6.1,palette.rug,8);rug(3.15,10.65,2.27,2.14);rug(12.85,10.65,2.27,2.14);

 // Restrained warm light pools baked into the ground, no animated lighting cost.
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
 const glowCtx=glowCanvas.getContext('2d'),glowGrad=glowCtx.createRadialGradient(64,64,0,64,64,64);
 glowGrad.addColorStop(0,'rgba(255,218,166,.55)');glowGrad.addColorStop(.45,'rgba(255,213,164,.23)');glowGrad.addColorStop(1,'rgba(255,213,164,0)');glowCtx.fillStyle=glowGrad;glowCtx.fillRect(0,0,128,128);
 const glowTexture=new T.CanvasTexture(glowCanvas);glowTexture.colorSpace=T.SRGBColorSpace;
 const glowMaterial=new T.MeshBasicMaterial({map:glowTexture,transparent:true,depthWrite:false,toneMapped:false});
 for(const [x,z,w,d] of [[2,1.25,3.1,2.4],[5.3,1.25,2.8,2.4],[10.7,1.25,2.8,2.4],[14,1.25,3.1,2.4],[1.2,7.4,2.4,3],[1.2,2.0,2.6,3],[8,6.1,5.5,5.5],[8,13.4,4,2.2]]){
  const glow=new T.Mesh(new T.PlaneGeometry(w,d),glowMaterial);glow.rotation.x=-Math.PI/2;glow.position.set(x,.083,z);world.add(glow);
 }
 // Soft wall-sconce halos and violet coves are baked once; no live point lights.
 const halo=(color,opacity)=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba('+color+','+opacity+')');r.addColorStop(.28,'rgba('+color+','+(opacity*.55)+')');r.addColorStop(1,'rgba('+color+',0)');g.fillStyle=r;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide});};
 const warmHalo=halo('255,181,94',.65),violetHalo=halo('194,106,255',.30);
 for(const x of [1.65,5.2,10.8,14.35])panel(world,1.25,2.35,x,1.95,.201,warmHalo);
 for(const z of [2,7.75])panel(world,1.5,2.35,.301,1.95,z,warmHalo,Math.PI/2);
 for(let x=1;x<16;x+=2)panel(world,3,1.55,x,3.12,.205,violetHalo);
 for(let z=1;z<14;z+=2)panel(world,3,1.55,.205,2.99,z,violetHalo,Math.PI/2);
 for(const [x,z,w,d] of [[8,6.1,5.8,5.8],[3.1,10.65,3.3,3.3],[12.85,10.65,3.3,3.3]]){const glow=new T.Mesh(new T.PlaneGeometry(w,d),violetHalo);glow.rotation.x=-Math.PI/2;glow.position.set(x,.10,z);world.add(glow);}
 const streak=(color)=>{const c=document.createElement('canvas');c.width=96;c.height=256;const g=c.getContext('2d');const along=g.createLinearGradient(0,0,0,256);along.addColorStop(0,'rgba('+color+',0)');along.addColorStop(.24,'rgba('+color+',.44)');along.addColorStop(.63,'rgba('+color+',.15)');along.addColorStop(1,'rgba('+color+',0)');g.fillStyle=along;g.fillRect(0,0,96,256);g.globalCompositeOperation='destination-in';const across=g.createLinearGradient(0,0,96,0);across.addColorStop(0,'transparent');across.addColorStop(.42,'#fff');across.addColorStop(.58,'#fff');across.addColorStop(1,'transparent');g.fillStyle=across;g.fillRect(0,0,96,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide});};
 const amberStreak=streak('255,203,135'),violetStreak=streak('219,153,255');
 function reflectedLight(x,z,w,d,m,rot=0){const mesh=new T.Mesh(new T.PlaneGeometry(w,d),m);mesh.rotation.x=-Math.PI/2;mesh.rotateZ(rot);mesh.position.set(x,.036,z);mesh.renderOrder=4;world.add(mesh);}
 for(const x of [1.65,5.2,10.8,14.35])reflectedLight(x,1.18,.42,2.05,amberStreak);
 for(const z of [2,7.75])reflectedLight(1.18,z,.42,2.05,amberStreak,Math.PI/2);
 for(const x of [6.7,8,9.3])reflectedLight(x,8.75,.32,1.65,violetStreak);
 reflectedLight(8,13.25,2.8,1.15,amberStreak);
 bake('room',collect(),new T.Vector3(0,0,0),100);
 const terminal=new T.Group();terminal.position.set(8,0,6.1);world.add(terminal);
cylinder(terminal,1.52,1.52,.14,0,.15,0,palette.dark);
cylinder(terminal,1.49,1.49,.045,0,.24,0,palette.warm);
cylinder(terminal,1.44,1.44,.82,0,.67,0,palette.purple);for(let i=0;i<32;i++){const angle=i*Math.PI/16;const rib=box(terminal,.028,.68,.032,Math.sin(angle)*1.39,.67,Math.cos(angle)*1.39,palette.gold);rib.rotation.y=angle;}cylinder(terminal,1.46,1.46,.032,0,1.04,0,palette.warm);
cylinder(terminal,1.55,1.55,.12,0,1.14,0,palette.gold);cylinder(terminal,1.49,1.49,.045,0,1.222,0,palette.cream);
cylinder(terminal,.54,.54,1.30,0,1.78,0,palette.wood);
for(let i=0;i<4;i++){
 const part=new T.Group();part.rotation.y=i*Math.PI/2;terminal.add(part);
 box(part,.98,.43,.045,0,.67,1.34,palette.dark);panel(part,.9,.36,0,.67,1.37,statusMat);
 box(part,.96,.65,.14,0,1.83,.67,palette.gold);box(part,.91,.60,.14,0,1.83,.69,palette.dark);
 panel(part,.84,.51,0,1.83,.768,screenMat);
 box(part,.47,.09,.35,0,1.27,1.11,palette.dark);
 const display=panel(part,.44,.28,0,1.34,1.13,screenMat);display.rotation.x=-Math.PI/3;
}
cylinder(terminal,1.23,1.17,.20,0,2.50,0,palette.purple);
cylinder(terminal,1.24,1.24,.045,0,2.375,0,palette.warm);
cylinder(terminal,1.30,1.30,.19,0,2.68,0,palette.trim);
cylinder(terminal,1.19,1.19,.025,0,2.785,0,palette.neon);cylinder(terminal,1.12,1.12,.025,0,2.81,0,palette.purple);const crest=panel(terminal,1.35,1.0,0,2.835,0,crownMat);crest.rotation.x=-Math.PI/2;
panel(terminal,.72,.36,0,2.64,1.21,padMat);

 bake('terminal',collect(),new T.Vector3(8,0,6.1),128);
 function shelf(o){const a=new T.Group();a.position.set(o.x,0,o.y);world.add(a);const w=o.w,h=o.height,d=o.h;box(a,w,h,.09,0,h/2,-d/2+.04,palette.purple);for(const x of [-w/2+.07,w/2-.07])box(a,.14,h,d,x,h/2,0,palette.trim);box(a,w,.35,d,0,.18,0,palette.trim);for(const y of [.38,1.12,1.86,2.60]){box(a,w,.09,d,0,y,0,palette.wood);box(a,w,.025,.035,0,y+.05,d/2,palette.gold);if(y>.5)box(a,w-.25,.034,.04,0,y-.065,.31,palette.warm);}for(const [x,y,k] of [[-.8,.44,0],[.75,.44,1],[-.6,1.18,1],[.65,1.18,0],[-.9,1.92,1],[.7,1.92,0]]){if(k){for(let i=0;i<3;i++)box(a,.14,.35,.23,x+i*.16,y+.17,0,i%2?palette.panel:palette.purple);}else{box(a,.39,.29,.28,x,y+.15,0,palette.purple);panel(a,.25,.13,x,y+.15,.145,crownMat);}}const orb=new T.Mesh(new T.SphereGeometry(.105,16,12),palette.warm);orb.position.set(.19,1.34,.08);a.add(orb);cylinder(a,.13,.13,.035,.19,1.22,.08,palette.gold,12);for(let i=0;i<3;i++){box(a,.37,.07,.25,-.16,1.98+i*.075,.02,i%2?palette.panel:palette.gold);}}

function arcade(o){
 const a=new T.Group();a.position.set(o.x,0,o.y);a.rotation.y=o.yaw;world.add(a);
 // Sculpted cabinet profile, recessed tilted display, angled controls and lit plinth.
 const shape=new T.Shape();shape.moveTo(-.39,.18);shape.lineTo(.39,.18);shape.lineTo(.39,.88);shape.lineTo(.46,1.02);shape.lineTo(.27,1.14);shape.lineTo(.12,1.75);shape.lineTo(.26,1.90);shape.lineTo(.26,2.03);shape.lineTo(-.38,2.03);shape.closePath();
 const body=new T.ExtrudeGeometry(shape,{depth:.82,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2,steps:1});body.translate(0,0,-.41);body.rotateY(-Math.PI/2);a.add(new T.Mesh(body,palette.purple));
 soft(a,.99,.13,.94,0,.105,0,palette.dark,.03);box(a,.96,.022,.93,0,.183,0,palette.warm);
 soft(a,.76,.65,.065,0,1.43,.255,palette.gold,.018).rotation.x=-.235;
 soft(a,.70,.60,.065,0,1.43,.286,palette.dark,.015).rotation.x=-.235;
 const screen=panel(a,.62,.51,0,1.43,.323,screenMat);screen.rotation.x=-.235;
 const controls=soft(a,.86,.09,.37,0,1.055,.275,palette.dark,.025);controls.rotation.x=.18;
 const stick=new T.Mesh(new T.SphereGeometry(.055,12,8),palette.neon);stick.position.set(-.23,1.17,.28);a.add(stick);cylinder(a,.023,.023,.07,-.23,1.115,.28,palette.gold,8);
 for(let i=0;i<3;i++)cylinder(a,.047,.047,.025,.08+i*.12,1.115,.30,i===1?palette.neon:palette.cream,12);
 soft(a,.86,.20,.67,0,1.955,-.05,palette.trim,.035);box(a,.87,.025,.69,0,2.067,-.05,palette.neon);panel(a,.65,.12,0,1.955,.305,crownMat);
 for(const x of [-.427,.427]){const side=box(a,.025,.045,.66,x,.42,0,palette.gold);side.rotation.z=0;for(let i=0;i<5;i++)box(a,.023,.016,.22,x,.56+i*.035,-.12,palette.dark);}
}
function premiumFurniture(o){
 const a=new T.Group();a.position.set(o.x,0,o.y);a.rotation.y=o.yaw||0;world.add(a);
 if(o.id.startsWith('sofa-')){
  const u=palette.cushion;soft(a,2.38,.17,.83,0,.13,-.73,palette.dark,.045);soft(a,.85,.17,1.56,-.76,.13,.43,palette.dark,.045);
  // Two upholstered runs, with individual seats and tall padded backs.
  soft(a,2.40,.16,.83,0,.26,-.73,palette.gold,.035);soft(a,.85,.16,1.57,-.76,.26,.43,palette.gold,.035);
  for(const x of [-.78,0,.78]){soft(a,.755,.30,.76,x,.48,-.74,u,.092);soft(a,.755,.55,.25,x,.84,-1.01,u,.085);}
  for(const z of [.06,.82]){soft(a,.76,.30,.755,-.76,.48,z,u,.092);soft(a,.25,.55,.755,-1.06,.84,z,u,.085);}
  soft(a,.21,.40,.86,1.11,.62,-.73,u,.085);soft(a,.84,.40,.21,-.76,.62,1.15,u,.085);for(const x of [-.78,0,.78])soft(a,.68,.016,.019,x,.623,-.38,palette.panel,.004);for(const z of [.06,.82])soft(a,.019,.016,.68,-.385,.623,z,palette.panel,.004);
  const pillow=soft(a,.39,.38,.16,.74,.78,-.89,palette.cream,.055);pillow.rotation.z=-.14;pillow.rotation.x=-.13;
  const p2=soft(a,.16,.36,.40,-.99,.78,.78,palette.panel,.055);p2.rotation.x=.14;
 }else if(o.id.startsWith('table-')){
  cylinder(a,.54,.54,.07,0,.52,0,palette.cream,8);cylinder(a,.55,.55,.025,0,.475,0,palette.gold,8);const ring=new T.Mesh(new T.TorusGeometry(.43,.016,6,8),palette.gold);ring.rotation.x=-Math.PI/2;ring.position.y=.09;a.add(ring);
  for(let i=0;i<8;i++){const angle=i*Math.PI/4;const bar=box(a,.027,.42,.027,Math.sin(angle)*.40,.29,Math.cos(angle)*.40,palette.gold);bar.rotation.z=(i%2?1:-1)*.19;}
  cylinder(a,.09,.075,.14,.12,.62,0,palette.gold,12);for(let i=0;i<5;i++){const angle=i*2.4;const stem=box(a,.012,.18,.012,.12+Math.sin(angle)*.035,.75,Math.cos(angle)*.035,palette.leaf);stem.rotation.z=Math.sin(angle)*.27;const flower=new T.Mesh(new T.SphereGeometry(.038,8,6),palette.cushion);flower.position.set(.12+Math.sin(angle)*.075,.85,Math.cos(angle)*.075);a.add(flower);}
 }else if(o.id.startsWith('plant-')){
  const h=o.height;const pot=h*.37;const radius=o.w*.37;cylinder(a,radius,radius*.76,pot,0,pot/2,0,palette.gold,12);cylinder(a,radius*.94,radius*.73,pot*.88,0,pot*.52,0,palette.cream,12);cylinder(a,radius*.95,radius*.95,.035,0,pot,0,palette.gold,12);
  for(let i=0;i<9;i++){const angle=i*2.399,span=h*(.32+random()*.15);const leaf=new T.Mesh(new T.SphereGeometry(1,10,6),i%2?palette.leaf:palette.leaf2);leaf.scale.set(radius*.31,span,.047);leaf.position.set(Math.sin(angle)*radius*.51,pot+span*.67,Math.cos(angle)*radius*.51);leaf.rotation.set(Math.cos(angle)*.46,angle,Math.sin(angle)*.46);a.add(leaf);}
 }else{world.remove(a);return false;}return true;
}
const loader=new GLTFLoader(),models=new Map();let ready=0;
function get(asset){if(!models.has(asset))models.set(asset,loader.loadAsync('./game-center-assets/'+asset+'.glb').then(r=>r.scene));return models.get(asset);}
async function furniture(o){try{const source=await get(o.asset),model=source.clone(true),pivot=new T.Group();pivot.add(model);model.rotation.y=o.yaw||0;pivot.updateMatrixWorld(true);const bound=new T.Box3().setFromObject(pivot),size=bound.getSize(new T.Vector3()),center=bound.getCenter(new T.Vector3());const scale=Math.min(o.w/Math.max(.001,size.x),o.h/Math.max(.001,size.z),o.height/Math.max(.001,size.y));if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid asset size');model.position.sub(center);model.position.y+=size.y/2;pivot.scale.setScalar(scale);pivot.position.set(o.x,.06,o.y);if(o.tint)model.traverse(m=>{if(!m.isMesh)return;const recolor=old=>{const copy=old.clone();if(copy.color&&/carpet|wood/i.test(old.name||''))copy.color.set(o.tint);copy.roughness=.86;copy.metalness=0;return copy};m.material=Array.isArray(m.material)?m.material.map(recolor):recolor(m.material);});model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});world.add(pivot);ready++;}catch(error){missing.push(o.id);console.warn('Optional asset',o.id,error);box(world,o.w,.45,o.h,o.x,.23,o.y,palette.panel);}}


 // Start all four distinct local GLBs together; reuse parsed source scenes.
 // The original free asset models remain available as fallbacks for future fixtures.
 for(const o of layout.objects.filter(o=>o.id!=='terminal')){
  try{if(o.kind==='display-shelf')shelf(o);else if(o.kind==='arcade')arcade(o);else if(!premiumFurniture(o)){await furniture(o);if(missing.includes(o.id))throw Error('Optional model missing');}bake(o.id,collect(),new T.Vector3(o.x,0,o.y),128);}
  catch(e){world.clear();if(!missing.includes(o.id))missing.push(o.id);console.warn('Game center fixture',o.id,e);}
 }
 }finally{
  const geometry=new Set(),materials=new Set(),textures=new Set();
  const release=obj=>obj.traverse(o=>{if(o.geometry)geometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);});
  release(resources);release(world);for(const q of geometry)q.dispose();for(const m of materials){for(const t of Object.values(m))if(t?.isTexture)textures.add(t);m.dispose();}for(const t of textures)t.dispose();renderer.dispose();renderer.forceContextLoss();
 }
}
export function drawSprite(g,id,x,y,zoom,tile){const s=sprites.get(id);if(!s)return false;const k=zoom*tile*Math.SQRT2/s.ppu;g.drawImage(s.canvas,x-s.ax*k,y-s.ay*k,s.canvas.width*k,s.canvas.height*k);return true;}

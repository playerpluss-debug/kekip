/* Game center: reuse prototype geometry and CC0 GLBs in the City's 2:1 isometric projection. */
const sprites=new Map();let task=null,phase='idle',error=null,missing=[];
export function status(){return {phase,error,ready:sprites.size,missing:[...missing]};}
export function prepare(){if(!task){phase='loading';task=bakeRoom().then(()=>{phase=missing.length?'partial':'ready';}).catch(e=>{phase='failed';error=String(e.message||e);console.warn('Game center sprites',e);});}return task;}
async function bakeRoom(){
 const [T,{GLTFLoader}]=await Promise.all([import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'),import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0')]);
 const layout=globalThis.CityGameCenterLayout;if(!layout)throw Error('Missing room layout');
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 const scene=new T.Scene(),world=new T.Group();scene.add(world);scene.add(new T.HemisphereLight(0xf3e6ff,0x594762,1.65));const sun=new T.DirectionalLight(0xffe8cf,2.5);sun.position.set(-6,12,8);scene.add(sun);const fill=new T.DirectionalLight(0xc9bcff,1.05);fill.position.set(8,5,-6);scene.add(fill);
 const mat=(color,emissive=0)=>new T.MeshStandardMaterial({color,roughness:.78,emissive,emissiveIntensity:emissive ? .35 : 0});
const palette={warm:mat(0xffd6ad,0xe6a96a),rug:mat(0x79618e),rugBorder:mat(0xa18ab8),floor:mat(0xaaa0b5),floor2:mat(0xb0a6ba),trim:mat(0x40354f),wall:mat(0x75668b),panel:mat(0x9c8ab6),light:mat(0xdfc7ff,0x9f79d5),wood:mat(0xb29b8c),screen:mat(0x65558f,0x524181),purple:mat(0x65527e),dark:mat(0x30283c),cream:mat(0xe1c9ae)};
function box(parent,w,h,d,x,y,z,m){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=h>.17;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function cylinder(parent,r1,r2,h,x,y,z,m,n=8){const mesh=new T.Mesh(new T.CylinderGeometry(r1,r2,h,n),m);mesh.position.set(x,y,z);mesh.rotation.y=Math.PI/8;mesh.castShadow=h>.17;mesh.receiveShadow=true;parent.add(mesh);return mesh;}

 function graphic(kind){
 const c=document.createElement('canvas');c.width=512;c.height=kind==='sign'?256:256;const g=c.getContext('2d');
 if(kind==='sign'){g.fillStyle='#554169';g.fillRect(0,0,512,256);}
 else if(kind==='screen'){g.fillStyle='#49345f';g.fillRect(0,0,512,256);}
 const crown=(x,y,s)=>{g.save();g.translate(x,y);g.scale(s,s);g.strokeStyle='#f3dbff';g.lineWidth=9;g.lineJoin='round';g.beginPath();g.moveTo(-70,-20);g.lineTo(-42,7);g.lineTo(0,-37);g.lineTo(42,7);g.lineTo(70,-20);g.lineTo(54,44);g.lineTo(-54,44);g.closePath();g.stroke();g.restore()};
 const pad=()=>{g.strokeStyle='#f1d9ff';g.lineWidth=10;g.lineJoin='round';g.beginPath();g.moveTo(138,74);g.quadraticCurveTo(104,74,90,130);g.lineTo(75,179);g.quadraticCurveTo(74,205,102,202);g.lineTo(156,160);g.lineTo(356,160);g.lineTo(410,202);g.quadraticCurveTo(438,205,437,179);g.lineTo(422,130);g.quadraticCurveTo(408,74,374,74);g.closePath();g.stroke();g.beginPath();g.moveTo(144,105);g.lineTo(144,145);g.moveTo(124,125);g.lineTo(164,125);g.stroke();for(const [x,y] of [[360,111],[379,130],[341,130],[360,149]]){g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fillStyle='#f1d9ff';g.fill()}};
 if(kind==='sign'){crown(256,49,.65);g.textAlign='center';g.fillStyle='#f6efff';g.font='bold 76px system-ui';g.fillText('KEKIP',256,151);g.font='31px system-ui';g.fillText('Oyun Merkezi',256,202);}
 else if(kind==='pad')pad();else crown(256,115,1.32);
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:tx,transparent:kind!=='screen'&&kind!=='sign',depthWrite:kind==='screen'||kind==='sign',toneMapped:false});
}
const signMat=graphic('sign'),crownMat=graphic('crown'),padMat=graphic('pad'),screenMat=graphic('screen');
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
 box(world,16.4,.28,14.4,8,-.14,7,palette.trim);
// One floor geometry, thin seams rather than a heavy stack of individual tiles.
box(world,16,.055,14,8,0,7,palette.floor);
const seams=new T.LineSegments(new T.BufferGeometry().setFromPoints([
 ...Array.from({length:15},(_,i)=>[new T.Vector3(i+1,.031,0),new T.Vector3(i+1,.031,14)]).flat(),
 ...Array.from({length:13},(_,i)=>[new T.Vector3(0,.031,i+1),new T.Vector3(16,.031,i+1)]).flat()
]),new T.LineBasicMaterial({color:0x847891,transparent:true,opacity:.35}));world.add(seams);
function wall(x,z,w,d,h){box(world,w,h,d,x,h/2,z,palette.wall);box(world,w+.035,.14,d+.035,x,h+.07,z,palette.trim);box(world,w+.03,.16,d+.03,x,.13,z,palette.trim);}
wall(8,0,16.3,.24,3.65);
wall(0,7,.24,14,3.45);wall(16,7,.24,14,.35);
wall(3.1,14,6.2,.24,.35);wall(12.9,14,6.2,.24,.35);
for(let x=.5;x<16;x+=.5)box(world,.035,3.2,.055,x,1.8,.14,palette.trim);
for(const x of [.24])for(let z=1.5;z<8.8;z+=2.9){box(world,.055,2.6,2.55,x,1.75,z,palette.panel);box(world,.10,.035,2.5,x,3.12,z,palette.warm);}
box(world,15.5,.045,.12,8,.24,.19,palette.warm);
box(world,3.6,.045,.85,8,.06,13.6,palette.wood);

 box(world,5.7,2.85,.10,8,1.81,.19,palette.purple);
panel(world,4.45,2.225,8,2.02,.25,signMat);
function lamp(x,z,rotation=0){const a=new T.Group();a.position.set(x,1.95,z);a.rotation.y=rotation;world.add(a);box(a,.23,.67,.16,0,0,0,palette.trim);box(a,.145,.50,.17,0,0,.06,palette.warm);}
for(const x of [1.65,5.2,10.8,14.35])lamp(x,.27);
for(const z of [2.0,7.75]){lamp(.27,z,Math.PI/2);}
function rug(x,z,radius,inner,n=48){cylinder(world,radius,radius,.026,x,.048,z,palette.rugBorder,n);cylinder(world,inner,inner,.023,x,.064,z,palette.rug,n);}
rug(8,6.1,2.22,2.08,8);rug(3.15,10.65,2.27,2.14);rug(12.85,10.65,2.27,2.14);

 // Restrained warm light pools baked into the ground, no animated lighting cost.
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
 const glowCtx=glowCanvas.getContext('2d'),glowGrad=glowCtx.createRadialGradient(64,64,0,64,64,64);
 glowGrad.addColorStop(0,'rgba(255,218,166,.30)');glowGrad.addColorStop(.45,'rgba(255,213,164,.13)');glowGrad.addColorStop(1,'rgba(255,213,164,0)');glowCtx.fillStyle=glowGrad;glowCtx.fillRect(0,0,128,128);
 const glowTexture=new T.CanvasTexture(glowCanvas);glowTexture.colorSpace=T.SRGBColorSpace;
 const glowMaterial=new T.MeshBasicMaterial({map:glowTexture,transparent:true,depthWrite:false,toneMapped:false});
 for(const [x,z,w,d] of [[2,1.25,3.1,2.4],[5.3,1.25,2.8,2.4],[10.7,1.25,2.8,2.4],[14,1.25,3.1,2.4],[1.2,7.4,2.4,3],[8,6.1,5.5,5.5]]){
  const glow=new T.Mesh(new T.PlaneGeometry(w,d),glowMaterial);glow.rotation.x=-Math.PI/2;glow.position.set(x,.083,z);world.add(glow);
 }
 bake('room',collect(),new T.Vector3(0,0,0),84);
 const terminal=new T.Group();terminal.position.set(8,0,6.1);world.add(terminal);
cylinder(terminal,1.52,1.52,.14,0,.15,0,palette.dark);
cylinder(terminal,1.49,1.49,.045,0,.24,0,palette.warm);
cylinder(terminal,1.44,1.44,.82,0,.67,0,palette.purple);
cylinder(terminal,1.55,1.55,.12,0,1.14,0,palette.cream);
cylinder(terminal,.54,.54,1.30,0,1.78,0,palette.wood);
for(let i=0;i<4;i++){
 const part=new T.Group();part.rotation.y=i*Math.PI/2;terminal.add(part);
 panel(part,.8,.4,0,.68,1.34,crownMat);
 box(part,.90,.60,.12,0,1.83,.67,palette.dark);
 panel(part,.81,.51,0,1.83,.735,screenMat);
 box(part,.47,.09,.35,0,1.27,1.11,palette.dark);
 const display=panel(part,.44,.28,0,1.34,1.13,screenMat);display.rotation.x=-Math.PI/3;
}
cylinder(terminal,1.23,1.17,.20,0,2.50,0,palette.purple);
cylinder(terminal,1.24,1.24,.045,0,2.375,0,palette.warm);
cylinder(terminal,1.30,1.30,.19,0,2.68,0,palette.trim);
cylinder(terminal,1.13,1.13,.025,0,2.785,0,palette.purple);
panel(terminal,.72,.36,0,2.64,1.21,padMat);

 bake('terminal',collect(),new T.Vector3(8,0,6.1),128);
 function shelf(o){const a=new T.Group();a.position.set(o.x,0,o.y);world.add(a);const w=o.w,h=o.height,d=o.h;box(a,w,h,.09,0,h/2,-d/2+.04,palette.purple);for(const x of [-w/2+.07,w/2-.07])box(a,.14,h,d,x,h/2,0,palette.trim);box(a,w,.35,d,0,.18,0,palette.trim);for(const y of [.38,1.12,1.86,2.60]){box(a,w,.09,d,0,y,0,palette.wood);if(y>.5)box(a,w-.25,.034,.04,0,y-.065,.31,palette.warm);}for(const [x,y,k] of [[-.8,.44,0],[.75,.44,1],[-.6,1.18,1],[.65,1.18,0],[-.9,1.92,1],[.7,1.92,0]]){if(k){for(let i=0;i<3;i++)box(a,.14,.35,.23,x+i*.16,y+.17,0,i%2?palette.panel:palette.purple);}else{box(a,.39,.29,.28,x,y+.15,0,palette.purple);panel(a,.25,.13,x,y+.15,.145,crownMat);}}}

function arcade(o){const a=new T.Group();a.position.set(o.x,0,o.y);a.rotation.y=o.yaw;world.add(a);box(a,.95,.13,.92,0,.1,0,palette.dark);box(a,.87,1.75,.79,0,1,0,palette.purple);box(a,.73,.64,.05,0,1.43,.42,palette.dark);panel(a,.61,.48,0,1.43,.455,screenMat);box(a,.89,.12,.97,0,.99,.12,palette.trim);box(a,.08,.12,.08,-.2,1.09,.36,palette.light);box(a,.12,.04,.12,.19,1.07,.36,palette.cream);box(a,.88,.22,.82,0,1.98,0,palette.panel);box(a,.75,.1,.03,0,1.98,.43,palette.light);}
const loader=new GLTFLoader(),models=new Map();let ready=0;
function get(asset){if(!models.has(asset))models.set(asset,loader.loadAsync('./game-center-assets/'+asset+'.glb').then(r=>r.scene));return models.get(asset);}
async function furniture(o){try{const source=await get(o.asset),model=source.clone(true),pivot=new T.Group();pivot.add(model);model.rotation.y=o.yaw||0;pivot.updateMatrixWorld(true);const bound=new T.Box3().setFromObject(pivot),size=bound.getSize(new T.Vector3()),center=bound.getCenter(new T.Vector3());const scale=Math.min(o.w/Math.max(.001,size.x),o.h/Math.max(.001,size.z),o.height/Math.max(.001,size.y));if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid asset size');model.position.sub(center);model.position.y+=size.y/2;pivot.scale.setScalar(scale);pivot.position.set(o.x,.06,o.y);if(o.tint)model.traverse(m=>{if(!m.isMesh)return;const recolor=old=>{const copy=old.clone();if(copy.color&&/carpet|wood/i.test(old.name||''))copy.color.set(o.tint);copy.roughness=.86;copy.metalness=0;return copy};m.material=Array.isArray(m.material)?m.material.map(recolor):recolor(m.material);});model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});world.add(pivot);ready++;}catch(error){missing.push(o.id);console.warn('Optional asset',o.id,error);box(world,o.w,.45,o.h,o.x,.23,o.y,palette.panel);}}


 // Start all four distinct local GLBs together; reuse parsed source scenes.
 for(const id of new Set(layout.objects.filter(o=>o.asset).map(o=>o.asset)))get(id).catch(()=>{});
 for(const o of layout.objects.filter(o=>o.id!=='terminal')){
  try{if(o.kind==='display-shelf')shelf(o);else if(o.kind==='arcade')arcade(o);else{await furniture(o);if(missing.includes(o.id))throw Error('Optional model missing');}bake(o.id,collect(),new T.Vector3(o.x,0,o.y),128);}
  catch(e){world.clear();if(!missing.includes(o.id))missing.push(o.id);console.warn('Game center fixture',o.id,e);}
 }
 }finally{
  const geometry=new Set(),materials=new Set(),textures=new Set();
  const release=obj=>obj.traverse(o=>{if(o.geometry)geometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);});
  release(resources);release(world);for(const q of geometry)q.dispose();for(const m of materials){for(const t of Object.values(m))if(t?.isTexture)textures.add(t);m.dispose();}for(const t of textures)t.dispose();renderer.dispose();renderer.forceContextLoss();
 }
}
export function drawSprite(g,id,x,y,zoom,tile){const s=sprites.get(id);if(!s)return false;const k=zoom*tile*Math.SQRT2/s.ppu;g.drawImage(s.canvas,x-s.ax*k,y-s.ay*k,s.canvas.width*k,s.canvas.height*k);return true;}

import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const status=document.querySelector('#status'), host=document.querySelector('#view');
const response=await fetch('./game-center-layout.json');if(!response.ok)throw Error('Room layout unavailable');
const layout=await response.json();
const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,10,-10,.1,100),renderer=new T.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
host.append(renderer.domElement);
scene.add(new T.HemisphereLight(0xf3e6ff,0x594762,2.1));
const sun=new T.DirectionalLight(0xffe8cf,2.5);sun.position.set(-6,12,8);scene.add(sun);
const fill=new T.DirectionalLight(0xc9bcff,1.05);fill.position.set(8,5,-6);scene.add(fill);
const mat=(color,emissive=0)=>new T.MeshStandardMaterial({color,roughness:.78,emissive,emissiveIntensity:emissive?.35:0});
const palette={floor:mat(0x8e82a2),floor2:mat(0x9488a9),trim:mat(0x40354f),wall:mat(0x75668b),panel:mat(0x9c8ab6),light:mat(0xdfc7ff,0x9f79d5),wood:mat(0xb29b8c),screen:mat(0x65558f,0x524181),purple:mat(0x65527e),dark:mat(0x30283c),cream:mat(0xe1c9ae)};
function box(parent,w,h,d,x,y,z,m){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
function cylinder(parent,r1,r2,h,x,y,z,m,n=8){const mesh=new T.Mesh(new T.CylinderGeometry(r1,r2,h,n),m);mesh.position.set(x,y,z);mesh.rotation.y=Math.PI/8;parent.add(mesh);return mesh;}
const world=new T.Group();scene.add(world);world.position.set(-8,0,-7);
box(world,16.4,.28,14.4,8,-.14,7,palette.trim);
for(let x=0;x<16;x++)for(let z=0;z<14;z++)box(world,.985,.055,.985,x+.5,0,z+.5,(x+z)%2?palette.floor:palette.floor2);
for(const [x,z,w,d] of [[8,0,16.3,.24],[0,7,.24,14.2],[16,7,.24,14.2],[3.1,14,6.2,.24],[12.9,14,6.2,.24]]){const tall=z===0||x===0;const h=tall?3.6:.35;box(world,w,h,d,x,h/2,z,palette.wall);box(world,w+.03,.11,d+.03,x,h+.05,z,palette.trim);box(world,w+.03,.16,d+.03,x,.13,z,palette.trim);}
for(let x=1.5;x<16;x+=3.25){box(world,2.8,2.6,.055,x,1.8,.15,palette.panel);box(world,2.8,.035,.08,x,3.1,.18,palette.light);}
for(let z=1.5;z<14;z+=3.25){box(world,.055,2.6,2.8,.15,1.8,z,palette.panel);box(world,.08,.035,2.8,.18,3.1,z,palette.light);}
box(world,3.6,.045,.85,8,.06,13.6,palette.wood);
function sign(text,sub){const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d');g.fillStyle='#40334f';g.fillRect(0,0,1024,256);g.strokeStyle='#bda5e2';g.lineWidth=7;g.strokeRect(9,9,1006,238);g.textAlign='center';g.fillStyle='#f6ecff';g.font='bold 88px system-ui';g.fillText(text,512,116);g.fillStyle='#e2d3f0';g.font='38px system-ui';g.fillText(sub,512,185);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const mesh=new T.Mesh(new T.PlaneGeometry(4.2,1.05),new T.MeshBasicMaterial({map:tx}));mesh.position.set(8,2.65,.19);world.add(mesh);}
sign('KEKIP','OYUN MERKEZİ');
const terminal=new T.Group();terminal.position.set(8,0,6.1);world.add(terminal);
// Low octagonal shared console, not a collection of game-specific stations.
cylinder(terminal,2.02,2.02,.045,0,.045,0,palette.purple,48);
cylinder(terminal,1.52,1.58,.18,0,.15,0,palette.dark);
cylinder(terminal,1.24,1.42,1.02,0,.72,0,palette.purple);
cylinder(terminal,1.44,1.31,.1,0,1.28,0,palette.light);
cylinder(terminal,1.45,1.45,.14,0,1.4,0,palette.wood);
for(let i=0;i<4;i++){const a=i*Math.PI/2;const part=new T.Group();part.rotation.y=a;terminal.add(part);box(part,.92,.1,.62,0,1.56,1.04,palette.dark);const display=box(part,.81,.045,.51,0,1.63,1.04,palette.screen);display.rotation.x=-.12;}
cylinder(terminal,.17,.25,.76,0,1.86,0,palette.trim);
cylinder(terminal,.67,.63,.17,0,2.31,0,palette.purple);
cylinder(terminal,.69,.69,.035,0,2.42,0,palette.light);
function arcade(o){const a=new T.Group();a.position.set(o.x,0,o.y);a.rotation.y=o.yaw;world.add(a);box(a,.95,.13,.92,0,.1,0,palette.dark);box(a,.87,1.75,.79,0,1,0,palette.purple);box(a,.73,.64,.05,0,1.43,.42,palette.dark);box(a,.61,.48,.06,0,1.43,.455,palette.screen);box(a,.89,.12,.97,0,.99,.12,palette.trim);box(a,.08,.12,.08,-.2,1.09,.36,palette.light);box(a,.12,.04,.12,.19,1.07,.36,palette.cream);box(a,.88,.22,.82,0,1.98,0,palette.panel);box(a,.75,.1,.03,0,1.98,.43,palette.light);}
const loader=new GLTFLoader(),models=new Map();let ready=0,missing=[];
function get(asset){if(!models.has(asset))models.set(asset,loader.loadAsync('./game-center-assets/'+asset+'.glb').then(r=>r.scene));return models.get(asset);}
async function furniture(o){try{const source=await get(o.asset),model=source.clone(true),pivot=new T.Group();pivot.add(model);model.rotation.y=o.yaw||0;pivot.updateMatrixWorld(true);const bound=new T.Box3().setFromObject(pivot),size=bound.getSize(new T.Vector3()),center=bound.getCenter(new T.Vector3());const scale=Math.min(o.w/Math.max(.001,size.x),o.h/Math.max(.001,size.z),o.height/Math.max(.001,size.y));if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid asset size');model.position.sub(center);model.position.y+=size.y/2;pivot.scale.setScalar(scale);pivot.position.set(o.x,.06,o.y);if(o.tint)model.traverse(m=>{if(!m.isMesh)return;const recolor=old=>{const copy=old.clone();copy.color?.multiply(new T.Color(o.tint));return copy};m.material=Array.isArray(m.material)?m.material.map(recolor):recolor(m.material);});world.add(pivot);ready++;}catch(error){missing.push(o.id);console.warn('Optional asset',o.id,error);box(world,o.w,.45,o.h,o.x,.23,o.y,palette.panel);}}
for(const o of layout.objects.filter(o=>o.kind==='arcade'))arcade(o);
let zoom=1;const target=new T.Vector3(0,1,0);camera.position.set(20,17,20);camera.lookAt(target);
function render(){const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),aspect=w/h,half=Math.max(10,12/aspect)/zoom;camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.render(scene,camera);}
new ResizeObserver(render).observe(host);document.querySelector('#plus').onclick=()=>{zoom=Math.min(1.5,zoom+.15);render()};document.querySelector('#minus').onclick=()=>{zoom=Math.max(.65,zoom-.15);render()};
render();await Promise.all(layout.objects.filter(o=>o.asset).map(furniture));status.textContent=ready+' mobilya yerleşimi'+(missing.length?' · '+missing.length+' geçici model':' · hazır');render();

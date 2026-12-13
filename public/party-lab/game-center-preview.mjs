import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {games} from './game-center-games.mjs';
const status=document.querySelector('#status'), host=document.querySelector('#view');
const response=await fetch('./game-center-layout.json');if(!response.ok)throw Error('Room layout unavailable');
const layout=await response.json();
const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,10,-10,.1,100),renderer=new T.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
host.append(renderer.domElement);
scene.add(new T.HemisphereLight(0xf3e6ff,0x594762,1.65));
const sun=new T.DirectionalLight(0xffe8cf,2.5);sun.position.set(-6,12,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:35});sun.shadow.normalBias=.035;scene.add(sun);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const fill=new T.DirectionalLight(0xc9bcff,1.05);fill.position.set(8,5,-6);scene.add(fill);
const mat=(color,emissive=0)=>new T.MeshStandardMaterial({color,roughness:.78,emissive,emissiveIntensity:emissive ? .35 : 0});
const palette={warm:mat(0xffd6ad,0xe6a96a),rug:mat(0x79618e),rugBorder:mat(0xa18ab8),floor:mat(0xaaa0b5),floor2:mat(0xb0a6ba),trim:mat(0x40354f),wall:mat(0x75668b),panel:mat(0x9c8ab6),light:mat(0xdfc7ff,0x9f79d5),wood:mat(0xb29b8c),screen:mat(0x65558f,0x524181),purple:mat(0x65527e),dark:mat(0x30283c),cream:mat(0xe1c9ae)};
function box(parent,w,h,d,x,y,z,m){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=h>.17;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function cylinder(parent,r1,r2,h,x,y,z,m,n=8){const mesh=new T.Mesh(new T.CylinderGeometry(r1,r2,h,n),m);mesh.position.set(x,y,z);mesh.rotation.y=Math.PI/8;mesh.castShadow=h>.17;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
const world=new T.Group();scene.add(world);world.position.set(-8,0,-7);
box(world,16.4,.28,14.4,8,-.14,7,palette.trim);
// One floor geometry, thin seams rather than a heavy stack of individual tiles.
box(world,16,.055,14,8,0,7,palette.floor);
const seams=new T.LineSegments(new T.BufferGeometry().setFromPoints([
 ...Array.from({length:15},(_,i)=>[new T.Vector3(i+1,.031,0),new T.Vector3(i+1,.031,14)]).flat(),
 ...Array.from({length:13},(_,i)=>[new T.Vector3(0,.031,i+1),new T.Vector3(16,.031,i+1)]).flat()
]),new T.LineBasicMaterial({color:0x847891,transparent:true,opacity:.35}));world.add(seams);
function wall(x,z,w,d,h){box(world,w,h,d,x,h/2,z,palette.wall);box(world,w+.035,.14,d+.035,x,h+.07,z,palette.trim);box(world,w+.03,.16,d+.03,x,.13,z,palette.trim);}
wall(8,0,16.3,.24,3.65);
for(const x of [0,16]){wall(x,4.4,.24,8.8,3.45);wall(x,11.4,.24,5.2,.40);}
wall(3.1,14,6.2,.24,.35);wall(12.9,14,6.2,.24,.35);
for(let x=.5;x<16;x+=.5)box(world,.035,3.2,.055,x,1.8,.14,palette.trim);
for(const x of [.24,15.76])for(let z=1.5;z<8.8;z+=2.9){box(world,.055,2.6,2.55,x,1.75,z,palette.panel);box(world,.10,.035,2.5,x,3.12,z,palette.warm);}
box(world,15.5,.045,.12,8,.24,.19,palette.warm);
box(world,3.6,.045,.85,8,.06,13.6,palette.wood);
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
box(world,5.7,2.85,.10,8,1.81,.19,palette.purple);
panel(world,4.45,2.225,8,2.02,.25,signMat);
function lamp(x,z,rotation=0){const a=new T.Group();a.position.set(x,1.95,z);a.rotation.y=rotation;world.add(a);box(a,.23,.67,.16,0,0,0,palette.trim);box(a,.145,.50,.17,0,0,.06,palette.warm);}
for(const x of [1.65,5.2,10.8,14.35])lamp(x,.27);
for(const z of [2.0,7.75]){lamp(.27,z,Math.PI/2);lamp(15.73,z,-Math.PI/2);}
function rug(x,z,radius,inner,n=48){cylinder(world,radius,radius,.026,x,.048,z,palette.rugBorder,n);cylinder(world,inner,inner,.023,x,.064,z,palette.rug,n);}
rug(8,6.1,2.22,2.08,8);rug(3.15,10.65,2.27,2.14);rug(12.85,10.65,2.27,2.14);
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
function shelf(o){const a=new T.Group();a.position.set(o.x,0,o.y);world.add(a);const w=o.w,h=o.height,d=o.h;box(a,w,h,.09,0,h/2,-d/2+.04,palette.purple);for(const x of [-w/2+.07,w/2-.07])box(a,.14,h,d,x,h/2,0,palette.trim);box(a,w,.35,d,0,.18,0,palette.trim);for(const y of [.38,1.12,1.86,2.60]){box(a,w,.09,d,0,y,0,palette.wood);if(y>.5)box(a,w-.25,.034,.04,0,y-.065,.31,palette.warm);}for(const [x,y,k] of [[-.8,.44,0],[.75,.44,1],[-.6,1.18,1],[.65,1.18,0],[-.9,1.92,1],[.7,1.92,0]]){if(k){for(let i=0;i<3;i++)box(a,.14,.35,.23,x+i*.16,y+.17,0,i%2?palette.panel:palette.purple);}else{box(a,.39,.29,.28,x,y+.15,0,palette.purple);panel(a,.25,.13,x,y+.15,.145,crownMat);}}}
for(const o of layout.objects.filter(o=>o.kind==='display-shelf'))shelf(o);
function arcade(o){const a=new T.Group();a.position.set(o.x,0,o.y);a.rotation.y=o.yaw;world.add(a);box(a,.95,.13,.92,0,.1,0,palette.dark);box(a,.87,1.75,.79,0,1,0,palette.purple);box(a,.73,.64,.05,0,1.43,.42,palette.dark);panel(a,.61,.48,0,1.43,.455,screenMat);box(a,.89,.12,.97,0,.99,.12,palette.trim);box(a,.08,.12,.08,-.2,1.09,.36,palette.light);box(a,.12,.04,.12,.19,1.07,.36,palette.cream);box(a,.88,.22,.82,0,1.98,0,palette.panel);box(a,.75,.1,.03,0,1.98,.43,palette.light);}
const loader=new GLTFLoader(),models=new Map();let ready=0,missing=[];
function get(asset){if(!models.has(asset))models.set(asset,loader.loadAsync('./game-center-assets/'+asset+'.glb').then(r=>r.scene));return models.get(asset);}
async function furniture(o){try{const source=await get(o.asset),model=source.clone(true),pivot=new T.Group();pivot.add(model);model.rotation.y=o.yaw||0;pivot.updateMatrixWorld(true);const bound=new T.Box3().setFromObject(pivot),size=bound.getSize(new T.Vector3()),center=bound.getCenter(new T.Vector3());const scale=Math.min(o.w/Math.max(.001,size.x),o.h/Math.max(.001,size.z),o.height/Math.max(.001,size.y));if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid asset size');model.position.sub(center);model.position.y+=size.y/2;pivot.scale.setScalar(scale);pivot.position.set(o.x,.06,o.y);if(o.tint)model.traverse(m=>{if(!m.isMesh)return;const recolor=old=>{const copy=old.clone();if(copy.color&&/carpet|wood/i.test(old.name||''))copy.color.set(o.tint);copy.roughness=.86;copy.metalness=0;return copy};m.material=Array.isArray(m.material)?m.material.map(recolor):recolor(m.material);});model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});world.add(pivot);ready++;}catch(error){missing.push(o.id);console.warn('Optional asset',o.id,error);box(world,o.w,.45,o.h,o.x,.23,o.y,palette.panel);}}
for(const o of layout.objects.filter(o=>o.kind==='arcade'))arcade(o);
const dialog=document.querySelector('#game-terminal'),openButton=document.querySelector('#terminal-open'),gameList=document.querySelector('#game-list');
for(const game of games){const a=document.createElement('a'),label=document.createElement('strong'),category=document.createElement('small');a.href=game.href;a.dataset.gameId=game.id;label.textContent=game.title;category.textContent=game.category;a.append(label,category);gameList.append(a);}
function openGames(){if(!dialog.open)dialog.showModal();}
openButton.onclick=openGames;document.querySelector('#game-close').onclick=()=>dialog.close();
const raycaster=new T.Raycaster(),pointer=new T.Vector2();
function terminalHit(e){const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(terminal.children,true);return hits.some(h=>h.point.y>.16);}
renderer.domElement.addEventListener('pointermove',e=>{renderer.domElement.style.cursor=terminalHit(e)?'pointer':'default';});
renderer.domElement.addEventListener('click',e=>{if(terminalHit(e))openGames();});
let zoom=1;const target=new T.Vector3(0,1.05,0);camera.position.set(3,19,27);camera.lookAt(target);
function render(){const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),aspect=w/h,half=Math.max(7.8,9.6/aspect)/zoom;camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.render(scene,camera);const q=terminal.getWorldPosition(new T.Vector3());q.y=1.8;q.project(camera);openButton.style.left=((q.x+1)*w/2)+'px';openButton.style.top=((1-q.y)*h/2)+'px';}
new ResizeObserver(render).observe(host);document.querySelector('#plus').onclick=()=>{zoom=Math.min(1.5,zoom+.15);render()};document.querySelector('#minus').onclick=()=>{zoom=Math.max(.65,zoom-.15);render()};
render();await Promise.all(layout.objects.filter(o=>o.asset).map(furniture));status.textContent=ready+' mobilya yerleşimi'+(missing.length?' · '+missing.length+' geçici model':' · hazır');window.gameCenterPreviewAudit={ready,missing,fixtureCount:layout.objects.length};render();

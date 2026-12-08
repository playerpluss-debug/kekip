// KEKIP Premium Avatar 3.0 — experimental 3D model. No legacy runtime dependencies.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const stage=document.getElementById('stage'),status=document.getElementById('status');
const scene=new T.Scene();scene.background=new T.Color(0x211a31);
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);
const renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;stage.appendChild(renderer.domElement);
const mat=(color,roughness=.7)=>new T.MeshStandardMaterial({color,roughness,metalness:0});
const skin=mat(0xd9a38b,.72),lip=mat(0xa96c65),ear=mat(0xc38a78),shirt=mat(0x69547e,.88),trim=mat(0x493c62,.85),pants=mat(0x37354e,.9),shoe=mat(0x686176,.65),sole=mat(0x292733),white=mat(0xfff6ed,.35),iris=mat(0xa97943,.4),pupil=mat(0x28202a,.3),brow=mat(0x49332e,.8);
const avatar=new T.Group();scene.add(avatar);
function mesh(geo,material,parent=avatar){const m=new T.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function oval(parent,material,x,y,z,rx,ry,rz){const m=mesh(new T.SphereGeometry(1,32,24),material,parent);m.position.set(x,y,z);m.scale.set(rx,ry,rz);return m;}
function ringMesh(rings,material,parent=avatar,segments=40){ // smooth continuous cross-section surface
 const vertices=[],indices=[];for(const [y,rx,rz,x=0,z=0] of rings){for(let j=0;j<segments;j++){const a=j/segments*Math.PI*2;vertices.push(x+rx*Math.cos(a),y,z+rz*Math.sin(a));}}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){const a=i*segments+j,b=i*segments+(j+1)%segments,c=b+segments,d=a+segments;indices.push(a,d,b,b,d,c);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();return mesh(geo,material,parent);
}
function sectionCurve(rings,material,parent=avatar){const curve=new T.CatmullRomCurve3(rings.map(r=>new T.Vector3(r[1],r[0],r[2])),false,'centripetal');const samples=[];for(let i=0;i<=40;i++){const p=curve.getPoint(i/40);samples.push([p.y,Math.max(.001,p.x),Math.max(.001,p.z)]);}return ringMesh(samples,material,parent);}
// Proportions: 4.9 head heights, tapered waist, fully rounded shoulder profile.
const torso=sectionCurve([[.80,.001,.001],[.82,.24,.13],[.91,.26,.15],[1.03,.235,.145],[1.20,.285,.165],[1.34,.32,.16],[1.41,.27,.135],[1.46,.12,.105],[1.47,.001,.001]],shirt);
sectionCurve([[1.36,.001,.001],[1.38,.104,.085],[1.46,.104,.087],[1.58,.096,.085],[1.60,.001,.001]],skin);
sectionCurve([[.68,.001,.001],[.70,.23,.145],[.82,.255,.16],[.92,.23,.15],[.94,.001,.001]],pants);
const head=new T.Group();head.position.set(0,1.78,0);avatar.add(head);
sectionCurve([[-.25,.001,.001],[-.235,.095,.09],[-.19,.19,.155],[-.10,.245,.205],[.04,.267,.218],[.18,.23,.195],[.27,.145,.13],[.30,.001,.001]],skin,head);
for(const s of [-1,1]){
 oval(head,skin,s*.259,-.02,-.006,.045,.077,.049);oval(head,ear,s*.284,-.02,.022,.017,.048,.014);
 const eye=new T.Group();eye.position.set(s*.095,.025,.201);eye.rotation.y=s*.31;head.add(eye);
 oval(eye,white,0,0,0,.059,.039,.018);oval(eye,iris,0,0,.015,.029,.030,.009);oval(eye,pupil,0,0,.022,.014,.018,.005);oval(eye,white,-.010,.010,.027,.007,.007,.003);
 oval(eye,brow,0,.063,-.008,.055,.010,.011).rotation.z=-s*.065;
}
oval(head,skin,0,-.055,.213,.037,.056,.036);oval(head,skin,0,-.085,.239,.038,.026,.025);
oval(head,lip,0,-.145,.187,.054,.010,.010);
// Individual articulated limb nodes, ready for future deformation and animation.
const joints={};
for(const s of [-1,1]){
 const shoulder=new T.Group();shoulder.position.set(s*.275,1.345,0);shoulder.rotation.z=s*.12;avatar.add(shoulder);
 sectionCurve([[-.21,.001,.001],[-.20,.092,.085],[-.14,.102,.093],[-.045,.12,.105],[.025,.11,.095],[.07,.001,.001]],shirt,shoulder);
 sectionCurve([[-.36,.001,.001],[-.33,.066,.061],[-.24,.083,.077],[-.13,.080,.073],[-.10,.001,.001]],skin,shoulder);
 const elbow=new T.Group();elbow.position.y=-.32;shoulder.add(elbow);
 sectionCurve([[-.27,.001,.001],[-.255,.047,.047],[-.17,.065,.059],[-.06,.075,.068],[.025,.068,.061],[.04,.001,.001]],skin,elbow);
 const hand=new T.Group();hand.position.y=-.28;elbow.add(hand);oval(hand,skin,0,-.04,0,.054,.080,.040);oval(hand,skin,-s*.041,-.018,.025,.023,.048,.024).rotation.z=-s*.27;
 const hip=new T.Group();hip.position.set(s*.125,.80,0);avatar.add(hip);
 sectionCurve([[-.39,.001,.001],[-.37,.078,.076],[-.25,.099,.096],[-.08,.119,.12],[.045,.11,.11],[.06,.001,.001]],pants,hip);
 const knee=new T.Group();knee.position.y=-.35;hip.add(knee);
 sectionCurve([[-.35,.001,.001],[-.33,.064,.061],[-.24,.075,.076],[-.1,.084,.085],[.035,.078,.077],[.05,.001,.001]],pants,knee);
 const foot=new T.Group();foot.position.set(0,-.345,.035);knee.add(foot);
 oval(foot,sole,0,-.075,.035,.087,.025,.148);oval(foot,shoe,0,-.047,.039,.084,.056,.137);
 joints[s===1?'right':'left']={shoulder,elbow,hip,knee,foot};
}
const ground=mesh(new T.CircleGeometry(1.25,96),mat(0x463957),scene);ground.rotation.x=-Math.PI/2;ground.position.y=-.002;ground.castShadow=false;
scene.add(new T.HemisphereLight(0xfff1ee,0x6c537d,2.0));
const key=new T.DirectionalLight(0xffe1c7,3.3);key.position.set(3,5,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-2;key.shadow.camera.right=2;key.shadow.camera.top=3;key.shadow.camera.bottom=-2;key.shadow.normalBias=.015;scene.add(key);
const rim=new T.DirectionalLight(0xbca5ff,2.1);rim.position.set(-3,3,-3);scene.add(rim);
let yaw=0,targetYaw=0,zoom=3.6,spin=false,drag=null;
function resize(){const w=stage.clientWidth,h=stage.clientHeight,a=w/Math.max(h,1);camera.left=-zoom*a/2;camera.right=zoom*a/2;camera.top=zoom/2;camera.bottom=-zoom/2;camera.position.set(0,2.2,6);camera.lookAt(0,1.05,0);camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(stage);resize();
const names=['Ön','Sağ ön','Sağ','Sağ arka','Arka','Sol arka','Sol','Sol ön'];names.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{spin=false;targetYaw=i*Math.PI/4;document.querySelectorAll('#views button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));};b.setAttribute('aria-pressed',String(i===0));document.getElementById('views').append(b);});
document.getElementById('zoom').oninput=e=>{zoom=Number(e.target.value);resize();};document.getElementById('spin').onclick=()=>{spin=!spin;};
renderer.domElement.onpointerdown=e=>{drag=e.clientX;spin=false;renderer.domElement.setPointerCapture(e.pointerId);};renderer.domElement.onpointermove=e=>{if(drag!==null){targetYaw+=(e.clientX-drag)*.012;drag=e.clientX;}};renderer.domElement.onpointerup=renderer.domElement.onpointercancel=()=>{drag=null;};
renderer.setAnimationLoop(()=>{if(spin)targetYaw+=.008;const d=Math.atan2(Math.sin(targetYaw-yaw),Math.cos(targetYaw-yaw));yaw+=d*.18;avatar.rotation.y=yaw;renderer.render(scene,camera);});
status.textContent='3D prototip hazır — anatomik tasarım incelemesi. Henüz animasyon veya skinning yok.';

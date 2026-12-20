import {games,festival,current,actions} from './festival-index.mjs';
import {createFestivalHall} from './festival-hall.mjs';
const festivalHalls={};
import {activeFork,createRouteChoice} from './crown-route-choice.mjs?v=tide2';
import {createGameClock} from './crown-game-clock.mjs?v=tempo1';
import {frameBudget,adaptiveScale,qualityPixelCap,frameMonitor,shadowRefresh} from './crown-frame-budget.mjs?v=perf2';
import {createArrivalCard} from './crown-arrival.mjs?v=festival1';
import {connectionNotice,updateHallConnection,lazyHall} from './crown-link.mjs?v=perf1';
import {direct} from './kekipoly-director.mjs?v=festival19';
import {kingdom} from './kekipoly-stage.mjs?v=midnight1';
import {createBoardOcclusion,meshOccluder,boardSubjects,batchOpaqueBuilding} from './arena-world-occlusion.mjs?v=perf2';
import {mountBoardSocial} from './arena-world-social.mjs?v=festival19';
import {createFieldHall} from './kekipoly-field-hall.mjs';
import {createIceHall} from './arena-world-ice.mjs?v=assets2';
import {createBalanceHall} from './arena-world-balance.mjs?v=assets2';
import {createGlassHall} from './arena-world-glass.mjs?v=assets2';
import {createLuckHall} from './arena-world-luck.mjs?v=assets2';
import {createTimingHall} from './arena-world-timing.mjs?v=tide2';
import {createLengthHall} from './arena-world-length.mjs?v=tide2';
import {createColorHall} from './arena-world-color.mjs?v=tide2';
import {createReflexHall} from './arena-world-reflex.mjs?v=tide2';
import {crownUI,colors,zone,zones} from './crown-ui.mjs?v=tempo1';
import {drawCrownTile} from './crown-tile-art.mjs?v=1';
import {raceStage} from './crown-stage.mjs?v=impact2';
import {createCrownWorld} from './crown-world.mjs?v=perf2';
import {createBoardDice,diceRoute} from './arena-world-dice.mjs?v=starlight1';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {districts,nodes as classicNodes,routePoint,routeBetweenStops,mapMeta} from './arena-world-layout.mjs?v=7';
import {skyways,crownNodes,crownRoadLanes,crownRouteBetweenStops} from './crown-routes.mjs?v=aurora2';
import {addKingdomScenery} from './arena-world-scenery.mjs?v=23';
import {createKingdomArchitecture,buildingLevels} from './arena-world-architecture.mjs?v=2';
import {createSettlementFrontages} from './arena-world-settlements.mjs?v=3-fade';
const $=id=>document.getElementById(id),view=$('view'),status=$('status');
const audit=window.arenaWorldAudit={...mapMeta,revision:'arena-live-5',loadedAssets:[],failedAssets:[],ready:false,selected:1};
const liveMatch=new URLSearchParams(location.search).get('sync')==='1'&&/^[A-F0-9]{16}$/.test(new URLSearchParams(location.search).get('room')||'');
const nodes=liveMatch?crownNodes:classicNodes;if(liveMatch)audit.route='branch-network';
const arrivalCard=createArrivalCard($('crown-arrival'));
const scene=new T.Scene();scene.background=new T.Color('#9c87c2');scene.fog=new T.FogExp2('#9c87c2',.0026);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});let pixelCap=qualityPixelCap(innerWidth,innerHeight,devicePixelRatio,{live:liveMatch});renderer.setPixelRatio(pixelCap);audit.pixelRatio=renderer.getPixelRatio();renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;view.append(renderer.domElement);
const camera=new T.PerspectiveCamera(39,1,.1,400),controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=liveMatch?9:20;controls.maxDistance=260;controls.minPolarAngle=.20;controls.maxPolarAngle=1.20;
scene.add(new T.HemisphereLight(0xe9d9ff,0x493461,1.35));const sun=new T.DirectionalLight(0xffd7a8,2.65);sun.position.set(-38,48,24);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-46,right:46,top:38,bottom:-38,near:1,far:130});sun.shadow.normalBias=.045;scene.add(sun);const fill=new T.DirectionalLight(0xc6acff,1.15);fill.position.set(30,15,-45);scene.add(fill);
const mats=new Map();function mat(color,extra={}){const key=JSON.stringify([color,extra]);if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness:.78,...extra}));return mats.get(key);}
const cube=new T.BoxGeometry(1,1,1),ball=new T.IcosahedronGeometry(1,1),cylinder=new T.CylinderGeometry(1,1,1,12),cone=new T.ConeGeometry(1,1,12);
function mesh(g,m,x,y,z,sx=1,sy=1,sz=1,parent=scene,shadow=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=shadow;o.receiveShadow=true;o.userData.kingdomStatic=true;parent.add(o);return o;}
const box=(m,x,y,z,w,h,d,parent=scene)=>mesh(cube,m,x,y,z,w,h,d,parent),cyl=(m,x,y,z,r,h,parent=scene)=>mesh(cylinder,m,x,y,z,r,h,r,parent);
const stone=mat('#b7a1c9'),gold=mat('#e2ba7c'),cream=mat('#ead3b9'),roof=mat('#7349aa'),wood=mat('#71516b'),garden=mat('#537e58'),glow=mat('#ffdc95',{emissive:'#e99a4e',emissiveIntensity:.65});
function ellipse(shape,cx,cz,rx,rz,reverse=false,organic=false){for(let i=0;i<=120;i++){const a=(reverse?-1:1)*i*Math.PI*2/120,r=organic?1+.025*Math.sin(7*a)+.025*Math.cos(3*a):1,x=cx+rx*r*Math.cos(a),y=-(cz+rz*r*Math.sin(a));if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);}shape.closePath();}
function slab(rx,rz,y,depth,color,hole){const s=new T.Shape();ellipse(s,0,0,rx,rz,false,true);if(hole){const h=new T.Path();ellipse(h,0,2,12,9,true);s.holes.push(h);}const o=mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.28,bevelThickness:(liveMatch&&hole) ? .004 : .15,bevelSegments:2,steps:1}),mat(color),0,y,0);o.rotation.x=-Math.PI/2;}
slab(39,31,-5.4,4.3,'#57465e',false);slab(38.6,30.6,-1.08,1.08,'#52694e',true);
const ground=mat('#52694e');
ground.onBeforeCompile=sh=>{
 sh.vertexShader='varying vec3 groundWorld;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\ngroundWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
 sh.fragmentShader='varying vec3 groundWorld;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 p=groundWorld.xz;float q=sin(p.x*.21+sin(p.y*.31)*1.5)*cos(p.y*.25+p.x*.10);
 float fine=sin(p.x*9.1+p.y*5.1+sin(p.y*3.7)*2.)*sin(p.y*7.9-p.x*3.6+cos(p.x*4.2)*2.);
 diffuseColor.rgb*=.86+q*.17+fine*.042;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.105,.20),smoothstep(.18,.77,q)*.25);`);
};

const sea=mesh(new T.PlaneGeometry(500,500),mat('#174b76',{roughness:.24,metalness:.18}),0,-5.55,0,1,1,1,scene,false);sea.rotation.x=-Math.PI/2;
const seaTime={value:0};sea.material.onBeforeCompile=sh=>{
 sh.uniforms.seaTime=seaTime;
 sh.vertexShader='varying vec3 seaWorld;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nseaWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
 sh.fragmentShader='uniform float seaTime; varying vec3 seaWorld;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 wp=seaWorld.xz;float a=sin(wp.x*.82+wp.y*.53+seaTime*.45+sin(wp.y*.28)*1.5);float b=sin(wp.x*.24-wp.y*1.4-seaTime*.62);
 float coast=length(wp/vec2(39.0,31.0));float shallow=1.-smoothstep(1.0,1.19,coast);float bands=pow(max(0.,sin(coast*70.+sin(wp.x*.28+wp.y*.3)*1.2-seaTime*.8)),8.0)*shallow;
 float foam=pow(max(0.,sin(coast*110.+a*1.7+b*.7-seaTime*1.4)),12.)*smoothstep(.96,1.02,coast)*(1.-smoothstep(1.02,1.14,coast));
 diffuseColor.rgb=mix(diffuseColor.rgb*(.89+.065*a+.04*b),vec3(.045,.24,.32),shallow*.48)+vec3(.065,.13,.15)*bands*.52+vec3(.24,.50,.54)*foam;`);
};
const lake=mesh(new T.CircleGeometry(1,96),mat('#458ac2',{roughness:.18,metalness:.23}),0,-.30,2,12.1,9.1,1,scene,false);lake.rotation.x=-Math.PI/2;
// Remove artificial concentric water rings; animated lake shader supplies the surface detail.
const pos=[],idx=[];for(let i=0;i<=352;i++){const t=i/352,p=routePoint(t),a=routePoint(t-.0001),b=routePoint(t+.0001),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);for(const sign of [-1,1])pos.push(p.x-sign*dz/l*1.68,.14,p.z+sign*dx/l*1.68);if(i<352){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}}
const ribbon=new T.BufferGeometry();ribbon.setAttribute('position',new T.Float32BufferAttribute(pos,3));ribbon.setIndex(idx);ribbon.computeVertexNormals();
let roadMat=mat('#514063',{side:T.DoubleSide});
if(liveMatch){
 // The walkable geometry is unchanged. A single vertex-coloured road material
 // blends regional surfaces; the shader adds subtle local grain and joints.
 const tones=['#8c7054','#6d626d','#8faec2','#b1a18a','#55454c','#81917a'].map(c=>new T.Color(c)),roadColors=[],roadUV=[];
 for(let i=0;i<=352;i++){
  const p=routePoint((i%352)/352),n=classicNodes.reduce((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)<Math.hypot(p.x-b.x,p.z-b.z)?a:b);
  const k=zone(n.id),c=tones[k].clone(),prev=classicNodes[(n.id+42)%44],next=classicNodes[n.id%44];
  for(const q of [prev,next]){const d=Math.hypot(p.x-n.x,p.z-n.z),e=Math.hypot(p.x-q.x,p.z-q.z);if(zone(q.id)!==k&&e-d<2)c.lerp(tones[zone(q.id)],.5*Math.max(0,1-(e-d)/2));}
  for(const side of [0,1]){roadColors.push(c.r,c.g,c.b);roadUV.push(side,i/352*150);}
 }
 ribbon.setAttribute('color',new T.Float32BufferAttribute(roadColors,3));ribbon.setAttribute('uv',new T.Float32BufferAttribute(roadUV,2));
 roadMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide});
 roadMat.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec2 crownRoadUV;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncrownRoadUV=uv;');
  sh.fragmentShader='varying vec2 crownRoadUV;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=crownRoadUV;
    float grain=sin(p.x*91.+p.y*11.)*sin(p.y*37.-p.x*19.);
    float seam=1.-smoothstep(.02,.09,abs(fract(p.y*.73)-.5));
    float edge=smoothstep(.31,.49,abs(p.x-.5));
    float line=1.-smoothstep(.008,.021,abs(abs(p.x-.5)-.419));
    float rivet=1.-smoothstep(.008,.022,length(vec2(abs(p.x-.5)-.419,fract(p.y*.73)-.5)));
    float stagger=mod(floor(p.y*.73),2.)*.5;
    float brick=1.-smoothstep(.009,.04,abs(fract(4.*p.x+stagger)-.5));
    diffuseColor.rgb*=1.-.14*brick;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.49,.21),.23*line+.18*rivet);
    diffuseColor.rgb*=.96+.035*grain-.10*seam-.16*edge;`);
 };
}
mesh(ribbon,roadMat,0,0,0,1,1,1,scene,false);
for(const sign of [-1,1]){const v=[];for(let i=0;i<352;i++){const t=i/352,p=routePoint(t),a=routePoint(t-.0001),b=routePoint(t+.0001),dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);v.push(new T.Vector3(p.x-sign*dz/len*1.77,.16,p.z+sign*dx/len*1.77));}mesh(new T.TubeGeometry(new T.CatmullRomCurve3(v,true),352,liveMatch?.055:.085,5,true),mat(liveMatch?'#a78eab':'#bca2bb'),0,0,0,1,1,1,scene,false);}
if(liveMatch)for(const {fork,points} of crownRoadLanes()){
 const v=[],ix=[],borders=[[],[]];for(let i=0;i<points.length;i++){
  const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;
  for(const [k,sign] of [-1,1].entries()){
   v.push(p.x-sign*dz/l*1.62,p.y-.20,p.z+sign*dx/l*1.62);
   borders[k].push(new T.Vector3(p.x-sign*dz/l*1.70,p.y-.17,p.z+sign*dx/l*1.70));
  }
  if(i<points.length-1){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
 const tint=new T.Color(({1:'#9b623b',8:'#775983',15:'#769ebd',22:'#a77849',29:'#54404b',36:'#687f63',42:'#82957e'})[fork]??'#665072');
 const uv=[],rgb=[];let meters=0;
 points.forEach((p,i)=>{
  if(i)meters+=Math.hypot(p.x-points[i-1].x,p.z-points[i-1].z);
  uv.push(0,meters,1,meters);rgb.push(...tint.toArray(),...tint.toArray());
 });
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 mesh(g,roadMat,0,0,0,1,1,1,scene,false);
 for(const line of borders)mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line),64,.055,5,false),mat('#9c879e'),0,0,0,1,1,1,scene,false);
}
// Luminous one-way sky rails leave ground roads and landmark silhouettes visible.

if(liveMatch){
 for(const [id,{to}] of skyways){
  const n=nodes[id-1],label=document.createElement('canvas');label.width=192;label.height=80;
  const pen=label.getContext('2d');pen.fillStyle='#392551';pen.strokeStyle='#f5c978';pen.lineWidth=5;
  pen.beginPath();pen.roundRect(4,4,184,72,30);pen.fill();pen.stroke();
  pen.fillStyle='#ffe9ad';pen.font='bold 43px system-ui';pen.textAlign='center';pen.fillText('↗ '+to,96,55);
  const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
  sign.position.set(n.x+1.16,n.y+1.42,n.z);sign.scale.set(1.64,.68,1);scene.add(sign);
 }
}
function rounded(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
const tileGeo=new T.ExtrudeGeometry(rounded(3.23,2.88,liveMatch?.59:.27),{depth:.15,bevelEnabled:true,bevelThickness:.04,bevelSize:.07,bevelSegments:2,steps:1});tileGeo.rotateX(-Math.PI/2);
const icons={start:'♛',property:'⌂',chance:'?',income:'●',bridge:'↔',treasure:'◆',shop:'▣',rest:'✦',tax:'!',bonus:'★',portal:'◎'},hits=[];
const stopColors={start:'#a864df',bridge:'#69a8c9',rest:'#77b59e',tax:'#b45d76',chance:'#9470ca',income:'#d3ae63',treasure:'#d68b42',shop:'#509d8f',bonus:'#c59e45',portal:'#7865c2'};
function labelTexture(n){const c=document.createElement('canvas');c.width=c.height=liveMatch?256:128;const ctx=c.getContext('2d');if(liveMatch){drawCrownTile(ctx,n.id);}else{ctx.fillStyle='#fff6e6';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 68px system-ui';ctx.shadowColor='#352043';ctx.shadowBlur=3;ctx.fillText(icons[n.type],64,49);ctx.shadowBlur=0;ctx.font='bold 21px system-ui';ctx.fillText(String(n.id).padStart(2,'0'),64,99);}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(liveMatch)t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;}
for(const n of nodes){const g=new T.Group();g.position.set(n.x,.19+(n.y-.34),n.z);g.rotation.y=n.yaw-Math.PI/2;scene.add(g);const d=districts.find(d=>d.id===n.group),color=liveMatch?colors[zone(n.id)]:d?.color||(stopColors[n.type]||'#d4a75e');const tile=mesh(tileGeo,mat(color,{roughness:.52,emissive:color,emissiveIntensity:liveMatch?.105:.075}),0,0,0,1,1,1,g);tile.userData.node=n.id;hits.push(tile);const border=mesh(tileGeo,mat(liveMatch?'#cdbb9e':'#e9cda0',liveMatch?{emissive:color,emissiveIntensity:.25}:{}),0,-.055,0,1.025,.72,1.025,g);border.receiveShadow=true;const label=mesh(new T.PlaneGeometry(2.55,2.55),new T.MeshBasicMaterial({map:labelTexture(n),transparent:true,depthWrite:false}),0,.205,0,1,1,1,g,false);label.rotation.x=-Math.PI/2;
 if(n.plot&&!liveMatch){const p=n.plot;const connector=box(mat('#ad9ba7'),(n.x+p.x)/2,.145,(n.z+p.z)/2,.88,.12,1.60);connector.rotation.y=n.yaw-Math.PI/2;const lot=new T.Group();lot.position.set(p.x,p.y,p.z);lot.rotation.y=n.yaw-Math.PI/2;scene.add(lot);box(stone,0,.09,0,p.width,.18,p.depth,lot);box(garden,0,.205,0,p.width-.22,.08,p.depth-.22,lot);box(mat('#c5b5a3'),0,.255,-1.67,.78,.035,.50,lot);const edge=mat(d.color);for(const sign of [-1,1])box(edge,sign*(p.width/2-.10),.34,0,.13,.22,p.depth,lot);box(edge,0,.34,p.depth/2-.10,p.width,.22,.13,lot);for(const x of [-1.3,1.3])for(const z of [-1.75,1.75]){box(cream,x,.42,z,.21,.40,.21,lot);mesh(ball,gold,x,.67,z,.105,.11,.105,lot);}for(const x of [-1.27,1.27]){mesh(ball,mat('#9362ad'),x,.38,-.92,.19,.20,.20,lot);mesh(ball,mat('#c08ad7'),x,.38,.92,.19,.20,.20,lot);}}
}
function tower(x,z,r,h,parent){cyl(stone,x,h/2,z,r,h,parent);cyl(gold,x,h,z,r*1.1,.18,parent);mesh(cone,roof,x,h+r*.95,z,r*1.3,r*2.1,r*1.3,parent);mesh(ball,gold,x,h+r*2.02,z,.12,.12,.12,parent);box(glow,x,h*.65,z+r*.97,.28,.65,.08,parent);}
const castle=new T.Group();castle.position.set(0,1.35,-12.1);castle.scale.set(1.18,1.45,1.13);scene.add(castle);
// Raised royal terrace stays within the reserved castle footprint.
const terrace=new T.Group();terrace.position.set(0,0,-12.1);scene.add(terrace);
box(mat('#71647b'),0,.52,0,11.0,1.04,6.7,terrace);box(stone,0,1.13,0,11.25,.22,6.85,terrace);box(cream,0,1.27,0,11.05,.13,6.67,terrace);
for(const x of [-5.28,5.28])for(let j=0;j<9;j++){box(stone,x,1.55,-3+j*.75,.27,.43,.40,terrace);box(gold,x,1.79,-3+j*.75,.34,.09,.47,terrace);}
for(const side of [-1,1])for(let j=0;j<5;j++){const x=side*(2.15+j*.71);box(stone,x,1.53,3.23,.39,.41,.26,terrace);box(gold,x,1.77,3.23,.45,.09,.33,terrace);}
for(let j=0;j<6;j++){const h=1.20-j*.18;box(stone,0,h/2,3.48+j*.29,3.8,h,.34,terrace);}
box(stone,0,.35,0,9,.7,5.6,castle);box(cream,0,2.15,0,5.8,3.4,3.9,castle);box(roof,0,4,0,6,.45,4,castle);for(const x of [-3.35,3.35])for(const z of [-1.85,1.85])tower(x,z,.87,3.9,castle);tower(0,-.55,1.15,5.5,castle);tower(-1.55,-1.15,.61,4.9,castle);tower(1.55,-1.15,.61,4.9,castle);for(const x of [-3.35,3.35])for(const z of [-1.85,1.85]){cyl(gold,x,3.76,z,.94,.09,castle);for(let j=0;j<6;j++){const a=j*Math.PI/3;box(cream,x+Math.cos(a)*.78,3.92,z+Math.sin(a)*.78,.21,.22,.21,castle);}}box(wood,0,1.45,2,.92,2.15,.15,castle);for(let x=-2.2;x<=2.3;x+=1.1)if(Math.abs(x)>.3)box(glow,x,2.65,2,.36,.68,.12,castle);
const pavilion=new T.Group();pavilion.name='Moon lake royal rotunda';pavilion.position.set(0,-.1,2);scene.add(pavilion);
cyl(stone,0,-.02,0,3.18,.55,pavilion);cyl(cream,0,.28,0,3.04,.20,pavilion);cyl(mat('#8e739f'),0,.42,0,2.38,.18,pavilion);
cyl(stone,0,.56,0,2.04,.17,pavilion);cyl(cream,0,.70,0,1.78,.16,pavilion);
for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8,x=Math.cos(a)*1.60,z=Math.sin(a)*1.60;
 cyl(gold,x,.85,z,.24,.17,pavilion);cyl(cream,x,2.04,z,.15,2.3,pavilion);cyl(gold,x,3.20,z,.24,.15,pavilion);
 mesh(ball,mat(i%2?'#ba76c9':'#e8a5d8'),Math.cos(a)*2.46,.62,Math.sin(a)*2.46,.27,.28,.27,pavilion);
}
cyl(gold,0,3.35,0,2.05,.20,pavilion);cyl(roof,0,3.50,0,1.98,.16,pavilion);
const dome=mesh(new T.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),mat('#9060c6',{roughness:.38,metalness:.15}),0,3.58,0,1.99,1.38,1.99,pavilion);
for(let j=0;j<8;j++){const a=j*Math.PI/4,pts=[];for(let i=0;i<=18;i++){const t=i*Math.PI/36;pts.push(new T.Vector3(Math.sin(t)*2.015*Math.cos(a),3.58+Math.cos(t)*1.40,Math.sin(t)*2.015*Math.sin(a)));}mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,.045,6,false),gold,0,0,0,1,1,1,pavilion);}
mesh(ball,gold,0,5.04,0,.20,.27,.20,pavilion);mesh(cone,gold,0,5.35,0,.09,.38,.09,pavilion);
cyl(gold,0,.94,0,.65,.18,pavilion);mesh(new T.OctahedronGeometry(1),mat('#ffd7a2',{emissive:'#ffb95b',emissiveIntensity:1.4,roughness:.28}),0,1.57,0,.43,.76,.43,pavilion);
for(let i=0;i<32;i++){const a=i*Math.PI/16;if(Math.abs(Math.sin(a))<.23)continue;const x=Math.cos(a)*2.95,z=Math.sin(a)*2.95;cyl(cream,x,.70,z,.08,.52,pavilion);if(i%2===0)mesh(ball,gold,x,1,z,.095,.095,.095,pavilion);}

function bridge(x1,x2){
 const g=new T.Group();g.position.set((x1+x2)/2,.2,2);scene.add(g);const len=x2-x1,steps=24;
 const height=t=>.86*Math.sin(t*Math.PI);
 for(let i=0;i<steps;i++){const t=(i+.5)/steps,x=(t-.5)*len,y=height(t);const deck=box(stone,x,y,0,len/steps+.035,.25,2.05,g);deck.rotation.z=Math.atan2(height((i+1)/steps)-height(i/steps),len/steps);for(const z of [-.99,.99]){const edge=box(cream,x,y+.12,z,len/steps+.035,.20,.19,g);edge.rotation.z=deck.rotation.z;}}
 for(const side of [-1,1]){const z=side*.99,pts=[];for(let i=0;i<=steps;i++){const t=i/steps;pts.push(new T.Vector3((t-.5)*len,height(t)+.67,z));if(i%3===0){box(cream,(t-.5)*len,height(t)+.39,z,.13,.62,.13,g);mesh(ball,gold,(t-.5)*len,height(t)+.72,z,.12,.12,.12,g);}}
 mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),48,.07,8,false),gold,0,0,0,1,1,1,g);}
 for(const x of [-len*.34,len*.34]){box(stone,x,-.30,0,.55,1.06,1.88,g);box(cream,x,.15,0,.72,.16,2.05,g);}
}bridge(-12.1,-2);bridge(2,12.1);
let seed=1973;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function clear(x,z,r){return nodes.every(n=>Math.hypot(x-n.x,z-n.z)>r+1.9&&(!n.plot||Math.hypot(x-n.plot.x,z-n.plot.z)>r+2.45))&&Math.hypot(x/1.15,(z-2)/.86)>12.8+r&&!(Math.abs(x)<6.7+r&&Math.abs(z+12.1)<4+r)&&!(Math.abs(z-2)<2.3&&Math.abs(x)<14);}
// Replaced legacy random trees and edge rocks with intentional scenery pass.
const architecture=createKingdomArchitecture(T);
const settlements=liveMatch?{stats:{},occluders:[],hidden:[],setHidden(){}}:createSettlementFrontages(T,{scene,nodes,architecture});audit.settlements=settlements.stats;
const scenery=addKingdomScenery(T,{scene,nodes,districts,lake,architecture,routePoint,crownMode:liveMatch});audit.scenery=scenery.stats;
const reducedCrownMotion=liveMatch&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const crownWorld=liveMatch?createCrownWorld(T,scene,nodes,{still:reducedCrownMotion}):null;if(crownWorld)audit.crownWorld=crownWorld.stats;
// Royal facade and stairs: all parts share castle-local transforms.
for(let i=0;i<7;i++)box(stone,0,.08+i*.085,4.04-i*.22,3.4,.16+i*.17,.26,castle);
const archShape=new T.Shape();archShape.moveTo(-.60,0);archShape.lineTo(.60,0);archShape.lineTo(.60,1.35);archShape.absarc(0,1.35,.60,0,Math.PI,false);archShape.closePath();
const doorGeo=new T.ExtrudeGeometry(archShape,{depth:.075,bevelEnabled:false});
mesh(doorGeo,mat('#ffe0a4',{emissive:'#f7a85f',emissiveIntensity:1.15}),0,.62,2.03,1,1,1,castle);
const archOutline=new T.TorusGeometry(.66,.075,8,24,Math.PI);mesh(archOutline,gold,0,1.97,2.13,1,1,1,castle);
for(const x of [-.66,.66])box(gold,x,1.30,2.13,.13,1.42,.14,castle);
for(const x of [-2.52,-1.28,1.28,2.52]){box(gold,x,1.84,2.07,.12,2.43,.14,castle);box(roof,x,2.60,2.17,.63,.94,.08,castle);mesh(ball,gold,x,2.68,2.23,.11,.12,.05,castle);}
for(const x of [-2.05,2.05]){box(stone,x,3.83,1.86,1.15,1.15,1.06,castle);mesh(cone,roof,x,4.57,1.86,.88,1.08,.88,castle);box(glow,x,4.03,2.41,.27,.46,.07,castle);}
for(const x of [-3.35,3.35]){for(const y of [1.42,2.64]){box(glow,x,y,2.73,.24,.52,.09,castle);box(gold,x,y-.30,2.75,.42,.075,.13,castle);}}
box(gold,0,3.73,2.10,5.85,.13,.13,castle);
for(const x of [-2.8,2.8]){box(gold,x,3.33,2.14,.12,1.28,.12,castle);box(mat('#61388e'),x,2.99,2.25,.53,.92,.07,castle);mesh(new T.OctahedronGeometry(1),gold,x,3.06,2.30,.15,.22,.045,castle);}
for(let i=0;i<18;i++){const a=rand()*Math.PI*2,r=.38+rand()*.51,x=Math.cos(a)*10.5*r,z=2+Math.sin(a)*7.8*r;if(liveMatch||Math.abs(z-2)<1.4||Math.hypot(x,z-2)<3.2)continue;const pad=mesh(new T.CircleGeometry(.26,12),mat('#72a76d'),x,-.26,z,1,1,1,scene,false);pad.rotation.x=-Math.PI/2;mesh(ball,mat(i%2?'#df9ed5':'#f6c6e5'),x,-.18,z,.13,.11,.13,scene,false);}
for(const n of nodes.filter(n=>n.id%4===1)){const x=n.x+Math.cos(n.yaw)*2.65,z=n.z-Math.sin(n.yaw)*2.65;if(Math.hypot(x,z-2)<12||scenery.relief.some(p=>Math.hypot(p.x-x,p.z-z)<p.radius+.5)||scenery.treeSpots.some(p=>Math.hypot(p.x-x,p.z-z)<1.1)||scenery.landmarks.some(p=>Math.hypot(p.x-x,p.z-z)<1.8))continue;cyl(wood,x,.83,z,.075,1.6);box(gold,x,1.62,z,.37,.1,.37);box(glow,x,1.84,z,.26,.35,.26);mesh(cone,roof,x,2.08,z,.25,.20,.25);}
// Batch immutable meshes created by mesh(); hit targets, transparent surfaces and animation are excluded.
scene.updateMatrixWorld(true);
const staticGroups=new Map();const occlusion=createBoardOcclusion(T);audit.buildingBatch={original:0,batches:0,saved:0};for(const building of [castle,pavilion,...scenery.buildingRoots,...(crownWorld?.buildings??[])]){const batching=liveMatch&&(building===castle||building===pavilion)?batchOpaqueBuilding(T,building):null;
 if(batching)for(const k of Object.keys(audit.buildingBatch))audit.buildingBatch[k]+=batching.stats[k];
 building.traverse(o=>{if(o.isMesh)o.userData.kingdomStatic=false;});occlusion.add(meshOccluder(T,building,{batching}));}for(const entry of settlements.occluders)occlusion.add(entry);
scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.userData.kingdomStatic||o.userData.node||!o.visible||Array.isArray(o.material)||o.material.transparent||o.matrixWorld.determinant()<=0)return;const k=[o.geometry.uuid,o.material.uuid,o.castShadow,o.receiveShadow,o.renderOrder].join(':');if(!staticGroups.has(k))staticGroups.set(k,[]);staticGroups.get(k).push(o);});
let original=0,batches=0;
for(const list of staticGroups.values()){if(list.length<3)continue;const first=list[0],batch=new T.InstancedMesh(first.geometry,first.material,list.length);batch.name='Kingdom static batch';batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.renderOrder=first.renderOrder;list.forEach((o,i)=>batch.setMatrixAt(i,o.matrixWorld));batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.computeBoundingBox();for(const o of list)o.removeFromParent();scene.add(batch);original+=list.length;batches++;}
audit.staticBatch={original,batches,saved:original-batches};
const marker=new T.Group();cyl(gold,0,.15,0,.42,.23,marker);mesh(ball,mat('#8e51d4'),0,.72,0,.43,.55,.43,marker);mesh(ball,cream,0,1.31,0,.33,.34,.33,marker);scene.add(marker);
const markerParts=[...marker.children];let boardActor=null,actorRequest=null,actorLoading=false,actorSerial=0,lastFrame=0,heading=0;
audit.actor={state:'marker',character:null};audit.motionHistory=[];const dice=createBoardDice(T,scene);let rollState=null;let routeChoice=null,gameClock=null,network=null,propertyView=null,economyUI=null,reflexHall=null,colorHall=null,lengthHall=null,timingHall=null,luckHall=null,glassHall=null,balanceHall=null,iceHall=null,fishingHall=null,monsterHall=null;const social=mountBoardSocial({send:(text,done)=>network?.sendChat(text,done),ready:(round,ready,done)=>network?.requestReady(round,ready,done)});const syncMode=new URLSearchParams(location.search).get('sync')==='1';const linkNotice=syncMode?connectionNotice():null;const presentation=syncMode?direct(T,scene,camera):null,atmosphere=crownWorld?crownWorld.update:kingdom(T,scene,nodes,scenery);if(liveMatch){document.body.classList.add('live-arena');$('arena-brand').textContent='KEKIPOLY';} audit.dice={state:'idle'};
async function selectBoardActor(character){if(animation||rollState)return;const serial=++actorSerial;actorRequest?.abort();actorRequest=new AbortController();const request=actorRequest;actorLoading=true;$('step').disabled=true;$('roll-dice').disabled=true;$('actor-status').textContent='Karakter hazırlanıyor…';audit.actor={state:'loading',character};try{if(character==='marker'){boardActor?.dispose();boardActor=null;markerParts.forEach(o=>o.visible=true);audit.actor={state:'marker',character:null};$('actor-status').textContent='Geçici işaretçi';return;}const mod=await import('./arena-world-actor.mjs?v=showtime1');const next=await mod.loadBoardActor({THREE:T,loader:new GLTFLoader(),character,signal:request.signal,onStatus:msg=>{if(serial===actorSerial)$('actor-status').textContent=msg;}});if(serial!==actorSerial){next.dispose();return;}boardActor?.dispose();boardActor=next;markerParts.forEach(o=>o.visible=false);marker.add(next.root);audit.actor={state:'ready',...next.stats};audit.actorMode='idle';$('actor-status').textContent=(character==='gece'?'Gece':'Gölge')+' hazır'+(next.stats.warnings.length?' · bazı görsel eklentiler eksik':'');focusStop();}catch(e){if(serial!==actorSerial)return;audit.actor={state:'error',character,error:String(e)};$('actor-status').textContent='Karakter yüklenemedi. Tekrar seç.';console.warn('Arena actor',e);}finally{if(serial===actorSerial){actorLoading=false;$('step').disabled=!!animation;$('roll-dice').disabled=!!animation;}}}
$('board-actor').onchange=e=>{void selectBoardActor(e.target.value);};
let selected=nodes[0],animation=null,previewBuilding=null,previewLevel=0,hiddenFrontage=null,focused=false;
function updateBuilding(){if(previewBuilding){scene.remove(previewBuilding);previewBuilding=null;}if(hiddenFrontage!==null){settlements.setHidden(hiddenFrontage,false);hiddenFrontage=null;}const pick=$('building-level');pick.disabled=!selected.plot||!!animation;pick.value=String(previewLevel);audit.previewBuilding={node:selected.id,level:selected.plot?previewLevel:0};audit.hiddenFrontages=[...settlements.hidden];if(!selected.plot||previewLevel===0)return;settlements.setHidden(selected.id,true);hiddenFrontage=selected.id;audit.hiddenFrontages=[...settlements.hidden];const p=selected.plot;previewBuilding=architecture.property(previewLevel,selected.group);previewBuilding.position.set(p.x,p.y+.25,p.z);previewBuilding.rotation.y=selected.yaw+Math.PI/2;scene.add(previewBuilding);}
$('building-level').onchange=e=>{if(!selected.plot||animation)return;previewLevel=Number(e.target.value);updateBuilding();};
function choose(n,move=false){const previous=selected;selected=n;heading=n.yaw;previewLevel=0;audit.selected=n.id;$('stop-name').textContent=String(n.id).padStart(2,'0')+' · '+n.name;$('stop-detail').textContent=n.plot?'Sahipsiz şehir · '+districts.find(d=>d.id===n.group).name:'Özel durak · kurallar henüz bağlı değil';if(move){const mode=boardActor?$('gait').value:'marker';animation={from:previous,to:n,start:null,mode,duration:mode==='walk'?1900:mode==='run'?1050:620};$('step').disabled=true;$('roll-dice').disabled=true;$('board-actor').disabled=true;$('gait').disabled=true;}else{marker.position.set(n.x,.39,n.z);animation=null;$('step').disabled=false;}updateBuilding();}
const ray=new T.Raycaster(),mouse=new T.Vector2();let down;renderer.domElement.addEventListener('pointerdown',e=>down={x:e.clientX,y:e.clientY});renderer.domElement.addEventListener('pointerup',e=>{if(syncMode||!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6||animation||actorLoading||rollState)return;const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(mouse,camera);const h=ray.intersectObjects(hits,false)[0];if(h)choose(nodes[h.object.userData.node-1]);});
$('step').onclick=()=>{if(!animation&&!actorLoading&&!rollState)choose(nodes[selected.next-1],true);};
function lockRoll(value){for(const id of ['step','roll-dice','board-actor','gait','building-level'])$(id).disabled=value||id==='building-level'&&!selected.plot;}
$('roll-dice').onclick=()=>{if(syncMode){network?.requestRoll();return;}if(animation||actorLoading||rollState)return;const limit=4294967292,buf=new Uint32Array(1);do{crypto.getRandomValues(buf);}while(buf[0]>=limit);const value=buf[0]%6+1;rollState={value,from:selected.id,path:diceRoute(nodes,selected.id,value),revealed:null};audit.dice={state:'rolling',from:selected.id};lockRoll(true);$('dice-status').textContent='Zar dönüyor…';focusStop();dice.start(value,new T.Vector3(marker.position.x+Math.cos(heading)*1.4,marker.position.y+.05,marker.position.z-Math.sin(heading)*1.4));};
let slowFrames=0,fastFrames=0,autoScale={scale:Math.min(devicePixelRatio,pixelCap),slow:0,fast:0};
let longFrames=0;
function adaptShadows(delta){
 if(audit.quality!=='auto'||document.hidden||!network?.stats.connected||delta<=0)return;
 // Ignore a single loading stall. Sustained frames over 250 ms used to
 // reset both counters forever on the devices most in need of adaptation.
 longFrames=delta>250?longFrames+1:0;
 if(longFrames===1){slowFrames=fastFrames=0;autoScale={...autoScale,slow:0,fast:0};return;}
 if(longFrames>=3){
  renderer.shadowMap.enabled=false;
  autoScale={...autoScale,slow:23,fast:0};
 }
 delta=Math.min(250,delta);
 // Static puzzle halls spend their spare frame budget on crisp edges.
 const snap=network.stats,staticHall=!!(snap.reflex||snap.color||snap.length||snap.timing);
 const cap=qualityPixelCap(innerWidth,innerHeight,devicePixelRatio,{live:liveMatch,puzzle:staticHall});
 const bounded=autoScale.scale>cap?{...autoScale,scale:cap,fast:0,slow:0}:autoScale;
 const next=adaptiveScale(bounded,delta,cap);
 if(next.scale!==autoScale.scale){renderer.setPixelRatio(next.scale);audit.pixelRatio=renderer.getPixelRatio();}
 autoScale=next;
 if(renderer.shadowMap.enabled){
  slowFrames=delta>52?slowFrames+1:Math.max(0,slowFrames-1);
  if(slowFrames>=12){renderer.shadowMap.enabled=false;slowFrames=fastFrames=0}
 }else{
  fastFrames=delta<23?fastFrames+1:0;
  if(fastFrames>=240){renderer.shadowMap.enabled=true;fastFrames=slowFrames=0}
 }
}
if(syncMode){
 const selector=document.createElement('select');
 selector.setAttribute('aria-label','Grafik kalitesi');
 for(const [key,label] of [['auto','Otomatik'],['eco','Tasarruf'],['high','Yüksek']])selector.add(new Option(label,key));
 function quality(){
  const low=selector.value==='eco';
  slowFrames=fastFrames=0;autoScale={scale:Math.min(devicePixelRatio,pixelCap),slow:0,fast:0};
  renderer.shadowMap.enabled=!low&&!(liveMatch&&selector.value==='auto'&&qualityPixelCap(innerWidth,innerHeight,2)===1);
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?.85:selector.value==='high'?2:pixelCap));
  audit.pixelRatio=renderer.getPixelRatio();audit.quality=selector.value;resize();
 }
 try{const saved=localStorage.getItem('kekipoly.quality');if(['auto','eco','high'].includes(saved))selector.value=saved}catch{}
 selector.onchange=()=>{quality();try{localStorage.setItem('kekipoly.quality',selector.value)}catch{}};
 const row=document.createElement('label');row.append('Grafik ',selector);
 document.querySelector('.kp-mix>div')?.append(row);quality();
}
function resize(){
 pixelCap=qualityPixelCap(innerWidth,innerHeight,devicePixelRatio,{live:liveMatch});
 const snap=network?.stats,staticHall=!!(snap?.reflex||snap?.color||snap?.length||snap?.timing);
 const quality=audit.quality??'auto',cap=qualityPixelCap(innerWidth,innerHeight,devicePixelRatio,{live:liveMatch,puzzle:staticHall,quality});
 const scale=quality==='auto'?Math.min(autoScale.scale,cap):cap;
 if(renderer.getPixelRatio()!==scale){renderer.setPixelRatio(scale);audit.pixelRatio=scale;}
 if(quality==='auto'&&autoScale.scale>cap)autoScale={scale,slow:0,fast:0};
 renderer.setSize(view.clientWidth,view.clientHeight,false);camera.aspect=view.clientWidth/Math.max(1,view.clientHeight);camera.updateProjectionMatrix();
}
function overview(){focused=false;if(routeChoice?.active){routeChoice.frame(true);return;}audit.cameraMode='overview';const scale=Math.max(1,1.12/camera.aspect);camera.position.set(9*scale,65*scale,75*scale);controls.target.set(0,-3.4,0);controls.update();}
function focusStop(){if(routeChoice?.active){focused=false;routeChoice.frame(false);return;}focused=true;audit.cameraMode='stop';const x=marker.position.x,z=marker.position.z;controls.target.set(x,.8,z);camera.position.set(x+13,17,z+16);controls.update();}
$('focus-stop').onclick=focusStop;$('overview').onclick=overview;$('follow-active').onclick=()=>network?.resumeFollow();function zoom(f){network?.inspectZoom();camera.position.sub(controls.target).multiplyScalar(f).add(controls.target);controls.update();}$('zoom-in').onclick=()=>zoom(.83);$('zoom-out').onclick=()=>zoom(1.2);window.addEventListener('resize',resize);resize();overview();choose(nodes[0]);
let previewRound=null,previewPending=null;
function showHallPreview(s){
 if(!s.intro)return;
 const previewKey=s.matchId+':'+s.intro.round+':'+s.intro.kind;if(previewKey===previewRound&&document.querySelector('.kp-intro-visual .hall-preview'))return;
 const {kind,round}=s.intro,card=document.querySelector('.kp-intro-visual');
 if(!card)return;
 previewRound=previewKey;
 const hall={reflex:reflexHall,color:colorHall,length:lengthHall,timing:timingHall,luck:luckHall,glass:glassHall,balance:balanceHall,ice:iceHall,fishing:fishingHall,monster:monsterHall,...festivalHalls}[kind];
 const cam=new T.PerspectiveCamera(44,3,.1,140);
 const bridge=kind==='glass';
 const arena=['luck','balance','ice','fishing','monster',...festival].includes(kind);
  cam.position.set(bridge?14:3,bridge?15:arena?15:10,bridge?10:arena?27:20);
  cam.lookAt(0,arena?0:1,bridge?-10:arena?0:-2);
 const canvas=card.querySelector('.hall-preview')||document.createElement('canvas');
 canvas.className='hall-preview';canvas.width=600;canvas.height=200;canvas.setAttribute('aria-hidden','true');
 const old=renderer.getViewport(new T.Vector4()),scale=renderer.getPixelRatio();
 const w=Math.min(600,renderer.domElement.width,renderer.domElement.height*3),h=Math.floor(w/3);
 if(!w||!h){previewRound=null;return;}
 try{
  renderer.setViewport(0,0,w/scale,h/scale);
  renderer.render(hall.preview(),cam);
  canvas.getContext('2d').drawImage(renderer.domElement,0,renderer.domElement.height-h,w,h,0,0,600,200);
  card.prepend(canvas);
 }catch(err){previewRound=null;canvas.remove();console.warn('Salon önizlemesi',err)}
 finally{renderer.setViewport(old)}
}
if(syncMode){
 for(const k of festival)festivalHalls[k]=lazyHall(k,()=>createFestivalHall(T,k,{host:$(k+'-panel'),input:data=>network?.requestFieldInput(k,data),getPawn:s=>network?.getPawn(s),getActor:s=>network?.getActor(s)}));
 const field=kind=>lazyHall(kind,()=>createFieldHall(T,kind,{
  host:$(kind+'-panel'),input:data=>network?.requestFieldInput(kind,data),
  getPawn:slot=>network?.getPawn(slot),getActor:slot=>network?.getActor(slot)
 }));
 fishingHall=field('fishing');monsterHall=field('monster');
 iceHall=lazyHall('ice',()=>createIceHall(T,{host:$('ice-panel'),input:(id,seq,x,z,run,jump,push,done)=>network?.requestIceInput(id,seq,x,z,run,jump,push,done),getPawn:slot=>network?.getPawn(slot),getActor:slot=>network?.getActor(slot)}));balanceHall=lazyHall('balance',()=>createBalanceHall(T,{host:$('balance-panel'),input:(id,seq,x,z,run,jump,done)=>network?.requestBalanceInput(id,seq,x,z,run,jump,done),getPawn:slot=>network?.getPawn(slot),getActor:slot=>network?.getActor(slot)}));glassHall=lazyHall('glass',()=>createGlassHall(T,{host:$('glass-panel'),input:(...args)=>network?.requestGlassInput(...args),getPawn:slot=>network?.getPawn(slot),getActor:slot=>network?.getActor(slot)}));luckHall=lazyHall('luck',()=>createLuckHall(T,{host:$('luck-panel'),move:(id,turn,x,z,done)=>network.requestLuckMove(id,turn,x,z,done),choose:(id,turn,button,done)=>network.requestLuckChoose(id,turn,button,done),getPawn:slot=>network?.getPawn(slot),getActor:slot=>network?.getActor(slot)}));timingHall=lazyHall('timing',()=>createTimingHall(T,{host:$('timing-panel'),press:(id,question,done)=>network.requestTiming(id,question,done),getPawn:slot=>network?.getPawn(slot),getActor:slot=>network?.getActor(slot)}));lengthHall=lazyHall('length',()=>createLengthHall(T,{host:$('length-panel'),choose:(id,choice,done)=>network.requestLength(id,choice,done),getPawn:slot=>network?.getPawn(slot),getActor:slot=>network?.getActor(slot)}));colorHall=lazyHall('color',()=>createColorHall(T,{host:$('color-panel'),choose:(id,question,choice,done)=>network.requestColor(id,question,choice,done),getPawn:slot=>network?.getPawn(slot),getActor:slot=>network?.getActor(slot)}));reflexHall=lazyHall('reflex',()=>createReflexHall(T,{host:$('reflex-panel'),press:(id,attempt,done)=>network.requestReflex(id,attempt,done),getPawn:slot=>network?.getPawn(slot),getActor:slot=>network?.getActor(slot)}));const stage=raceStage(T,scene,nodes,{legacyDecor:!liveMatch});propertyView=stage;if(liveMatch)gameClock=createGameClock();if(liveMatch)routeChoice=createRouteChoice(T,{scene,camera,controls,canvas:renderer.domElement,nodes,routeBetweenStops:crownRouteBetweenStops,send:(action,extra,done)=>network?.requestProperty(action,extra,done)});economyUI=crownUI({focus:n=>network.lookAt(n),host:$('economy-panel'),shopHost:$('crown-shop'),nodes,send:(action,extra,done)=>network.requestProperty(action,extra,done)});marker.visible=false;for(const id of ['step','board-actor','gait','building-level'])$(id).disabled=true;$('roll-dice').disabled=true;$('actor-status').textContent='Çok oyunculu maç · karakterler hazırlanıyor';$('dice-status').textContent='Odaya bağlanılıyor…';import('./arena-world-sync.mjs?v=festival19').then(m=>{network=m.mountBoardSync({T,renderer,scene,nodes,routeBetweenStops:(a,b,u)=>liveMatch?crownRouteBetweenStops(a,b,u):a.next===b.id?routeBetweenStops(a,b,u):{x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u},controls,camera,room:new URLSearchParams(location.search).get('room'),token:sessionStorage.getItem('arena-world-lab-token')||'',onState:s=>{linkNotice.update(s);if(!s.chatEvent)arrivalCard.update(s);if(!s.connected){gameClock?.hide();routeChoice?.hide();previewPending=null;economyUI?.hideShop();economyUI?.update(s);presentation?.update(s);$('roll-dice').disabled=true;$('dice-status').textContent=s.error||'Bağlantı bekleniyor';social.update(s);updateHallConnection(s,[reflexHall,colorHall,lengthHall,timingHall,luckHall,glassHall,balanceHall,iceHall,fishingHall,monsterHall,...Object.values(festivalHalls)]);audit.network={...s};return}presentation?.update(s);social.update(s);if(s.chatEvent)return;if(s.phase!=='moving'||s.motion?.fork?.chosen)routeChoice?.hide();if(s.intro)previewPending=s;else previewPending=null;audit.network={...s};if(s.economy?.race){stage.state(s);$('test-notice').textContent='Taç Yarışı'}economyUI.update(s);updateHallConnection(s,[reflexHall,colorHall,lengthHall,timingHall,luckHall,glassHall,balanceHall,iceHall,fishingHall,monsterHall,...Object.values(festivalHalls)]);document.body.classList.toggle('reflex-active',!!(s.reflex||s.color||s.length||s.timing||s.luck||s.glass||s.balance||s.ice||s.fishing||s.monster||current(s)));$('roll-dice').disabled=!!s.opening||!s.connected||s.phase!=='await-roll'||s.activeSlot!==s.you;$('dice-status').textContent=s.error||(!s.connected?'Bağlantı bekleniyor':s.phase==='minigame-pending'?'Mini oyun bekleniyor':s.phase==='finished'?'Maç tamamlandı':s.phase==='property-action'?'Durak etkinliği':s.phase==='moving'?('Oyuncu '+(s.activeSlot+1)+' · Hamle yapıyor'):s.activeSlot===s.you?'Sıra sende':'Sıra oyuncu '+(s.activeSlot+1));const active=s.players.find(p=>p.slot===s.activeSlot),me=s.players.find(p=>p.slot===s.you);$('stop-name').textContent='Tur '+(s.round||1)+(s.maxRounds?' / '+s.maxRounds:'')+' · '+(active?(active.slot===s.you?'Sıra sende':active.name||'Oyuncu '+(active.slot+1)):s.phase==='finished'?'Maç tamamlandı':'Mini oyun');$('stop-detail').textContent=me?'Konumun: '+(zones[zone(me.node)]+' #'+me.node):'Bağlantı bekleniyor';}});audit.network=network.stats;$('focus-stop').onclick=()=>{if(routeChoice?.active)routeChoice.frame(false);else network.focus();};$('overview').onclick=()=>{if(routeChoice?.active)routeChoice.frame(true);else{focused=false;if(!network.overview())overview();else audit.cameraMode='overview';}};}).catch(e=>{$('roll-dice').disabled=true;$('dice-status').textContent='Maç bağlantısı kurulamadı';linkNotice.update({connected:false,linkStopped:true});console.warn(e);});}
const loader=new GLTFLoader();function normalize(obj,height){const bounds=new T.Box3().setFromObject(obj),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),g=new T.Group();g.add(obj);obj.position.sub(new T.Vector3(center.x,bounds.min.y,center.z));g.scale.setScalar(height/Math.max(size.y,.01));g.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});return g;}
async function assets(){const base='./arena-world-assets/medieval/';const jobs=[['building_home_A_blue.gltf',root=>{for(const d of districts){const n=nodes.find(n=>n.group===d.id),x=n.x*.75,z=n.z*.75;if(!clear(x,z,1.35)||scenery.relief.some(p=>Math.hypot(p.x-x,p.z-z)<p.radius+1.5)||scenery.landmarks.some(p=>Math.hypot(p.x-x,p.z-z)<3.2)||scenery.treeSpots.some(p=>Math.hypot(p.x-x,p.z-z)<2.6))continue;const house=normalize(root.clone(true),2.6);house.position.set(x,.15,z);house.rotation.y=Math.atan2(n.x-x,n.z-z);scene.add(house);occlusion.add(meshOccluder(T,house));}}],['building_bridge_A.gltf',root=>{const b=normalize(root,1.1);// Keep the imported bridge as an asset candidate; the two built-in bridges currently span the lake correctly.
 b.name='Bridge candidate (not placed)';}]];await Promise.all(jobs.map(async([name,place])=>{try{const f=await loader.loadAsync(base+name);place(f.scene);audit.loadedAssets.push(name);}catch(e){audit.failedAssets.push(name);console.warn(name,e);}}));audit.assetsSettled=true;}if(liveMatch){audit.assetsSettled=true;}else assets();
audit.ready=true; // Keep the loading notice until WebGL actually renders a frame.
const budget=frameBudget(liveMatch?renderer.getContext():null);
let raf;let lastShadow=null,shadowKey=null;const monitor=frameMonitor();
function updateBoardShadows(t,s){
 if(!liveMatch||audit.quality==='high'){sun.shadow.autoUpdate=true;lastShadow=null;return;}
 sun.shadow.autoUpdate=false;
 if(!renderer.shadowMap.enabled){lastShadow=null;return;}
 const moving=!!(s?.opening||s?.phase==='moving'||s?.phase==='property-action'),key=[s?.turn,s?.phase,s?.economy?.serial].join(':');
 if(shadowRefresh(lastShadow,t,moving,key!==shadowKey)){sun.shadow.needsUpdate=true;lastShadow=t;shadowKey=key;}
}audit.performanceByScene={};
function render(t){
 if(document.hidden){lastFrame=0;monitor.reset();raf=requestAnimationFrame(render);return;}
 if(!budget.ready(t)){monitor.skip();raf=requestAnimationFrame(render);return;}
 const cpuStart=performance.now();
 if(previewPending){const pending=previewPending;previewPending=null;if(pending.connected&&pending.intro)showHallPreview(pending);}
 if(syncMode&&!network?.stats.connected&&audit.rendered&&t-lastFrame<100){raf=requestAnimationFrame(render);return;}if(lastFrame&&liveMatch)adaptShadows(t-lastFrame);const dt=lastFrame?Math.min(.1,(t-lastFrame)/1000):0;lastFrame=t;let mode='idle',speed=0;if(animation){if(animation.start===null)animation.start=t;const a=Math.min(1,(t-animation.start)/animation.duration),u=boardActor?a:a*a*(3-2*a);const point=routeBetweenStops(animation.from,animation.to,u),ahead=routeBetweenStops(animation.from,animation.to,Math.min(1,u+.015)),behind=routeBetweenStops(animation.from,animation.to,Math.max(0,u-.015));heading=Math.atan2(ahead.x-behind.x,ahead.z-behind.z);marker.position.set(point.x,.39+(boardActor?0:Math.sin(a*Math.PI)*.14),point.z);if(a>=1){audit.motionHistory.push({character:boardActor?.character??'marker',mode:animation.mode,from:animation.from.id,to:animation.to.id});if(audit.motionHistory.length>64)audit.motionHistory.shift();animation=null;updateBuilding();if(!rollState){lockRoll(false);}else if(rollState.path.length){choose(rollState.path.shift(),true);lockRoll(true);}else{audit.dice={state:'complete',value:rollState.value,from:rollState.from,to:selected.id,top:dice.topValue()};$('dice-status').textContent=rollState.value+' geldi · '+selected.name;rollState=null;lockRoll(false);}}else if(boardActor){mode=animation.mode;speed=3.51/(animation.duration/1000);}}if(rollState&&rollState.revealed===null){const result=dice.update(t);if(result!==null){rollState.revealed=t;audit.dice={state:'revealed',value:result,from:rollState.from,top:dice.topValue()};$('dice-status').textContent=result+' geldi!';}}else if(rollState&&!animation&&rollState.path.length&&t-rollState.revealed>=700){dice.hide();choose(rollState.path.shift(),true);lockRoll(true);}if(boardActor){boardActor.update({dt,mode,heading,speed});audit.actorMode=mode;} if(focused&&!routeChoice?.active){const dx=marker.position.x-controls.target.x,dz=marker.position.z-controls.target.z;controls.target.x+=dx;controls.target.z+=dz;camera.position.x+=dx;camera.position.z+=dz;}
 // Release the fork camera before the first walking frame. Waiting until
 // after controls.update() restores the pre-fork eye over an already moving pawn.
 if(routeChoice?.active&&!activeFork(network.stats,network.clock(t)))routeChoice.hide();
 network?.update(t);if(network){const s=network.stats,b=$('follow-active'),show=!!(s.connected&&s.economy?.branching&&!s.opening&&['await-roll','moving','property-action'].includes(s.phase)&&s.visual.followMode&&s.visual.followMode!=='active'&&!routeChoice?.active);if(b.hidden===show)b.hidden=!show;}if(gameClock&&network)gameClock.update(network.stats,network.stats.connected?network.clock(t):0,t);if(propertyView){const s=network?.stats,inHall=!!(s?.reflex||s?.color||s?.length||s?.timing||s?.luck||s?.glass||s?.balance||s?.ice||s?.fishing||s?.monster||current(s));if(!inHall&&s?.phase!=='finished')propertyView.update(t,network,camera,controls,renderer);economyUI.frame(t);arrivalCard.frame(t);}if(!presentation?.showPodium(renderer,network,t)&&!reflexHall?.render(renderer,t)&&!colorHall?.render(renderer)&&!lengthHall?.render(renderer)&&!timingHall?.render(renderer)&&!luckHall?.render(renderer,t)&&!glassHall?.render(renderer,t)&&!balanceHall?.render(renderer,t)&&!iceHall?.render(renderer,t)&&!fishingHall?.render(renderer,t)&&!monsterHall?.render(renderer,t)&&!Object.values(festivalHalls).some(h=>h.render(renderer,t))){seaTime.value=reducedCrownMotion?0:t*.001;scenery.update(reducedCrownMotion?0:t);atmosphere(t);
 if(liveMatch&&!reducedCrownMotion)for(const tile of hits)tile.material.emissiveIntensity=.095+.025*Math.sin(t*.002+tile.userData.node);controls.update();presentation?.frame(t,network);routeChoice?.update(network?.stats,network?.stats.connected?network.clock(t):0);camera.updateMatrixWorld();const subjects=syncMode&&network?boardSubjects(network,t):marker;occlusion.update(camera,subjects,dt);const culled=crownWorld?.cull(camera);if(culled)audit.instanceCull=culled;updateBoardShadows(t,network?.stats);renderer.render(scene,camera);}if(!audit.rendered){audit.firstFrameMs=Math.round(performance.now());status.hidden=true;}if(!audit.rendered||t-(audit.lastRenderSample??0)>=1000){audit.rendered=true;audit.lastRenderSample=t;audit.renderStats={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}budget.submit(t);
 const snap=network?.stats,sceneKey=['reflex','color','length','timing','luck','glass','balance','ice','fishing','monster',...festival].find(k=>snap?.[k])??(snap?.phase==='finished'?'podium':'board');
 const sample=monitor.record(t,performance.now()-cpuStart,sceneKey);
 if(sample){audit.performance={...sample,shadows:renderer.shadowMap.enabled,pixelRatio:renderer.getPixelRatio(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,...(sceneKey==='board'?{instanceCull:audit.instanceCull}: {})};audit.performanceByScene[sceneKey]=audit.performance;}
 raf=requestAnimationFrame(render);}raf=requestAnimationFrame(render);window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);budget.dispose();actorRequest?.abort();actorSerial++;boardActor?.dispose();reflexHall?.dispose();colorHall?.dispose();lengthHall?.dispose();timingHall?.dispose();luckHall?.dispose();glassHall?.dispose();balanceHall?.dispose();iceHall?.dispose();fishingHall?.dispose();monsterHall?.dispose();for(const h of Object.values(festivalHalls))h.dispose();linkNotice?.dispose();routeChoice?.dispose();gameClock?.dispose();network?.dispose();presentation?.dispose();social.dispose();occlusion.dispose();crownWorld?.dispose();economyUI?.dispose();arrivalCard.dispose();propertyView?.dispose();dice.dispose();controls.dispose();renderer.dispose();},{once:true});

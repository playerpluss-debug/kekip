import {readCityHair} from '../party-lab/city-hair-selection.mjs'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {loadBoardActor} from '../party-lab/arena-world-actor.mjs'
const {levels,terrain,type,hazard,boost}=Temple
const V=T.Vector3,pi=Math.PI,colors=[0xff7736,0x49efff],gold=0xfeba59
const themes=[
[0x132439,0x58b6ad,0x484269,0x448668,0x96fbcf],
[0x220f34,0xe96646,0x44324c,0x873239,0xff9d38],
[0x132856,0x95c8f2,0x46609c,0x70c0ec,0xcbffff],
[0x422043,0xffac66,0x965655,0xeb9855,0xffde80],
[0x42265f,0xffb3b0,0x64528a,0xe2bdd6,0xffecad],
[0x170e37,0x9755d8,0x49316b,0xbb64d1,0x77fcff]]
const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.05,115)
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,alpha:false})
const sun=new T.DirectionalLight(0xffebcf,2.45)
sun.position.set(-6,10,6)
scene.add(new T.HemisphereLight(0xfffaff,0xb78cd8,1.65),sun)
let quality=innerWidth<800?1:1.5
export function resize(q=quality){quality=q;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(q,devicePixelRatio));renderer.setSize(innerWidth,innerHeight,false)}
resize();addEventListener('resize',()=>resize())
let seed=5
function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
function group(parent,x=0,y=0,z=0){const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o}
const materials=new Map()
function mat(c,lit=false){
 const id=c+'-'+lit
 if(!materials.has(id))materials.set(id,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.72,metalness:c===gold?.48:0}))
 return materials.get(id)
}
function mesh(g,geo,c,x=0,y=0,z=0,lit=false){
 const o=new T.Mesh(geo,mat(c,lit));o.position.set(x,y,z);g.add(o);return o
}
// Bake static ornaments per material, retaining independent moving assemblies.
function bake(g){
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),batches=new Map()
 g.traverse(o=>{if(!o.isMesh)return
 const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry
 geo.deleteAttribute("uv")
 geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
 if(!batches.has(o.material))batches.set(o.material,[])
 batches.get(o.material).push(geo)
 })
 g.clear()
 for(const [material,list] of batches){g.add(new T.Mesh(mergeGeometries(list),material));list.forEach(x=>x.dispose())}
 return g
}
function clear(g){g.traverse(o=>o.geometry?.dispose());g.clear()}
function line(g,points,r,c,lit=false){
 const curve=new T.CatmullRomCurve3(points.map(v=>new V(...v)))
 return mesh(g,new T.TubeGeometry(curve,Math.max(5,points.length*2),r,6),c,0,0,0,lit)
}
// Uneven, tapered rings for carved stone, foliage and faceted crystals.
function stone(g,x,y,z,rx,h,rz,c,shape=0,lit=false){
 const vertices=[],n=shape===2?6:9
 const profile=[[[0,.73],[.18,.94],[.84,1],[1,.87]],[[0,.02],[.33,1],[.69,.68],[1,.02]],[[0,.2],[.18,.95],[.76,.78],[1,.01]],[[0,.04],[.62,.81],[.94,1],[1,.97]]][shape]
 const rings=profile.map(([dy,r],j)=>Array.from({length:n},(_,i)=>{
 const a=2*pi*i/n+.09*j,b=r*(.89+rand()*.15)
 return [rx*b*Math.cos(a)+(shape===1?dy*rx*.33:0),h*dy,rz*b*Math.sin(a)]}))
 for(let i=0;i<n;i++){
 const m=(i+1)%n
 for(let j=1;j<rings.length;j++){const a=rings[j-1],b=rings[j];vertices.push(...a[i],...b[i],...b[m],...a[i],...b[m],...a[m])}
 vertices.push(...rings[3][m],...rings[3][i],0,h,0)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals()
 return mesh(g,geo,c,x,y,z,lit)
}
function arch(g,x,y,z,r,c,trim){
 const points=Array.from({length:19},(_,i)=>{const a=pi*i/18;return [x+r*Math.cos(a),y+r*(Math.sin(a)+.29*Math.sin(a)**6),z]})
 line(g,points,r*.14,c);line(g,points.map(([x,y,z])=>[x,y,z+r*.13]),r*.033,trim)
 for(const d of [-1,1]){
 const a=x+r*d
 line(g,[[a,y,z],[a,y-r,z],[a,y-2.4*r,z]],r*.19,c)
 for(let j of [0,.17,1.42,1.55,2.15])stone(g,a,y-r*j,z,.29*r,.1*r,.29*r,trim)
 for(let j=0;j<4;j++)stone(g,a+d*j*r*.12,y,z,.12*r,(1.1-j*.2)*r,.14*r,c,2)
 }
 stone(g,x,y+r,z+.2*r,.16*r,.51*r,.12*r,trim,1,true)
}
function plant(g,x,y,z,size,c){
 for(let i=-2;i<=2;i++)stone(g,x,y,z,.11*size,(.65+rand()*.52)*size,.14*size,c,1).rotation.z=i*.52
}
function island(g,width,w,bridge=false){
 const [,,base,leaf,glow]=themes[w],n=Math.ceil(width/.78)
 for(let i=0;i<n;i++){
 const x=(i+.5)*width/n-width/2,h=bridge?.28:1+rand()*2
 stone(g,x,-h-.18,0,width/n*.82,h,1.16,bridge?0x824839:base,3)
 stone(g,x,-.27,0,width/n*.89,.27,1.28,bridge?0xc58c5b:w===0?0x7da981:leaf)
 if(!bridge){plant(g,x,-.14,-.89,.32+rand()*.7,leaf);if(rand()<.55)stone(g,x,-.3,.91,.09,.25,.09,glow,1,true)}
 }
 if(bridge)for(const z of [-.88,.88])line(g,[[-width/2,-.21,z],[0,-.4,z],[width/2,-.21,z]],.065,gold)
 else line(g,[[-width/2,-.34,.91],[0,-.31,1],[width/2,-.34,.91]],.04,gold)
 return bake(g)
}
const set=group(scene),ground=group(scene),actors=[],lights=colors.map(c=>{let l=new T.PointLight(c,3,3);scene.add(l);return l})
const mist=new T.PointsMaterial({size:.083,color:0xffedab,transparent:true,opacity:.83})
const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1050},()=>rand()*32-16),3)),mist)
scene.add(dust)
let key='',boss,wheel,gate,gem,mark,secret,cart,barrier,ray,water,mini=[],center=7,cy=2,dist=19,tiles=[],lastWorld
function landscape(g,w){
 const [sky,haze,base,leaf,glow]=themes[w]
 scene.background=new T.Color(haze);scene.fog=new T.FogExp2(haze,.023)
 const bg=group(g)
 for(let i=-8;i<=8;i++){
 let x=i*4.7,y=rand()*9-3,z=-13-rand()*12
 stone(bg,x,-14,z,5,y+19,4,base,2)
 if(w===0){
 line(bg,[[x,-10,z+6],[x+1,1,z+6],[x-1,8,z+6],[x,17,z+5]],1.15,0x38263a)
 for(let j=0;j<6;j++)stone(bg,x+rand()*6-3,6+rand()*5,z+7,4,6,3,j%2?leaf:0x18474b,1)
 for(let j=0;j<4;j++)line(bg,[[x+j*.25,10,z+8],[x-2,4+j,z+8],[x+4,12,z+8]],.07,leaf)
 }else if(w===1){
 for(let j=0;j<3;j++)line(bg,[[x,y+3,z+4],[x-1+j,.2,z+5],[x+j,-9,z+6]],.11,glow,true)
 }else if(w===2||w===5){
 for(let j=-2;j<=2;j++)stone(bg,x+j,-6,z+5,1.3,8+rand()*12,1,leaf,2).rotation.z=j*.21
 }else if(w===3){
 for(let j=0;j<6;j++)stone(bg,x,-6+j*1.4,z+5,6-j,1.55,5-j*.7,leaf)
 }else{
 stone(bg,x,y,z+5,3,4,2,base,3)
 for(let j=0;j<5;j++)stone(bg,x+j,-3+rand(),z+9,3,2.3,3,0xffebdf,1)
 }
 if(i%2===0)arch(bg,x,y-1,z+3,2.65,base,leaf)
 }
 for(const d of [-1,1]){
 const x=7+d*10
 arch(bg,x,3,-5,2.65,base,gold)
 for(let j=0;j<8;j++)stone(bg,x+rand()*3-1.5,-5,-3,.8,5+rand()*4,.85,leaf,2).rotation.z=d*rand()*.42
 if(w===0||w===2)for(let j=0;j<12;j++)line(bg,[[x+j*.1,6,-4],[x+j*.1,3,-3.6],[x+.5+j*.1,-7,-3.5]],.095,j%2?glow:0x66c7de)
 }
 bake(bg)
}
function serpent(g,w){
 const [,,base,leaf,glow]=themes[w],o=group(g,7,5,-4)
 for(let i=0;i<20;i++){
 const a=i/19,x=5*Math.sin(a*6),y=-a*8
 stone(o,x,y-1,-a*2,1.2-a,2-a,1,base)
 stone(o,x,y,-a*2,.4,1.5,.4,leaf,2).rotation.z=a*2
 }
 stone(o,0,-1,0,1.7,2.2,1.3,base);stone(o,0,-1,.9,1.1,.9,1,leaf)
 for(let d of [-1,1]){
 stone(o,d*.61,-.34,1.2,.18,.67,.16,glow,1,true).rotation.z=-d*.9
 line(o,[[d*.6,.36,0],[d*1.9,1,0],[d*1.6,2.3,0]],.16,gold)
 for(let j=0;j<5+w;j++){
 const a=d*(.34+j*.2)
 stone(o,d*1.12,0,-.6,.39,2+Math.sin(j*.48)*(w+1)*.49,.5,j%2?leaf:base,1).rotation.z=-a
 }
 for(let j=0;j<4;j++)stone(o,d*(.3+j*.17),-.55,1.55,.07,.36,.08,0xffeacc,2).rotation.z=pi
 }
 return bake(o)
}
function build(s){
 clear(set);clear(ground);tiles=[];mini=[];seed=42+(s?.id||0)*110+(s?.segment||0)
 const l=levels[s?.id||0],w=l.world,[,,base,leaf,glow]=themes[w]
 landscape(set,w)
 if(!s){
 for(let i=0;i<6;i++){
 const o=group(set,(i%3-1)*5.2,i<3?3:-1.5,-2)
 island(group(o),3.8,i);const b=group(o);arch(b,0,1,0,.82,themes[i][2],themes[i][4]);plant(b,-1.4,0,0,1.2,themes[i][3]);bake(b);mini.push(o)
 }return
 }
 const k=type(s),h=boost[k]||0
 const decor=group(set)
 arch(decor,14,h+1.94,-.7,1.12,base,gold)
 for(let i=0;i<9;i++)line(decor,[[13+i*.25,h,-.85],[13+i*.25,h+1,-.85],[14,h+3,-.85]],.105,i%2?leaf:base)
 for(let d of [-1,1]){stone(decor,14+d*1.4,h,-.3,.3,1.2,.3,base);stone(decor,14+d*1.4,h+1.1,-.3,.17,.62,.17,glow,1,true)}
 if(['plate','river','lava','sail','portal','prism'].includes(k)){
 const x=k==='portal'?5:k==='prism'?0:12
 line(decor,[[x,k==='portal'?1:0,-.55],[x,1.2,-.55],[x+.35,1.65,-.55]],.1,gold)
 stone(decor,x+.35,1.5,-.55,.18,.45,.16,glow,1,true)
 }
 bake(decor)
 boss=l.boss?serpent(set,w):null
 wheel=group(set,2,1,-.82)
 for(let i=0;i<10;i++){
 const a=i*pi/5,b=group(wheel);b.rotation.z=a
 line(b,[[0,0,0],[.65,0,0],[.96,.12,0]],.075,gold)
 stone(b,.78,-.12,0,.23,.42,.18,base)
 }
 line(wheel,Array.from({length:25},(_,i)=>[.72*Math.cos(i*pi/12),.72*Math.sin(i*pi/12),.1]),.072,leaf)
 stone(wheel,0,-.29,.16,.29,.58,.25,glow,1,true);bake(wheel)
 if(['vine','pendulum','tide','wind','river','lava','cart'].includes(k))wheel.visible=false
 gate=group(set,14,h+1.6,-.48)
 stone(gate,0,-1.5,0,.88,3,.17,glow,1,true)
 mark=group(set,2,0,0)
 for(let i=-1;i<=1;i++)stone(mark,i*.39,0,.7,.24,.11,.29,gold,0,true)
 gem=stone(set,12,h+1,0,.25,.61,.25,glow,1,true)
 secret=stone(set,-1.28,1.55,0,.18,.48,.18,gold,2,true)
 cart=stone(set,2,0,.1,.49,.91,.52,gold);cart.visible=k==='cart'
 barrier=group(set,7,0,0)
 if(['clock','shock','melt','mist'].includes(k))for(let j=-2;j<=2;j++)stone(barrier,j*.24,0,0,.38,3.5-Math.abs(j)*.7,.9,k==='melt'?0xa5eaff:base,2)
 bake(barrier)
 ray=group(set)
 for(let i=0;i<4;i++)line(ray,[[i*.2,10,0],[i*.2-.3,5,0],[i*.2,-1,0]],.055,0xff462f,true)
 water=group(set,7,-.12,0)
 for(let j=0;j<5;j++)line(water,Array.from({length:20},(_,i)=>[i*.44-4.2,Math.sin(i+j)*.046,j*.5-.9]),.26,k==='river'?0x27cfff:0xff592a,true)
 water.visible=['tide','river','lava'].includes(k)
 bake(water)
}
export async function load(players,local){
 const loader=new GLTFLoader()
 await Promise.all(players.map(async({seat,ch,look})=>{
 const actor=await loadBoardActor({THREE:T,loader,character:ch,useAccount:local,appearance:look?.saved?look:{character:ch,preview:{hair:(local&&readCityHair(ch))||{style:ch==='gece'?'bunsNatural':'naturalLayers',color:'original',fit:[1,1,1,0,0]}}}})
 actors[seat]=actor;scene.add(actor.root)
 }))
}
export function unload(){actors.forEach(a=>a.dispose());actors.length=0}
export function draw(s,t,dt,map=false,world=0){
 const k=s?type(s):'',id=s?s.id+'-'+s.segment:'map'
 if(key!==id){build(s);key=id}
 const ease=1-Math.exp(-dt*4)
 dust.position.set(6,Math.sin(t*.23)*2,-6);dust.rotation.z=t*.03
 if(!s){
 mini.forEach((o,i)=>{o.rotation.y=Math.sin(t*.5+i)*.27;o.position.y=(i<3?3:-1.5)+Math.sin(t+i)*.22;o.scale.setScalar(i===world?1.1:.84)})
 center=map?0:4;cy=1.6;dist=Math.max(15,24/camera.aspect)
 }else{
 const l=levels[s.id],w=l.world,h=boost[k]||0,a=terrain(s),b=hazard(s)
 a.forEach(([x,r,y],i)=>{
 if(!tiles[i]){
 const o=group(ground);island(o,r-x,w,i>1&&y===0&&r-x>=6);tiles[i]=o
 if(['vine','pendulum'].includes(k)&&i>=2)for(let d of [-1,1])line(o,[[d,0,-.6],[d,3,-.6],[0,10,-.6]],.055,gold)
 }
 tiles[i].position.set((r+x)/2,y,0)
 tiles[i].visible=!(i===2&&['river','lava'].includes(k))
 })
 tiles.forEach((o,i)=>{if(i>=a.length)o.visible=false})
 if(boss){boss.position.y=4.5+h+Math.sin(t*1.5)*.41;boss.rotation.z=Math.sin(t)*.13;boss.position.x+=(b.x-boss.position.x)*ease*.35}
 ray.visible=l.boss&&(b.warning||b.hit);ray.position.x=b.x;ray.scale.x=b.hit?3:.3
 water.position.y=k==='tide'?Math.sin(s.age/60*1.65)*1.1-.36:-.21+Math.sin(t*4)*.04
 if(s.active||s.latched)wheel.rotation.z-=dt*2;else wheel.rotation.z=-s.turn*1.1
 gate.scale.x=.75+Math.sin(t*4)*.14
 gem.visible=!(s.gems&1<<s.segment);gem.rotation.y=t*2;gem.position.y=h+1+Math.sin(t*3)*.12
 secret.visible=!(s.secrets&1<<s.segment);secret.rotation.y=-t*2
 cart.position.x=s.cart;barrier.visible=!(s.active||s.latched)
 mark.visible=!s.active
 const [a0,a1]=s.p
 center+=((a0.x+a1.x)/2+1.35-center)*ease
 cy+=(1.6+(a0.y+a1.y)*.5-cy)*ease
 dist+=(Math.max(10.6+Math.abs(a0.y-a1.y), (Math.abs(a0.x-a1.x)+9)*1.64/camera.aspect)-dist)*ease
 actors.forEach((actor,i)=>{
 const v=s.p[i],o=actor.root
 const target=new V(v.x,v.y,i?.32:-.26)
 o.position.lerp(target,o.position.distanceTo(target)>3?1:1-Math.exp(-dt*27))
 o.rotation.z=v.down?1.29:0
 actor.update({dt,mode:Math.abs(v.v)>.45?'run':'idle',heading:s.won?0:v.face*1.38,speed:Math.abs(v.v),air:v.on<0?{kind:v.vy< -7?'fall':'jump',progress:Math.min(1,Math.max(0,(9-v.vy)/18))}:null,gesture:s.won||v.signal?{kind:'wave',age:s.won?t%2:(110-v.signal)/60}:null})
 lights[i].position.copy(o.position).add(new V(v.face*.49,1, .55))
 lights[i].intensity=v.cast?9:2
 if(v.cast)actor.reach(lights[i].position,1)
 })
 }
 camera.position.set(center+Math.sin(t*.26)*.43,cy+dist*.18,dist);camera.lookAt(center,cy,0)
 renderer.render(scene,camera)
}
export function screen(x,y,z=0){const v=new V(x,y,z).project(camera);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]}

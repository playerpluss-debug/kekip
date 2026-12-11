// Original procedural fishing equipment, built on the approved bamboo grip,
// tip, reel and guide sockets. No external model downloads or dependencies.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const palettes={river_rod:{shaft:0x315c70,tip:0x87e2e8,metal:0xb5d6df,grip:0x815638,accent:0x43b8c4},ocean_rod:{shaft:0x352b58,tip:0xd3b4ff,metal:0xe5bd70,grip:0x252338,accent:0xa27ae5}};
export function buildFishingRodVariant(source,key){
 const p=palettes[key];if(!p)throw Error('Unknown rod variant');
 source.updateMatrixWorld(true);
 const root=new T.Group();root.name=key;
 const marker=name=>{const src=source.getObjectByName(name);if(!src)throw Error('Missing rod socket '+name);const n=new T.Group();n.name=name;source.updateMatrixWorld(true);const local=new T.Matrix4().copy(source.matrixWorld).invert().multiply(src.matrixWorld);local.decompose(n.position,n.quaternion,n.scale);root.add(n);return n;};
 const grip=marker('grip'),tip=marker('tip'),reel=marker('rod_reel'),guides=Array.from({length:7},(_,i)=>marker('guide_'+String(i+1).padStart(2,'0')));
 const materials={};for(const k of Object.keys(p))materials[k]=new T.MeshStandardMaterial({color:p[k],roughness:k==='metal'?.28:k==='grip'?.85:.46,metalness:k==='metal'?.72:k==='shaft'?.32:.08});
 const mesh=(geo,mat,parent=root)=>{const m=new T.Mesh(geo,materials[mat]);parent.add(m);return m;};
 function tube(a,b,ra,rb,mat,parent=root,sides=10){const d=b.clone().sub(a),m=mesh(new T.CylinderGeometry(rb,ra,d.length(),sides),mat,parent);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;}
 const x=tip.position.clone().sub(grip.position).normalize(),len=tip.position.distanceTo(grip.position);
 if(!Number.isFinite(len)||len<.1)throw Error('Invalid rod length');
 const at=t=>grip.position.clone().addScaledVector(x,len*t);
 const heavy=key==='ocean_rod',r=heavy?.019:.015;
 tube(at(-.16),at(.15),r*1.55,r*1.25,'grip',root,12);
 if(heavy){for(let i=0;i<5;i++)tube(at(-.14+i*.052),at(-.128+i*.052),r*1.57,r*1.57,'accent');}
 else{for(let i=0;i<3;i++)tube(at(-.145+i*.094),at(-.133+i*.094),r*1.59,r*1.59,'metal');}
 tube(at(-.18),at(-.16),r*1.6,r*1.6,'metal');
 tube(at(.15),at(.57),r,.009,'shaft');tube(at(.57),at(.87),.009,.0048,'shaft');tube(at(.87),at(1),.0048,.0026,'tip');
 for(const t of (heavy?[.15,.25,.48,.65,.84]:[.15,.43,.70,.87]))tube(at(t),at(t+.012),Math.max(.004,r*(1-t)),Math.max(.004,r*(1-t)),'accent');
 // Guides are kept at the original line positions and are not rescaled.
 for(let i=0;i<guides.length;i++){
  const g=guides[i],rad=(heavy?.014:.011)*(1-i*.075);
  const ring=mesh(new T.TorusGeometry(rad,.0022,6,12),'metal',g);ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),x);
  const shaft=at(Math.max(.18,Math.min(1,g.position.clone().sub(grip.position).dot(x)/len)));if(shaft.distanceTo(g.position)>.003)tube(shaft,g.position,.0023,.0018,'metal');
 }
 // Reel is animated around its original Y axis; preserve left-hand target.
 const cyl=(radius,height,mat,y=0)=>{const m=mesh(new T.CylinderGeometry(radius,radius,height,heavy?16:12),mat,reel);m.position.y=y;return m;};
 cyl(heavy?.041:.035,.041,'shaft');cyl(heavy?.048:.041,.009,'metal',-.025);cyl(heavy?.047:.040,.008,'metal',.025);cyl(.028,.045,'accent');
 if(heavy)cyl(.021,.011,'metal',.033);else cyl(.019,.009,'grip',.032);
 const crankStart=new T.Vector3(.027,.036,0),crankEnd=new T.Vector3(.042,.044,0);tube(crankStart,crankEnd,.004,.004,'metal',reel);tube(crankEnd,new T.Vector3(.042,.057,0),.007,.007,'grip',reel);
 const base=grip.position.clone().addScaledVector(x,len*.06);if(base.distanceTo(reel.position)>.01)tube(base,reel.position,.007,.008,'metal');
 return root;
}

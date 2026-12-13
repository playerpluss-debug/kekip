import {measureHead} from './avatar-head-measurements.mjs?v=2';
// Original KEKIP designs. All dimensions are derived from the approved head,
// never from a downloaded hat or the bounding box of a hairstyle.
export const ORIGINAL_HEADWEAR=Object.freeze({
 moonlight:{character:'gece',label:'Astral Hilal',base:.70,top:1.28},
 neon:{character:'gece',label:'Neon Pulse',base:.37,top:1.24},
 guardian:{character:'golge',label:'Kuzey Muhafızı',base:.36,top:1.30},
 street:{character:'golge',label:'Sokak Orbit',base:.41,top:1.17}
});
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function profileAt(rows,t){
 t=clamp(t,0,1);for(let i=1;i<rows.length;i++)if(t<=rows[i][0])return lerp(rows[i-1][1],rows[i][1],(t-rows[i-1][0])/(rows[i][0]-rows[i-1][0]));
 return rows.at(-1)[1];
}
const SHAPES={
 neon:[[0,1],[.13,1.01],[.40,.97],[.67,.80],[.86,.55],[.96,.25],[1,0]],
 guardian:[[0,1],[.16,1.04],[.43,1.02],[.67,.90],[.85,.65],[.96,.31],[1,0]],
 street:[[0,1],[.14,.98],[.55,.88],[.82,.82],[.93,.73],[.98,.35],[1,0]]
};
export function lowerEdge(id,a){
 // A cap's rear arch is cut into the actual geometry; the ponytail has an exit.
 const back=smooth(.70,.985,-Math.sin(a));
 return id==='neon'? .37+.22*back+.035*Math.cos(a)**2:id==='guardian'?.35+.045*Math.sin(a)-.43*smooth(.38,.995,-Math.sin(a)):.41+.025*Math.sin(a);
}
function skullSamples(T,m,min=.18){
 const v=new T.Vector3(),a=m.shell.geometry.getAttribute('position'),pts=[];
 for(let i=0;i<a.count;i++){m.shell.getVertexPosition(i,v);const t=(v.y-m.middle.y)/m.rise;if(t>=min)pts.push([v.x,t,v.z]);}
 return pts;
}
function section(pts,m,t){
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 for(const [x,y,z] of pts)if(Math.abs(y-t)<.075){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}
 if(!Number.isFinite(minX))return null;
 return {x:(minX+maxX)/2,z:(minZ+maxZ)/2,rx:(maxX-minX)/2,rz:(maxZ-minZ)/2};
}
// Non-destructive cut of covered triangles. No squeezed or stretched hair.
// Interpolate every vertex attribute along the cut, preserve UVs and normals.
function coveredHair(T,model,ch,id,m,brimLimit=null){
 const group=model.getObjectByName(ch+'_PreFitted_Hair')||(ch==='golge'?(model.getObjectByName('Golge_HairCards_01')||model.getObjectByName('Golge_HairCards_02')||model.getObjectByName('Golge_HairCards_Curls')):null);if(!group||id==='moonlight')return ()=>{};
 const inv=m.shell.matrixWorld.clone().invert(),changes=[],v=new T.Vector3();
 function distance(x,y,z){
  const t=(y-m.middle.y)/m.rise,a=Math.atan2((z-m.center.z)/(m.size.z*.5),(x-m.center.x)/(m.size.x*.5));
  // Keep fringe and side locks below the actual lip. Keep the tail through
  // the rear opening, but remove the covered scalp portion.
  return (id==='street'&&brimLimit?brimLimit(x,z):lowerEdge(id,a)+.035)-t;
 }
 try{
  group.traverse(o=>{
   if(!o.isMesh||o.isSkinnedMesh||!o.geometry?.attributes.position)return;
   const src=o.geometry,attrs=Object.entries(src.attributes).filter(([k,a])=>!a.isInterleavedBufferAttribute&&['position','normal','uv','uv1','color','tangent'].includes(k));
   const to=inv.clone().multiply(o.matrixWorld),idx=src.index,counts=idx?.count??src.attributes.position.count;
   const outputs=Object.fromEntries(attrs.map(([k])=>[k,[]]));
   const vertex=i=>{v.fromBufferAttribute(src.attributes.position,i).applyMatrix4(to);return {d:distance(v.x,v.y,v.z),attrs:attrs.map(([k,a])=>Array.from({length:a.itemSize},(_,j)=>a.array[i*a.itemSize+j]))};};
   const cross=(a,b)=>{const t=a.d/(a.d-b.d);return {d:0,attrs:a.attrs.map((row,k)=>row.map((x,j)=>lerp(x,b.attrs[k][j],t)))};};
   const emit=p=>attrs.forEach(([k],i)=>outputs[k].push(...p.attrs[i]));
   for(let i=0;i<counts;i+=3){
    const polygon=[0,1,2].map(j=>vertex(idx?idx.getX(i+j):i+j)),cut=[];
    for(let j=0;j<3;j++){const a=polygon[j],b=polygon[(j+1)%3];if(a.d>=0)cut.push(a);if((a.d>=0)!==(b.d>=0))cut.push(cross(a,b));}
    for(let j=1;j+1<cut.length;j++){emit(cut[0]);emit(cut[j]);emit(cut[j+1]);}
   }
   const g=new T.BufferGeometry();for(const [k,a] of attrs)g.setAttribute(k,new T.BufferAttribute(new a.array.constructor(outputs[k]),a.itemSize,a.normalized));
   if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();changes.push({o,src,g});o.geometry=g;
  });
 }catch(e){for(const {o,src,g} of changes){o.geometry=src;g.dispose();}throw e;}
 return ()=>{for(const {o,src,g} of changes){if(o.geometry===g)o.geometry=src;g.dispose();}};
}
export function mountOriginalHeadwear(T,model,ch,id){
 const spec=ORIGINAL_HEADWEAR[id];if(spec?.character!==ch)throw Error('Invalid original headwear');
 const m=measureHead(T,model,ch),pts=skullSamples(T,m,id==='guardian'?-.40:.18),root=new T.Group();root.name=id+'-original-headwear';root.matrixAutoUpdate=false;root.matrix.copy(m.matrix);
 const h=m.rise,x=m.center.x,z=m.center.z,y=m.middle.y,rx=m.size.x*.5,rz=m.size.z*.5;
 const resources=[],own=o=>(resources.push(o),o);
 const material=(color,roughness=.8,metalness=0,extra={})=>own(new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...extra}));
 const mesh=(g,mat)=>{const o=new T.Mesh(own(g),mat);root.add(o);return o;};
 function surf(rows,segments,point,mat){
  const p=[],uv=[],idx=[];
  for(let j=0;j<=rows;j++)for(let k=0;k<=segments;k++){const v=point(k/segments,j/rows);p.push(v.x,v.y,v.z);uv.push(k/segments,j/rows);if(j<rows&&k<segments){const a=j*(segments+1)+k,b=a+segments+1;idx.push(a,b,a+1,a+1,b,b+1);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(g,mat);
 }
 const V=(a,b,c)=>new T.Vector3(a,b,c);
 function tube(points,r,mat,closed=false){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),Math.max(16,points.length*2),r,6,closed),mat);}
 function loop(fn,n=64){return Array.from({length:n},(_,i)=>fn(i/n*TAU));}
 function fabric(mat,knit=false){
  const n=64,d=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/n*TAU,v=j/n*TAU,q=Math.round(128+(knit?38*Math.cos(u*4+.7*Math.sin(v*4)):18*Math.sin(u*6)*Math.sin(v*6)));d.set([q,q,q,255],4*(j*n+i));}
  const tex=own(new T.DataTexture(d,n,n,T.RGBAFormat));tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(knit?10:9,6);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.needsUpdate=true;mat.bumpMap=tex;mat.bumpScale=h*(knit?.007:.003);
 }
 let restore=()=>{};
 try{
 if(id==='moonlight'){
  const silver=material(0xd8ddf8,.29,.56),edge=material(0x8c79c7,.34,.42),crystal=material(0xb693ff,.20,.18,{emissive:0x29134a,emissiveIntensity:.15}),bright=material(0xe8edff,.20,.28);
  // Follow the upper forehead/hairline with an open rear, instead of a floating ring.
  const sc=section(pts,m,.72)??{x,z,rx,rz},hasHair=!!model.getObjectByName(ch+'_PreFitted_Hair');
  const ax=Math.max(sc.rx,rx*.77)*(hasHair?1.09:1.03),az=Math.max(sc.rz,rz*.79)*(hasHair?1.09:1.03);
  const start=-.15,end=Math.PI+.15;
  const arc=a=>{const side=1-Math.abs(Math.sin(a));return V(sc.x+ax*(1+.045*side)*Math.cos(a),y+h*(.72+.065*Math.sin(a)+.065*side),sc.z+az*Math.sin(a));};
  tube(Array.from({length:39},(_,i)=>arc(lerp(start,end,i/38))),h*.027,silver);
  tube(Array.from({length:39},(_,i)=>arc(lerp(start,end,i/38)).add(V(0,h*.050,0))),h*.015,edge);
  for(let i=0;i<5;i++){
   const a=lerp(.30,Math.PI-.30,(i+.5)/5),w=.225,level=[.12,.22,.35,.22,.12][i],b=arc(a),p=b.clone().add(V(0,h*level,0));
   tube([arc(a-w),arc(a-w*.58).add(V(0,h*level*.55,0)),p,arc(a+w*.58).add(V(0,h*level*.55,0)),arc(a+w)],h*.017,silver);
   const gemSize=h*(i===2?.134:.078);
   const gem=mesh(new T.IcosahedronGeometry(gemSize,0),crystal);gem.position.copy(p).add(V(0,gemSize*.10,gemSize*.22));gem.scale.set(.76,1.10,.62);gem.rotation.y=Math.PI/2-a;
   const mount=gem.position.clone();mount.z-=gemSize*.23;
   tube(Array.from({length:24},(_,k)=>{const a=k/24*TAU;return mount.clone().add(V(Math.cos(a)*gemSize*.68,Math.sin(a)*gemSize*.90,0));}),h*.009,silver,true);
   const glint=mesh(new T.OctahedronGeometry(h*.023),bright);glint.position.copy(gem.position).add(V(-gemSize*.20,gemSize*.30,gemSize*.47));
  }
  for(const a of [start,end]){const pearl=mesh(new T.SphereGeometry(h*.029,10,8),silver);pearl.position.copy(arc(a));}
 }else{
  const colors={neon:[0x29263c,0x3e3659,0x45f5dd,0xff61bf],guardian:[0x282d3d,0x414a5d,0xc6d0e5,0x717d9a],street:[0x535b46,0x373d30,0xd4b98b,0xb58a5c]}[id];
  const cloth=material(colors[0]),band=material(colors[1]),accent=material(colors[2],.45,.12),detail=material(colors[3],.68);
  fabric(cloth,id==='guardian');fabric(band,id==='guardian');
  const seat=section(pts,m,spec.base)??{x,z,rx,rz};
  const cx=seat.x,cz=seat.z,ax=Math.max(seat.rx,rx*.82)*(id==='guardian'?1.055:1.065),az=Math.max(seat.rz,rz*.82)*1.065;
  const minBand=id==='guardian'?-.40:0;
  const bands=Array.from({length:33},(_,i)=>section(pts,m,lerp(minBand,1,i/32)));
  let brimLimit=null;
  function actual(t){
   if(t>=1.015)return null;
   const f=clamp((t-minBand)/(1-minBand)*32,0,32);
   if(id==='neon')return bands[Math.round(f)];
   const i=Math.floor(f),a=bands[i],b=bands[Math.min(32,i+1)];
   if(!a||!b)return a??b;
   return Object.fromEntries(['x','z','rx','rz'].map(k=>[k,lerp(a[k],b[k],f-i)]));
  }
  function crown(a,t,extra=0){
   const low=lowerEdge(id,a),q=lerp(low,spec.top,t),r=profileAt(SHAPES[id],t),s=actual(q);
   const cos=Math.cos(a),sin=Math.sin(a);
   // skull section is kept inside the whole elliptical shell, with a small clearance.
   let A=ax*r,B=az*r;
   if(s&&q<1.005){A=Math.max(A,(s.rx+Math.abs(s.x-cx))*1.075+h*.012);B=Math.max(B,(s.rz+Math.abs(s.z-cz))*1.075+h*.012);}
   return V(cx+(A+h*extra)*cos,y+h*q,cz+(B+h*extra)*sin);
  }
  surf(32,96,(u,t)=>crown(u*TAU,t),cloth);
  // Soft rolled lip: a real rounded binding, not a thin open mesh edge.
  tube(loop(a=>crown(a,.015,.012)),h*(id==='guardian'?.041:.021),band,true);
  if(id==='neon'){
   const peak=(u,t)=>{const a=lerp(.47,Math.PI-.47,u),p=crown(a,.015);const ext=rz*.50*Math.sin(Math.PI*u)*t;p.x+=Math.cos(a)*ext*.29;p.z+=ext;p.y-=h*(.045*t+.14*t*t*Math.abs(Math.cos(Math.PI*u))**1.3);return p;};
   surf(12,48,peak,band);tube(Array.from({length:49},(_,i)=>peak(i/48,1)),h*.018,cloth);
   tube(Array.from({length:49},(_,i)=>peak(i/48,.92)),h*.007,accent);
   for(const a of [.35,1.13,2.01,2.79,3.93,5.49])tube(Array.from({length:24},(_,i)=>crown(a,.09+.83*i/23,.007)),h*.006,band);
   const button=mesh(new T.SphereGeometry(h*.044,14,10),band);button.position.copy(crown(0,1));button.scale.y=.48;
   // Embroidered lightning emblem, front-facing and anchored to the cap.
   const p=crown(Math.PI/2,.31,.017),s=h*.18;
   tube([p.clone().add(V(s*.26,s*.54,0)),p.clone().add(V(-s*.31,s*.02,0)),p.clone().add(V(s*.13,s*.02,0)),p.clone().add(V(-s*.23,-s*.54,0))],h*.018,accent);
   tube([p.clone().add(V(s*.39,s*.43,h*.002)),p.clone().add(V(s*.19,s*.08,h*.002))],h*.008,detail);
  }else if(id==='guardian'){
   surf(10,96,(u,t)=>{const a=u*TAU,p=crown(a,.025+.20*t,.025+.025*Math.sin(Math.PI*t));return p;},band);
   for(let i=0;i<48;i++){const a=i/48*TAU;tube(Array.from({length:5},(_,j)=>crown(a,.04+.16*j/4,.045+.012*Math.sin(j/4*Math.PI))),h*.009,cloth);}
   tube(loop(a=>crown(a,.225,.035)),h*.014,band,true);
   const p=crown(Math.PI/2,.13,.065),patch=mesh(new T.BoxGeometry(h*.34,h*.18,h*.018),detail);patch.position.copy(p);
   tube([p.clone().add(V(-h*.10,h*.045,h*.018)),p.clone().add(V(0,-h*.055,h*.018)),p.clone().add(V(h*.10,h*.045,h*.018))],h*.012,accent);
  }else{
   // Short, downward-sloping bucket brim, not a wide real-world fedora.
   const brim=(u,t)=>{const a=u*TAU,p=crown(a,.008);const ext=h*.22*t;p.x+=Math.cos(a)*ext;p.z+=Math.sin(a)*ext;p.y-=h*(.12*t+.10*t*t);return p;};
   surf(10,96,brim,cloth);tube(loop(a=>brim(a/TAU,1)),h*.018,band,true);
   // Follow the *underside of the sloping brim*, rather than cutting hair
   // at a single crown height. This keeps the fringe below the fabric.
   brimLimit=(px,pz)=>{
    const a=Math.atan2((pz-cz)/az,(px-cx)/ax);
    const low=crown(a,.008),radial=Math.hypot(px-cx,pz-cz),inner=Math.hypot(low.x-cx,low.z-cz);
    const t=clamp((radial-inner)/(h*.22),0,1);
    return (low.y-y)/h-.12*t-.10*t*t-.035;
   };
   for(const t of [.45,.72])tube(loop(a=>brim(a/TAU,t)),h*.005,detail,true);
   surf(5,96,(u,t)=>crown(u*TAU,.045+.12*t,.015),band);
   const p=crown(Math.PI/2,.115,.031);
   const tag=mesh(new T.BoxGeometry(h*.31,h*.13,h*.015),accent);tag.position.copy(p);
   tube([p.clone().add(V(-h*.075,0,h*.012)),p.clone().add(V(h*.075,0,h*.012))],h*.008,band);
  }
  restore=coveredHair(T,model,ch,id,m,brimLimit);
 }
 m.head.add(root);
 }catch(e){restore();root.removeFromParent();for(const r of resources.reverse())r.dispose();throw e;}
 let disposed=false;return {root,dispose(){if(disposed)return;disposed=true;restore();root.removeFromParent();for(const r of resources.reverse())r.dispose();}};
}
